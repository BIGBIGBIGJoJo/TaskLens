import {
  Activity,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Priority, TaskStatus, View } from "@/components/dashboard/types";

export const views: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "tasks", label: "Tasks", icon: CheckCircle2 },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "settings", label: "Settings", icon: Settings },
];

export const statusOrder: TaskStatus[] = [
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "DONE",
  "CANCELED",
];

export const priorityColors: Record<Priority, string> = {
  LOW: "#78716c",
  MEDIUM: "#0f766e",
  HIGH: "#d97706",
  URGENT: "#dc2626",
};

export const statusColors: Record<TaskStatus, string> = {
  BACKLOG: "#78716c",
  TODO: "#2563eb",
  IN_PROGRESS: "#0f766e",
  REVIEW: "#a16207",
  DONE: "#16a34a",
  CANCELED: "#dc2626",
};
