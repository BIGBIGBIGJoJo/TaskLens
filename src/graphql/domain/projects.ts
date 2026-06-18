import { ActivityEventType, Role } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import {
  createProjectSchema,
  parseInput,
  updateProjectSchema,
} from "@/graphql/validators";
import { createActivity, withTransaction } from "@/graphql/domain/shared";
import { normalizePrismaError } from "@/lib/errors";
import { assertProjectRole, assertTeamRole, requireUser } from "@/lib/rbac";

export async function listProjects(ctx: GraphQLContext, teamId: string) {
  await assertTeamRole(ctx, teamId);
  return ctx.prisma.project.findMany({
    where: { teamId },
    orderBy: [{ archivedAt: "asc" }, { updatedAt: "desc" }],
  });
}

export async function getProject(ctx: GraphQLContext, id: string) {
  const { project } = await assertProjectRole(ctx, id);
  return project;
}

export async function createProject(ctx: GraphQLContext, rawInput: unknown) {
  const actor = requireUser(ctx);
  const input = parseInput(createProjectSchema, rawInput);
  await assertTeamRole(ctx, input.teamId, Role.MEMBER);

  return normalizePrismaError(
    ctx.prisma.$transaction(async (tx) => {
      const txCtx = withTransaction(ctx, tx);
      const project = await tx.project.create({
        data: {
          teamId: input.teamId,
          createdById: actor.id,
          name: input.name,
          key: input.key,
          description: input.description,
          color: input.color ?? "#0F766E",
        },
      });

      await createActivity(txCtx, {
        teamId: input.teamId,
        projectId: project.id,
        type: ActivityEventType.PROJECT_CREATED,
        message: `${actor.name ?? "A teammate"} created ${project.name}`,
      });

      return project;
    }),
    { conflict: "A project with this key already exists in the team." },
  );
}

export async function updateProject(ctx: GraphQLContext, rawInput: unknown) {
  const actor = requireUser(ctx);
  const input = parseInput(updateProjectSchema, rawInput);
  const { project } = await assertProjectRole(ctx, input.id, Role.MEMBER);

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const updated = await tx.project.update({
      where: { id: input.id },
      data: {
        name: input.name ?? undefined,
        description: input.description ?? undefined,
        color: input.color ?? undefined,
      },
    });

    await createActivity(txCtx, {
      teamId: project.teamId,
      projectId: project.id,
      type: ActivityEventType.PROJECT_UPDATED,
      message: `${actor.name ?? "A teammate"} updated ${updated.name}`,
    });

    return updated;
  });
}

export async function archiveProject(ctx: GraphQLContext, id: string) {
  const actor = requireUser(ctx);
  const { project } = await assertProjectRole(ctx, id, Role.ADMIN);

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const archived = await tx.project.update({
      where: { id },
      data: { archivedAt: new Date() },
    });

    await createActivity(txCtx, {
      teamId: project.teamId,
      projectId: project.id,
      type: ActivityEventType.PROJECT_ARCHIVED,
      message: `${actor.name ?? "A teammate"} archived ${project.name}`,
    });

    return archived;
  });
}
