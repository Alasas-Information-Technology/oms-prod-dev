import { test, expect, request } from "@playwright/test";
import { join } from "node:path";

const state = (role: string) => join(process.env.OMS_HOME_STATE!, role);
const date = process.env.E2E_WORK_REPORT_DATE;
const work = "/api/work-management/me";
let created = false;

test("Home roles and partial failure", async ({ browser, baseURL }) => {
  test.skip(!process.env.E2E_SECTION_HEAD_USER || !process.env.E2E_HR_USER || !process.env.E2E_OUTSOURCED_USER, "DEFERRED · persona logins unavailable");
  for (const [role, view] of [["SECTION_HEAD", "section-head"], ["HR", "hr"], ["OUTSOURCED", "outsource-team"]]) {
    const page = await browser.newPage({ baseURL, storageState: state(role) });
    try {
      await page.route("**/api/home/needs-you", async route => {
        const response = await route.fetch();
        expect(response.ok()).toBeTruthy();
        const data = await response.json();
        await route.fulfill({ response, json: { ...data, failed: ["approvals"], items: data.items.filter((item: { key: string }) => item.key !== "approvals") } });
      });
      await page.goto("/app");
      await expect(page.locator("[data-dashboard]")).toHaveAttribute("data-dashboard", view);
      await expect(page.getByText("Couldn't load", { exact: true })).toBeVisible();
      const switcher = page.getByRole("combobox", { name: "Select dashboard view" });
      if (await switcher.count()) {
        await switcher.click();
        await expect(page.getByRole("option", { name: "VP" })).toHaveCount(0);
        await expect(page.getByRole("option", { name: "Requestor" })).toBeVisible();
        await expect(page.getByRole("option")).toHaveCount(2);
      } else {
        await expect(switcher).toHaveCount(0);
      }
    } finally { await page.close(); }
  }
});

test.describe("My space", () => {
  test.beforeAll(async ({ baseURL }) => {
    test.skip(!date || !process.env.E2E_SECTION_HEAD_USER || !process.env.E2E_OUTSOURCED_USER, "DEFERRED · disposable work day or personas unavailable");
    const employee = await request.newContext({ baseURL, storageState: state("OUTSOURCED") });
    const manager = await request.newContext({ baseURL, storageState: state("SECTION_HEAD") });
    try {
      const list = await employee.get(work);
      expect(list.ok()).toBeTruthy();
      const { employeeId } = await list.json();
      expect((await employee.get(`${work}/${date}`)).status()).toBe(404);
      const result = await employee.post(work, { data: { date, details: "Reviewed task list" } });
      created = result.ok();
      expect(created).toBeTruthy();
      const ask = await manager.put(`/api/outsourced-team/employees/${employeeId}/work/${date}/decision`, {
        data: { decision: "inquiry", amendmentRequired: true, amendmentRemarks: "Which tasks were reviewed?" },
      });
      expect(ask.ok()).toBeTruthy();
    } finally { await employee.dispose(); await manager.dispose(); }
  });

  test.afterAll(async ({ baseURL }) => {
    if (!created) return;
    const employee = await request.newContext({ baseURL, storageState: state("OUTSOURCED") });
    try { expect((await employee.delete(`${work}/${date}`)).ok()).toBeTruthy(); }
    finally { await employee.dispose(); }
  });

  test("Mobile tabs and inquiry reply", async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, storageState: state("OUTSOURCED"), viewport: { width: 390, height: 844 } });
    try {
      await page.goto("/app/me");
      const tabs = page.getByRole("tablist", { name: "My space" });
      for (const label of ["Profile", "Leave", "Attendance", "Security", "Work reports"]) {
        const tab = tabs.getByRole("tab", { name: label, exact: true });
        await tab.click();
        await expect(tab).toHaveAttribute("aria-selected", "true");
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      await page.goto(`/app/me/work-reports?date=${date}`);
      const sheet = page.getByRole("dialog");
      await expect(sheet.getByText("More Inquiry Requested")).toBeVisible();
      await sheet.locator("textarea").fill("Reviewed the outstanding task list");
      const saved = page.waitForResponse(r => r.request().method() === "PATCH" && r.url().endsWith(`${work}/${date}`));
      await sheet.getByRole("button", { name: "Save Changes" }).click();
      expect((await saved).ok()).toBeTruthy();
      await expect(sheet).toBeHidden();
    } finally { await page.close(); }
  });
});
