// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADD_COMMENT_MUTATION, UPDATE_TASK_STATUS_MUTATION } from "@/graphql/operations";
import { AuthGate } from "@/components/dashboard/auth-gate";
import { ActivityView } from "@/components/dashboard/activity-view";
import { ErrorState, LoadingWorkspace } from "@/components/dashboard/display";
import { Overview } from "@/components/dashboard/overview";
import { TaskDrawer } from "@/components/dashboard/task-drawer";
import type {
  DashboardActivity,
  DashboardAnalytics,
  DashboardTask,
  ProjectListItem,
} from "@/components/dashboard/types";

const signInMock = vi.hoisted(() => vi.fn());
const signOutMock = vi.hoisted(() => vi.fn());
const useMutationMock = vi.hoisted(() => vi.fn());

vi.mock("next-auth/react", () => ({
  signIn: signInMock,
  signOut: signOutMock,
  useSession: vi.fn(),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: useMutationMock,
}));

vi.mock("recharts", () => {
  function Container({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }

  function Primitive() {
    return <div />;
  }

  return {
    Bar: Primitive,
    BarChart: Container,
    CartesianGrid: Primitive,
    Cell: Primitive,
    Line: Primitive,
    LineChart: Container,
    Pie: Container,
    PieChart: Container,
    ResponsiveContainer: Container,
    Tooltip: Primitive,
    XAxis: Primitive,
    YAxis: Primitive,
  };
});

const analytics: DashboardAnalytics = {
  completionRate: 88,
  overdueCount: 3,
  openTaskCount: 7,
  cycleTimeDays: 2.4,
  workloadByAssignee: [{ assigneeId: "user-1", assigneeName: "Alex", openTaskCount: 4 }],
  statusTrend: [
    {
      date: "2026-06-17",
      backlog: 1,
      todo: 2,
      inProgress: 3,
      review: 1,
      done: 5,
      canceled: 0,
    },
  ],
  priorityDistribution: [{ priority: "HIGH", count: 2 }],
};

const task: DashboardTask = {
  id: "task-1",
  title: "Ship resolver split",
  description: "Keep public schema stable",
  status: "TODO",
  priority: "HIGH",
  dueDate: "2026-06-18T00:00:00.000Z",
  createdAt: "2026-06-17T00:00:00.000Z",
  updatedAt: "2026-06-17T00:00:00.000Z",
  assignee: {
    id: "user-1",
    name: "Alex Rivera",
    email: "alex@example.com",
    image: null,
  },
  reporter: {
    id: "user-1",
    name: "Alex Rivera",
    email: "alex@example.com",
    image: null,
  },
  labels: [{ id: "label-1", name: "Backend", color: "#0f766e" }],
  comments: [
    {
      id: "comment-1",
      body: "Looks consistent.",
      createdAt: "2026-06-17T00:00:00.000Z",
      author: {
        id: "user-2",
        name: "Mina Chen",
        email: "mina@example.com",
        image: null,
      },
    },
  ],
};

describe("dashboard components", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders demo and GitHub auth actions", () => {
    render(<AuthGate />);

    expect(screen.getByRole("button", { name: /demo sign in/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /github oauth/i }));
    expect(signInMock).toHaveBeenCalledWith("github");
  });

  it("renders overview metrics from typed dashboard data", () => {
    const projects: ProjectListItem[] = [
      {
        id: "project-1",
        teamId: "team-1",
        name: "Platform",
        key: "PLAT",
        description: "Core API",
        color: "#0f766e",
        archivedAt: null,
        labels: [],
      },
    ];
    const activity: DashboardActivity[] = [];

    render(
      <Overview
        analytics={analytics}
        tasks={[task]}
        projects={projects}
        activity={activity}
        selectedProjectId="project-1"
        selectedProjectName="Platform"
        onSelectTask={vi.fn()}
      />,
    );

    expect(screen.getByText("88%")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("2.4d")).toBeInTheDocument();
    expect(screen.getByText("Ship resolver split")).toBeInTheDocument();
  });

  it("calls task drawer status and comment mutations", async () => {
    const updateStatus = vi.fn().mockResolvedValue({ data: {} });
    const addComment = vi.fn().mockResolvedValue({ data: {} });
    const onStatusChange = vi.fn();

    useMutationMock.mockImplementation((document) => {
      if (document === UPDATE_TASK_STATUS_MUTATION) {
        return [updateStatus, { loading: false }];
      }
      if (document === ADD_COMMENT_MUTATION) {
        return [addComment, { loading: false }];
      }
      return [vi.fn(), { loading: false }];
    });

    render(<TaskDrawer task={task} onClose={vi.fn()} onStatusChange={onStatusChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() =>
      expect(updateStatus).toHaveBeenCalledWith({
        variables: { id: "task-1", status: "DONE" },
      }),
    );

    fireEvent.change(screen.getByPlaceholderText("Add a comment"), {
      target: { value: "Ready for QA" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add comment/i }));
    await waitFor(() =>
      expect(addComment).toHaveBeenCalledWith({
        variables: { taskId: "task-1", body: "Ready for QA" },
      }),
    );
    expect(onStatusChange).toHaveBeenCalledTimes(2);
  });

  it("renders empty, loading, and error states without collapsing", () => {
    render(
      <>
        <ActivityView items={[]} />
        <LoadingWorkspace compact />
        <ErrorState message="Database unavailable" />
      </>,
    );

    expect(screen.getByText("Recent activity")).toBeInTheDocument();
    expect(screen.getByText("Loading workspace")).toBeInTheDocument();
    expect(screen.getByText("Database unavailable")).toBeInTheDocument();
  });
});
