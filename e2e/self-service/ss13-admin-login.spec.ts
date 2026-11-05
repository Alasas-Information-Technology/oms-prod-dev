
import {
  expect,
  test,
} from "@playwright/test";

import {
  credentials,
  saveEvidence,
} from "./support";

/**
 * The original OMS Super Admin login must
 * remain independent of Employee Self-Service.
 *
 * This test deliberately does not call
 * /api/auth/me/context.
 */
test.describe(
  "SS13 — Original OMS Admin login",
  () => {
    test(
      "P7: Super Admin signs in without employee approval",
      async ({ page }, info) => {
        const admin =
          credentials("ADMIN");

        await page.goto("/login");

        await expect(
          page.getByRole("heading", {
            name: /sign in/i,
          }),
        ).toBeVisible();

        await page
          .locator(
            'input[name="Username"]',
          )
          .fill(admin.username);

        await page
          .locator(
            'input[name="Password"]',
          )
          .fill(admin.password);

        await page
          .getByRole("button", {
            name: /^login$/i,
          })
          .click();

        await expect(page).toHaveURL(
          /\/app(?:\/|\?|$)/,
          {
            timeout: 20000,
          },
        );

        await expect(
          page.locator("#main-content"),
        ).toBeVisible();

        await expect(
          page.getByText(
            /employee account not linked|approval required/i,
          ),
        ).toHaveCount(0);

        await saveEvidence(
          page,
          info,
          "admin-login",
          {
            result:
              "Admin entered original OMS application without ESS employee approval",
            destination:
              new URL(page.url()).pathname,
          },
        );
      },
    );
  },
);
