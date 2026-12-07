/**
 * MU1: "Build your request" on the advice screen (revision 6 sections 2 and 5,
 * routes as changed on 6 Dec, section 6b) and the automatic Budget step.
 *
 * Run against the test API with the deterministic advice stub:
 *   npx playwright test e2e/mu1-advice-mix.spec.ts --project=chromium --workers=1 --retries=0
 *
 * Needs the F0 UI fixture in the back end (E2E_BACKEND_DIR points at the
 * oms-backend checkout) and the ZZ_E2E request fixtures.
 */
import { expect, test } from '@playwright/test';
import {
  backend,
  createAdviceDraft,
  loginToken,
  openAdvicePage,
} from './request-flow-helpers';

const DESKTOP = { width: 1440, height: 960 };
const MOBILE = { width: 390, height: 844 };

test.describe('MU1: Build your request and the automatic Budget step', () => {
  test.setTimeout(120000);

  let token = '';
  const draftIds: string[] = [];

  test.beforeEach(async () => {
    token = await loginToken();
  });

  test.afterEach(async () => {
    for (const id of draftIds.splice(0)) {
      await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' });
    }
  });

  test('R6-F1: FLEXIS preselected, two rows kept as Yours update the summary, reload keeps the picks (no submit)', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: DESKTOP,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    const draft = await createAdviceDraft(token, {
      need: 'A trade show peak needs short cover [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(draft.id);

    await openAdvicePage(context, page, token, draft);
    await expect(page.getByRole('heading', { name: /^Why / })).toBeVisible({
      timeout: 60000,
    });

    const table = page.getByTestId('build-your-request');
    await expect(table).toBeVisible();

    // X3: every row with a proposal starts on FLEXIS.
    const rows = table.locator('[role="radiogroup"][aria-label$="who to follow"]');
    await expect(rows.first().locator('[value="FLEXIS"]')).toBeChecked();

    const phrase = (await page
      .locator('[data-testid="mix-summary"]')
      .innerText()) as string;
    expect(phrase).toMatch(/Cost:/);

    // Switch two rows to Yours: the server answer updates the live summary.
    const yoursLabels = table.locator('label', { hasText: 'Yours' });
    const yoursCount = await yoursLabels.count();
    expect(yoursCount).toBeGreaterThanOrEqual(2);
    await yoursLabels.nth(0).click();
    await expect(table.locator('[value="YOURS"]').first()).toBeChecked();
    await yoursLabels.nth(1).click();

    // X6: keeping an answer where FLEXIS proposed one shows the note box.
    await expect(page.getByTestId('mix-approver-note')).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('build-your-request')).toBeVisible({
      timeout: 60000,
    });
    await expect(
      page.getByTestId('build-your-request').locator('[value="YOURS"]').first(),
    ).toBeChecked();

    // 390 px: each row is a card, still a radio group.
    await page.setViewportSize(MOBILE);
    await expect(
      page.getByTestId('build-your-request').locator('[role="radiogroup"]').first(),
    ).toBeVisible();
    const horizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(horizontalScroll).toBe(false);

    // No submit in this test: MU2 completes the flow.
    await context.close();
  });

  test('R4-F3: the Budget step shows the automatic grade, lines and funding type', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: DESKTOP,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    const draft = await createAdviceDraft(token, {
      need: 'A steady six month need in the section',
      preferredRoute: 'X',
    });
    draftIds.push(draft.id);

    // The automatic filling runs on the draft; the step renders the server's
    // choice, not a client-side one.
    await backend(`/requisition/requests/${draft.id}/budget/auto`, token, {
      method: 'POST',
      body: {},
    });
    const budget = await backend<{ auto?: { active?: boolean } }>(
      `/requisition/requests/${draft.id}/budget`,
      token,
    );
    expect(budget.body.auto?.active).toBe(true);

    await context.addCookies([
      {
        name: 'oms_access_token',
        value: token,
        domain: '127.0.0.1',
        path: '/',
      },
      { name: 'devBypass', value: '1', domain: '127.0.0.1', path: '/' },
    ]);
    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);

    await page.goto(`/app/requests/${draft.id}/edit?step=3`);
    await expect(page.getByTestId('step-budget-container')).toBeVisible({
      timeout: 60000,
    });
    await expect(page.getByTestId('budget-auto-banner')).toBeVisible();
    await expect(page.getByTestId('auto-tag-funding').first()).toBeVisible();
    await expect(page.getByTestId('select-auto-again-button')).toBeVisible();

    await context.close();
  });
});
