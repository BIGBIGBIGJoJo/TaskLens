import type {
  BootstrapQuery,
  DashboardQuery,
  Priority,
  TaskStatus,
} from "@/generated/graphql/graphql";

export type View = "overview" | "projects" | "tasks" | "analytics" | "activity" | "settings";

export type DashboardAnalytics = DashboardQuery["taskAnalytics"] | undefined;
export type DashboardTask = DashboardQuery["tasks"]["items"][number];
export type DashboardActivity = DashboardQuery["activityFeed"]["items"][number];
export type DashboardProject = DashboardQuery["projects"][number];
export type BootstrapTeam = BootstrapQuery["teams"][number];
export type BootstrapMembership = BootstrapTeam["memberships"][number];
export type BootstrapProject = BootstrapTeam["projects"][number];
export type ProjectListItem = DashboardProject | BootstrapProject;
export type ProjectLabel = ProjectListItem["labels"][number];

export type { Priority, TaskStatus };
