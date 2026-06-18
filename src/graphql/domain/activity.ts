import type { GraphQLContext } from "@/graphql/context";
import { paginationSchema, parseInput } from "@/graphql/validators";
import { paginationResult } from "@/graphql/domain/shared";
import { assertTeamRole } from "@/lib/rbac";

export async function activityFeed(
  ctx: GraphQLContext,
  args: { teamId: string; pagination?: unknown },
) {
  await assertTeamRole(ctx, args.teamId);
  const pagination = parseInput(paginationSchema, args.pagination);
  const where = { teamId: args.teamId };
  const [items, totalCount] = await Promise.all([
    ctx.prisma.activityEvent.findMany({
      where,
      include: { user: true, project: true, task: true },
      orderBy: { createdAt: "desc" },
      take: pagination.take + 1,
      ...(pagination.cursor ? { cursor: { id: pagination.cursor }, skip: 1 } : {}),
    }),
    ctx.prisma.activityEvent.count({ where }),
  ]);

  return {
    ...paginationResult(items, pagination.take),
    totalCount,
  };
}
