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
export const CAPTURE_DIR = path.resolve(
  __dirname,
  process.env.E2E_CAPTURE_DIR || '../.test-output/advice-captures',
);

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
  const designation = roles.body.find(role => role.code === 'ZZ_E2E_RF_BD') ?? roles.body[0];
  if (!designation) throw new Error('No designation fixture available.');

  const answers = {
    categoryId: catalog.body.levels[0].id,
    deploymentId: catalog.body.locations[0].id,
    jobFamilyId: catalog.body.areas?.[0]?.id ?? catalog.body.workTypes[0].id,
    workTypeCode: catalog.body.workTypes[0].code,
    speedCode: catalog.body.speeds[0].code,
    hoursCode: catalog.body.hours[0].code,
    situationCode: catalog.body.situations[0].code,
    durationCode: catalog.body.durations[0].code,
    costBasisCode: catalog.body.costBases[0].code,
  };

  const saved = await backend<{ version: number }>(`/requisition/requests/${id}/draft`, token, {
    method: 'PUT',
    body: {
      version: created.body.version,
      wizardStep: 8,
      designationId: designation.id,
      needText: options.need,
      resources: 1,
      preferredRouteCode: options.preferredRoute,
      answers,
    },
  });
  return { id, version: saved.body.version, designationId: designation.id };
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
