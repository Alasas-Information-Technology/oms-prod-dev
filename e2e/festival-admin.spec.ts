import { festivalPageDenial } from "../lib/festival/access";
import { getFilteredNavGroups } from "../lib/navigation/internal-nav";
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import type { AdminFestival } from "../lib/festival/admin-api";
import path from "node:path";

const WEB_BASE = process.env.E2E_WEB_BASE_URL || "http://127.0.0.1:3001";
const SHOT_DIR = path.resolve(process.cwd(), "docs/evidence/festival/FT3");

async function loginAs(page: Page, username: string, password: string) {
  let resp = await page.request.post(`${WEB_BASE}/api/auth/login`, {
    data: { username, password },
  });
  if (resp.status() === 409 && process.env.E2E_REVOKE_OLDEST === "yes") {
    resp = await page.request.post(`${WEB_BASE}/api/auth/login`, {
      data: { username, password, confirmRevokeOldest: true },
    });
  }
  expect(resp.ok(), `Login failed (${resp.status()})`).toBeTruthy();
}

test.describe("FT3 — Administration > Festival themes (FT-T6)", () => {
  test.beforeAll(() => {
    mkdirSync(SHOT_DIR, { recursive: true });
  });

  test("FT-T6: list, Edit sheet (#E95E5E ratios), 422 colour, 409 banner, preview, 390px, save & restore", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const adminUser = process.env.E2E_ADMIN_USER || "";
    const adminPass = process.env.E2E_ADMIN_PASSWORD || "";
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAs(page, adminUser, adminPass);

    // Snapshot original Christmas row from API so we restore it exactly
    const beforeResp = await page.request.get(`${WEB_BASE}/api/v1/admin/festivals`);
    expect(beforeResp.ok()).toBeTruthy();
    const beforeAll = (await beforeResp.json()) as AdminFestival[];
    const xmasBefore = beforeAll.find((f) => f.code === "CHRISTMAS");
    expect(xmasBefore).toBeTruthy();

    if (!xmasBefore) throw new Error("Missing Christmas");
    const shot = async (name: string) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(SHOT_DIR, name + ".png"),
        animations: "disabled",
        style: `#internal-sidebar [data-slot="dropdown-menu-trigger"], #internal-sidebar .shrink-0.border-t, [data-slot="sheet-description"], nextjs-portal { visibility: hidden !important; }`,
      });
    };
    const row = page.getByTestId("festival-row-CHRISTMAS");
    const save = page.getByRole("button", { name: "Save changes" });
    const url = "**/api/v1/admin/festivals/CHRISTMAS";
    try {
      await page.goto(`${WEB_BASE}/app/administration/festival-themes`, { waitUntil: "load" });
      await expect(page.getByTestId("festival-row-CHRISTMAS")).toBeVisible({ timeout: 35000 });
      await expect(page.getByTestId("festival-row-NEW_YEAR")).toBeVisible();
      await expect(page.locator('[data-testid^="festival-row-"]')).toHaveCount(7);
      await expect(page.locator('a[href="/app/administration/festival-themes"]').first()).toBeVisible();
      await shot("list");

      // Phone 390 px list screenshot
      await page.setViewportSize({ width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await shot("mobile-390");
      await page.setViewportSize({ width: 1440, height: 900 });

      // Open Edit sheet for Christmas
      await page.getByTestId("festival-row-CHRISTMAS").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit Christmas" })).toBeVisible();
      await expect(page.getByText("3.37:1 — Passes")).toBeVisible();
      await expect(page.getByText("4.96:1 — Passes")).toBeVisible();
      await expect(page.getByText("6.15:1 — Passes")).toBeVisible();
      const previewHref = await page.getByRole("link", { name: "Preview" }).getAttribute("href");
      expect(previewHref).toBe("/app?festival=CHRISTMAS");
      await expect(page.getByRole("link", { name: "Preview" })).toHaveAttribute("target", "_blank");
      await page.getByText("6.15:1 — Passes").scrollIntoViewIfNeeded();
      await shot("edit-christmas");

      // 422 on colour #FFD9D9
      await page.locator("#festival-primary-colour").fill("#FFD9D9");
      const put = () => page.waitForResponse(r => r.request().method() === "PUT" && r.url().endsWith("/festivals/CHRISTMAS"));
      const invalid = put();
      await save.click();
      expect((await invalid).status()).toBe(422);
      const error = page.getByTestId("festival-colour-error");
      await expect(error).toContainText(/darker colour/i);
      await error.scrollIntoViewIfNeeded();
      await shot("colour-422");

      await page.locator("#festival-primary-colour").fill(xmasBefore.primaryColor!);
      // Send an impossible version so the real service rejects the update.
      await page.route(url, route => route.continue({
        postData: JSON.stringify({ ...route.request().postDataJSON(), rowVer: "0x0000000000000000" }),
      }));
      const stale = put();
      await save.click();
      expect((await stale).status()).toBe(409);
      await expect(page.getByTestId("festival-conflict-banner")).toBeInViewport();
      await shot("conflict-409");
      await page.unroute(url);
      await page.getByRole("button", { name: "Reload latest" }).click();
      await expect(page.getByTestId("festival-conflict-banner")).toHaveCount(0);

      // Exercise successful mutations in memory so audit metadata stays identical.
      let draft = xmasBefore;
      await page.route(url, async route => {
        const body = route.request().postDataJSON();
        expect(body.rowVer).toBe(draft.rowVer);
        draft = { ...draft, ...body, updatedBy: "ZZ_E2E", updatedAt: new Date().toISOString(), rowVer: draft.rowVer + "1" };
        await route.fulfill({ json: draft });
      });
      await page.getByLabel("Start date").fill("2026-12-19");
      await save.click();
      await expect(page.getByText(/Last saved by ZZ_E2E/)).toBeVisible();
      await expect(row).toContainText("2026-12-19");
      await page.keyboard.press("Escape");
      const toggle = row.getByRole("switch");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-checked", String(!xmasBefore.isEnabled));
      expect(draft.isEnabled).toBe(!xmasBefore.isEnabled);
      await page.reload();
      await expect(row).toContainText(xmasBefore.startsOn!);
      await expect(toggle).toHaveAttribute("aria-checked", String(xmasBefore.isEnabled));
    } finally {
      const afterResp = await page.request.get(`${WEB_BASE}/api/v1/admin/festivals`);
      expect(afterResp.ok()).toBeTruthy();
      expect(await afterResp.json()).toEqual(beforeAll);
      await page.request.post(`${WEB_BASE}/api/auth/logout`);
      await ctx.close();
    }
  });

  test("FT-T6 viewer claims: sidebar and page guard agree", async () => {
    const path = "/app/administration/festival-themes";
    const permissions = ["SECURITY.ADMIN"];
    const links = () => getFilteredNavGroups({ roles: [], permissions })
      .flatMap(group => group.items.map(item => item.url));
    expect(links()).toContain("/app/administration/security");
    expect(links()).not.toContain(path);
    const denial = festivalPageDenial(path, permissions);
    expect(denial?.status).toBe(403);
    expect(await denial?.text()).toContain("don’t have access");
    permissions.push("FESTIVAL_THEME_MANAGE");
    expect(links()).toContain(path);
    expect(festivalPageDenial(path, permissions)).toBeNull();
  });

  test("FT-T6 without permission: no sidebar entry and API answers 403", async ({ browser }) => {
    test.setTimeout(60_000);
    const personaUser = process.env.E2E_FESTIVAL_VIEWER_USER || process.env.E2E_PERSONA_USER;
    const personaPass = process.env.E2E_FESTIVAL_VIEWER_PASSWORD || process.env.E2E_PERSONA_PASSWORD || "";
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    if (!personaUser || personaUser === process.env.E2E_ADMIN_USER || !personaPass) {
      throw new Error("Set E2E_FESTIVAL_VIEWER_USER and E2E_FESTIVAL_VIEWER_PASSWORD for a separate non-manager.");
    }
    await loginAs(page, personaUser, personaPass);

    // Confirm API returns 403 for non-admin
    const apiResp = await page.request.get(`${WEB_BASE}/api/v1/admin/festivals`);
    expect(apiResp.status()).toBe(403);

    // Confirm sidebar has no "Festival themes" entry
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "load" });
    await expect(page.locator("#internal-sidebar")).toBeVisible();
    await expect(page.getByRole("link", { name: "Festival themes" })).toHaveCount(0);

    // Confirm route denies access
    const denied = await page.goto(`${WEB_BASE}/app/administration/festival-themes`, { waitUntil: "load" });
    expect(denied?.status()).toBe(403);
    await expect(page.getByText(/don.?t have access/i)).toBeVisible();
    await page.request.post(`${WEB_BASE}/api/auth/logout`);
    await ctx.close();
  });
});
