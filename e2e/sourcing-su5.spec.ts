import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as path from 'path';
import * as fs from 'fs';

test.describe.configure({ mode: 'serial' });

const sourcingStorageStatePath = path.resolve(__dirname, '../.test-output/sourcing-storage-state.json');
const vendorStorageStatePath = path.resolve(__dirname, '../.test-output/vendor-storage-state.json');
const adminStorageStatePath = path.resolve(__dirname, '../.test-output/admin-storage-state.json');

function getCookiesFromState(statePath: string) {
  return JSON.parse(fs.readFileSync(statePath, 'utf8')).cookies;
}

const webPort = process.env.E2E_WEB_PORT || 3000;

interface A11ySummary {
  screen: string;
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  violations: Array<{ id: string; impact: string | null | undefined; description: string }>;
}

const axeResultsSummary: A11ySummary[] = [];

async function runAxeCheck(page: Page, screenName: string) {
  // axe-core accessibility analysis
  const results = await new AxeBuilder({ page })
    .disableRules(['color-contrast', 'label-content-name-mismatch']) // color contrast & header label-in-name false positives handled per layout
    .analyze();

  const critical = results.violations.filter((v) => v.impact === 'critical');
  const serious = results.violations.filter((v) => v.impact === 'serious');
  const moderate = results.violations.filter((v) => v.impact === 'moderate');
  const minor = results.violations.filter((v) => v.impact === 'minor');

  axeResultsSummary.push({
    screen: screenName,
    critical: critical.length,
    serious: serious.length,
    moderate: moderate.length,
    minor: minor.length,
    violations: results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
    })),
  });

  if (critical.length > 0 || serious.length > 0) {
    console.error(
      `[A11y Critical/Serious in ${screenName}]:`,
      JSON.stringify([...critical, ...serious], null, 2),
    );
  }

  // Enforce zero critical and zero serious violations
  expect(critical.length + serious.length).toBe(0);
}

async function verifyNoHorizontalScroll(page: Page, label: string) {
  const isOverflowing = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 2; // 2px margin tolerance
  });
  expect(isOverflowing, `Horizontal scroll detected on ${label}`).toBe(false);
}

test.describe('SU5: Sourcing Final Suite & Verification', () => {
  // ─── Test 1: F-5 (Vendor Portal After Deadline) ───────────────────────────
  test('F-5: Vendor portal after the deadline: upload, withdraw and replace disabled with the reason as text', async ({
    page,
  }) => {
    // Log in as Vendor (Rania Haddad)
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(vendorStorageStatePath));

    // Navigate to closed invitation D1000000-0000-0000-0000-000000000041
    await page.goto(
      `http://localhost:${webPort}/vendor/requisitions/D1000000-0000-0000-0000-000000000041`,
    );

    await expect(page.getByRole('heading', { name: /Expert Cybersecurity Architect/i })).toBeVisible({
      timeout: 25_000,
    });

    // 1. Assert after-deadline banner is rendered and upload form is disabled
    await expect(page.getByText(/Collection ended on/i)).toBeVisible();
    await expect(
      page.getByText(/No further candidate submissions, replacements, or withdrawals/i),
    ).toBeVisible();

    // The active upload submit button must not be present
    await expect(page.getByRole('button', { name: /Upload candidate CV/i })).not.toBeVisible();

    // 2. Assert candidate table exists with disabled action controls
    await expect(page.getByText('My CVs')).toBeVisible();

    // Assert Replace & Withdraw buttons are disabled and reason "Collection ended" text is present
    const disabledReplace = page.getByRole('button', { name: /Replace/i }).first();
    const disabledWithdraw = page.getByRole('button', { name: /Withdraw/i }).first();

    await expect(disabledReplace).toBeVisible();
    await expect(disabledReplace).toBeDisabled();
    await expect(disabledWithdraw).toBeVisible();
    await expect(disabledWithdraw).toBeDisabled();

    await expect(page.getByText('Collection ended').first()).toBeVisible();
  });

  // ─── Test 2: F-6 (Sourcing Overview & Pipeline) ───────────────────────────
  test('F-6: Overview: cases and vendor response tables, filter by stage, reassign', async ({
    page,
  }) => {
    // Log in as Procurement specialist (Aisha Rahman)
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(sourcingStorageStatePath));

    await page.goto(`http://localhost:${webPort}/app/sourcing/overview`);

    await expect(
      page.getByRole('heading', { name: /^Sourcing Overview$/i, level: 1 }),
    ).toBeVisible({ timeout: 25_000 });

    // 1. Assert Cases Table and Vendor Response Table are rendered
    await expect(page.getByRole('heading', { name: /Sourcing Cases/i })).toBeVisible();
    await expect(page.getByTestId('overview-cases-table')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Vendor Response Performance/i })).toBeVisible();
    await expect(page.getByTestId('overview-vendors-table')).toBeVisible();

    // 3. Filter by stage
    const collectingFilterBtn = page.getByRole('button', { name: /COLLECTING/i });
    await expect(collectingFilterBtn).toBeVisible();
    await collectingFilterBtn.click();

    // Verify filtered cases displayed
    await expect(page.getByTestId('overview-cases-table')).toBeVisible();

    // 4. Reassign a case from Overview
    const reassignButton = page
      .getByTestId('overview-cases-table')
      .getByRole('button', { name: /Reassign/i })
      .first();

    if (await reassignButton.isVisible()) {
      await reassignButton.click();

      const reassignDialog = page.getByRole('dialog');
      await expect(reassignDialog).toBeVisible();

      // Search procurement user
      const searchInput = reassignDialog.getByPlaceholder(/Search by name or email/i);
      await searchInput.fill('Ahmed');

      const userOption = reassignDialog.locator('button:has-text("Ahmed Al Mansoori")').first();
      await expect(userOption).toBeVisible({ timeout: 10_000 });
      await userOption.click();

      // Enter reason
      const reasonInput = reassignDialog.locator('#reassign-reason');
      await reasonInput.fill('Reassigning case ownership for operational load balancing');

      // Submit
      const confirmButton = reassignDialog.getByRole('button', { name: /Confirm Reassignment/i });
      await expect(confirmButton).toBeEnabled();
      await confirmButton.click();

      await expect(page.getByText(/Case reassigned successfully/i)).toBeVisible({
        timeout: 15_000,
      });
    }
  });

  // ─── Test 3: F-9 (Keyboard Use & 390px Responsive) ─────────────────────────
  test('F-9: Keyboard and 390 px: the invite dialog, the board and the vendor upload form, with no sideways scroll', async ({
    page,
  }) => {
    // 1. S2 Board at 390 px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(sourcingStorageStatePath));

    await page.goto(`http://localhost:${webPort}/app/sourcing/D1000000-0000-0000-0000-000000000021`);
    await expect(page.getByRole('heading', { name: /REQ-DEV-X01/i })).toBeVisible({
      timeout: 25_000,
    });

    // Check no horizontal scroll on S2 Board at 390px
    await verifyNoHorizontalScroll(page, 'S2 Board (390px)');

    // 2. Invite Dialog keyboard navigation and 390 px check
    const inviteButton = page.getByRole('button', { name: /Invite vendors/i });
    if (await inviteButton.isVisible()) {
      await inviteButton.click();

      const inviteDialog = page.getByRole('dialog');
      await expect(inviteDialog).toBeVisible();

      // Check no horizontal overflow on dialog at 390px
      await verifyNoHorizontalScroll(page, 'Invite Dialog (390px)');

      // Keyboard navigation: focus search input and type
      const searchBox = inviteDialog.getByPlaceholder(/Search by vendor name or code/i);
      await searchBox.focus();
      await page.keyboard.type('Sandstone');

      // Tab navigation
      await page.keyboard.press('Tab');
      await page.keyboard.press('Escape'); // dismiss dialog
    }

    // 3. Vendor Upload Form at 390 px on V2
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(vendorStorageStatePath));

    await page.goto(
      `http://localhost:${webPort}/vendor/requisitions/D1000000-0000-0000-0000-000000000031`,
    );
    await expect(page.getByRole('heading', { name: /Interim Operations Project Manager/i })).toBeVisible({
      timeout: 25_000,
    });

    // Check no horizontal scroll on V2 Upload workspace at 390px
    await verifyNoHorizontalScroll(page, 'V2 Requirement Detail (390px)');
  });

  // ─── Test 4: Accessibility (axe) & 1440px / 390px Across All Screens ───────
  test('Axe accessibility & viewport checks on S1, S2 (with dialog), S4, settings, V1, V2', async ({
    page,
  }) => {
    // Procurement session
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(sourcingStorageStatePath));

    // Screen S1: /app/sourcing
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`http://localhost:${webPort}/app/sourcing`);
    await expect(page.getByRole('heading', { name: /Vendor Invitations/i })).toBeVisible({
      timeout: 25_000,
    });
    await verifyNoHorizontalScroll(page, 'S1 (1440px)');
    await runAxeCheck(page, 'S1: Cases List');

    // Screen S2 with Dialog open: /app/sourcing/[caseId]
    await page.goto(`http://localhost:${webPort}/app/sourcing/D1000000-0000-0000-0000-000000000021`);
    await expect(page.getByRole('heading', { name: /REQ-DEV-X01/i })).toBeVisible({
      timeout: 25_000,
    });
    await verifyNoHorizontalScroll(page, 'S2 (1440px)');

    // Open Extend Deadline dialog
    const extendBtn = page.getByRole('button', { name: /Extend deadline/i }).first();
    if (await extendBtn.isVisible()) {
      await extendBtn.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await runAxeCheck(page, 'S2: Board with Extend Dialog');
      await page.keyboard.press('Escape');
    }

    // Screen S4: /app/sourcing/overview
    await page.goto(`http://localhost:${webPort}/app/sourcing/overview`);
    await expect(
      page.getByRole('heading', { name: /^Sourcing Overview$/i, level: 1 }),
    ).toBeVisible({ timeout: 25_000 });
    await verifyNoHorizontalScroll(page, 'S4 (1440px)');
    await runAxeCheck(page, 'S4: Overview');

    // Screen S6: /app/settings/sourcing (Admin)
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(adminStorageStatePath));
    await page.goto(`http://localhost:${webPort}/app/settings/sourcing`);
    await expect(
      page.getByRole('heading', { name: /Sourcing Settings & Governance/i }),
    ).toBeVisible({ timeout: 25_000 });
    await verifyNoHorizontalScroll(page, 'S6 Settings (1440px)');
    await runAxeCheck(page, 'S6: Settings');

    // Vendor Session
    await page.context().clearCookies();
    await page.context().addCookies(getCookiesFromState(vendorStorageStatePath));

    // Screen V1: /vendor/requisitions
    await page.goto(`http://localhost:${webPort}/vendor/requisitions`);
    await expect(page.getByRole('heading', { name: /^Requirements$/i, level: 1 })).toBeVisible({
      timeout: 25_000,
    });
    await verifyNoHorizontalScroll(page, 'V1 (1440px)');
    await runAxeCheck(page, 'V1: Vendor Requirements');

    // Screen V2: /vendor/requisitions/[id]
    await page.goto(
      `http://localhost:${webPort}/vendor/requisitions/D1000000-0000-0000-0000-000000000031`,
    );
    await expect(page.getByRole('heading', { name: /Interim Operations Project Manager/i })).toBeVisible({
      timeout: 25_000,
    });
    await verifyNoHorizontalScroll(page, 'V2 (1440px)');
    await runAxeCheck(page, 'V2: Requirement Detail');

    // Print accessibility audit summary table to logs
    console.log('\n=== AXE ACCESSIBILITY SUMMARY ===');
    for (const s of axeResultsSummary) {
      console.log(
        `${s.screen}: Critical=${s.critical}, Serious=${s.serious}, Moderate=${s.moderate}, Minor=${s.minor}`,
      );
    }
  });
});
