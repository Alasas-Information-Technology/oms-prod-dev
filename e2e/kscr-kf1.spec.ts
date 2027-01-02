import { expect, test } from "@playwright/test";

test("F-K1 drafts, edits and saves scoring criteria with a reason", async ({ page, request }) => {
  const familyId = process.env.E2E_KSCR_FAMILY_ID;
  test.skip(!familyId, "Set E2E_KSCR_FAMILY_ID to an isolated, pre-seeded ZZ_E2E family.");
  const family = "/api/kscr/job-families/" + encodeURIComponent(familyId!);
  const familyRead = await request.get(family);
  expect(familyRead.ok()).toBeTruthy();
  expect((await familyRead.json()).familyCode).toMatch(/^ZZ_E2E/);
  const original = await request.get(family + "/criteria");
  expect(original.ok()).toBeTruthy();
  const { criteria, targetYears } = await original.json();
  expect(criteria).toBeTruthy();
  try {
    await page.goto("/app/settings/job-families?family=" + encodeURIComponent(familyId!));
    await page.getByRole("tab", { name: "Scoring criteria" }).click();
    await page.getByRole("button", { name: "Draft from the job description" }).click();
    await page.getByRole("button", { name: "Replace criteria" }).click();
    await expect(page.getByRole("complementary", { name: "Draft notes" })).toBeVisible();
    const keywords = page.getByRole("textbox", { name: "Keywords", exact: true }).first();
    await keywords.fill("fixture keyword");
    await keywords.press("Enter");
    await page.getByLabel("Reason", { exact: true }).fill("Verify fixture criteria update");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Verify fixture criteria update", { exact: true })).toBeVisible();
  } finally {
    const restored = await request.put(family + "/criteria", { data: { criteria, targetYears, reason: "Restore fixture criteria" } });
    expect(restored.ok()).toBeTruthy();
  }
});
