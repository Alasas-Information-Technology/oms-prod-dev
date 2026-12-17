import { test, expect } from "@playwright/test";

test("old approval URLs select the right type", async ({ request }) => {
  for (const type of ["leave", "attendance"]) {
    const result = await request.get(`/app/${type}/approvals`, { maxRedirects: 0 });
    expect(result.status()).toBe(308);
    const url = new URL(result.headers().location, result.url());
    expect(url.pathname + url.search).toBe(`/app/approvals?type=${type}`);
  }
  const task = await request.get("/app/approvals/sample", { maxRedirects: 0 });
  expect(new URL(task.headers().location, task.url()).search).toBe("?task=sample");
});

test("manager opens a leave task and submits both decision forms", async ({ browser, baseURL }) => {
  test.skip(!process.env.OMS_INBOX_STATE, "DEFERRED · DEV manager unavailable");
  const page = await browser.newPage({ baseURL, storageState: process.env.OMS_INBOX_STATE });
  try {
    // Exercise the live assignment reads without committing irreversible decisions on existing records.
    await page.route("**/approval/tasks/*/decision", route => route.fulfill({ json: {} }));
    await page.route("**/attendance/corrections/decision", route => route.fulfill({ json: { success: true } }));
    await page.goto("/app/approvals?type=leave&groupBy=none");
    await page.locator('a[href^="/app/approvals?task="]').first().click();
    await expect(page).toHaveURL(/\?task=/);
    const panel = page.getByRole("region", { name: "Task decision" });
    const leave = page.waitForRequest("**/approval/tasks/*/decision");
    await panel.getByRole("button", { name: "Approve", exact: true }).click();
    expect((await leave).postDataJSON().action).toBe("APPROVE");
    await expect(panel).toHaveCount(0);
    await page.getByRole("button", { name: "Attendance", exact: true }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).first().click();
    const correction = page.waitForRequest("**/attendance/corrections/decision");
    await page.getByRole("button", { name: "Confirm Approval" }).click();
    expect((await correction).postDataJSON().decision).toBe("approved");
  } finally { await page.close(); }
});
