import { z } from "zod";
import { Priority, Role, TaskStatus } from "@/generated/prisma/enums";
import { gqlError } from "@/lib/errors";

const id = z.string().min(1);
const optionalDate = z
  .union([z.date(), z.string().datetime()])
  .optional()
  .nullable()
  .transform((value) => (value ? new Date(value) : null));

const updateDate = z
  .union([z.date(), z.string().datetime()])
  .optional()
  .nullable()
  .transform((value) => {
    if (value === undefined) return undefined;
    return value ? new Date(value) : null;
  });

export const paginationSchema = z
  .object({
    cursor: id.optional().nullable(),
    take: z.number().int().min(1).max(50).default(20),
  })
  .optional()
  .nullable()
  .transform((value) => value ?? { cursor: null, take: 20 });

export const taskFilterSchema = z
  .object({
    status: z.array(z.enum(TaskStatus)).optional().nullable(),
    assigneeId: id.optional().nullable(),
    priority: z.array(z.enum(Priority)).optional().nullable(),
    search: z.string().trim().min(1).optional().nullable(),
    due: z.enum(["OVERDUE", "DUE_SOON", "NO_DUE_DATE"]).optional().nullable(),
  })
  .optional()
  .nullable()
  .transform((value) => value ?? {});

export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and dashes only."),
  description: z.string().trim().max(240).optional().nullable(),
});

export const inviteMemberSchema = z.object({
  teamId: id,
  email: z.email(),
  role: z.enum(Role),
});

export const updateMemberRoleSchema = z.object({
  membershipId: id,
  role: z.enum(Role),
});

export const createProjectSchema = z.object({
  teamId: id,
  name: z.string().trim().min(2).max(100),
  key: z
    .string()
    .trim()
    .min(2)
    .max(8)
    .regex(/^[A-Z0-9]+$/, "Project keys must be uppercase letters and numbers."),
  description: z.string().trim().max(300).optional().nullable(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().nullable(),
});

export const updateProjectSchema = z.object({
  id,
  name: z.string().trim().min(2).max(100).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().nullable(),
});

export const createTaskSchema = z.object({
  projectId: id,
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000).optional().nullable(),
  priority: z.enum(Priority).default(Priority.MEDIUM),
  assigneeId: id.optional().nullable(),
  dueDate: optionalDate,
  labelIds: z.array(id).optional().nullable(),
});

export const updateTaskSchema = z.object({
  id,
  title: z.string().trim().min(3).max(160).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  priority: z.enum(Priority).optional().nullable(),
  dueDate: updateDate,
  labelIds: z.array(id).optional().nullable(),
});

export const commentBodySchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);

  if (!parsed.success) {
    throw gqlError(parsed.error.issues[0]?.message ?? "Invalid input.", "BAD_USER_INPUT");
  }

  return parsed.data;
}
