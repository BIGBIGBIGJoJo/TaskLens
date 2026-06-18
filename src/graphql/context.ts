import { getServerSession } from "next-auth";
import type { AuthenticatedUser } from "@/lib/rbac";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type GraphQLContext = {
  prisma: typeof prisma;
  user: AuthenticatedUser | null;
};

export async function createGraphQLContext(): Promise<GraphQLContext> {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const email = session?.user?.email;

  const user =
    userId || email
      ? await prisma.user.findFirst({
          where: userId ? { id: userId } : { email },
          select: { id: true, email: true, name: true, image: true },
        })
      : null;

  return {
    prisma,
    user,
  };
}
