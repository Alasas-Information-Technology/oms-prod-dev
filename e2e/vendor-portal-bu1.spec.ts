import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { vendorStatePath } from "./vendor-portal.setup";

test.use({ storageState: vendorStatePath });

const evidenceDir = path.resolve("docs/evidence/vendor-portal");

function escapePdfText(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function makeTextPdf(lines: string[]): Buffer {
  const ops = [
    "BT",
    "/F1 12 Tf",
    "50 750 Td",
    "14 TL",
    ...lines.map((l) => `(${escapePdfText(l)}) Tj T*`),
    "ET",
  ].join("\n");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(ops, "latin1")} >>\nstream\n${ops}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const o of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += o;
  }
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

async function findUsableInvitation(
  page: import("@playwright/test").Page,
  minRemaining: number,
) {
  const allItems: Array<{
    invitationId: string;
    status: string;
    cvLimit: number;
    cvActive: number;
  }> = [];

  for (const tab of ["OPEN", "ANSWERED"] as const) {
    const res = await page.request.get(`/api/vendor/sourcing/invitations?tab=${tab}`);
    expect(res.ok()).toBe(true);
    const json = await res.json();
    const items: Array<{
      invitationId: string;
      status: string;
      cvLimit: number;
      cvActive: number;
    }> = json.data?.items ?? json.items ?? [];
    const match = items.find((i) => i.cvLimit - i.cvActive >= minRemaining);
    if (match) return match;
    allItems.push(...items);
  }

  // Reclaim slots on an open/answered invitation with sufficient cvLimit
  const candidateInv = allItems.find((i) => i.cvLimit >= minRemaining);
  if (candidateInv) {
    const detailRes = await page.request.get(
      `/api/vendor/sourcing/invitations/${candidateInv.invitationId}`,
    );
    if (detailRes.ok()) {
      const detailJson = await detailRes.json();
      const candidates: Array<{ candidateId: string; status: string }> =
        detailJson.data?.candidates ?? detailJson.candidates ?? [];
      let remaining = candidateInv.cvLimit - candidateInv.cvActive;
      for (const c of candidates) {
        if (remaining >= minRemaining) break;
        if (c.status === "SUBMITTED") {
          const w = await page.request.post(
            `/api/vendor/sourcing/candidates/${c.candidateId}/withdraw`,
          );
          if (w.ok()) remaining++;
        }
      }
      if (remaining >= minRemaining) return candidateInv;
    }
  }

  throw new Error(`Need an invitation with at least ${minRemaining} remaining CV slots`);
}

async function clearDrafts(page: import("@playwright/test").Page, invitationId: string) {
  const res = await page.request.get(`/api/vendor/sourcing/invitations/${invitationId}/drafts`);
  if (!res.ok()) return;
  const json = await res.json();
  const items: Array<{ draftId: string }> = json.data?.items ?? json.items ?? [];
  for (const d of items) {
    const del = await page.request.delete(`/api/vendor/sourcing/drafts/${d.draftId}`);
    if (!del.ok()) {
      console.error("Failed to delete draft:", d.draftId, del.status(), await del.text());
    }
  }
}

test.describe("Bulk CV UI (BU1)", () => {
  test("F-C1: Add 3 CVs at once, fix missing nationality on 1, send all, return to tender", async ({
    page,
  }) => {
    test.setTimeout(150000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "en" },
    });

    const inv = await findUsableInvitation(page, 3);
    await clearDrafts(page, inv.invitationId);

    const tag = Date.now();
    await page.goto(`/vendor/tenders/${inv.invitationId}/cv`);
    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}/cv`));
    await expect(page.locator("#cvs-file-input")).toBeAttached({ timeout: 25000 });

    await page.locator("#cvs-file-input").setInputFiles([
      {
        name: "fc1-one.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "Name: Tariq Al Mansoor",
          "Nationality: Emirati",
          `Email: fc1.one.${tag}@example.test`,
          `Mobile: +9715011${String(tag).slice(-5)}`,
        ]),
      },
      {
        name: "fc1-two.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "Name: Nadia Karim",
          "Nationality: Jordanian",
          `Email: fc1.two.${tag}@example.test`,
          `Mobile: +9715222${String(tag).slice(-5)}`,
        ]),
      },
      {
        name: "fc1-three.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "Name: Omar Hassan",
          // Missing nationality -> Needs you
          `Email: fc1.three.${tag}@example.test`,
          `Mobile: +9715533${String(tag).slice(-5)}`,
        ]),
      },
    ]);

    // Wait for reading to finish so 2 are Ready and 1 Needs you (expanded)
    await expect(page.getByText(/2 ready/i)).toBeVisible({ timeout: 25000 });
    await expect(page.getByText("Needs you").first()).toBeVisible();

    // Screenshot 1: 390px English list with one card expanded
    await page.screenshot({ path: path.join(evidenceDir, "bu1-send-cvs-en-390.png") });

    // Fix missing nationality on the expanded card
    await page.locator("select[id$='-nationalityCode']").first().selectOption({ index: 1 });
    await expect(page.getByRole("button", { name: "Send 3 CVs" })).toBeEnabled({ timeout: 10000 });

    await page.getByRole("button", { name: "Send 3 CVs" }).click();

    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}\\?sent=`), { timeout: 30000 });
    await expect(page.getByText("Tariq Al Mansoor").first()).toBeVisible();
    await expect(page.getByText("Nadia Karim").first()).toBeVisible();
    await expect(page.getByText("Omar Hassan").first()).toBeVisible();
  });

  test("F-C2: Partial send focuses failed card, leave dialog on unsent drafts, Arabic 390px screenshot", async ({
    page,
  }) => {
    test.setTimeout(240000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "en" },
    });

    const inv = await findUsableInvitation(page, 3);
    await clearDrafts(page, inv.invitationId);

    const tag = Date.now();
    const dupEmail = `fc2.dup.${tag}@example.test`;
    const dupMobile = `+9715644${String(tag).slice(-5)}`;

    // Seed 1 submitted CV via API so we have a guaranteed duplicate email
    const seedRes = await page.request.post(
      `/api/vendor/sourcing/invitations/${inv.invitationId}/candidates`,
      {
        multipart: {
          file: {
            name: "fc2-seed.pdf",
            mimeType: "application/pdf",
            buffer: makeTextPdf([
              "Name: Seed Candidate",
              "Nationality: Emirati",
              `Email: ${dupEmail}`,
              `Mobile: ${dupMobile}`,
            ]),
          },
          fullName: "Seed Candidate",
          nationalityCode: "ARE",
          email: dupEmail,
          mobile: dupMobile,
        },
      },
    );
    expect(seedRes.ok()).toBe(true);

    // Now add 2 CVs: 1 duplicate email, 1 unique
    await page.goto(`/vendor/tenders/${inv.invitationId}/cv`);
    await page.locator("#cvs-file-input").setInputFiles([
      {
        name: "fc2-dup.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "Name: Dup Candidate",
          "Nationality: Emirati",
          `Email: ${dupEmail}`,
          `Mobile: +9715855${String(tag).slice(-5)}`,
        ]),
      },
      {
        name: "fc2-ok.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "Name: Unique Candidate",
          "Nationality: Emirati",
          `Email: fc2.ok.${tag}@example.test`,
          `Mobile: +9715866${String(tag).slice(-5)}`,
        ]),
      },
    ]);

    await expect(page.getByRole("button", { name: "Send 2 CVs" })).toBeEnabled({ timeout: 25000 });
    await page.getByRole("button", { name: "Send 2 CVs" }).click();

    // Duplicate card stays as Not sent and gets focus
    const alertBox = page.locator("main [role='alert']").first();
    await expect(alertBox).toBeVisible();
    await expect(alertBox).toBeFocused();
    await expect(page.getByText(/Not sent:/i)).toBeVisible();

    // Leave dialog appears on Cancel when unsent drafts remain
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText("Leave this page?")).toBeVisible();
    await page.getByRole("button", { name: "Stay" }).click();

    // Switch to Arabic and capture 390px expanded card screenshot
    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "ar" },
    });
    try {
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await page.locator("button[aria-expanded]").first().click();
      await page.screenshot({ path: path.join(evidenceDir, "bu1-send-cvs-ar-390.png") });
    } finally {
      await clearDrafts(page, inv.invitationId);
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
    }
  });
});
