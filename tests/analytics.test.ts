import { describe, expect, it } from "vitest";
import { Priority, TaskStatus } from "@/generated/prisma/enums";
import {
  buildStatusTrend,
  calculateCompletionRate,
  calculateCycleTimeDays,
  countOverdueTasks,
} from "@/lib/analytics";

const base = new Date("2026-06-17T00:00:00.000Z");

function task(overrides: Partial<Parameters<typeof calculateCycleTimeDays>[0][number]>) {
  return {
    id: "task",
    status: TaskStatus.TODO,
    priority: Priority.MEDIUM,
    dueDate: null,
    createdAt: new Date("2026-06-10T00:00:00.000Z"),
    assignee: null,
    statusHistory: [
      {
        fromStatus: null,
        toStatus: TaskStatus.TODO,
        createdAt: new Date("2026-06-10T00:00:00.000Z"),
      },
    ],
    ...overrides,
  };
}

describe("analytics calculations", () => {
  it("calculates completion rate while excluding canceled tasks", () => {
    expect(
      calculateCompletionRate([
        { status: TaskStatus.DONE },
        { status: TaskStatus.TODO },
        { status: TaskStatus.CANCELED },
      ]),
    ).toBe(50);
  });

  it("counts only active overdue tasks", () => {
    expect(
      countOverdueTasks(
        [
          { status: TaskStatus.IN_PROGRESS, dueDate: new Date("2026-06-15T00:00:00.000Z") },
          { status: TaskStatus.DONE, dueDate: new Date("2026-06-15T00:00:00.000Z") },
          { status: TaskStatus.TODO, dueDate: new Date("2026-06-20T00:00:00.000Z") },
        ],
        base,
      ),
    ).toBe(1);
  });

  it("averages cycle time from creation to done transition", () => {
    expect(
      calculateCycleTimeDays([
        task({
          status: TaskStatus.DONE,
          statusHistory: [
            { fromStatus: null, toStatus: TaskStatus.TODO, createdAt: new Date("2026-06-10T00:00:00.000Z") },
            {
              fromStatus: TaskStatus.REVIEW,
              toStatus: TaskStatus.DONE,
              createdAt: new Date("2026-06-15T00:00:00.000Z"),
            },
          ],
        }),
      ]),
    ).toBe(5);
  });

  it("builds a day-by-day status trend from history", () => {
    const trend = buildStatusTrend(
      [
        task({
          status: TaskStatus.DONE,
          statusHistory: [
            { fromStatus: null, toStatus: TaskStatus.TODO, createdAt: new Date("2026-06-10T00:00:00.000Z") },
            {
              fromStatus: TaskStatus.TODO,
              toStatus: TaskStatus.DONE,
              createdAt: new Date("2026-06-17T00:00:00.000Z"),
            },
          ],
        }),
      ],
      2,
      base,
    );

    expect(trend[0]?.todo).toBe(1);
    expect(trend[1]?.done).toBe(1);
  });
});
