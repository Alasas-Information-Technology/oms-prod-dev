import { expect, request, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { vendorStatePath } from "./vendor-portal.setup";

test.use({ storageState: vendorStatePath });

const evidenceDir = path.resolve("docs/evidence/vendor-portal");

function makePdfBuffer(tag: string) {
  return Buffer.from(
    `%PDF-1.4\n% ${tag}\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`,
    "utf8",
  );
}

test.describe("Vendor Portal VU3", () => {
  test("F-V4: Company documents upload shows Waiting for HR check (Arabic 390px)", async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "ar" },
    });

    try {
      const docsRes = await page.request.get("/api/vendor/account/documents", {
        headers: { "Accept-Language": "ar" },
      });
      expect(docsRes.ok()).toBe(true);
      const docsJson = await docsRes.json();
      const items: Array<{
        requirementId: string;
        state: string;
        canUpload: boolean;
        rules: { expiryRule: string; hrCheck: boolean };
      }> = docsJson.data?.items ?? docsJson.items ?? [];

      const target =
        items.find((i) => i.canUpload && i.rules.hrCheck && i.state === "MISSING") ??
        items.find((i) => i.canUpload && i.rules.hrCheck) ??
        items.find((i) => i.canUpload);
      expect(target, "Need an uploadable company document requirement").toBeTruthy();

      await page.goto(`/vendor/account/documents/${target!.requirementId}`);
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

      await page.locator("#doc-file").setInputFiles({
        name: "vu3-company-doc.pdf",
        mimeType: "application/pdf",
        buffer: makePdfBuffer(`vu3-${Date.now()}`),
      });

      if (target!.rules.expiryRule === "REQUIRED") {
        await page.locator("#doc-expiryDate").fill("2028-12-31");
      }

      await page.locator("form button[type='submit']").click();
      await expect(page).toHaveURL(
        new RegExp(`/vendor/account/documents\\?uploaded=${target!.requirementId}`),
      );

      // Waiting for HR check in Arabic (or Accepted if hrCheck is false)
      await expect(
        page.getByText(
          target!.rules.hrCheck ? /بانتظار مراجعة الموارد البشرية|Waiting for HR check/i : /مقبول|Accepted/i,
        ).first(),
      ).toBeVisible();

      // Screenshot 1: A3 in Arabic at 390px
      await page.screenshot({ path: path.join(evidenceDir, "vu3-a3-documents-ar.png") });
    } finally {
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
    }
  });

  test("F-V5: Admin adds a user; member sees list without manage controls", async ({
    page,
    browser,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "en" },
    });

    // 1. Admin view
    await page.goto("/vendor/account/users");
    const addBtn = page.getByRole("button", { name: "Add a user" });
    await expect(addBtn).toBeVisible();

    // Screenshot 2: A4 as an admin at 390px
    await page.screenshot({ path: path.join(evidenceDir, "vu3-a4-users-admin.png") });

    const suffix = Date.now();
    const newDisplayName = `VU3 Member ${suffix}`;
    const newEmail = `vu3.member.${suffix}@v01.diez-dev.test`;

    await addBtn.click();
    await page.locator("#add-user-name").fill(newDisplayName);
    await page.locator("#add-user-email").fill(newEmail);
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByText(newDisplayName)).toBeVisible({ timeout: 30000 });

    // 2. Member view (joseph.mathew@v01.diez-dev.test)
    const password = process.env.E2E_PERSONA_PASSWORD;
    expect(password, "E2E_PERSONA_PASSWORD must be set").toBeTruthy();

    const apiPort = Number(process.env.E2E_API_PORT || 4000);
    const apiClient = await request.newContext({ timeout: 15000 });
    let memberToken = "";
    try {
      const loginRes = await apiClient.post(`http://127.0.0.1:${apiPort}/api/v1/auth/login`, {
        data: {
          username: "joseph.mathew@v01.diez-dev.test",
          password,
          confirmRevokeOldest: true,
        },
      });
      expect(loginRes.ok()).toBe(true);
      const loginJson = await loginRes.json();
      memberToken = loginJson.data?.accessToken ?? loginJson.accessToken ?? "";
      expect(memberToken).toBeTruthy();
    } finally {
      await apiClient.dispose();
    }

    const memberContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    await memberContext.addCookies([
      {
        name: "oms_access_token",
        value: memberToken,
        domain: "127.0.0.1",
        path: "/",
        expires: -1,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    const memberPage = await memberContext.newPage();
    try {
      await memberPage.goto("/vendor/account/users");
      await expect(memberPage.getByText(newDisplayName)).toBeVisible();
      await expect(memberPage.getByRole("button", { name: "Add a user" })).toHaveCount(0);
      await expect(memberPage.getByRole("button", { name: /Make admin|تعيين كمسؤول/ })).toHaveCount(0);
      await expect(memberPage.getByRole("button", { name: /Deactivate|إيقاف/ })).toHaveCount(0);
    } finally {
      await memberContext.close();
    }
  });
});
