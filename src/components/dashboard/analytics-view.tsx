"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { priorityColors } from "@/components/dashboard/constants";
import { StatusTrendCard, WorkloadCard } from "@/components/dashboard/overview";
import type { DashboardAnalytics } from "@/components/dashboard/types";

export function AnalyticsView({ analytics }: { analytics: DashboardAnalytics }) {
  const priorityData = analytics?.priorityDistribution ?? [];
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
      <StatusTrendCard analytics={analytics} />
      <Card className="h-96">
        <CardHeader>
          <div>
            <CardTitle>Priority mix</CardTitle>
            <p className="mt-1 text-sm text-stone-500">Current project distribution</p>
          </div>
        </CardHeader>
        <ResponsiveContainer width="100%" height="78%">
          <PieChart>
            <Pie data={priorityData} dataKey="count" nameKey="priority" innerRadius={68} outerRadius={108}>
              {priorityData.map((entry) => (
                <Cell key={entry.priority} fill={priorityColors[entry.priority]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </Card>
      <div className="xl:col-span-2">
        <WorkloadCard analytics={analytics} />
      </div>
    </div>
  );
}
