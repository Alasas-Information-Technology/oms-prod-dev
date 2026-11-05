
import {
  test,
  expect,
} from "@playwright/test";

import {
  loginViaApi,
  saveEvidence,
} from "./support";

test.describe("SS13 — Administration", () => {
  test(
    "P18: Authorized administrator opens Roles & Permissions",
    async ({ page, context }, testInfo) => {
      await loginViaApi(
        context,
        "ADMIN",
      );

      const rolesResponse =
        await context.request.get(
          "/api/administration/role-permissions/roles",
        );

      expect(
        rolesResponse.status(),
      ).toBe(200);

      const raw = await rolesResponse.json();

      const roles =
        raw?.success === true
          ? raw.data
          : raw;

      expect(
        Array.isArray(roles),
      ).toBe(true);

      await page.goto(
        "/app/administration/role-permissions",
      );

      await expect(
        page.getByRole("heading", {
          name: "Roles & Permissions",
        }),
      ).toBeVisible();

      await expect(
        page.getByText(
          /permission/i,
        ).first(),
      ).toBeVisible();

      await saveEvidence(
        page,
        testInfo,
        "roles-admin",
        {
          roleCount: roles.length,
          apiStatus:
            rolesResponse.status(),
        },
      );
    },
  );

  test(
    "P19: View-only user cannot save role permissions",
    async ({ browser }, testInfo) => {
      const context =
        await browser.newContext();

      try {
        await loginViaApi(
          context,
          "VIEW_ONLY",
        );

        const rolesResponse =
          await context.request.get(
            "/api/administration/role-permissions/roles",
          );

        expect(
          rolesResponse.status(),
        ).toBe(200);

        const raw =
          await rolesResponse.json();

        const roles =
          raw?.success === true
            ? raw.data
            : raw;

        expect(
          roles.length,
        ).toBeGreaterThan(0);

        const roleId =
          roles[0].roleId;

        // Direct API call:
        // Frontend-disabled buttons are not
        // sufficient security protection.
        const saveResponse =
          await context.request.put(
            `/api/administration/role-permissions/roles/${roleId}`,
            {
              data: {
                expectedVersion:
                  "0x0000000000000000",
                permissionCodes: [],
                alsoAddMenuItems: false,
                reason:
                  "SS13 unauthorized access test",
              },
            },
          );

        expect(
          saveResponse.status(),
        ).toBe(403);

        const page =
          await context.newPage();

        await page.goto(
          "/app/administration/role-permissions",
        );

        await expect(
          page.getByRole("heading", {
            name: "Roles & Permissions",
          }),
        ).toBeVisible();

        await expect(
          page.getByRole("button", {
            name: /review changes/i,
          }),
        ).toHaveCount(0);

        await saveEvidence(
          page,
          testInfo,
          "role-view-only",
          {
            roleCount: roles.length,
            unauthorizedSaveStatus:
              saveResponse.status(),
          },
        );
      } finally {
        await context.close();
      }
    },
  );

  test(
    "P15: Navigation Administration screen loads",
    async ({ page, context }, testInfo) => {
      await loginViaApi(
        context,
        "ADMIN",
      );

      const response =
        await context.request.get(
          "/api/administration/navigation/roles",
        );

      expect(
        response.status(),
      ).toBe(200);

      await page.goto(
        "/app/administration/navigation",
      );

      await expect(
        page.getByRole("heading", {
          name: "Navigation Configuration",
        }),
      ).toBeVisible();

      await saveEvidence(
        page,
        testInfo,
        "navigation-admin",
        {
          apiStatus:
            response.status(),
          note:
            "Page load only; save and concurrency checks remain separate.",
        },
      );
    },
  );
});
