
import {
  test,
  expect,
} from "@playwright/test";

import {
  collectPageErrors,
  credentials,
  getApplicationContext,
  saveEvidence,
} from "./support";

test.describe("SS13 — Employee authentication", () => {
  test(
    "P7: Employee-only user opens My Space",
    async ({ page, context }, testInfo) => {
      const user = credentials("EMP_A");

      const errors =
        collectPageErrors(page);

      await page.goto("/employee/login");

      await expect(
        page.getByRole("heading", {
          name: "Employee Login",
        }),
      ).toBeVisible();

      await page.locator(
        "#employee-username",
      ).fill(user.username);

      await page.locator(
        "#employee-password",
      ).fill(user.password);

      await page.getByRole(
        "button",
        { name: /sign in to my space/i },
      ).click();

      await expect(page).toHaveURL(
        /\/app\/me(?:\/)?(?:\?.*)?$/,
        { timeout: 20000 },
      );

      const app =
        await getApplicationContext(context);

      expect(app.roles).toEqual(["EMPLOYEE"]);
      expect(app.employee?.employeeId).toBeTruthy();

      // These are obvious forbidden grants.
      // Full permission-class validation
      // is also required at database level.
      const forbidden = app.permissions.filter(
        (code) =>
          code === "EMPLOYEE_VIEW" ||
          code.endsWith("_ALL") ||
          code === "NAVIGATION_MANAGE" ||
          code === "ROLE_PERMISSION_MANAGE",
      );

      expect(forbidden).toEqual([]);

      await saveEvidence(
        page,
        testInfo,
        "employee-login",
        {
          roles: app.roles,
          permissionCodes: app.permissions,
          employeeLinked:
            Boolean(app.employee?.employeeId),
          home: app.home,
          consoleErrors: errors,
        },
      );

      expect(errors).toEqual([]);
    },
  );
});
