/**
 * Revision 2 End-to-End Scenario Suite (BG5)
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md (Sections 15.1 - 15.8)
 *
 * Covers:
 *  1. One Playwright scenario through the real UI:
 *     - R1 starts request for fixture role 'ZZ_E2E Business Developer'
 *     - Types need text, sets 3 resources
 *     - Applies 2 suggestions from floating panel, dismisses 1
 *     - Completes Brain step (Step 2)
 *     - Budget step (Step 3): G1 x 2 and G2 x 1, two budget lines (80,000 and 37,000)
 *     - Review (Step 4), requests advice, picks Seasonal route (Route X), submits
 *     - Approval through real engine: LM -> Both line owners (BO1 & BO2) -> People team (H) -> Procurement (PRH)
 *     - Asserts database state at each step: grades, allocations, reserved amounts, reserve & lock txns, tasks, live & INITIATION
 *     - Second run: same request rejected by second owner (BO2); reservation released, zeroed, task completed
 *  2. Unbudgeted path over API: submit, Finance approves, nothing reserved
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as crypto from 'crypto';
import * as path from 'path';
import {
  backend,
  loginToken,
  COOKIE_HOST,
  loadEnvFile,
  type Catalog,
} from './request-flow-helpers';

// Explicitly ensure env vars are populated
loadEnvFile(path.resolve(__dirname, '../.env'));
loadEnvFile(path.resolve(__dirname, '../../oms-backend/.env'));

// Load backend mssql for direct high-speed db assertions
const sql = require(path.resolve(__dirname, '../../oms-backend/node_modules/mssql'));

test.describe.configure({ mode: 'serial', timeout: 300000 });

const PERSONA_PASSWORD = process.env.E2E_PERSONA_PASSWORD || 'Admin@123';
const R1_EMAIL = 'zz_e2e_r1@diez.ae';
const LM_EMAIL = 'zz_e2e_line_manager@diez.ae';
const BO1_EMAIL = 'zz_e2e_budget_owner@diez.ae';
const BO2_EMAIL = 'zz_e2e_budget_owner_two@diez.ae';
const HR_EMAIL = 'zz_e2e_hr_head@diez.ae';
const PRH_EMAIL = 'zz_e2e_procurement_head@diez.ae';
const FINH_EMAIL = 'zz_e2e_finance_head@diez.ae';

let dbPool: any = null;

async function queryDb<T = any>(queryText: string): Promise<T[]> {
  if (!dbPool) {
    dbPool = await sql.connect({
      server: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 1433),
      database: process.env.DB_DATABASE || 'DIEZ-BUILD-DB',
      user: process.env.DB_USERNAME || 'sa',
      password: process.env.DB_PASSWORD,
      options: { encrypt: true, trustServerCertificate: true },
    });
  }
  const result = await dbPool.request().query(queryText);
  return result.recordset as T[];
}

async function login(email: string): Promise<string> {
  return loginToken(email, PERSONA_PASSWORD);
}

async function openDraftInUI(context: BrowserContext, page: Page, token: string, draftId: string) {
  await context.clearCookies();
  await context.addCookies([
    { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
    { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
    { name: 'oms_access_token', value: token, url: 'http://127.0.0.1:3100' },
    { name: 'devBypass', value: '1', url: 'http://127.0.0.1:3100' },
  ]);
  await context.addInitScript((val) => {
    localStorage.clear();
    localStorage.setItem('oms_token', val);
    (window as unknown as { devBypass: string }).devBypass = '1';
  }, token);
  await page.goto(`/app/requests/${draftId}/edit`);
}

async function pickCode(page: Page, group: string, code: string, textFallback?: string) {
  const byId = page.locator(`[data-testid="radiogroup-${group}"] [data-testid="option-card-${group}-${code}"]`);
  if ((await byId.count()) > 0) {
    await byId.click();
    return;
  }
  const byText = page.locator(`[data-testid="radiogroup-${group}"] [role="radio"]`).filter({ hasText: code });
  if ((await byText.count()) > 0) {
    await byText.first().click();
    return;
  }
  if (textFallback) {
    const byFallback = page.locator(`[data-testid="radiogroup-${group}"] [role="radio"]`).filter({ hasText: textFallback });
    if ((await byFallback.count()) > 0) {
      await byFallback.first().click();
      return;
    }
  }
  await page.locator(`[data-testid="radiogroup-${group}"] [role="radio"]`).first().click();
}

async function findOpenTaskForUser(
  token: string,
  requestId: string,
): Promise<{ taskId: string; version: number; stepKey: string; instanceId: string } | null> {
  const inbox = await backend<any>('/approval/inbox?view=pending&pageSize=50', token);
  const items: any[] = inbox.body?.items ?? [];
  const wanted = requestId.toLowerCase();
  const match = items.find((item: any) => item.parent?.id?.toLowerCase() === wanted);
  if (!match) return null;

  const instance = await backend<any>(`/approval/instances/${match.instanceId}`, token);
  if (instance.status !== 200 || !instance.body?.myTask) return null;

  return {
    taskId: instance.body.myTask.taskId,
    version: instance.body.myTask.version,
    stepKey: match.stepKey,
    instanceId: match.instanceId,
  };
}

async function decideTask(
  token: string,
  task: { taskId: string; version: number },
  action: 'APPROVE' | 'REJECT',
  comment = 'BG5 Decision',
) {
  return backend<any>(
    `/approval/tasks/${task.taskId}/decision`,
    token,
    {
      method: 'POST',
      body: { action, expectedVersion: task.version, comment },
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    },
  );
}

test.describe('Revision 2 Comprehensive End-to-End Scenarios', () => {
  let r1Token: string;
  let lmToken: string;
  let bo1Token: string;
  let bo2Token: string;
  let hrToken: string;
  let prhToken: string;
  let finhToken: string;

  const createdRequestIds: string[] = [];

  test.beforeAll(async () => {
    console.log('[BG5] Logging in test personas...');
    r1Token = await login(R1_EMAIL);
    lmToken = await login(LM_EMAIL);
    bo1Token = await login(BO1_EMAIL);
    bo2Token = await login(BO2_EMAIL);
    hrToken = await login(HR_EMAIL);
    prhToken = await login(PRH_EMAIL);
    finhToken = await login(FINH_EMAIL);
    console.log('[BG5] All test personas authenticated.');
  });

  test.afterAll(async () => {
    console.log('[BG5] Cleaning up test requests:', createdRequestIds);
    for (const reqId of createdRequestIds) {
      try {
        await queryDb(`
          DELETE FROM budget.tbl_Budget_Transactions WHERE requisition_id = '${reqId}';
          DELETE FROM requisition.tbl_Requisition_Budget_Allocations WHERE requisition_id = '${reqId}';
          DELETE g FROM requisition.tbl_Requisition_Line_Grades g
          INNER JOIN requisition.tbl_Requisition_Lines l ON g.line_id = l.line_id
          WHERE l.requisition_id = '${reqId}';
          DELETE FROM approval.tbl_Tasks WHERE instance_id IN (
            SELECT instance_id FROM approval.tbl_Instances WHERE subject_id IN (
              SELECT line_id FROM requisition.tbl_Requisition_Lines WHERE requisition_id = '${reqId}'
            )
          );
          DELETE FROM approval.tbl_Instances WHERE subject_id IN (
            SELECT line_id FROM requisition.tbl_Requisition_Lines WHERE requisition_id = '${reqId}'
          );
          DELETE FROM requisition.tbl_Requisition_Lines WHERE requisition_id = '${reqId}';
          DELETE FROM requisition.tbl_Route_Advice_Scores WHERE advice_id IN (
            SELECT advice_id FROM requisition.tbl_Route_Advice WHERE requisition_id = '${reqId}'
          );
          DELETE FROM requisition.tbl_Route_Advice WHERE requisition_id = '${reqId}';
          ALTER TABLE requisition.tbl_Route_Choices DISABLE TRIGGER TR_Route_Choices_Append_Only;
          DELETE FROM requisition.tbl_Route_Choices WHERE requisition_id = '${reqId}';
          ALTER TABLE requisition.tbl_Route_Choices ENABLE TRIGGER TR_Route_Choices_Append_Only;
          DELETE FROM requisition.tbl_Requisitions WHERE requisition_id = '${reqId}';
        `);
      } catch (err) {
        console.warn('Cleanup error for request:', reqId, err);
      }
    }
    if (dbPool) {
      await dbPool.close();
    }
  });

  test('Item 1 Scenario A: Real UI click-through, G1x2 (80k) + G2x1 (37k), Seasonal Route, full approval chain to Live', async ({
    context,
    page,
  }) => {
    console.log('[BG5] Scenario A: Starting...');
    await page.setViewportSize({ width: 1440, height: 900 });

    // Step 1: Create draft and open in UI
    console.log('[BG5] Creating initial draft via API...');
    const initRes = await backend<any>('/requisition/requests', r1Token, { method: 'POST', body: {} });
    const requestId = initRes.body.id;
    createdRequestIds.push(requestId);
    console.log('[BG5] Draft created:', requestId);

    console.log('[BG5] Opening draft in UI...');
    await openDraftInUI(context, page, r1Token, requestId);
    await expect(page.getByTestId('step-need-container')).toBeVisible({ timeout: 60000 });
    console.log('[BG5] Step 1 Need container visible.');

    // Pick role: ZZ_E2E Business Developer
    await expect(page.getByTestId('role-search-input')).toBeVisible({ timeout: 30000 });
    await page.getByTestId('role-search-input').fill('ZZ_E2E');
    const roleOption = page.getByTestId('role-option').filter({ hasText: 'ZZ_E2E Business Developer' }).first();
    await expect(roleOption).toBeVisible({ timeout: 15000 });
    await roleOption.click();
    await expect(page.getByTestId('designation-chip-name')).toHaveText('ZZ_E2E Business Developer');
    console.log('[BG5] Role ZZ_E2E Business Developer selected.');

    // Type need text
    const needText =
      'A trade show has brought in a wave of new leads and we need 3 developers to follow them up from next week for about three months';
    await page.getByTestId('need-text-input').fill(needText);
    console.log('[BG5] Need text entered.');

    // Set resource count to 3
    const chip3 = page.getByRole('button', { name: '3', exact: true });
    if ((await chip3.count()) > 0) {
      await chip3.click();
    } else {
      await page.getByTestId('exact-resources-input').fill('3');
    }
    console.log('[BG5] Resources set to 3.');

    // Floating suggestions panel
    console.log('[BG5] Waiting for floating suggestions pill...');
    const pill = page.getByTestId('suggestions-pill');
    await expect(pill).toBeVisible({ timeout: 35000 });
    await pill.click();
    await expect(page.getByTestId('suggestions-panel')).toBeVisible();
    console.log('[BG5] Floating suggestions panel opened.');

    // Apply two suggestions: situation and speed
    const applyBtns = page.locator('[data-testid^="suggestion-apply-"]');
    await expect(applyBtns.first()).toBeVisible({ timeout: 10000 });
    await applyBtns.first().click();

    await expect(applyBtns.first()).toBeVisible({ timeout: 10000 });
    await applyBtns.first().click();

    // Dismiss one suggestion: duration
    const dismissBtns = page.locator('[data-testid^="suggestion-dismiss-"]');
    await expect(dismissBtns.first()).toBeVisible({ timeout: 10000 });
    await dismissBtns.first().click();

    // Close panel
    await page.getByTestId('suggestions-close').click();
    console.log('[BG5] 2 suggestions applied, 1 dismissed, panel closed.');

    // Advance to Step 2 ("Brain")
    const continueBtn = page.getByTestId('wizard-continue-button');
    await expect(continueBtn).toBeEnabled({ timeout: 15000 });
    await continueBtn.click();

    // Step 2: Answer remaining Brain questions
    console.log('[BG5] Step 2 Brain visible.');
    await expect(page.getByTestId('step-cards-2')).toBeVisible({ timeout: 20000 });

    // workType
    await page.locator('[data-testid="radiogroup-workType"] [role="radio"]').first().click();

    // level: select ZZ_E2E_RF_PRO
    await pickCode(page, 'level', 'ZZ_E2E_RF_PRO', 'ZZ_E2E_RF_PRO');

    // location: select ZZ_E2E_RON
    await pickCode(page, 'location', 'ZZ_E2E_RON', 'On-site');

    // hours
    await page.locator('[data-testid="radiogroup-hours"] [role="radio"]').first().click();

    // duration: select M1_3 (1 to 3 months)
    await pickCode(page, 'duration', 'M1_3', '1 to 3 months');
    console.log('[BG5] Step 2 Brain questions completed.');

    // Continue to Step 3 (Budget)
    await expect(continueBtn).toBeEnabled({ timeout: 15000 });
    await continueBtn.click();

    // Step 3: Budget Step
    console.log('[BG5] Step 3 Budget visible.');
    await expect(page.getByTestId('step-budget-container')).toBeVisible({ timeout: 20000 });

    // Part A: Grades (G1 x 2, G2 x 1)
    await page.getByTestId('grade-checkbox-ZZ_E2E_RG1').click();
    await page.getByTestId('grade-count-input-ZZ_E2E_RG1').fill('2');

    await page.getByTestId('grade-checkbox-ZZ_E2E_RG2').click();
    await page.getByTestId('grade-count-input-ZZ_E2E_RG2').fill('1');

    await expect(page.getByTestId('positions-allocated-count')).toContainText('3 of 3');
    console.log('[BG5] Step 3 Grades allocated: G1x2, G2x1.');

    // Part B: Funding Type & Lines
    await page.getByTestId('funding-type-card-BUDGETED').click();

    // Line 1: ZZ_E2E_RF_SEC_CAPEX -> 80,000 AED
    const line1Checkbox = page.getByTestId('line-checkbox-ZZ_E2E_RF_SEC_CAPEX');
    await expect(line1Checkbox).toBeVisible({ timeout: 15000 });
    await line1Checkbox.click();
    await page.getByTestId('line-allocation-input-ZZ_E2E_RF_SEC_CAPEX').fill('80000');

    // Line 2: ZZ_E2E_RF_SEC_OPEX_BO2 -> 37,000 AED
    const line2Checkbox = page.getByTestId('line-checkbox-ZZ_E2E_RF_SEC_OPEX_BO2');
    await expect(line2Checkbox).toBeVisible({ timeout: 15000 });
    await line2Checkbox.click();
    await page.getByTestId('line-allocation-input-ZZ_E2E_RF_SEC_OPEX_BO2').fill('37000');
    console.log('[BG5] Step 3 Lines allocated: 80,000 on Line 1, 37,000 on Line 2.');

    // Part C: Cost Basis
    await page.locator('[data-testid="radiogroup-costBasis"] [role="radio"]').first().click();

    // Continue to Step 4 (Review)
    await expect(continueBtn).toBeEnabled({ timeout: 15000 });
    await continueBtn.click();

    // Step 4: Review
    console.log('[BG5] Step 4 Review visible.');
    await expect(page.getByTestId('step-review-container')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('brief-text-display')).not.toBeEmpty({ timeout: 30000 });

    // Request Advice
    const getAdviceBtn = page.getByTestId('get-advice-button');
    await expect(getAdviceBtn).toBeEnabled({ timeout: 15000 });
    await getAdviceBtn.click();
    console.log('[BG5] Get advice requested.');

    // Advice Screen
    const goWithRouteBtn = page.getByTestId('go-with-route-button');
    await expect(goWithRouteBtn).toBeVisible({ timeout: 60000 });
    await expect(goWithRouteBtn).toBeEnabled({ timeout: 30000 });
    await goWithRouteBtn.click();
    console.log('[BG5] Selected Seasonal route and submitted.');

    // Submits and navigates to request detail page
    await expect(page.getByTestId('request-page-container')).toBeVisible({ timeout: 60000 });
    console.log('[BG5] Navigated to request page. Request is SUBMITTED.');

    // ─────────────────────────────────────────────────────────────
    // ASSERT DATABASE STATE IMMEDIATELY AFTER SUBMIT
    // ─────────────────────────────────────────────────────────────
    const dbReq = await queryDb(
      `SELECT requisition_id, status, chosen_route_code, funding_type, wizard_step
       FROM requisition.tbl_Requisitions WHERE requisition_id = '${requestId}'`,
    );
    expect(dbReq).toHaveLength(1);
    expect(dbReq[0].status).toBe('SUBMITTED');
    expect(dbReq[0].chosen_route_code).toBe('X');
    expect(dbReq[0].funding_type).toBe('BUDGETED');

    // Verify grades: G1 has 2, G2 has 1
    const dbGrades = await queryDb(
      `SELECT g.grade_code, lg.resources
       FROM requisition.tbl_Requisition_Line_Grades lg
       JOIN requisition.tbl_Requisition_Lines l ON l.line_id = lg.line_id
       JOIN masters.tbl_Grades g ON g.grade_id = lg.grade_id
       WHERE l.requisition_id = '${requestId}'
       ORDER BY g.grade_code ASC`,
    );
    expect(dbGrades).toHaveLength(2);
    expect(dbGrades[0]).toEqual({ grade_code: 'ZZ_E2E_RG1', resources: 2 });
    expect(dbGrades[1]).toEqual({ grade_code: 'ZZ_E2E_RG2', resources: 1 });

    // Verify allocations: 80,000 and 37,000 reserved
    const dbAllocations = await queryDb(
      `SELECT bl.line_code, ba.allocation_amount, ba.reserved_amount, ba.reserved_at, ba.released_at
       FROM requisition.tbl_Requisition_Budget_Allocations ba
       JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = ba.budget_line_id
       WHERE ba.requisition_id = '${requestId}'
       ORDER BY bl.line_code ASC`,
    );
    expect(dbAllocations).toHaveLength(2);
    expect(Number(dbAllocations[0].allocation_amount)).toBe(80000);
    expect(Number(dbAllocations[0].reserved_amount)).toBe(80000);
    expect(dbAllocations[0].reserved_at).not.toBeNull();
    expect(dbAllocations[0].released_at).toBeNull();

    expect(Number(dbAllocations[1].allocation_amount)).toBe(37000);
    expect(Number(dbAllocations[1].reserved_amount)).toBe(37000);
    expect(dbAllocations[1].reserved_at).not.toBeNull();
    expect(dbAllocations[1].released_at).toBeNull();

    // Verify RESERVE transactions in budget.tbl_Budget_Transactions
    const dbReserveTxns = await queryDb(
      `SELECT bl.line_code, t.txn_type, t.amount
       FROM budget.tbl_Budget_Transactions t
       JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
       WHERE t.requisition_id = '${requestId}' AND t.txn_type = 'RESERVE'
       ORDER BY bl.line_code ASC`,
    );
    expect(dbReserveTxns).toHaveLength(2);
    expect(Number(dbReserveTxns[0].amount)).toBe(80000);
    expect(Number(dbReserveTxns[1].amount)).toBe(37000);
    console.log('[BG5] Post-submit assertions passed: grades, allocations, reserve txns verified.');

    // ─────────────────────────────────────────────────────────────
    // APPROVAL STAGE 1: LINE MANAGER
    // ─────────────────────────────────────────────────────────────
    console.log('[BG5] Executing Stage 1 approval (Line Manager)...');
    const lmTask = await findOpenTaskForUser(lmToken, requestId);
    expect(lmTask).not.toBeNull();
    const lmDecision = await decideTask(lmToken, lmTask!, 'APPROVE', 'LM approved for trade show');
    expect(lmDecision.status).toBe(200);

    // ─────────────────────────────────────────────────────────────
    // APPROVAL STAGE 2: BOTH LINE OWNERS (BO1 & BO2)
    // ─────────────────────────────────────────────────────────────
    console.log('[BG5] Executing Stage 2 approval (Line Owners BO1 & BO2)...');
    const bo1Task = await findOpenTaskForUser(bo1Token, requestId);
    expect(bo1Task).not.toBeNull();

    const bo2Task = await findOpenTaskForUser(bo2Token, requestId);
    expect(bo2Task).not.toBeNull();

    // BO1 approves 80k line
    const bo1Decision = await decideTask(bo1Token, bo1Task!, 'APPROVE', 'BO1 approved 80k CAPEX allocation');
    expect(bo1Decision.status).toBe(200);

    // Verify BO2 task is still pending and instance remains in budget owner stage
    const bo2TaskRefreshed = await findOpenTaskForUser(bo2Token, requestId);
    expect(bo2TaskRefreshed).not.toBeNull();

    // BO2 approves 37k line
    const bo2Decision = await decideTask(bo2Token, bo2TaskRefreshed!, 'APPROVE', 'BO2 approved 37k OPEX allocation');
    expect(bo2Decision.status).toBe(200);
    console.log('[BG5] Stage 2 line owners approved.');

    // ─────────────────────────────────────────────────────────────
    // APPROVAL STAGE 3: PEOPLE TEAM (HR HEAD)
    // ─────────────────────────────────────────────────────────────
    console.log('[BG5] Executing Stage 3 approval (People Team)...');
    const hrTask = await findOpenTaskForUser(hrToken, requestId);
    expect(hrTask).not.toBeNull();
    const hrDecision = await decideTask(hrToken, hrTask!, 'APPROVE', 'HR Head approved seasonal headcount');
    expect(hrDecision.status).toBe(200);

    // ─────────────────────────────────────────────────────────────
    // APPROVAL STAGE 4: PROCUREMENT (PRH) -> FINAL APPROVAL
    // ─────────────────────────────────────────────────────────────
    console.log('[BG5] Executing Stage 4 approval (Procurement Head)...');
    const prhTask = await findOpenTaskForUser(prhToken, requestId);
    expect(prhTask).not.toBeNull();
    const prhDecision = await decideTask(prhToken, prhTask!, 'APPROVE', 'Procurement head final sign-off');
    expect(prhDecision.status).toBe(200);

    // ─────────────────────────────────────────────────────────────
    // ASSERT FINAL DATABASE STATE: LIVE & LOCKED
    // ─────────────────────────────────────────────────────────────
    console.log('[BG5] Verifying final database state (Live and Locked)...');
    const finalReq = await queryDb(
      `SELECT status, approved_at, handler_user_id
       FROM requisition.tbl_Requisitions WHERE requisition_id = '${requestId}'`,
    );
    expect(finalReq[0].status).toBe('COMPLETED');
    expect(finalReq[0].approved_at).not.toBeNull();
    expect(finalReq[0].handler_user_id).not.toBeNull();

    // Verify LOCK transactions written
    const dbLockTxns = await queryDb(
      `SELECT bl.line_code, t.txn_type, t.amount
       FROM budget.tbl_Budget_Transactions t
       JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
       WHERE t.requisition_id = '${requestId}' AND t.txn_type = 'LOCK'
       ORDER BY bl.line_code ASC`,
    );
    expect(dbLockTxns).toHaveLength(2);
    expect(Number(dbLockTxns[0].amount)).toBe(80000);
    expect(Number(dbLockTxns[1].amount)).toBe(37000);

    // Verify line budget_status is INITIATION
    const dbLines = await queryDb(
      `SELECT budget_status, status FROM requisition.tbl_Requisition_Lines WHERE requisition_id = '${requestId}'`,
    );
    expect(dbLines).toHaveLength(1);
    expect(dbLines[0].budget_status).toBe('INITIATION');
    expect(dbLines[0].status).toBe('COMPLETED');

    // Verify UI reflects Live status on reload
    await page.reload();
    await expect(page.getByTestId('status-pill')).toContainText(/Live/i, { timeout: 30000 });
    console.log('[BG5] Scenario A completed successfully!');
  });

  test('Item 1 Scenario B: Second Run - Rejection by second owner releases both allocations and zeroes reservation', async () => {
    console.log('[BG5] Scenario B: Starting rejection scenario...');
    // Create draft over API with same parameters
    const draftRes = await backend<any>('/requisition/requests', r1Token, { method: 'POST', body: {} });
    const requestId = draftRes.body.id;
    createdRequestIds.push(requestId);

    const catalog = await backend<Catalog>('/requisition/request-catalog', r1Token);
    const roles = await backend<any[]>('/requisition/request-catalog/designations?q=ZZ_E2E_RF_BD&limit=5', r1Token);
    const designation = (roles.body as any[]).find((r) => r.code === 'ZZ_E2E_RF_BD') || roles.body[0];

    const level = catalog.body.levels.find((l) => l.code === 'ZZ_E2E_RF_PRO') || catalog.body.levels[0];
    const location = catalog.body.locations.find((l) => l.code === 'ZZ_E2E_RON') || catalog.body.locations[0];

    // Save draft answers
    const saved = await backend<any>(`/requisition/requests/${requestId}/draft`, r1Token, {
      method: 'PUT',
      body: {
        version: draftRes.body.version,
        wizardStep: 4,
        designationId: designation.id,
        needText: 'Trade show demand requires 3 developers for short term project',
        resources: 3,
        preferredRouteCode: 'X',
        answers: {
          workTypeCode: catalog.body.workTypes[0]?.code,
          categoryId: level.id,
          deploymentId: location.id,
          speedCode: 'ZZ_E2E_ON',
          hoursCode: 'ZZ_E2E_ON',
          situationCode: 'ZZ_E2E_ON',
          durationCode: 'M1_3',
          costBasisCode: 'ZZ_E2E_ON',
        },
      },
    });

    // Save budget step: G1x2, G2x1, Line 1 (80k), Line 2 (37k)
    const options = await backend<any>(`/requisition/requests/${requestId}/budget-options`, r1Token);
    const g1 = options.body.grades.find((g: any) => g.code === 'ZZ_E2E_RG1') || options.body.grades[0];
    const g2 = options.body.grades.find((g: any) => g.code === 'ZZ_E2E_RG2') || options.body.grades[1];

    const line1 = options.body.lines.find((l: any) => l.code === 'ZZ_E2E_RF_SEC_CAPEX');
    const line2 = options.body.lines.find((l: any) => l.code === 'ZZ_E2E_RF_SEC_OPEX_BO2');

    await backend(`/requisition/requests/${requestId}/budget`, r1Token, {
      method: 'PUT',
      body: {
        version: saved.body.version,
        fundingType: 'BUDGETED',
        costBasisCode: 'FIXED',
        grades: [
          { gradeId: g1.gradeId, resources: 2 },
          { gradeId: g2.gradeId, resources: 1 },
        ],
        lines: [
          { budgetLineId: line1.budgetLineId, amountMinor: 8000000 },
          { budgetLineId: line2.budgetLineId, amountMinor: 3700000 },
        ],
      },
    });

    // Request Advice
    const adviceRes = await backend<any>(`/requisition/requests/${requestId}/advice`, r1Token, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });

    // Submit request
    const submitRes = await backend<any>(`/requisition/requests/${requestId}/submit`, r1Token, {
      method: 'POST',
      body: {
        expectedVersion: adviceRes.body.draftVersion,
        adviceId: adviceRes.body.adviceId,
        decision: 'FOLLOW_ADVICE',
        routeCode: 'X',
      },
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
    expect(submitRes.status).toBe(201);
    console.log('[BG5] Scenario B: Submitted.');

    // Verify initial reservation
    const initialAllocations = await queryDb(
      `SELECT allocation_amount, reserved_amount, released_at
       FROM requisition.tbl_Requisition_Budget_Allocations
       WHERE requisition_id = '${requestId}'`,
    );
    expect(initialAllocations).toHaveLength(2);
    expect(Number(initialAllocations[0].reserved_amount)).toBe(80000);
    expect(Number(initialAllocations[1].reserved_amount)).toBe(37000);

    // LM approves
    const lmTask = await findOpenTaskForUser(lmToken, requestId);
    expect(lmTask).not.toBeNull();
    await decideTask(lmToken, lmTask!, 'APPROVE', 'LM approved');
    console.log('[BG5] Scenario B: LM approved.');

    // Stage 2: Second owner (BO2) REJECTS
    const bo2Task = await findOpenTaskForUser(bo2Token, requestId);
    expect(bo2Task).not.toBeNull();
    const rejectDecision = await decideTask(bo2Token, bo2Task!, 'REJECT', 'BO2 budget rejected due to Q3 cap');
    expect(rejectDecision.status).toBe(200);
    console.log('[BG5] Scenario B: BO2 rejected.');

    // Verify rejection in DB
    const rejectedReq = await queryDb(
      `SELECT status FROM requisition.tbl_Requisitions WHERE requisition_id = '${requestId}'`,
    );
    expect(rejectedReq[0].status).toBe('REJECTED');

    // Verify reservation released on both allocations
    const releasedAllocations = await queryDb(
      `SELECT allocation_amount, reserved_amount, released_at
       FROM requisition.tbl_Requisition_Budget_Allocations
       WHERE requisition_id = '${requestId}'`,
    );
    expect(releasedAllocations).toHaveLength(2);
    expect(Number(releasedAllocations[0].reserved_amount)).toBe(0);
    expect(releasedAllocations[0].released_at).not.toBeNull();
    expect(Number(releasedAllocations[1].reserved_amount)).toBe(0);
    expect(releasedAllocations[1].released_at).not.toBeNull();

    // Verify RELEASE transactions in budget.tbl_Budget_Transactions
    const releaseTxns = await queryDb(
      `SELECT bl.line_code, t.txn_type, t.amount
       FROM budget.tbl_Budget_Transactions t
       JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
       WHERE t.requisition_id = '${requestId}' AND t.txn_type = 'RELEASE'
       ORDER BY bl.line_code ASC`,
    );
    expect(releaseTxns).toHaveLength(2);
    expect(Number(releaseTxns[0].amount)).toBe(80000);
    expect(Number(releaseTxns[1].amount)).toBe(37000);

    // Verify task completed with REJECT
    const taskRows = await queryDb(
      `SELECT action, status FROM approval.tbl_Tasks WHERE task_id = '${bo2Task!.taskId}'`,
    );
    expect(taskRows[0].status).toBe('COMPLETED');
    expect(taskRows[0].action).toBe('REJECT');
    console.log('[BG5] Scenario B completed successfully!');
  });

  test('Item 2: Unbudgeted path over API - submit, Finance approves, 0 reserved, budget_status NULL', async () => {
    console.log('[BG5] Item 2 Unbudgeted: Starting...');
    // Create draft
    const draftRes = await backend<any>('/requisition/requests', r1Token, { method: 'POST', body: {} });
    const requestId = draftRes.body.id;
    createdRequestIds.push(requestId);

    const catalog = await backend<Catalog>('/requisition/request-catalog', r1Token);
    const roles = await backend<any[]>('/requisition/request-catalog/designations?q=ZZ_E2E_RF_BD&limit=5', r1Token);
    const designation = (roles.body as any[]).find((r) => r.code === 'ZZ_E2E_RF_BD') || roles.body[0];

    const level = catalog.body.levels.find((l) => l.code === 'ZZ_E2E_RF_PRO') || catalog.body.levels[0];
    const location = catalog.body.locations.find((l) => l.code === 'ZZ_E2E_RON') || catalog.body.locations[0];

    // Save draft answers
    const saved = await backend<any>(`/requisition/requests/${requestId}/draft`, r1Token, {
      method: 'PUT',
      body: {
        version: draftRes.body.version,
        wizardStep: 4,
        designationId: designation.id,
        needText: 'Emergency unbudgeted project requiring specialist consultant',
        resources: 1,
        preferredRouteCode: 'X',
        answers: {
          workTypeCode: catalog.body.workTypes[0]?.code,
          categoryId: level.id,
          deploymentId: location.id,
          speedCode: 'ZZ_E2E_ON',
          hoursCode: 'ZZ_E2E_ON',
          situationCode: 'ZZ_E2E_ON',
          durationCode: 'M1_3',
          costBasisCode: 'ZZ_E2E_ON',
        },
      },
    });

    // Save Unbudgeted details
    const options = await backend<any>(`/requisition/requests/${requestId}/budget-options`, r1Token);
    const g1 = options.body.grades.find((g: any) => g.code === 'ZZ_E2E_RG1') || options.body.grades[0];

    await backend(`/requisition/requests/${requestId}/budget`, r1Token, {
      method: 'PUT',
      body: {
        version: saved.body.version,
        fundingType: 'UNBUDGETED',
        additionalBudgetReason: 'Special unbudgeted initiative for Q3 approved by BU head',
        costBasisCode: 'FIXED',
        grades: [{ gradeId: g1.gradeId, resources: 1 }],
      },
    });

    // Request Advice
    const adviceRes = await backend<any>(`/requisition/requests/${requestId}/advice`, r1Token, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });

    // Submit
    const submitRes = await backend<any>(`/requisition/requests/${requestId}/submit`, r1Token, {
      method: 'POST',
      body: {
        expectedVersion: adviceRes.body.draftVersion,
        adviceId: adviceRes.body.adviceId,
        decision: 'FOLLOW_ADVICE',
        routeCode: 'X',
      },
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
    expect(submitRes.status).toBe(201);
    console.log('[BG5] Item 2 Unbudgeted: Submitted.');

    // Verify 0 allocations and 0 transactions
    const allocRows = await queryDb(
      `SELECT * FROM requisition.tbl_Requisition_Budget_Allocations WHERE requisition_id = '${requestId}'`,
    );
    expect(allocRows).toHaveLength(0);

    const txnRows = await queryDb(
      `SELECT * FROM budget.tbl_Budget_Transactions WHERE requisition_id = '${requestId}'`,
    );
    expect(txnRows).toHaveLength(0);

    // Approval Stage 1: Line Manager
    const lmTask = await findOpenTaskForUser(lmToken, requestId);
    expect(lmTask).not.toBeNull();
    await decideTask(lmToken, lmTask!, 'APPROVE', 'LM approved unbudgeted request');
    console.log('[BG5] Item 2: LM approved.');

    // Approval Stage 2: Finance Head (FINH)
    const finTask = await findOpenTaskForUser(finhToken, requestId);
    expect(finTask).not.toBeNull();
    expect(finTask!.stepKey).toBe('FINANCE');
    const finDecision = await decideTask(finhToken, finTask!, 'APPROVE', 'Finance approved unbudgeted funding');
    expect(finDecision.status).toBe(200);
    console.log('[BG5] Item 2: Finance approved.');

    // Approval Stage 3: People Team (HR)
    const hrTask = await findOpenTaskForUser(hrToken, requestId);
    expect(hrTask).not.toBeNull();
    await decideTask(hrToken, hrTask!, 'APPROVE', 'HR approved');
    console.log('[BG5] Item 2: HR approved.');

    // Approval Stage 4: Procurement (PRH)
    const prhTask = await findOpenTaskForUser(prhToken, requestId);
    expect(prhTask).not.toBeNull();
    await decideTask(prhToken, prhTask!, 'APPROVE', 'Procurement approved');
    console.log('[BG5] Item 2: Procurement approved.');

    // Verify final state: COMPLETED, budget_status is NULL, 0 transactions
    const finalReq = await queryDb(
      `SELECT r.status, l.budget_status
       FROM requisition.tbl_Requisitions r
       JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
       WHERE r.requisition_id = '${requestId}'`,
    );
    expect(finalReq[0].status).toBe('COMPLETED');
    expect(finalReq[0].budget_status).toBeNull();

    const finalTxns = await queryDb(
      `SELECT * FROM budget.tbl_Budget_Transactions WHERE requisition_id = '${requestId}'`,
    );
    expect(finalTxns).toHaveLength(0);
    console.log('[BG5] Item 2 Unbudgeted completed successfully!');
  });
});
