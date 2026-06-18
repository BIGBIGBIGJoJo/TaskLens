"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2, Clock3, FolderKanban, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ActivityView } from "@/components/dashboard/activity-view";
import { DueDate, PriorityBadge, StatusBadge, Avatar } from "@/components/dashboard/display";
import type {
  DashboardActivity,
  DashboardAnalytics,
  DashboardTask,
  ProjectListItem,
} from "@/components/dashboard/types";
import { cn } from "@/lib/utils";

export function Overview({
  analytics,
  tasks,
  projects,
  activity,
  selectedProjectId,
  selectedProjectName,
  onSelectTask,
}: {
  analytics: DashboardAnalytics;
  tasks: readonly DashboardTask[];
  projects: readonly ProjectListItem[];
  activity: readonly DashboardActivity[];
  selectedProjectId: string;
  selectedProjectName: string;
  onSelectTask: (taskId: string) => void;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
      <section className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Completion"
            value={`${analytics?.completionRate ?? 0}%`}
            hint={selectedProjectName}
          />
          <MetricCard
            label="Overdue"
            value={analytics?.overdueCount ?? 0}
            hint="Active due dates"
            tone="amber"
          />
          <MetricCard
            label="Open tasks"
            value={analytics?.openTaskCount ?? 0}
            hint="Backlog through review"
          />
          <MetricCard
            label="Cycle time"
            value={`${analytics?.cycleTimeDays ?? 0}d`}
            hint="Done task average"
          />
        </div>
        <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <StatusTrendCard analytics={analytics} />
          <WorkloadCard analytics={analytics} />
        </div>
        <TaskTable tasks={tasks} onSelectTask={onSelectTask} />
      </section>
      <aside className="space-y-5">
        <ProjectSummary projects={projects} tasks={tasks} selectedProjectId={selectedProjectId} />
        <ActivityView items={activity} compact />
      </aside>
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  tone = "green",
}: {
  label: string;
  value: string | number;
  hint: string;
  tone?: "green" | "amber";
}) {
  return (
    <Card className="min-h-32">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">{label}</p>
      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="text-4xl font-semibold text-stone-950">{value}</p>
        <span
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-md",
            tone === "amber" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800",
          )}
        >
          {tone === "amber" ? (
            <Clock3 className="h-5 w-5" />
          ) : (
            <CheckCircle2 className="h-5 w-5" />
          )}
        </span>
      </div>
      <p className="mt-3 text-sm text-stone-500">{hint}</p>
    </Card>
  );
}

export function StatusTrendCard({ analytics }: { analytics: DashboardAnalytics }) {
  const data = analytics?.statusTrend ?? [];
  return (
    <Card className="h-96">
      <CardHeader>
        <div>
          <CardTitle>Status trend</CardTitle>
          <p className="mt-1 text-sm text-stone-500">Open flow compared with done work</p>
        </div>
        <Badge variant="green">Polling</Badge>
      </CardHeader>
      <ResponsiveContainer width="100%" height="78%">
        <LineChart data={data}>
          <CartesianGrid stroke="#e7e5e4" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <Line type="monotone" dataKey="todo" stroke="#2563eb" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="inProgress" stroke="#0f766e" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="review" stroke="#a16207" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="done" stroke="#16a34a" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function WorkloadCard({ analytics }: { analytics: DashboardAnalytics }) {
  const data = analytics?.workloadByAssignee ?? [];
  return (
    <Card className="h-96">
      <CardHeader>
        <div>
          <CardTitle>Workload</CardTitle>
          <p className="mt-1 text-sm text-stone-500">Active tasks by assignee</p>
        </div>
        <Users className="h-5 w-5 text-stone-400" />
      </CardHeader>
      <ResponsiveContainer width="100%" height="78%">
        <BarChart data={data} layout="vertical" margin={{ left: 28 }}>
          <CartesianGrid stroke="#e7e5e4" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="assigneeName"
            tickLine={false}
            axisLine={false}
            width={96}
            tick={{ fontSize: 12 }}
          />
          <Tooltip />
          <Bar dataKey="openTaskCount" fill="#0f766e" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

function TaskTable({
  tasks,
  onSelectTask,
}: {
  tasks: readonly DashboardTask[];
  onSelectTask: (taskId: string) => void;
}) {
  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
        <div>
          <CardTitle>Task flow</CardTitle>
          <p className="mt-1 text-sm text-stone-500">Current project work ordered by due date</p>
        </div>
        <Badge variant="ink">{tasks.length} visible</Badge>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase tracking-[0.08em] text-stone-500">
            <tr>
              <th className="px-5 py-3 font-medium">Task</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Priority</th>
              <th className="px-5 py-3 font-medium">Owner</th>
              <th className="px-5 py-3 font-medium">Due</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {tasks.map((task) => (
              <tr
                key={task.id}
                className="cursor-pointer transition hover:bg-stone-50"
                onClick={() => onSelectTask(task.id)}
              >
                <td className="max-w-[360px] px-5 py-4">
                  <p className="font-medium text-stone-950">{task.title}</p>
                  <p className="mt-1 truncate text-xs text-stone-500">{task.description ?? ""}</p>
                </td>
                <td className="px-5 py-4">
                  <StatusBadge status={task.status} />
                </td>
                <td className="px-5 py-4">
                  <PriorityBadge priority={task.priority} />
                </td>
                <td className="px-5 py-4">
                  <Avatar user={task.assignee} />
                </td>
                <td className="px-5 py-4 text-stone-600">
                  <DueDate value={task.dueDate} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ProjectSummary({
  projects,
  tasks,
  selectedProjectId,
}: {
  projects: readonly ProjectListItem[];
  tasks: readonly DashboardTask[];
  selectedProjectId: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Projects</CardTitle>
          <p className="mt-1 text-sm text-stone-500">Workspace scope</p>
        </div>
        <FolderKanban className="h-5 w-5 text-stone-400" />
      </CardHeader>
      <div className="divide-y divide-stone-200">
        {projects.map((project) => (
          <div key={project.id} className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: project.color }} />
              <div>
                <p className="text-sm font-medium">{project.name}</p>
                <p className="text-xs text-stone-500">{project.key}</p>
              </div>
            </div>
            <span className="text-sm font-semibold">
              {project.id === selectedProjectId ? tasks.length : 0}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
