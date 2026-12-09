/**
 * Advice screen fidelity to the stored scores and the engine preview (U3, U4),
 * and the autosave/advice version race. Spec sections 9.1, 9.2, 12.3 U3/U4.
 */
import { test, expect, BrowserContext, Page } from '@playwright/test';
import {
  backend,
  createAdviceDraft,
  createDraftWithNeed,
  loginToken,
  openAdvicePage,
  COOKIE_HOST,
  Catalog,
} from './request-flow-helpers';

test.describe.configure({ mode: 'serial', timeout: 360000 });

interface RouteMaster {
  routeCode: string;
  routeName: string;
  startText: string | null;
  commitmentText: string | null;
  costModel: string | null;
}

const NO_OWNER_USER = 'zz_e2e_no_owner_requester@diez.ae';

test.describe('Advice screen equality with stored scores and the engine preview', () => {
  const drafts: Array<{ token: string; id: string }> = [];

  test.afterEach(async () => {
    for (const draft of drafts.splice(0)) {
      await backend(`/requisition/requests/${draft.id}`, draft.token, { method: 'DELETE' });
    }
  });

  test('U3: ring, ranking and route facts equal the stored scores and route master', async ({ context, page }) => {
    const token = await loginToken();
    const draft = await createAdviceDraft(token, {
      need: 'A trade show created a short peak [[stub:video]]',
      preferredRoute: 'F',
    });
    drafts.push({ token, id: draft.id });

    await openAdvicePage(context, page, token, draft);
    await expect(page.getByRole('heading', { name: /^You asked for .*You actually need/ })).toBeVisible({ timeout: 90000 });

    const stored = await backend<any>(`/requisition/requests/${draft.id}`, token);
    const pageBody = stored.body;
    const scores: Array<{ routeCode: string; fitPct: number | null; rank: number | null }> =
      pageBody.adviceSummary.scores;
    const catalog = await backend<Catalog & { routes: RouteMaster[] }>(
      '/requisition/request-catalog',
      token,
    );
    const routes = catalog.body.routes;
    const nameOf = (code: string) => routes.find(route => route.routeCode === code)?.routeName ?? code;

    const recommended = scores.find(score => score.rank === 1);
    expect(recommended).toBeTruthy();
    const recommendedName = nameOf(recommended!.routeCode);
    const why = page.locator('section', { has: page.getByRole('heading', { name: `Why ${recommendedName}` }) });
    await expect(why.getByText(`${Math.round(recommended!.fitPct ?? 0)}%`).first()).toBeVisible();

    for (const score of scores) {
      if (score.fitPct === null) continue;
      const bar = page.getByRole('progressbar', { name: `${nameOf(score.routeCode)} fit` });
      await expect(bar).toHaveAttribute('value', String(Math.round(score.fitPct)));
    }
    expect(await page.getByRole('progressbar').count()).toBe(
      scores.filter(score => score.fitPct !== null).length,
    );

    const recommendedMaster = routes.find(route => route.routeCode === recommended!.routeCode)!;
    await expect(why.getByText(recommendedMaster.startText!).first()).toBeVisible();
    await expect(why.getByText(recommendedMaster.commitmentText!).first()).toBeVisible();
    await expect(why.getByText(recommendedMaster.costModel!).first()).toBeVisible();
  });

  test('U4: the approver list equals the engine preview; NO_OWNER disables submit with the reason', async ({ context, page }) => {
    const token = await loginToken('zz_e2e_r1@diez.ae', process.env.E2E_PERSONA_PASSWORD);
    const draft = await createAdviceDraft(token, {
      need: 'A trade show created a short peak [[stub:video]]',
      preferredRoute: 'F',
    });
    drafts.push({ token, id: draft.id });

    await openAdvicePage(context, page, token, draft);
    await expect(page.getByRole('heading', { name: /^You asked for .*You actually need/ })).toBeVisible({ timeout: 90000 });

    const preview = await backend<any>(
      `/requisition/requests/${draft.id}/approval-preview?routeCode=X`,
      token,
    );
    expect(preview.body.resolvable).toBe(true);
    const approvers = page.getByRole('heading', { name: 'Who will approve' }).locator('..');
    for (const step of preview.body.steps) {
      const line = step.approver?.displayName ? `${step.name} · ${step.approver.displayName}` : step.name;
      await expect(approvers.getByText(line, { exact: true })).toBeVisible();
    }

    const noOwnerToken = await loginToken(NO_OWNER_USER, process.env.E2E_PERSONA_PASSWORD);
    const noOwnerDraft = await createAdviceDraft(noOwnerToken, {
      need: 'A trade show created a short peak [[stub:video]]',
      preferredRoute: 'F',
    });
    drafts.push({ token: noOwnerToken, id: noOwnerDraft.id });

    await openAdvicePage(context, page, noOwnerToken, noOwnerDraft);
    await expect(page.getByRole('heading', { name: /^You asked for .*You actually need/ })).toBeVisible({ timeout: 90000 });
    const noOwnerPreview = await backend<any>(
      `/requisition/requests/${noOwnerDraft.id}/approval-preview?routeCode=X`,
      noOwnerToken,
    );
    expect(noOwnerPreview.body.resolvable).toBe(false);
    expect(noOwnerPreview.body.unresolvableStep.reason).toBe('NO_OWNER');
    await expect(page.getByText(/NO_OWNER/).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Go with / })).toBeDisabled();
  });

  test('Autosave race: filling the wizard and clicking Get advice at once never lands with adviceChanged', async ({ context, page }: { context: BrowserContext; page: Page }) => {
    const token = await loginToken();
    await context.addCookies([
      { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
      { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
    ]);
    await context.addInitScript(value => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);
    await page.goto('/app/requests/new');
    await expect(page.getByTestId('role-search-input')).toBeVisible({ timeout: 60000 });
    const id = await createDraftWithNeed(page, {
      need: 'A trade show created a short peak that needs cover',
      preferredRoute: 'F',
    });
    drafts.push({ token, id });

    await page.getByTestId('wizard-continue-button').click();
    await expect(page).toHaveURL(new RegExp(`/app/requests/${id}/advice`), { timeout: 90000 });
    expect(new URL(page.url()).searchParams.get('adviceChanged')).toBeNull();
    await expect(page.getByRole('heading', { name: /^You asked for .*You actually need/ })).toBeVisible({ timeout: 90000 });
  });
});
