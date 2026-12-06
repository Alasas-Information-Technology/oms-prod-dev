import { expect, request, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const evidenceDir = path.resolve("docs/evidence/vendor-portal");

function apiOrigin() {
  const port = Number(process.env.E2E_API_PORT || 4000);
  return `http://127.0.0.1:${port}/api/v1`;
}

async function loginToken(username: string, password: string): Promise<string> {
  const client = await request.newContext({ timeout: 15000 });
  try {
    const res = await client.post(`${apiOrigin()}/auth/login`, {
      data: { username, password, confirmRevokeOldest: true },
    });
    expect(res.ok(), `Login failed for ${username}`).toBe(true);
    const json = await res.json();
    const token = json.data?.accessToken ?? json.accessToken ?? "";
    expect(token).toBeTruthy();
    return token;
  } finally {
    await client.dispose();
  }
}

test.describe("Vendor Portal VU4", () => {
  test("F-V6: HR settings add/edit Person requirement with reason and verify history", async ({
    browser,
  }) => {
    test.setTimeout(120000);
    await mkdir(evidenceDir, { recursive: true });

    const adminUser = process.env.E2E_ADMIN_USER;
    const adminPass = process.env.E2E_ADMIN_PASSWORD;
    expect(adminUser && adminPass, "Set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD").toBeTruthy();

    const adminToken = await loginToken(adminUser!, adminPass!);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addCookies([
      {
        name: "oms_access_token",
        value: adminToken,
        domain: "127.0.0.1",
        path: "/",
        expires: -1,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const page = await context.newPage();

    try {
      await page.goto("/app/settings/vendor-documents");
      await expect(
        page.getByRole("heading", { name: "Vendor document requirements" }),
      ).toBeVisible();

      // Determine whether an unused employee document type is available for PERSON create
      const [optsRes, persRes] = await Promise.all([
        page.request.get("/api/vendor-compliance/requirements/options"),
        page.request.get("/api/vendor-compliance/requirements?scope=PERSON"),
      ]);
      const opts = await optsRes.json();
      const pers = await persRes.json();
      const allTypes: Array<{ typeId: string; code: string; name: string }> =
        opts.employeeDocumentTypes ?? opts.data?.employeeDocumentTypes ?? [];
      const existingPerson: Array<{
        requirementId: string;
        nameEn: string;
        employeeDocumentType?: { typeId: string } | null;
      }> = pers.items ?? pers.data?.items ?? [];

      const usedIds = new Set(
        existingPerson.map((p) => p.employeeDocumentType?.typeId).filter(Boolean),
      );
      const unusedType = allTypes.find((t) => !usedIds.has(t.typeId));

      let targetName = "";

      // Open Add requirement sheet in Person documents
      const personSection = page.locator("section", { hasText: "Person documents" });
      await personSection.getByRole("button", { name: "Add requirement" }).click();
      await expect(page.getByRole("heading", { name: "Add requirement" })).toBeVisible();

      if (unusedType) {
        const suffix = Date.now();
        targetName = `VU4 Person Req ${suffix}`;
        await page.locator("#req-code").fill(`VU4_P_${suffix}`);
        await page.locator("#req-nameEn").fill(targetName);
        await page.locator("#req-nameAr").fill(`متطلب اختبار ${suffix}`);
        await page.locator("#req-empType").selectOption(unusedType.typeId);
        await page.locator("#req-reason").fill("Created in F-V6");

        // Screenshot 1: R1 with sheet open
        await page.screenshot({ path: path.join(evidenceDir, "vu4-r1-sheet.png") });
        await page.getByRole("button", { name: "Save" }).click();
        await expect(page.getByText(targetName)).toBeVisible();
      } else {
        // Screenshot 1: R1 with sheet open even if all types are already mapped
        await page.screenshot({ path: path.join(evidenceDir, "vu4-r1-sheet.png") });
        await page.getByRole("button", { name: "Cancel" }).click();
        expect(existingPerson.length).toBeGreaterThan(0);
        targetName = existingPerson[0].nameEn;
      }

      // Edit the Person requirement with a reason
      const row = personSection.locator("tr", { hasText: targetName }).first();
      await row.getByRole("button", { name: "Edit" }).click();
      const editReason = `VU4 edit reason ${Date.now()}`;
      const descInput = page.locator("#req-descEn");
      await descInput.fill(`Updated description ${Date.now()}`);
      await page.locator("#req-reason").fill(editReason);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByRole("heading", { name: "Edit requirement" })).toBeHidden();

      // Open History drawer and verify the history row
      await row.getByRole("button", { name: `History for ${targetName}` }).click();
      await expect(page.getByText(editReason)).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test("F-V7: HR rejects document with reason; vendor card shows Rejected and reason", async ({
    browser,
  }) => {
    test.setTimeout(120000);
    await mkdir(evidenceDir, { recursive: true });

    const vendorUser = process.env.E2E_VENDOR_USER ?? "rania.haddad@v01.diez-dev.test";
    const vendorPass = process.env.E2E_PERSONA_PASSWORD;
    const adminUser = process.env.E2E_ADMIN_USER;
    const adminPass = process.env.E2E_ADMIN_PASSWORD;
    expect(vendorPass && adminUser && adminPass).toBeTruthy();

    // 1. Vendor uploads a COMPANY document via API (guaranteed WAITING item)
    const vendorToken = await loginToken(vendorUser, vendorPass!);
    const vendorApi = await request.newContext({ timeout: 15000 });
    let uploadedReqId = "";
    let uploadedDocId = "";
    try {
      const docsRes = await vendorApi.get(`${apiOrigin()}/vendor/account/documents`, {
        headers: { Authorization: `Bearer ${vendorToken}`, "Accept-Language": "en" },
      });
      expect(docsRes.ok()).toBe(true);
      const docsJson = await docsRes.json();
      const items: Array<{
        requirementId: string;
        canUpload: boolean;
        rules: { expiryRule: string; hrCheck: boolean };
      }> = docsJson.data?.items ?? docsJson.items ?? [];
      const req =
        items.find((i) => i.canUpload && i.rules.hrCheck) ??
        items.find((i) => i.canUpload);
      expect(req, "Need an uploadable HR-checked requirement").toBeTruthy();
      uploadedReqId = req!.requirementId;

      const pdfBytes = Buffer.from(
        `%PDF-1.4\n% vu4-f-v7-${Date.now()}\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`,
        "utf8",
      );
      const uploadRes = await vendorApi.post(
        `${apiOrigin()}/vendor/account/documents/${uploadedReqId}`,
        {
          headers: { Authorization: `Bearer ${vendorToken}` },
          multipart: {
            file: {
              name: "vu4-review-test.pdf",
              mimeType: "application/pdf",
              buffer: pdfBytes,
            },
            data: JSON.stringify(
              req!.rules.expiryRule === "REQUIRED" ? { expiryDate: "2028-12-31" } : {},
            ),
          },
        },
      );
      expect(uploadRes.ok()).toBe(true);
      const uploadJson = await uploadRes.json();
      const itemData = uploadJson.data ?? uploadJson;
      uploadedDocId = itemData.latest?.documentId ?? "";
      expect(uploadedDocId).toBeTruthy();
    } finally {
      await vendorApi.dispose();
    }

    // 2. HR Admin opens R2 detail, takes screenshot, and rejects with reason
    const adminToken = await loginToken(adminUser!, adminPass!);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addCookies([
      {
        name: "oms_access_token",
        value: adminToken,
        domain: "127.0.0.1",
        path: "/",
        expires: -1,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const page = await context.newPage();

    const rejectReason = `Blurry scan VU4 ${Date.now()}`;
    try {
      await page.goto(`/app/vendor-documents/${uploadedDocId}`);
      await expect(page.getByRole("button", { name: "Reject" })).toBeVisible();

      // Screenshot 2: R2 detail
      await page.screenshot({ path: path.join(evidenceDir, "vu4-r2-detail.png") });

      await page.locator("#review-reject-reason").fill(rejectReason);
      await page.getByRole("button", { name: "Reject" }).click();

      await expect(page.getByRole("button", { name: "Reject" })).toBeHidden();
      await expect(page.getByText(rejectReason).first()).toBeVisible();
    } finally {
      await context.close();
    }

    // 3. Check vendor side through API
    const verifyApi = await request.newContext({ timeout: 15000 });
    try {
      const checkRes = await verifyApi.get(`${apiOrigin()}/vendor/account/documents`, {
        headers: { Authorization: `Bearer ${vendorToken}`, "Accept-Language": "en" },
      });
      expect(checkRes.ok()).toBe(true);
      const checkJson = await checkRes.json();
      const items: Array<{
        requirementId: string;
        state: string;
        latest?: { rejectReason?: string | null } | null;
      }> = checkJson.data?.items ?? checkJson.items ?? [];
      const card = items.find((i) => i.requirementId === uploadedReqId);
      expect(card).toBeTruthy();
      expect(card!.state).toBe("REJECTED");
      expect(card!.latest?.rejectReason).toBe(rejectReason);
    } finally {
      await verifyApi.dispose();
    }
  });
});
