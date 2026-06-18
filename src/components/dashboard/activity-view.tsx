"use client";

import { formatDistanceToNow } from "date-fns";
import { Activity } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/dashboard/display";
import type { DashboardActivity } from "@/components/dashboard/types";

export function ActivityView({
  items,
  compact = false,
}: {
  items: readonly DashboardActivity[];
  compact?: boolean;
}) {
  return (
    <Card className={compact ? "" : "max-w-4xl"}>
      <CardHeader>
        <div>
          <CardTitle>Recent activity</CardTitle>
          <p className="mt-1 text-sm text-stone-500">Audit events from GraphQL mutations</p>
        </div>
        <Activity className="h-5 w-5 text-stone-400" />
      </CardHeader>
      <div className="divide-y divide-stone-200">
        {items.map((item) => (
          <div key={item.id} className="flex gap-3 py-3">
            <Avatar user={item.user} compact />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-stone-900">{item.message}</p>
              <p className="mt-1 text-xs text-stone-500">
                {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
