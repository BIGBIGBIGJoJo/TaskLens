import { expect, test } from "@playwright/test";

test("shows the TaskLens auth gate", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /team task operations/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /demo sign in/i })).toBeVisible();
});

test("seeded demo task workflow", async ({ page }) => {
  test.skip(
    process.env.RUN_DB_E2E !== "true",
    "Requires Postgres, a migrated schema, and db:seed.",
  );

  await page.goto("/");
  await page.getByRole("button", { name: /demo sign in/i }).click();
  await expect(page.getByRole("heading", { name: /northstar operations/i })).toBeVisible();

  const taskTitle = `Playwright-created task ${Date.now()}`;

  await page.getByRole("button", { name: "Tasks" }).click();
  await page.getByPlaceholder("Create a task").fill(taskTitle);
  await page.getByRole("button", { name: /add task/i }).click();
  await expect(page.getByRole("button", { name: taskTitle })).toBeVisible();

  await page.getByRole("button", { name: taskTitle }).click();
  await page.getByRole("button", { name: "In Progress" }).click();
  await page.getByPlaceholder("Add a comment").fill("Verified by the Playwright workflow.");
  await page.getByRole("button", { name: /add comment/i }).click();
  await expect(page.locator("p", { hasText: "Verified by the Playwright workflow." })).toBeVisible();

  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Analytics" }).click();
  await expect(page.getByText("Status trend")).toBeVisible();
});
