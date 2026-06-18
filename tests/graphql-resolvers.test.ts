import { describe, expect, it } from "vitest";
import { resolvers } from "@/graphql/resolvers";

describe("GraphQL resolver auth", () => {
  it("rejects unauthenticated me query", async () => {
    await expect(
      resolvers.Query.me(
        {},
        {},
        {
          user: null,
          prisma: {} as never,
        },
      ),
    ).rejects.toMatchObject({
      extensions: { code: "UNAUTHENTICATED" },
    });
  });
});
