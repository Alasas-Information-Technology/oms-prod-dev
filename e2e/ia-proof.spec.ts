import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { roles, routes } from "./ia-proof.setup";

test.describe.configure({ timeout: 60000 });

const hidden = [
  "/app/workforce/onboarding", "/app/onboarding", "/app/budget", "/app/budget/dashboard",
  "/app/budget/dept-budget", "/app/budget/transactions", "/app/vendors/new", "/app/vendors/sample",
  "/vendor/onboarding/sample/documents", "/c/sample",
];
const state = (role: string) => process.env[`IA_STATE_${role}`];
const available = roles.filter(state);
const nav = (role: string) => role === "VENDOR" ? "nav:visible" : 'nav[aria-label="Main navigation"]:visible';
const home = (role: string) => role === "VENDOR" ? "/vendor" : "/app";

async function capture(page: Page, role: string, width: number, view: string) {
  // Only static navigation labels and known Home text may appear in evidence.
  const style = `
    *, *::before, *::after { -webkit-text-fill-color: transparent !important; text-shadow: none !important; background-image: none !important }
    img, canvas, video, iframe, input, textarea, [data-slot="avatar"], nextjs-portal { visibility: hidden !important }
    ${nav(role).replace(":visible", "")}, ${nav(role).replace(":visible", "")} *,
    [data-ia-label] { -webkit-text-fill-color: currentColor !important }
  `;
  await page.evaluate(() => {
    const labels = ["Needs you", "New request", "Recent requests", "Nothing needs you right now", "No requests yet", "RASIKH"];
    for (const el of document.querySelectorAll("h1,h2,p,span,a")) {
      if (!el.children.length && labels.includes(el.textContent?.trim() ?? "")) el.setAttribute("data-ia-label", "");
    }
  });
  await page.screenshot({ path: `docs/evidence/vendor-portal/ia7/${role}-${width}-${view}.png`, style, animations: "disabled" });
}

test("IA7 Home, menus and hidden paths", async ({ browser, request }) => {
  const failures: string[] = [];
  expect((await request.get("/c/sample", { maxRedirects: 0 })).status()).toBe(404);
  await Promise.all(available.map(async role => {
    const page = await browser.newPage({ storageState: state(role), viewport: { width: 1440, height: 1050 } });
    try {
      const root = home(role);
      const paths = hidden.filter(url => url.startsWith(root));
      const codes = await Promise.all(paths.map(async url => (await page.request.get(url, { maxRedirects: 0 })).status()));
      console.log(role, "hidden", codes.join(","));
      if (codes.some(code => code !== 404)) failures.push(role + " hidden");
      await page.goto(root, { waitUntil: "domcontentloaded" });
      const menu = page.locator(nav(role)).first();
      await expect(menu).toBeVisible();
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {});
      const count = await menu.locator("a").count();
      console.log(role, "menu", count);
      if (!count || count > 14) failures.push(role + " count");
      await capture(page, role, 1440, "home-menu");
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(menu).toBeHidden();
      await capture(page, role, 390, "home");
      await page.locator(role === "VENDOR" ? 'button[aria-haspopup="dialog"]:visible' : '[aria-label="RASIKH navigation"]').first().click({ timeout: 4000 });
      await expect(menu).toBeVisible();
      await expect(menu.locator("a")).toHaveCount(count);
      await capture(page, role, 390, "menu");
    } catch {
      failures.push(role + " evidence");
    } finally {
      await page.close();
    }
  }));
  expect(available.length).toBeGreaterThan(0);
  expect(failures).toEqual([]);
});

async function inspect(page: Page) {
  const issues: string[] = [];
  if (await page.locator("h1").count() !== 1) issues.push("h1");
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) issues.push("overflow");
  const result = await new AxeBuilder({ page }).analyze();
  for (const rule of result.violations) {
    if (rule.impact === "critical" || rule.impact === "serious") issues.push(rule.id);
  }
  for (const list of await page.getByRole("tablist").all()) {
    const tabs = list.locator('[role="tab"]:visible:not(:disabled):not([aria-disabled="true"])');
    const count = await tabs.count();
    if (!count) issues.push("empty-tablist");
    if (count < 2) continue;
    const vertical = await list.getAttribute("aria-orientation") === "vertical";
    await tabs.first().press(vertical ? "ArrowDown" : "ArrowRight", { timeout: 2000 });
    if (!await tabs.nth(1).evaluate(el => el === document.activeElement)) issues.push("arrow");
  }
  return issues;
}

test("IA7 Home link crawl and page accessibility", async ({ browser }) => {
  const inventory = await routes();
  const patterns = inventory.sort((a, b) => Number(a.includes("[")) - Number(b.includes("[")))
    .map(path => ({ path, match: new RegExp("^" + path.replace(/\[[^\]]+\]/g, "[^/]+") + "$") }));
  const audited = new Set<string>();
  const completed = new Set<string>();
  const failures: string[] = [];
  await Promise.all(available.map(async role => {
    const page = await browser.newPage({ storageState: state(role), viewport: { width: 1440, height: 900 } });
    const queue = new Set([home(role)]);
    const reached = new Set<string>();
    for (const url of queue) {
      const route = patterns.find(entry => entry.match.test(url.split("?")[0]))?.path ?? "unknown";
      try {
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 12000 });
        if (response?.status() !== 200 || !new URL(page.url()).pathname.startsWith(home(role))) {
          failures.push(role + " " + route + " " + response?.status());
          continue;
        }
        if (route === "unknown" || hidden.includes(url)) failures.push(role + " removed link");
        await page.locator(nav(role)).first().waitFor({ timeout: 5000 });
        await page.waitForLoadState("networkidle", { timeout: 1800 }).catch(() => {});
        reached.add(route);
        for (const link of await page.locator("a[href]").evaluateAll(links => links.flatMap(el => {
          const target = new URL((el as HTMLAnchorElement).href, location.href);
          return target.origin === location.origin && !target.pathname.startsWith("/api/") ? [target.pathname + target.search] : [];
        }))) queue.add(link);
        if (route.startsWith("/app") && !audited.has(route)) {
          audited.add(route);
          await page.setViewportSize({ width: 390, height: 844 });
          const issues = await inspect(page);
          completed.add(route);
          console.log("audit", route, issues.join(",") || "PASS");
          if (issues.length) failures.push(route + " " + issues.join(","));
          await page.setViewportSize({ width: 1440, height: 900 });
        }
      } catch {
        console.log(role, route, "incomplete");
        failures.push(role + " " + route + " incomplete");
      }
    }
    console.log(role, "routes", reached.size, "links", queue.size);
    await page.close();
  }));
  const missing = inventory.filter(route => route.startsWith("/app") && !completed.has(route));
  console.log("unverified", missing.join(","));
  expect([...failures, ...missing]).toEqual([]);
});
