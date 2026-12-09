import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { openScoringFixture } from "./revision7-fixture";

test.describe.configure({ timeout: 60_000 });
test.skip(!process.env.E2E_R9_FIXTURE_PATH, "An API provisioner with isolated R9 fixtures and an advisor double is required.");

let request: APIRequestContext;
let fixtures: Awaited<ReturnType<typeof openScoringFixture>>;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  fixtures = await openScoringFixture(request, 9);
});

test.afterAll(async () => {
  try {
    await fixtures?.cleanup();
  } finally {
    await request?.dispose();
  }
});

test("R9-F1 · compare and save Brain answers, route and weights in one table", async ({ page, context, baseURL }) => {
  await fixtures.signIn(context, baseURL!);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/app/requests/${fixtures.fixture.draftId}/edit`);
  await page.getByRole("navigation", { name: "Wizard Steps" }).getByRole("button", { name: "Review" }).click();
  await page.getByTestId("wizard-continue-button").click();

  const results = page.getByTestId("advice-screen-container");
  const table = results.getByRole("table", { name: "Brain parameters", exact: true });
  await expect(table.getByRole("columnheader")).toHaveText(["Parameter", "Your request", "FLEXIS advice", "Final"]);
  await expect(table.getByRole("rowheader")).toHaveText([
    "Route", "Type of work", "Level", "Location", "Speed", "Working hours",
    "Situation", "Engagement period", "Cost basis", "People", "Scoring weights",
  ]);
  await expect(results.getByRole("radiogroup", { name: "Route", exact: true })).toHaveCount(1);
  await expect(table.getByText("Pick another route", { exact: true })).toBeVisible();
  await expect(table.getByText(/· Same$/).first()).toBeVisible();
  await expect(table.getByText(/^(Changed f|F)rom the job profile$/).first()).toBeVisible();
  await expect(results.getByRole("button", { name: "Use all FLEXIS advice" })).toBeVisible();
  await expect(results.getByRole("button", { name: "Keep all my answers" })).toBeVisible();

  const level = table.getByRole("radiogroup", { name: "Level", exact: true });
  await expect(level.getByRole("radio", { name: "FLEXIS" })).toBeChecked();
  const summary = results.getByTestId("mix-summary");
  await expect(summary).toContainText(/doesn't apply/i);
  await expect(results.getByRole("button", { name: "Submit request" })).toBeDisabled();
  const saved = page.waitForResponse((response) =>
    response.url().endsWith("/advice/mix") && response.request().method() === "PUT" &&
    response.request().postDataJSON()?.paramCode === "LEVEL",
  );
  await level.getByRole("radio", { name: "Yours" }).click();
  expect((await saved).ok()).toBe(true);
  await expect(level.getByRole("radio", { name: "Yours" })).toBeChecked();
  await expect(summary).not.toContainText(/doesn't apply/i);
  await expect(summary.getByRole("listitem").first()).toBeVisible();
  await expect(summary).not.toContainText(/\S@\S/);
  await expect(results.getByRole("textbox", { name: "Note for approvers" })).toBeVisible();
  await expect(results.getByRole("button", { name: "Edit request" })).toBeVisible();
  const desktopAudit = await new AxeBuilder({ page }).include('[data-testid="advice-screen-container"]').analyze();
  expect(desktopAudit.violations.map(({ id }) => id)).toEqual([]);

  await page.setViewportSize({ width: 390, height: 900 });
  const levelRow = table.getByRole("row").filter({ has: table.getByRole("rowheader", { name: "Level", exact: true }) });
  await expect(levelRow.getByText("You:", { exact: true })).toBeVisible();
  await expect(levelRow.getByText("FLEXIS:", { exact: true })).toBeVisible();
  await table.getByText("Show the six", { exact: true }).click();
  await expect(table.getByRole("columnheader", { name: "Pillar", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const mobileAudit = await new AxeBuilder({ page }).include('[data-testid="advice-screen-container"]').analyze();
  expect(mobileAudit.violations.map(({ id }) => id)).toEqual([]);
});
