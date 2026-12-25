import { expect, test, type Page } from "@playwright/test";
import { APPROVE_BURST_EVENT } from "../lib/festival/types";

const base = process.env.E2E_WEB_BASE_URL || "http://127.0.0.1:3013";
const output = "docs/evidence/festival/FT4";
const active = {
  code: "NEW_YEAR", greeting: "Happy New Year", motionAllowed: true,
  endsOn: "2027-01-03", primaryColor: null, onPrimary: null, primaryText: null,
};
const endpoint = "**/api/v1/public/festival/active**";
const decoration = (page: Page, name: string) => page.locator(`[data-festival-decoration="new-year-${name}"]`);
const shot = (page: Page, name: string) => page.screenshot({
  path: `${output}/${name}.png`,
  mask: [page.getByRole("button", { name: "User Account Menu" })],
  maskColor: "var(--internal-nav-surface)",
  style: `[data-sidebar="content"] ~ div, .shrink-0.border-t.px-4, nextjs-portal { visibility: hidden !important; }
    h2.text-white, [data-festival-decoration="new-year-card"] h2 span { filter: blur(7px); }`,
});
async function primary(page: Page) {
  return page.evaluate(() => {
    const button = document.createElement("button");
    button.className = "bg-primary text-primary-foreground";
    document.body.appendChild(button);
    const style = getComputedStyle(button);
    const colors = [style.backgroundColor, style.color];
    button.remove();
    return colors;
  });
}

test.use({ viewport: { width: 1440, height: 900 }, timezoneId: "America/New_York", colorScheme: "light" });
test.setTimeout(120000);

test("FT-T4 New Year login and global disable", async ({ page }) => {
  let requests = 0;
  await page.route(endpoint, route => { requests++; return route.fulfill({ json: active }); });
  await page.goto(base + "/login");
  if (process.env.NEXT_PUBLIC_FESTIVALS === "off") {
    await page.waitForLoadState("networkidle");
    expect(requests).toBe(0);
    await expect(page.locator("[data-festival-decoration]")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-festival");
  } else {
    await expect(decoration(page, "login")).toHaveText("Happy New Year");
    await expect(decoration(page, "sparks")).toHaveCount(0);
  }
});

test("FT-T4 Dubai countdown, daily fireworks, modes and isolation", async ({ page }) => {
  const data = { username: process.env.E2E_ADMIN_USER, password: process.env.E2E_ADMIN_PASSWORD };
  let login = await page.request.post(base + "/api/auth/login", { data });
  if (login.status() === 409 && process.env.E2E_REVOKE_OLDEST === "yes") {
    login = await page.request.post(base + "/api/auth/login", { data: { ...data, confirmRevokeOldest: true } });
  }
  expect(login.status()).toBe(200);
  try {
    await page.route(endpoint, route => route.fulfill({ json: active }));

    await page.addInitScript(() => {
      const fixed = Date.parse(sessionStorage.getItem("test-time") || "2026-12-31T18:00:00+04:00");
      window.Date = new Proxy(Date, {
        construct: (target, args) => Reflect.construct(target, args.length ? args : [fixed]),
        get: (target, key) => key === "now" ? () => fixed : Reflect.get(target, key),
      });
      const raf = window.requestAnimationFrame.bind(window);
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      let drew = false;
      let animationStart: number | undefined;
      let canvas: HTMLCanvasElement | undefined;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        if (this.canvas.dataset.festivalDecoration === "new-year-sparks") {
          drew = true;
          canvas = this.canvas;
        }
        clear.apply(this, args);
      };
      window.requestAnimationFrame = callback => raf(now => {
        drew = false;
        const start = performance.now();
        callback(now);
        if (drew) {
          animationStart ??= now;
          performance.measure("firework-frame", { start });
        }
        if (animationStart !== undefined && canvas && !canvas.isConnected) {
          performance.measure("firework-lifetime", { start: animationStart, end: now });
          animationStart = undefined;
        }
      });
      new PerformanceObserver(list => {
        for (const task of list.getEntries()) {
          performance.measure("long-task", { start: task.startTime, duration: task.duration });
        }
      }).observe({ type: "longtask", buffered: true });
    });
    const home = async () => {
      await page.goto("about:blank");
      await page.goto(base + "/app", { waitUntil: "domcontentloaded" });
      await expect(card).toBeVisible({ timeout: 35000 });
    };
    const card = decoration(page, "card");
    const sparks = decoration(page, "sparks");
    const lights = decoration(page, "lights");
    const root = page.locator("html");
    const burst = () => page.evaluate(name => window.dispatchEvent(new CustomEvent(name, { detail: { x: 400, y: 300 } })), APPROVE_BURST_EVENT);
    await home();
    await expect(card).toContainText("6 hours to 2027", { timeout: 35000 });
    await expect(card.getByRole("heading")).toHaveText(/^Happy New Year, .+\.$/);
    await expect(lights).toBeVisible();
    await expect(lights.locator("ellipse").first()).toHaveAttribute("fill", "var(--fest-gold)");
    await expect(lights.locator("ellipse").nth(1)).toHaveAttribute("fill", "var(--fest-hat-trim)");
    await expect(sparks).toBeVisible();
    await shot(page, "dec-31-countdown");
    await expect(sparks).toHaveCount(0);
    const normal = await primary(page);
    await expect(root).not.toHaveAttribute("data-festival-has-primary");
    await page.evaluate(() => sessionStorage.setItem("test-time", "2027-01-01T01:00:00+04:00"));
    await home();
    await expect(card).toContainText("Welcome to 2027.");
    await expect(card).not.toContainText("hours to");
    await expect(sparks).toBeVisible();
    await expect(sparks).toHaveCSS("pointer-events", "none");
    await expect(sparks).toHaveAttribute("aria-hidden", "true");
    await page.waitForTimeout(650);
    await shot(page, "jan-01-on");
    await expect(sparks).toHaveCount(0);
    const trace = await page.evaluate(() => {
      const frames = performance.getEntriesByName("firework-frame");
      if (!frames.length) throw new Error("Missing canvas trace");
      const tasks = performance.getEntriesByName("long-task").filter(task => frames.some(frame =>
        frame.startTime < task.startTime + task.duration && frame.startTime + frame.duration > task.startTime));
      return {
        frames: frames.length,
        duration: performance.getEntriesByName("firework-lifetime")[0]?.duration,
        longest: Math.max(...frames.map(f => f.duration), ...tasks.map(t => t.duration)),
      };
    });
    console.log("Fireworks", trace, "primary", normal);
    expect(trace.frames).toBeGreaterThan(5);
    expect(trace.duration).toBeGreaterThanOrEqual(2500);
    expect(trace.duration).toBeLessThan(2900);
    expect(trace.longest).toBeLessThan(50);

    await home();
    await expect(card).toBeVisible();
    await page.waitForTimeout(450);
    await expect(sparks).toHaveCount(0);
    expect(await page.evaluate(() => performance.getEntriesByName("firework-frame").length)).toBe(0);
    await shot(page, "jan-01-repeat");
    await burst();
    await expect(sparks).toBeVisible();
    await expect(sparks).toHaveCount(0);
    await page.emulateMedia({ media: "print" });
    await expect(card).toBeHidden();
    await expect(lights).toBeHidden();
    await page.emulateMedia({ media: "screen" });
    const choose = async (name: string) => {
      await page.getByRole("button", { name: "User Account Menu" }).click();
      const option = page.getByRole("group", { name: "Festive decorations" })
        .getByRole("button", { name, exact: true });
      await option.click();
      await expect(option).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Escape");
      await expect(option).toBeHidden();
    };
    await choose("Calm");
    await expect(root).toHaveAttribute("data-festival-motion", "calm");
    await expect(card).toBeVisible();
    await expect(lights.locator(".fest-bulb-twinkle")).toHaveCount(0);
    await burst();
    await expect(sparks).toHaveCount(0);
    await shot(page, "jan-01-calm");
    await choose("On");
    await expect(root).toHaveAttribute("data-festival-motion", "on");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(root).toHaveAttribute("data-festival-motion", "calm");
    await expect(card).toBeVisible();
    await expect(sparks).toHaveCount(0);
    await choose("Off");
    await expect(page.locator("#internal-sidebar")).toBeVisible();
    await expect(page.locator("[data-festival-decoration]")).toHaveCount(0);
    await expect(root).not.toHaveAttribute("data-festival");
    expect(await primary(page)).toEqual(normal);
    await choose("On");
    await page.goto(base + "/vendor");
    await expect(page).toHaveURL(/\/vendor/);
    await expect(root).not.toHaveAttribute("data-festival");
    await expect(page.locator("[data-festival-decoration]")).toHaveCount(0);
  } finally {
    await page.request.post(base + "/api/auth/logout");
  }
});
