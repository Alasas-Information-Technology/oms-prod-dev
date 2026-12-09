/**
 * AP2 End-to-End Test Suite: Screens of Spec 16.4
 *
 * Covers:
 *  1. AP2-1: Budget Step Shortfall display, notice, reason requirement, and Continue button enabled.
 *     Screenshot: budget-step-short.png
 *  2. AP2-2 & AP2-3: Advice Screen "Who will approve" & Request Page stages (Section Head, Department Head, HR, Finance when short),
 *     zero budget-owner/procurement/technology labels, and Budget Card (Requester vs Finance allocations, shortfall line while pending).
 *     Screenshot: request-page-finance-pending.png
 *  3. AP2-4: Finance Decision Panel in Approver Decision View:
 *     Shortfall amount, requester reason, requester lines read-only, offered lines picker with search,
 *     assigned counter, Approve enabled on exact match, calls submitFinanceApproval, successful allocation.
 *     Screenshot: finance-panel.png
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import {
  backend,
  loginToken,
  COOKIE_HOST,
  loadEnvFile,
  type Catalog,
} from './request-flow-helpers';

loadEnvFile(path.resolve(__dirname, '../.env'));
loadEnvFile(path.resolve(__dirname, '../../oms-backend/.env'));

test.describe.configure({ mode: 'serial', timeout: 180000 });

const SCREEN_DIR = path.resolve(__dirname, '../docs/reports/AP2-screens');
const PERSONA_PASSWORD = process.env.E2E_PERSONA_PASSWORD!;

const R1_EMAIL = 'zz_e2e_r1@diez.ae';
const LM_EMAIL = 'zz_e2e_line_manager@diez.ae';
const DH_EMAIL = 'zz_e2e_dept_head@diez.ae';
const FINH_EMAIL = 'zz_e2e_finance_head@diez.ae';

let r1Token: string;
let lmToken: string;
let dhToken: string;
let finhToken: string;

let testRequestId: string;
let testDraftVersion: number;

async function setAuth(context: BrowserContext, token: string) {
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
}

async function findOpenTaskForUser(
  token: string,
  requestId: string,
): Promise<{ taskId: string; version: number; stepKey: string; instanceId: string } | null> {
  const inbox = await backend<any>('/approval/inbox?view=pending&pageSize=50', token);
  const items: any[] = inbox.body?.items ?? inbox.body?.data?.items ?? [];
  const wanted = requestId.toLowerCase();
  const match = items.find((item: any) => item.parent?.id?.toLowerCase() === wanted);
  if (!match) return null;

  const instance = await backend<any>(`/approval/instances/${match.instanceId}`, token);
  const instData = instance.body?.data ?? instance.body;
  if (instance.status !== 200 || !instData?.myTask) return null;

  return {
    taskId: instData.myTask.taskId,
    version: instData.myTask.version,
    stepKey: match.stepKey,
    instanceId: match.instanceId,
  };
}

async function decideTask(
  token: string,
  task: { taskId: string; version: number },
  action: 'APPROVE' | 'REJECT',
  comment = 'Approved by test approver',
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

let cachedCatalog: Catalog | null = null;
let cachedDesignation: any = null;
let cachedBudgetOptions: any = null;

async function createShortfallDraft(targetStep: number = 3, needsAdvice: boolean = false) {
  const created = await backend<{ id: string; version: number }>('/requisition/requests', r1Token, {
    method: 'POST',
    body: {},
  });
  const id = created.body.id;
  let version = created.body.version;

  const catalog = cachedCatalog!;
  const designation = cachedDesignation!;
  const level = catalog.levels.find((l) => l.code === 'ZZ_E2E_RF_PRO') || catalog.levels[0];
  const location = catalog.locations.find((l) => l.code === 'ZZ_E2E_RON') || catalog.locations[0];

  const answers = {
    categoryId: level.id,
    deploymentId: location.id,
    jobFamilyId: catalog.areas?.[0]?.id ?? catalog.workTypes[0].id,
    workTypeCode: catalog.workTypes[0].code,
    speedCode: catalog.speeds[0]?.code ?? 'ZZ_E2E_ON',
    hoursCode: catalog.hours[0]?.code ?? 'ZZ_E2E_ON',
    situationCode: catalog.situations[0]?.code ?? 'ZZ_E2E_ON',
    durationCode: 'M1_3',
    costBasisCode: catalog.costBases[0]?.code ?? 'ZZ_E2E_ON',
  };

  const budgetOpt = cachedBudgetOptions!;
  const g1 = budgetOpt.grades[0];
  const g2 = budgetOpt.grades[1] || budgetOpt.grades[0];
  const capexLine = budgetOpt.lines.find((l: any) => l.code === 'ZZ_E2E_RF_SEC_CAPEX') || budgetOpt.lines[0];

  const put1 = await backend<{ version: number }>(`/requisition/requests/${id}/draft`, r1Token, {
    method: 'PUT',
    body: {
      version,
      wizardStep: 2,
      designationId: designation.id,
      needText: 'Need 3 senior engineers for global expansion and trade show deliverables [[stub:top=E]].',
      resources: 3,
      preferredRouteCode: 'E',
      answers,
    },
  });
  version = put1.body.version;

  const reasonText = 'Operational necessity for trade show and project deliverables.';
  const draftSaved = await backend<{ version: number }>(`/requisition/requests/${id}/draft`, r1Token, {
    method: 'PUT',
    body: {
      version,
      wizardStep: targetStep,
      designationId: designation.id,
      needText: 'Need 3 senior engineers for global expansion and trade show deliverables [[stub:top=E]].',
      resources: 3,
      preferredRouteCode: 'E',
      answers,
      budget: {
        fundingType: 'BUDGETED',
        additionalBudgetReason: reasonText,
        grades: [
          { gradeId: g1.gradeId, resources: 2 },
          { gradeId: g2.gradeId, resources: 1 },
        ],
        selectedBudgetLineId: capexLine.budgetLineId,
        lines: [
          { budgetLineId: capexLine.budgetLineId, amountMinor: 8000000 },
        ],
      },
    },
  });
  version = draftSaved.body.version;

  if (needsAdvice) {
    try {
      await backend(`/requisition/requests/${id}/advice`, r1Token, {
        method: 'POST',
        body: {},
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
    } catch {
      // Ignored if provider returns error or already generated
    }
  }

  return { id, version, reasonText, capexLine };
}

test.beforeAll(async () => {
  if (!fs.existsSync(SCREEN_DIR)) {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
  }

  r1Token = await loginToken(R1_EMAIL, PERSONA_PASSWORD);
  lmToken = await loginToken(LM_EMAIL, PERSONA_PASSWORD);
  dhToken = await loginToken(DH_EMAIL, PERSONA_PASSWORD);
  finhToken = await loginToken(FINH_EMAIL, PERSONA_PASSWORD);

  const catalogRes = await backend<Catalog>('/requisition/request-catalog', r1Token);
  cachedCatalog = catalogRes.body;

  const roles = await backend<any[]>('/requisition/request-catalog/designations?q=ZZ_E2E_RF_BD&limit=5', r1Token);
  const rolesList = Array.isArray(roles.body) ? roles.body : (roles.body as any)?.items ?? [];
  cachedDesignation = rolesList.find((r: any) => r.code === 'ZZ_E2E_RF_BD') || rolesList[0];

  const level = cachedCatalog.levels.find((l) => l.code === 'ZZ_E2E_RF_PRO') || cachedCatalog.levels[0];
  const location = cachedCatalog.locations.find((l) => l.code === 'ZZ_E2E_RON') || cachedCatalog.locations[0];

  const seed = await backend<{ id: string; version: number }>('/requisition/requests', r1Token, {
    method: 'POST',
    body: {},
  });
  await backend(`/requisition/requests/${seed.body.id}/draft`, r1Token, {
    method: 'PUT',
    body: {
      version: seed.body.version,
      wizardStep: 2,
      designationId: cachedDesignation.id,
      needText: 'Seed draft for budget options setup',
      resources: 3,
      preferredRouteCode: 'E',
      answers: {
        categoryId: level.id,
        deploymentId: location.id,
        jobFamilyId: cachedCatalog.areas?.[0]?.id ?? cachedCatalog.workTypes[0].id,
        workTypeCode: cachedCatalog.workTypes[0].code,
        speedCode: cachedCatalog.speeds[0]?.code ?? 'ZZ_E2E_ON',
        hoursCode: cachedCatalog.hours[0]?.code ?? 'ZZ_E2E_ON',
        situationCode: cachedCatalog.situations[0]?.code ?? 'ZZ_E2E_ON',
        durationCode: 'M1_3',
        costBasisCode: cachedCatalog.costBases[0]?.code ?? 'ZZ_E2E_ON',
      },
    },
  });
  const budgetOptRes = await backend<any>(`/requisition/requests/${seed.body.id}/budget-options`, r1Token);
  cachedBudgetOptions = budgetOptRes.body;
});

test.describe('AP2: Screens of Spec 16.4', () => {

  test('AP2-1: Budget step shortfall notice, reason requirement, and continue button enabled when short', async ({
    context,
    page,
  }) => {
    page.setViewportSize({ width: 1440, height: 900 });

    // 1. Create shortfall draft via API set to Step 3
    const draft = await createShortfallDraft(3);
    const reasonText = draft.reasonText;

    // 2. Direct UI navigation to edit screen (FAST TESTS 4)
    await setAuth(context, r1Token);
    await page.goto(`/app/requests/${draft.id}/edit`);

    // Verify we are on Step 3 Budget
    await expect(page.getByTestId('budget-lines-footer')).toBeVisible({ timeout: 45000 });

    // Assert Covered and Not covered amounts in lines footer
    await expect(page.getByTestId('covered-amount')).toContainText('Covered AED 80,000.00');
    await expect(page.getByTestId('not-covered-amount')).toContainText('Not covered AED 37,000.00');

    // Assert Shortfall notice
    await expect(page.getByTestId('shortfall-notice')).toContainText(
      'AED 37,000.00 is not covered by your budget lines. Finance will be asked to allocate it.',
    );

    // Assert Reason textarea is visible with value
    const reasonInput = page.getByTestId('additional-budget-reason');
    await expect(reasonInput).toBeVisible();
    await expect(reasonInput).toHaveValue(reasonText);

    // Assert Continue button is enabled (not blocked by shortfall)
    const continueBtn = page.getByTestId('wizard-continue-button');
    await expect(continueBtn).toBeEnabled();

    // Capture Screenshot 1
    const screenshot1Path = path.join(SCREEN_DIR, 'budget-step-short.png');
    await page.screenshot({ path: screenshot1Path, fullPage: false });
    expect(fs.existsSync(screenshot1Path)).toBe(true);
  });

  test('AP2-2: Advice screen "Who will approve" stages, captions, and shortfall amount', async ({
    context,
    page,
  }) => {
    page.setViewportSize({ width: 1440, height: 900 });

    // 1. Create fresh shortfall draft set to Step 4 (Review) with pre-generated advice
    const draft = await createShortfallDraft(4, true);

    // 2. Direct UI navigation to Step 4 Review (FAST TESTS 4)
    await setAuth(context, r1Token);
    await page.goto(`/app/requests/${draft.id}/edit`);

    // Click Get Advice button on Review step
    const getAdviceBtn = page.getByTestId('wizard-continue-button');
    await expect(getAdviceBtn).toBeVisible({ timeout: 45000 });
    await getAdviceBtn.click();

    // Assert "Who will approve" stages on Advice screen
    const sectionHeadPreview = page.getByTestId('preview-step-SECTION_HEAD');
    await expect(sectionHeadPreview).toBeVisible({ timeout: 60000 });
    await expect(sectionHeadPreview).toContainText('Confirms the need');

    const deptHeadPreview = page.getByTestId('preview-step-DEPARTMENT_HEAD');
    await expect(deptHeadPreview).toBeVisible();
    await expect(deptHeadPreview).toContainText('Department approval');

    const hrPreview = page.getByTestId('preview-step-HR');
    await expect(hrPreview).toBeVisible();
    await expect(hrPreview).toContainText('People and policy check');

    const financePreview = page.getByTestId('preview-step-FINANCE');
    await expect(financePreview).toBeVisible();
    await expect(financePreview).toContainText('Allocates the missing budget');
    await expect(financePreview).toContainText('AED 37,000.00');

    // Assert NO budget-owner, Procurement, or Technology labels
    const advicePageText = await page.content();
    expect(advicePageText).not.toContain('preview-step-BUDGET_OWNER');
    expect(advicePageText).not.toContain('preview-step-PROCUREMENT');
    expect(advicePageText).not.toContain('preview-step-TECHNOLOGY');
  });

  test('AP2-3: Request page stages, budget card with requester vs finance allocations, and shortfall line', async ({
    context,
    page,
  }) => {
    page.setViewportSize({ width: 1440, height: 900 });

    // 1. Set data up through API (FAST TESTS 4): create shortfall draft and submit
    const draft = await createShortfallDraft(4);
    testRequestId = draft.id;

    const submitRes = await backend<any>(`/requisition/requests/${testRequestId}/submit`, r1Token, {
      method: 'POST',
      body: {
        expectedVersion: draft.version,
        routeCode: 'E',
        decision: 'NO_ADVICE',
      },
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
    expect([200, 201]).toContain(submitRes.status);

    // 2. Open Request Page directly as Requester R1 (FAST TESTS 4)
    await setAuth(context, r1Token);
    await page.goto(`/app/requests/${testRequestId}`);
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 45000 });

    // Assert Request Page Stages row: Section Head, Department Head, HR and Finance beside HR
    const stagesContainer = page.getByTestId('approval-stages-row');
    await expect(stagesContainer).toBeVisible();
    await expect(stagesContainer).toContainText('Section Head', { timeout: 45000 });
    await expect(stagesContainer).toContainText('Confirms the need');
    await expect(stagesContainer).toContainText('Department Head');
    await expect(stagesContainer).toContainText('Department approval');
    await expect(stagesContainer).toContainText('HR');
    await expect(stagesContainer).toContainText('People and policy check');
    await expect(stagesContainer).toContainText('Finance');
    await expect(stagesContainer).toContainText('Allocates the missing budget');
    await expect(stagesContainer).toContainText('AED 37,000.00');
    await expect(page.getByTestId('stage-item-live')).toBeVisible();

    // Assert NO budget-owner, Procurement, or Technology steps in approval route display
    const stagesText = await stagesContainer.textContent();
    expect(stagesText).not.toContain('Budget Owner');
    expect(stagesText).not.toContain('Procurement');
    expect(stagesText).not.toContain('Technology');

    // 3. Assert Budget Card Groups
    // Requester Allocations group
    const requesterGroup = page.getByTestId('requester-allocations-group');
    await expect(requesterGroup).toBeVisible();
    await expect(requesterGroup).toContainText('Requester Allocations');
    await expect(requesterGroup).toContainText('ZZ_E2E_RF_SEC_CAPEX');
    await expect(requesterGroup).toContainText('AED 80,000.00');

    // Shortfall line while Finance is pending
    const shortfallLine = page.getByTestId('request-budget-shortfall-line');
    await expect(shortfallLine).toBeVisible();
    await expect(shortfallLine).toContainText('Shortfall: AED 37,000.00 (Pending Finance allocation)');

    // Finance Allocations group
    const financeGroup = page.getByTestId('finance-allocations-group');
    await expect(financeGroup).toBeVisible();
    await expect(financeGroup).toContainText('Allocated by Finance');
    await expect(financeGroup).toContainText('Awaiting Finance allocation approval.');

    // Capture Screenshot 2 (Request Page with pending finance shortfall)
    const screenshot2Path = path.join(SCREEN_DIR, 'request-page-finance-pending.png');
    await page.screenshot({ path: screenshot2Path, fullPage: false });
    expect(fs.existsSync(screenshot2Path)).toBe(true);
  });

  test('AP2-4: Finance decision panel with offered lines picker, counter, and approval submission', async ({
    context,
    page,
  }) => {
    page.setViewportSize({ width: 1440, height: 900 });

    if (!testRequestId) {
      const draft = await createShortfallDraft(4);
      testRequestId = draft.id;
      const sub = await backend<any>(`/requisition/requests/${testRequestId}/submit`, r1Token, {
        method: 'POST',
        body: {
          expectedVersion: draft.version,
          routeCode: 'E',
          decision: 'NO_ADVICE',
        },
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
      expect([200, 201]).toContain(sub.status);
    }

    // 1. Progress approval chain over API: LM approves Stage 1
    const lmTask = await findOpenTaskForUser(lmToken, testRequestId);
    expect(lmTask).not.toBeNull();
    const lmDecision = await decideTask(lmToken, lmTask!, 'APPROVE', 'Section head confirms need');
    expect(lmDecision.status).toBe(200);

    // 2. Dept Head approves Stage 2
    const dhTask = await findOpenTaskForUser(dhToken, testRequestId);
    expect(dhTask).not.toBeNull();
    const dhDecision = await decideTask(dhToken, dhTask!, 'APPROVE', 'Department head approval');
    expect(dhDecision.status).toBe(200);

    // 3. Stage 3 is now active: verify Finance task is pending for Finance Head
    const finTask = await findOpenTaskForUser(finhToken, testRequestId);
    expect(finTask).not.toBeNull();
    expect(finTask?.stepKey).toBe('FINANCE');

    // 4. Open Request Page directly as Finance Head
    page.on('pageerror', (err) => console.log('[PAGE ERROR]:', err));
    page.on('console', (msg) => console.log('[CONSOLE]:', msg.type(), msg.text()));
    await setAuth(context, finhToken);
    await page.goto(`/app/requests/${testRequestId}`);

    // Assert Finance Decision Panel is rendered
    const financePanel = page.getByTestId('finance-panel');
    await expect(financePanel).toBeVisible({ timeout: 45000 });

    // Assert Shortfall amount and Requester's reason
    await expect(page.getByTestId('finance-shortfall-amount')).toContainText('AED 37,000.00');
    await expect(page.getByTestId('finance-requester-reason')).toContainText(
      'Operational necessity for trade show and project deliverables.',
    );

    // Assert Requester's lines read-only table
    const requesterLinesTable = page.getByTestId('finance-requester-lines');
    await expect(requesterLinesTable).toBeVisible();
    await expect(requesterLinesTable).toContainText('ZZ_E2E_RF_SEC_CAPEX');
    await expect(requesterLinesTable).toContainText('AED 80,000.00');

    // Assert Approve button is initially disabled
    const approveBtn = page.getByTestId('finance-approve-button');
    await expect(approveBtn).toBeDisabled();

    // 5. Test search in offered lines picker
    const searchInput = page.getByTestId('finance-line-search');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('ZZ_E2E_RF_SEC_OPEX_BO2');

    const offeredLineRow = page.getByTestId('finance-offered-line-ZZ_E2E_RF_SEC_OPEX_BO2');
    await expect(offeredLineRow).toBeVisible({ timeout: 45000 });

    // 6. Pick offered line ZZ_E2E_RF_SEC_OPEX_BO2
    const pickCheckbox = page.getByTestId('finance-pick-line-ZZ_E2E_RF_SEC_OPEX_BO2');
    await pickCheckbox.click();

    // Check amount input is prefilled or enter 37,000.00
    const lineAmountInput = page.getByTestId('finance-line-amount-ZZ_E2E_RF_SEC_OPEX_BO2');
    await expect(lineAmountInput).toBeVisible();
    await lineAmountInput.fill('37000');

    // 7. Assert Counter: "Assigned AED 37,000.00 of AED 37,000.00"
    const counter = page.getByTestId('finance-assigned-counter');
    await expect(counter).toContainText('Assigned AED 37,000.00 of AED 37,000.00');
    await expect(counter).toContainText('Fully allocated');

    // Assert Approve button is now enabled
    await expect(approveBtn).toBeEnabled();

    // Capture Screenshot 2 (Finance Panel with assigned shortfall)
    const screenshot2Path = path.join(SCREEN_DIR, 'finance-panel.png');
    await page.screenshot({ path: screenshot2Path, fullPage: false });
    expect(fs.existsSync(screenshot2Path)).toBe(true);

    // 8. Click Approve button
    await approveBtn.click();

    // Assert approval succeeds and page updates / reloads
    // On reload, finance panel disappears because Finance task is approved
    await expect(financePanel).not.toBeVisible({ timeout: 45000 });

    // Assert Finance allocations group now shows the allocated line
    const financeAllocationsGroup = page.getByTestId('finance-allocations-group');
    await expect(financeAllocationsGroup).toBeVisible();
    await expect(financeAllocationsGroup).toContainText('Allocated by Finance');
    await expect(financeAllocationsGroup).toContainText('ZZ_E2E_RF_SEC_OPEX_BO2');
    await expect(financeAllocationsGroup).toContainText('AED 37,000.00');
    await expect(page.getByTestId('finance-allocation-stamp')).toBeVisible();

    // Shortfall line is no longer showing pending
    await expect(page.getByTestId('request-budget-shortfall-line')).not.toBeVisible();
  });
});
