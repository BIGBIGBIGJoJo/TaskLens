import {
  ActivityEventType,
  PrismaClient,
  Priority,
  Role,
  TaskStatus,
} from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to seed TaskLens.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(databaseUrl),
});

const dayMs = 24 * 60 * 60 * 1000;
const now = new Date("2026-06-17T09:00:00.000Z");

function daysAgo(days: number) {
  return new Date(now.getTime() - days * dayMs);
}

function daysFromNow(days: number) {
  return new Date(now.getTime() + days * dayMs);
}

async function main() {
  await prisma.taskLabel.deleteMany();
  await prisma.label.deleteMany();
  await prisma.taskStatusHistory.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.activityEvent.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.team.deleteMany();
  await prisma.user.deleteMany();

  const users = await Promise.all([
    prisma.user.create({
      data: {
        name: "Alex Rivera",
        email: "alex.rivera@tasklens.dev",
        image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=160&h=160&fit=crop&crop=face",
      },
    }),
    prisma.user.create({
      data: {
        name: "Priya Shah",
        email: "priya.shah@tasklens.dev",
        image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=160&h=160&fit=crop&crop=face",
      },
    }),
    prisma.user.create({
      data: {
        name: "Marcus Lee",
        email: "marcus.lee@tasklens.dev",
        image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=face",
      },
    }),
    prisma.user.create({
      data: {
        name: "Nina Patel",
        email: "nina.patel@tasklens.dev",
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=160&h=160&fit=crop&crop=face",
      },
    }),
    prisma.user.create({
      data: {
        name: "Omar Bennett",
        email: "omar.bennett@tasklens.dev",
        image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&h=160&fit=crop&crop=face",
      },
    }),
  ]);

  const [alex, priya, marcus, nina, omar] = users;

  const team = await prisma.team.create({
    data: {
      name: "Northstar Product",
      slug: "northstar-product",
      description: "A cross-functional product team shipping TaskLens-style SaaS workflows.",
      memberships: {
        create: [
          { userId: alex.id, role: Role.OWNER },
          { userId: priya.id, role: Role.ADMIN },
          { userId: marcus.id, role: Role.MEMBER },
          { userId: nina.id, role: Role.VIEWER },
          { userId: omar.id, role: Role.MEMBER },
        ],
      },
    },
  });

  await prisma.invitation.create({
    data: {
      teamId: team.id,
      email: "sam.ops@example.com",
      role: Role.MEMBER,
      token: "seed-invite-sam-ops",
      invitedById: alex.id,
      expiresAt: daysFromNow(14),
    },
  });

  const projects = await Promise.all([
    prisma.project.create({
      data: {
        teamId: team.id,
        createdById: alex.id,
        name: "Apollo Launch",
        key: "APL",
        color: "#0F766E",
        description: "Launch work for the customer-facing team productivity product.",
      },
    }),
    prisma.project.create({
      data: {
        teamId: team.id,
        createdById: priya.id,
        name: "Data Room",
        key: "DATA",
        color: "#2563EB",
        description: "Analytics, status history, and executive reporting surfaces.",
      },
    }),
    prisma.project.create({
      data: {
        teamId: team.id,
        createdById: alex.id,
        name: "Mobile Workflow",
        key: "MOB",
        color: "#A16207",
        description: "Responsive task review and notification flows.",
      },
    }),
  ]);

  const [apollo, dataRoom, mobile] = projects;

  const labels = await Promise.all([
    prisma.label.create({ data: { projectId: apollo.id, name: "GraphQL", color: "#0F766E" } }),
    prisma.label.create({ data: { projectId: apollo.id, name: "Auth", color: "#7C3AED" } }),
    prisma.label.create({ data: { projectId: apollo.id, name: "UX", color: "#EA580C" } }),
    prisma.label.create({ data: { projectId: dataRoom.id, name: "Analytics", color: "#2563EB" } }),
    prisma.label.create({ data: { projectId: dataRoom.id, name: "Data Quality", color: "#DC2626" } }),
    prisma.label.create({ data: { projectId: mobile.id, name: "Responsive", color: "#A16207" } }),
  ]);

  const labelByName = new Map(labels.map((label) => [label.name, label]));

  const taskInputs = [
    {
      project: apollo,
      title: "Ship RBAC-aware task mutations",
      description: "Create resolver guards for membership, role checks, and activity writes.",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.URGENT,
      assignee: priya,
      reporter: alex,
      dueDate: daysFromNow(1),
      createdAt: daysAgo(10),
      labels: ["GraphQL"],
    },
    {
      project: apollo,
      title: "Finalize GitHub OAuth copy",
      description: "Document GitHub OAuth setup and empty email provider placeholders.",
      status: TaskStatus.REVIEW,
      priority: Priority.HIGH,
      assignee: marcus,
      reporter: alex,
      dueDate: daysFromNow(2),
      createdAt: daysAgo(8),
      labels: ["Auth", "UX"],
    },
    {
      project: apollo,
      title: "Build comments activity stream",
      description: "Normalize comment events so task drawers and activity feed stay aligned.",
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      assignee: omar,
      reporter: priya,
      dueDate: daysFromNow(5),
      createdAt: daysAgo(4),
      labels: ["GraphQL"],
    },
    {
      project: apollo,
      title: "Close beta onboarding checklist",
      description: "Audit the empty states, permission errors, and first project creation path.",
      status: TaskStatus.DONE,
      priority: Priority.MEDIUM,
      assignee: marcus,
      reporter: alex,
      dueDate: daysAgo(1),
      createdAt: daysAgo(14),
      labels: ["UX"],
    },
    {
      project: apollo,
      title: "Resolve overdue webhook retry copy",
      description: "Clarify error states and timeline labels for failed delivery events.",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.HIGH,
      assignee: omar,
      reporter: alex,
      dueDate: daysAgo(2),
      createdAt: daysAgo(7),
      labels: ["UX"],
    },
    {
      project: dataRoom,
      title: "Compute status trend from history rows",
      description: "Use status transitions rather than hardcoded chart values.",
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      assignee: priya,
      reporter: alex,
      dueDate: daysAgo(2),
      createdAt: daysAgo(16),
      labels: ["Analytics", "Data Quality"],
    },
    {
      project: dataRoom,
      title: "Add workload by assignee aggregation",
      description: "Group open work by assignee and expose it through GraphQL analytics.",
      status: TaskStatus.REVIEW,
      priority: Priority.HIGH,
      assignee: alex,
      reporter: priya,
      dueDate: daysFromNow(3),
      createdAt: daysAgo(6),
      labels: ["Analytics"],
    },
    {
      project: dataRoom,
      title: "Backfill missing due-date filters",
      description: "Support overdue, due soon, and unplanned filters in task queries.",
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      assignee: marcus,
      reporter: priya,
      dueDate: daysFromNow(7),
      createdAt: daysAgo(3),
      labels: ["Data Quality"],
    },
    {
      project: dataRoom,
      title: "QA analytics cards against seed data",
      description: "Verify completion rate, overdue counts, open tasks, and cycle time.",
      status: TaskStatus.BACKLOG,
      priority: Priority.LOW,
      assignee: nina,
      reporter: alex,
      dueDate: null,
      createdAt: daysAgo(2),
      labels: ["Analytics"],
    },
    {
      project: mobile,
      title: "Tune compact dashboard breakpoints",
      description: "Keep table labels, status chips, and filters readable on small screens.",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.MEDIUM,
      assignee: omar,
      reporter: marcus,
      dueDate: daysFromNow(4),
      createdAt: daysAgo(5),
      labels: ["Responsive"],
    },
    {
      project: mobile,
      title: "Add mobile task detail drawer",
      description: "Use a single route-friendly drawer pattern for comments and status changes.",
      status: TaskStatus.TODO,
      priority: Priority.HIGH,
      assignee: priya,
      reporter: marcus,
      dueDate: daysFromNow(6),
      createdAt: daysAgo(4),
      labels: ["Responsive"],
    },
    {
      project: mobile,
      title: "Cancel legacy swipe prototype",
      description: "Superseded by the new responsive task drawer pattern.",
      status: TaskStatus.CANCELED,
      priority: Priority.LOW,
      assignee: null,
      reporter: alex,
      dueDate: null,
      createdAt: daysAgo(18),
      labels: ["Responsive"],
    },
  ];

  const createdTasks = [];
  for (const [index, input] of taskInputs.entries()) {
    const task = await prisma.task.create({
      data: {
        projectId: input.project.id,
        reporterId: input.reporter.id,
        assigneeId: input.assignee?.id,
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        dueDate: input.dueDate,
        createdAt: input.createdAt,
        updatedAt: input.status === TaskStatus.DONE ? daysAgo(index % 4) : daysAgo(index % 3),
        position: index + 1,
      },
    });

    createdTasks.push(task);

    await prisma.taskStatusHistory.create({
      data: {
        taskId: task.id,
        changedById: input.reporter.id,
        fromStatus: null,
        toStatus: TaskStatus.TODO,
        createdAt: input.createdAt,
      },
    });

    if (input.status !== TaskStatus.TODO) {
      await prisma.taskStatusHistory.create({
        data: {
          taskId: task.id,
          changedById: input.assignee?.id ?? input.reporter.id,
          fromStatus: TaskStatus.TODO,
          toStatus: input.status,
          createdAt: daysAgo(Math.max(1, index + 1)),
        },
      });
    }

    for (const labelName of input.labels) {
      const label = labelByName.get(labelName);
      if (label) {
        await prisma.taskLabel.create({ data: { taskId: task.id, labelId: label.id } });
      }
    }
  }

  await prisma.comment.createMany({
    data: [
      {
        taskId: createdTasks[0].id,
        authorId: priya.id,
        body: "Resolver guards are in place. I am adding tests for viewer role failures next.",
        createdAt: daysAgo(1),
      },
      {
        taskId: createdTasks[1].id,
        authorId: marcus.id,
        body: "OAuth docs are ready for review. Email provider setup is intentionally placeholder-only.",
        createdAt: daysAgo(2),
      },
      {
        taskId: createdTasks[6].id,
        authorId: alex.id,
        body: "The workload query should count active tasks only, excluding done and canceled.",
        createdAt: daysAgo(1),
      },
      {
        taskId: createdTasks[9].id,
        authorId: omar.id,
        body: "Small-screen table density is stable after the latest spacing pass.",
        createdAt: daysAgo(3),
      },
    ],
  });

  await prisma.activityEvent.createMany({
    data: [
      {
        teamId: team.id,
        projectId: apollo.id,
        taskId: createdTasks[0].id,
        userId: priya.id,
        type: ActivityEventType.TASK_STATUS_CHANGED,
        message: "Priya moved RBAC-aware task mutations into progress",
        createdAt: daysAgo(1),
        metadata: { from: "TODO", to: "IN_PROGRESS" },
      },
      {
        teamId: team.id,
        projectId: dataRoom.id,
        taskId: createdTasks[6].id,
        userId: alex.id,
        type: ActivityEventType.TASK_STATUS_CHANGED,
        message: "Alex sent workload aggregation to review",
        createdAt: daysAgo(1),
        metadata: { from: "IN_PROGRESS", to: "REVIEW" },
      },
      {
        teamId: team.id,
        projectId: apollo.id,
        taskId: createdTasks[1].id,
        userId: marcus.id,
        type: ActivityEventType.TASK_COMMENTED,
        message: "Marcus commented on GitHub OAuth copy",
        createdAt: daysAgo(2),
        metadata: { commentPreview: "OAuth docs are ready for review." },
      },
      {
        teamId: team.id,
        projectId: mobile.id,
        taskId: createdTasks[9].id,
        userId: omar.id,
        type: ActivityEventType.TASK_UPDATED,
        message: "Omar tuned compact dashboard breakpoints",
        createdAt: daysAgo(3),
        metadata: { priority: "MEDIUM" },
      },
      {
        teamId: team.id,
        userId: alex.id,
        type: ActivityEventType.MEMBER_INVITED,
        message: "Alex invited sam.ops@example.com as a member",
        createdAt: daysAgo(4),
        metadata: { email: "sam.ops@example.com", role: "MEMBER" },
      },
      {
        teamId: team.id,
        projectId: dataRoom.id,
        taskId: createdTasks[5].id,
        userId: priya.id,
        type: ActivityEventType.TASK_STATUS_CHANGED,
        message: "Priya completed status trend calculations",
        createdAt: daysAgo(5),
        metadata: { from: "REVIEW", to: "DONE" },
      },
    ],
  });

  console.log(`Seeded ${users.length} users, ${projects.length} projects, and ${createdTasks.length} tasks.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
