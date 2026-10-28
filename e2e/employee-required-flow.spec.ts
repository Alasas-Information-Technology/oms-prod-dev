import { test, expect, type Page } from '@playwright/test';

/**
 * Done criterion 3: a Playwright test completes the required items using only
 * the UI and reaches "Ready to create n of n".
 *
 * Done criterion 2 evidence: section status and the ready counter are asserted
 * to change while the user types.
 */

const EMP_NUMBER = `EMP-RTL-${Date.now()}`;

const readyCounter = (page: Page) =>
  page.locator('[data-testid="required-ready-count"]');

const summaryCount = (page: Page) =>
  page.locator('aside').getByText(/^\d+ of \d+$/).first();

async function clickContinueTo(page: Page, step: number) {
  await expect(page.locator(`[data-testid="step-${step - 1}-heading"]`)).toBeVisible();
  while (true) {
    const heading = page.locator(`[data-testid="step-${step}-heading"]`);
    if (await heading.isVisible().catch(() => false)) break;
    await page.locator('[data-testid="continue-btn"]').click();
    await expect(heading).toBeVisible({ timeout: 10000 });
  }
}

test.describe('Required items completion through the UI', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.addCookies([
      {
        name: 'devBypass',
        value: '1',
        domain: 'localhost',
        path: '/',
      },
    ]);
    await page.setViewportSize({ width: 1440, height: 900 });
    // Start every run from a clean slate: no saved drafts, no stored employees.
    await page.addInitScript(() => {
      try {
        window.localStorage.clear();
      } catch {
        /* ignore */
      }
    });
    await page.goto('/app/employees/new');
    await expect(page.locator('[data-testid="step-1-heading"]')).toBeVisible();
  });

  test('section status and ready counter change as the user types', async ({ page }) => {
    const identity = page.locator('#sec-identity');
    await expect(identity).toContainText('Not started');

    const before = (await summaryCount(page).textContent()) ?? '';
    await page.locator('#field-employeeId').fill(EMP_NUMBER);

    await expect(identity).toContainText('In progress');
    const after = (await summaryCount(page).textContent()) ?? '';
    expect(after).not.toBe(before);
    expect(Number(after.split(' ')[0])).toBeGreaterThan(Number(before.split(' ')[0]));
  });

  test('completes every required item with the UI only and reaches Ready to create n of n', async ({ page }) => {
    // ---------------------------------------------------------------- Step 1
    await page.locator('#field-employeeId').fill(EMP_NUMBER);
    await page.locator('#field-firstName').fill('Playwright');
    await page.locator('#field-lastName').fill('Candidate');
    await page.locator('#field-workEmail').fill('playwright.candidate@example.test');

    const personal = page.locator('#sec-personal');
    await personal.getByRole('combobox', { name: /Nationality/ }).click();
    await personal.getByRole('combobox', { name: /Nationality/ }).pressSequentially('India');
    await page.keyboard.press('Enter');
    await personal.getByRole('radio', { name: 'Female' }).click();
    await personal.getByLabel(/Date of birth/).fill('1990-05-15');

    // ------------------------------------------------- Steps 2, 3, 4 and 5
    // These steps have no mandatory items; they are traversed with the UI.
    for (const step of [2, 3, 4, 5]) {
      await clickContinueTo(page, step);
    }

    // ---------------------------------------------------------------- Step 6
    await clickContinueTo(page, 6);
    const employment = page.locator('#sec-employment');
    await employment.getByLabel(/Joining date/).fill('2024-01-15');
    await employment.getByRole('radio', { name: 'PERMANENT' }).click();
    await page.locator('#field-companyName').fill('DIEZ Authority');
    await page.locator('#field-offerLetter').fill(`OFF-${EMP_NUMBER}`);

    const placement = page.locator('#sec-placement');
    await placement.getByRole('button', { name: /Search and select an organisation unit/ }).click();
    await placement.getByRole('option', { name: /Digital Services/ }).click();
    await placement.getByRole('combobox', { name: /Designation/ }).click();
    await placement.getByRole('combobox', { name: /Designation/ }).pressSequentially('Senior');
    await page.keyboard.press('Enter');
    await placement.getByRole('combobox', { name: /Grade/ }).click();
    await placement.getByRole('combobox', { name: /Grade/ }).pressSequentially('G7');
    await page.keyboard.press('Enter');
    await placement.getByRole('combobox', { name: /Reporting manager/ }).click();
    await placement.getByRole('combobox', { name: /Reporting manager/ }).pressSequentially('Layla');
    await page.keyboard.press('Enter');

    const workSetup = page.locator('#sec-workSetup');
    await workSetup.getByLabel(/Work location/).fill('Abu Dhabi HQ');
    await workSetup.getByRole('radio', { name: 'General Shift' }).click();
    await workSetup.getByRole('radio', { name: 'ONSITE' }).click();

    // ------------------------------------------------ Ready to create n of n
    const summary = summaryCount(page);
    await expect(summary).toHaveText('20 of 20');
    await expect(page.locator('aside')).toContainText('Requirements Satisfied');

    // ------------------------------------------------------------- Create it
    await page.locator('[data-testid="create-btn"]').click();
    await expect(page.locator('[data-testid="success-modal"]')).toBeVisible({
      timeout: 15000,
    });
    await expect(readyCounter(page)).toHaveText('Ready to create 20 of 20');
  });
});
