import { expect, test } from '@playwright/test';
import { backend, createAdviceDraft, COOKIE_HOST, loginToken } from './request-flow-helpers';

test('Review reveals the FLEXIS comparison only after advice arrives', async ({ context, page }) => {
  test.setTimeout(240000);
  const token = await loginToken();
  const draft = await createAdviceDraft(token, {
    need: 'A trade show peak needs short cover [[stub:video]]',
    preferredRoute: 'F',
  });

  try {
    await context.addCookies([
      { name: 'oms_access_token', value: token, domain: COOKIE_HOST, path: '/' },
      { name: 'devBypass', value: '1', domain: COOKIE_HOST, path: '/' },
    ]);
    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);
    await page.goto(`/app/requests/${draft.id}/edit`);
    const review = page.getByTestId('step-review-container');
    const adviceAction = page.getByRole('button', { name: 'Get FLEXIS advice', exact: true });
    await expect(review.getByRole('heading', { name: 'Budget availability' })).toBeVisible({ timeout: 60000 });
    await expect(review.getByRole('heading', { name: 'Review readiness' })).toBeVisible();
    await expect(review.getByTestId('brief-text-display')).toBeHidden();
    await expect(adviceAction).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: 'Wizard Steps' }).getByRole('button', { name: 'Review' })).toHaveAttribute('aria-current', 'step');
    await expect(review.getByRole('columnheader', { name: 'FLEXIS advice' })).toHaveCount(0);

    await page.getByTestId('wizard-continue-button').click();
    await expect(page.getByRole('dialog', { name: 'Preparing your route recommendation' })).toBeVisible();
    await expect(review.getByRole('columnheader', { name: 'FLEXIS advice' }).first()).toBeVisible({ timeout: 60000 });

    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(review.getByRole('columnheader', { name: 'Your request' }).first()).toBeVisible();
      expect(await review.evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(
        await review.evaluate(element => element.clientWidth + 1),
      );
    }

    const stored = await backend<{ status: string }>(`/requisition/requests/${draft.id}`, token);
    expect(stored.body.status).toBe('DRAFT');
  } finally {
    await backend(`/requisition/requests/${draft.id}`, token, { method: 'DELETE' });
  }
});
