
import {
  test,
  expect,
} from "@playwright/test";

import AxeBuilder from "@axe-core/playwright";

import {
  loginViaApi,
  saveEvidence,
} from "./support";

const VIEWPORTS = [
  {
    name: "desktop",
    width: 1440,
    height: 900,
  },
  {
    name: "tablet",
    width: 1024,
    height: 768,
  },
  {
    name: "mobile",
    width: 390,
    height: 844,
  },
];

test.describe(
  "SS13 — Responsive and accessibility",
  () => {
    test(
      "P27: My Space supports desktop, tablet and mobile",
      async ({ page, context }, testInfo) => {
        await loginViaApi(
          context,
          "EMP_A",
        );

        for (const viewport of VIEWPORTS) {
          await page.setViewportSize({
            width: viewport.width,
            height: viewport.height,
          });

          await page.goto("/app/me");

          await expect(
            page.locator("#main-content"),
          ).toBeVisible();

          const dimensions =
            await page.evaluate(() => ({
              scrollWidth:
                document.documentElement.scrollWidth,
              viewportWidth:
                window.innerWidth,
            }));

          expect(
            dimensions.scrollWidth,
            `Horizontal overflow at ${viewport.name}`,
          ).toBeLessThanOrEqual(
            dimensions.viewportWidth + 1,
          );

          await saveEvidence(
            page,
            testInfo,
            `responsive-${viewport.name}`,
            {
              viewport,
              dimensions,
            },
          );
        }
      },
    );

    test(
      "P28: My Space accessibility and RTL",
      async ({ page, context }, testInfo) => {
        await loginViaApi(
          context,
          "EMP_A",
        );

        await page.setViewportSize({
          width: 390,
          height: 844,
        });

        await page.goto("/app/me");

        const accessibility =
          await new AxeBuilder({
            page,
          })
            .withTags([
              "wcag2a",
              "wcag2aa",
              "wcag21a",
              "wcag21aa",
            ])
            .analyze();

        const serious =
          accessibility.violations.filter(
            (violation) =>
              violation.impact === "serious" ||
              violation.impact === "critical",
          );

        await page.evaluate(() => {
          document.documentElement.dir = "rtl";
        });

        const rtlDimensions =
          await page.evaluate(() => ({
            scrollWidth:
              document.documentElement.scrollWidth,
            viewportWidth:
              window.innerWidth,
          }));

        await saveEvidence(
          page,
          testInfo,
          "accessibility-rtl",
          {
            violations:
              accessibility.violations.map(
                (violation) => ({
                  id: violation.id,
                  impact: violation.impact,
                  description:
                    violation.description,
                }),
              ),
            rtlDimensions,
          },
        );

        expect(serious).toEqual([]);

        expect(
          rtlDimensions.scrollWidth,
        ).toBeLessThanOrEqual(
          rtlDimensions.viewportWidth + 1,
        );
      },
    );
  },
);
