import { expect, test } from "@playwright/test";

test("old module links", async ({ request }) => {
  for (const [from, to] of [
    ["vendor-documents", "vendors?tab=documents"],
    ["vendor-documents/sample", "vendors/documents/sample"],
    ["settings/department-vendors", "vendors?tab=groups"],
    ["selection/search", "selection?tab=search"],
    ["selection/fairness", "selection?tab=fairness"],
    ["procurement", "sourcing"], ["sourcing/overview", "sourcing"], ["workforce", "employees"],
  ]) {
    const res = await request.get(`/app/${from}`, { maxRedirects: 0 });
    expect(res.status(), from).toBe(from === "workforce" ? 307 : 308);
    const url = new URL(res.headers().location, res.url());
    expect(url.pathname + url.search).toBe(`/app/${to}`);
  }
});

test("single-permission tabs fall back and retired pages are absent", async ({ browser, baseURL }) => {
  const cases = [
    ["DEPARTMENT_HEAD", "vendors?tab=documents", "Department groups", "Documents to review"],
    ["DOCUMENT_REVIEWER", "vendors?tab=groups", "Documents to review", "Department groups"],
    ["CV_SEARCH", "selection?tab=fairness", "Search CVs", "Fairness"],
    ["FAIRNESS", "selection?tab=search", "Fairness", "Search CVs"],
  ];
  let checked = 0;
  for (const [role, path, allowed, denied] of cases) {
    const storageState = process.env[`OMS_STATE_${role}`];
    if (!storageState) continue;
    const page = await browser.newPage({ baseURL, storageState });
    try {
      await page.goto(`/app/${path}`);
      await expect(page.getByRole("tab", { name: allowed, exact: true })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("tab", { name: denied, exact: true })).toHaveCount(0);
      if (!checked) {
        for (const old of ["budget", "budget/dashboard", "budget/dept-budget", "budget/transactions", "vendors/new", "vendors/sample", "workforce/onboarding", "onboarding"]) {
          expect((await page.request.get(`/app/${old}`, { maxRedirects: 0 })).status(), old).toBe(404);
        }
      }
      checked++;
    } finally { await page.close(); }
  }
  test.skip(checked !== cases.length, "DEFERRED · missing restricted personas");
});
