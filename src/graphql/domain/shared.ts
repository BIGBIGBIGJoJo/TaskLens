import type { Prisma } from "@/generated/prisma/client";
import { ActivityEventType } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import { requireUser } from "@/lib/rbac";

export const includeTaskRelations = {
  assignee: true,
  reporter: true,
  labels: { include: { label: true } },
  comments: { where: { deletedAt: null }, include: { author: true }, orderBy: { createdAt: "asc" } },
  statusHistory: { include: { changedBy: true }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.TaskInclude;

export type TransactionContext = Omit<GraphQLContext, "prisma"> & {
  prisma: Prisma.TransactionClient;
};

export function withTransaction(
  ctx: GraphQLContext,
  prisma: Prisma.TransactionClient,
): TransactionContext {
  return { ...ctx, prisma };
}

export async function createActivity(
  ctx: GraphQLContext | TransactionContext,
  input: {
    teamId: string;
    projectId?: string | null;
    taskId?: string | null;
    type: ActivityEventType;
    message: string;
    metadata?: Prisma.InputJsonValue;
  },
) {
  const user = requireUser(ctx);
  return ctx.prisma.activityEvent.create({
    data: {
      ...input,
      userId: user.id,
    },
  });
}

export function paginationResult<T extends { id: string }>(items: T[], take: number) {
  const hasNextPage = items.length > take;
  const visible = hasNextPage ? items.slice(0, take) : items;

  return {
    items: visible,
    pageInfo: {
      hasNextPage,
      endCursor: visible.at(-1)?.id ?? null,
    },
  };
}

export function relationOrLoad<TParent extends Record<string, unknown>, TRelation>(
  parent: TParent,
  key: keyof TParent,
  loader: () => Promise<TRelation>,
) {
  return parent[key] ?? loader();
}

export function mapLabelJoin(join: { label: unknown }) {
  return join.label;
}
