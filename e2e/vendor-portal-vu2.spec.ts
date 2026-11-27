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
    const match =
      items.find((i) => i.status === "INVITED" && i.cvLimit - i.cvActive >= minRemaining) ??
      items.find((i) => i.cvLimit - i.cvActive >= minRemaining);
    if (match) return match;
  }
  throw new Error(`Need an invitation with at least ${minRemaining} remaining CV slots`);
}

async function clearDrafts(page: import("@playwright/test").Page, invitationId: string) {
  const res = await page.request.get(`/api/vendor/sourcing/invitations/${invitationId}/drafts`);
  if (!res.ok()) return;
  const json = await res.json();
  const items: Array<{ draftId: string }> = json.data?.items ?? json.items ?? [];
  for (const d of items) {
    await page.request.delete(`/api/vendor/sourcing/drafts/${d.draftId}`);
  }
}

test.describe("Vendor Portal VU2 (updated for Send CVs drafts)", () => {
  test("F-V2: Open a tender, accept, send 2 CVs, see duplicate message, withdraw one", async ({
    page,
  }) => {
    test.setTimeout(150000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "en" },
    });

    const inv = await findUsableInvitation(page, 2);
    await clearDrafts(page, inv.invitationId);

    await page.goto(`/vendor/tenders/${inv.invitationId}`);
    const acceptBtn = page.getByRole("button", { name: "Accept" });
    if (await acceptBtn.isVisible()) {
      await acceptBtn.click();
      await expect(acceptBtn).toBeHidden();
    }

    const uniqueSuffix = Date.now();
    const sharedEmail = `vu2.cand.${uniqueSuffix}@example.test`;
    const sharedMobile = `+97150${String(uniqueSuffix).slice(-7)}`;

    // Send CV #1
    await page.getByRole("link", { name: "Send a CV" }).click();
    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}/cv`));

    await page.locator("#cvs-file-input").setInputFiles({
      name: "candidate-1.pdf",
      mimeType: "application/pdf",
      buffer: makeTextPdf([
        "Name: VU2 Candidate One",
        "Nationality: Emirati",
        `Email: ${sharedEmail}`,
        `Mobile: ${sharedMobile}`,
      ]),
    });

    const sendBtn1 = page.getByRole("button", { name: /Send 1 CV/i });
    await expect(sendBtn1).toBeEnabled({ timeout: 20000 });
    await sendBtn1.click();

    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}\\?sent=`));
    await expect(page.getByText("VU2 Candidate One").first()).toBeVisible();

    // Send CV #2 with duplicate email -> expect duplicate message
    await page.getByRole("link", { name: "Send a CV" }).click();
    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}/cv`));

    await page.locator("#cvs-file-input").setInputFiles({
      name: "candidate-2.pdf",
      mimeType: "application/pdf",
      buffer: makeTextPdf([
        "Name: VU2 Candidate Two",
        "Nationality: Emirati",
        `Email: ${sharedEmail}`,
        `Mobile: ${sharedMobile}`,
      ]),
    });

    const sendBtn2 = page.getByRole("button", { name: /Send 1 CV/i });
    await expect(sendBtn2).toBeEnabled({ timeout: 20000 });
    await sendBtn2.click();

    const alertBox = page.locator("main [role='alert']").first();
    await expect(alertBox).toBeVisible();
    await expect(alertBox).toContainText(/duplicate|already/i);

    // Fix email/mobile and send CV #2 successfully
    await page.locator("input[type='email']").first().fill(`vu2.cand2.${uniqueSuffix}@example.test`);
    await page.locator("input[type='tel']").first().fill(`+97152${String(uniqueSuffix).slice(-7)}`);
    await page.getByRole("button", { name: /Send 1 CV/i }).click();

    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}\\?sent=`));
    await expect(page.getByText("VU2 Candidate Two").first()).toBeVisible();

    await page.screenshot({ path: path.join(evidenceDir, "vu2-t2-cv-squares.png") });

    // Withdraw one CV
    const withdrawButtons = page.getByRole("button", { name: "Withdraw" });
    await withdrawButtons.first().click();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText(/withdrawn/i).first()).toBeVisible();
  });

  test("F-V3: Send CVs errors focus summary at top and link focuses invalid email field (Arabic 390px)", async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "ar" },
    });

    const inv = await findUsableInvitation(page, 1);
    await clearDrafts(page, inv.invitationId);

    try {
      await page.goto(`/vendor/tenders/${inv.invitationId}/cv`);
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

      await page.locator("#cvs-file-input").setInputFiles({
        name: "bad-email.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "Name: Test Candidate",
          "Nationality: Emirati",
          "Mobile: +971501234567",
        ]),
      });

      const emailInput = page.locator("input[type='email']").first();
      await expect(emailInput).toBeVisible({ timeout: 20000 });
      await emailInput.fill("not-an-email");

      await page.getByRole("button", { name: /إرسال سيرة ذاتية واحدة/ }).click();

      const summary = page.locator("main [role='alert']").first();
      await expect(summary).toBeVisible();
      await expect(summary).toBeFocused();

      await page.screenshot({ path: path.join(evidenceDir, "vu2-t3-error-summary-ar.png") });

      await summary.locator("a").first().click();
      await expect(emailInput).toBeFocused();
      await expect(emailInput).toHaveAttribute("aria-invalid", "true");
    } finally {
      await clearDrafts(page, inv.invitationId);
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
    }
  });
});
