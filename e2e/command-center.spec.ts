import { expect, test } from '@playwright/test';
import { loginToken } from './request-flow-helpers';

test('opens with quick actions and finds permitted pages with the keyboard', async ({ page, context, baseURL }) => {
  const token = await loginToken(process.env.E2E_ADMIN_USER, process.env.E2E_ADMIN_PASSWORD);
  await context.addCookies([{ name: 'oms_access_token', value: token, url: baseURL }]);
  await page.goto('/app');
  const trigger = page.getByRole('button', { name: 'Open command center' });
  await expect(trigger).toBeVisible();

  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Command center' });
  await expect(dialog.getByRole('option', { name: /Create requisition/ })).toBeVisible();
  const input = dialog.getByRole('combobox', { name: 'Search workspace' });
  await expect(input).toBeFocused();
  await input.fill('document types');
  await dialog.getByRole('button', { name: 'Pages', exact: true }).click();
  await expect(input).toBeFocused();
  await expect(dialog.getByRole('option', { name: /Document Types/ })).toBeVisible();
  await expect(dialog.getByRole('option', { name: /Create requisition/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test.describe('command center on mobile', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

  test('finds an employee through workspace search', async ({ page, context, baseURL }) => {
    const token = await loginToken(process.env.E2E_ADMIN_USER, process.env.E2E_ADMIN_PASSWORD);
    await context.addCookies([{ name: 'oms_access_token', value: token, url: baseURL }]);
    await page.route('**/api/workforce/employees?**', route => route.fulfill({
      json: {
        items: [{ id: 'search-test', employeeId: 'EMP-TEST', fullName: 'Samira Search Test', designation: 'Operations' }],
        pagination: { page: 1, pageSize: 8, total: 1, totalPages: 1 },
      },
    }));
    await page.goto('/app');
    await page.getByRole('button', { name: 'Open command center' }).click();
    const dialog = page.getByRole('dialog', { name: 'Command center' });
    await dialog.getByRole('button', { name: 'Records', exact: true }).click();
    await dialog.getByRole('combobox', { name: 'Search workspace' }).fill('Samira');
    await expect(dialog.getByRole('option', { name: /Samira Search Test/ })).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 375).toBeTruthy();
  });
});
