import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { roles, routes } from "./ia-proof.setup";

test.describe.configure({ timeout: 60000 });

const hidden = [
  "/app/workforce/onboarding", "/app/onboarding", "/app/budget", "/app/budget/dashboard",
  "/app/budget/dept-budget", "/app/budget/transactions",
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
    const labels = ["Home", "New request", "Recent requests", "No requests yet", "RASIKH"];
    for (const el of document.querySelectorAll("h1,h2,p,span,a")) {
      if (!el.children.length && labels.includes(el.textContent?.trim() ?? "")) el.setAttribute("data-ia-label", "");
    }
  });
  await page.screenshot({ path: `docs/evidence/vendor-portal/ia9/${role}-${width}-${view}.png`, style, animations: "disabled" });
}

test("IA9 Home, menus and hidden paths", async ({ browser, request }) => {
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
      const required: string[] = JSON.parse(process.env[`IA_REQUIRED_${role}`] ?? "[]");
      if (role !== "VENDOR") {
        await expect(page.locator("h1")).toHaveText("Home");
        for (const href of required) {
          const target = href === "/app/settings/requisitions" ? "/app/settings" : href;
          await expect((href === "/app/requests/new" ? page : menu).locator(`a[href="${target}"]`).first()).toBeVisible();
        }
      }
      await capture(page, role, 1440, "home-menu");
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(menu).toBeHidden();
      await capture(page, role, 390, "home");
      await page.locator(role === "VENDOR" ? 'button[aria-haspopup="dialog"]:visible' : '[aria-label="RASIKH navigation"]').first().click({ timeout: 4000 });
      await expect(menu).toBeVisible();
      await expect(menu.locator("a")).toHaveCount(count);
      await capture(page, role, 390, "menu");
      if (required.includes("/app/me")) {
        await menu.locator('a[href="/app/me"]').click();
        await expect(page.getByRole("tab", { name: "Profile", exact: true })).toHaveAttribute("aria-selected", "true");
        await expect(page.locator('[role="tabpanel"]').first()).toBeVisible();
        console.log(role, "My space open");
      }
      if (required.includes("/app/settings/requisitions")) {
        await page.goto("/app/settings");
        await expect(page.locator('a[href="/app/settings/requisitions"]').first()).toBeVisible();
      }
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
  const headings = await page.locator("h1").count();
  if (headings !== 1) issues.push("h1-" + headings);
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) issues.push("overflow");
  const result = await new AxeBuilder({ page }).analyze();
  for (const rule of result.violations) {
    if (rule.impact === "critical" || rule.impact === "serious") {
      issues.push(rule.id);
      const markers = rule.nodes.slice(0, 3).map(node =>
        node.html.match(/^<([a-z0-9-]+)/)?.[1] + " " +
        (node.html.match(/class="([^"]+)"/)?.[1] ?? "").split(" ")
          .filter(value => /^(text|bg|overflow|flex|grid|rounded|font|border|px|py|p|w|h)-[a-z0-9-]+$/.test(value)).slice(0, 6).join(" "));
      console.log(rule.id, markers.join(" / "));
    }
  }
  for (const list of await page.getByRole("tablist").all()) {
    const tabs = list.locator('[role="tab"]:visible:not(:disabled):not([aria-disabled="true"])');
    const count = await tabs.count();
    if (!count) issues.push("empty-tablist");
    if (count < 2) continue;
    const vertical = await list.getAttribute("aria-orientation") === "vertical";
    await tabs.first().press(vertical ? "ArrowDown" : "ArrowRight", { timeout: 2000 });
    try {
      await expect(tabs.nth(1)).toBeFocused({ timeout: 2000 });
    } catch {
      issues.push("arrow");
    }
  }
  return issues;
}

test("IA9 Home link crawl and page accessibility", async ({ browser }) => {
  // IA9 caps each page separately. Keep time for cleanup within the run budget.
  test.setTimeout(360000);
  const deadline = Date.now() + 335000;
  const inventory = await routes();
  const patterns = inventory.sort((a, b) => Number(a.includes("[")) - Number(b.includes("[")))
    .map(path => ({ path, match: new RegExp("^" + path.replace(/\[[^\]]+\]/g, "[^/]+") + "$") }));
  const completed = new Set<string>();
  const failures: string[] = [];
  await Promise.all(available.map(async role => {
    const context = await browser.newContext({ storageState: state(role), viewport: { width: 1440, height: 900 } });
    const queue = new Set([home(role)]);
    const reached = new Set<string>();
    const audited = new Set<string>();
    for (const url of queue) {
      if (Date.now() >= deadline) {
        failures.push(role + " SLOW remaining links");
        break;
      }
      const route = patterns.find(entry => entry.match.test(url.split("?")[0]))?.path ?? "unknown";
      const page = await context.newPage();
      const started = Date.now();
      const budget = Math.min(60000, deadline - started);
      const employee = route === "/app/employees/[employeeId]";
      // Never log a concrete employee URL, query, or response body.
      const pending = new Map<import("@playwright/test").Request, number>();
      if (employee) {
        page.on("request", request => {
          if (/^\/api\/workforce\/employees\/[^/]+(\/overview)?$/.test(new URL(request.url()).pathname)) {
            pending.set(request, Date.now());
          }
        });
        page.on("requestfinished", request => {
          const start = pending.get(request);
          if (!start) return;
          console.log("Employee API", new URL(request.url()).pathname.endsWith("/overview") ? "overview" : "profile", Date.now() - start, "ms");
          pending.delete(request);
        });
      }
      let slow = false;
      const timer = setTimeout(() => {
        slow = true;
        void page.close().catch(() => {});
      }, budget);
      try {
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
        if (response?.status() !== 200 || !new URL(page.url()).pathname.startsWith(home(role))) {
          failures.push(role + " " + route + " " + response?.status());
          continue;
        }
        if (route === "unknown" || hidden.includes(url)) failures.push(role + " removed link");
        await page.locator(nav(role)).first().waitFor({ timeout: 15000 });
        await page.locator("h1").first().waitFor({ state: "attached", timeout: 6000 }).catch(() => {});
        await page.waitForLoadState("networkidle", { timeout: 1800 }).catch(() => {});
        reached.add(route);
        for (const link of await page.locator("a[href]").evaluateAll(links => links.flatMap(el => {
          const target = new URL((el as HTMLAnchorElement).href, location.href);
          return target.origin === location.origin && !target.pathname.startsWith("/api/") ? [target.pathname + target.search] : [];
        }))) queue.add(link);
        if (!audited.has(route)) {
          await page.setViewportSize({ width: 390, height: 844 });
          const issues = await inspect(page);
          audited.add(route);
          completed.add(route);
          console.log("audit", role, route, issues.join(",") || "PASS");
          if (issues.length) failures.push(role + " " + route + " " + issues.join(","));
        }
      } catch {
        const result = slow && budget < 60000 ? "DEFERRED crawl budget" : slow ? "SLOW" : "FAIL";
        console.log(role, route, result);
        failures.push(role + " " + route + " " + result);
      } finally {
        clearTimeout(timer);
        if (employee) {
          console.log("Employee page elapsed", Date.now() - started, "ms, budget", budget);
          for (const [request, start] of pending) {
            console.log("Unfinished", new URL(request.url()).pathname.endsWith("/overview") ? "overview" : "profile", Date.now() - start, "ms");
          }
        }
        await page.close().catch(() => {});
      }
    }
    console.log(role, "routes", reached.size, "links", queue.size);
    await context.close();
  }));
  const missing = inventory.filter(route => route.startsWith("/app") && !completed.has(route));
  console.log("unverified", missing.join(","));
  expect([...failures, ...missing]).toEqual([]);
});
