import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { vendorStatePath } from "./vendor-portal.setup";

test.use({ storageState: vendorStatePath });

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
    await page.request.delete(`/api/vendor/sourcing/drafts/${d.draftId}`);
  }
}

test.describe("Bulk CV Accessibility & Keyboard (BU2)", () => {
  test("F-C3: axe (EN & AR at 390px), no horizontal scroll (390px & 1440px), keyboard pass with live announcements", async ({
    page,
  }) => {
    test.setTimeout(240000);

    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("_next/hmr")) {
        consoleErrors.push(msg.text());
      }
    });

    await page.request.put("/api/vendor/portal/me/preferences", {
      data: { language: "en" },
    });

    const inv = await findUsableInvitation(page, 1);
    await clearDrafts(page, inv.invitationId);

    const tag = Date.now();
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/vendor/tenders/${inv.invitationId}/cv`);
      await expect(page.locator("#cvs-file-input")).toBeAttached({ timeout: 30000 });

      // Add a CV with an unlabelled name -> LOW confidence -> Check this / Looks right
      await page.locator("#cvs-file-input").setInputFiles({
        name: "fc3-low-name.pdf",
        mimeType: "application/pdf",
        buffer: makeTextPdf([
          "LAYLA MANSOUR",
          "Nationality: Emirati",
          `Email: fc3.${tag}@example.test`,
          `Mobile: +9715099${String(tag).slice(-5)}`,
        ]),
      });

      const liveRegion = page.getByTestId("cvs-live-region");
      await expect(liveRegion).toContainText(/added/i, { timeout: 35000 });

      // Wait for reading to finish (Check this + Looks right visible on expanded card)
      const looksRightBtn = page.getByRole("button", { name: "Looks right" });
      await expect(looksRightBtn).toBeVisible({ timeout: 25000 });

      // Axe check in English at 390px with one card expanded
      const axeEn = await new AxeBuilder({ page })
        .include("main")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const seriousEn = axeEn.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(seriousEn, JSON.stringify(seriousEn, null, 2)).toEqual([]);

      // Check no horizontal overflow at 390px and 1440px (EN)
      const overflowEn390 = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflowEn390).toBe(false);

      await page.setViewportSize({ width: 1440, height: 900 });
      const overflowEn1440 = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflowEn1440).toBe(false);

      // Switch to Arabic and verify axe + no horizontal overflow at 390px & 1440px
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "ar" },
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.getByRole("button", { name: "صحيح" })).toBeVisible({ timeout: 20000 });

      const axeAr = await new AxeBuilder({ page })
        .include("main")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const seriousAr = axeAr.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(seriousAr, JSON.stringify(seriousAr, null, 2)).toEqual([]);

      const overflowAr390 = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflowAr390).toBe(false);

      await page.setViewportSize({ width: 1440, height: 900 });
      const overflowAr1440 = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflowAr1440).toBe(false);

      // Switch back to English for keyboard pass
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

      // Keyboard pass: collapse then re-open card via Enter, confirm "Looks right" via Enter, send via Enter
      const cardToggle = page.locator("main button[aria-expanded]").first();
      await expect(cardToggle).toBeVisible({ timeout: 20000 });
      await cardToggle.focus();
      await page.keyboard.press("Enter"); // collapse
      await expect(cardToggle).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("Enter"); // open
      await expect(cardToggle).toHaveAttribute("aria-expanded", "true");

      const confirmBtn = page.getByRole("button", { name: "Looks right" });
      await confirmBtn.focus();
      await page.keyboard.press("Enter");
      await expect(liveRegion).toContainText("Looks right", { timeout: 15000 });

      // Type contact fields (cleared on reload) or verify Send 1 CV works via keyboard
      const sendBtn = page.getByRole("button", { name: "Send 1 CV" });
      await expect(sendBtn).toBeEnabled({ timeout: 15000 });
      await sendBtn.focus();
      await page.keyboard.press("Enter");

      await expect(page).toHaveURL(new RegExp(`/vendor/tenders/${inv.invitationId}\\?sent=`), {
        timeout: 30000,
      });

      expect(consoleErrors).toEqual([]);
    } finally {
      await clearDrafts(page, inv.invitationId);
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
    }
  });
});
