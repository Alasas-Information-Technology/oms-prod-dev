import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { backend, loginToken } from './request-flow-helpers';

test.describe.configure({ mode: 'serial', timeout: 60000 });

test.describe('Accessibility, 390px/1440px layout, and keyboard pass (R4-F5)', () => {
  let token = '';
  const createdDraftIds: string[] = [];

  test.beforeAll(async () => {
    token = await loginToken();
  });

  test.afterAll(async () => {
    for (const id of createdDraftIds.splice(0)) {
      await backend(`/requisition/requests/${id}`, token, { method: 'DELETE' }).catch(() => {});
    }
  });

  test('R4-F5: axe serious/critical, no horizontal scroll at 1440 & 390, keyboard on slider & disabled route, no console errors', async ({
    context,
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const { body: catalog } = await backend<any>('/requisition/request-catalog', token);
    const { body: created } = await backend<{ id: string; version: number }>('/requisition/requests', token, {
      method: 'POST',
      body: {},
    });
    createdDraftIds.push(created.id);

    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto(`/app/requests/${created.id}/edit`);
      await expect(page.getByTestId('step-need-container')).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      const axeStep1 = await new AxeBuilder({ page })
        .include('[data-testid="step-need-container"]')
        .analyze();
      const seriousOrCritical = axeStep1.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(seriousOrCritical).toEqual([]);
    }

    // Keyboard check on disabled route card F
    await page.setViewportSize({ width: 1440, height: 900 });
    const fCard = page.getByTestId('preferred-route-F');
    await expect(fCard).toHaveAttribute('aria-disabled', 'true');
    await expect(fCard).toHaveAttribute('tabindex', '-1');

    // Move to Step 2 (Brain) and check slider keyboard + axe at 1440 & 390
    const { body: desigs } = await backend<any[]>('/requisition/request-catalog/designations?q=Engineer', token);
    const desigsList = Array.isArray(desigs) ? desigs : (desigs as any)?.items ?? [];
    const engineer = desigsList.find((d: any) => d.code === 'ENGINEER') ?? desigsList[0];

    await backend(`/requisition/requests/${created.id}/draft`, token, {
      method: 'PUT',
      body: {
        version: created.version,
        wizardStep: 2,
        designationId: engineer.id,
        jobFamilyId: 'FAM-ENG',
        resources: 1,
        routeInMind: 'NOT_SURE',
        answers: {
          categoryId: catalog.levels[0].id,
          deploymentId: catalog.locations[0].id,
          workTypeCode: catalog.workTypes[0].code,
          speedCode: catalog.speeds[0].code,
          hoursCode: catalog.hours[0].code,
          situationCode: catalog.situations[0].code,
        },
      },
    });

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto(`/app/requests/${created.id}/edit`);
      await expect(page.getByTestId('step-cards-2')).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      const axeBrain = await new AxeBuilder({ page })
        .include('[data-testid="step-cards-2"]')
        .analyze();
      expect(
        axeBrain.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
      ).toEqual([]);
    }

    // Keyboard check on slider
    const sliderThumb = page.getByTestId('duration-slider').getByRole('slider');
    await sliderThumb.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await expect(sliderThumb).toHaveAttribute('aria-valuetext', '2 weeks');
    await page.keyboard.press('End');
    await expect(sliderThumb).toHaveAttribute('aria-valuetext', '60 months');

    expect(consoleErrors).toEqual([]);
  });
});
