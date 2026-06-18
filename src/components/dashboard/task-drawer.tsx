"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation } from "@apollo/client/react";
import { format, formatDistanceToNow } from "date-fns";
import { Loader2, MessageSquare, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ADD_COMMENT_MUTATION, UPDATE_TASK_STATUS_MUTATION } from "@/graphql/operations";
import { statusOrder } from "@/components/dashboard/constants";
import { Avatar, InfoTile } from "@/components/dashboard/display";
import type { DashboardTask, TaskStatus } from "@/components/dashboard/types";
import { formatEnum } from "@/lib/utils";

export function TaskDrawer({
  task,
  onClose,
  onStatusChange,
}: {
  task: DashboardTask;
  onClose: () => void;
  onStatusChange: () => void;
}) {
  const [comment, setComment] = useState("");
  const [updateStatus, updateStatusState] = useMutation(UPDATE_TASK_STATUS_MUTATION);
  const [addComment, addCommentState] = useMutation(ADD_COMMENT_MUTATION);

  async function handleStatus(status: TaskStatus) {
    await updateStatus({ variables: { id: task.id, status } });
    onStatusChange();
  }

  async function handleComment(event: FormEvent) {
    event.preventDefault();
    if (!comment.trim()) return;
    await addComment({ variables: { taskId: task.id, body: comment } });
    setComment("");
    onStatusChange();
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-stone-950/20" onClick={onClose}>
      <aside
        className="h-full w-full max-w-xl overflow-y-auto border-l border-stone-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <Badge variant="green">{formatEnum(task.status)}</Badge>
            <h2 className="mt-3 text-2xl font-semibold leading-tight">{task.title}</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">{task.description ?? ""}</p>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <InfoTile label="Priority" value={formatEnum(task.priority)} />
          <InfoTile label="Assignee" value={task.assignee?.name ?? "Unassigned"} />
          <InfoTile
            label="Due"
            value={task.dueDate ? format(new Date(task.dueDate), "MMM d") : "Unplanned"}
          />
        </div>
        <section className="mt-6">
          <h3 className="text-sm font-semibold">Status</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {statusOrder.map((status) => (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={task.status === status ? "primary" : "secondary"}
                disabled={updateStatusState.loading}
                onClick={() => handleStatus(status)}
              >
                {formatEnum(status)}
              </Button>
            ))}
          </div>
        </section>
        <section className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-stone-500" />
            <h3 className="text-sm font-semibold">Comments</h3>
          </div>
          <div className="divide-y divide-stone-200 rounded-lg border border-stone-200">
            {task.comments.map((item) => (
              <div key={item.id} className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <Avatar user={item.author} compact />
                  <span className="text-xs text-stone-500">
                    {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm leading-6 text-stone-700">{item.body}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} className="mt-4 space-y-3">
            <Textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Add a comment"
            />
            <Button disabled={addCommentState.loading || !comment.trim()}>
              {addCommentState.loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add comment
            </Button>
          </form>
        </section>
      </aside>
    </div>
  );
}
