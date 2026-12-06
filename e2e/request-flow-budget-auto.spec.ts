import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { backend, loginToken } from './request-flow-helpers';

const screensDir = path.resolve(__dirname, '../docs/reports/RU2-screens');

test.describe.configure({ mode: 'serial', timeout: 60000 });

test.describe('Budget automatic filling (R4-F3)', () => {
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

  async function createReadyStep3Draft(resources = 1) {
    const { body: catalog } = await backend<any>('/requisition/request-catalog', token);
    const { body: created } = await backend<{ id: string; version: number }>('/requisition/requests', token, {
      method: 'POST',
      body: {},
    });
    createdDraftIds.push(created.id);

    const { body: desigs } = await backend<any[]>('/requisition/request-catalog/designations?q=Engineer', token);
    const desigsList = Array.isArray(desigs) ? desigs : (desigs as any)?.items ?? [];
    const engineer = desigsList.find((d: any) => d.code === 'ENGINEER') ?? desigsList[0];

    await backend(`/requisition/requests/${created.id}/draft`, token, {
      method: 'PUT',
      body: {
        version: created.version,
        wizardStep: 3,
        designationId: engineer.id,
        jobFamilyId: 'FAM-ENG',
        resources,
        routeInMind: 'NOT_SURE',
        durationValue: 3,
        durationUnit: 'MONTH',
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
    return created.id;
  }

  test('R4-F3 covered: automatic grade and lines, manual change removes tag, Select automatically again restores', async ({
    context,
    page,
  }) => {
    const draftId = await createReadyStep3Draft(1);
    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);

    await page.goto(`/app/requests/${draftId}/edit`);
    await expect(page.getByTestId('step-budget-container')).toBeVisible();
    await expect(page.getByTestId('budget-auto-banner')).toContainText(
      'We filled this in from your available budget. Check it and change anything.',
    );

    await page.screenshot({
      path: path.join(screensDir, 'budget-auto-covered.png'),
      fullPage: true,
    });

    // Changing funding type manually removes the auto tag
    await page.getByTestId('funding-type-card-UNALLOCATED').click();
    await expect(page.getByTestId('auto-tag-funding')).toHaveCount(0);

    // Select automatically again with confirmation restores auto selection
    await page.getByTestId('select-auto-again-button').click();
    await expect(page.getByText('This replaces your grades and budget lines.')).toBeVisible();
    await page.getByTestId('confirm-select-auto-again').click();
    await expect(page.getByTestId('budget-auto-banner')).toBeVisible();
  });

  test('R4-F3 short-budget: Unbudgeted with G2 message and reason box', async ({
    context,
    page,
  }) => {
    const draftId = await createReadyStep3Draft(50);
    await context.addInitScript((value) => {
      localStorage.setItem('oms_token', value);
      (window as unknown as { devBypass: string }).devBypass = '1';
    }, token);

    await page.goto(`/app/requests/${draftId}/edit`);
    await expect(page.getByTestId('step-budget-container')).toBeVisible();
    await expect(page.getByTestId('unbudgeted-reason-container')).toBeVisible();
    await expect(page.getByTestId('auto-unbudgeted-message')).toBeVisible();

    await page.screenshot({
      path: path.join(screensDir, 'budget-auto-unbudgeted.png'),
      fullPage: true,
    });
  });
});
