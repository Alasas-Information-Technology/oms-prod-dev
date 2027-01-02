import { test, expect } from "@playwright/test";

test("old settings and administration links", async ({ request }) => {
  const admin = "administration";
  const master = `${admin}/master-data`;
  for (const [source, destination] of [
    ["budget/master", "settings/budget"],
    ["leave/setup", "settings/leave"],
    ["settings/job-profiles", "settings/job-families?tab=profiles"],
    ["settings/vendor-documents", "settings/document-types?tab=company"],
    ["settings/approvals/sample/canvas", "settings/approvals/sample?view=canvas"],
    [`${master}/organization`, `${admin}/organization`],
    [`${master}/organization/sample`, `${admin}/organization/sample`],
    [`${master}/salary-grade`, `${admin}/grades`],
    [`${master}/salary-grade/create`, `${admin}/grades/new`],
    [`${master}/sg-masters`, `${admin}/grades?tab=reference`],
    [`${admin}/users/import`, "employees"],
    [`${admin}/users/vendors`, `${admin}/users?type=vendor`],
    [`${admin}/portal-access`, `${admin}/users?panel=portal-access`],
    [`${admin}/security-dashboard`, `${admin}/security`],
    [`${admin}/security/settings`, `${admin}/security?tab=settings`],
    [`${admin}/identity-health`, `${admin}/security?tab=identity`],
  ]) {
    const result = await request.get(`/app/${source}`, { maxRedirects: 0 });
    expect(result.status(), source).toBe(destination === "employees" ? 307 : 308);
    const url = new URL(result.headers().location, result.url());
    expect(url.pathname + url.search, source).toBe(`/app/${destination}`);
  }
});

test("administrator and HR settings cards", async ({ browser, baseURL }) => {
  test.skip(!process.env.OMS_STATE_ADMIN || !process.env.OMS_STATE_HR, "DEFERRED · API or personas unavailable");
  for (const role of ["ADMIN", "HR"]) {
    const page = await browser.newPage({ baseURL, storageState: process.env[`OMS_STATE_${role}`] });
    try {
      await page.goto("/app/settings");
      const home = page.locator("main").filter({ has: page.getByRole("heading", { name: "Settings", exact: true }) }).last();
      await expect(home.getByRole("link", { name: "Job families" })).toBeVisible();
      await expect(home.getByRole("link", { name: "Budget setup" })).toHaveCount(role === "ADMIN" ? 1 : 0);
    } finally { await page.close(); }
  }
});
