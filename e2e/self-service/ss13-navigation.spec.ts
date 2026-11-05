
import {
  test,
  expect,
} from "@playwright/test";

import fs from "node:fs/promises";
import path from "node:path";

import {
  getApplicationContext,
  loginViaApi,
  saveEvidence,
} from "./support";

interface MenuNode {
  code: string;
  label: string;
  path: string | null;
  children?: MenuNode[];
}

function flatten(
  nodes: MenuNode[],
  depth = 0,
): Array<{
  code: string;
  label: string;
  path: string | null;
}> {
  if (depth > 8) {
    throw new Error(
      "Menu exceeds allowed depth",
    );
  }

  return nodes.flatMap((node) => [
    {
      code: node.code,
      label: node.label,
      path: node.path ?? null,
    },
    ...flatten(
      Array.isArray(node.children)
        ? node.children
        : [],
      depth + 1,
    ),
  ]);
}

test.describe(
  "SS13 — Navigation parity",
  () => {
    test(
      "P12: Admin menu matches approved baseline",
      async ({ page, context }, info) => {
        const source =
          process.env
            .SS13_ADMIN_MENU_BASELINE;

        test.skip(
          !source,
          "NOT VERIFIED: Supply SS13_ADMIN_MENU_BASELINE from the approved original Admin menu.",
        );

        await loginViaApi(
          context,
          "ADMIN",
        );

        const app =
          await getApplicationContext(
            context,
          );

        const baselineRaw: unknown =
          JSON.parse(
            await fs.readFile(
              path.resolve(source!),
              "utf8",
            ),
          );

        if (
          !Array.isArray(
            baselineRaw,
          )
        ) {
          throw new Error(
            "Menu baseline must be a JSON array",
          );
        }

        const actual =
          flatten(
            app.menu as MenuNode[],
          );

        expect(
          actual,
        ).toEqual(baselineRaw);

        await page.goto("/app");

        await saveEvidence(
          page,
          info,
          "admin-menu-parity",
          {
            count: actual.length,
          },
        );
      },
    );

    test(
      "P14: Employee menu contains only backend-resolved routes",
      async ({ page, context }, info) => {
        await loginViaApi(
          context,
          "EMP_A",
        );

        const app =
          await getApplicationContext(
            context,
          );

        expect(
          app.roles,
        ).toEqual(["EMPLOYEE"]);

        const menu =
          flatten(
            app.menu as MenuNode[],
          );

        const known = new Set(
          menu
            .map(
              (item) =>
                item.path,
            )
            .filter(
              (
                route,
              ): route is string =>
                !!route,
            ),
        );

        await page.setViewportSize({
          width: 1440,
          height: 900,
        });

        await page.goto(
          "/app/me",
        );

        const nav =
          page.getByRole(
            "navigation",
            {
              name:
                "Employee desktop navigation",
            },
          );

        await expect(
          nav,
        ).toBeVisible();

        const links =
          await nav
            .locator("a[href]")
            .evaluateAll(
              (elements) =>
                elements.map(
                  (el) =>
                    new URL(
                      (
                        el as HTMLAnchorElement
                      ).href,
                    ).pathname,
                ),
            );

        for (const url of links) {
          expect(
            known.has(url),
            `UI menu route ${url} is absent from backend context`,
          ).toBe(true);
        }

        expect(
          links.length,
          "At least one Employee menu route should be rendered",
        ).toBeGreaterThan(0);

        await saveEvidence(
          page,
          info,
          "employee-menu",
          {
            visibleRoutes:
              links,
            backendRoutes:
              [...known],
          },
        );
      },
    );
  },
);
