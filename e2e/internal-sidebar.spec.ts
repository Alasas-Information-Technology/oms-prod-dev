import { expect, test } from '@playwright/test';
import { loginToken } from './request-flow-helpers';

test.beforeEach(async ({ page, context, baseURL }) => {
  const token = await loginToken(process.env.E2E_ADMIN_USER, process.env.E2E_ADMIN_PASSWORD);
  await context.addCookies([{ name: 'oms_access_token', value: token, url: baseURL }]);
  await page.goto('/app');
});

test('desktop rail expands without moving the page and keeps the right-hand account menu open', async ({ page }) => {
  const rail = page.locator('[data-slot="sidebar-container"]');
  const content = page.locator('#main-content');
  const railWidth = async () => (await rail.boundingBox())?.width;
  await expect.poll(railWidth).toBe(80);
  const footer = rail.getByRole('button', { name: 'User Account Menu' });
  const contentLeft = (await content.boundingBox())?.x;

  const dashboard = rail.getByRole('link', { name: 'Dashboard', exact: true });
  await dashboard.focus();
  await expect.poll(railWidth).toBe(256);
  await content.focus();
  await expect.poll(railWidth).toBe(80);

  await rail.hover({ position: { x: 24, y: 48 } });
  await expect.poll(railWidth).toBe(256);
  expect((await content.boundingBox())?.x).toBe(contentLeft);
  await expect(page.locator('header').getByRole('button', { name: 'User Account Menu' })).toHaveCount(0);
  await expect(footer).toHaveCSS('height', '48px');
  await expect(footer.locator('[data-slot="avatar"]')).toHaveCSS('width', '34px');
  await footer.click();
  const menu = page.getByRole('menu');
  await expect(menu).toHaveAttribute('data-side', 'right');
  await expect(menu).toHaveCSS('width', '256px');
  await expect(menu.locator('[data-slot="avatar"]')).toHaveCSS('width', '44px');
  await expect(menu.getByRole('menuitem', { name: /My Profile/ })).toHaveCSS('min-height', '48px');
  await menu.hover();
  await expect.poll(railWidth).toBe(256);

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await content.hover();
  await expect.poll(railWidth).toBe(80);
});

test.describe('mobile sidebar', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('an account destination closes the navigation drawer', async ({ page }) => {
    await page.getByRole('button', { name: 'Toggle internal sidebar' }).click();
    const drawer = page.getByRole('dialog', { name: 'Sidebar' });
    await drawer.getByRole('button', { name: 'User Account Menu' }).click();
    await page.getByRole('menuitem', { name: /My Profile/ }).click();
    await expect(page).toHaveURL(/\/app\/profile$/);
    await expect(drawer).toBeHidden();
  });
});

test('sidebar keeps its blue and the toolbar uses the card surface in both themes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });

  const rail = page.locator('[data-slot="sidebar-container"]');
  const toggle = page.getByRole('button', { name: 'Toggle internal sidebar' });
  const toolbar = page.locator('header').filter({ has: toggle });
  await expect(toolbar).toHaveCSS('height', '64px');
  await expect(toolbar).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(rail).toHaveCSS('background-color', 'rgb(40, 44, 82)');
  await expect(toggle.locator('svg')).toBeVisible();

  await toolbar.getByRole('button', { name: 'Toggle theme' }).click();
  await expect(toolbar).toHaveCSS('background-color', 'rgb(26, 26, 36)');
  await expect(rail).toHaveCSS('background-color', 'rgb(26, 30, 56)');
});
