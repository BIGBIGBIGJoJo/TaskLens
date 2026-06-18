import type { Prisma } from "@/generated/prisma/client";
import { ActivityEventType, Role, TaskStatus } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import {
  createTaskSchema,
  paginationSchema,
  parseInput,
  taskFilterSchema,
  updateTaskSchema,
} from "@/graphql/validators";
import {
  createActivity,
  includeTaskRelations,
  paginationResult,
  withTransaction,
} from "@/graphql/domain/shared";
import {
  assertLabelIdsBelongToProject,
  assertProjectRole,
  assertTaskRole,
  assertUserInTeam,
  requireUser,
} from "@/lib/rbac";

export async function listTasks(
  ctx: GraphQLContext,
  args: { projectId: string; filter?: unknown; pagination?: unknown },
) {
  await assertProjectRole(ctx, args.projectId);
  const filter = parseInput(taskFilterSchema, args.filter);
  const pagination = parseInput(paginationSchema, args.pagination);
  const now = new Date();
  const soon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const where: Prisma.TaskWhereInput = {
    projectId: args.projectId,
  };

  if (filter.status?.length) where.status = { in: filter.status };
  if (filter.priority?.length) where.priority = { in: filter.priority };
  if (filter.assigneeId) where.assigneeId = filter.assigneeId;
  if (filter.search) {
    where.OR = [
      { title: { contains: filter.search, mode: "insensitive" } },
      { description: { contains: filter.search, mode: "insensitive" } },
    ];
  }
  if (filter.due === "OVERDUE") {
    where.dueDate = { lt: now };
    where.status = { notIn: [TaskStatus.DONE, TaskStatus.CANCELED] };
  }
  if (filter.due === "DUE_SOON") {
    where.dueDate = { gte: now, lte: soon };
  }
  if (filter.due === "NO_DUE_DATE") {
    where.dueDate = null;
  }

  const [items, totalCount] = await Promise.all([
    ctx.prisma.task.findMany({
      where,
      include: includeTaskRelations,
      orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
      take: pagination.take + 1,
      ...(pagination.cursor ? { cursor: { id: pagination.cursor }, skip: 1 } : {}),
    }),
    ctx.prisma.task.count({ where }),
  ]);

  return {
    ...paginationResult(items, pagination.take),
    totalCount,
  };
}

export async function getTask(ctx: GraphQLContext, id: string) {
  await assertTaskRole(ctx, id);
  return ctx.prisma.task.findUniqueOrThrow({
    where: { id },
    include: includeTaskRelations,
  });
}

export async function createTask(ctx: GraphQLContext, rawInput: unknown) {
  const actor = requireUser(ctx);
  const input = parseInput(createTaskSchema, rawInput);
  const { project } = await assertProjectRole(ctx, input.projectId, Role.MEMBER);
  const labelIds = await assertLabelIdsBelongToProject(ctx, project.id, input.labelIds);

  if (input.assigneeId) {
    await assertUserInTeam(ctx, project.teamId, input.assigneeId);
  }

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const task = await tx.task.create({
      data: {
        projectId: input.projectId,
        reporterId: actor.id,
        assigneeId: input.assigneeId,
        title: input.title,
        description: input.description,
        priority: input.priority,
        dueDate: input.dueDate,
        labels: labelIds.length
          ? { create: labelIds.map((labelId) => ({ labelId })) }
          : undefined,
        statusHistory: {
          create: {
            changedById: actor.id,
            toStatus: TaskStatus.TODO,
          },
        },
      },
      include: includeTaskRelations,
    });

    await createActivity(txCtx, {
      teamId: project.teamId,
      projectId: project.id,
      taskId: task.id,
      type: ActivityEventType.TASK_CREATED,
      message: `${actor.name ?? "A teammate"} created ${task.title}`,
      metadata: { priority: task.priority },
    });

    return task;
  });
}

export async function updateTask(ctx: GraphQLContext, rawInput: unknown) {
  const actor = requireUser(ctx);
  const input = parseInput(updateTaskSchema, rawInput);
  const { task } = await assertTaskRole(ctx, input.id, Role.MEMBER);
  const labelIds =
    input.labelIds === undefined
      ? undefined
      : await assertLabelIdsBelongToProject(ctx, task.projectId, input.labelIds);

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);

    if (labelIds) {
      await tx.taskLabel.deleteMany({ where: { taskId: input.id } });
      if (labelIds.length > 0) {
        await tx.taskLabel.createMany({
          data: labelIds.map((labelId) => ({ taskId: input.id, labelId })),
        });
      }
    }

    await tx.task.update({
      where: { id: input.id },
      data: {
        title: input.title ?? undefined,
        description: input.description ?? undefined,
        priority: input.priority ?? undefined,
        dueDate: input.dueDate !== undefined ? input.dueDate : undefined,
      },
    });

    await createActivity(txCtx, {
      teamId: task.project.teamId,
      projectId: task.projectId,
      taskId: task.id,
      type: ActivityEventType.TASK_UPDATED,
      message: `${actor.name ?? "A teammate"} updated ${task.title}`,
    });

    return tx.task.findUniqueOrThrow({
      where: { id: input.id },
      include: includeTaskRelations,
    });
  });
}

export async function updateTaskStatus(ctx: GraphQLContext, id: string, status: TaskStatus) {
  const actor = requireUser(ctx);
  const { task } = await assertTaskRole(ctx, id, Role.MEMBER);

  if (task.status === status) {
    return ctx.prisma.task.findUniqueOrThrow({
      where: { id },
      include: includeTaskRelations,
    });
  }

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const updated = await tx.task.update({
      where: { id },
      data: {
        status,
        statusHistory: {
          create: {
            changedById: actor.id,
            fromStatus: task.status,
            toStatus: status,
          },
        },
      },
      include: includeTaskRelations,
    });

    await createActivity(txCtx, {
      teamId: task.project.teamId,
      projectId: task.projectId,
      taskId: task.id,
      type: ActivityEventType.TASK_STATUS_CHANGED,
      message: `${actor.name ?? "A teammate"} moved ${task.title} to ${status}`,
      metadata: { from: task.status, to: status },
    });

    return updated;
  });
}

export async function assignTask(
  ctx: GraphQLContext,
  args: { id: string; assigneeId?: string | null },
) {
  const actor = requireUser(ctx);
  const { task } = await assertTaskRole(ctx, args.id, Role.MEMBER);

  if (args.assigneeId) {
    await assertUserInTeam(ctx, task.project.teamId, args.assigneeId);
  }

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const updated = await tx.task.update({
      where: { id: args.id },
      data: { assigneeId: args.assigneeId ?? null },
      include: includeTaskRelations,
    });

    await createActivity(txCtx, {
      teamId: task.project.teamId,
      projectId: task.projectId,
      taskId: task.id,
      type: ActivityEventType.TASK_ASSIGNED,
      message: `${actor.name ?? "A teammate"} reassigned ${task.title}`,
      metadata: { assigneeId: args.assigneeId ?? null },
    });

    return updated;
  });
}
