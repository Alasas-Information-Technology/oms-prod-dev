import { expect, test } from "@playwright/test";

test("F-K4 searches by meaning and links to evidence", async ({ page }) => {
  test.skip(!process.env.E2E_KSCR_SEARCH_TERM, "Set a search term for the isolated, indexed fixture.");
  await page.goto("/app/selection/search");
  await page.getByRole("textbox", { name: "Describe the experience you’re looking for" }).fill(process.env.E2E_KSCR_SEARCH_TERM!);
  const response = page.waitForResponse(value => new URL(value.url()).pathname === "/api/selection/search");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByRole("list", { name: "Search results" }).getByRole("link").first()).toHaveAttribute("href", /\/candidates\/[^/]+\/evidence$/);
});
