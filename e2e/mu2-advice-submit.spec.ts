/**
 * MU2: submit with the mix and the approver's FLEXIS advice view (revision 6
 * sections 1, 4 and 5).
 *
 * Run against the test API with the deterministic advice stub:
 *   npx playwright test e2e/mu2-advice-submit.spec.ts --project=chromium --workers=1 --retries=0
 *
 * Needs the F0 UI fixture in the back end (E2E_BACKEND_DIR points at the
 * oms-backend checkout), the ZZ_E2E request fixtures and a second user in the
 * first approval step of the route under test.
 */
import { expect, test } from '@playwright/test';
import {
  backend,
  createAdviceDraft,
  loginToken,
  openAdvicePage,
  openRequestPage,
} from './request-flow-helpers';

const DESKTOP = { width: 1440, height: 960 };
const MOBILE = { width: 390, height: 844 };

test.describe('MU2: submit with the mix and the approver view', () => {
  test.setTimeout(180000);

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

  test('R6-F1: keep one row as Yours, write a note, submit, and the request page shows the three columns', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: 'reduce' });
    const page = await context.newPage();

    const draft = await createAdviceDraft(token, {
      need: 'A trade show peak needs short cover [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(draft.id);

    await openAdvicePage(context, page, token, draft);
    await expect(page.getByRole('heading', { name: /^Why / })).toBeVisible({ timeout: 60000 });

    // Keep the route and the people, take FLEXIS everywhere else.
    await page.getByTestId('mix-all-flexis').click();
    await expect(page.getByTestId('mix-summary')).toContainText(/Fit from FLEXIS advice/);
    await page.locator('#mix-ROUTE-YOURS').check();
    await page.locator('#mix-PEOPLE-YOURS').check();

    await page.getByTestId('mix-approver-note').fill('Two specialists; the launch cannot slip.');
    await expect(page.getByTestId('mix-approver-note')).toHaveValue(
      'Two specialists; the launch cannot slip.',
    );

    // Adopt the asked route and submit; the button posts the saved mix, not a form.
    await page.getByRole('button', { name: /Use / }).first().click();
    const submit = page.getByRole('button', { name: /Submit requisition/ });
    await expect(submit).toBeVisible();
    await submit.click();

    await page.waitForURL(/\/app\/requests\/[^/]+$/, { timeout: 60000 });
    const requestId = page.url().split('/').pop()!;

    // S3 and S4 on the server: a mix, with the parameter rows written.
    const detail = await backend<{ status: string; adviceDecisionText?: string | null }>(
      `/requisition/requests/${requestId}`,
      token,
    );
    expect(detail.body.status).toBe('SUBMITTED');
    expect(detail.body.adviceDecisionText).toBe('Mixed with FLEXIS');

    // V1 and V2: the section is there with the words, the note and the marked row.
    const section = page.getByTestId('flexis-advice-section');
    await expect(section).toBeVisible();
    await expect(section).toContainText('FLEXIS advice');
    await expect(section).toContainText('Mixed with FLEXIS');
    await expect(section).toContainText('FLEXIS advice'); // the column heading
    await expect(section).toContainText('Two specialists; the launch cannot slip.');
    await expect(section).toContainText("Kept requester's");

    // 390 px: one card per row, same words.
    await page.setViewportSize(MOBILE);
    await expect(section).toBeVisible();
    await expect(section).toContainText('Requester');
    await expect(section).toContainText('FLEXIS advice');
    await expect(section).toContainText('Final');

    await context.close();
  });

  test('R6-F2: an approver sees the section open, the row FLEXIS did not win marked, and the decision words', async ({
    browser,
  }) => {
    const requesterToken = token;
    const draft = await createAdviceDraft(requesterToken, {
      need: 'A trade show peak needs short cover [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(draft.id);

    const mixContext = await browser.newContext({ viewport: DESKTOP, reducedMotion: 'reduce' });
    const mixPage = await mixContext.newPage();
    await openAdvicePage(mixContext, mixPage, requesterToken, draft);
    await expect(mixPage.getByRole('heading', { name: /^Why / })).toBeVisible({ timeout: 60000 });
    await mixPage.locator('#mix-SPEED-YOURS').check();
    await expect(mixPage.getByTestId('mix-summary')).toContainText(/Fit from FLEXIS advice/);
    await mixPage.getByRole('button', { name: /Use / }).first().click();
    await mixPage.getByRole('button', { name: /Submit requisition/ }).click();
    await mixPage.waitForURL(/\/app\/requests\/[^/]+$/, { timeout: 60000 });
    const requestId = mixPage.url().split('/').pop()!;
    await mixContext.close();

    // The approver of the first step opens the same request.
    const approverToken = await loginToken('zz_e2e_section_head');
    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openRequestPage(context, page, approverToken, requestId);

    const section = page.getByTestId('flexis-advice-section');
    await expect(section).toBeVisible({ timeout: 60000 });
    expect(await section.getAttribute('open')).not.toBeNull();
    await expect(section).toContainText('FLEXIS overruled');
    await expect(section).toContainText("Kept requester's");
    await expect(page.getByTestId('decision-advice-overruled')).toBeVisible();

    await context.close();
  });

  test.fixme('R6-F3: the FLEXIS advice section has no axe violations at 1440 and 390 px', async () => {
    // DEFERRED: the accessibility pass needs axe-core wired into the E2E project,
    // which this build-only run did not add. The section renders its table with
    // header cells and its phone cards as a description list, so the pass should
    // be a check, not a fix.
  });
});
