import { randomUUID } from "node:crypto";
import { ActivityEventType, Role } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import {
  createTeamSchema,
  inviteMemberSchema,
  parseInput,
  updateMemberRoleSchema,
} from "@/graphql/validators";
import { createActivity, withTransaction } from "@/graphql/domain/shared";
import { gqlError, invariant, normalizePrismaError } from "@/lib/errors";
import { assertTeamRole, requireUser } from "@/lib/rbac";

export async function getMe(ctx: GraphQLContext) {
  const user = requireUser(ctx);
  return invariant(
    await ctx.prisma.user.findUnique({ where: { id: user.id } }),
    "User not found.",
  );
}

export async function listTeams(ctx: GraphQLContext) {
  const user = requireUser(ctx);
  return ctx.prisma.team.findMany({
    where: { memberships: { some: { userId: user.id } } },
    include: {
      memberships: { include: { user: true } },
      projects: { where: { archivedAt: null }, orderBy: { updatedAt: "desc" } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getTeam(ctx: GraphQLContext, id: string) {
  await assertTeamRole(ctx, id);
  return invariant(
    await ctx.prisma.team.findUnique({
      where: { id },
      include: { memberships: { include: { user: true } }, projects: true },
    }),
    "Team not found.",
  );
}

export async function createTeam(ctx: GraphQLContext, rawInput: unknown) {
  const user = requireUser(ctx);
  const input = parseInput(createTeamSchema, rawInput);

  return normalizePrismaError(
    ctx.prisma.$transaction(async (tx) => {
      const txCtx = withTransaction(ctx, tx);
      const team = await tx.team.create({
        data: {
          ...input,
          memberships: { create: { userId: user.id, role: Role.OWNER } },
        },
      });

      await createActivity(txCtx, {
        teamId: team.id,
        type: ActivityEventType.TEAM_CREATED,
        message: `${user.name ?? user.email} created ${team.name}`,
      });

      return team;
    }),
    { conflict: "A team with this slug already exists." },
  );
}

export async function inviteMember(ctx: GraphQLContext, rawInput: unknown) {
  const actor = requireUser(ctx);
  const input = parseInput(inviteMemberSchema, rawInput);
  const actorMembership = await assertTeamRole(ctx, input.teamId, Role.ADMIN);

  if (input.role === Role.OWNER && actorMembership.role !== Role.OWNER) {
    throw gqlError("Only owners can invite another owner.", "FORBIDDEN");
  }

  return normalizePrismaError(
    ctx.prisma.$transaction(async (tx) => {
      const txCtx = withTransaction(ctx, tx);
      const invitation = await tx.invitation.create({
        data: {
          ...input,
          token: randomUUID(),
          invitedById: actor.id,
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });

      await createActivity(txCtx, {
        teamId: input.teamId,
        type: ActivityEventType.MEMBER_INVITED,
        message: `${actor.name ?? "A teammate"} invited ${input.email} as ${input.role}`,
        metadata: { email: input.email, role: input.role },
      });

      return invitation;
    }),
    { conflict: "An invitation with this token already exists. Try again." },
  );
}

export async function updateMemberRole(ctx: GraphQLContext, rawInput: unknown) {
  const input = parseInput(updateMemberRoleSchema, rawInput);
  const target = invariant(
    await ctx.prisma.membership.findUnique({
      where: { id: input.membershipId },
      include: { user: true, team: true },
    }),
    "Membership not found.",
  );
  const actorMembership = await assertTeamRole(ctx, target.teamId, Role.ADMIN);

  if (target.role === Role.OWNER && actorMembership.role !== Role.OWNER) {
    throw gqlError("Only owners can update another owner.", "FORBIDDEN");
  }
  if (input.role === Role.OWNER && actorMembership.role !== Role.OWNER) {
    throw gqlError("Only owners can promote another owner.", "FORBIDDEN");
  }

  if (target.role === Role.OWNER && input.role !== Role.OWNER) {
    const ownerCount = await ctx.prisma.membership.count({
      where: { teamId: target.teamId, role: Role.OWNER },
    });
    if (ownerCount <= 1) {
      throw gqlError("A team must keep at least one owner.", "FORBIDDEN");
    }
  }

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const membership = await tx.membership.update({
      where: { id: input.membershipId },
      data: { role: input.role },
      include: { user: true, team: true },
    });

    await createActivity(txCtx, {
      teamId: target.teamId,
      type: ActivityEventType.MEMBER_ROLE_UPDATED,
      message: `${target.user.name ?? target.user.email} is now ${input.role}`,
      metadata: { userId: target.userId, role: input.role },
    });

    return membership;
  });
}
