import { expect, test } from "@playwright/test";

test("F-K2 ranks candidates, opens one panel at a time and downloads the export", async ({ page }) => {
  const caseId = process.env.E2E_KSCR_CASE_ID;
  test.skip(!caseId, "Set E2E_KSCR_CASE_ID to an isolated scored fixture case.");
  await page.goto("/app/sourcing/" + encodeURIComponent(caseId!));
  await page.getByRole("button", { name: /^Candidates/ }).click();
  await expect(page.getByRole("button", { name: "Ranked by the CV scorer" })).toHaveAttribute("aria-pressed", "true");
  const cards = page.getByRole("region", { name: "Candidates" }).getByRole("article");
  await expect(cards.first()).toBeVisible();
  await expect(cards.first().getByText(/Missing must-have/)).toHaveCount(0);
  await expect(cards.last().getByText(/Missing must-have/).first()).toBeVisible();
  const first = cards.first();
  for (const name of ["Show evidence", "Scores", "Details"]) {
    await expect(first.getByRole("button", { name })).toHaveAttribute("aria-expanded", "false");
    await first.getByRole("button", { name }).click();
    await expect(first.getByRole("region", { name })).toBeVisible();
  }
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Excel", exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/\.xlsx$/i);
});
