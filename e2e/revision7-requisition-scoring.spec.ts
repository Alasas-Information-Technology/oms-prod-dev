import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { openScoringFixture } from "./revision7-fixture";

test.describe.configure({ mode: "serial", timeout: 60_000 });
test.skip(!process.env.E2E_R7_FIXTURE_PATH, "The running API needs a ZZ_E2E fixture provisioning route.");

let setup: Awaited<ReturnType<typeof openScoringFixture>>;

let fixtureRequest: APIRequestContext;
test.beforeAll(async ({ playwright }) => {
  fixtureRequest = await playwright.request.newContext();
  setup = await openScoringFixture(fixtureRequest);
});
test.afterAll(async () => {
  try { await setup?.cleanup(); } finally { await fixtureRequest?.dispose(); }
});

test("R7-F2 · profile presets remain editable and resettable", async ({ page, context, baseURL }) => {
  await setup.signIn(context, baseURL!);
  await page.goto(`/app/requests/${setup.fixture.draftId}/edit`);
  await page.getByRole("button", { name: /The need/i }).first().click();
  const level = page.getByRole("combobox", { name: "Job level" });
  await expect(level).not.toHaveValue("");
  await expect(page.getByText("From the job profile", { exact: true })).toBeVisible();

  const profile = page.getByRole("radio", { name: new RegExp(setup.fixture.secondProfileName) });
  await profile.click();
  await expect(page.getByText(/This replaces job level, Level, Location and grade/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(profile).toHaveAttribute("aria-checked", "false");

  await page.getByRole("button", { name: /Brain/i }).first().click();
  const locations = page.getByRole("radiogroup", { name: "Location", exact: true });
  await expect(locations.getByRole("radio", { checked: true })).toBeVisible();
  await locations.getByRole("radio", { checked: false }).first().click();
  const reset = page.getByRole("button", { name: "Reset Location" });
  await expect(reset).toBeVisible();
  await reset.click();
  await expect(reset).toHaveCount(0);

  await page.getByRole("button", { name: /^Budget$/i }).first().click();
  await expect(page.getByTestId("grades-table").getByRole("checkbox", { checked: true })).toBeVisible();
  await expect(page.getByText("Profile grade", { exact: true })).toBeVisible();
});

test("R7-F3 and R7-F4 · draft validation, requested weights and approval card", async ({ page, context, baseURL }) => {
  await setup.signIn(context, baseURL!);
  await page.goto(`/app/requests/${setup.fixture.draftId}/edit`);
  await page.getByRole("button", { name: /^Review$/i }).first().click();
  const panel = page.getByTestId("scoring-weights").first();
  await expect(panel.getByText("Total 100%")).toBeVisible();

  const edited = page.waitForResponse((response) => response.url().endsWith("/weights") && response.request().method() === "PUT");
  await panel.getByRole("button", { name: /^Increase .* weight$/ }).and(page.locator(":enabled")).first().click();
  expect((await edited).ok()).toBe(true);
  await expect(panel.getByText(/must total 100/i)).toBeVisible();
  await expect(page.getByTestId("wizard-continue-button")).toBeDisabled();
  await panel.getByRole("button", { name: "Use job family weights" }).click();
  await expect(panel.getByText("Total 100%")).toBeVisible();

  await page.getByTestId("wizard-continue-button").click();
  const adviceWeights = page.getByTestId("scoring-weights").first();
  await expect(adviceWeights.getByRole("button", { name: "Use FLEXIS weights" })).toBeEnabled();
  const reason = adviceWeights.getByRole("button", { name: /FLEXIS reason/ }).first();
  await reason.focus();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await adviceWeights.getByRole("button", { name: "Use FLEXIS weights" }).click();
  await expect(adviceWeights.getByText("Total 100%")).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect((await new AxeBuilder({ page }).include('[data-testid="scoring-weights"]').analyze()).violations).toEqual([]);
  }

  await page.goto(`/app/requests/${setup.fixture.requestId}`);
  await expect(page.getByTestId("scoring-weights").first().getByRole("columnheader", { name: "Requested" })).toBeVisible();
  await expect(page.getByText(/Changed from the job profile:/).first()).toBeVisible();

  await page.goto(setup.fixture.approvalHref);
  const decision = page.getByTestId("approver-decision-panel");
  await expect(decision.getByTestId("scoring-weights").getByRole("columnheader", { name: "Requested" })).toBeVisible();
  await expect(decision.getByText(/Changed from the job profile:/)).toBeVisible();
});
