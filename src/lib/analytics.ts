import type { PrismaClient } from "@/generated/prisma/client";
import { Priority, TaskStatus } from "@/generated/prisma/enums";

const dayMs = 24 * 60 * 60 * 1000;

type AnalyticsTask = {
  id: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: Date | null;
  createdAt: Date;
  assignee?: { id: string; name: string | null; email: string | null; image: string | null } | null;
  statusHistory: { fromStatus: TaskStatus | null; toStatus: TaskStatus; createdAt: Date }[];
};

export type TaskAnalyticsResult = {
  completionRate: number;
  overdueCount: number;
  openTaskCount: number;
  cycleTimeDays: number;
  workloadByAssignee: {
    assigneeId: string | null;
    assigneeName: string;
    openTaskCount: number;
  }[];
  statusTrend: {
    date: string;
    backlog: number;
    todo: number;
    inProgress: number;
    review: number;
    done: number;
    canceled: number;
  }[];
  priorityDistribution: {
    priority: Priority;
    count: number;
  }[];
};

export const activeStatuses = [
  TaskStatus.BACKLOG,
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.REVIEW,
] as const;

export function calculateCompletionRate(tasks: Pick<AnalyticsTask, "status">[]) {
  const measurable = tasks.filter((task) => task.status !== TaskStatus.CANCELED);
  if (measurable.length === 0) return 0;
  const done = measurable.filter((task) => task.status === TaskStatus.DONE).length;
  return Math.round((done / measurable.length) * 1000) / 10;
}

export function calculateCycleTimeDays(tasks: AnalyticsTask[]) {
  const completedDurations = tasks
    .filter((task) => task.status === TaskStatus.DONE)
    .map((task) => {
      const doneEvent = [...task.statusHistory]
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .find((event) => event.toStatus === TaskStatus.DONE);

      if (!doneEvent) return null;

      return Math.max(0, (doneEvent.createdAt.getTime() - task.createdAt.getTime()) / dayMs);
    })
    .filter((duration): duration is number => duration !== null);

  if (completedDurations.length === 0) return 0;

  const average =
    completedDurations.reduce((sum, duration) => sum + duration, 0) /
    completedDurations.length;

  return Math.round(average * 10) / 10;
}

export function countOverdueTasks(
  tasks: Pick<AnalyticsTask, "dueDate" | "status">[],
  asOf = new Date(),
) {
  return tasks.filter(
    (task) =>
      task.dueDate &&
      task.dueDate < asOf &&
      task.status !== TaskStatus.DONE &&
      task.status !== TaskStatus.CANCELED,
  ).length;
}

function statusBucket(status: TaskStatus) {
  return {
    backlog: status === TaskStatus.BACKLOG ? 1 : 0,
    todo: status === TaskStatus.TODO ? 1 : 0,
    inProgress: status === TaskStatus.IN_PROGRESS ? 1 : 0,
    review: status === TaskStatus.REVIEW ? 1 : 0,
    done: status === TaskStatus.DONE ? 1 : 0,
    canceled: status === TaskStatus.CANCELED ? 1 : 0,
  };
}

function statusForDate(task: AnalyticsTask, date: Date) {
  const history = [...task.statusHistory]
    .filter((event) => event.createdAt <= date)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return history[0]?.toStatus ?? task.status;
}

export function buildStatusTrend(tasks: AnalyticsTask[], rangeDays: number, asOf = new Date()) {
  const days = Array.from({ length: rangeDays }).map((_, index) => {
    const date = new Date(asOf.getTime() - (rangeDays - index - 1) * dayMs);
    date.setUTCHours(23, 59, 59, 999);
    return date;
  });

  return days.map((date) => {
    const counts = {
      backlog: 0,
      todo: 0,
      inProgress: 0,
      review: 0,
      done: 0,
      canceled: 0,
    };

    for (const task of tasks) {
      if (task.createdAt > date) continue;
      const bucket = statusBucket(statusForDate(task, date));
      counts.backlog += bucket.backlog;
      counts.todo += bucket.todo;
      counts.inProgress += bucket.inProgress;
      counts.review += bucket.review;
      counts.done += bucket.done;
      counts.canceled += bucket.canceled;
    }

    return {
      date: date.toISOString().slice(0, 10),
      ...counts,
    };
  });
}

export async function getTaskAnalytics(
  prisma: PrismaClient,
  projectId: string,
  rangeDays = 14,
  asOf = new Date(),
): Promise<TaskAnalyticsResult> {
  const tasks = await prisma.task.findMany({
    where: { projectId },
    include: {
      assignee: true,
      statusHistory: true,
    },
  });

  const openTasks = tasks.filter((task) =>
    (activeStatuses as readonly TaskStatus[]).includes(task.status),
  );

  const workloadMap = new Map<
    string,
    { assigneeId: string | null; assigneeName: string; openTaskCount: number }
  >();

  for (const task of openTasks) {
    const key = task.assigneeId ?? "unassigned";
    const existing =
      workloadMap.get(key) ??
      {
        assigneeId: task.assigneeId,
        assigneeName: task.assignee?.name ?? task.assignee?.email ?? "Unassigned",
        openTaskCount: 0,
      };
    existing.openTaskCount += 1;
    workloadMap.set(key, existing);
  }

  return {
    completionRate: calculateCompletionRate(tasks),
    overdueCount: countOverdueTasks(tasks, asOf),
    openTaskCount: openTasks.length,
    cycleTimeDays: calculateCycleTimeDays(tasks),
    workloadByAssignee: [...workloadMap.values()].sort(
      (a, b) => b.openTaskCount - a.openTaskCount,
    ),
    statusTrend: buildStatusTrend(tasks, rangeDays, asOf),
    priorityDistribution: Object.values(Priority).map((priority) => ({
      priority,
      count: tasks.filter((task) => task.priority === priority).length,
    })),
  };
}
