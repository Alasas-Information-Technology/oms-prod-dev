/**
 * Requisition wizard and route explorer, against the real back end and database.
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md (section 4, section 12.1 W1 to W14, U1)
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { runSqlQuery } from './db-helper';

function loadEnvFile(envPath: string) {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const index = trimmed.indexOf('=');
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}
loadEnvFile(path.resolve(__dirname, '../.env'));
loadEnvFile(path.resolve(__dirname, '../../oms-backend/.env'));

const API_PORT = Number(process.env.E2E_API_PORT || 4100);
const BACKEND = `http://127.0.0.1:${API_PORT}/api/v1`;
const COOKIE_HOST = new URL(BACKEND).hostname;
const ROLE_QUERY = 'ZZ_E2E';

interface CatalogOption {
  code?: string;
  id?: string;
  name: string;
}

interface Catalog {
  workTypes: CatalogOption[];
  levels: CatalogOption[];
  areas: CatalogOption[];
  locations: CatalogOption[];
  speeds: CatalogOption[];
  hours: CatalogOption[];
  situations: CatalogOption[];
  durations: CatalogOption[];
  costBases: CatalogOption[];
  limits: { maxResources: number; maxNeedLength: number };
}

interface DraftPage {
  id: string;
  version: number;
  wizardStep: number;
  jobTitle?: string;
  answers: Record<string, { id?: string; code?: string; name: string } | null>;
}

async function loginToken(): Promise<string> {
  const response = await fetch(`${BACKEND}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: process.env.E2E_PERSONA_USER,
      password: process.env.E2E_PERSONA_PASSWORD,
      confirmRevokeOldest: true,
    }),
  });
  if (!response.ok) throw new Error(`Login failed: ${response.status}`);
  const body = (await response.json()) as { data?: { accessToken?: string } };
  const token = body.data?.accessToken;
  if (!token) throw new Error('No access token');
  return token;
}

async function backend<T>(
  endpoint: string,
  token: string,
  init: { method?: string; body?: unknown } = {},
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${BACKEND}${endpoint}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const payload: unknown = await response.json();
  const unwrapped =
    payload && typeof payload === 'object' && 'data' in payload
      ? (payload as { data: unknown }).data
      : payload;
  return { status: response.status, body: unwrapped as T };
}

async function openWizard(context: BrowserContext, page: Page, token: string) {
  await context.addCookies([
    { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
    { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
  ]);
  await context.addInitScript((value) => {
    localStorage.setItem('oms_token', value);
    (window as unknown as { devBypass: string }).devBypass = '1';
  }, token);
  await page.goto('/app/requests/new');
  await expect(page.getByTestId('role-search-input')).toBeVisible({ timeout: 60000 });
  const match = page.url().match(/\/app\/requests\/([^/]+)\/edit/);
  if (!match) throw new Error(`No draft id in ${page.url()}`);
  return match[1];
}

async function pickRole(page: Page, name = 'ZZ_E2E Business Developer') {
  await page.getByTestId('role-search-input').fill(ROLE_QUERY);
  const option = page.getByTestId('role-option').filter({ hasText: name }).first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(page.getByTestId('designation-chip-name')).toHaveText(name);
}

async function waitForSaved(page: Page) {
  await expect(page.getByTestId('autosave-indicator')).toContainText('Saved', { timeout: 20000 });
}

async function continueStep(page: Page) {
  const button = page.getByTestId('wizard-continue-button');
  await expect(button).toBeEnabled();
  await button.click();
}

async function pickCode(page: Page, key: string, value: string) {
  await page.getByTestId(`option-card-${key}-${value}`).click();
}

function firstOption(group: string) {
  return `${group} [role="radio"]`;
}

async function completeToReview(
  page: Page,
  catalog: Catalog,
  options: { speed?: string; situation?: string; duration?: string; location?: string } = {},
) {
  await pickRole(page);
  await continueStep(page);
  await expect(page.getByTestId('step-cards-2')).toBeVisible();
  await page.locator(firstOption('[data-testid="radiogroup-workType"]')).first().click();
  await page.locator(firstOption('[data-testid="radiogroup-level"]')).first().click();
  if (options.location) await pickCode(page, 'location', options.location);
  else await page.locator(firstOption('[data-testid="radiogroup-location"]')).first().click();
  if (options.speed) await pickCode(page, 'speed', options.speed);
  else await page.locator(firstOption('[data-testid="radiogroup-speed"]')).first().click();
  await page.locator(firstOption('[data-testid="radiogroup-hours"]')).first().click();
  if (options.situation) await pickCode(page, 'situation', options.situation);
  else await page.locator(firstOption('[data-testid="radiogroup-situation"]')).first().click();
  if (options.duration) await pickCode(page, 'duration', options.duration);
  else await page.locator(firstOption('[data-testid="radiogroup-duration"]')).first().click();
  await continueStep(page);

  await expect(page.getByTestId('step-budget-container')).toBeVisible();
  const gradeCheckboxes = page.locator('[data-testid^="grade-checkbox-"]');
  if ((await gradeCheckboxes.count()) > 0) {
    await gradeCheckboxes.first().click();
  }
  await page.getByTestId('funding-type-card-UNBUDGETED').click();
  await page.getByTestId('additional-budget-reason').fill('Special project required by business unit director for Q3.');
  await page.locator(firstOption('[data-testid="radiogroup-costBasis"]')).first().click();
  await continueStep(page);

  await expect(page.getByTestId('step-review-container')).toBeVisible();
  await expect(page.getByTestId('brief-text-display')).not.toBeEmpty({ timeout: 60000 });
}

// The real back end writes every autosave synchronously; each draft operation takes seconds.
test.describe.configure({ mode: 'serial', timeout: 300000 });

test.describe('Requisition wizard (W1 to W14) and route explorer (U1)', () => {
  let token = '';
  const draftIds: string[] = [];

  test.beforeEach(async ({ context }, testInfo) => {
    token = await loginToken();
    if (testInfo.title.startsWith('W12')) {
      await context.addCookies([
        { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
        { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
      ]);
    }
  });

  test.afterEach(async () => {
    for (const id of draftIds.splice(0)) {
      await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' });
    }
  });

  test('W1: New request creates one draft, step 1, one empty line', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await expect(page.getByTestId('requisition-code-badge')).toHaveText(/^REQ-\d{4}-\d{4}$/);
    await expect(page.getByTestId('role-search-input')).toBeVisible({ timeout: 60000 });

    const header = runSqlQuery<Array<{ requisition_no: string; wizard_step: number; status: string }>>(
      'SELECT requisition_no, wizard_step, status FROM requisition.tbl_Requisitions WHERE requisition_id = @0',
      [id],
    );
    expect(header).toHaveLength(1);
    expect(header[0].wizard_step).toBe(1);
    expect(header[0].status).toBe('DRAFT');
    await expect(page.getByTestId('requisition-code-badge')).toHaveText(header[0].requisition_no);

    const lines = runSqlQuery<Array<Record<string, unknown>>>(
      `SELECT line_no, designation_id, category_id, deployment_id, job_family_id, work_type_code,
              speed_code, hours_code, situation_code, duration_code, cost_basis_code
       FROM requisition.tbl_Requisition_Lines WHERE requisition_id = @0`,
      [id],
    );
    expect(lines).toHaveLength(1);
    expect(lines[0].line_no).toBe(1);
    for (const column of [
      'designation_id',
      'category_id',
      'deployment_id',
      'job_family_id',
      'work_type_code',
      'speed_code',
      'hours_code',
      'situation_code',
      'duration_code',
      'cost_basis_code',
    ]) {
      expect(lines[0][column]).toBeNull();
    }

    const advice = runSqlQuery<Array<{ n: number }>>(
      'SELECT COUNT(*) AS n FROM requisition.tbl_Route_Advice WHERE requisition_id = @0',
      [id],
    );
    expect(advice[0].n).toBe(0);
  });

  test('W2: Step 1 limits keep Continue off with a plain message', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    const button = page.getByTestId('wizard-continue-button');
    await expect(button).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toHaveText('Pick a role from the list.');

    await pickRole(page);
    await expect(button).toBeEnabled();
    await expect(page.getByTestId('step-validation-message')).toHaveCount(0);

    await page.getByTestId('count-card-2-to-5').click();
    const exact = page.getByTestId('exact-resources-input');
    await expect(exact).toHaveValue('2');
    await exact.fill('0');
    await expect(button).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toContainText('1 to');

    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    await exact.fill(String(catalog.body.limits.maxResources + 1));
    await expect(button).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toContainText('1 to');

    const need = page.getByTestId('need-text-input');
    await need.fill('a'.repeat(catalog.body.limits.maxNeedLength + 1));
    await expect(need).toHaveValue('a'.repeat(catalog.body.limits.maxNeedLength));
    await expect(page.getByTestId('need-text-counter')).toHaveText(
      `${catalog.body.limits.maxNeedLength} / ${catalog.body.limits.maxNeedLength}`,
    );
    await exact.fill('2');
    await expect(button).toBeEnabled();
  });

  test('W3: Step 1 shows no example chips', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await expect(page.getByTestId('example-chips-group')).toHaveCount(0);
    await expect(page.getByText(/start from an example/i)).toHaveCount(0);
    await expect(page.getByText(/example chip/i)).toHaveCount(0);
  });

  test('W4: Count cards set resources and a typed number moves the card', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await pickRole(page);
    await expect(page.getByTestId('count-card-1')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('exact-resources-input')).toHaveCount(0);

    await page.getByTestId('count-card-2-to-5').click();
    await expect(page.getByTestId('exact-resources-input')).toHaveValue('2');
    await page.getByTestId('exact-resources-input').fill('4');
    await expect(page.getByTestId('count-card-2-to-5')).toHaveAttribute('aria-checked', 'true');

    await page.getByTestId('exact-resources-input').fill('9');
    await expect(page.getByTestId('count-card-6-or-more')).toHaveAttribute('aria-checked', 'true');

    await page.getByTestId('count-card-1').click();
    await expect(page.getByTestId('exact-resources-input')).toHaveCount(0);
    await expect(page.getByTestId('count-card-1')).toHaveAttribute('aria-checked', 'true');
  });

  test('W5: Steps 2 to 7 gate Continue, Back keeps answers, Area is optional', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await pickRole(page);
    await continueStep(page);
    const button = page.getByTestId('wizard-continue-button');

    await expect(page.getByTestId('step-cards-2')).toBeVisible();
    await expect(button).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toHaveText('Choose type of work.');
    await page.locator(firstOption('[data-testid="radiogroup-workType"]')).first().click();
    await expect(button).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toHaveText('Choose level.');
    await page.locator(firstOption('[data-testid="radiogroup-level"]')).first().click();
    await expect(button).toBeEnabled();
    await continueStep(page);

    await expect(page.getByTestId('step-cards-3')).toBeVisible();
    await expect(button).toBeDisabled();
    await page.getByTestId('wizard-back-button').click();
    await expect(page.getByTestId('step-cards-2')).toBeVisible();
    await expect(page.locator(firstOption('[data-testid="radiogroup-workType"]')).first()).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator(firstOption('[data-testid="radiogroup-level"]')).first()).toHaveAttribute('aria-checked', 'true');

    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-location"]')).first().click();
    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-speed"]')).first().click();
    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-hours"]')).first().click();
    await continueStep(page);

    await expect(page.getByTestId('step-cards-6')).toBeVisible();
    await expect(button).toBeDisabled();
    await page.locator(firstOption('[data-testid="radiogroup-situation"]')).first().click();
    await expect(button).toBeDisabled();
    await expect(page.getByTestId('step-validation-message')).toHaveText('Choose how long is it needed.');
    await page.locator(firstOption('[data-testid="radiogroup-duration"]')).first().click();
    await expect(button).toBeEnabled();
    await continueStep(page);
    await expect(page.getByTestId('step-cards-7')).toBeVisible();
  });

  test('W6: Autosave persists step and answers; refresh resumes', async ({ context, page }) => {
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const workType = catalog.body.workTypes[0];
    const level = catalog.body.levels[0];
    const id = await openWizard(context, page, token);
    draftIds.push(id);

    await pickRole(page);
    await page.getByTestId('need-text-input').fill('Coverage for the trade show');
    await page.getByTestId('count-card-2-to-5').click();
    await page.getByTestId('exact-resources-input').fill('3');
    await page.getByTestId('preferred-route-not-sure').click();
    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-workType"]')).first().click();
    await page.locator(firstOption('[data-testid="radiogroup-level"]')).first().click();
    await waitForSaved(page);

    await page.reload();
    await expect(page.getByTestId('step-cards-2')).toBeVisible();
    await expect(page.locator(`[data-testid="option-card-workType-${workType.code}"]`)).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator(`[data-testid="option-card-level-${level.id}"]`)).toHaveAttribute('aria-checked', 'true');

    const header = runSqlQuery<Array<{ wizard_step: number; job_title: string; number_of_positions: number }>>(
      'SELECT wizard_step, job_title, number_of_positions FROM requisition.tbl_Requisitions WHERE requisition_id = @0',
      [id],
    );
    expect(header[0].wizard_step).toBe(2);
    expect(header[0].job_title).toBe('ZZ_E2E Business Developer');
    expect(header[0].number_of_positions).toBe(3);

    const line = runSqlQuery<Array<Record<string, unknown>>>(
      `SELECT designation_id, category_id, work_type_code FROM requisition.tbl_Requisition_Lines
       WHERE requisition_id = @0`,
      [id],
    );
    expect(line).toHaveLength(1);
    expect(line[0].designation_id).not.toBeNull();
    expect(line[0].category_id).toBe(level.id);
    expect(line[0].work_type_code).toBe(workType.code);
  });

  test('W7: Changing an answer replaces the stored value', async ({ context, page }) => {
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const second = catalog.body.workTypes[1];
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await pickRole(page);
    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-workType"]')).first().click();
    await page.getByTestId(`option-card-workType-${second.code}`).click();
    await page.locator(firstOption('[data-testid="radiogroup-level"]')).first().click();
    await waitForSaved(page);

    const lines = runSqlQuery<Array<{ work_type_code: string }>>(
      'SELECT work_type_code FROM requisition.tbl_Requisition_Lines WHERE requisition_id = @0',
      [id],
    );
    expect(lines).toHaveLength(1);
    expect(lines[0].work_type_code).toBe(second.code);
    await expect(page.getByTestId(`option-card-workType-${second.code}`)).toHaveAttribute('aria-checked', 'true');
  });

  test('W8: Deactivated option is marked, listed in Review, and blocks advice', async ({ context, page }) => {
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const speed = catalog.body.speeds.find((option) => option.code === 'ZZ_E2E_ON');
    if (!speed) throw new Error('ZZ_E2E_ON speed fixture is missing');
    const id = await openWizard(context, page, token);
    draftIds.push(id);

    try {
      await completeToReview(page, catalog, { speed: 'ZZ_E2E_ON' });
      await waitForSaved(page);

      runSqlQuery('UPDATE masters.tbl_Request_Speed SET is_active = 0 WHERE speed_code = @0', ['ZZ_E2E_ON']);
      await page.reload();
      await expect(page.getByTestId('step-review-container')).toBeVisible();
      await expect(page.getByTestId('summary-card-speed')).toContainText('no longer available');
      await expect(page.getByTestId('get-advice-button')).toBeDisabled();

      await page.getByTestId('edit-step-2').click();
      await expect(page.getByTestId('step-cards-2')).toBeVisible();
      await expect(page.getByTestId('unavailable-badge')).toBeVisible();
      await expect(page.getByTestId('unavailable-note-speed')).toBeVisible();
      await expect(page.getByTestId('wizard-continue-button')).toBeDisabled();
    } finally {
      runSqlQuery('UPDATE masters.tbl_Request_Speed SET is_active = 1 WHERE speed_code = @0', ['ZZ_E2E_ON']);
    }
  });

  test('W9: Review shows the server brief and every Edit returns to its step and back', async ({ context, page }) => {
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await completeToReview(page, catalog);

    const saved = await backend<DraftPage & { briefText: string }>(`/requisition/requests/${id}`, token);
    await expect(page.getByTestId('brief-text-display')).toHaveText(saved.body.briefText);

    for (const step of [2, 3]) {
      await page.getByTestId(`edit-step-${step}`).click();
      if (step === 2) {
        await expect(page.getByTestId('step-cards-2')).toBeVisible();
      } else {
        await expect(page.getByTestId('step-budget-container')).toBeVisible();
      }
      await expect(page.getByText('Editing from Review')).toBeVisible();
      await page.getByTestId('wizard-back-button').click();
      await expect(page.getByTestId('step-review-container')).toBeVisible();
    }

    await page.getByTestId('edit-brief-link').click();
    await expect(page.getByTestId('step-need-container')).toBeVisible();
    await page.getByTestId('wizard-back-button').click();
    await expect(page.getByTestId('step-review-container')).toBeVisible();
  });

  test('W10: Suggested answers are held in the browser until confirmed', async ({ context, page }) => {
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const id = await openWizard(context, page, token);
    draftIds.push(id);

    await pickRole(page);
    await page.getByTestId('need-text-input').fill(
      'A trade show has brought in a wave of new leads and we need 3 developers to follow them up from next week for about three months',
    );
    await expect(page.getByTestId('suggestions-pill')).toBeVisible({ timeout: 30000 });
    await page.getByTestId('suggestions-pill').click();
    await expect(page.getByTestId('suggestions-panel')).toBeVisible();
    await expect(page.getByTestId('suggestion-item-situation')).toContainText('Surge or peak');
    await expect(page.getByTestId('suggestion-item-speed')).toContainText('Within days');
    await expect(page.getByTestId('suggestion-item-duration')).toContainText('1 to 3 months');
    await expect(page.getByTestId('suggestion-item-workType')).toHaveCount(0);
    await expect(page.getByTestId('suggestion-item-hours')).toHaveCount(0);
    await expect(page.getByTestId('suggestion-item-costBasis')).toHaveCount(0);

    await expect(page.getByTestId('count-card-2-to-5')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('exact-resources-input')).toHaveValue('3');
    await expect(page.getByTestId('count-card-2-to-5')).toContainText('Suggested from your description');

    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-workType"]')).first().click();
    await page.locator(firstOption('[data-testid="radiogroup-level"]')).first().click();
    await continueStep(page);
    await page.locator(firstOption('[data-testid="radiogroup-location"]')).first().click();
    await continueStep(page);
    await expect(page.getByTestId('step-cards-4')).toBeVisible();
    await expect(page.getByTestId('option-card-speed-WITHIN_DAYS')).toContainText('Suggested from your description');
    await expect(page.getByTestId('option-card-speed-WITHIN_DAYS')).toHaveAttribute('aria-checked', 'true');

    await expect(page.getByTestId('autosave-indicator')).toContainText('Saved', { timeout: 20000 });
    const unconfirmed = runSqlQuery<Array<{ speed_code: string | null; duration_code: string | null }>>(
      'SELECT speed_code, duration_code FROM requisition.tbl_Requisition_Lines WHERE requisition_id = @0',
      [id],
    );
    expect(unconfirmed[0].speed_code).toBeNull();
    expect(unconfirmed[0].duration_code).toBeNull();

    await page.getByTestId('option-card-speed-WITHIN_DAYS').click();
    await waitForSaved(page);
    const confirmed = runSqlQuery<Array<{ speed_code: string | null }>>(
      'SELECT speed_code FROM requisition.tbl_Requisition_Lines WHERE requisition_id = @0',
      [id],
    );
    expect(confirmed[0].speed_code).toBe('WITHIN_DAYS');

    await page.getByTestId('option-card-speed-WITHIN_DAYS').click();
    await expect(page.locator('[data-testid="question-group-speed"] [data-testid="suggested-badge"]')).toHaveCount(0);
    await expect(page.getByTestId('autosave-indicator')).toContainText('Saved', { timeout: 20000 });
  });

  test('W11: Cards are keyboard operable, 44 px and never hover-only', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    await pickRole(page);
    await continueStep(page);
    await expect(page.getByTestId('step-cards-2')).toBeVisible();

    const radios = page.locator('[data-testid="radiogroup-workType"] [role="radio"]');
    await radios.first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(2)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(radios.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');

    const counts = await page.locator('[role="radio"]').evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    );
    expect(counts.length).toBeGreaterThan(0);
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(44);

    const firstLevel = page.locator('[data-testid="radiogroup-level"] [role="radio"]').first();
    expect((await firstLevel.innerText()).split('\n').length).toBeGreaterThan(1);

    for (const id of ['wizard-back-button', 'wizard-continue-button']) {
      const box = await page.getByTestId(id).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test('W12: 390 px shows a progress bar and never scrolls sideways', async ({ context, page }) => {
    await context.addCookies([
      { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
      { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
    ]);
    await page.setViewportSize({ width: 390, height: 844 });
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const id = await openWizard(context, page, token);
    draftIds.push(id);

    await expect(page.getByRole('progressbar', { name: /step 1 of 8/i })).toBeVisible();
    const assertNoScroll = async () => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    };
    await assertNoScroll();

    await pickRole(page);
    await continueStep(page);
    await assertNoScroll();
    for (const step of [2, 3, 4, 5, 6, 7]) {
      await expect(page.getByTestId(`step-cards-${step}`)).toBeVisible();
      await assertNoScroll();
      await page.locator(`[data-testid^="radiogroup-"] [role="radio"]`).first().click();
      if (step === 2) {
        await page.locator('[data-testid="radiogroup-level"] [role="radio"]').first().click();
      }
      if (step === 6) {
        await page.locator('[data-testid="radiogroup-duration"] [role="radio"]').first().click();
      }
      await continueStep(page);
    }
    await expect(page.getByTestId('step-review-container')).toBeVisible();
    await assertNoScroll();
    await expect(page.getByRole('progressbar', { name: /step 8 of 8/i })).toBeVisible();
    void catalog;
  });

  test('W13: Role search filters, needs a real designation, and copies the title', async ({ context, page }) => {
    const id = await openWizard(context, page, token);
    draftIds.push(id);
    const search = page.getByTestId('role-search-input');
    await search.fill(ROLE_QUERY);
    await expect(page.getByTestId('role-option').first()).toBeVisible();
    const names = await page.getByTestId('role-option').allInnerTexts();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toContain(ROLE_QUERY);
    expect(names.length).toBeLessThanOrEqual(50);

    await search.fill('zzzz-no-such-role');
    await expect(page.getByTestId('role-empty')).toHaveText('No role matches. Ask HR to add it.');
    await search.press('Enter');
    await expect(page.getByTestId('designation-chip')).toHaveCount(0);
    await expect(page.getByTestId('wizard-continue-button')).toBeDisabled();

    await search.fill(ROLE_QUERY);
    await page.getByTestId('role-option').first().click();
    await waitForSaved(page);
    const header = runSqlQuery<Array<{ job_title: string }>>(
      'SELECT job_title FROM requisition.tbl_Requisitions WHERE requisition_id = @0',
      [id],
    );
    expect(header[0].job_title).toBe('ZZ_E2E Business Developer');
  });

  test('W14: Inactive master rows are not offered and are rejected', async ({ context, page }) => {
    const catalog = await backend<Catalog>('/requisition/request-catalog', token);
    const id = await openWizard(context, page, token);
    draftIds.push(id);

    await pickRole(page);
    await continueStep(page);
    await expect(page.getByTestId('option-card-speed-ZZ_E2E_OFF')).toHaveCount(0);
    await expect(page.getByTestId('option-card-workType-ZZ_E2E_OFF')).toHaveCount(0);
    await expect(page.getByTestId('option-card-level-ZZ_E2E_RF_RET')).toHaveCount(0);
    await expect(page.getByTestId('option-card-area-ZZ_E2E_RF_CLOSED')).toHaveCount(0);
    await page.locator(firstOption('[data-testid="radiogroup-workType"]')).first().click();
    await page.locator(firstOption('[data-testid="radiogroup-level"]')).first().click();
    await continueStep(page);
    await expect(page.getByTestId('option-card-location-ZZ_E2E_RCL')).toHaveCount(0);
    await page.locator(firstOption('[data-testid="radiogroup-location"]')).first().click();
    await continueStep(page);
    await expect(page.getByTestId('option-card-speed-ZZ_E2E_OFF')).toHaveCount(0);
    await expect(page.getByTestId('option-card-speed-ZZ_E2E_ON')).toHaveCount(1);

    await waitForSaved(page);
    const pageState = await backend<DraftPage>(`/requisition/requests/${id}`, token);
    const rejected = await backend<{ error?: { code?: string } }>(
      `/requisition/requests/${id}/draft`,
      token,
      {
        method: 'PUT',
        body: {
          version: pageState.body.version,
          wizardStep: 4,
          answers: { speedCode: 'ZZ_E2E_OFF' },
        },
      },
    );
    expect(rejected.status).toBe(422);
    expect(rejected.body.error?.code).toBe('OPTION_NOT_AVAILABLE');
    void catalog;
  });

  test('U1: Route explorer facts equal the database and follow a rename', async ({ context, page }) => {
    await context.addCookies([
      { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
      { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
    ]);
    const rows = runSqlQuery<
      Array<{
        route_code: string;
        route_name: string;
        funding_class: string;
        start_text: string;
        cost_model: string;
        commitment_text: string;
      }>
    >(
      `SELECT route_code, route_name, funding_class, start_text, cost_model, commitment_text
       FROM masters.tbl_Contract_Routes WHERE is_active = 1 ORDER BY display_order ASC`,
    );
    expect(rows).toHaveLength(7);

    await page.goto('/app/requests/routes');
    await expect(page.getByTestId('route-cards-grid')).toBeVisible();
    for (const row of rows) {
      await expect(page.getByTestId(`route-code-${row.route_code}`)).toHaveText(row.route_code);
      await expect(page.getByTestId(`route-name-${row.route_code}`)).toHaveText(row.route_name);
      await expect(page.getByTestId(`route-funding-${row.route_code}`)).toHaveText(row.funding_class);
      await expect(page.getByTestId(`route-start-${row.route_code}`)).toHaveText(String(row.start_text ?? ''));
      await expect(page.getByTestId(`route-cost-${row.route_code}`)).toHaveText(String(row.cost_model ?? ''));
      await expect(page.getByTestId(`route-commitment-${row.route_code}`)).toHaveText(
        String(row.commitment_text ?? ''),
      );
    }

    const original = rows.find((row) => row.route_code === 'X');
    if (!original) throw new Error('Route X is missing');
    try {
      runSqlQuery('UPDATE masters.tbl_Contract_Routes SET route_name = @1 WHERE route_code = @0', [
        'X',
        'ZZ_E2E Renamed Route',
      ]);
      await page.reload();
      await expect(page.getByTestId('route-name-X')).toHaveText('ZZ_E2E Renamed Route');
    } finally {
      runSqlQuery('UPDATE masters.tbl_Contract_Routes SET route_name = @1 WHERE route_code = @0', [
        'X',
        original.route_name,
      ]);
    }
    await page.reload();
    await expect(page.getByTestId('route-name-X')).toHaveText(original.route_name);
  });
});
