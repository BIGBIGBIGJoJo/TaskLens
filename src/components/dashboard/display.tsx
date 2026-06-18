"use client";

import { format, isPast } from "date-fns";
import { Loader2 } from "lucide-react";
import { signOut } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import type { Priority, TaskStatus } from "@/components/dashboard/types";
import { cn, formatEnum, initials } from "@/lib/utils";

export function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-200 p-3">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-stone-950">{value}</p>
    </div>
  );
}

export function Avatar({
  user,
  compact = false,
}: {
  user?: { name?: string | null; email?: string | null; image?: string | null } | null;
  compact?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-semibold text-stone-700",
          compact ? "h-7 w-7" : "h-8 w-8",
        )}
      >
        {initials(user?.name ?? user?.email)}
      </span>
      {!compact && (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-stone-900">
            {user?.name ?? "Unassigned"}
          </p>
          <p className="truncate text-xs text-stone-500">{user?.email ?? ""}</p>
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  const variant =
    status === "DONE" ? "green" : status === "REVIEW" ? "amber" : status === "CANCELED" ? "red" : "blue";
  return <Badge variant={variant}>{formatEnum(status)}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const variant =
    priority === "URGENT" ? "red" : priority === "HIGH" ? "amber" : priority === "MEDIUM" ? "green" : "neutral";
  return <Badge variant={variant}>{formatEnum(priority)}</Badge>;
}

export function DueDate({ value }: { value?: string | null }) {
  if (!value) return <span>No date</span>;
  const date = new Date(value);
  const overdue = isPast(date);
  return <span className={overdue ? "font-medium text-red-700" : ""}>{format(date, "MMM d")}</span>;
}

export function LoadingWorkspace({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn("flex items-center justify-center text-stone-600", compact ? "h-96" : "min-h-screen")}>
      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
      Loading workspace
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 p-6">
      <Card className="max-w-xl">
        <CardTitle>Workspace unavailable</CardTitle>
        <p className="mt-3 text-sm leading-6 text-stone-600">{message}</p>
        <Button className="mt-5" onClick={() => signOut()}>
          Sign out
        </Button>
      </Card>
    </main>
  );
}
