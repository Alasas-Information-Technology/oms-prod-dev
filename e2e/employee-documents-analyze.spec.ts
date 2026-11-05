import { test, expect, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * DF14 — the analyze → review step, against the REAL backend and a real login.
 *
 * Every expectation comes from test/contracts/analyze/<case>.json, which is
 * captured from the real analyze endpoint for the generated fixture of the same
 * name. Nothing here invents a document value.
 */

const ADMIN_USER = process.env.E2E_ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "Admin@123";
const EMPLOYEE_ID = process.env.E2E_DOC_EMPLOYEE_ID || "1A472EED-3FA5-4A2C-AED4-36005C240CB6";
const FIXTURES = resolve(process.cwd(), "..", "oms-backend", "test", "fixtures", "documents");
const CONTRACTS = join(process.cwd(), "test", "contracts", "analyze");

interface Contract {
  fixture: string;
  typeCode: "PASSPORT" | "EMIRATES_ID";
  body: {
    data: {
      readable: boolean;
      fields: {
        documentNumber: { value: string; verified: boolean } | null;
        issueDate: { value: string; verified: boolean } | null;
        expiryDate: { value: string; verified: boolean } | null;
      };
      documentTypeSuggestion: { code: string } | null;
    };
  };
}

function contract(name: string): Contract {
  return JSON.parse(readFileSync(join(CONTRACTS, `${name}.json`), "utf8"));
}

function expected(name: string) {
  const { data } = contract(name).body;
  return {
    number: data.fields.documentNumber?.value ?? "",
    issue: data.fields.issueDate?.value ?? "",
    expiry: data.fields.expiryDate?.value ?? "",
    readable: data.readable,
    numberVerified: data.fields.documentNumber?.verified ?? false,
    issueVerified: data.fields.issueDate?.verified ?? false,
    expiryVerified: data.fields.expiryDate?.verified ?? false,
  };
}

async function login(page: Page) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username", { exact: true }).fill(ADMIN_USER);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /^Login$/ }).click();

  // The backend limits concurrent sessions: it answers the first attempt with a
  // "Maximum Sessions Reached" prompt. Confirm it, then wait for the redirect.
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (page.url().includes("/app")) return;
    if (await page.getByRole("alertdialog").isVisible().catch(() => false)) {
      await page
        .getByRole("button", { name: /Yes, Sign Out Oldest/i })
        .click({ timeout: 3000 })
        .catch(() => undefined);
    }
    await page.waitForTimeout(700).catch(() => undefined);
  }

  // Fallback for the same real login, through the app's own login route, when
  // the interactive attempt is blocked by the session-limit prompt.
  const response = await page.request.post("/api/auth/login", {
    data: { username: ADMIN_USER, password: ADMIN_PASSWORD, confirmRevokeOldest: true },
  });
  expect(response.ok()).toBeTruthy();
  await page.goto("/app");
  await page.waitForURL(/\/app/, { timeout: 20000 });
}

async function openCreateStep4(page: Page) {
  await page.goto("/app/employees/new");
  await page.waitForLoadState("networkidle");
  const docsNav = page.getByRole("button", { name: /Documents/i }).first();
  if (await docsNav.isVisible({ timeout: 10000 }).catch(() => false)) {
    await docsNav.click();
  }
  await expect(page.locator('[data-testid="employee-documents-module"]')).toBeVisible({
    timeout: 30000,
  });
}

function cardFor(page: Page, typeCode: string) {
  return page.locator(
    typeCode === "PASSPORT"
      ? '[data-testid="required-card-passport"]'
      : '[data-testid="required-card-identity"]'
  );
}

async function dropOnCard(page: Page, typeCode: string, fixture: string) {
  await cardFor(page, typeCode)
    .getByRole("button", { name: /Choose file/i })
    .click();
  const sheet = page.locator('[role="dialog"]');
  await expect(sheet).toBeVisible();
  await sheet
    .locator("select")
    .first()
    .selectOption(typeCode === "PASSPORT" ? "PASSPORT" : "EMIRATES_ID");
  await sheet.locator('input[type="file"]').first().setInputFiles(join(FIXTURES, fixture));
  return sheet;
}

const CASES = [
  "passport-clean",
  "passport-blurred",
  "passport-rotated",
  "emirates-id-front",
  "emirates-id-back",
  "digital-pdf",
  "scanned-pdf",
  "unreadable",
] as const;

test.describe("analyze → review (real backend, real login)", () => {
  for (const name of CASES) {
    test(`${name}: the review shows exactly what the endpoint returned`, async ({ page }) => {
      test.setTimeout(120000);
      const one = contract(name);
      const want = expected(name);

      await login(page);
      await openCreateStep4(page);
      const sheet = await dropOnCard(page, one.typeCode, one.fixture);

      const number = sheet.locator("input#doc-num-input");
      await expect(number).toBeVisible({ timeout: 70000 });

      if (!want.readable) {
        await expect(sheet.getByText(/We couldn't read this document/i)).toBeVisible({
          timeout: 30000,
        });
      }

      await expect(number).toHaveValue(want.number);
      await expect(sheet.locator("input#doc-issue-input")).toHaveValue(want.issue);
      await expect(sheet.locator("input#doc-expiry-input")).toHaveValue(want.expiry);

      // A checked value is tagged as verified, an unchecked read is tagged
      // "Read from the document. Please check" and shown in amber.
      if (want.number) {
        await expect(
          sheet.getByRole("note", {
            name: want.numberVerified
              ? /Document number: Read from the machine-readable zone/
              : /Document number: Read from the document, please check/,
          })
        ).toBeVisible();
      }
    });
  }

  test("dates keep the format the API returns (YYYY-MM-DD in the date input)", async ({ page }) => {
    test.setTimeout(120000);
    const want = expected("passport-clean");
    await login(page);
    await openCreateStep4(page);
    const sheet = await dropOnCard(page, "PASSPORT", "passport_clean.png");

    const issue = sheet.locator("input#doc-issue-input");
    await expect(issue).toBeVisible({ timeout: 70000 });
    await expect(issue).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
    await expect(issue).toHaveValue(want.issue);
    await expect(sheet.locator("input#doc-expiry-input")).toHaveValue(
      /^\d{4}-\d{2}-\d{2}$/
    );
  });

  test("an Emirates ID dropped on the Passport card offers to switch, not discard", async ({
    page,
  }) => {
    test.setTimeout(120000);
    await login(page);
    await openCreateStep4(page);
    // The passport card preselects Passport; the card dropped is an Emirates ID.
    const sheet = await dropOnCard(page, "PASSPORT", "emirates_id_front.png");

    await expect(sheet.getByText(/This looks like an Emirates ID\. Switch\?/i)).toBeVisible({
      timeout: 70000,
    });
    // The reading is not thrown away: the number is already in the field.
    await expect(sheet.locator("input#doc-num-input")).toHaveValue(
      expected("emirates-id-front").number
    );

    await sheet.getByRole("button", { name: /Switch to Emirates ID/i }).click();
    await expect(sheet.locator("select").first()).toHaveValue("EMIRATES_ID");
  });

  test("a result that arrives after the person typed fills only the empty fields", async ({
    page,
  }) => {
    test.setTimeout(120000);
    const want = expected("passport-clean");

    // Slow the reading down so the person can type first. The request still goes
    // to the real backend and the response is the real capture.
    await page.route("**/analyze", async (route) => {
      await new Promise((r) => setTimeout(r, 5000));
      await route.continue();
    });

    await login(page);
    await openCreateStep4(page);
    const sheet = await dropOnCard(page, "PASSPORT", "passport_clean.png");

    const number = sheet.locator("input#doc-num-input");
    await expect(number).toBeVisible({ timeout: 70000 });
    await number.fill("MY-OWN-NUMBER-1");

    await expect(sheet.getByText(/We filled in 2 details from the card\./i)).toBeVisible({
      timeout: 70000,
    });
    await expect(number).toHaveValue("MY-OWN-NUMBER-1");
    await expect(sheet.locator("input#doc-issue-input")).toHaveValue(want.issue);
    await expect(sheet.locator("input#doc-expiry-input")).toHaveValue(want.expiry);
  });

  test("'Use what we read' puts the card value back after an edit", async ({ page }) => {
    test.setTimeout(120000);
    const want = expected("passport-clean");
    await login(page);
    await openCreateStep4(page);
    const sheet = await dropOnCard(page, "PASSPORT", "passport_clean.png");

    const expiry = sheet.locator("input#doc-expiry-input");
    await expect(expiry).toBeVisible({ timeout: 70000 });
    await expiry.fill("2033-01-15");
    await expect(sheet.getByText(/Changed by you/i)).toBeVisible();

    await sheet.getByRole("button", { name: /Use what we read/i }).last().click();
    await expect(expiry).toHaveValue(want.expiry);
  });

  test("closing the sheet while reading and uploading again still fills the fields", async ({
    page,
  }) => {
    test.setTimeout(150000);
    const want = expected("passport-clean");
    await login(page);
    await openCreateStep4(page);

    let sheet = await dropOnCard(page, "PASSPORT", "scanned.pdf");
    await page.waitForTimeout(1200);
    await sheet.getByRole("button", { name: /^Cancel$/ }).click();

    sheet = await dropOnCard(page, "PASSPORT", "passport_clean.png");
    await expect(sheet.locator("input#doc-num-input")).toHaveValue(want.number, {
      timeout: 70000,
    });
    await expect(sheet.locator("input#doc-expiry-input")).toHaveValue(want.expiry);
  });

  test("edit mode on the employee Documents tab fills the same way", async ({ page }) => {
    test.setTimeout(150000);
    const want = expected("passport-clean");
    await login(page);
    await page.goto(`/app/employees/${EMPLOYEE_ID}`);

    const rail = page.locator('[data-testid="employee-detail-rail-vertical"]');
    await expect(rail).toBeVisible({ timeout: 40000 });
    await rail.getByRole("button", { name: /^Documents/ }).first().click();
    await expect(page.locator('[data-testid="employee-documents-module"]')).toBeVisible({
      timeout: 25000,
    });

    const passportCard = page.locator('[data-testid="required-card-passport"]');
    const choose = passportCard.getByRole("button", { name: /Choose file/i });
    if (await choose.isVisible({ timeout: 5000 }).catch(() => false)) {
      await choose.click();
    } else {
      await page.getByRole("button", { name: /^Add$|Add document$/ }).first().click();
    }

    const sheet = page.locator('[role="dialog"]');
    await expect(sheet).toBeVisible();
    await sheet.locator("select").first().selectOption("PASSPORT");
    await sheet.locator('input[type="file"]').first().setInputFiles(join(FIXTURES, "passport_clean.png"));

    await expect(sheet.locator("input#doc-num-input")).toHaveValue(want.number, {
      timeout: 70000,
    });
    await expect(sheet.locator("input#doc-issue-input")).toHaveValue(want.issue);
    await expect(sheet.locator("input#doc-expiry-input")).toHaveValue(want.expiry);
  });
});
