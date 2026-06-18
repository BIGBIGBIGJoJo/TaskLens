import { GraphQLError } from "graphql";
import { Prisma } from "@/generated/prisma/client";

type ErrorCode =
  | "BAD_USER_INPUT"
  | "CONFLICT"
  | "FORBIDDEN"
  | "INTERNAL_SERVER_ERROR"
  | "NOT_FOUND"
  | "UNAUTHENTICATED";

export function gqlError(message: string, code: ErrorCode) {
  return new GraphQLError(message, {
    extensions: { code },
  });
}

export function invariant<T>(
  value: T | null | undefined,
  message: string,
  code: ErrorCode = "NOT_FOUND",
): T {
  if (value === null || value === undefined) {
    throw gqlError(message, code);
  }

  return value;
}

export async function normalizePrismaError<T>(
  promise: Promise<T>,
  messages: { conflict?: string; notFound?: string } = {},
) {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw gqlError(messages.conflict ?? "A resource with this value already exists.", "CONFLICT");
      }
      if (error.code === "P2025") {
        throw gqlError(messages.notFound ?? "Resource not found.", "NOT_FOUND");
      }
    }

    throw error;
  }
}
