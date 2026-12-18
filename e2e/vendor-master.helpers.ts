import { test, expect, type Browser, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";

export async function disposable(
  browser: Browser,
  run: (page: Page, name: string, email: string) => Promise<void>,
) {
  test.skip(
    !process.env.MASTER_PROCUREMENT || !process.env.MASTER_READY,
    "DEFERRED Procurement or directory unavailable",
  );
  const page = await browser.newPage({
    storageState: process.env.MASTER_PROCUREMENT,
    viewport: { width: 390, height: 844 },
  });
  const name = "ZZ_E2E_" + randomUUID();
  const email = process.env.E2E_VENDOR_EMAIL;
  // Only an explicitly configured DEV lifecycle may delete this run's data.
  const cleanup = process.env.E2E_VENDOR_TEARDOWN_PATH;
  try {
    test.skip(
      !email ||
        !cleanup?.startsWith("/api/") ||
        !/^[/a-z0-9_-]+$/i.test(cleanup),
      "DEFERRED no DEV cleanup or test mailbox",
    );
    const scope = cleanup + "/" + name;
    const preflight = await page.request.fetch(scope, {method: "OPTIONS"});
    test.skip(
      !preflight.ok() || !preflight.headers().allow?.includes("DELETE"),
      "DEFERRED no reversible fixture scope",
    );
    try {
      await run(page, name, email!);
    } finally {
      const result = await page.request.delete(scope);
      console.log("Reverse cleanup", result.status());
      expect(result.ok()).toBeTruthy();
      const check = await page.request.get("/api/vendors", {
        params: { q: name },
      });
      expect((await check.json()).items.length).toBe(0);
    }
  } finally {
    await page.close();
  }
}
export async function create(
  page: Page,
  name: string,
  email: string,
  invite = false,
) {
  await page.goto("/app/vendors/new");
  await page.getByLabel("Vendor name").fill(name);
  await page.getByLabel("Contact email").fill(email);
  if (invite) {
    await page.getByLabel("First vendor administrator").check();
    await page.getByLabel("Administrator name").fill(name);
    await page.getByLabel("Administrator email").fill(email);
  }
  const response = page.waitForResponse(
    (r) => r.url().endsWith("/api/vendors") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Create vendor" }).click();
  expect((await response).ok()).toBeTruthy();
  await page.waitForURL(/vendors\/[^/]+\?tab=documents/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return new URL(page.url()).pathname;
}
export async function audit(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const result = await new AxeBuilder({ page }).analyze();
  expect(
    result.violations
      .filter((v) => ["critical", "serious"].includes(v.impact ?? ""))
      .map((v) => v.id),
  ).toEqual([]);
}
