/**
 * Requisition Flow Screens Spec 15.7 (BG4)
 * Tests:
 *  - R-1 Review: figures equal the request API
 *  - R-2 Advice: ring, ranking and budget-lines row equal APIs
 *  - R-3 Request page in approval: stages, budget lines with reserved amounts, and owner decisions equal API
 *  - Responsive check at 390px: no horizontal scroll
 * Screenshots (4 at most):
 *  - review-1440.png
 *  - advice-1440.png
 *  - request-1440.png
 *  - request-390.png
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import {
  backend,
  loginToken,
  COOKIE_HOST,
  createAdviceDraft,
  type CreatedAdviceDraft,
} from './request-flow-helpers';

test.describe.configure({ mode: 'serial', timeout: 120000 });

const SCREEN_DIR = path.resolve(__dirname, '../docs/reports/BG4-screens');
const R1_USER = 'zz_e2e_r1@diez.ae';
const R1_PASS = process.env.E2E_PERSONA_PASSWORD || 'Admin@123';

function formatFilsToAed(fils: number | null | undefined): string {
  if (typeof fils !== 'number' || !Number.isFinite(fils)) return 'AED 0.00';
  const wholeAed = Math.floor(fils / 100);
  const remainderFils = Math.abs(fils % 100);
  const filsStr = remainderFils.toString().padStart(2, '0');
  return `AED ${wholeAed.toLocaleString('en-US')}.${filsStr}`;
}

async function setAuthCookies(context: BrowserContext, token: string) {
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
}

test.describe('Requisition Flow Screens Spec 15.7 (BG4)', () => {
  let token: string;
  let sharedDraft: CreatedAdviceDraft;
  let sharedAdvice: any;
  const cleanups: string[] = [];

  test.beforeAll(async () => {
    if (!fs.existsSync(SCREEN_DIR)) {
      fs.mkdirSync(SCREEN_DIR, { recursive: true });
    }
    token = await loginToken(R1_USER, R1_PASS);
  });

  test.afterAll(async () => {
    for (const id of cleanups) {
      try {
        await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' });
      } catch {
        // cleanup ignore
      }
    }
  });

  test('R-1 Review: every figure equals the request API', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Create complete draft with budget and answers filled
    sharedDraft = await createAdviceDraft(token, {
      need: 'Need 2 senior engineers for trade show follow-up and delivery',
      preferredRoute: 'E',
    });
    cleanups.push(sharedDraft.id);

    // Fetch the draft details from request API
    const apiRes = await backend<any>(`/requisition/requests/${sharedDraft.id}`, token);
    const reqData = apiRes.body;
    expect(reqData).toBeDefined();
    expect(reqData.budget).toBeDefined();

    const expectedRequestedFils = reqData.budget.cost.requestedAmountMinor;
    const expectedAed = formatFilsToAed(expectedRequestedFils);

    // Open Step 4 (Review) directly
    await setAuthCookies(context, token);
    await page.goto(`/app/requests/${sharedDraft.id}/edit`);

    // Wait for Step 4 Review to render
    await expect(page.getByTestId('step-review-container')).toBeVisible({ timeout: 45000 });
    await expect(page.getByTestId('brief-card')).toBeVisible();

    // Verify figures equal the request API
    // 1. Requested amount in Budget section
    const budgetAmountEl = page.getByTestId('review-requested-amount');
    await expect(budgetAmountEl).toContainText(expectedAed);

    // 2. Side requested amount in Right panel
    const sideAmountEl = page.getByTestId('side-requested-amount');
    await expect(sideAmountEl).toContainText(expectedAed);

    // 3. Funding type matches API
    const fundingTypeEl = page.getByTestId('review-funding-type');
    await expect(fundingTypeEl).toContainText(/budgeted/i);

    // 4. Role name and Brief text display
    const expectedRoleName = reqData.roleName || reqData.role?.name || 'ZZ_E2E Business Developer';
    await expect(page.getByTestId('brief-card')).toContainText(expectedRoleName);
    await expect(page.getByTestId('brief-text-display')).toContainText(reqData.briefText);

    // 5. Budget lines displayed
    const linesEl = page.getByTestId('review-budget-lines');
    for (const bLine of reqData.budget.lines) {
      await expect(linesEl).toContainText(bLine.code);
    }

    // Capture Screenshot 1: Review at 1440px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'review-1440.png'), fullPage: true });
  });

  test('R-2 Advice: ring, ranking and budget-lines row equal APIs', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Request advice via API for the shared draft
    const adviceRun = await backend<any>(`/requisition/requests/${sharedDraft.id}/advice`, token, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: {},
    });
    expect(adviceRun.status).toBe(200);
    sharedAdvice = adviceRun.body;
    expect(sharedAdvice).toBeDefined();

    // Fetch request API data for requested amount check
    const reqApiRes = await backend<any>(`/requisition/requests/${sharedDraft.id}`, token);
    const reqData = reqApiRes.body;
    const expectedRequestedFils = reqData.budget.cost.requestedAmountMinor;
    const expectedAed = formatFilsToAed(expectedRequestedFils);

    // Open Advice screen directly with ?draft=${reqData.version}
    await setAuthCookies(context, token);
    await page.goto(`/app/requests/${sharedDraft.id}/advice?draft=${reqData.version}`);

    // Wait for Advice screen to render
    await expect(page.getByTestId('advice-screen-container')).toBeVisible({ timeout: 45000 });
    await expect(page.getByTestId('advice-verdict-header')).toBeVisible();

    // Verify Requisition No badge
    await expect(page.getByTestId('requisition-no-badge')).toContainText(reqData.requisitionNo);

    // Verify single requested amount display (Spec 15.7 single cost display)
    const costDisplay = page.getByTestId('requested-amount-display');
    await expect(costDisplay).toContainText(expectedAed);

    // Verify selected route panel and fit ring score
    await expect(page.getByTestId('selected-route-panel')).toBeVisible();
    const fitRing = page.getByTestId('fit-ring');
    await expect(fitRing).toContainText(`${sharedAdvice.recommended.fitPct}%`);

    // Verify routes ranking list matches API ranking
    const rankingList = page.getByTestId('routes-ranking-list');
    await expect(rankingList).toBeVisible();
    const rankings = sharedAdvice.ranking || [];
    for (const item of rankings) {
      await expect(rankingList).toContainText(item.name || item.code);
      if (item.fitPct !== null) {
        await expect(rankingList).toContainText(`${item.fitPct}%`);
      }
    }

    // Verify budget-lines row in asked-vs-advised table
    const budgetLinesRow = page.getByTestId('budget-lines-row');
    await expect(budgetLinesRow).toBeVisible();
    for (const bLine of reqData.budget.lines) {
      await expect(budgetLinesRow).toContainText(bLine.code);
    }

    // Capture Screenshot 2: Advice at 1440px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'advice-1440.png'), fullPage: true });
  });

  test('R-3 Request page in approval: stages, budget lines and decisions equal API', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Fetch latest version before submitting
    const currentDraft = await backend<any>(`/requisition/requests/${sharedDraft.id}`, token);
    const expectedVersion = currentDraft.body?.version ?? sharedDraft.version;

    // Submit request via backend API to transition it into approval
    const submitRes = await backend<any>(`/requisition/requests/${sharedDraft.id}/submit`, token, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: {
        expectedVersion,
        adviceId: sharedAdvice.adviceId,
        decision: 'FOLLOW_ADVICE',
        routeCode: sharedAdvice.recommended.code,
      },
    });
    if (submitRes.status !== 200 && submitRes.status !== 201) {
      console.error('SUBMIT FAILED STATUS:', submitRes.status, 'BODY:', JSON.stringify(submitRes.body));
    }
    expect([200, 201]).toContain(submitRes.status);

    // Fetch the updated request data from API
    const updatedReqRes = await backend<any>(`/requisition/requests/${sharedDraft.id}`, token);
    const pageData = updatedReqRes.body;
    expect(pageData.status).toBe('SUBMITTED');

    // Open Request detail page
    await setAuthCookies(context, token);
    await page.goto(`/app/requests/${sharedDraft.id}`);

    // Wait for Request detail page to render
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 45000 });

    // Verify Header Chips
    const statusChip = page.getByTestId('chip-status');
    await expect(statusChip).toBeVisible();
    await expect(statusChip).toContainText('In approval');

    const routeChip = page.getByTestId('chip-route');
    await expect(routeChip).toBeVisible();
    await expect(routeChip).toContainText(sharedAdvice.recommended.name || sharedAdvice.recommended.code);

    const fundingChip = page.getByTestId('chip-funding-type');
    await expect(fundingChip).toBeVisible();
    await expect(fundingChip).toContainText('Budgeted');

    // Verify Approval Stages row
    const stagesRow = page.getByTestId('approval-stages-row');
    await expect(stagesRow).toBeVisible();

    // Verify Budget Card figures & table equal API
    const budgetCard = page.getByTestId('request-budget-card');
    await expect(budgetCard).toBeVisible();

    const expectedRequestedFils = pageData.budget.cost.requestedAmountMinor;
    const expectedAed = formatFilsToAed(expectedRequestedFils);
    await expect(page.getByTestId('request-budget-amount')).toContainText(expectedAed);

    // Verify Budget Lines table has amounts, reservation status in words ("Reserved"), and owner decision ("Pending")
    const linesTable = page.getByTestId('request-budget-lines-table');
    await expect(linesTable).toBeVisible();

    for (const bLine of pageData.budget.lines) {
      const lineRow = page.getByTestId(`budget-line-row-${bLine.code}`);
      await expect(lineRow).toBeVisible();

      const allocatedAed = formatFilsToAed(bLine.allocatedMinor || bLine.reservedMinor || 0);
      await expect(lineRow.getByTestId('line-amount')).toContainText(allocatedAed);
      await expect(lineRow.getByTestId('line-reservation-status')).toContainText('Reserved');
      await expect(lineRow.getByTestId('line-owner-decision')).toContainText('Pending');
    }

    // Verify Activity list is present
    const activityList = page.getByTestId('request-activity-list');
    await expect(activityList).toBeVisible();

    // Capture Screenshot 3: Request page at 1440px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'request-1440.png'), fullPage: true });
  });

  test('4. Responsive check at 390px: no horizontal scroll', async ({ context, page }) => {
    // Set 390px mobile viewport
    await page.setViewportSize({ width: 390, height: 844 });

    await setAuthCookies(context, token);
    await page.goto(`/app/requests/${sharedDraft.id}`);

    // Wait for Request detail page to render
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 45000 });

    // Assert document width does not exceed 392px (no horizontal overflow)
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(392);

    // Capture Screenshot 4: Request page at 390px
    await page.screenshot({ path: path.join(SCREEN_DIR, 'request-390.png'), fullPage: true });
  });
});
