/**
 * Shared helpers for the request-flow UI tests. Test code only.
 */
import { BrowserContext, Page, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

export function loadEnvFile(envPath: string) {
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

export const API_PORT = Number(process.env.E2E_API_PORT || 4100);
export const BACKEND = `http://127.0.0.1:${API_PORT}/api/v1`;
export const COOKIE_HOST = new URL(BACKEND).hostname;
export const CAPTURE_DIR = process.env.E2E_CAPTURE_DIR
  ? path.resolve(process.env.E2E_CAPTURE_DIR)
  : [
      path.resolve(process.cwd(), '../oms-backend/.test-output/advice-captures'),
      path.resolve(__dirname, '../../oms-backend/.test-output/advice-captures'),
      path.resolve(__dirname, '../.test-output/advice-captures'),
    ].find(p => fs.existsSync(p)) || path.resolve(__dirname, '../.test-output/advice-captures');

export interface Catalog {
  workTypes: Array<{ code?: string; id?: string; name: string }>;
  levels: Array<{ code?: string; id?: string; name: string }>;
  locations: Array<{ code?: string; id?: string; name: string }>;
  speeds: Array<{ code?: string; id?: string; name: string }>;
  hours: Array<{ code?: string; id?: string; name: string }>;
  situations: Array<{ code?: string; id?: string; name: string }>;
  durations: Array<{ code?: string; id?: string; name: string }>;
  costBases: Array<{ code?: string; id?: string; name: string }>;
  areas?: Array<{ code?: string; id?: string; name: string }>;
  limits: { maxResources: number; maxNeedLength: number };
}

export async function loginToken(username?: string, password?: string): Promise<string> {
  const user = username ?? process.env.E2E_PERSONA_USER;
  const pass = password ?? process.env.E2E_PERSONA_PASSWORD;
  if (!user || !pass) throw new Error('Set E2E_PERSONA_USER and E2E_PERSONA_PASSWORD.');
  const response = await fetch(`${BACKEND}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user, password: pass, confirmRevokeOldest: true }),
  });
  if (!response.ok) throw new Error(`Login failed: ${response.status}`);
  const body = (await response.json()) as { data?: { accessToken?: string } };
  const token = body.data?.accessToken;
  if (!token) throw new Error('No access token');
  return token;
}

export async function backend<T>(
  endpoint: string,
  token: string,
  init: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<{ status: number; body: T }> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(`${BACKEND}${endpoint}`, {
        method: init.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(init.headers || {}),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
      });
      if (response.status >= 500 && attempt === 1) {
        await new Promise((res) => setTimeout(res, 500));
        continue;
      }
      const payload: unknown = await response.json().catch(() => null);
      const unwrapped =
        payload && typeof payload === 'object' && 'data' in payload
          ? (payload as { data: unknown }).data
          : payload;
      return { status: response.status, body: unwrapped as T };
    } catch (err) {
      if (attempt === 1) {
        await new Promise((res) => setTimeout(res, 500));
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Failed to fetch ${endpoint} after retry`);
}

export async function openWizard(context: BrowserContext, page: Page, token: string) {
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

export async function pickRole(page: Page, name = 'ZZ_E2E Business Developer') {
  await page.getByTestId('role-search-input').fill('ZZ_E2E');
  const option = page.getByTestId('role-option').filter({ hasText: name }).first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(page.getByTestId('designation-chip-name')).toHaveText(name);
}

export async function waitForSaved(page: Page) {
  await expect(page.getByTestId('autosave-indicator')).toContainText('Saved', { timeout: 45000 });
}

export async function continueStep(page: Page) {
  const button = page.getByTestId('wizard-continue-button');
  await expect(button).toBeEnabled();
  await button.click();
}

/**
 * Completes steps 2 to 7 with the first option of each list.
 */
export async function completeAnswers(page: Page) {
  await continueStep(page);
  await expect(page.getByTestId('step-cards-2')).toBeVisible();
  await page.locator('[data-testid="radiogroup-workType"] [role="radio"]').first().click();
  await page.locator('[data-testid="radiogroup-level"] [role="radio"]').first().click();
  await continueStep(page);
  await expect(page.getByTestId('step-cards-3')).toBeVisible();
  await page.locator('[data-testid="radiogroup-location"] [role="radio"]').first().click();
  await continueStep(page);
  await expect(page.getByTestId('step-cards-4')).toBeVisible();
  await page.locator('[data-testid="radiogroup-speed"] [role="radio"]').first().click();
  await continueStep(page);
  await expect(page.getByTestId('step-cards-5')).toBeVisible();
  await page.locator('[data-testid="radiogroup-hours"] [role="radio"]').first().click();
  await continueStep(page);
  await expect(page.getByTestId('step-cards-6')).toBeVisible();
  await page.locator('[data-testid="radiogroup-situation"] [role="radio"]').first().click();
  await page.locator('[data-testid="radiogroup-duration"] [role="radio"]').first().click();
  await continueStep(page);
  await expect(page.getByTestId('step-cards-7')).toBeVisible();
  await page.locator('[data-testid="radiogroup-costBasis"] [role="radio"]').first().click();
  await continueStep(page);
  await expect(page.getByTestId('step-review-container')).toBeVisible();
  await expect(page.getByTestId('brief-text-display')).not.toBeEmpty({ timeout: 60000 });
}

export interface CreatedAdviceDraft {
  id: string;
  version: number;
  designationId: string;
}

/**
 * Creates a complete draft over HTTP, without the wizard's autosave queue.
 */
export async function createAdviceDraft(
  token: string,
  options: { need: string; preferredRoute: string | null },
): Promise<CreatedAdviceDraft> {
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
  const rolesList = Array.isArray(roles.body) ? roles.body : (roles.body as any)?.items ?? (roles.body as any)?.data ?? [];
  const designation = rolesList.find((role: any) => role.code === 'ZZ_E2E_RF_BD') ?? rolesList[0];
  if (!designation) throw new Error('No designation fixture available.');

  const level = catalog.body.levels.find(l => l.code === 'ZZ_E2E_RF_PRO') ?? catalog.body.levels[0];
  const location = catalog.body.locations.find(l => l.code === 'ZZ_E2E_RON') ?? catalog.body.locations[0];

  const answers = {
    categoryId: level.id,
    deploymentId: location.id,
    jobFamilyId: catalog.body.areas?.[0]?.id ?? catalog.body.workTypes[0].id,
    workTypeCode: catalog.body.workTypes[0].code,
    speedCode: catalog.body.speeds[0]?.code ?? 'ZZ_E2E_ON',
    hoursCode: catalog.body.hours[0]?.code ?? 'ZZ_E2E_ON',
    situationCode: catalog.body.situations[0]?.code ?? 'ZZ_E2E_ON',
    durationCode: 'M1_3',
    costBasisCode: catalog.body.costBases[0]?.code ?? 'ZZ_E2E_ON',
  };

  const currentReq = await backend<{ version: number }>(`/requisition/requests/${id}`, token);
  const currentVersion = currentReq.body?.version ?? created.body.version;

  const saved = await backend<{ version: number }>(`/requisition/requests/${id}/draft`, token, {
    method: 'PUT',
    body: {
      version: currentVersion,
      wizardStep: 4,
      designationId: designation.id,
      needText: options.need,
      resources: 1,
      preferredRouteCode: options.preferredRoute,
      answers,
    },
  });

  if (saved.status !== 200) {
    console.error('STEP 1 & 2 SAVE FAILED:', saved.status, JSON.stringify(saved.body));
  }

  const afterSave = await backend<{ version: number }>(`/requisition/requests/${id}`, token);
  let latestVersion = afterSave.body?.version ?? saved.body?.version ?? currentVersion;
  const budgetOpt = await backend<{
    months: number;
    grades: Array<{ gradeId: string; maxSalaryMinor: number }>;
    lines: Array<{ budgetLineId: string; code: string; ownerName: string | null; availableMinor: number }>;
  }>(`/requisition/requests/${id}/budget-options`, token);

  const grade = budgetOpt.body?.grades?.[0];
  if (!grade) throw new Error('Advice fixture has no eligible grade.');
  const months = budgetOpt.body.months || 3;
  const amountMinor = grade.maxSalaryMinor * months;
  const line = budgetOpt.body.lines?.find(
    (candidate) => candidate.ownerName && candidate.availableMinor >= amountMinor,
  );
  const budgetSaved = await backend<{ version: number }>(`/requisition/requests/${id}/draft`, token, {
    method: 'PUT',
    body: {
      version: latestVersion,
      budget: {
        fundingType: line ? 'BUDGETED' : 'UNBUDGETED',
        grades: [{ gradeId: grade.gradeId, resources: 1 }],
        selectedBudgetLineId: line?.budgetLineId ?? null,
        additionalBudgetReason: line ? null : 'Operational necessity for trade show and project deliverables.',
      },
    },
  });
  if (budgetSaved.status !== 200) throw new Error(`Could not save advice fixture budget (${budgetSaved.status}).`);
  latestVersion = budgetSaved.body.version;

  return { id, version: latestVersion, designationId: designation.id };
}

export async function openAdvicePage(
  context: BrowserContext,
  page: Page,
  token: string,
  draft: CreatedAdviceDraft,
) {
  await context.addCookies([
    { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
    { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
  ]);
  await context.addInitScript((value) => {
    localStorage.setItem('oms_token', value);
    (window as unknown as { devBypass: string }).devBypass = '1';
  }, token);
  await page.goto(`/app/requests/${draft.id}/advice?draft=${draft.version}`);
  await page.getByTestId('get-advice-button').click({ timeout: 60000 });
}

export async function openRequestPage(
  context: BrowserContext,
  page: Page,
  token: string,
  requestId: string,
) {
  await context.addCookies([
    { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
    { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
  ]);
  await context.addInitScript((value) => {
    localStorage.setItem('oms_token', value);
    (window as unknown as { devBypass: string }).devBypass = '1';
  }, token);
  await page.goto(`/app/requests/${requestId}`);
}

export async function createDraftWithNeed(
  page: Page,
  options: { need: string; preferredRoute?: string | null },
): Promise<string> {
  const match = page.url().match(/\/app\/requests\/([^/]+)\/edit/);
  if (!match) throw new Error(`No draft id in ${page.url()}`);
  const id = match[1];

  await pickRole(page);
  await waitForSaved(page);
  await page.getByTestId('need-text-input').fill(options.need);
  await waitForSaved(page);
  const preferred = options.preferredRoute === undefined ? null : options.preferredRoute;
  await page
    .getByTestId(preferred ? `preferred-route-${preferred}` : 'preferred-route-not-sure')
    .click();
  await waitForSaved(page);
  await completeAnswers(page);
  await waitForSaved(page);
  return id;
}
