import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { openScoringFixture } from "./revision7-fixture";

test.describe.configure({ timeout: 60_000 });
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

test("R7-F1 · HR saves family scoring and sees the change in history", async ({ page, context, baseURL }) => {
  await setup.signIn(context, baseURL!);
  const { familyId, profileId } = setup.fixture;
  await page.goto(`/app/settings/job-families?family=${familyId}`);
  const scoring = page.getByRole("tabpanel", { name: "Scoring" });
  await expect(scoring.getByRole("spinbutton", { name: / weight$/ })).toHaveCount(6);
  await expect(scoring.getByText(/Total entered: 100\.0 of 100/)).toBeVisible();
  const reason = "ZZ_E2E scoring verification";
  const overall = scoring.getByLabel("Overall pass mark");
  const before = await overall.inputValue();
  await overall.fill(before === "70" ? "71" : "70");
  await scoring.getByLabel("Reason for change").fill(reason);
  const saved = page.waitForResponse((response) => response.url().includes(`/job-families/${familyId}/weights`) && response.request().method() === "PUT");
  await scoring.getByRole("button", { name: "Save scoring weights" }).click();
  expect((await saved).ok()).toBe(true);
  await expect(scoring.getByRole("status")).toHaveText("Scoring weights saved.");
  await expect(scoring.getByText(reason).first()).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect((await new AxeBuilder({ page }).include('[role="tabpanel"]').analyze()).violations).toEqual([]);
  }

  await page.goto("/app/settings/job-profiles");
  await page.getByTestId(`job-profile-row-${profileId}`).getByRole("button", { name: /Edit profile/ }).click();
  await expect(page.getByText("Scoring weights are set on the job family.", { exact: false })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Weights" })).toHaveCount(0);
});
