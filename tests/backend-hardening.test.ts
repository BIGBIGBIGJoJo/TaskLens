import { describe, expect, it, vi } from "vitest";
import { Priority, Role, TaskStatus } from "@/generated/prisma/enums";
import type { GraphQLContext } from "@/graphql/context";
import { createProject, listProjects } from "@/graphql/domain/projects";
import { inviteMember } from "@/graphql/domain/teams";
import { createTask, updateTaskStatus } from "@/graphql/domain/tasks";
import { assertVisibleUserMemberships } from "@/lib/rbac";

const actor = {
  id: "user-1",
  email: "alex@example.com",
  name: "Alex",
  image: null,
};

function makeContext(prisma: unknown, user = actor): GraphQLContext {
  return {
    user,
    prisma: prisma as GraphQLContext["prisma"],
  };
}

function membership(role: Role, userId = actor.id) {
  return {
    id: `${userId}-membership`,
    teamId: "team-1",
    userId,
    role,
    team: { id: "team-1" },
    user: { id: userId },
  };
}

describe("backend tenant hardening", () => {
  it("prevents reading projects for teams the user cannot access", async () => {
    const prisma = {
      membership: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      project: {
        findMany: vi.fn(),
      },
    };

    await expect(listProjects(makeContext(prisma), "team-2")).rejects.toMatchObject({
      extensions: { code: "FORBIDDEN" },
    });
    expect(prisma.project.findMany).not.toHaveBeenCalled();
  });

  it("prevents viewers from creating projects and inviting members", async () => {
    const prisma = {
      membership: {
        findUnique: vi.fn().mockResolvedValue(membership(Role.VIEWER)),
      },
      project: {
        create: vi.fn(),
      },
      invitation: {
        create: vi.fn(),
      },
      $transaction: vi.fn(),
    };

    await expect(
      createProject(makeContext(prisma), {
        teamId: "team-1",
        name: "Platform",
        key: "PLAT",
      }),
    ).rejects.toMatchObject({
      extensions: { code: "FORBIDDEN" },
    });

    await expect(
      inviteMember(makeContext(prisma), {
        teamId: "team-1",
        email: "viewer@example.com",
        role: Role.MEMBER,
      }),
    ).rejects.toMatchObject({
      extensions: { code: "FORBIDDEN" },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects task labels that do not belong to the task project", async () => {
    const prisma = {
      project: {
        findUnique: vi.fn().mockResolvedValue({ id: "project-1", teamId: "team-1" }),
      },
      membership: {
        findUnique: vi.fn().mockResolvedValue(membership(Role.MEMBER)),
      },
      label: {
        findMany: vi.fn().mockResolvedValue([{ id: "label-1", projectId: "project-1" }]),
      },
      $transaction: vi.fn(),
    };

    await expect(
      createTask(makeContext(prisma), {
        projectId: "project-1",
        title: "Build task drawer",
        description: null,
        priority: Priority.HIGH,
        labelIds: ["label-1", "foreign-label"],
      }),
    ).rejects.toMatchObject({
      extensions: { code: "BAD_USER_INPUT" },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects assignees outside the project team", async () => {
    const prisma = {
      project: {
        findUnique: vi.fn().mockResolvedValue({ id: "project-1", teamId: "team-1" }),
      },
      membership: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(membership(Role.MEMBER))
          .mockResolvedValueOnce(null),
      },
      label: {
        findMany: vi.fn(),
      },
      $transaction: vi.fn(),
    };

    await expect(
      createTask(makeContext(prisma), {
        projectId: "project-1",
        title: "Assign task",
        priority: Priority.MEDIUM,
        assigneeId: "user-outside-team",
      }),
    ).rejects.toMatchObject({
      extensions: { code: "BAD_USER_INPUT" },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("limits nested user memberships to teams visible to the requester", async () => {
    const visibleMembership = membership(Role.MEMBER, "user-2");
    const prisma = {
      membership: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([{ teamId: "team-1" }])
          .mockResolvedValueOnce([visibleMembership]),
      },
    };

    await expect(assertVisibleUserMemberships(makeContext(prisma), "user-2")).resolves.toEqual([
      visibleMembership,
    ]);
    expect(prisma.membership.findMany).toHaveBeenNthCalledWith(2, {
      where: {
        userId: "user-2",
        teamId: { in: ["team-1"] },
      },
      include: { team: true, user: true },
    });
  });

  it("keeps status updates and activity writes in one transaction", async () => {
    const tx = {
      task: {
        update: vi.fn().mockResolvedValue({ id: "task-1", status: TaskStatus.IN_PROGRESS }),
      },
      activityEvent: {
        create: vi.fn().mockRejectedValue(new Error("activity failed")),
      },
    };
    const prisma = {
      task: {
        findUnique: vi.fn().mockResolvedValue({
          id: "task-1",
          title: "Review resolver split",
          projectId: "project-1",
          status: TaskStatus.TODO,
          project: { id: "project-1", teamId: "team-1" },
        }),
      },
      membership: {
        findUnique: vi.fn().mockResolvedValue(membership(Role.MEMBER)),
      },
      $transaction: vi.fn((callback) => callback(tx)),
    };

    await expect(
      updateTaskStatus(makeContext(prisma), "task-1", TaskStatus.IN_PROGRESS),
    ).rejects.toThrow("activity failed");
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.task.update).toHaveBeenCalledOnce();
    expect(tx.activityEvent.create).toHaveBeenCalledOnce();
  });
});
