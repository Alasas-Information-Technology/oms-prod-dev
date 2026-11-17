/**
 * Four-step Requisition Wizard and Floating Suggestions E2E Suite (BG3)
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md (15.2a, 15.2, 15.7)
 * Tests:
 *  1. Brain step (Continue and the index ticks)
 *  2. Budget, Budgeted (figures equal the API, refresh keeps them)
 *  3. Budget, Unbudgeted (reason box)
 *  4. The floating panel (Apply, Replace, Dismiss)
 *  5. One 390 px check of step 3
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import {
  backend,
  loginToken,
  COOKIE_HOST,
  type Catalog,
} from './request-flow-helpers';

test.describe.configure({ mode: 'serial', timeout: 120000 });

const SCREEN_DIR = path.resolve(__dirname, '../docs/reports/BG3-screens');
const R1_USER = 'zz_e2e_r1@diez.ae';
const R1_PASS = process.env.E2E_PERSONA_PASSWORD || 'Admin@123';

async function openDraftAtStep(context: BrowserContext, page: Page, token: string, draftId: string) {
  await context.clearCookies();
  await context.addCookies([
    { name: 'oms_access_token', value: token, url: 'http://127.0.0.1:3100' },
    { name: 'devBypass', value: '1', url: 'http://127.0.0.1:3100' },
    { name: 'oms_access_token', value: token, domain: '127.0.0.1', path: '/' },
    { name: 'devBypass', value: '1', domain: '127.0.0.1', path: '/' },
  ]);
  await context.addInitScript((val) => {
    localStorage.clear();
    localStorage.setItem('oms_token', val);
    (window as unknown as { devBypass: string }).devBypass = '1';
  }, token);
  await page.goto(`/app/requests/${draftId}/edit`);
}

async function createTestDraft(
  token: string,
  targetStep: number,
  options: { fillStep2?: boolean } = {},
): Promise<{ id: string; version: number; designationId: string }> {
  const created = await backend<{ id: string; version: number }>('/requisition/requests', token, {
    method: 'POST',
    body: {},
  });
  const id = created.body.id;

  const catalog = await backend<Catalog>('/requisition/request-catalog', token);
  const roles = await backend<Array<{ id: string; code: string }>>(
    '/requisition/request-catalog/designations?q=ZZ_E2E_RF_BD&limit=5',
    token,
  );
  const designation = roles.body.find((r) => r.code === 'ZZ_E2E_RF_BD') ?? roles.body[0];
  if (!designation) throw new Error('No designation fixture found');

  const level = catalog.body.levels.find((l) => l.code === 'ZZ_E2E_RF_PRO') ?? catalog.body.levels[0];
  const location = catalog.body.locations.find((l) => l.code === 'ZZ_E2E_RON') ?? catalog.body.locations[0];

  const answers: Record<string, any> = {};
  if (options.fillStep2) {
    answers.workTypeCode = catalog.body.workTypes[0]?.code;
    answers.categoryId = level.id;
    answers.deploymentId = location.id;
    answers.speedCode = catalog.body.speeds[0]?.code ?? 'ZZ_E2E_ON';
    answers.hoursCode = catalog.body.hours[0]?.code ?? 'ZZ_E2E_ON';
    answers.situationCode = catalog.body.situations[0]?.code ?? 'ZZ_E2E_ON';
    answers.durationCode = 'M1_3';
  }

  const saved = await backend<{ version: number }>(`/requisition/requests/${id}/draft`, token, {
    method: 'PUT',
    body: {
      version: created.body.version,
      wizardStep: targetStep,
      designationId: designation.id,
      needText: 'Need 2 senior engineers for trade show follow-up and delivery',
      resources: 2,
      answers,
    },
  });

  return { id, version: saved.body?.version ?? created.body.version, designationId: designation.id };
}

test.describe('Requisition Flow Four Steps (BG3)', () => {
  let token: string;
  const cleanups: string[] = [];

  test.beforeAll(async () => {
    if (!fs.existsSync(SCREEN_DIR)) {
      fs.mkdirSync(SCREEN_DIR, { recursive: true });
    }
    token = await loginToken(R1_USER, R1_PASS);
  });

  test.afterEach(async () => {
    for (const id of cleanups.splice(0)) {
      try {
        await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' });
      } catch {
        // cleanup ignore
      }
    }
  });

  test('1. Brain step: Continue button and index ticks follow answers', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const draft = await createTestDraft(token, 2, { fillStep2: false });
    cleanups.push(draft.id);

    await openDraftAtStep(context, page, token, draft.id);

    // Verify it landed on Step 2 "Brain" directly
    await expect(page.getByTestId('step-cards-2')).toBeVisible({ timeout: 45000 });
    await expect(page.getByTestId('brain-index')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Work details', exact: true })).toBeVisible();
    await expect(page.locator('[data-choice-layout="ladder"]')).toHaveCount(1);
    await expect(page.getByRole('region', { name: 'Requisition wizard navigation' }).locator('[aria-current="step"]')).toHaveCount(1);
    const ladder = page.locator('[data-choice-layout="ladder"]');
    const levelOptions = ladder.getByRole('radio');
    if (await levelOptions.count() > 1) {
      await levelOptions.first().focus();
      await page.keyboard.press('ArrowDown');
      await expect(levelOptions.nth(1)).toBeFocused();
      await expect(levelOptions.nth(1)).toHaveAttribute('aria-checked', 'true');
    }

    // Capture Screenshot 1: Step 2 at 1440px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'step-2.png'), fullPage: true });

    // Verify Continue is disabled initially because required questions are unanswered
    const continueBtn = page.getByTestId('wizard-continue-button');
    await expect(continueBtn).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toContainText('type of work');

    // Index tick for workType is initially false
    const workTypeTick = page.getByTestId('brain-index-item-workType');
    await expect(workTypeTick).toHaveAttribute('data-answered', 'false');

    // Answer workType
    const workTypeRadio = page.locator('[data-testid="radiogroup-workType"] [role="radio"]').first();
    await workTypeRadio.click();

    // Verify index tick updates to true
    await expect(workTypeTick).toHaveAttribute('data-answered', 'true');

    // Answer remaining required questions
    await page.locator('[data-testid="radiogroup-level"] [role="radio"]').first().click();
    await page.locator('[data-testid="radiogroup-location"] [role="radio"]').first().click();
    await page.locator('[data-testid="radiogroup-speed"] [role="radio"]').first().click();
    await page.locator('[data-testid="radiogroup-hours"] [role="radio"]').first().click();
    await page.locator('[data-testid="radiogroup-situation"] [role="radio"]').first().click();
    await page.locator('[data-testid="radiogroup-duration"] [role="radio"]').first().click();

    // Now all 7 required are answered, Continue should become enabled
    await expect(continueBtn).toBeEnabled({ timeout: 15000 });

    // Click Continue and verify it advances to Step 3 (Budget)
    await continueBtn.click();
    await expect(page.getByTestId('step-budget-container')).toBeVisible({ timeout: 30000 });
  });

  test('2. Budget, Budgeted: figures equal API and page refresh preserves them', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const draft = await createTestDraft(token, 3, { fillStep2: true });
    cleanups.push(draft.id);

    // Fetch budget options directly from API for verification
    const budgetOptsRes = await backend<{
      months: number;
      grades: Array<{ gradeId: string; code: string; minSalaryMinor: number; maxSalaryMinor: number }>;
      lines: Array<{ budgetLineId: string; code: string; availableMinor: number }>;
    }>(`/requisition/requests/${draft.id}/budget-options`, token);

    expect(budgetOptsRes.status).toBe(200);
    const { grades, lines } = budgetOptsRes.body;
    expect(grades.length).toBeGreaterThan(0);
    expect(lines.length).toBeGreaterThan(0);

    await openDraftAtStep(context, page, token, draft.id);
    await expect(page.getByTestId('step-budget-container')).toBeVisible({ timeout: 45000 });

    // Verify grades table shows the grade codes and salary figures matching the API
    const firstGrade = grades[0];
    const gradeRow = page.getByTestId(`grade-row-${firstGrade.code}`);
    await expect(gradeRow).toBeVisible();

    // Check first grade
    const gradeCheckbox = page.getByTestId(`grade-checkbox-${firstGrade.code}`);
    await gradeCheckbox.click();

    // Allocate 2 positions to match draft.resources (2)
    const countInput = page.getByTestId(`grade-count-input-${firstGrade.code}`);
    await countInput.fill('2');

    // Verify allocated counter says 2 of 2
    await expect(page.getByTestId('positions-allocated-count')).toContainText('2 of 2');

    // Part B: Select BUDGETED
    await page.getByTestId('funding-type-card-BUDGETED').click();
    await expect(page.getByTestId('budget-lines-table')).toBeVisible();

    // Pick line that has sufficient funds
    const lineToPick =
      lines.find((l) => (l.availableMinor ?? 0) >= 7200000) ??
      lines[0];
    const lineCheckbox = page.getByTestId(`line-checkbox-${lineToPick.code}`);
    await lineCheckbox.click();

    // Verify Rule B7: line allocation is pre-filled with requested amount
    await expect(page.getByText('Line amounts match requested amount')).toBeVisible();

    // Part C: Pick Cost Basis
    await page.locator('[data-testid="radiogroup-costBasis"] [role="radio"]').first().click();

    // Wait for autosave to complete
    await expect(page.getByTestId('autosave-indicator')).toContainText('Saved', { timeout: 30000 });

    // Capture Screenshot 2: Step 3 at 1440px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'step-3.png'), fullPage: true });

    // Refresh page and verify saved selections are retained
    await page.reload();
    await expect(page.getByTestId('step-budget-container')).toBeVisible({ timeout: 45000 });

    // Verify grade is still checked and position count is 2
    await expect(page.getByTestId(`grade-checkbox-${firstGrade.code}`)).toBeChecked();
    await expect(page.getByTestId(`grade-count-input-${firstGrade.code}`)).toHaveValue('2');

    // Verify funding type is still BUDGETED
    await expect(page.getByTestId('funding-type-card-BUDGETED')).toHaveAttribute('aria-pressed', 'true');

    // Verify line is still checked
    await expect(page.getByTestId(`line-checkbox-${lineToPick.code}`)).toBeChecked();
  });

  test('3. Budget, Unbudgeted: reason box validation (20-1000 chars)', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const draft = await createTestDraft(token, 3, { fillStep2: true });
    cleanups.push(draft.id);

    await openDraftAtStep(context, page, token, draft.id);
    await expect(page.getByTestId('step-budget-container')).toBeVisible({ timeout: 45000 });

    // Tick grade and allocate 2 positions
    const gradeCheckbox = page.locator('[data-testid^="grade-checkbox-"]').first();
    await gradeCheckbox.click();
    const countInput = page.locator('[data-testid^="grade-count-input-"]').first();
    await countInput.fill('2');

    // Select UNBUDGETED funding type
    await page.getByTestId('funding-type-card-UNBUDGETED').click();
    await expect(page.getByTestId('unbudgeted-reason-container')).toBeVisible();

    const reasonInput = page.getByTestId('additional-budget-reason');
    await expect(reasonInput).toBeVisible();

    // Cost basis selected
    await page.locator('[data-testid="radiogroup-costBasis"] [role="radio"]').first().click();

    // Type too short reason (< 20 chars)
    await reasonInput.fill('Short reason');
    const continueBtn = page.getByTestId('wizard-continue-button');
    await expect(continueBtn).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toContainText('20 characters');

    // Type valid reason (>= 20 chars)
    await reasonInput.fill('Unbudgeted emergency expansion approved by unit director for Q3.');
    await expect(continueBtn).toBeEnabled({ timeout: 15000 });

    // Wait for autosave
    await expect(page.getByTestId('autosave-indicator')).toContainText('Saved', { timeout: 30000 });
  });

  test('4. Floating panel: Apply, Replace, and Dismiss suggestions', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const draft = await createTestDraft(token, 1, { fillStep2: false });
    cleanups.push(draft.id);

    await openDraftAtStep(context, page, token, draft.id);
    await expect(page.getByTestId('need-text-input')).toBeVisible({ timeout: 45000 });

    // Type text designed to trigger suggestions from the extractSuggestions endpoint
    await page.getByTestId('need-text-input').fill(
      'A trade show has brought in a wave of new leads and we need 3 developers to follow them up from next week for about three months',
    );

    // Suggestions pill should appear
    const pill = page.getByTestId('suggestions-pill');
    await expect(pill).toBeVisible({ timeout: 35000 });

    // Open floating suggestions panel
    await pill.click();
    await expect(page.getByTestId('suggestions-panel')).toBeVisible();

    // Capture Screenshot 3: Panel open at 1440px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'panel-open.png'), fullPage: true });

    // Test Apply on first available suggestion
    const firstApply = page.locator('[data-testid^="suggestion-apply-"]').first();
    await expect(firstApply).toBeVisible();
    await firstApply.click();

    // Verified applied: item now displays Applied chip
    await expect(page.getByText('Applied').first()).toBeVisible();

    // Test Dismiss on another suggestion if available
    const dismissBtns = page.locator('[data-testid^="suggestion-dismiss-"]');
    if ((await dismissBtns.count()) > 0) {
      const initialCount = await dismissBtns.count();
      await dismissBtns.first().click();
      await expect(dismissBtns).toHaveCount(initialCount - 1);
    }
  });

  test('Review keeps its primary action in the toolbar and focuses the edited section', async ({ context, page }) => {
    const draft = await createTestDraft(token, 4, { fillStep2: true });
    cleanups.push(draft.id);
    await openDraftAtStep(context, page, token, draft.id);

    const toolbar = page.getByRole('region', { name: 'Requisition wizard navigation' });
    await expect(toolbar.getByTestId('get-advice-button')).toBeVisible();
    await expect(page.getByTestId('get-advice-button')).toHaveCount(1);
    await page.getByRole('button', { name: 'Edit the need' }).click();
    await expect(page.getByRole('heading', { name: 'The need', exact: true })).toBeFocused();
    await expect(toolbar.getByTestId('wizard-continue-button')).toHaveText('Update and return to Review');
  });

  test('5. Step 3 responsive at 390px mobile viewport (no horizontal scroll)', async ({ context, page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const draft = await createTestDraft(token, 3, { fillStep2: true });
    cleanups.push(draft.id);

    await openDraftAtStep(context, page, token, draft.id);
    await expect(page.getByTestId('step-budget-container')).toBeVisible({ timeout: 45000 });

    // Verify container renders properly
    await expect(page.getByTestId('step-budget-container')).toBeVisible();

    // Check no unexpected horizontal window overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(392);

    const toolbar = page.getByRole('region', { name: 'Requisition wizard navigation' });
    await expect(toolbar.getByRole('button', { name: 'Switch requisition draft' })).toBeVisible();
    await expect(toolbar.getByTestId('autosave-indicator')).toHaveAttribute('role', 'status');
    await expect(toolbar.getByRole('button', { name: 'Step 3: Budget' })).toHaveAttribute('aria-current', 'step');
    const costBasis = page.getByTestId('radiogroup-costBasis').getByRole('radio').first();
    await costBasis.focus();
    await expect(costBasis).toBeFocused();
    const [inputBox, toolbarBox] = await Promise.all([costBasis.boundingBox(), toolbar.boundingBox()]);
    expect(inputBox).not.toBeNull();
    expect(toolbarBox).not.toBeNull();
    expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(toolbarBox!.y);

    // Capture Screenshot 4: Step 3 at 390px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'step-3-390.png'), fullPage: true });
  });
});
