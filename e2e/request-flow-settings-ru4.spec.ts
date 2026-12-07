import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { backend, COOKIE_HOST, loginToken } from './request-flow-helpers';

const screensDir = path.resolve(__dirname, '../docs/reports/RU4-screens');

test.describe.configure({ mode: 'serial', timeout: 240000 });

test.describe('RU4 HR settings placement, real data, and error states', () => {
  let token = '';

  test.beforeAll(async () => {
    fs.mkdirSync(screensDir, { recursive: true });
    token = await loginToken(
      process.env.E2E_ADMIN_USER,
      process.env.E2E_ADMIN_PASSWORD,
    );
  });

  async function authenticate(page: Parameters<typeof test>[0] extends never ? never : any) {
    const res = await page.request.post('/api/auth/login', {
      data: {
        username: process.env.E2E_ADMIN_USER,
        password: process.env.E2E_ADMIN_PASSWORD,
        confirmRevokeOldest: true,
      },
    });
    expect(res.ok()).toBeTruthy();
    page.on('pageerror', (e: any) => console.log('PAGEERROR:', e.message));
  }

  test('R4-F4: Settings navigation groups, Functional areas tree set/clear, and Job descriptions add/edit on real data', async ({
    page,
  }) => {
    await authenticate(page);

    // 1. Functional areas page against real DIEZ-BUILD-DB data
    await page.goto('/app/settings/functional-areas');
    await expect(page.getByRole('heading', { name: 'Functional areas' })).toBeVisible();
    await expect(page.getByTestId('functional-areas-tree')).toBeVisible();
    const unitRows = page.locator('[data-testid^="fa-unit-status-"]');
    await expect(unitRows.first()).toBeVisible({ timeout: 30000 });
    expect(await unitRows.count()).toBeGreaterThan(5);

    // Verify settings navigation placement: "S&G Masters" -> "Job descriptions", "KSCR engine settings" -> "Functional areas"
    const sgMastersBtn = page.getByRole('button', { name: 'S&G Masters' });
    await expect(sgMastersBtn).toBeVisible();
    if ((await sgMastersBtn.getAttribute('aria-expanded')) !== 'true') {
      await sgMastersBtn.click();
    }
    await expect(page.getByRole('link', { name: 'Job descriptions' })).toBeVisible();

    const kscrBtn = page.getByRole('button', { name: 'KSCR engine settings' });
    await expect(kscrBtn).toBeVisible();
    if ((await kscrBtn.getAttribute('aria-expanded')) !== 'true') {
      await kscrBtn.click();
    }
    await expect(page.getByRole('link', { name: 'Functional areas' })).toBeVisible();

    await page.screenshot({
      path: path.join(screensDir, 'settings-nav-groups.png'),
      fullPage: false,
    });

    await page.screenshot({
      path: path.join(screensDir, 'functional-areas-tree.png'),
      fullPage: true,
    });

    // Set and clear functional area on a real unit that currently has no own mapping
    const { body: treeData } = await backend<{ units: Array<{ orgUnitId: string; own: unknown; children: any[] }> }>(
      '/requisition/functional-areas/units',
      token,
    );
    const findUnmapped = (nodes: any[]): string | null => {
      for (const n of nodes) {
        if (!n.own) return n.orgUnitId;
        const child = findUnmapped(n.children || []);
        if (child) return child;
      }
      return null;
    };
    const targetUnitId = findUnmapped(treeData.units);
    expect(targetUnitId).toBeTruthy();

    await page.getByTestId(`fa-unit-select-${targetUnitId}`).click();
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes(`/functional-areas/units/${targetUnitId}`) && r.request().method() === 'PUT' && r.ok(),
      ),
      page.getByRole('option', { name: 'Admin & Office Support' }).click(),
    ]);
    await expect(page.getByTestId(`fa-unit-status-${targetUnitId}`)).toContainText('Set directly:');
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes(`/functional-areas/units/${targetUnitId}`) && r.request().method() === 'PUT' && r.ok(),
      ),
      page.getByTestId(`fa-unit-clear-${targetUnitId}`).click(),
    ]);
    await expect(page.getByTestId(`fa-unit-status-${targetUnitId}`)).not.toContainText('Set directly:');

    // 2. Job descriptions page: add, edit, and deactivate a ZZ_E2E row
    await page.goto('/app/settings/job-descriptions');
    await expect(page.getByRole('heading', { name: 'Job descriptions' })).toBeVisible();
    await expect(page.getByTestId('jd-table')).toBeVisible({ timeout: 30000 });

    // Find a designation + family pair that does not currently have an active JD
    const [{ body: cat }, { body: desigs }, { body: existing }] = await Promise.all([
      backend<any>('/requisition/request-catalog', token),
      backend<any[]>('/requisition/request-catalog/designations?q=a', token),
      backend<{ items: Array<{ jobFamilyId: string; designationId: string }> }>(
        '/requisition/job-descriptions',
        token,
      ),
    ]);
    const existingSet = new Set(existing.items.map((i) => `${i.jobFamilyId}:${i.designationId.toLowerCase()}`));
    const areas = cat.functionalAreas ?? cat.areas ?? [];
    let pickDesig: any = null;
    let pickArea: any = null;
    for (const a of areas) {
      for (const d of desigs) {
        if (!existingSet.has(`${a.id}:${d.id.toLowerCase()}`)) {
          pickArea = a;
          pickDesig = d;
          break;
        }
      }
      if (pickDesig) break;
    }
    expect(pickDesig).toBeTruthy();

    await page.getByTestId('jd-add-button').click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('combobox').click();
    await page.getByRole('option', { name: pickArea.name }).click();
    await sheet.getByPlaceholder('Search designation...').fill(pickDesig.name.slice(0, 8));
    await sheet.getByRole('button', { name: pickDesig.name }).first().click();

    const zzTitle = `ZZ_E2E Test JD ${Date.now()}`;
    await sheet.getByLabel('Title').fill(zzTitle);
    await sheet.getByLabel('Summary').fill('ZZ_E2E summary for automated verification.');
    await sheet.getByLabel('Main responsibilities').fill('ZZ_E2E responsibilities list for automated verification.');
    await sheet.getByLabel('Requirements').fill('ZZ_E2E requirements list for automated verification.');
    await sheet.getByLabel('Reason for change').fill('ZZ_E2E create');
    await sheet.getByRole('button', { name: 'Save' }).click();
    await expect(sheet).toBeHidden({ timeout: 20000 });
    await expect(page.getByTestId('jd-table')).toBeVisible({ timeout: 20000 });

    await page.getByPlaceholder('Search title or role').fill(zzTitle);
    const row = page.locator('tr', { hasText: zzTitle });
    await expect(row).toBeVisible({ timeout: 20000 });

    // Edit
    await row.getByRole('button', { name: 'Edit' }).click();
    await sheet.getByLabel('Title').fill(`${zzTitle} v2`);
    await sheet.getByLabel('Reason for change').fill('ZZ_E2E edit');
    await sheet.getByRole('button', { name: 'Save' }).click();
    await expect(sheet).toBeHidden({ timeout: 25000 });
    await expect(page.getByTestId('jd-table')).toBeVisible({ timeout: 25000 });
    await page.getByPlaceholder('Search title or role').fill(`${zzTitle} v2`);
    const updatedRow = page.locator('tr', { hasText: `${zzTitle} v2` });
    await expect(updatedRow).toBeVisible({ timeout: 30000 });
    await expect(updatedRow).toContainText('v2');

    // Clean up: deactivate ZZ_E2E JD
    await updatedRow.getByRole('button', { name: 'Deactivate' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Deactivate job description' });
    await dialog.getByLabel('Reason').fill('ZZ_E2E cleanup');
    await dialog.getByRole('button', { name: 'Deactivate' }).click();
    await expect(updatedRow).toContainText('Inactive', { timeout: 30000 });
  });

  test('Failed units call shows error state with Try again and recovers on retry', async ({
    page,
  }) => {
    await authenticate(page);

    await page.route('**/api/requisition/functional-areas/units', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Simulated units failure' }),
      }),
    );

    await page.goto('/app/settings/functional-areas');
    await expect(page.getByTestId('functional-areas-error')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('functional-areas-error')).toContainText(
      "Couldn't load the organisation units. Try again.",
    );
    await expect(page.getByTestId('functional-areas-empty')).toHaveCount(0);

    await page.unroute('**/api/requisition/functional-areas/units');
    await page.getByTestId('functional-areas-error').getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('[data-testid^="fa-unit-status-"]').first()).toBeVisible({ timeout: 30000 });
  });
});
