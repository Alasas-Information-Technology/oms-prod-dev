import { expect, test } from "@playwright/test";
import { join } from "node:path";

test("old request and candidate URLs", async ({ request }) => {
  for (const [source, target, status] of [
    ["requests/mine", "requests?view=mine", 308],
    ["requests/mine/new", "requests/new", 307],
    ["requests/mine/new?draft=sample", "requests/sample/edit?draft=sample", 307],
    ["requests/start", "requests/new", 307],
    ["requests/routes", "requests/new?panel=routes", 308],
    ["requests/sample/documents", "requests/sample", 307],
    ["requests/sample/amendments/item", "requests/sample", 307],
    ["requests/sample/clarifications/item", "requests/sample", 307],
    ["candidates", "requests?view=mine", 307],
    ["candidates/interviews/plan/sample", "requests/sample#candidates", 307],
    ["candidates/interviews/evaluate/sample/item", "requests/sample#candidates", 307],
  ] as const) {
    const result = await request.get(`/app/${source}`, { maxRedirects: 0 });
    expect(result.status(), source).toBe(status);
    const url = new URL(result.headers().location, result.url());
    expect(url.pathname + url.search + url.hash, source).toBe(`/app/${target}`);
  }
});

test("requester and approver actions, section links and owned CV evidence", async ({ browser, baseURL }) => {
  test.skip(!process.env.OMS_HUB_STATE, "DEFERRED · DEV personas and request records required");
  const pending = process.env.E2E_PENDING_REQUEST_ID;
  const sourced = process.env.E2E_SOURCED_REQUEST_ID;
  const candidate = process.env.E2E_REQUEST_CANDIDATE_ID;
  const actions = new Set<string>();
  for (const role of ["REQUESTER", "APPROVER"]) {
    const page = await browser.newPage({ baseURL, storageState: join(process.env.OMS_HUB_STATE!, role) });
    try {
      await page.goto(`/app/requests/${pending}`);
      const action = page.getByTestId("request-next-action").locator("button, a");
      await expect(action).toHaveCount(1);
      await expect(page.getByTestId("approver-decision-panel")).toHaveCount(role === "APPROVER" ? 1 : 0);
      actions.add(await action.innerText());
      if (role !== "REQUESTER") continue;
      await page.goto(`/app/requests/${sourced}`);
      const nav = page.getByRole("navigation", { name: "Request sections" });
      for (const id of ["overview", "approvals", "vendors", "activity"]) {
        await nav.locator(`a[href="#${id}"]`).click();
        await expect(page.locator(`#${id}`)).toBeInViewport();
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await nav.getByRole("combobox").selectOption("vendors");
      await expect(page.locator("#vendors")).toBeInViewport();
      await expect(page.locator('a[href*="/amendments/"]')).toHaveCount(0);
      await page.goto(`/app/requests/${sourced}/candidates/${candidate}`);
      await expect(page.getByRole("heading", { name: "CV profile" })).toBeVisible();
    } finally { await page.close(); }
  }
  expect(actions.size).toBe(2);
});
