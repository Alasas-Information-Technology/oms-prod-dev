import { writeFile, rm } from "node:fs/promises";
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
    const preflight = await page.request.fetch(scope, { method: "OPTIONS" });
    test.skip(
      !preflight.ok() || !preflight.headers().allow?.includes("DELETE"),
      "DEFERRED no reversible fixture scope",
    );
    await writeFile(process.env.MASTER_PENDING!, scope, { mode: 0o600 });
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
      await rm(process.env.MASTER_PENDING!);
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

export async function temporary(
  page: Page,
  browser: Browser,
  name: string,
  administrator = false,
) {
  const username = process.env.E2E_TEMP_USER,
    password = process.env.E2E_TEMP_PASSWORD,
    next = process.env.E2E_PERSONA_PASSWORD;
  test.skip(
    !username || !password || !next,
    "DEFERRED missing temporary login",
  );
  await page.getByRole("tab", { name: "Users", exact: true }).click();
  await page.getByRole("button", { name: "Add user" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  await dialog.getByLabel("Email").fill(username!);
  if (administrator) await dialog.getByLabel("Administrator").check();
  await dialog.getByLabel("Add the user myself").check();
  await expect(dialog.getByText(/Required ·/).first()).toBeVisible();
  await dialog
    .getByLabel("Temporary password", { exact: true })
    .fill(password!);
  await dialog.getByLabel("Repeat temporary password").fill(password!);
  await dialog.getByRole("button", { name: "Save user" }).click();
  await expect(dialog).toBeHidden();
  const other = await browser.newPage();
  try {
    const login = await other.request.post("/api/auth/login", {
      data: { username, password },
    });
    expect(login.ok()).toBeTruthy();
    await other.goto("/vendor");
    await expect(
      other.getByRole("heading", { name: "Choose your password" }),
    ).toBeVisible();
    await expect(other.getByText(/Required ·/).first()).toBeVisible();
    await other.getByLabel("New password", { exact: true }).fill(next!);
    await other.getByLabel("Repeat new password").fill(next!);
    await other.getByRole("button", { name: "Save password" }).click();
    await other.waitForURL("**/vendor");
    expect(
      (await other.request.get("/api/vendor/portal/me")).ok(),
    ).toBeTruthy();
  } finally {
    await other.close();
  }
}
export async function acceptAll(page: Page) {
  const pending = page.getByRole("button", { name: "Accept", exact: true });
  await expect(pending.first()).toBeVisible();
  while (await pending.count()) {
    const count = await pending.count();
    const result = page.waitForResponse(
      (r) => r.url().endsWith("/accept") && r.request().method() === "POST",
    );
    await pending.first().click();
    expect((await result).ok()).toBeTruthy();
    await expect(pending).toHaveCount(count - 1);
  }
  await expect(
    page
      .locator("header")
      .getByText(/^Accredited\b/)
      .first(),
  ).toBeVisible();
}
