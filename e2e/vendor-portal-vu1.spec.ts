import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { vendorStatePath } from "./vendor-portal.setup";

test.use({ storageState: vendorStatePath });

const evidenceDir = path.resolve("docs/evidence/vendor-portal");

test.describe("Vendor Portal VU1", () => {
  test("F-V1: Shell, live tabs, Arabic RTL switch, reload persistence, mirrored back arrow", async ({
    page,
  }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    // Pre-warm primary routes once so Next.js dev compilation does not eat into timeouts
    await page.goto("/vendor/notifications");
    await page.goto("/vendor");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    // Verify /vendor/portal/me modules match the rendered bottom nav tabs
    const meRes = await page.request.get("/api/vendor/portal/me");
    expect(meRes.ok()).toBe(true);
    const meJson = await meRes.json();
    const modulesObj: Record<string, boolean> = meJson.data?.modules ?? meJson.modules ?? {};
    const liveModuleCount = Object.values(modulesObj).filter(Boolean).length;
    expect(liveModuleCount).toBeGreaterThan(0);

    // Home renders Needs-you section
    await expect(page.getByRole("heading", { name: "Needs you" })).toBeVisible();

    // Only live module tabs are shown in mobile bottom nav
    const bottomNavLinks = page.locator("nav[aria-label='Supplier portal'] a");
    await expect(bottomNavLinks).toHaveCount(liveModuleCount);

    // Screenshot 1: Home in English at 390px
    await page.screenshot({ path: path.join(evidenceDir, "vu1-home-en.png") });

    // Mobile navigation and account settings have separate triggers.
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("dialog")).toContainText("Company documents");
    await expect(page.getByRole("button", { name: "العربية" })).toHaveCount(0);
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Account", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Account" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Account" }).getByText("Company documents")).toHaveCount(0);
    await page.getByRole("button", { name: "العربية" }).click();

    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "مطلوب منك" })).toBeVisible();

    // Close the popover before taking the Arabic Home screenshot
    await page.keyboard.press("Escape");

    // Screenshot 2: Home in Arabic at 390px
    await page.screenshot({ path: path.join(evidenceDir, "vu1-home-ar.png") });

    // Language persists after a full reload
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "مطلوب منك" })).toBeVisible();

    // Back arrow mirrors in RTL on a sub-page
    await page.goto("/vendor/notifications");
    const backLink = page.locator("main").getByRole("link", { name: "الرئيسية" });
    await expect(backLink).toBeVisible();
    const arrowSvg = backLink.locator("svg");
    const isMirrored = await arrowSvg.evaluate((el) => {
      const cs = getComputedStyle(el);
      return (cs.rotate && cs.rotate !== "none") || (cs.transform && cs.transform !== "none");
    });
    expect(isMirrored).toBe(true);

    // Restore English for subsequent runs
    const restoreRes = await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "en" },
    });
    expect(restoreRes.ok()).toBe(true);
  });

  test("F-V9: Old routes permanently redirect to new vendor routes", async ({ request }) => {
    const res = await request.get("/vendor/requisitions", { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers()["location"]).toMatch(/\/vendor\/tenders$/);
  });
});
