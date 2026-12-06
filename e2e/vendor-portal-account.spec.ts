import { expect, request, test, type APIRequestContext, type APIResponse } from "@playwright/test";
import { access, readFile } from "node:fs/promises";
import { vendorAccountStates, vendorTestApi } from "./vendor-account.setup";
import type { VendorAccountUser, VendorCompanyDocument } from "../lib/vendor-portal/types";

test.use({ storageState: vendorAccountStates.admin, viewport: { width: 390, height: 844 }, actionTimeout: 15_000 });
test.describe.configure({ timeout: 60_000 });

const evidencePath = "docs/evidence/vendor-portal";
const account = "/api/vendor/account";
const requirements = "vendor-compliance/requirements";

async function responseData<T>(response: Pick<APIResponse, "ok" | "status" | "json">, description: string): Promise<T> {
  const body = await response.json();
  const fault = body.error ?? body;
  expect(response.ok(), `${description}: HTTP ${response.status()} ${fault.code ?? ""} ${typeof fault.message === "string" ? fault.message : ""}`).toBe(true);
  return body.success === true && "data" in body ? body.data : body;
}

async function assertNoHorizontalScroll(page: import("@playwright/test").Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test.describe("F-V4", () => {
  test.use({ storageState: vendorAccountStates.member, locale: "ar-AE" });
  let hr: APIRequestContext | undefined;
  let requirement: { requirementId: string; rowVersion: string } | undefined;
  let setupError: unknown;
  const requirementBody = {
    code: `ZZ_E2E_${Date.now()}`, scope: "COMPANY", nameEn: "Document upload check", nameAr: "اختبار رفع المستند",
    mandatory: false, expiryRule: "NONE", fileTypes: ["PNG"], maxSizeMb: 1,
    remindDays: [], hrCheck: true, isActive: true, sortOrder: 999,
    reason: "Create disposable DEV document requirement for browser verification",
  };

  test.beforeAll(async () => {
    try {
      await access(vendorAccountStates.internal).catch(() => {
        throw new Error("Internal DEV API login is required to create and deactivate a disposable document requirement.");
      });
      const state = JSON.parse(await readFile(vendorAccountStates.internal, "utf8"));
      const token: string = state.cookies[0].value;
      hr = await request.newContext({ baseURL: vendorTestApi() + "/", extraHTTPHeaders: { Authorization: `Bearer ${token}` }, timeout: 15_000 });
      requirement = await responseData(await hr.post(requirements, { data: requirementBody }), "Create test requirement");
    } catch (error) {
      setupError = error;
    }
  });

  test.afterAll(async () => {
    try {
      if (hr && requirement) {
        const { code: _code, scope: _scope, ...editable } = requirementBody;
        void _code;
        void _scope;
        await responseData(await hr.put(`${requirements}/${requirement.requirementId}`, {
          data: { ...editable, isActive: false, rowVersion: requirement.rowVersion, reason: "Deactivate disposable DEV requirement after verification" },
        }), "Deactivate test requirement");
      }
    } finally {
      await hr?.dispose();
    }
  });

  test("uploads a missing company document and sees Waiting for HR check", async ({ page }) => {
    await page.goto("/vendor/account/documents", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    if (!requirement) {
      try {
        await expect(page.getByRole("heading", { name: "مستندات الشركة" })).toBeVisible();
        await expect(page.getByRole("listitem").first()).toBeVisible();
        await assertNoHorizontalScroll(page);
        await page.screenshot({ path: `${evidencePath}/company-documents-ar.png` });
      } finally {
        throw setupError ?? new Error("Disposable test requirement was not created.");
      }
    }
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: requirementBody.nameAr }) });
    await expect(card.getByText("مفقود", { exact: true })).toBeVisible();
    await card.getByRole("link", { name: "رفع", exact: true }).click();
    const file = page.getByLabel("الملف", { exact: true });
    await expect(file).toBeVisible();
    const upload = page.getByRole("button", { name: "رفع", exact: true });
    await upload.click();
    await expect(page.getByRole("alert")).toBeFocused();
    await page.getByRole("link", { name: "اختر ملفاً." }).click();
    await expect(file).toBeFocused();
    await expect(file).toHaveAttribute("aria-invalid", "true");
    await file.setInputFiles({
      name: "document.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/bWQAAAAASUVORK5CYII=", "base64"),
    });
    const uploadResponse = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith(`${account}/documents/${requirement?.requirementId}`), { timeout: 15_000 });
    await upload.click();
    const item = await responseData<VendorCompanyDocument>(await uploadResponse, "Upload test document");
    expect(item.state).toBe("WAITING_FOR_HR");
    await expect(card.getByText("بانتظار مراجعة الموارد البشرية", { exact: true })).toBeVisible();
    await assertNoHorizontalScroll(page);
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${evidencePath}/company-documents-ar.png` });
    await page.setViewportSize({ width: 1440, height: 900 });
    await assertNoHorizontalScroll(page);
  });
});

test.describe("F-V5", () => {
  test("admin adds a user and a member sees the list without management controls", async ({ page, browser, baseURL }) => {
    const suffix = Date.now();
    const name = `DEV Account Check ${suffix}`;
    const member = await browser.newContext({ baseURL, storageState: vendorAccountStates.member, viewport: { width: 390, height: 844 } });
    let created: VendorAccountUser | undefined;
    try {
      await page.goto("/vendor/account/users", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Add a user" }).click();
      const sheet = page.getByRole("dialog", { name: "Add a user" });
      await sheet.getByLabel("Name", { exact: true }).fill(name);
      await sheet.getByLabel("Email", { exact: true }).fill(`account-check-${suffix}@example.test`);
      const added = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith(`${account}/users`));
      await sheet.getByRole("button", { name: "Save", exact: true }).click();
      created = await responseData(await added, "Add test user");
      await expect(sheet).toBeHidden();
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
      await assertNoHorizontalScroll(page);
      await page.screenshot({ path: `${evidencePath}/account-users-admin.png` });

      const memberPage = await member.newPage();
      await memberPage.goto("/vendor/account/users", { waitUntil: "domcontentloaded" });
      await expect(memberPage.getByRole("heading", { name, exact: true })).toBeVisible();
      await expect(memberPage.locator("main li button")).toHaveCount(0);
      await expect(memberPage.getByRole("button", { name: /Add a user|إضافة مستخدم/ })).toHaveCount(0);
    } finally {
      await member.close();
      if (created) await responseData(await page.request.put(`${account}/users/${created.userId}`, {
        data: { isActive: false },
      }), "Deactivate test user");
    }
  });
});
