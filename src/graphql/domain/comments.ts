import { ActivityEventType, Role } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import { commentBodySchema, parseInput } from "@/graphql/validators";
import { createActivity, withTransaction } from "@/graphql/domain/shared";
import { invariant } from "@/lib/errors";
import { assertOwnerOrSelf, assertTaskRole, assertTeamRole, requireUser } from "@/lib/rbac";

export async function addComment(
  ctx: GraphQLContext,
  args: { taskId: string; body: string },
) {
  const actor = requireUser(ctx);
  const { task } = await assertTaskRole(ctx, args.taskId, Role.MEMBER);
  const input = parseInput(commentBodySchema, { body: args.body });

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const comment = await tx.comment.create({
      data: {
        taskId: args.taskId,
        authorId: actor.id,
        body: input.body,
      },
      include: { author: true, task: true },
    });

    await createActivity(txCtx, {
      teamId: task.project.teamId,
      projectId: task.projectId,
      taskId: task.id,
      type: ActivityEventType.TASK_COMMENTED,
      message: `${actor.name ?? "A teammate"} commented on ${task.title}`,
      metadata: { commentId: comment.id },
    });

    return comment;
  });
}

export async function updateComment(
  ctx: GraphQLContext,
  args: { id: string; body: string },
) {
  const actor = requireUser(ctx);
  const input = parseInput(commentBodySchema, { body: args.body });
  const comment = invariant(
    await ctx.prisma.comment.findUnique({
      where: { id: args.id },
      include: { task: { include: { project: true } }, author: true },
    }),
    "Comment not found.",
  );
  const membership = await assertTeamRole(ctx, comment.task.project.teamId, Role.VIEWER);
  assertOwnerOrSelf(membership.role, actor.id, comment.authorId);

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const updated = await tx.comment.update({
      where: { id: args.id },
      data: { body: input.body },
      include: { author: true, task: true },
    });

    await createActivity(txCtx, {
      teamId: comment.task.project.teamId,
      projectId: comment.task.projectId,
      taskId: comment.taskId,
      type: ActivityEventType.COMMENT_UPDATED,
      message: `${actor.name ?? "A teammate"} updated a comment`,
      metadata: { commentId: comment.id },
    });

    return updated;
  });
}

export async function deleteComment(ctx: GraphQLContext, id: string) {
  const actor = requireUser(ctx);
  const comment = invariant(
    await ctx.prisma.comment.findUnique({
      where: { id },
      include: { task: { include: { project: true } }, author: true },
    }),
    "Comment not found.",
  );
  const membership = await assertTeamRole(ctx, comment.task.project.teamId, Role.VIEWER);
  assertOwnerOrSelf(membership.role, actor.id, comment.authorId);

  return ctx.prisma.$transaction(async (tx) => {
    const txCtx = withTransaction(ctx, tx);
    const updated = await tx.comment.update({
      where: { id },
      data: { deletedAt: new Date() },
      include: { author: true, task: true },
    });

    await createActivity(txCtx, {
      teamId: comment.task.project.teamId,
      projectId: comment.task.projectId,
      taskId: comment.taskId,
      type: ActivityEventType.COMMENT_DELETED,
      message: `${actor.name ?? "A teammate"} deleted a comment`,
      metadata: { commentId: comment.id },
    });

    return updated;
  });
}
