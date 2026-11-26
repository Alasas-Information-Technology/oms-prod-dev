import { expect, test } from "@playwright/test";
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

test.describe("Vendor Portal VU2", () => {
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

    await page.locator("#cv-file").setInputFiles({
      name: "candidate-1.pdf",
      mimeType: "application/pdf",
      buffer: makePdfBuffer(`cv1-${uniqueSuffix}`),
    });
    await page.locator("#cv-fullName").fill(`VU2 Candidate One ${uniqueSuffix}`);
    await page.locator("#cv-nationalityCode").selectOption({ index: 1 });
    await page.locator("#cv-email").fill(sharedEmail);
    await page.locator("#cv-mobile").fill(sharedMobile);
    await page.getByRole("button", { name: "Send a CV" }).click();

    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}\\?sent=`));
    await expect(page.getByText(`VU2 Candidate One ${uniqueSuffix}`)).toBeVisible();

    // Send CV #2 with duplicate email -> expect duplicate message
    await page.getByRole("link", { name: "Send a CV" }).click();
    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}/cv`));
    await page.locator("#cv-file").setInputFiles({
      name: "candidate-2.pdf",
      mimeType: "application/pdf",
      buffer: makePdfBuffer(`cv2-${uniqueSuffix}`),
    });
    await page.locator("#cv-fullName").fill(`VU2 Candidate Two ${uniqueSuffix}`);
    await page.locator("#cv-nationalityCode").selectOption({ index: 1 });
    await page.locator("#cv-email").fill(sharedEmail);
    await page.locator("#cv-mobile").fill(sharedMobile);
    await page.getByRole("button", { name: "Send a CV" }).click();

    // Duplicate message from API is shown in the alert summary
    const alertBox = page.locator("form [role='alert']");
    await expect(alertBox).toBeVisible();
    await expect(alertBox).toContainText(/duplicate|already/i);

    // Fix email/mobile and send CV #2 successfully
    await page.locator("#cv-email").fill(`vu2.cand2.${uniqueSuffix}@example.test`);
    await page.locator("#cv-mobile").fill(`+97152${String(uniqueSuffix).slice(-7)}`);
    await page.getByRole("button", { name: "Send a CV" }).click();

    await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}\\?sent=`));
    await expect(page.getByText(`VU2 Candidate Two ${uniqueSuffix}`)).toBeVisible();

    // Screenshot 1: T2 with CV squares at 390px
    await page.screenshot({ path: path.join(evidenceDir, "vu2-t2-cv-squares.png") });

    // Withdraw one CV
    const withdrawButtons = page.getByRole("button", { name: "Withdraw" });
    await withdrawButtons.first().click();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText(/withdrawn/i).first()).toBeVisible();
  });

  test("F-V3: Send a CV errors focus summary at top and link focuses invalid email field (Arabic 390px)", async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    await mkdir(evidenceDir, { recursive: true });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "ar" },
    });

    try {
      const inv = await findUsableInvitation(page, 1);
      await page.goto(`/vendor/tenders/${inv.invitationId}/cv`);
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

      await page.locator("#cv-file").setInputFiles({
        name: "bad-email.pdf",
        mimeType: "application/pdf",
        buffer: makePdfBuffer(`bad-email-${Date.now()}`),
      });
      await page.locator("#cv-fullName").fill("مرشح اختبار");
      await page.locator("#cv-nationalityCode").selectOption({ index: 1 });
      await page.locator("#cv-email").fill("not-an-email");
      await page.locator("#cv-mobile").fill("+971501234567");

      await page.getByRole("button", { name: "أرسل سيرة ذاتية" }).click();

      const summary = page.locator("form [role='alert']");
      await expect(summary).toBeVisible();
      await expect(summary).toBeFocused();

      // Screenshot 2: T3 with error summary in Arabic at 390px
      await page.screenshot({ path: path.join(evidenceDir, "vu2-t3-error-summary-ar.png") });

      // Clicking summary link moves focus to #cv-email, which has aria-invalid="true"
      await summary.locator("a").first().click();
      const emailInput = page.locator("#cv-email");
      await expect(emailInput).toBeFocused();
      await expect(emailInput).toHaveAttribute("aria-invalid", "true");
    } finally {
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
    }
  });
});
