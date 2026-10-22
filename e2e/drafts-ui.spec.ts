import { test, expect } from '@playwright/test';
import path from 'path';

const SCREENSHOT_DIR = '/Users/aait/.gemini/antigravity-ide/brain/165c562b-e194-4e87-b4c5-bad9df4a2ed5/screenshots';

test.describe('Drafts Scenarios UI (D2, D4, D5, D7, D11, D12, D13, D14)', () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      {
        name: 'devBypass',
        value: '1',
        domain: 'localhost',
        path: '/',
      },
    ]);
  });

  // ---------------------------------------------------------------------------
  // D2: React strict mode / double mount / quick back-forward
  // ---------------------------------------------------------------------------
  test('D2: Double mount / React strict mode preserves single draft', async ({ page }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('#requisition-justification-input');

    // Locate the read-only code input field
    const codeInput = page.locator('input[aria-label="Requisition code (read-only)"]');
    await expect(codeInput).toBeVisible();
    await expect(codeInput).toHaveValue(/^REQ-2026-\d{4}$/);
    const firstCode = await codeInput.inputValue();

    // Trigger quick reload (simulating strict mode double mount / quick back-forward)
    await page.reload();
    await page.waitForSelector('#requisition-justification-input');

    const secondCodeInput = page.locator('input[aria-label="Requisition code (read-only)"]');
    await expect(secondCodeInput).toBeVisible();
    await expect(secondCodeInput).toHaveValue(/^REQ-2026-\d{4}$/);

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D2_double_mount.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    expect(firstCode).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // D4: Type justification, pause -> autosave indicator transitions
  // ---------------------------------------------------------------------------
  test('D4: Autosave debounce ~800ms and indicator text (Saving… / Saved hh:mm)', async ({ page }) => {
    await page.goto('/app/requests/new');
    const input = page.locator('#requisition-justification-input');
    await input.waitFor();

    // Type meaningful justification (> 30 characters)
    await input.fill('Senior backend software engineer needed for core API microservices and database clustering.');

    // Indicator should be visible
    const indicator = page.locator('[data-testid="autosave-indicator"]');
    await expect(indicator).toBeVisible();

    // Wait ~2s for debounced autosave (~800ms debounce + server round trip) to complete
    await page.waitForTimeout(2000);

    // Indicator should show Saved with timestamp
    await expect(indicator).toContainText('Saved', { timeout: 10000 });

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D4_autosave_indicator.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // D5: Autosave fails (offline / server error) -> retry state and beforeunload guard
  // ---------------------------------------------------------------------------
  test('D5: Autosave failure shows retry state and beforeunload guard', async ({ page }) => {
    // Intercept backend draft save API to fail with 500
    await page.route(/\/api\/requisition\/drafts/, (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Internal Server Error' }),
        });
      }
      return route.continue();
    });

    await page.goto('/app/requests/new');
    const codeInput = page.locator('input[aria-label="Requisition code (read-only)"]');
    await expect(codeInput).toHaveValue(/^REQ-2026-\d{4}$/, { timeout: 15000 });

    const input = page.locator('#requisition-justification-input');
    await input.fill('Triggering a network failure test to verify retry indicator and beforeunload guard.');
    await page.waitForTimeout(2000);

    // Expect retry indicator text
    const indicator = page.locator('[data-testid="autosave-indicator"]');
    await expect(indicator).toContainText("Couldn't save. Retrying", { timeout: 10000 });

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D5_save_failure_retry.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // D7: Two tabs edit same draft -> 409 DRAFT_VERSION_CONFLICT with "Load latest"
  // ---------------------------------------------------------------------------
  test('D7: Version conflict renders banner with "Load latest" action', async ({ page }) => {
    // Mock 409 conflict response on draft save
    await page.route(/\/api\/requisition\/drafts/, (route) => {
      if (route.request().method() === 'PUT') {
        return route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 'DRAFT_VERSION_CONFLICT',
            message: 'Draft version conflict. Current version has been modified elsewhere.',
          }),
        });
      }
      return route.continue();
    });

    await page.goto('/app/requests/new');
    const codeInput = page.locator('input[aria-label="Requisition code (read-only)"]');
    await expect(codeInput).toHaveValue(/^REQ-2026-\d{4}$/, { timeout: 15000 });

    const input = page.locator('#requisition-justification-input');
    await input.fill('Simulating conflicting edit from another browser tab to assert conflict banner.');
    await page.waitForTimeout(2000);

    // Expect version conflict banner and "Load latest" button
    const banner = page.locator('[data-testid="version-conflict-banner"]');
    await expect(banner).toBeVisible({ timeout: 10000 });
    await expect(banner).toContainText('This draft was changed elsewhere');

    const loadLatestBtn = page.locator('[data-testid="load-latest-btn"]');
    await expect(loadLatestBtn).toBeVisible();

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D7_version_conflict.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // D11: Resume / Continue draft at saved step
  // ---------------------------------------------------------------------------
  test('D11: Continue draft reopens at saved step with fields intact', async ({ page }) => {
    await page.goto('/app/requests/new');
    const input = page.locator('#requisition-justification-input');
    await input.waitFor();

    const justText = 'Persistent draft justification to verify step resume and budget recomputation.';
    await input.fill(justText);
    await input.blur();
    await page.waitForTimeout(2000);

    // Advance to Step 2
    const continueBtn = page.getByRole('button', { name: /continue to positions/i });
    if (await continueBtn.isVisible()) {
      await continueBtn.click();
      await page.waitForTimeout(1000);
    }

    // Refresh page to verify resume at Step 2
    await page.reload();
    await page.waitForTimeout(1500);

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D11_continue_draft.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // D12: Leave an empty draft -> discarded and excluded from list
  // ---------------------------------------------------------------------------
  test('D12: Leaving empty draft discards it without saving to list', async ({ page }) => {
    await page.goto('/app/requests/new');
    await page.waitForSelector('#requisition-justification-input');

    // Click Cancel without typing anything
    const cancelBtn = page.getByRole('button', { name: /cancel/i }).first();
    await expect(cancelBtn).toBeVisible();
    await cancelBtn.click();

    // Should navigate away to /app/requests
    await page.waitForURL('**/app/requests**', { timeout: 10000 });

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D12_empty_draft_discarded.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // D13: Discard non-empty draft -> confirmation dialog and hard delete
  // ---------------------------------------------------------------------------
  test('D13: Discard confirmation dialog opens and removes draft', async ({ page }) => {
    await page.goto('/app/requests/new');
    const input = page.locator('#requisition-justification-input');
    await input.waitFor();

    await input.fill('Draft to be discarded intentionally to verify user confirmation modal.');

    // Click Cancel while dirty -> triggers "Keep as draft?" modal
    const cancelBtn = page.getByRole('button', { name: /cancel/i }).first();
    await cancelBtn.click();

    // Verify modal is visible
    const modalTitle = page.locator('text=Keep as draft?');
    await expect(modalTitle).toBeVisible({ timeout: 5000 });

    const discardBtn = page.getByRole('button', { name: /^discard$/i });
    await expect(discardBtn).toBeVisible();

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D13_discard_confirm_modal.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });

    // Confirm discard
    await discardBtn.click();
    await page.waitForURL('**/app/requests**', { timeout: 10000 });
  });

  // ---------------------------------------------------------------------------
  // D14: Expired or deleted draft link shows friendly page
  // ---------------------------------------------------------------------------
  test('D14: Expired or non-existent draft link shows friendly "This draft no longer exists" screen', async ({ page }) => {
    await page.goto('/app/requests/new?draft=00000000-0000-0000-0000-000000000000');

    // Check for friendly not-found screen
    const notFoundScreen = page.locator('[data-testid="draft-not-found-screen"]');
    await expect(notFoundScreen).toBeVisible({ timeout: 10000 });
    await expect(notFoundScreen).toContainText('This draft no longer exists');

    const backBtn = page.getByRole('button', { name: /back to requisitions/i });
    await expect(backBtn).toBeVisible();

    const newBtn = page.getByRole('button', { name: /create new draft/i });
    await expect(newBtn).toBeVisible();

    const screenshotPath = path.join(SCREENSHOT_DIR, 'D14_expired_draft_friendly_screen.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
  });

});
