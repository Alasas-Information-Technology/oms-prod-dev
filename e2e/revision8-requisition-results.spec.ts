import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { openScoringFixture } from "./revision7-fixture";

test.describe.configure({ timeout: 60_000 });
test.skip(!process.env.E2E_R8_FIXTURE_PATH, "The running API needs an isolated Revision 8 fixture provisioner and advisor double.");

let fixtures: Awaited<ReturnType<typeof openScoringFixture>>;
let request: APIRequestContext;

test.beforeAll(async ({ playwright }) => {
  request = await playwright.request.newContext();
  fixtures = await openScoringFixture(request, 8);
});

test.afterAll(async () => {
  try { await fixtures?.cleanup(); } finally { await request?.dispose(); }
});

async function audit(page: Page, selector: string) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const report = await new AxeBuilder({ page }).include(selector).analyze();
    expect(report.violations.map(({ id }) => id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

test("R7-F2, R8-F1, R8-F2, R8-F3, R8-F5 · preset, merged need, Brain weights and engagement period", async ({ page, context, baseURL }) => {
  await fixtures.signIn(context, baseURL!);
  const { draftId, legacyPeriodDraftId, missingDescriptionDraftId } = fixtures.fixture;
  expect(legacyPeriodDraftId, "The provisioner must create a legacy-period test draft.").toBeTruthy();
  expect(missingDescriptionDraftId, "The provisioner must create a draft with no standard job description.").toBeTruthy();
  await page.goto(`/app/requests/${missingDescriptionDraftId}/edit`);
  const merged = page.getByRole("textbox", { name: /^Describe the need and anything to add to the job description/ });
  await expect(merged).toHaveAttribute("required", "");
  await expect(merged).toHaveAttribute("minlength", /^[1-9]\d*$/);
  await merged.fill("X");
  await expect(page.getByTestId("wizard-continue-button")).toBeDisabled();

  await page.goto(`/app/requests/${legacyPeriodDraftId}/edit`);
  const engagement = page.getByTestId("duration-slider-block");
  await expect(engagement.getByTestId("duration-slider-value")).toHaveText("Not set");
  await expect(page.getByText(/Choose the engagement period again/)).toBeVisible();
  await expect(engagement.getByRole("button", { name: /months$/ })).toHaveCount(8);

  await page.goto(`/app/requests/${draftId}/edit`);
  const nav = page.getByRole("navigation", { name: "Wizard Steps" });
  await nav.getByRole("button", { name: /The need/i }).click();
  await expect(merged).toHaveCount(1);
  await expect(page.getByRole("textbox", { name: "The need", exact: true })).toHaveCount(0);
  const description = "ZZ_E2E revision 8 description";
  const payload = page.waitForRequest((req) => req.method() === "PUT" && req.url().endsWith("/draft") && req.postDataJSON()?.jdAdditionalText === description);
  await merged.fill(description);
  await expect(page.getByTestId("jd-additional-counter")).toHaveText(`${description.length} / 4000`);
  expect((await payload).postDataJSON()).not.toHaveProperty("needText");
  await expect(page.getByRole("combobox", { name: "Job level" })).not.toHaveValue("");
  await page.getByRole("radio", { name: new RegExp(fixtures.fixture.secondProfileName) }).click();
  await expect(page.getByText(/This replaces job level, Level, Location and grade/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await audit(page, '[data-testid="step-need-container"]');

  await nav.getByRole("button", { name: "Brain", exact: true }).click();
  const location = page.getByRole("radiogroup", { name: "Location", exact: true });
  await expect(location.getByRole("radio", { checked: true })).toBeVisible();
  const brain = page.getByTestId("brain-scoring-weights").first();
  const sliders = brain.getByRole("slider");
  await expect(sliders).toHaveCount(6);
  await expect(brain.getByText(/Pass mark/).first()).toBeVisible();
  const first = sliders.first();
  const value = Number(await first.inputValue());
  await expect(first).toHaveAttribute("step", "0.5");
  await expect(first).toHaveAttribute("aria-valuetext", /job family/);
  const key = value + 0.5 <= Number(await first.getAttribute("max")) ? "ArrowRight" : "ArrowLeft";
  await first.press(key);
  await expect(first).toHaveValue(String(value + (key === "ArrowRight" ? 0.5 : -0.5)));
  await expect(brain.getByText(/must total 100/i)).toBeVisible();
  await expect(page.getByTestId("wizard-continue-button")).toBeDisabled();
  await brain.getByRole("button", { name: "Reset to job family" }).click();
  await expect(brain.getByTestId("brain-scoring-total")).toContainText("Total 100");
  await audit(page, '[data-testid="brain-scoring-weights"]');
});

test("R7-F4, R8-F4, R8-F5 · FLEXIS choices and approval read", async ({ page, context, baseURL }) => {
  await fixtures.signIn(context, baseURL!);
  await page.goto(`/app/requests/${fixtures.fixture.draftId}/edit`);
  await page.getByRole("navigation", { name: "Wizard Steps" }).getByRole("button", { name: "Review" }).click();
  await expect(page.getByRole("button", { name: "Edit in Brain" })).toBeVisible();
  await page.getByTestId("wizard-continue-button").click();
  const results = page.getByTestId("advice-screen-container");
  await expect(results.getByRole("heading", { name: /FLEXIS recommends/ })).toBeVisible();
  await expect(results.getByText("Build your request", { exact: true })).toHaveCount(0);
  await expect(results.getByText("Pick another route", { exact: true })).toBeVisible();
  const weights = results.getByRole("radiogroup", { name: "Scoring weights" });
  await expect(weights.getByRole("radio", { name: "FLEXIS" })).toBeChecked();
  const saved = page.waitForResponse((response) => response.url().endsWith("/advice/mix") && response.request().method() === "PUT" && response.request().postDataJSON()?.paramCode === "WEIGHTS");
  await weights.getByRole("radio", { name: "Yours" }).click();
  expect((await saved).ok()).toBe(true);
  await expect(results.getByRole("textbox", { name: "Note for approvers" })).toBeVisible();
  await expect(results.getByTestId("mix-summary")).toBeVisible();
  await expect(results.getByRole("button", { name: "Submit request" })).toBeVisible();
  await expect(results.getByRole("button", { name: "Use all FLEXIS advice" })).toBeVisible();
  await expect(results.getByRole("button", { name: "Keep all my answers" })).toBeVisible();
  await audit(page, '[data-testid="advice-screen-container"]');

  await page.goto(`/app/requests/${fixtures.fixture.requestId}`);
  await expect(page.getByTestId("scoring-weights").first().getByRole("columnheader", { name: "Requested" })).toBeVisible();
  await expect(page.getByText(/Changed from the job profile:/).first()).toBeVisible();
  await page.goto(fixtures.fixture.approvalHref);
  const approval = page.getByTestId("approver-decision-panel");
  await expect(approval.getByTestId("scoring-weights").getByRole("columnheader", { name: "Requested" })).toBeVisible();
  await expect(approval.getByText("The need and additions to the job description", { exact: true })).toBeVisible();
});
