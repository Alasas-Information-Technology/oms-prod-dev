import { expect, test } from '@playwright/test';
import { loginToken } from './request-flow-helpers';

test.beforeEach(async ({ page, context, baseURL }) => {
  const token = await loginToken(process.env.E2E_ADMIN_USER, process.env.E2E_ADMIN_PASSWORD);
  await context.addCookies([{ name: 'oms_access_token', value: token, url: baseURL }]);
  await page.goto('/app');
});

test('desktop sidebar changes width only through explicit controls', async ({ page }) => {
  const rail = page.locator('[data-slot="sidebar-container"]');
  const content = page.locator('#main-content');
  const toggle = page.getByRole('button', { name: 'Toggle internal sidebar' });
  const railWidth = async () => (await rail.boundingBox())?.width;
  await expect.poll(railWidth).toBe(256);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const footer = rail.getByRole('button', { name: 'User Account Menu' });

  await toggle.click();
  await expect.poll(railWidth).toBe(80);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const collapsedLeft = (await content.boundingBox())?.x ?? 0;
  const dashboard = rail.getByRole('link', { name: 'Dashboard', exact: true });
  await dashboard.focus();
  await rail.hover({ position: { x: 24, y: 48 } });
  await expect.poll(railWidth).toBe(80);

  await page.reload();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(railWidth).toBe(80);

  await toggle.click();
  await expect.poll(railWidth).toBe(256);
  await expect.poll(async () => (await content.boundingBox())?.x ?? 0).toBeGreaterThan(collapsedLeft);
  await rail.hover({ position: { x: 24, y: 48 } });
  await content.hover();
  await expect.poll(railWidth).toBe(256);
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
  await expect.poll(railWidth).toBe(256);
  await toggle.press('Enter');
  await expect.poll(railWidth).toBe(80);
});

test('activating the current group from the rail opens its links', async ({ page }) => {
  await page.goto('/app/requests');
  const toggle = page.getByRole('button', { name: 'Toggle internal sidebar' });
  const group = page.getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'Requisitions', exact: true });
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await toggle.click();
  await expect(group).toHaveAttribute('aria-expanded', 'false');

  await group.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(group).toHaveAttribute('aria-expanded', 'true');

  await group.click();
  await expect(group).toHaveAttribute('aria-expanded', 'false');
});

test.describe('mobile sidebar', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('an account destination closes the navigation drawer', async ({ page }) => {
    await page.getByRole('button', { name: 'RASIKH navigation' }).click();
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
  await expect(toolbar).toHaveCSS('background-color', 'rgb(16, 19, 23)');
  await expect(rail).toHaveCSS('background-color', 'rgb(10, 13, 17)');
});
