import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { Role } from "@/generated/prisma/enums";
import { gqlError, invariant } from "@/lib/errors";

export type AuthenticatedUser = Pick<User, "id" | "email" | "name" | "image">;

export type AuthzContext = {
  prisma: PrismaClient | Prisma.TransactionClient;
  user: AuthenticatedUser | null;
};

const roleRank: Record<Role, number> = {
  [Role.VIEWER]: 0,
  [Role.MEMBER]: 1,
  [Role.ADMIN]: 2,
  [Role.OWNER]: 3,
};

export function canRolePerform(role: Role, minimumRole: Role) {
  return roleRank[role] >= roleRank[minimumRole];
}

export function requireUser(ctx: AuthzContext) {
  if (!ctx.user) {
    throw gqlError("You must be signed in to use TaskLens.", "UNAUTHENTICATED");
  }

  return ctx.user;
}

export async function getMembership(ctx: AuthzContext, teamId: string) {
  const user = requireUser(ctx);

  return ctx.prisma.membership.findUnique({
    where: { teamId_userId: { teamId, userId: user.id } },
    include: { team: true, user: true },
  });
}

export async function assertTeamRole(
  ctx: AuthzContext,
  teamId: string,
  minimumRole: Role = Role.VIEWER,
) {
  const membership = await getMembership(ctx, teamId);
  const authorizedMembership = invariant(
    membership,
    "You are not a member of this team.",
    "FORBIDDEN",
  );

  if (!canRolePerform(authorizedMembership.role, minimumRole)) {
    throw gqlError(`This action requires ${minimumRole} access.`, "FORBIDDEN");
  }

  return authorizedMembership;
}

export async function assertUserInTeam(
  ctx: AuthzContext,
  teamId: string,
  userId: string,
  minimumRole: Role = Role.VIEWER,
) {
  requireUser(ctx);
  const membership = invariant(
    await ctx.prisma.membership.findUnique({
      where: { teamId_userId: { teamId, userId } },
      include: { team: true, user: true },
    }),
    "User must belong to this team.",
    "BAD_USER_INPUT",
  );

  if (!canRolePerform(membership.role, minimumRole)) {
    throw gqlError(`User must have ${minimumRole} access in this team.`, "BAD_USER_INPUT");
  }

  return membership;
}

export async function assertProjectRole(
  ctx: AuthzContext,
  projectId: string,
  minimumRole: Role = Role.VIEWER,
) {
  const project = invariant(
    await ctx.prisma.project.findUnique({
      where: { id: projectId },
    }),
    "Project not found.",
  );
  const membership = await assertTeamRole(ctx, project.teamId, minimumRole);

  return { project, membership };
}

export async function assertTaskRole(
  ctx: AuthzContext,
  taskId: string,
  minimumRole: Role = Role.VIEWER,
) {
  const task = invariant(
    await ctx.prisma.task.findUnique({
      where: { id: taskId },
      include: { project: true },
    }),
    "Task not found.",
  );
  const membership = await assertTeamRole(ctx, task.project.teamId, minimumRole);

  return { task, membership };
}

export function assertOwnerOrSelf(
  actorRole: Role,
  actorUserId: string,
  targetUserId: string,
) {
  if (actorUserId === targetUserId) return;
  if (canRolePerform(actorRole, Role.ADMIN)) return;
  throw gqlError("You can only update your own resource.", "FORBIDDEN");
}

export async function assertLabelIdsBelongToProject(
  ctx: AuthzContext,
  projectId: string,
  labelIds?: readonly string[] | null,
) {
  if (!labelIds?.length) return [];

  const uniqueLabelIds = [...new Set(labelIds)];
  const labels = await ctx.prisma.label.findMany({
    where: {
      id: { in: uniqueLabelIds },
      projectId,
    },
  });

  if (labels.length !== uniqueLabelIds.length) {
    throw gqlError("Every label must belong to the selected project.", "BAD_USER_INPUT");
  }

  return uniqueLabelIds;
}

export async function assertVisibleUserMemberships(ctx: AuthzContext, targetUserId: string) {
  const viewer = requireUser(ctx);

  if (viewer.id === targetUserId) {
    return ctx.prisma.membership.findMany({
      where: { userId: targetUserId },
      include: { team: true, user: true },
    });
  }

  const viewerMemberships = await ctx.prisma.membership.findMany({
    where: { userId: viewer.id },
    select: { teamId: true },
  });

  const visibleTeamIds = viewerMemberships.map((membership) => membership.teamId);
  if (visibleTeamIds.length === 0) return [];

  return ctx.prisma.membership.findMany({
    where: {
      userId: targetUserId,
      teamId: { in: visibleTeamIds },
    },
    include: { team: true, user: true },
  });
}
