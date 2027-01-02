import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function runFairness(page: Page, lineId: string) {
  await page.goto("/app/selection/fairness");
  await page.getByLabel("Search lines").fill(process.env.E2E_KSCR_LINE_QUERY ?? "");
  const option = page.getByLabel("Choose a line").locator(`option[value=${JSON.stringify(lineId)}]`);
  await expect(option).toHaveCount(1);
  await page.getByLabel("Choose a line").selectOption(lineId);
  await page.getByLabel("From", { exact: true }).fill(process.env.E2E_KSCR_FROM ?? "2026-12-01");
  await page.getByLabel("To", { exact: true }).fill(process.env.E2E_KSCR_TO ?? "2026-12-31");
  await page.getByRole("button", { name: "Run report" }).click();
  await expect(page.getByText(/^Excluded by screening:/)).toBeVisible();
}

test("F-K5 shows a four-fifths flag and a small-sample explanation", async ({ page }) => {
  const lineId = process.env.E2E_KSCR_LINE_ID;
  test.skip(!lineId, "An isolated fairness fixture line is required.");
  await runFairness(page, lineId!);
  await expect(page.getByText("Below four-fifths", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Too few to judge", { exact: true }).first()).toBeVisible();
});

test("F-KX checks all five screens at 390 px", async ({ page }) => {
  const family = process.env.E2E_KSCR_FAMILY_ID;
  const sourcing = process.env.E2E_KSCR_CASE_ID;
  const candidate = process.env.E2E_KSCR_CANDIDATE_ID;
  const line = process.env.E2E_KSCR_LINE_ID;
  const query = process.env.E2E_KSCR_SEARCH_TERM;
  test.skip(!family || !sourcing || !candidate || !line || !query, "Isolated fixtures across all five screens are required.");
  await page.setViewportSize({ width: 390, height: 844 });
  async function check(name: string, selector: string) {
    const results = await new AxeBuilder({ page }).include(selector).analyze();
    // Do not include element text or candidate data in failure output.
    expect.soft(results.violations.map(violation => violation.id), `${name} axe`).toEqual([]);
    expect.soft(await page.locator(selector).evaluate(element => {
      const { left, right } = element.getBoundingClientRect();
      return left >= -1 && right <= window.innerWidth + 1
        && element.scrollWidth <= element.clientWidth + 1
        && document.documentElement.scrollWidth <= window.innerWidth;
    }), `${name} fits the 390 px viewport`).toBe(true);
  }
  await page.goto("/app/settings/job-families?family=" + encodeURIComponent(family!));
  await page.getByRole("tab", { name: "Scoring criteria" }).click();
  await expect(page.getByLabel("Target years")).toBeVisible();
  await check("Scoring criteria", '[data-slot="sheet-content"][role="dialog"]');
  await page.goto("/app/sourcing/" + encodeURIComponent(sourcing!));
  await page.getByRole("button", { name: /^Candidates/ }).click();
  await expect(page.getByRole("button", { name: "Ranked by the CV scorer" })).toHaveAttribute("aria-pressed", "true");
  const card = page.getByRole("region", { name: "Candidates" }).getByRole("article").first();
  await card.getByRole("button", { name: "Scores" }).click();
  await expect(card.getByRole("region", { name: "Scores" })).toBeVisible();
  await check("Candidate scores", 'section[aria-label="Candidates"]');
  await page.goto(`/app/sourcing/${encodeURIComponent(sourcing!)}/candidates/${encodeURIComponent(candidate!)}/evidence`);
  await expect(page.getByRole("heading", { name: "Scores and evidence" })).toBeVisible();
  await check("Candidate evidence", 'section[aria-label="Candidate evidence"]');
  await page.goto("/app/selection/search");
  await page.getByRole("textbox", { name: "Describe the experience you’re looking for" }).fill(query!);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("list", { name: "Search results" })).toBeVisible();
  await check("Meaning search results", 'section[aria-labelledby="meaning-search-title"]');
  await runFairness(page, line!);
  await check("Fairness results", 'section[aria-label="Selection fairness report"]');
  const table = page.getByRole("region", { name: "Nationality results" });
  await table.focus();
  await expect(table).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => table.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
});
