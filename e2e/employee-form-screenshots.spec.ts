import { test, expect } from '@playwright/test';
import path from 'path';

const EVIDENCE_DIR = path.resolve(process.cwd(), 'docs/evidence/employee-form');
const EMP_ID = `EMP-EVD-${Date.now()}`;

test.describe('Employee Form Evidence Screenshots', () => {
  test('captures empty, partly filled and complete states for all steps', async ({ page, context }) => {
    await context.addCookies([
      {
        name: 'devBypass',
        value: '1',
        domain: 'localhost',
        path: '/',
      },
    ]);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/app/employees/new');
    await expect(page.locator('[data-testid="step-1-heading"]')).toBeVisible({ timeout: 15000 });

    // =========================================================================
    // STEP 1: Identity & Personal
    // =========================================================================
    // 1. Empty state
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-1-empty.png'), fullPage: true });

    // 2. Partly filled
    await page.locator('#field-firstName').fill('Sarah');
    await page.locator('#field-lastName').fill('Al-Mansoor');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-1-partly-filled.png'), fullPage: true });

    // 3. Complete
    await page.locator('#field-employeeId').fill(EMP_ID);
    await page.locator('#field-workEmail').fill('sarah.almansoor@diez.ae');
    const personal = page.locator('#sec-personal');
    await personal.getByRole('combobox', { name: /Nationality/ }).click();
    await personal.getByRole('combobox', { name: /Nationality/ }).pressSequentially('India');
    await page.keyboard.press('Enter');
    await personal.getByRole('radio', { name: 'Female' }).click();
    await personal.getByLabel(/Date of birth/).fill('1992-04-12');

    const contact = page.locator('#sec-contact');
    await contact.getByLabel(/Present flat/).fill('Apt 402');
    await contact.getByLabel(/Present building/).fill('Al Wasl Tower');
    await contact.getByLabel(/Present postal code/).fill('00000');
    await contact.getByRole('combobox', { name: /Present country/ }).click();
    await contact.getByRole('combobox', { name: /Present country/ }).pressSequentially('United Arab Emirates');
    await page.keyboard.press('Enter');
    await contact.getByLabel(/Present city/).fill('Dubai');
    await contact.locator('input[type="tel"]').fill('50 123 4567');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-1-complete.png'), fullPage: true });

    // Navigate to Step 2
    await page.locator('[data-testid="continue-btn"]').click();
    await expect(page.locator('[data-testid="step-2-heading"]')).toBeVisible({ timeout: 10000 });

    // =========================================================================
    // STEP 2: Qualification & Experience
    // =========================================================================
    // 1. Empty state
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-2-empty.png'), fullPage: true });

    // 2. Partly filled
    const qualSec = page.locator('#sec-qualification');
    await qualSec.getByRole('button', { name: /Add qualification/i }).click();
    await qualSec.getByRole('combobox', { name: /Qualification/i }).click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await qualSec.getByLabel(/Institution/i).fill('Dubai University');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-2-partly-filled.png'), fullPage: true });

    // 3. Complete
    await qualSec.getByRole('button', { name: /Save entry/i }).click();
    // Mark experience, skills, awards none or complete
    const expSec = page.locator('#sec-experience');
    if (await expSec.getByRole('button', { name: /None recorded/i }).isVisible().catch(() => false)) {
      await expSec.getByRole('button', { name: /None recorded/i }).click();
    }
    const skillSec = page.locator('#sec-skills');
    if (await skillSec.getByRole('button', { name: /None recorded/i }).isVisible().catch(() => false)) {
      await skillSec.getByRole('button', { name: /None recorded/i }).click();
    }
    const awardSec = page.locator('#sec-awards');
    if (await awardSec.getByRole('button', { name: /None recorded/i }).isVisible().catch(() => false)) {
      await awardSec.getByRole('button', { name: /None recorded/i }).click();
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-2-complete.png'), fullPage: true });

    // Navigate to Step 3
    await page.locator('[data-testid="continue-btn"]').click();
    await expect(page.locator('[data-testid="step-3-heading"]')).toBeVisible({ timeout: 10000 });

    // =========================================================================
    // STEP 3: Family & Sponsorship
    // =========================================================================
    // 1. Empty state
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-3-empty.png'), fullPage: true });

    // 2. Partly filled
    const familySec = page.locator('#sec-family');
    await familySec.getByRole('button', { name: /Add family member/i }).click();
    await familySec.getByLabel(/Name/i).fill('Omar Al-Mansoor');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-3-partly-filled.png'), fullPage: true });

    // 3. Complete
    await familySec.getByRole('button', { name: /Save entry/i }).click();
    const relLeave = page.locator('#sec-religiousLeave');
    if (await relLeave.getByRole('button', { name: /Not applicable/i }).isVisible().catch(() => false)) {
      await relLeave.getByRole('button', { name: /Not applicable/i }).click();
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-3-complete.png'), fullPage: true });

    // Navigate to Step 4
    await page.locator('[data-testid="continue-btn"]').click();
    await expect(page.locator('[data-testid="step-4-heading"]')).toBeVisible({ timeout: 10000 });

    // =========================================================================
    // STEP 4: Documents
    // =========================================================================
    // 1. Empty state
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-4-empty.png'), fullPage: true });

    // 2. Partly filled (upload file)
    await page.locator('#sec-documents input[type="file"]').first().setInputFiles({
      name: 'passport-copy.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 sample file content for testing'),
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-4-partly-filled.png'), fullPage: true });

    // 3. Complete
    const docSec = page.locator('#sec-documents');
    const docType = docSec.getByRole('combobox', { name: /Document type/i });
    if (await docType.isVisible().catch(() => false)) {
      await docType.click();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      const docNum = docSec.getByLabel(/Document number/i);
      if (await docNum.isVisible().catch(() => false)) {
        await docNum.fill('A12345678');
      }
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-4-complete.png'), fullPage: true });

    // Navigate to Step 5
    await page.locator('[data-testid="continue-btn"]').click();
    await expect(page.locator('[data-testid="step-5-heading"]')).toBeVisible({ timeout: 10000 });

    // =========================================================================
    // STEP 5: Benefits & Tenancy
    // =========================================================================
    // 1. Empty state
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-5-empty.png'), fullPage: true });

    // 2. Partly filled
    const benefitsSec = page.locator('#sec-benefits');
    await benefitsSec.getByRole('button', { name: 'Medical' }).click();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-5-partly-filled.png'), fullPage: true });

    // 3. Complete
    const tenancySec = page.locator('#sec-tenancy');
    if (await tenancySec.getByRole('button', { name: /None/i }).isVisible().catch(() => false)) {
      await tenancySec.getByRole('button', { name: /None/i }).click();
    }
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-5-complete.png'), fullPage: true });

    // Navigate to Step 6
    await page.locator('[data-testid="continue-btn"]').click();
    await expect(page.locator('[data-testid="step-6-heading"]')).toBeVisible({ timeout: 10000 });

    // =========================================================================
    // STEP 6: Employment & Setup
    // =========================================================================
    // 1. Empty state
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-6-empty.png'), fullPage: true });

    // 2. Partly filled
    const empSec = page.locator('#sec-employment');
    await empSec.getByLabel(/Joining date/).fill('2024-02-01');
    await empSec.getByRole('radio', { name: 'PERMANENT' }).click();
    await page.locator('#field-companyName').fill('DIEZ Authority');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-6-partly-filled.png'), fullPage: true });

    // 3. Complete
    await page.locator('#field-offerLetter').fill(`OFF-${EMP_ID}`);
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
    await workSetup.getByLabel(/Work location/).fill('Dubai Airport Freezone Headquarters');
    await workSetup.getByRole('radio', { name: 'General Shift' }).click();
    await workSetup.getByRole('radio', { name: 'ONSITE' }).click();

    await expect(page.locator('aside').getByText(/^\d+ of \d+$/).first()).toHaveText('20 of 20', { timeout: 10000 });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'step-6-complete.png'), fullPage: true });
  });
});
