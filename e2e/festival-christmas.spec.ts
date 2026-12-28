import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";

const WEB_BASE = process.env.E2E_WEB_BASE_URL || "http://127.0.0.1:3000";
const SHOT_DIR = path.resolve(process.cwd(), "docs/evidence/festival/FT2");

const CHRISTMAS_ACTIVE = {
  code: "CHRISTMAS",
  greeting: "Season's greetings",
  motionAllowed: true,
  endsOn: "2026-12-30",
  primaryColor: "#E95E5E",
  onPrimary: "#3A0F0F",
  primaryText: "#A34242",
};

async function mockFestival(page: Page, payload: unknown) {
  await page.route("**/api/v1/public/festival/active**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payload),
    });
  });
}

async function loginAsAdmin(page: Page) {
  const username = process.env.E2E_ADMIN_USER || "";
  const password = process.env.E2E_ADMIN_PASSWORD || "";
  if (!username || !password) {
    throw new Error("E2E_ADMIN_USER and E2E_ADMIN_PASSWORD are required.");
  }
  let resp = await page.request.post(`${WEB_BASE}/api/auth/login`, {
    data: { username, password },
  });
  if (resp.status() === 409) {
    resp = await page.request.post(`${WEB_BASE}/api/auth/login`, {
      data: { username, password, confirmRevokeOldest: true },
    });
  }
  expect(resp.ok(), `Admin login failed (${resp.status()})`).toBeTruthy();
}

async function getContrastViolations(page: Page): Promise<string[]> {
  const res = await new AxeBuilder({ page })
    .withRules(["color-contrast"])
    .analyze();
  return res.violations.flatMap((v) =>
    v.nodes.map((n) => `${n.target.join(" ")} :: ${n.failureSummary ?? ""}`),
  );
}

test.describe("FT2 — Festival layer & Christmas theme (FT-T4, FT-T5, FT-T7)", () => {
  test.beforeAll(() => {
    mkdirSync(SHOT_DIR, { recursive: true });
  });

  test("FT-T4 & FT-T7: Christmas light/dark/calm/off/login/mobile/form/print/vendor and colours", async ({
    browser,
  }) => {
    test.setTimeout(120_000);

    // 1. Login scene On (unauthenticated)
    const loginCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const loginPage = await loginCtx.newPage();
    await mockFestival(loginPage, CHRISTMAS_ACTIVE);
    await loginPage.goto(`${WEB_BASE}/login`, { waitUntil: "domcontentloaded" });
    await expect(loginPage.locator('[data-festival-decoration="christmas-login-hills"]')).toBeVisible();
    await expect(loginPage.locator('[data-festival-decoration="christmas-login-greeting"]')).toBeVisible();
    await loginPage.screenshot({ path: path.join(SHOT_DIR, "login-on.png") });
    await loginCtx.close();

    // 2. Capture baseline focus ring with NO festival
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAsAdmin(page);
    await mockFestival(page, { code: null });
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    const baseRing = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--ring").trim(),
    );
    await page.screenshot({ path: path.join(SHOT_DIR, "home-off.png") });

    // Switch to Christmas On
    await page.unroute("**/api/v1/public/festival/active**");
    await mockFestival(page, CHRISTMAS_ACTIVE);
    await page.evaluate(() => {
      window.localStorage.setItem("oms_festival_mode", "on");
      window.localStorage.setItem("oms_festival_snow", "on");
    });
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("data-festival", "christmas");
    await expect(page.locator("html")).toHaveAttribute("data-festival-motion", "on");
    await expect(page.locator('[data-festival-decoration="christmas-lights"]')).toBeVisible();
    await expect(page.locator('[data-festival-decoration="christmas-hat"]')).toBeVisible();
    await expect(page.locator('[data-festival-decoration="christmas-card"]')).toBeVisible();
    await expect(page.locator('[data-festival-decoration="christmas-snow"]')).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "home-light-on.png") });

    // Verify FT-10 computed colours + unchanged focus ring
    await page.evaluate(() => {
      const btn = document.createElement("button");
      btn.id = "__fest_probe_btn";
      btn.className = "bg-primary text-primary-foreground";
      btn.textContent = "Primary";
      document.body.appendChild(btn);
      const txt = document.createElement("span");
      txt.id = "__fest_probe_txt";
      txt.className = "text-primary";
      txt.textContent = "Link";
      document.body.appendChild(txt);
    });
    await page.waitForTimeout(250);
    const colors = await page.evaluate(() => {
      const btn = document.getElementById("__fest_probe_btn")!;
      const txt = document.getElementById("__fest_probe_txt")!;
      const htmlStyle = getComputedStyle(document.documentElement);
      const btnStyle = getComputedStyle(btn);
      const txtStyle = getComputedStyle(txt);
      const result = {
        fill: btnStyle.backgroundColor,
        label: btnStyle.color,
        textOnWhite: txtStyle.color,
        ring: htmlStyle.getPropertyValue("--ring").trim(),
        primaryVar: htmlStyle.getPropertyValue("--primary").trim(),
      };
      btn.remove();
      txt.remove();
      return result;
    });
    console.log("COLORS:", JSON.stringify(colors));
    expect(colors.fill).toBe("rgb(233, 94, 94)");
    expect(colors.label).toBe("rgb(58, 15, 15)");
    expect(colors.textOnWhite).toBe("rgb(163, 66, 66)");
    expect(colors.ring).toBe(baseRing);

    // Home dark On
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, "home-dark-on.png") });
    await page.evaluate(() => document.documentElement.classList.remove("dark"));

    // Home Calm
    await page.evaluate(() => window.localStorage.setItem("oms_festival_mode", "calm"));
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-festival", "christmas");
    await expect(page.locator("html")).toHaveAttribute("data-festival-motion", "calm");
    await expect(page.locator('[data-festival-decoration="christmas-lights"]')).toBeVisible();
    await expect(page.locator('[data-festival-decoration="christmas-snow"]')).toHaveCount(0);
    await page.screenshot({ path: path.join(SHOT_DIR, "home-calm.png") });

    // Form page On (no snow)
    await page.evaluate(() => window.localStorage.setItem("oms_festival_mode", "on"));
    await page.goto(`${WEB_BASE}/app/requests/new`, { waitUntil: "domcontentloaded" });
    await expect(page.locator('[data-festival-decoration="christmas-lights"]')).toBeVisible();
    await expect(page.locator('[data-festival-decoration="christmas-snow"]')).toHaveCount(0);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, "form-on.png") });

    // Print preview (no decorations)
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "load" });
    await page.waitForTimeout(800);
    await expect(page.locator('[data-festival-decoration="christmas-lights"]')).toBeVisible();
    await page.emulateMedia({ media: "print" });
    const lightsDisplay = await page
      .locator('[data-festival-decoration="christmas-lights"]')
      .evaluate((el) => getComputedStyle(el).display);
    expect(lightsDisplay).toBe("none");
    await page.screenshot({ path: path.join(SHOT_DIR, "print-preview.png") });
    await page.emulateMedia({ media: "screen" });

    // Vendor page (no data-festival, normal primary)
    await page.goto(`${WEB_BASE}/vendor`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    const vendorAttr = await page.locator("html").getAttribute("data-festival");
    expect(vendorAttr).toBeNull();
    const vendorPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
    );
    expect(vendorPrimary.toUpperCase()).not.toBe("#E95E5E");

    // Phone 390 px On
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "domcontentloaded" });
    await expect(page.locator('[data-festival-decoration="christmas-snow"]')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, "home-390-on.png") });

    await ctx.close();
  });

  test("FT-T5: no chunk when inactive; 10s snow trace <50ms longtask and CLS 0", async ({
    browser,
  }) => {
    test.setTimeout(60_000);

    // No festival active -> christmas chunk must NOT be requested
    const noFestCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const noFestPage = await noFestCtx.newPage();
    const requestedChunks: string[] = [];
    noFestPage.on("request", (req) => {
      if (req.url().toLowerCase().includes("christmas")) requestedChunks.push(req.url());
    });
    await mockFestival(noFestPage, { code: null });
    await loginAsAdmin(noFestPage);
    await noFestPage.goto(`${WEB_BASE}/app`, { waitUntil: "load" });
    await noFestPage.waitForTimeout(2000);
    expect(requestedChunks.length).toBe(0);
    await noFestCtx.close();

    // 10s snow trace
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await mockFestival(page, CHRISTMAS_ACTIVE);
    await loginAsAdmin(page);
    await page.goto(`${WEB_BASE}/app`, { waitUntil: "load" });
    await expect(page.locator('[data-festival-decoration="christmas-snow"]')).toBeVisible();
    await page.waitForTimeout(1000);

    const trace = await page.evaluate(async () => {
      let maxLongTask = 0;
      let cls = 0;
      const ltObs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.duration > maxLongTask) maxLongTask = e.duration;
        }
      });
      const clsObs = new PerformanceObserver((list) => {
        for (const e of list.getEntries() as any[]) {
          if (!e.hadRecentInput) cls += e.value || 0;
        }
      });
      try {
        ltObs.observe({ type: "longtask", buffered: false });
      } catch {}
      try {
        clsObs.observe({ type: "layout-shift", buffered: false });
      } catch {}
      await new Promise((r) => setTimeout(r, 10_000));
      ltObs.disconnect();
      clsObs.disconnect();
      return { maxLongTask: Math.round(maxLongTask), cls: Number(cls.toFixed(4)) };
    });

    console.log("SNOW_TRACE:", JSON.stringify(trace));
    expect(trace.maxLongTask).toBeLessThan(50);
    expect(trace.cls).toBe(0);
    await ctx.close();
  });

  test("FT-T7 axe: zero new color-contrast failures on home, requests list, new-request form", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const routes = ["/app", "/app/requests", "/app/requests/new"];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await loginAsAdmin(page);

    let totalNewFailures = 0;
    for (const route of routes) {
      await page.unroute("**/api/v1/public/festival/active**");
      await mockFestival(page, { code: null });
      await page.goto(`${WEB_BASE}${route}`, { waitUntil: "load" });
      await page.waitForTimeout(1000);
      const offViolations = new Set(await getContrastViolations(page));

      await page.unroute("**/api/v1/public/festival/active**");
      await mockFestival(page, CHRISTMAS_ACTIVE);
      await page.evaluate(() => window.localStorage.setItem("oms_festival_mode", "on"));
      await page.goto(`${WEB_BASE}${route}`, { waitUntil: "load" });
      await expect(page.locator("html")).toHaveAttribute("data-festival", "christmas");
      await page.waitForTimeout(1000);
      const onViolations = await getContrastViolations(page);
      const newOnes = onViolations.filter((v) => !offViolations.has(v));
      console.log(`AXE ${route}: off=${offViolations.size} on=${onViolations.length} new=${newOnes.length}`);
      if (newOnes.length > 0) console.log(newOnes.slice(0, 5));
      totalNewFailures += newOnes.length;
    }

    expect(totalNewFailures).toBe(0);
    await ctx.close();
  });
});
