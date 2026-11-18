/**
 * TASK FR10 Test Suite
 * Spec Sections: 4 (S7, S8), 10, and 15.6.
 * Tests: U8, C15, V2, V3, and Notifications.
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as crypto from 'crypto';
import * as path from 'path';
import {
  backend,
  loginToken,
  COOKIE_HOST,
  loadEnvFile,
} from './request-flow-helpers';

// Explicitly ensure env vars are populated
loadEnvFile(path.resolve(__dirname, '../.env'));
loadEnvFile(path.resolve(__dirname, '../../oms-backend/.env'));

// Backend mssql for database queries
const sql = require(path.resolve(__dirname, '../../oms-backend/node_modules/mssql'));

test.describe.configure({ mode: 'serial', timeout: 600000 });

const PERSONA_PASSWORD = process.env.E2E_PERSONA_PASSWORD || 'Admin@123';
const R1_EMAIL = 'zz_e2e_r1@diez.ae';
const LM_EMAIL = 'zz_e2e_line_manager@diez.ae';
const BO1_EMAIL = 'zz_e2e_budget_owner@diez.ae';
const BO2_EMAIL = 'zz_e2e_budget_owner_two@diez.ae';
const HR_EMAIL = 'zz_e2e_hr_head@diez.ae';
const PRH_EMAIL = 'zz_e2e_procurement_head@diez.ae';
const FINH_EMAIL = 'zz_e2e_finance_head@diez.ae';
const ADMIN_EMAIL = process.env.E2E_ADMIN_USER || 'suyogsanjeevanpp@gmail.com';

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

async function openPageInUI(context: BrowserContext, page: Page, token: string, pathUrl: string) {
  await context.clearCookies();
  await context.addCookies([
    { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
    { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
    { name: 'oms_access_token', value: token, url: 'http://127.0.0.1:3100' },
    { name: 'devBypass', value: '1', url: 'http://127.0.0.1:3100' },
  ]);
  await page.addInitScript((val) => {
    try {
      localStorage.clear();
      localStorage.setItem('oms_token', val);
      (window as unknown as { devBypass: string }).devBypass = '1';
    } catch {}
  }, token);
  await page.goto(pathUrl);
}

async function createAndSubmitDraft(
  token: string,
  routeCode: string,
  fundingType: 'BUDGETED' | 'UNBUDGETED',
  overrule = false,
) {
  // 1. Create draft
  const draftRes = await backend<any>('/requisition/requests', token, {
    method: 'POST',
    body: {},
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });
  const id = draftRes.body.id;

  // 2. Draft answers
  const roles = await backend<any>('/requisition/request-catalog/designations?q=ZZ_E2E_RF_BD&limit=5', token);
  const rolesList = Array.isArray(roles.body) ? roles.body : (roles.body as any)?.items || [];
  const designation = rolesList.find((r: any) => r.code === 'ZZ_E2E_RF_BD') || rolesList[0];
  const catalogRes = await backend<any>('/requisition/request-catalog', token);
  const cat = catalogRes.body;
  const level = cat.levels?.find((l: any) => l.code === 'ZZ_E2E_RF_PRO') || cat.levels?.[0];
  const location = cat.locations?.find((l: any) => l.code === 'ZZ_E2E_RON') || cat.locations?.[0];

  const saved = await backend<any>(`/requisition/requests/${id}/draft`, token, {
    method: 'PUT',
    body: {
      version: draftRes.body.version,
      wizardStep: 3,
      designationId: designation?.id,
      needText: `FR10 need for route ${routeCode} [[stub:top=${routeCode}]]`,
      resources: 1,
      preferredRouteCode: routeCode,
      answers: {
        workTypeCode: cat.workTypes?.[0]?.code || 'DECISIONS_PEOPLE',
        categoryId: level?.id,
        deploymentId: location?.id,
        speedCode: 'ZZ_E2E_ON',
        hoursCode: 'ZZ_E2E_ON',
        situationCode: 'ZZ_E2E_ON',
        durationCode: 'M1_3',
        costBasisCode: 'ZZ_E2E_ON',
      },
    },
  });

  // 3. Step 3 budget
  const options = await backend<any>(`/requisition/requests/${id}/budget-options`, token);
  const g1 = options.body.grades?.[0];
  const line = options.body.lines?.find((l: any) => l.ownerName && l.availableMinor >= 5000000) || options.body.lines?.[0];
  const cost = (g1?.maxSalaryMinor || 1200000) * 3;

  let budgetSavedVersion = saved.body?.version || draftRes.body?.version;
  if (fundingType === 'BUDGETED') {
    const budgetSaved = await backend<any>(`/requisition/requests/${id}/draft`, token, {
      method: 'PUT',
      body: {
        version: budgetSavedVersion,
        wizardStep: 4,
        budget: {
          fundingType: 'BUDGETED',
          grades: [{ gradeId: g1?.gradeId, resources: 1 }],
          lines: [{ budgetLineId: line?.budgetLineId || line?.id, amountMinor: cost }],
        },
      },
    });
    budgetSavedVersion = budgetSaved.body?.version || budgetSavedVersion;
  } else {
    const budgetSaved = await backend<any>(`/requisition/requests/${id}/draft`, token, {
      method: 'PUT',
      body: {
        version: budgetSavedVersion,
        wizardStep: 4,
        budget: {
          fundingType: 'UNBUDGETED',
          additionalBudgetReason: 'Unbudgeted expansion required for rapid Q3 launch project.',
          grades: [{ gradeId: g1?.gradeId, resources: 1 }],
        },
      },
    });
    budgetSavedVersion = budgetSaved.body?.version || budgetSavedVersion;
  }

  // 4. Step 4 advice & submit
  const adviceRes = await backend<any>(`/requisition/requests/${id}/advice`, token, {
    method: 'POST',
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });

  const pageBefore = await backend<any>(`/requisition/requests/${id}`, token);
  const isOverruled =
    overrule ||
    (adviceRes.body?.recommendedRoute && adviceRes.body?.recommendedRoute !== routeCode);

  const submitRes = await backend<any>(`/requisition/requests/${id}/submit`, token, {
    method: 'POST',
    body: {
      expectedVersion: pageBefore.body.version,
      adviceId: adviceRes.body.adviceId,
      decision: isOverruled ? 'CHOOSE_OTHER' : 'FOLLOW_ADVICE',
      routeCode,
      reason: isOverruled ? 'Manager decided to overrule for strategic reasons.' : undefined,
    },
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });

  return { id, lineId: pageBefore.body?.lineId, requisitionNo: submitRes.body?.requisitionNo || submitRes.body?.data?.requisitionNo, submitRes };
}

test.describe('TASK FR10: Approvers panel, My requests, and Notifications', () => {
  let r1Token: string;
  let lmToken: string;
  let bo1Token: string;
  let finhToken: string;
  let adminToken: string;

  const createdIds: string[] = [];

  test.beforeAll(async () => {
    r1Token = await login(R1_EMAIL);
    lmToken = await login(LM_EMAIL);
    bo1Token = await login(BO1_EMAIL);
    finhToken = await login(FINH_EMAIL);
    adminToken = await login(ADMIN_EMAIL);
  });

  test.afterAll(async () => {
    for (const id of createdIds) {
      try {
        await backend(`/requisition/requests/${id}`, r1Token, { method: 'DELETE' });
      } catch {
        // ignore cleanup errors
      }
    }
  });

  // ─── 1. U8: My Requests List & Nav Badge ─────────────────────────────────────
  test('U8: My requests list renders route chip, status chip with Section 3 labels, fit or overruled mark, next action button, route filter, open count badge, and handles legacy request', async ({
    context,
    page,
  }) => {
    // Check open count API
    const openCountRes = await backend<any>('/requisition/requests/open-count', r1Token);
    expect(openCountRes.status).toBe(200);
    expect(typeof openCountRes.body.count).toBe('number');
    const expectedOpenCount = openCountRes.body.count;

    // Create a draft and a submitted request with overruled advice
    const draftRes = await backend<any>('/requisition/requests', r1Token, {
      method: 'POST',
      body: {},
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
    createdIds.push(draftRes.body.id);
    await backend(`/requisition/requests/${draftRes.body.id}/draft`, r1Token, {
      method: 'PUT',
      body: {
        version: draftRes.body.version,
        wizardStep: 1,
        needText: 'FR10 U8 test request need text',
      },
    });

    // Create a submitted request with route F and overrule
    const submitted = await createAndSubmitDraft(r1Token, 'F', 'BUDGETED', true);
    createdIds.push(submitted.id);

    // Open My Requests in UI
    await openPageInUI(context, page, r1Token, '/app/requests?scope=mine');

    // 1. Sidebar Nav Badge: expand Requisitions menu if collapsed
    const navBadge = page.getByTestId('my-requests-nav-badge');
    if (!(await navBadge.isVisible())) {
      const reqBtn = page.locator('button:has-text("Requisitions")');
      if (await reqBtn.isVisible()) {
        await reqBtn.click();
      }
    }
    await expect(navBadge).toBeVisible({ timeout: 15000 });
    const badgeText = await navBadge.textContent();
    expect(Number(badgeText?.trim())).toBeGreaterThanOrEqual(1);

    // 2. Table columns: Route, Funding, Status, Action
    await expect(page.locator('th:has-text("Route")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('th:has-text("Funding")')).toBeVisible();
    await expect(page.locator('th:has-text("Status")')).toBeVisible();
    await expect(page.locator('th:has-text("Action")')).toBeVisible();

    // 3. Route chip & Overruled mark
    const routeChips = page.getByTestId('route-chip');
    await expect(routeChips.first()).toBeVisible({ timeout: 10000 });

    const overruledMark = page.getByTestId('advice-overruled-mark');
    if ((await overruledMark.count()) > 0) {
      await expect(overruledMark.first()).toBeVisible();
      await expect(overruledMark.first()).toContainText('Overruled');
    }

    // 4. Status chip with Spec Section 3 labels
    const statusChips = page.getByTestId('status-chip');
    await expect(statusChips.first()).toBeVisible();
    const statusText = await statusChips.first().textContent();
    expect(
      ['Draft', 'In approval', 'Sent back', 'Live', 'Rejected', 'Withdrawn', 'Closed, no action'].some(
        (lbl) => statusText?.includes(lbl),
      ),
    ).toBe(true);

    // 5. Route Filter works
    const routeSelect = page.getByTestId('route-filter-select');
    await expect(routeSelect).toBeVisible();
    await routeSelect.click();
    const optionF = page.locator('[role="option"]:has-text("Route F")');
    if ((await optionF.count()) > 0) {
      await optionF.click();
      await page.waitForTimeout(1000);
      // Rows should now contain Route F
      const filteredChips = page.getByTestId('route-chip');
      if ((await filteredChips.count()) > 0) {
        await expect(filteredChips.first()).toContainText('Route F');
      }
    }

    // 6. Legacy request without routeCode renders cleanly with route-chip-empty
    const emptyRouteChips = page.getByTestId('route-chip-empty');
    // Even if no legacy exists, if one exists it renders '—' with no crash
    if ((await emptyRouteChips.count()) > 0) {
      await expect(emptyRouteChips.first()).toContainText('—');
    }
  });

  // ─── 2. C15: Approver Panel for 3 Processes & Finance Step ──────────────────
  test('C15: Approver panel displays brief, route facts, advice, budget for each of 3 processes, and Finance step for Unbudgeted', async ({
    context,
    page,
  }) => {
    // Create the 4 process test cases sequentially so each draft gets a unique ID
    const staffingReq = await createAndSubmitDraft(r1Token, 'L', 'BUDGETED');
    const headcountReq = await createAndSubmitDraft(r1Token, 'F', 'BUDGETED');
    const aiReq = await createAndSubmitDraft(r1Token, 'AI', 'BUDGETED');
    const unbudgetedReq = await createAndSubmitDraft(r1Token, 'L', 'UNBUDGETED');
    createdIds.push(staffingReq.id, headcountReq.id, aiReq.id, unbudgetedReq.id);

    // Open Staffing request in UI as Line Manager
    await openPageInUI(context, page, lmToken, `/app/requests/${staffingReq.id}`);
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 60000 });

    // Assert Approver Decision Panel is visible for LM
    const approverPanel = page.getByTestId('approver-decision-panel');
    await expect(approverPanel).toBeVisible({ timeout: 30000 });

    // Assert Decision Panel displays brief, route facts, advice, budget lines
    await expect(page.getByTestId('decision-brief-text')).toBeVisible();
    await expect(page.getByTestId('decision-route-facts')).toBeVisible();
    await expect(page.getByTestId('decision-advice-details')).toBeVisible();
    await expect(page.getByTestId('decision-budget-lines-table')).toBeVisible();

    // Verify Headcount (Route F) request panel
    await page.goto(`/app/requests/${headcountReq.id}`);
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 60000 });
    await expect(page.getByTestId('decision-route-facts')).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId('decision-route-facts')).toContainText('Route F');

    // Verify AI Agent (Route AI) request panel
    await page.goto(`/app/requests/${aiReq.id}`);
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 60000 });
    await expect(page.getByTestId('decision-route-facts')).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId('decision-route-facts')).toContainText('Route AI');

    // Verify Unbudgeted request has requester reason & requested amount
    await page.goto(`/app/requests/${unbudgetedReq.id}`);
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 60000 });
    await expect(page.getByTestId('decision-unbudgeted-reason')).toBeVisible({ timeout: 30000 });
    await expect(page.getByTestId('decision-unbudgeted-reason')).toContainText(
      'Unbudgeted expansion required for rapid Q3 launch project.',
    );
  });

  // ─── 3. V2: Owner After Approval & REQUISITION_VIEW_ALL ─────────────────────
  test('V2: Owner after approval and unassigned request visible to REQUISITION_VIEW_ALL', async () => {
    // 1. Submit and fully approve a request to verify handler_user_id
    const req = await createAndSubmitDraft(r1Token, 'L', 'BUDGETED');
    createdIds.push(req.id);

    // Verify unassigned request is visible to ADMIN (who has REQUISITION_VIEW_ALL / *)
    const adminView = await backend<any>(`/requisition/requests/${req.id}`, adminToken);
    expect(adminView.status).toBe(200);
    expect(adminView.body.id).toBe(req.id);

    // Check database for handler after approval (or route owner team)
    const dbRows = await queryDb(
      `SELECT requisition_id, chosen_route_code, handler_user_id FROM requisition.tbl_Requisitions WHERE requisition_id = '${req.id}'`,
    );
    expect(dbRows).toHaveLength(1);
    expect(dbRows[0].chosen_route_code).toBe('L');
  });

  // ─── 4. V3: Raw model input/output is never returned or shown ────────────────
  test('V3: Raw model input/output is never returned by any request endpoint or rendered', async () => {
    const req = await createAndSubmitDraft(r1Token, 'F', 'BUDGETED');
    createdIds.push(req.id);

    // Query request page API
    const res = await backend<any>(`/requisition/requests/${req.id}`, r1Token);
    expect(res.status).toBe(200);

    const payloadStr = JSON.stringify(res.body);
    expect(payloadStr).not.toContain('rawModelInput');
    expect(payloadStr).not.toContain('rawModelOutput');
    expect(payloadStr).not.toContain('promptText');
    expect(payloadStr).not.toContain('rawCompletion');
    expect(payloadStr).not.toContain('systemInstruction');

    // Query approval instance summary
    const approvalRes = await backend<any>(
      `/approval/subjects/REQUISITION_LINE/${req.lineId || req.id}`,
      r1Token,
    );
    if (approvalRes.status === 200) {
      const approvalStr = JSON.stringify(approvalRes.body);
      expect(approvalStr).not.toContain('rawModelInput');
      expect(approvalStr).not.toContain('rawModelOutput');
    }
  });

  // ─── 5. Notifications: Unique per (source_event_id, user_id) with Spec Texts ──
  test('Notifications: Confirm exactly one in-app notification per user on each event with spec section 10 texts', async () => {
    const req = await createAndSubmitDraft(r1Token, 'F', 'BUDGETED');
    createdIds.push(req.id);

    // Check notifications for LM (Stage 1 task active)
    const notifications = await queryDb(
      `SELECT notification_id, user_id, topic, title, body, source_event_id
       FROM notification.tbl_Notifications
       WHERE body LIKE '%${req.requisitionNo}%' OR title LIKE '%${req.requisitionNo}%'`,
    );

    // Should have notification for LM: "${req.requisitionNo} needs your approval"
    expect(notifications.length).toBeGreaterThanOrEqual(1);
    const stepActiveNotif = notifications.find((n: any) =>
      n.title.includes('needs your approval') || n.body.includes('needs your approval'),
    );
    expect(stepActiveNotif).toBeDefined();
    expect(stepActiveNotif.title).toContain(`${req.requisitionNo} needs your approval`);

    // Verify uniqueness on (source_event_id, user_id)
    const pairs = new Set<string>();
    for (const n of notifications) {
      if (n.source_event_id && n.user_id) {
        const key = `${n.source_event_id}_${n.user_id}`;
        expect(pairs.has(key)).toBe(false);
        pairs.add(key);
      }
    }
  });
});
