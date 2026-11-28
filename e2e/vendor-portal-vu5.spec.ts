import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { vendorStatePath } from "./vendor-portal.setup";

test.use({ storageState: vendorStatePath });

const evidenceDir = path.resolve("docs/evidence/vendor-portal");

async function findAnyInvitationId(page: import("@playwright/test").Page): Promise<string> {
  for (const tab of ["OPEN", "ANSWERED", "CLOSED"] as const) {
    const res = await page.request.get(`/api/vendor/sourcing/invitations?tab=${tab}`);
    if (!res.ok()) continue;
    const json = await res.json();
    const items: Array<{ invitationId: string }> = json.data?.items ?? json.items ?? [];
    if (items.length > 0) return items[0].invitationId;
  }
  throw new Error("Need at least one vendor invitation for F-V8");
}

test.describe("Vendor Portal VU5", () => {
  test("F-V8: axe (serious/critical) and no horizontal overflow at 390px & 1440px in EN and AR", async ({
    page,
  }) => {
    test.setTimeout(180000);
    await mkdir(evidenceDir, { recursive: true });

    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("_next/hmr")) {
        consoleErrors.push(msg.text());
      }
    });

    const invitationId = await findAnyInvitationId(page);
    const routes = [
      { name: "Home", path: "/vendor" },
      { name: "Tender", path: `/vendor/tenders/${invitationId}` },
      { name: "Send a CV", path: `/vendor/tenders/${invitationId}/cv` },
      { name: "Company documents", path: "/vendor/account/documents" },
    ];

    try {
      for (const lang of ["en", "ar"] as const) {
        await page.request.put("/api/vendor/portal/me/preferences", {
          data: { language: lang },
        });
        const expectedDir = lang === "ar" ? "rtl" : "ltr";

        for (const r of routes) {
          // 390px check + axe
          await page.setViewportSize({ width: 390, height: 844 });
          await page.goto(r.path);
          await expect(page.locator("html")).toHaveAttribute("lang", lang, { timeout: 30000 });
          await expect(page.locator("html")).toHaveAttribute("dir", expectedDir, { timeout: 30000 });
          await expect(page.locator("main h1")).toBeVisible();

          if (lang === "ar" && r.name === "Tender") {
            await page.screenshot({ path: path.join(evidenceDir, "vu5-tender-ar.png") });
          }
          if (lang === "en" && r.name === "Company documents") {
            await page.screenshot({ path: path.join(evidenceDir, "vu5-company-docs-en.png") });
          }

          const overflow390 = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          expect(
            overflow390.scrollWidth,
            `${r.name} (${lang}) 390px horizontal overflow`,
          ).toBeLessThanOrEqual(overflow390.innerWidth);

          const axe = await new AxeBuilder({ page }).analyze();
          const seriousOrCritical = axe.violations.filter(
            (v) => v.impact === "serious" || v.impact === "critical",
          );
          expect(
            seriousOrCritical.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.map((n) => n.target),
            })),
            `${r.name} (${lang}) 390px axe violations`,
          ).toEqual([]);

          // 1440px horizontal overflow check
          await page.setViewportSize({ width: 1440, height: 900 });
          const overflow1440 = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          expect(
            overflow1440.scrollWidth,
            `${r.name} (${lang}) 1440px horizontal overflow`,
          ).toBeLessThanOrEqual(overflow1440.innerWidth);
        }
      }

      expect(consoleErrors, "Console errors on vendor pages").toEqual([]);
    } finally {
      await page.request.put("/api/vendor/portal/me/preferences", {
        data: { language: "en" },
      });
    }
  });
});
