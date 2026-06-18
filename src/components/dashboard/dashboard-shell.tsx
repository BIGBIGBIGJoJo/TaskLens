"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { CircleDot, ShieldCheck } from "lucide-react";
import { BOOTSTRAP_QUERY, DASHBOARD_QUERY } from "@/graphql/operations";
import { ActivityView } from "@/components/dashboard/activity-view";
import { AnalyticsView } from "@/components/dashboard/analytics-view";
import { views } from "@/components/dashboard/constants";
import { ErrorState, LoadingWorkspace } from "@/components/dashboard/display";
import { Overview } from "@/components/dashboard/overview";
import { ProjectsView } from "@/components/dashboard/projects-view";
import { SettingsView } from "@/components/dashboard/settings-view";
import { TaskDrawer } from "@/components/dashboard/task-drawer";
import { TaskWorkspace } from "@/components/dashboard/task-workspace";
import { TopBar } from "@/components/dashboard/top-bar";
import type { ProjectListItem, View } from "@/components/dashboard/types";
import { cn, formatEnum } from "@/lib/utils";

export function DashboardShell() {
  const [activeView, setActiveView] = useState<View>("overview");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");

  const bootstrap = useQuery(BOOTSTRAP_QUERY);
  const teams = bootstrap.data?.teams ?? [];
  const selectedTeam = teams.find((team) => team.id === selectedTeamId) ?? teams[0];
  const teamProjects = selectedTeam?.projects ?? [];
  const selectedProject =
    teamProjects.find((project) => project.id === selectedProjectId) ?? teamProjects[0];

  const dashboard = useQuery(DASHBOARD_QUERY, {
    variables: {
      teamId: selectedTeam?.id ?? "",
      projectId: selectedProject?.id ?? "",
      taskTake: 12,
    },
    skip: !selectedTeam?.id || !selectedProject?.id,
    pollInterval: 15000,
  });

  const tasks = dashboard.data?.tasks.items ?? [];
  const analytics = dashboard.data?.taskAnalytics;
  const projects: readonly ProjectListItem[] = dashboard.data?.projects ?? teamProjects;
  const activity = dashboard.data?.activityFeed.items ?? [];
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;

  const userMembership = bootstrap.data?.me.memberships.find(
    (membership) => membership.team.id === selectedTeam?.id,
  );

  if (bootstrap.loading && !bootstrap.data) {
    return <LoadingWorkspace />;
  }

  if (bootstrap.error) {
    return <ErrorState message={bootstrap.error.message} />;
  }

  return (
    <main className="flex min-h-screen bg-[#f7f6f1] text-stone-950">
      <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-[#fbfaf7] p-4 lg:flex lg:flex-col">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-800 text-white">
            <CircleDot className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">TaskLens</p>
            <p className="text-xs text-stone-500">Operational Canvas</p>
          </div>
        </div>
        <nav className="space-y-1">
          {views.map((view) => {
            const Icon = view.icon;
            return (
              <button
                key={view.id}
                onClick={() => setActiveView(view.id)}
                className={cn(
                  "flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-stone-600 transition",
                  activeView === view.id
                    ? "bg-stone-900 text-white"
                    : "hover:bg-stone-100 hover:text-stone-950",
                )}
              >
                <Icon className="h-4 w-4" />
                {view.label}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-stone-500">Role</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm font-semibold">
              {formatEnum(userMembership?.role ?? "VIEWER")}
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <TopBar
          activeView={activeView}
          teams={teams}
          projects={projects}
          selectedTeamId={selectedTeam?.id ?? ""}
          selectedProjectId={selectedProject?.id ?? ""}
          onTeamChange={(teamId) => {
            setSelectedTeamId(teamId);
            const nextTeam = teams.find((team) => team.id === teamId);
            setSelectedProjectId(nextTeam?.projects[0]?.id ?? "");
            setSelectedTaskId("");
          }}
          onProjectChange={(projectId) => {
            setSelectedProjectId(projectId);
            setSelectedTaskId("");
          }}
        />
        <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
          {dashboard.loading && !dashboard.data ? (
            <LoadingWorkspace compact />
          ) : dashboard.error ? (
            <ErrorState message={dashboard.error.message} />
          ) : (
            <>
              {activeView === "overview" && (
                <Overview
                  analytics={analytics}
                  tasks={tasks}
                  projects={projects}
                  activity={activity}
                  selectedProjectId={selectedProject?.id ?? ""}
                  selectedProjectName={selectedProject?.name ?? "Project"}
                  onSelectTask={setSelectedTaskId}
                />
              )}
              {activeView === "projects" && (
                <ProjectsView
                  projects={projects}
                  tasks={tasks}
                  selectedProjectId={selectedProject?.id ?? ""}
                />
              )}
              {activeView === "tasks" && (
                <TaskWorkspace
                  projectId={selectedProject?.id ?? ""}
                  tasks={tasks}
                  labels={selectedProject?.labels ?? []}
                  onSelectTask={setSelectedTaskId}
                />
              )}
              {activeView === "analytics" && <AnalyticsView analytics={analytics} />}
              {activeView === "activity" && <ActivityView items={activity} />}
              {activeView === "settings" && (
                <SettingsView team={selectedTeam} members={selectedTeam?.memberships ?? []} />
              )}
            </>
          )}
        </div>
      </section>

      {selectedTask && (
        <TaskDrawer
          task={selectedTask}
          onClose={() => setSelectedTaskId("")}
          onStatusChange={() => {
            void dashboard.refetch();
          }}
        />
      )}
    </main>
  );
}
