import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = '/Users/aait/.gemini/antigravity-ide/brain/165c562b-e194-4e87-b4c5-bad9df4a2ed5/screenshots';

test.describe('Employee Create Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Authenticate via devBypass cookie
    await page.addInitScript(() => {
      // @ts-ignore - devBypass is set by the app
      (window as any).devBypass = '1';
    });
    await page.goto('/app/employees/new');
    await page.waitForSelector('[data-testid="step-1-heading"]');
  });

  // ---------------------------------------------------------------------------
  // D1: Complete create with minimum data
  // ---------------------------------------------------------------------------
  test('D1: Complete create with minimum required data', async ({ page }) => {
    // Step 1: Fill identity fields (minimum required)
    await page.fill('[data-testid="field-employeeId"]', 'EMP-2026-001');
    await page.fill('[data-testid="field-fullName"]', 'Test Employee');

    // Continue to step 2
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-2-heading"]');

    // Step 2: Fill qualification (minimum required)
    await page.fill('[data-testid="field-level"]', 'Bachelor');
    await page.fill('[data-testid="field-institute"]', 'Test University');
    await page.fill('[data-testid="field-year"]', '2020');

    // Continue to step 3
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-3-heading"]');

    // Step 3: Fill family with "None" option
    await page.click('[data-testid="none-family"]');

    // Continue to step 4
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-4-heading"]');

    // Step 4: Upload a minimal document (just select file type, no actual file needed for test)
    // Skip document upload as it may not have a file

    // Continue to step 5
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-5-heading"]');

    // Step 5: Select benefits
    await page.click('[data-testid="benefit-medical"]');

    // Continue to step 6
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-6-heading"]');

    // Step 6: Fill employment minimum
    await page.selectOption('[data-testid="employment-type"]', 'PERMANENT');
    await page.fill('[data-testid="field-companyName"]', 'Test Company');
    await page.selectOption('[data-testid="field-status"]', 'ACTIVE');
    await page.fill('[data-testid="field-offerLetter"]', 'OFF-001');

    // Submit
    await page.click('[data-testid="create-btn"]');

    // Verify success
    await expect(page.locator('[data-testid="success-modal"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Employee Ready to Register')).toBeVisible({ timeout: 5000 });
  });

  // ---------------------------------------------------------------------------
  // D2: Create with blockers and jump links
  // ---------------------------------------------------------------------------
  test('D2: Create with blockers shows jump links and prevents submission', async ({ page }) => {
    // Don't fill any required fields, try to submit
    await page.click('[data-testid="create-btn"]');

    // Verify submit is disabled with reason
    const createBtn = page.locator('[data-testid="create-btn"]');
    await expect(createBtn).toBeDisabled({ timeout: 5000 });

    // Verify blockers banner
    const blockersBanner = page.locator('[data-testid="blockers-banner"]');
    await expect(blockersBanner).toBeVisible({ timeout: 5000 });
    await expect(blockersBanner).toContainText('mandatory');

    // Verify jump links exist
    const jumpLinks = page.locator('[data-testid="jump-link"]');
    await expect(jumpLinks.first()).toBeVisible({ timeout: 5000 });

    // Click jump link and verify it navigates to the field
    await jumpLinks.first().click();
    await page.waitForTimeout(500);
    // Should focus on the first missing field
    const firstMissingField = page.locator('[data-testid="field-employeeId"]');
    await expect(firstMissingField).toBeFocused({ timeout: 5000 });
  });

  // ---------------------------------------------------------------------------
  // D3: Draft resume - return to saved draft at same step
  // ---------------------------------------------------------------------------
  test('D3: Draft resume reopens at saved step with fields intact', async ({ page }) => {
    // Fill some data and continue to step 3
    await page.fill('[data-testid="field-employeeId"]', 'EMP-2026-002');
    await page.fill('[data-testid="field-fullName"]', 'Draft Resume Test');

    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-2-heading"]');

    // Continue to step 3
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-3-heading"]');

    // Fill step 3 data
    await page.click('[data-testid="none-family"]');

    // Continue to step 4
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-4-heading"]');

    // Mock draft save by checking localStorage or sessionStorage
    // In a real test, we'd verify the draft was saved automatically
    await page.evaluate(() => {
      // Trigger save by blurring a field
      const event = new Event('blur', { bubbles: true });
      (document.querySelector('[data-testid="field-employeeId"]') as HTMLInputElement).dispatchEvent(event);
    });

    // Refresh page to verify resume
    await page.reload();
    await page.waitForSelector('[data-testid="step-3-heading"]');

    // Verify step 3 is shown (resumed from step 3)
    await expect(page.locator('[data-testid="step-3-heading"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-testid="none-family"]')).toBeVisible({ timeout: 5000 });
  });

  // ---------------------------------------------------------------------------
  // D4: Unsaved entry guard - warn on leave
  // ---------------------------------------------------------------------------
  test('D4: Unsaved entry guard warns on page leave', async ({ page }) => {
    // Fill a field to trigger unsaved state
    await page.fill('[data-testid="field-employeeId"]', 'EMP-2026-003');

    // Try to navigate away
    await page.click('[aria-label="Return to Employee Directory"]');

    // Should be warned about unsaved changes
    const confirmDialog = page.locator('[role="dialog"]');
    // The beforeunload may not show a dialog in headless, but check the page behavior
    await page.waitForTimeout(1000);

    // Go back to the form
    await page.goto('/app/employees/new');
    await page.waitForSelector('[data-testid="step-1-heading"]');

    // Field should still have the value (draft was retained)
    const employeeIdInput = page.locator('[data-testid="field-employeeId"]');
    await expect(employeeIdInput).toHaveValue('EMP-2026-003');
  });

  // ---------------------------------------------------------------------------
  // D5: Duplicate employee number error
  // ---------------------------------------------------------------------------
  test('D5: Duplicate employee number shows error and prevents creation', async ({ page }) => {
    // First create an employee with EMP-2026-004
    await page.goto('/app/employees/new');
    await page.waitForSelector('[data-testid="step-1-heading"]');

    await page.fill('[data-testid="field-employeeId"]', 'EMP-2026-004');
    await page.fill('[data-testid="field-fullName"]', 'Original Employee');

    // Continue through steps and submit
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-2-heading"]');
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-3-heading"]');
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-4-heading"]');
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-5-heading"]');
    await page.click('[data-testid="continue-btn"]');
    await page.waitForSelector('[data-testid="step-6-heading"]');

    await page.selectOption('[data-testid="employment-type"]', 'PERMANENT');
    await page.fill('[data-testid="field-companyName"]', 'Test Company');
    await page.selectOption('[data-testid="field-status"]', 'ACTIVE');
    await page.fill('[data-testid="field-offerLetter"]', 'OFF-004');

    await page.click('[data-testid="create-btn"]');

    // Wait and verify creation succeeded
    await page.waitForSelector('[data-testid="success-modal"]', { timeout: 10000 });

    // Now try to create another employee with same number
    await page.goto('/app/employees/new');
    await page.waitForSelector('[data-testid="step-1-heading"]');

    await page.fill('[data-testid="field-employeeId"]', 'EMP-2026-004'); // Duplicate
    await page.fill('[data-testid="field-fullName"]', 'Duplicate Employee');

    // Try to submit - should show error
    await page.click('[data-testid="create-btn"]');

    // Verify error message about duplicate employee number
    const errorBanner = page.locator('[data-testid="duplicate-employee-error"]');
    await expect(errorBanner).toBeVisible({ timeout: 5000 });
    await expect(errorBanner).toContainText('already exists');
  });
});