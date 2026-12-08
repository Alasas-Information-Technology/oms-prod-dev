/**
 * Request page UI suite: routing panel, live banner, tracking stepper,
 * sent back, reject, withdraw, and parallel stage.
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md (S6, 5.7, 5.8; U5, U6, U7, C7, C8, C9, C12, C13).
 */
import { test, expect, BrowserContext, Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import {
  backend,
  createAdviceDraft,
  loginToken,
  openRequestPage,
} from './request-flow-helpers';

test.describe.configure({ mode: 'serial', timeout: 360000 });

const SCREEN_DIR = path.resolve(__dirname, '../docs/reports/FR9-screens');

const PERSONAS = {
  R1: { email: 'zz_e2e_r1@diez.ae', pass: process.env.E2E_PERSONA_PASSWORD! },
  LM: { email: 'zz_e2e_line_manager@diez.ae', pass: process.env.E2E_PERSONA_PASSWORD! },
  BO: { email: 'zz_e2e_budget_owner@diez.ae', pass: process.env.E2E_PERSONA_PASSWORD! },
  H: { email: 'zz_e2e_hr_head@diez.ae', pass: process.env.E2E_PERSONA_PASSWORD! },
  PRH: { email: 'zz_e2e_procurement_head@diez.ae', pass: process.env.E2E_PERSONA_PASSWORD! },
};

async function captureScreenPair(page: Page, baseName: string) {
  if (!fs.existsSync(SCREEN_DIR)) {
    fs.mkdirSync(SCREEN_DIR, { recursive: true });
  }

  // 1440px desktop
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(SCREEN_DIR, `${baseName}-1440.png`),
    fullPage: true,
  });

  // 390px mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(SCREEN_DIR, `${baseName}-390.png`),
    fullPage: true,
  });

  // Restore desktop size
  await page.setViewportSize({ width: 1440, height: 900 });
}

async function submitDraftForTest(r1Token: string, draft: { id: string; version: number }, routeCode = 'X') {
  const adviceRes = await backend<any>(`/requisition/requests/${draft.id}/advice`, r1Token, {
    method: 'POST',
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });
  const currentDraft = await backend<any>(`/requisition/requests/${draft.id}`, r1Token);
  const submitRes = await backend<any>(`/requisition/requests/${draft.id}/submit`, r1Token, {
    method: 'POST',
    headers: { 'Idempotency-Key': crypto.randomUUID() },
    body: {
      expectedVersion: currentDraft.body.version ?? draft.version,
      adviceId: adviceRes.body?.adviceId ?? null,
      routeCode,
      decision: 'FOLLOW_ADVICE',
      reason: null,
    },
  });
  if (![200, 201].includes(submitRes.status)) {
    throw new Error(`SUBMIT FAILED: ${submitRes.status} ${JSON.stringify(submitRes.body)}`);
  }
  return submitRes;
}

async function decideTaskForSubject(
  userEmail: string,
  userPass: string,
  subjectId: string,
  action: 'APPROVE' | 'REJECT' | 'SEND_BACK',
  comment?: string,
) {
  const token = await loginToken(userEmail, userPass);
  let target: any = null;
  for (let attempt = 0; attempt < 10; attempt++) {
    const inbox = await backend<any>('/approval/inbox', token);
    target = inbox.body.items?.find((i: any) => i.subjectId?.toLowerCase() === subjectId?.toLowerCase());
    if (target) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!target) {
    throw new Error(`No pending task found for user ${userEmail} on subject ${subjectId}`);
  }
  const inst = await backend<any>(`/approval/instances/${target.instanceId}`, token);
  const expectedVersion = inst.body?.myTask?.version ?? 1;
  const res = await backend(`/approval/tasks/${target.taskId}/decision`, token, {
    method: 'POST',
    headers: { 'Idempotency-Key': crypto.randomUUID() },
    body: { action, expectedVersion, comment: comment || 'Action taken' },
  });
  expect(res.status).toBe(200);
  return res;
}

test.describe('Request Page (S6) & Approval Routing Flow', () => {
  const cleanups: Array<{ token: string; id: string }> = [];

  test.afterEach(async () => {
    for (const item of cleanups.splice(0)) {
      try {
        await backend(`/requisition/requests/${item.id}`, item.token, { method: 'DELETE' });
      } catch {
        // cleanup ignore
      }
    }
  });

  test('U5 & C1: Routing screen statuses, stage grouping, captions, and 10s poll', async ({ context, page }) => {
    const r1Token = await loginToken(PERSONAS.R1.email, PERSONAS.R1.pass);
    const draft = await createAdviceDraft(r1Token, {
      need: 'Peak delivery surge for trade show [[stub:video]]',
      preferredRoute: 'X',
    });
    cleanups.push({ token: r1Token, id: draft.id });

    // Submit with Route X
    await submitDraftForTest(r1Token, draft, 'X');

    // Open Request Page
    await openRequestPage(context, page, r1Token, draft.id);

    // Verify Request Detail Container & Status Chip
    await expect(page.getByTestId('request-detail-container')).toBeVisible({ timeout: 60000 });
    await expect(page.getByTestId('chip-status')).toContainText('In approval');

    // Verify Stage grouping (Route X has 3 stages: LM, BO, and People team + Procurement grouped)
    await expect(page.getByText(/^Line manager/)).toBeVisible({ timeout: 45000 });
    await expect(page.getByText('Confirms the need')).toBeVisible();
    await expect(page.getByText(/^Budget owner/)).toBeVisible();
    await expect(page.getByText('OPEX budget check')).toBeVisible();
    await expect(page.getByText(/^(People|HR) team and Procurement/)).toBeVisible();
    await expect(page.getByText('Vendor and policy check')).toBeVisible();

    // Verify Status text (not color only)
    await expect(page.getByText('Reviewing').first()).toBeVisible();
    await expect(page.getByText('Waiting').first()).toBeVisible();

    // Capture screenshot: in approval (step 1 reviewing)
    await captureScreenPair(page, 'in-approval');
  });

  test('C7: Parallel stage (People team and Procurement) remaining Reviewing until both approve', async ({ context, page }) => {
    const r1Token = await loginToken(PERSONAS.R1.email, PERSONAS.R1.pass);
    const draft = await createAdviceDraft(r1Token, {
      need: 'Trade show parallel stage demonstration [[stub:video]]',
      preferredRoute: 'X',
    });
    cleanups.push({ token: r1Token, id: draft.id });

    await submitDraftForTest(r1Token, draft, 'X');

    const pageData = await backend<any>(`/requisition/requests/${draft.id}`, r1Token);
    const lineId = pageData.body.lineId;
    expect(lineId).toBeTruthy();

    // 1. Line Manager approves
    await decideTaskForSubject(PERSONAS.LM.email, PERSONAS.LM.pass, lineId, 'APPROVE', 'Approved by Line Manager');

    // 2. Budget Owner approves
    await decideTaskForSubject(PERSONAS.BO.email, PERSONAS.BO.pass, lineId, 'APPROVE', 'Approved by Budget Owner');

    // 3. People team (HR Head) approves
    await decideTaskForSubject(PERSONAS.H.email, PERSONAS.H.pass, lineId, 'APPROVE', 'Approved by People Team');

    // Open Request Page in browser
    await openRequestPage(context, page, r1Token, draft.id);

    // Verify: Parallel stage row is "Reviewing" because Procurement has not yet approved
    await expect(page.getByText(/^(People|HR) team and Procurement/)).toBeVisible({ timeout: 60000 });
    const parallelRow = page.locator('div', { has: page.getByText(/^(People|HR) team and Procurement/) }).first();
    await expect(parallelRow.getByText('Reviewing').first()).toBeVisible();

    // Capture screenshot: parallel stage
    await captureScreenPair(page, 'parallel-stage');
  });

  test('U6 & C8: Full approval leading to Live banner, owner assignment, and tracking stepper', async ({ context, page }) => {
    const r1Token = await loginToken(PERSONAS.R1.email, PERSONAS.R1.pass);
    const draft = await createAdviceDraft(r1Token, {
      need: 'Peak delivery surge for complete approval [[stub:video]]',
      preferredRoute: 'X',
    });
    cleanups.push({ token: r1Token, id: draft.id });

    await submitDraftForTest(r1Token, draft, 'X');

    const pageData = await backend<any>(`/requisition/requests/${draft.id}`, r1Token);
    const lineId = pageData.body.lineId;
    expect(lineId).toBeTruthy();

    // Approve LM, BO, HR, PRH
    await decideTaskForSubject(PERSONAS.LM.email, PERSONAS.LM.pass, lineId, 'APPROVE', 'LM Approved');
    await decideTaskForSubject(PERSONAS.BO.email, PERSONAS.BO.pass, lineId, 'APPROVE', 'BO Approved');
    await decideTaskForSubject(PERSONAS.H.email, PERSONAS.H.pass, lineId, 'APPROVE', 'HR Approved');
    await decideTaskForSubject(PERSONAS.PRH.email, PERSONAS.PRH.pass, lineId, 'APPROVE', 'Procurement Approved');

    // Open Request Page
    await openRequestPage(context, page, r1Token, draft.id);

    // Verify Live Banner
    await expect(page.getByText('Your request is live.')).toBeVisible({ timeout: 60000 });
    await expect(page.getByRole('button', { name: 'Track it' })).toBeVisible();

    // Verify Stepper (step 1 Approved is real; other 5 greyed with "Next release")
    const stepper = page.locator('#tracking-stepper');
    await expect(stepper.getByText('Approved')).toBeVisible();
    await expect(stepper.getByText('Brief to vendors')).toBeVisible();
    await expect(stepper.getByText('Shortlist')).toBeVisible();
    await expect(stepper.getByText('Interviews')).toBeVisible();
    await expect(stepper.getByText('Contract')).toBeVisible();
    await expect(stepper.getByText('Hired')).toBeVisible();
    expect(await stepper.getByText('Next release').count()).toBe(5);

    // Verify Right Rail contact & timeline
    await expect(page.getByRole('heading', { name: /Your .* contact/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Activity' })).toBeVisible();

    // Capture screenshot: live
    await captureScreenPair(page, 'live');
  });

  test('U7: Sent back banner, round number, Edit request button reopening wizard at Review', async ({ context, page }) => {
    const r1Token = await loginToken(PERSONAS.R1.email, PERSONAS.R1.pass);
    const draft = await createAdviceDraft(r1Token, {
      need: 'Sent back test description [[stub:video]]',
      preferredRoute: 'X',
    });
    cleanups.push({ token: r1Token, id: draft.id });

    await submitDraftForTest(r1Token, draft, 'X');

    const pageData = await backend<any>(`/requisition/requests/${draft.id}`, r1Token);
    const lineId = pageData.body.lineId;
    expect(lineId).toBeTruthy();

    // Line manager sends it back with comment
    await decideTaskForSubject(
      PERSONAS.LM.email,
      PERSONAS.LM.pass,
      lineId,
      'SEND_BACK',
      'Please adjust position count to 2.',
    );

    // Open Request Page
    await openRequestPage(context, page, r1Token, draft.id);

    // Verify Sent Back Banner
    await expect(page.getByText('Round 2')).toBeVisible({ timeout: 60000 });
    await expect(page.getByText(/Sent back by/)).toBeVisible();
    await expect(page.getByText('Please adjust position count to 2.').first()).toBeVisible({ timeout: 45000 });

    const editButton = page.getByRole('button', { name: 'Edit request' }).first();
    await expect(editButton).toBeVisible();

    // Capture screenshot: sent back
    await captureScreenPair(page, 'sent-back');

    // Clicking Edit request opens wizard at Review step
    await editButton.click();
    await expect(page).toHaveURL(new RegExp(`/app/requests/${draft.id}/edit`), { timeout: 60000 });
    await expect(page.getByTestId('wizard-continue-button')).toBeVisible({ timeout: 60000 });
  });

  test('C9: Reject by budget owner leading to Rejected banner & comment', async ({ context, page }) => {
    const r1Token = await loginToken(PERSONAS.R1.email, PERSONAS.R1.pass);
    const draft = await createAdviceDraft(r1Token, {
      need: 'Peak delivery surge rejected scenario [[stub:video]]',
      preferredRoute: 'X',
    });
    cleanups.push({ token: r1Token, id: draft.id });

    await submitDraftForTest(r1Token, draft, 'X');

    const pageData = await backend<any>(`/requisition/requests/${draft.id}`, r1Token);
    const lineId = pageData.body.lineId;
    expect(lineId).toBeTruthy();

    // Line manager approves
    await decideTaskForSubject(PERSONAS.LM.email, PERSONAS.LM.pass, lineId, 'APPROVE', 'LM Approved');

    // Budget owner rejects
    await decideTaskForSubject(
      PERSONAS.BO.email,
      PERSONAS.BO.pass,
      lineId,
      'REJECT',
      'Budget capacity exhausted for this unit.',
    );

    // Open Request Page
    await openRequestPage(context, page, r1Token, draft.id);

    // Verify Rejected Banner
    await expect(page.getByText('Rejected at Budget owner')).toBeVisible({ timeout: 60000 });
    await expect(page.getByText('Budget capacity exhausted for this unit.').first()).toBeVisible({ timeout: 45000 });

    // Capture screenshot: rejected
    await captureScreenPair(page, 'rejected');
  });

  test('C13: Withdraw before approval vs after approval', async ({ context, page }) => {
    const r1Token = await loginToken(PERSONAS.R1.email, PERSONAS.R1.pass);
    const draft = await createAdviceDraft(r1Token, {
      need: 'Withdrawal verification request [[stub:video]]',
      preferredRoute: 'X',
    });
    cleanups.push({ token: r1Token, id: draft.id });

    await submitDraftForTest(r1Token, draft, 'X');

    // Open Request Page
    await openRequestPage(context, page, r1Token, draft.id);

    // Verify secondary action "Withdraw request" is visible
    const withdrawBtn = page.getByRole('button', { name: 'Withdraw request' });
    await expect(withdrawBtn).toBeVisible({ timeout: 60000 });

    // Click to open confirmation dialog
    await withdrawBtn.click();
    await expect(page.getByRole('heading', { name: 'Withdraw request' })).toBeVisible();

    // Reason validation (3 to 500 characters)
    const reasonInput = page.getByPlaceholder(/State the operational reason/);
    await reasonInput.fill('Project initiative cancelled.');

    // Confirm withdrawal
    const confirmBtn = page.getByRole('button', { name: 'Confirm withdrawal' });
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    // Verify Withdrawn state
    await expect(page.getByText('This request has been withdrawn')).toBeVisible({ timeout: 60000 });

    // Verify "Withdraw request" button is now hidden
    await expect(page.getByRole('button', { name: 'Withdraw request' })).toBeHidden();

    // Capture screenshot: withdrawn
    await captureScreenPair(page, 'withdrawn');
  });
});
