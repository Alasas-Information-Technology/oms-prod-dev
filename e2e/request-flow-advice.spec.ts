/**
 * Advice screen states against the dedicated test API and the deterministic
 * stub. Spec: section 12.3 A2, A3, A4, A15, A16; section 12.4 U2.
 */
import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  BACKEND,
  CAPTURE_DIR,
  backend,
  createAdviceDraft,
  loginToken,
  openAdvicePage,
} from './request-flow-helpers';

const screensDir = path.resolve(__dirname, '../docs/reports/FX3-screens');

test.describe.configure({ mode: 'serial', timeout: 300000 });

test.describe('Advice screen with the deterministic stub', () => {
  let token = '';
  const draftIds: string[] = [];

  test.beforeAll(async () => {
    fs.mkdirSync(screensDir, { recursive: true });
  });

  test.beforeEach(async () => {
    token = await loginToken();
  });

  test.afterEach(async () => {
    for (const id of draftIds.splice(0)) {
      await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' });
    }
  });

  async function screenshot(page: Page, name: string) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.screenshot({
        path: path.join(screensDir, `${name}-${width}.png`),
        fullPage: true,
      });
    }
    await page.setViewportSize({ width: 1280, height: 900 });
  }

  test('A2/A3/A4/U2: analysing, differing, equal and no route in mind', async ({ context, page }) => {
    const differing = await createAdviceDraft(token, {
      need: 'A trade show peak needs short cover [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(differing.id);

    const started = Date.now();
    await openAdvicePage(context, page, token, differing);
    await expect(page.getByRole('heading', { name: /Preparing your route recommendation|Reading your need/ })).toBeVisible();
    await screenshot(page, 'analysing');

    await expect(page.getByRole('heading', { name: /^You asked for .*You actually need/ })).toBeVisible({ timeout: 60000 });
    expect(Date.now() - started).toBeGreaterThanOrEqual(2500);
    await expect(page.getByRole('heading', { name: /^Why / })).toBeVisible();
    await expect(page.getByText('94%').first()).toBeVisible();
    await screenshot(page, 'advice-asked-differs');

    const equal = await createAdviceDraft(token, {
      need: 'A seasonal peak needs short cover [[stub:video]]',
      preferredRoute: 'X',
    });
    draftIds.push(equal.id);
    await openAdvicePage(context, page, token, equal);
    await expect(page.getByRole('heading', { name: /is the right route/ })).toBeVisible({ timeout: 60000 });
    await screenshot(page, 'advice-asked-equal');

    const noRoute = await createAdviceDraft(token, {
      need: 'A trade show peak needs short cover [[stub:video]]',
      preferredRoute: null,
    });
    draftIds.push(noRoute.id);
    await openAdvicePage(context, page, token, noRoute);
    await expect(page.getByRole('heading', { name: /^We recommend / })).toBeVisible({ timeout: 60000 });
    await screenshot(page, 'advice-no-route');

    const stored = await backend<{ status: string }>(`/requisition/requests/${noRoute.id}`, token);
    expect(stored.body.status).toBe('DRAFT');
  });

  test('A15/U2: provider timeout shows the unavailable panel', async ({ context, page }) => {
    const draft = await createAdviceDraft(token, {
      need: 'A peak needs cover before the season starts [[stub:timeout]]',
      preferredRoute: 'F',
    });
    draftIds.push(draft.id);
    await openAdvicePage(context, page, token, draft);
    await expect(page.getByRole('heading', { name: 'Advice unavailable' })).toBeVisible({ timeout: 90000 });
    await expect(page.getByRole('heading', { name: 'Choose a route yourself' })).toBeVisible();
    await screenshot(page, 'advice-unavailable');
  });

  test('E5: extract adds no capture file and advice adds exactly one', async ({ context, page }) => {
    const draft = await createAdviceDraft(token, {
      need: 'A peak needs short cover from next month [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(draft.id);
    fs.mkdirSync(CAPTURE_DIR, { recursive: true });
    const before = fs.readdirSync(CAPTURE_DIR).length;

    const extracted = await backend(`/requisition/requests/${draft.id}/extract`, token, {
      method: 'POST',
      body: { designationId: draft.designationId, needText: 'A peak needs short cover from next month' },
    });
    expect(extracted.status).toBe(200);
    expect(fs.readdirSync(CAPTURE_DIR).length).toBe(before);

    await openAdvicePage(context, page, token, draft);
    await expect(page.getByRole('heading', { name: /^You asked for .*You actually need/ })).toBeVisible({ timeout: 60000 });
    expect(fs.readdirSync(CAPTURE_DIR).length).toBe(before + 1);
  });

  test('A16: rate limit shows the wait message', async ({ context, page }) => {
    const admin = await loginToken(process.env.E2E_ADMIN_USER, process.env.E2E_ADMIN_PASSWORD);
    const previous = await backend<{ groups: Record<string, Array<{ key: string; value: unknown }>> }>(
      '/requisition/settings',
      admin,
    );
    const rate = previous.body.groups.ADVICE.find(item => item.key === 'advice_rate_per_minute');
    const first = await createAdviceDraft(token, {
      need: 'A peak needs cover one [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(first.id);
    const second = await createAdviceDraft(token, {
      need: 'A peak needs cover two [[stub:video]]',
      preferredRoute: 'F',
    });
    draftIds.push(second.id);

    try {
      await openAdvicePage(context, page, token, first);
      await expect(page.getByRole('heading', { name: /^You asked for|^We recommend|is the right route/ })).toBeVisible({ timeout: 60000 });

      const lowered = await fetch(`${BACKEND}/requisition/settings`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${admin}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ advice_rate_per_minute: 1 }),
      });
      expect(lowered.ok).toBe(true);

      await openAdvicePage(context, page, token, second);
      await expect(page.getByRole('heading', { name: 'Advice unavailable' })).toBeVisible({ timeout: 60000 });
      await expect(page.getByRole('button', { name: /Try again in \d+s/ })).toBeVisible();
      await screenshot(page, 'rate-limited');
    } finally {
      if (rate) {
        await fetch(`${BACKEND}/requisition/settings`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${admin}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ advice_rate_per_minute: rate.value }),
        });
      }
    }
  });
});
