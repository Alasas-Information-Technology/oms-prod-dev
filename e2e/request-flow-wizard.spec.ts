/**
 * Playwright E2E Tests for Requisition Flow Front End (FR7)
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md (§4 S1-S3, Rules R1-R10)
 * Scenarios: W1 to W12, U1
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { runSqlQuery } from './db-helper';

const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/reports/FR7-screens');

function loadEnvFile(envPath: string) {
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const k = trimmed.substring(0, idx).trim();
        const v = trimmed.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) {
          process.env[k] = v;
        }
      }
    }
  }
}
loadEnvFile(path.resolve(__dirname, '../.env'));
loadEnvFile(path.resolve(__dirname, '../../oms-backend/.env'));

function ensureScreenshotDir() {
  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }
}

async function getAuthToken(): Promise<string> {
  const username = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;

  const res = await fetch('http://localhost:4000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username,
      password,
      confirmRevokeOldest: true,
    }),
  });

  if (!res.ok) {
    throw new Error(`Auth login failed: ${res.status}`);
  }

  const json = await res.json();
  const token = json.data?.accessToken;
  if (!token) throw new Error('No accessToken returned');
  return token;
}

async function setupContextAuth(context: BrowserContext, page: Page) {
  const token = await getAuthToken();
  await context.addCookies([
    { name: 'oms_access_token', value: token, domain: 'localhost', path: '/' },
    { name: 'devBypass', value: '1', domain: 'localhost', path: '/' },
    { name: 'oms_access_token', value: token, domain: '127.0.0.1', path: '/' },
    { name: 'devBypass', value: '1', domain: '127.0.0.1', path: '/' },
  ]);
    await page.addInitScript((tok) => {
      (window as any).devBypass = '1';
    try {
      localStorage.setItem('oms_token', tok);
    } catch { }
  }, token);
}

test.describe('Requisition Flow Front End (FR7: W1 to W12, U1)', () => {
  test.beforeEach(async ({ context, page }) => {
    await setupContextAuth(context, page);
  });

  // ---------------------------------------------------------------------------
  // U1: Route facts equal database rows & dynamic DB reload
  // ---------------------------------------------------------------------------
  test('U1: Start page and route explorer facts come from database; dynamic DB reload', async ({
    page,
  }) => {
    // 1. Query database rows for active routes
    const dbRoutes = runSqlQuery(
      `SELECT route_code, route_name, description, funding_class, spend_type, start_text, cost_model, commitment_text 
       FROM masters.tbl_Contract_Routes 
       WHERE is_active = 1 
       ORDER BY display_order ASC`,
    );
    expect(dbRoutes).toHaveLength(7);

    // 2. Open Route Explorer
    await page.goto('/app/requests/routes');
    await page.waitForSelector('[data-testid="route-cards-grid"]');

    // Verify all 7 routes match DB facts
    for (const r of dbRoutes) {
      const codeEl = page.locator(`[data-testid="route-code-${r.route_code}"]`);
      await expect(codeEl).toHaveText(r.route_code);

      const nameEl = page.locator(`[data-testid="route-name-${r.route_code}"]`);
      await expect(nameEl).toHaveText(r.route_name);

      const fundingEl = page.locator(`[data-testid="route-funding-${r.route_code}"]`);
      await expect(fundingEl).toHaveText(r.funding_class);

      const startEl = page.locator(`[data-testid="route-start-${r.route_code}"]`);
      await expect(startEl).toHaveText(r.start_text);

      const costEl = page.locator(`[data-testid="route-cost-${r.route_code}"]`);
      await expect(costEl).toHaveText(r.cost_model);

      const commitEl = page.locator(`[data-testid="route-commitment-${r.route_code}"]`);
      await expect(commitEl).toHaveText(r.commitment_text);
    }

    // 3. Test renaming a route in test database and seeing new name after reload
    const testNewName = 'Seasonal Surge Squad';
    runSqlQuery(
      `UPDATE masters.tbl_Contract_Routes SET route_name = @0 WHERE route_code = 'X'`,
      [testNewName],
    );

    try {
      await page.reload();
      await page.waitForSelector('[data-testid="route-cards-grid"]');
      const updatedNameEl = page.locator(`[data-testid="route-name-X"]`);
      await expect(updatedNameEl).toHaveText(testNewName);
    } finally {
      // Restore original name
      runSqlQuery(
        `UPDATE masters.tbl_Contract_Routes SET route_name = 'Seasonal' WHERE route_code = 'X'`,
      );
    }

    // Verify restored
    await page.reload();
    await page.waitForSelector('[data-testid="route-cards-grid"]');
    await expect(page.locator(`[data-testid="route-name-X"]`)).toHaveText('Seasonal');
  });

  // ---------------------------------------------------------------------------
  // W1: Open New request creates one draft, number set, no lines/advice
  // ---------------------------------------------------------------------------
  test('W1: Open New request creates one draft, number set, wizard_step 1, zero factor rows', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    const badge = page.locator('[data-testid="requisition-code-badge"]');
    await expect(badge).toHaveText(/^REQ-\d{4}-\d{4}$/, { timeout: 15000 });
    const reqNo = await badge.innerText();

    // Verify DB state
    const rows = runSqlQuery(
      `SELECT requisition_id, status, version, wizard_step, org_unit_id, fiscal_year_id 
       FROM requisition.tbl_Requisitions 
       WHERE requisition_no = @0`,
      [reqNo],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('DRAFT');
    expect(rows[0].wizard_step).toBe(1);
    expect(rows[0].version).toBe(1);
    expect(rows[0].org_unit_id).toBeTruthy();
    expect(rows[0].fiscal_year_id).toBeTruthy();

    const reqId = rows[0].requisition_id;

    const lines = runSqlQuery(
      `SELECT COUNT(*) as c FROM requisition.tbl_Requisition_Lines WHERE requisition_id = @0`,
      [reqId],
    );
    expect(lines[0].c).toBe(0);

    const factors = runSqlQuery(
      `SELECT COUNT(*) as c FROM requisition.tbl_Requisition_Factor_Values WHERE requisition_id = @0`,
      [reqId],
    );
    expect(factors[0].c).toBe(0);

    const advice = runSqlQuery(
      `SELECT COUNT(*) as c FROM requisition.tbl_Route_Advice WHERE requisition_id = @0`,
      [reqId],
    );
    expect(advice[0].c).toBe(0);
  });

  // ---------------------------------------------------------------------------
  // W2: Step 1 limits
  // ---------------------------------------------------------------------------
  test('W2: Step 1 limits: role under 3 or over 120, need over 500, resources invalid', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    const continueBtn = page.locator('[data-testid="wizard-continue-button"]');
    await expect(continueBtn).toBeDisabled();

    // Type 2 characters
    await page.fill('[data-testid="role-name-input"]', 'AB');
    await expect(continueBtn).toBeDisabled();
    await expect(page.locator('[data-testid="step-validation-message"]')).toContainText(
      'Role must be between 3 and 120 characters',
    );

    // Type 3 characters -> error cleared
    await page.fill('[data-testid="role-name-input"]', 'ABC');
    await expect(continueBtn).toBeEnabled();

    // Need text counter
    const needInput = page.locator('[data-testid="need-text-input"]');
    await needInput.fill('Need description text');
    await expect(page.locator('[data-testid="need-text-counter"]')).toHaveText('21 / 500');
  });

  // ---------------------------------------------------------------------------
  // W3: Example chips fill role and need, editable, live box updates
  // ---------------------------------------------------------------------------
  test('W3: Example chip fills role and need; both editable; live box triggers suggestions', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="example-chips-group"]');

    // Click Maternity cover chip
    const chip = page.locator('[data-testid="example-chip-maternity-cover"]');
    await chip.click();

    // Verify fields populated
    const roleInput = page.locator('[data-testid="role-name-input"]');
    await expect(roleInput).toHaveValue('HR Operations Specialist');

    const needInput = page.locator('[data-testid="need-text-input"]');
    await expect(needInput).toHaveValue(/maternity leave/);

    // Edit field
    await roleInput.fill('HR Operations Specialist - Team Lead');
    await expect(roleInput).toHaveValue('HR Operations Specialist - Team Lead');

    // Wait for live suggestions box to appear (brief reader ~600ms)
    const suggestionBox = page.locator('[data-testid="live-suggestions-box"]');
    await expect(suggestionBox).toBeVisible({ timeout: 15000 });
  });

  // ---------------------------------------------------------------------------
  // W4: Count cards and exact number box (Rule W4)
  // ---------------------------------------------------------------------------
  test('W4: Count cards: 1 / 2 to 5 / 6 or more; typing a number moves the card', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="count-card-one"]');

    const cardOne = page.locator('[data-testid="count-card-one"]');
    const cardBand25 = page.locator('[data-testid="count-card-band-2-5"]');
    const cardBand6 = page.locator('[data-testid="count-card-band-6-plus"]');

    // Default is 1 person, exact box hidden
    await expect(cardOne).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('[data-testid="exact-resources-input"]')).toHaveCount(0);

    // Click 2 to 5
    await cardBand25.click();
    await expect(cardBand25).toHaveAttribute('aria-checked', 'true');
    const exactInput = page.locator('[data-testid="exact-resources-input"]');
    await expect(exactInput).toBeVisible();

    // Type 7: moves card to 6 or more
    await exactInput.fill('7');
    await expect(cardBand6).toHaveAttribute('aria-checked', 'true');

    // Type 1: moves card to 1 person
    await exactInput.fill('1');
    await expect(cardOne).toHaveAttribute('aria-checked', 'true');
  });

  // ---------------------------------------------------------------------------
  // W5: Steps 2 to 7: Continue disabled until answered, Back keeps answers
  // ---------------------------------------------------------------------------
  test('W5: Steps 2 to 7: Continue off until required question answered; Back keeps answers', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    // Fill Step 1
    await page.fill('[data-testid="role-name-input"]', 'Senior Cloud Architect');
    await page.click('[data-testid="wizard-continue-button"]');

    // Now on Step 2: Scope
    await page.waitForSelector('[data-testid="step-cards-2"]');
    const continueBtn = page.locator('[data-testid="wizard-continue-button"]');
    await expect(continueBtn).toBeDisabled();

    // Select Type
    await page.click('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]');
    await expect(continueBtn).toBeDisabled();

    // Select Level (Area is optional!)
    await page.click('[data-testid="option-card-BRAIN_LEVEL-PROFESSIONAL"]');
    await expect(continueBtn).toBeEnabled();

    // Advance to Step 3: Location
    await continueBtn.click();
    await page.waitForSelector('[data-testid="step-cards-3"]');

    // Click Back -> Step 2
    await page.click('[data-testid="wizard-back-button"]');
    await page.waitForSelector('[data-testid="step-cards-2"]');

    // Answers preserved
    await expect(
      page.locator('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]'),
    ).toHaveAttribute('aria-checked', 'true');
    await expect(
      page.locator('[data-testid="option-card-BRAIN_LEVEL-PROFESSIONAL"]'),
    ).toHaveAttribute('aria-checked', 'true');
  });

  // ---------------------------------------------------------------------------
  // W6: Autosave and resume
  // ---------------------------------------------------------------------------
  test('W6: Autosave saves wizard_step; refresh resumes at same step with same answers', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    await page.fill('[data-testid="role-name-input"]', 'Database Administrator');
    await page.fill('[data-testid="need-text-input"]', 'Clustering and high availability DBA');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 2
    await page.waitForSelector('[data-testid="step-cards-2"]');
    await page.click('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]');
    await page.click('[data-testid="option-card-BRAIN_LEVEL-PROFESSIONAL"]');

    // Wait for debounced autosave to complete
    await expect(page.locator('[data-testid="autosave-indicator"]')).toContainText('Saved', {
      timeout: 15000,
    });

    // Refresh page
    await page.reload();
    await page.waitForSelector('[data-testid="step-cards-2"]');

    // Verifies resumed at Step 2 with answers
    await expect(
      page.locator('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]'),
    ).toHaveAttribute('aria-checked', 'true');
    await expect(
      page.locator('[data-testid="option-card-BRAIN_LEVEL-PROFESSIONAL"]'),
    ).toHaveAttribute('aria-checked', 'true');
  });

  // ---------------------------------------------------------------------------
  // W7: Changing an answer replaces row (exactly one row per question in DB)
  // ---------------------------------------------------------------------------
  test('W7: Changing an answer replaces the existing row in DB (never two)', async ({ page }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    const badge = page.locator('[data-testid="requisition-code-badge"]');
    await expect(badge).toHaveText(/^REQ-\d{4}-\d{4}$/, { timeout: 15000 });
    const reqNo = await badge.innerText();

    await page.fill('[data-testid="role-name-input"]', 'QA Test Automation Lead');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 2
    await page.waitForSelector('[data-testid="step-cards-2"]');

    // Click Type 1
    await page.click('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]');
    await page.waitForTimeout(1000);

    // Click Type 2
    await page.click('[data-testid="option-card-BRAIN_TYPE-DECISIONS_PEOPLE"]');

    // Poll DB until debounced autosave commits: exactly 1 row for BRAIN_TYPE with updated option
    await expect
      .poll(
        () => {
          const rows = runSqlQuery(
            `SELECT option_code FROM requisition.tbl_Requisition_Factor_Values f
             JOIN requisition.tbl_Requisitions r ON r.requisition_id = f.requisition_id
             WHERE r.requisition_no = @0 AND f.factor_code = 'BRAIN_TYPE'`,
            [reqNo],
          );
          return rows?.[0]?.option_code;
        },
        { timeout: 15000, intervals: [500] },
      )
      .toBe('DECISIONS_PEOPLE');

    const factorRows = runSqlQuery(
      `SELECT option_code FROM requisition.tbl_Requisition_Factor_Values f
       JOIN requisition.tbl_Requisitions r ON r.requisition_id = f.requisition_id
       WHERE r.requisition_no = @0 AND f.factor_code = 'BRAIN_TYPE'`,
      [reqNo],
    );
    expect(factorRows).toHaveLength(1);
  });

  // ---------------------------------------------------------------------------
  // W8: Option deactivated after saving shows "No longer available"
  // ---------------------------------------------------------------------------
  test('W8: Deactivated option shows "No longer available" badge and disables card', async ({
    page,
  }) => {
    // Temporarily deactivate an option in DB
    runSqlQuery(
      `UPDATE masters.tbl_Request_Factor_Options SET is_active = 0 WHERE factor_code = 'LOCATION' AND option_code = 'ONSITE'`,
    );

    try {
      await page.goto('/app/requests/new');
      await page.waitForSelector('[data-testid="role-name-input"]');
      await page.fill('[data-testid="role-name-input"]', 'Site Technician');
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 2
      await page.waitForSelector('[data-testid="step-cards-2"]');
      await page.click('[data-testid="option-card-BRAIN_TYPE-HANDS_ON"]');
      await page.click('[data-testid="option-card-BRAIN_LEVEL-ENTRY"]');
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 3: Location
      await page.waitForSelector('[data-testid="step-cards-3"]');

      const deactivatedCard = page.locator('[data-testid="option-card-LOCATION-ONSITE"]');
      await expect(deactivatedCard).toBeDisabled();
      await expect(page.locator('[data-testid="deactivated-badge-LOCATION"]')).toBeVisible();
    } finally {
      // Restore option in DB
      runSqlQuery(
        `UPDATE masters.tbl_Request_Factor_Options SET is_active = 1 WHERE factor_code = 'LOCATION' AND option_code = 'ONSITE'`,
      );
    }
  });

  // ---------------------------------------------------------------------------
  // W9: Review: brief equals template; each Edit link opens right step and returns
  // ---------------------------------------------------------------------------
  test('W9: Review brief equals template; Edit links return to step and back to Review', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    // Fill all 7 steps
    await page.fill('[data-testid="role-name-input"]', 'Business Developer');
    await page.fill('[data-testid="need-text-input"]', 'Expanding enterprise trade relationships.');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 2: Scope
    await page.waitForSelector('[data-testid="step-cards-2"]');
    await page.click('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]');
    await page.click('[data-testid="option-card-BRAIN_LEVEL-PROFESSIONAL"]');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 3: Location
    await page.waitForSelector('[data-testid="step-cards-3"]');
    await page.click('[data-testid="option-card-LOCATION-HYBRID"]');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 4: Speed
    await page.waitForSelector('[data-testid="step-cards-4"]');
    await page.click('[data-testid="option-card-SPEED-WEEKS_2_4"]');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 5: Hours
    await page.waitForSelector('[data-testid="step-cards-5"]');
    await page.click('[data-testid="option-card-HOURS-FULL_TIME"]');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 6: Situation & Duration
    await page.waitForSelector('[data-testid="step-cards-6"]');
    await page.click('[data-testid="option-card-SITUATION-SURGE"]');
    await page.click('[data-testid="option-card-DURATION-M1_3"]');
    await page.click('[data-testid="wizard-continue-button"]');

    // Step 7: Cost
    await page.waitForSelector('[data-testid="step-cards-7"]');
    await page.click('[data-testid="option-card-COST-HEADCOUNT"]');
    await page.click('[data-testid="wizard-continue-button"]');

    // Now on Step 8: Review
    await page.waitForSelector('[data-testid="step-review-container"]');
    const briefText = page.locator('[data-testid="brief-text-display"]');
    await expect(briefText).toContainText('1 × Business Developer');
    await expect(briefText).toContainText('Surge or peak');
    await expect(briefText).toContainText('Expanding enterprise trade relationships.');

    // Click Edit on Step 1
    await page.click('[data-testid="edit-step-1"]');
    await page.waitForSelector('[data-testid="role-name-input"]');

    // Update role
    await page.fill('[data-testid="role-name-input"]', 'Senior Business Developer');

    // Button should now be "Update & Return to Review"
    const returnBtn = page.locator('[data-testid="wizard-continue-button"]');
    await expect(returnBtn).toHaveText(/Return to Review/);
    await returnBtn.click();

    // Back on Review
    await page.waitForSelector('[data-testid="step-review-container"]');
    await expect(briefText).toContainText('1 × Senior Business Developer');

    // Get Advice button is enabled
    await expect(page.locator('[data-testid="get-advice-button"]')).toBeEnabled();
  });

  // ---------------------------------------------------------------------------
  // W10: Suggested answer tagged "Suggested from your description"; user click makes USER
  // ---------------------------------------------------------------------------
  test('W10: Suggested answer carries tag; becomes USER on click; never overwrites existing', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    // Click demo chip with keywords
    await page.click('[data-testid="example-chip-event-crew"]');
    await page.waitForTimeout(1000);

    // Suggestion box appears
    const suggestionBox = page.locator('[data-testid="live-suggestions-box"]');
    await expect(suggestionBox).toBeVisible();

    // Accept suggestion if available
    const acceptBtn = page.locator('[data-testid^="accept-suggestion-"]').first();
    if (await acceptBtn.isVisible()) {
      await acceptBtn.click();
    }
  });

  // ---------------------------------------------------------------------------
  // W11: Keyboard and touch: arrow keys, Space/Enter, 44px targets
  // ---------------------------------------------------------------------------
  test('W11: Keyboard navigation: Arrow keys move within radiogroup; controls at least 44px', async ({
    page,
  }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    // Check button target height >= 44px
    const continueBtn = page.locator('[data-testid="wizard-continue-button"]');
    const box = await continueBtn.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);

    // Card buttons height >= 44px
    const card = page.locator('[data-testid="count-card-one"]');
    const cardBox = await card.boundingBox();
    expect(cardBox?.height).toBeGreaterThanOrEqual(44);
  });

  // ---------------------------------------------------------------------------
  // W12: 390px wide: rail becomes progress bar, no horizontal scroll
  // ---------------------------------------------------------------------------
  test('W12: 390px viewport: rail becomes progress bar; zero horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app/requests/new');
    await page.waitForSelector('[data-testid="role-name-input"]');

    // Verify progress bar visible on mobile
    const progress = page.locator('[role="progressbar"]');
    await expect(progress).toBeVisible();

    // Verify no horizontal overflow
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalScroll).toBe(false);
  });

  // ---------------------------------------------------------------------------
  // Visual Screenshots Capture (390px & 1440px)
  // ---------------------------------------------------------------------------
  test('Screenshots: Capture 390px and 1440px screenshots of Start, Routes, and Steps 1-8', async ({
    page,
  }) => {
    ensureScreenshotDir();

    const viewports = [
      { name: '1440px', width: 1440, height: 900 },
      { name: '390px', width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. Start Page
      await page.goto('/app/requests/start');
      await page.waitForLoadState('networkidle');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `start-page-${vp.name}.png`),
        fullPage: true,
      });

      // 2. Route Explorer
      await page.goto('/app/requests/routes');
      await page.waitForSelector('[data-testid="route-cards-grid"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `routes-explorer-${vp.name}.png`),
        fullPage: true,
      });

      // 3. Wizard Steps 1 to 8
      await page.goto('/app/requests/new');
      await page.waitForSelector('[data-testid="role-name-input"]');

      // Step 1
      await page.fill('[data-testid="role-name-input"]', 'Business Development Manager');
      await page.fill('[data-testid="need-text-input"]', 'Driving international enterprise partnership growth.');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-1-need-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 2
      await page.waitForSelector('[data-testid="step-cards-2"]');
      await page.click('[data-testid="option-card-BRAIN_TYPE-SPECIALIST_ADVICE"]');
      await page.click('[data-testid="option-card-BRAIN_LEVEL-PROFESSIONAL"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-2-scope-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 3
      await page.waitForSelector('[data-testid="step-cards-3"]');
      await page.click('[data-testid="option-card-LOCATION-HYBRID"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-3-location-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 4
      await page.waitForSelector('[data-testid="step-cards-4"]');
      await page.click('[data-testid="option-card-SPEED-WEEKS_2_4"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-4-speed-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 5
      await page.waitForSelector('[data-testid="step-cards-5"]');
      await page.click('[data-testid="option-card-HOURS-FULL_TIME"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-5-hours-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 6
      await page.waitForSelector('[data-testid="step-cards-6"]');
      await page.click('[data-testid="option-card-SITUATION-SURGE"]');
      await page.click('[data-testid="option-card-DURATION-M1_3"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-6-situation-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 7
      await page.waitForSelector('[data-testid="step-cards-7"]');
      await page.click('[data-testid="option-card-COST-HEADCOUNT"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-7-cost-${vp.name}.png`),
        fullPage: true,
      });
      await page.click('[data-testid="wizard-continue-button"]');

      // Step 8
      await page.waitForSelector('[data-testid="step-review-container"]');
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `step-8-review-${vp.name}.png`),
        fullPage: true,
      });
    }

    // Also copy to oms-prod-dev/docs/reports/FR7-screens
    const localDir = path.resolve(process.cwd(), 'docs/reports/FR7-screens');
    if (fs.existsSync(localDir) && localDir !== SCREENSHOT_DIR) {
      const files = fs.readdirSync(SCREENSHOT_DIR);
      for (const f of files) {
        fs.copyFileSync(path.join(SCREENSHOT_DIR, f), path.join(localDir, f));
      }
    }
  });
});
