"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { DashboardTask, ProjectListItem } from "@/components/dashboard/types";

export function ProjectsView({
  projects,
  tasks,
  selectedProjectId,
}: {
  projects: readonly ProjectListItem[];
  tasks: readonly DashboardTask[];
  selectedProjectId: string;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {projects.map((project) => {
        const count = project.id === selectedProjectId ? tasks.length : 0;
        return (
          <Card key={project.id}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div
                  className="mb-3 h-2 w-12 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                <h2 className="text-lg font-semibold">{project.name}</h2>
                <p className="mt-2 min-h-12 text-sm leading-6 text-stone-500">
                  {project.description}
                </p>
              </div>
              <Badge variant={project.archivedAt ? "amber" : "green"}>
                {project.archivedAt ? "Archived" : project.key}
              </Badge>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-stone-200 pt-4">
              <span className="text-sm text-stone-500">Visible tasks</span>
              <span className="text-2xl font-semibold">{count}</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
