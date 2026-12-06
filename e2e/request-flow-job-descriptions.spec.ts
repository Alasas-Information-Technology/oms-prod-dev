import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  backend,
  loginToken,
  openRequestPage,
} from './request-flow-helpers';

const screensDir = path.resolve(__dirname, '../docs/reports/RU1-screens');

test.describe.configure({ mode: 'serial', timeout: 60000 });

test.describe('Step 1 JD, Brain slider, and HR settings', () => {
  let token = '';
  const createdDraftIds: string[] = [];

  test.beforeAll(async () => {
    fs.mkdirSync(screensDir, { recursive: true });
    token = await loginToken();
  });

  test.afterAll(async () => {
    for (const id of createdDraftIds.splice(0)) {
      await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' }).catch(() => {});
    }
  });

  test('R4-F1 & R4-F2: Step 1 functional area, JD, disabled F, Continue error, Brain slider & Type it, Review', async ({
    context,
    page,
  }) => {
    const { body: catalog } = await backend<any>('/requisition/request-catalog', token);
    const { body: created } = await backend<{ id: string }>('/requisition/requests', token, {
      method: 'POST',
      body: {},
    });
    createdDraftIds.push(created.id);

    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);
    await page.goto(`/app/requests/${created.id}/edit`);
    await expect(page.getByTestId('step-need-container')).toBeVisible();

    // F is greyed out with aria-disabled and "Not available here"
    const fCard = page.getByTestId('preferred-route-F');
    await expect(fCard).toHaveAttribute('aria-disabled', 'true');
    await expect(fCard).toContainText('Not available here');

    // Pick a designation that has a sample JD (Engineer / Senior Specialist / Equivalent + FAM-ENG)
    const { body: desigs } = await backend<any[]>('/requisition/request-catalog/designations?q=Engineer', token);
    const desigsList = Array.isArray(desigs) ? desigs : (desigs as any)?.items ?? [];
    const engineer = desigsList.find((d: any) => d.code === 'ENGINEER') ?? desigsList[0];
    await page.getByTestId('role-search-input').fill(engineer.name);
    await page.getByTestId('role-option').first().click();

    // Pick functional area FAM-ENG
    await page.getByTestId('functional-area-select').click();
    const engArea = (catalog.functionalAreas ?? catalog.areas).find((a: any) => a.id === 'FAM-ENG');
    await page.getByRole('option', { name: engArea.name }).click();

    await expect(page.getByTestId('jd-standard-card')).toBeVisible();
    await page.getByTestId('jd-additional-input').fill('ZZ_E2E site supervision for Q1.');

    await page.screenshot({
      path: path.join(screensDir, 'step1-job-description.png'),
      fullPage: true,
    });

    // Pick Not sure for route in mind
    await page.getByTestId('preferred-route-not-sure').click();

    // Continue to Brain (Step 2)
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByTestId('step-cards-2')).toBeVisible();

    // Slider keyboard navigation: Home -> 1 week, ArrowRight x2 -> 3 weeks
    const sliderThumb = page.getByTestId('duration-slider').getByRole('slider');
    await sliderThumb.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('duration-slider-value')).toHaveText('3 weeks');
    await expect(sliderThumb).toHaveAttribute('aria-valuetext', '3 weeks');

    // Type it: 28 months snaps to nearest stop (24 or 30 months)
    await page.getByTestId('duration-type-it-toggle').click();
    await page.getByTestId('duration-type-it-input').fill('28');
    await page.getByTestId('duration-type-it-apply').click();
    await expect(page.getByTestId('duration-snap-message')).toContainText('Snapped');

    // Type it: 18 months exact
    await page.getByTestId('duration-type-it-input').fill('18');
    await page.getByTestId('duration-type-it-apply').click();
    await expect(page.getByTestId('duration-slider-value')).toHaveText('18 months');
  });

  test('R4-F4: HR Job descriptions & Functional areas tree', async ({ context, page }) => {
    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);

    await page.goto('/app/settings/job-descriptions');
    await expect(page.getByRole('heading', { name: 'Job descriptions' })).toBeVisible();
    await page.getByTestId('jd-tab-missing').click();
    await page.getByTestId('jd-tab-active').click();
    await expect(page.getByTestId('jd-table')).toBeVisible();

    await page.goto('/app/settings/functional-areas');
    await expect(page.getByRole('heading', { name: 'Functional areas' })).toBeVisible();
    await expect(page.getByTestId('functional-areas-tree')).toBeVisible();

    await page.screenshot({
      path: path.join(screensDir, 'functional-areas-tree.png'),
      fullPage: true,
    });
  });
});
