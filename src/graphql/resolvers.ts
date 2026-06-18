import { DateTimeResolver, JSONResolver } from "graphql-scalars";
import { TaskStatus } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import { activityFeed } from "@/graphql/domain/activity";
import { taskAnalytics } from "@/graphql/domain/analytics";
import { addComment, deleteComment, updateComment } from "@/graphql/domain/comments";
import {
  createProject,
  getProject,
  listProjects,
  archiveProject,
  updateProject,
} from "@/graphql/domain/projects";
import { mapLabelJoin, relationOrLoad } from "@/graphql/domain/shared";
import {
  createTeam,
  getMe,
  getTeam,
  inviteMember,
  listTeams,
  updateMemberRole,
} from "@/graphql/domain/teams";
import {
  assignTask,
  createTask,
  getTask,
  listTasks,
  updateTask,
  updateTaskStatus,
} from "@/graphql/domain/tasks";
import { gqlError } from "@/lib/errors";
import {
  assertProjectRole,
  assertTeamRole,
  assertVisibleUserMemberships,
} from "@/lib/rbac";

export const resolvers = {
  DateTime: DateTimeResolver,
  JSON: JSONResolver,

  Query: {
    me: (_: unknown, __: unknown, ctx: GraphQLContext) => getMe(ctx),
    teams: (_: unknown, __: unknown, ctx: GraphQLContext) => listTeams(ctx),
    team: (_: unknown, args: { id: string }, ctx: GraphQLContext) => getTeam(ctx, args.id),
    projects: (_: unknown, args: { teamId: string }, ctx: GraphQLContext) =>
      listProjects(ctx, args.teamId),
    project: (_: unknown, args: { id: string }, ctx: GraphQLContext) =>
      getProject(ctx, args.id),
    tasks: (
      _: unknown,
      args: { projectId: string; filter?: unknown; pagination?: unknown },
      ctx: GraphQLContext,
    ) => listTasks(ctx, args),
    task: (_: unknown, args: { id: string }, ctx: GraphQLContext) => getTask(ctx, args.id),
    activityFeed: (
      _: unknown,
      args: { teamId: string; pagination?: unknown },
      ctx: GraphQLContext,
    ) => activityFeed(ctx, args),
    taskAnalytics: (
      _: unknown,
      args: { projectId: string; range?: number },
      ctx: GraphQLContext,
    ) => taskAnalytics(ctx, args),
  },

  Mutation: {
    createTeam: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      createTeam(ctx, args.input),
    inviteMember: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      inviteMember(ctx, args.input),
    updateMemberRole: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      updateMemberRole(ctx, args.input),
    createProject: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      createProject(ctx, args.input),
    updateProject: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      updateProject(ctx, args.input),
    archiveProject: (_: unknown, args: { id: string }, ctx: GraphQLContext) =>
      archiveProject(ctx, args.id),
    createTask: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      createTask(ctx, args.input),
    updateTask: (_: unknown, args: { input: unknown }, ctx: GraphQLContext) =>
      updateTask(ctx, args.input),
    updateTaskStatus: (
      _: unknown,
      args: { id: string; status: TaskStatus },
      ctx: GraphQLContext,
    ) => updateTaskStatus(ctx, args.id, args.status),
    assignTask: (
      _: unknown,
      args: { id: string; assigneeId?: string | null },
      ctx: GraphQLContext,
    ) => assignTask(ctx, args),
    addComment: (
      _: unknown,
      args: { taskId: string; body: string },
      ctx: GraphQLContext,
    ) => addComment(ctx, args),
    updateComment: (
      _: unknown,
      args: { id: string; body: string },
      ctx: GraphQLContext,
    ) => updateComment(ctx, args),
    deleteComment: (_: unknown, args: { id: string }, ctx: GraphQLContext) =>
      deleteComment(ctx, args.id),
  },

  Subscription: {
    taskChanged: {
      subscribe() {
        throw gqlError(
          "WebSocket subscriptions are documented as a deployment-dependent extension. The MVP uses Apollo polling.",
          "INTERNAL_SERVER_ERROR",
        );
      },
    },
    commentAdded: {
      subscribe() {
        throw gqlError(
          "WebSocket subscriptions are documented as a deployment-dependent extension. The MVP uses Apollo polling.",
          "INTERNAL_SERVER_ERROR",
        );
      },
    },
    activityCreated: {
      subscribe() {
        throw gqlError(
          "WebSocket subscriptions are documented as a deployment-dependent extension. The MVP uses Apollo polling.",
          "INTERNAL_SERVER_ERROR",
        );
      },
    },
  },

  User: {
    memberships(parent: { id: string }, _: unknown, ctx: GraphQLContext) {
      return assertVisibleUserMemberships(ctx, parent.id);
    },
  },

  Team: {
    async memberships(
      parent: { id: string; memberships?: unknown },
      _: unknown,
      ctx: GraphQLContext,
    ) {
      await assertTeamRole(ctx, parent.id);
      return relationOrLoad(parent, "memberships", () =>
        ctx.prisma.membership.findMany({
          where: { teamId: parent.id },
          include: { user: true, team: true },
        }),
      );
    },
    async projects(parent: { id: string; projects?: unknown }, _: unknown, ctx: GraphQLContext) {
      await assertTeamRole(ctx, parent.id);
      return relationOrLoad(parent, "projects", () =>
        ctx.prisma.project.findMany({
          where: { teamId: parent.id },
          orderBy: { updatedAt: "desc" },
        }),
      );
    },
  },

  Membership: {
    user(parent: { userId: string; user?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "user", () =>
        ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.userId } }),
      );
    },
    team(parent: { teamId: string; team?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "team", () =>
        ctx.prisma.team.findUniqueOrThrow({ where: { id: parent.teamId } }),
      );
    },
  },

  Project: {
    team(parent: { teamId: string; team?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "team", () =>
        ctx.prisma.team.findUniqueOrThrow({ where: { id: parent.teamId } }),
      );
    },
    async tasks(parent: { id: string }, _: unknown, ctx: GraphQLContext) {
      await assertProjectRole(ctx, parent.id);
      return ctx.prisma.task.findMany({
        where: { projectId: parent.id },
        orderBy: { updatedAt: "desc" },
      });
    },
    async labels(parent: { id: string }, _: unknown, ctx: GraphQLContext) {
      await assertProjectRole(ctx, parent.id);
      return ctx.prisma.label.findMany({ where: { projectId: parent.id } });
    },
  },

  Task: {
    assignee(
      parent: { assigneeId?: string | null; assignee?: unknown },
      _: unknown,
      ctx: GraphQLContext,
    ) {
      if (parent.assignee !== undefined) return parent.assignee;
      if (!parent.assigneeId) return null;
      return ctx.prisma.user.findUnique({ where: { id: parent.assigneeId } });
    },
    reporter(parent: { reporterId: string; reporter?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "reporter", () =>
        ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.reporterId } }),
      );
    },
    labels(parent: { id: string; labels?: { label: unknown }[] }, _: unknown, ctx: GraphQLContext) {
      if (parent.labels) return parent.labels.map(mapLabelJoin);
      return ctx.prisma.taskLabel
        .findMany({ where: { taskId: parent.id }, include: { label: true } })
        .then((joins) => joins.map(mapLabelJoin));
    },
    comments(parent: { id: string; comments?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "comments", () =>
        ctx.prisma.comment.findMany({
          where: { taskId: parent.id, deletedAt: null },
          include: { author: true },
          orderBy: { createdAt: "asc" },
        }),
      );
    },
    statusHistory(
      parent: { id: string; statusHistory?: unknown },
      _: unknown,
      ctx: GraphQLContext,
    ) {
      return relationOrLoad(parent, "statusHistory", () =>
        ctx.prisma.taskStatusHistory.findMany({
          where: { taskId: parent.id },
          include: { changedBy: true },
          orderBy: { createdAt: "asc" },
        }),
      );
    },
  },

  Comment: {
    author(parent: { authorId: string; author?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "author", () =>
        ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.authorId } }),
      );
    },
    task(parent: { taskId: string; task?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "task", () =>
        ctx.prisma.task.findUniqueOrThrow({ where: { id: parent.taskId } }),
      );
    },
  },

  ActivityEvent: {
    user(parent: { userId: string; user?: unknown }, _: unknown, ctx: GraphQLContext) {
      return relationOrLoad(parent, "user", () =>
        ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.userId } }),
      );
    },
    project(
      parent: { projectId?: string | null; project?: unknown },
      _: unknown,
      ctx: GraphQLContext,
    ) {
      if (parent.project !== undefined) return parent.project;
      if (!parent.projectId) return null;
      return ctx.prisma.project.findUnique({ where: { id: parent.projectId } });
    },
    task(parent: { taskId?: string | null; task?: unknown }, _: unknown, ctx: GraphQLContext) {
      if (parent.task !== undefined) return parent.task;
      if (!parent.taskId) return null;
      return ctx.prisma.task.findUnique({ where: { id: parent.taskId } });
    },
  },

  TaskStatusHistory: {
    changedBy(
      parent: { changedById: string; changedBy?: unknown },
      _: unknown,
      ctx: GraphQLContext,
    ) {
      return relationOrLoad(parent, "changedBy", () =>
        ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.changedById } }),
      );
    },
  },
};
