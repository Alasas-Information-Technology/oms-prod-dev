
import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";

import fs from "node:fs/promises";
import path from "node:path";

export type Persona =
  | "ADMIN"
  | "EMP_A"
  | "EMP_B"
  | "EMP_C"
  | "EMP_F"
  | "VIEW_ONLY";

export interface ApplicationContext {
  user: {
    userId: string;
    username: string;
  };
  employee: {
    employeeId: string;
    displayName?: string;
  } | null;
  roles: string[];
  permissions: string[];
  menu: Array<{
    code: string;
    label?: string;
    path?: string | null;
    children?: unknown[];
  }>;
  home: string;
}

export function credentials(
  persona: Persona,
): {
  username: string;
  password: string;
} {
  const username =
    process.env[`SS13_${persona}_USERNAME`];

  const password =
    process.env[`SS13_${persona}_PASSWORD`];

  test.skip(
    !username || !password,
    `NOT VERIFIED: Set SS13_${persona}_USERNAME and SS13_${persona}_PASSWORD for a real development account.`,
  );

  return {
    username: username ?? "",
    password: password ?? "",
  };
}

export async function loginViaApi(
  context: BrowserContext,
  persona: Persona,
): Promise<void> {
  const {
    username,
    password,
  } = credentials(persona);

  const response =
    await context.request.post(
      "/api/auth/login",
      {
        data: {
          username,
          password,
          confirmRevokeOldest: false,
        },
      },
    );

  expect(
    response.status(),
    `Login failed for ${persona}. HTTP ${response.status()}`,
  ).toBe(200);

  const body: unknown =
    await response.json().catch(
      () => null,
    );

  expect(body).toMatchObject({
    success: true,
  });
}

export async function getApplicationContext(
  context: BrowserContext,
): Promise<ApplicationContext> {
  const response =
    await context.request.get(
      "/api/auth/me/context",
    );

  expect(
    response.status(),
    "Application context must be available",
  ).toBe(200);

  const raw: unknown =
    await response.json();

  if (
    !raw ||
    typeof raw !== "object"
  ) {
    throw new Error(
      "Invalid application context",
    );
  }

  const wrapper = raw as Record<
    string,
    unknown
  >;

  const data =
    wrapper.success === true
      ? wrapper.data
      : raw;

  if (
    !data ||
    typeof data !== "object"
  ) {
    throw new Error(
      "Invalid application context data",
    );
  }

  const value =
    data as Record<string, unknown>;

  expect(
    Array.isArray(value.roles),
  ).toBe(true);

  expect(
    Array.isArray(value.permissions),
  ).toBe(true);

  expect(
    Array.isArray(value.menu),
  ).toBe(true);

  expect(
    (
      value.user as
        | Record<string, unknown>
        | undefined
    )?.userId,
  ).toBeTruthy();

  return data as ApplicationContext;
}

export function collectPageErrors(
  page: Page,
): string[] {
  const errors: string[] = [];

  page.on("pageerror", (error) => {
    errors.push(error.message);
  });

  page.on("console", (message) => {
    if (
      message.type() === "error"
    ) {
      errors.push(message.text());
    }
  });

  return errors;
}

export function assertNoPageErrors(
  errors: string[],
): void {
  expect(
    errors,
    "Browser page errors occurred",
  ).toEqual([]);
}

export async function saveEvidence(
  page: Page,
  testInfo: TestInfo,
  id: string,
  details: Record<string, unknown>,
): Promise<void> {
  const directory = path.join(
    process.cwd(),
    "docs",
    "evidence",
    "self-service",
  );

  await fs.mkdir(directory, {
    recursive: true,
  });

  const safeName =
    `${id}-${testInfo.project.name}-retry-${testInfo.retry}`.replace(
      /[^a-zA-Z0-9_-]/g,
      "_",
    );

  const screenshotPath = path.join(
    directory,
    `${safeName}.png`,
  );

  await page.screenshot({
    path: screenshotPath,
    fullPage: true,
  });

  await fs.writeFile(
    path.join(
      directory,
      `${safeName}.json`,
    ),
    JSON.stringify(
      {
        check: id,
        test: testInfo.title,
        timestamp:
          new Date().toISOString(),
        ...details,
      },
      null,
      2,
    ),
    "utf8",
  );
}
