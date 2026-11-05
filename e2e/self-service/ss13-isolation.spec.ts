
import {
  test,
  expect,
} from "@playwright/test";

import {
  getApplicationContext,
  loginViaApi,
  saveEvidence,
  type Persona,
} from "./support";

const PERSONAS: Persona[] = [
  "EMP_A",
  "EMP_B",
  "EMP_C",
];

test.describe("SS13 — Employee isolation", () => {
  test(
    "P6: Employees cannot access other employee records",
    async ({ browser }, testInfo) => {
      const sessions: Array<{
        persona: Persona;
        context: Awaited<
          ReturnType<typeof browser.newContext>
        >;
        employeeId: string;
      }> = [];

      try {
        for (const persona of PERSONAS) {
          const context =
            await browser.newContext();

          sessions.push({
            persona,
            context,
            employeeId: "",
          });

          await loginViaApi(
            context,
            persona,
          );

          const app =
            await getApplicationContext(context);

          expect(app.roles).toEqual([
            "EMPLOYEE",
          ]);

          expect(
            app.employee?.employeeId,
          ).toBeTruthy();

          sessions[sessions.length - 1].employeeId =
            app.employee!.employeeId;
        }

        const ids = sessions.map(
          (session) => session.employeeId,
        );

        expect(
          new Set(ids).size,
          "Test employees must be different records.",
        ).toBe(3);

        const matrix: Array<{
          caller: string;
          route: string;
          status: number;
        }> = [];

        for (const session of sessions) {
          const own =
            await session.context.request.get(
              "/api/workforce/me",
            );

          expect(
            own.status(),
            `${session.persona} must reach own profile.`,
          ).toBe(200);

          matrix.push({
            caller: session.persona,
            route: "/api/workforce/me",
            status: own.status(),
          });

          for (const target of sessions) {
            if (
              target.employeeId ===
              session.employeeId
            ) {
              continue;
            }

            const paths = [
              `/api/workforce/employees/${target.employeeId}`,
              `/api/workforce/employees/${target.employeeId}/overview`,
              `/api/workforce/employees/${target.employeeId}/history`,
              `/api/workforce/employees/${target.employeeId}/org-chart`,
            ];

            for (const route of paths) {
              const response =
                await session.context.request.get(
                  route,
                );

              matrix.push({
                caller: session.persona,
                route,
                status: response.status(),
              });

              expect(
                [403, 404],
                `${session.persona} accessed another employee: ${route}`,
              ).toContain(
                response.status(),
              );
            }
          }
        }

        const page =
          await sessions[0].context.newPage();

        await page.goto("/app/me");

        await saveEvidence(
          page,
          testInfo,
          "employee-isolation",
          {
            matrix,
            summary:
              "Real API results for three Employee-only accounts.",
          },
        );

        console.table(matrix);
      } finally {
        await Promise.all(
          sessions.map(
            (session) =>
              session.context.close(),
          ),
        );
      }
    },
  );
});
