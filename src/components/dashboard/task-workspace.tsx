"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation } from "@apollo/client/react";
import { Loader2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CREATE_TASK_MUTATION, DASHBOARD_QUERY } from "@/graphql/operations";
import { priorityColors, statusColors, statusOrder } from "@/components/dashboard/constants";
import { PriorityBadge } from "@/components/dashboard/display";
import type { DashboardTask, Priority, ProjectLabel } from "@/components/dashboard/types";
import { formatEnum } from "@/lib/utils";

export function TaskWorkspace({
  projectId,
  tasks,
  labels,
  onSelectTask,
}: {
  projectId: string;
  tasks: readonly DashboardTask[];
  labels: readonly ProjectLabel[];
  onSelectTask: (taskId: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [createTask, createTaskState] = useMutation(CREATE_TASK_MUTATION, {
    refetchQueries: [DASHBOARD_QUERY],
  });

  async function handleCreateTask(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    await createTask({
      variables: {
        input: {
          projectId,
          title,
          priority,
          labelIds: labels[0]?.id ? [labels[0].id] : [],
        },
      },
    });
    setTitle("");
    setPriority("MEDIUM");
  }

  const grouped = statusOrder.map((status) => ({
    status,
    tasks: tasks.filter((task) => task.status === status),
  }));

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCreateTask}
        className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_180px_auto]"
      >
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Create a task"
        />
        <Select value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
          {Object.keys(priorityColors).map((value) => (
            <option key={value} value={value}>
              {formatEnum(value)}
            </option>
          ))}
        </Select>
        <Button disabled={createTaskState.loading || !projectId}>
          {createTaskState.loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add task
        </Button>
      </form>
      <div className="grid gap-4 xl:grid-cols-3">
        {grouped
          .filter((group) => group.status !== "CANCELED")
          .map((group) => (
            <section key={group.status} className="rounded-lg border border-stone-200 bg-white">
              <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: statusColors[group.status] }}
                  />
                  <h2 className="text-sm font-semibold">{formatEnum(group.status)}</h2>
                </div>
                <Badge>{group.tasks.length}</Badge>
              </div>
              <div className="divide-y divide-stone-200">
                {group.tasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => onSelectTask(task.id)}
                    className="block w-full px-4 py-3 text-left transition hover:bg-stone-50"
                  >
                    <p className="text-sm font-medium text-stone-950">{task.title}</p>
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-stone-500">
                      <PriorityBadge priority={task.priority} />
                      <span>{task.assignee?.name ?? "Unassigned"}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
      </div>
    </div>
  );
}
