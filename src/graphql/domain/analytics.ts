import type { GraphQLContext } from "@/graphql/context";
import { getTaskAnalytics } from "@/lib/analytics";
import { assertProjectRole } from "@/lib/rbac";

export async function taskAnalytics(
  ctx: GraphQLContext,
  args: { projectId: string; range?: number },
) {
  await assertProjectRole(ctx, args.projectId);
  return getTaskAnalytics(ctx.prisma, args.projectId, Math.min(args.range ?? 14, 60));
}
