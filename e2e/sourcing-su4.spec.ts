import { test, expect, Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

test.describe.configure({ mode: 'serial' });

const adminStorageStatePath = path.resolve(__dirname, '../.test-output/admin-storage-state.json');

const evidenceDirs = [
  path.resolve(__dirname, '../docs/evidence/sourcing'),
  path.resolve(__dirname, '../../docs/evidence/sourcing'),
];

function ensureEvidenceDirs() {
  for (const dir of evidenceDirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

async function captureEvidence(page: Page, filename: string) {
  ensureEvidenceDirs();
  const firstPath = path.join(evidenceDirs[0], filename);
  await page.screenshot({ path: firstPath, fullPage: false });
  for (let i = 1; i < evidenceDirs.length; i++) {
    fs.copyFileSync(firstPath, path.join(evidenceDirs[i], filename));
  }
}

const webPort = process.env.E2E_WEB_PORT || 3000;

test.describe('SU4: Sourcing Settings & Configuration', () => {
  test.use({ storageState: adminStorageStatePath });

  test('F-8: Settings page: change the window default and brief template, preview updates, save with a reason, history shows it', async ({
    page,
  }) => {
    // 1. Navigate to Sourcing Settings
    await page.goto(`http://localhost:${webPort}/app/settings/sourcing`);

    // 2. Validate Page Title and Sections
    await expect(
      page.getByRole('heading', { name: /Sourcing Settings & Governance/i }),
    ).toBeVisible({ timeout: 25_000 });

    await expect(page.getByTestId('settings-group-window')).toBeVisible();
    await expect(page.getByTestId('settings-group-brief')).toBeVisible();
    await expect(page.getByTestId('settings-group-email')).toBeVisible();

    // Verify email group note
    await expect(
      page.getByText('Vendor email is off until a channel and a sender address are set.'),
    ).toBeVisible();

    // 3. Change Window Default Days
    const windowInput = page.locator('#setting-input-window_default_days');
    await expect(windowInput).toBeVisible();
    const currentDays = await windowInput.inputValue();
    const newDays = currentDays === '7' ? '6' : '7';
    await windowInput.fill(newDays);

    // 4. Update Brief Template
    const templateInput = page.locator('textarea[placeholder*="brief template"]');
    await expect(templateInput).toBeVisible();

    const currentTemplate = await templateInput.inputValue();
    const updatedTemplate =
      currentTemplate + '\n\nNote: Please adhere to DIEZA accreditation standards for {positions} {designation}.';
    await templateInput.fill(updatedTemplate);

    // 5. Verify Live Preview updates with sample values
    const previewContainer = page.getByTestId('brief-template-preview');
    await expect(previewContainer).toBeVisible();
    await expect(previewContainer).toContainText('Please adhere to DIEZA accreditation standards');

    // Sample values from registry: positions -> "4", designation -> "Event Coordinator"
    await expect(previewContainer).toContainText('4 Event Coordinator');

    // Screenshot 1: Template Preview
    await captureEvidence(page, 's6-template-preview.png');

    // 6. Verify Save Bar appears with unsaved modifications
    await expect(page.getByRole('region', { name: /actions toolbar/i })).toBeVisible();
    await expect(page.getByText(/unsaved modification/i)).toBeVisible();

    // Click "Review & Save"
    await page.getByRole('button', { name: /Review & Save/i }).click();

    // 7. Verify Review Dialog opens
    const reviewDialog = page.getByTestId('settings-review-dialog');
    await expect(reviewDialog).toBeVisible();
    await expect(reviewDialog.getByRole('heading', { name: /Review Configuration Changes/i })).toBeVisible();

    // Verify changed settings are shown in the review table
    await expect(reviewDialog.getByText('Working days vendors get, by default')).toBeVisible();
    await expect(reviewDialog.getByText('What vendors see about a requirement')).toBeVisible();

    // Screenshot 2: Review Dialog
    await captureEvidence(page, 's6-review-dialog.png');

    // 8. Provide Audit Reason and Confirm Save
    const reasonInput = reviewDialog.locator('#settings-audit-reason');
    await reasonInput.fill('Adjust default window to 7 days and update template disclaimer for Q4');

    const confirmButton = reviewDialog.getByRole('button', { name: /Confirm & Save/i });
    await expect(confirmButton).toBeEnabled();
    await confirmButton.click();

    // 9. Assert Success Notification and Dialog Dismissal
    await expect(page.getByText(/Sourcing settings saved successfully/i)).toBeVisible({ timeout: 20_000 });
    await expect(reviewDialog).not.toBeVisible();

    // 10. Open Audit History and Assert the saved change is listed
    await page.getByRole('button', { name: /Audit History/i }).click();

    const historyDialog = page.getByTestId('settings-history-dialog');
    await expect(historyDialog).toBeVisible();
    await expect(historyDialog.getByRole('heading', { name: /Sourcing Settings Audit History/i })).toBeVisible();

    // Check that the reason is visible in the audit trail
    await expect(
      historyDialog.getByText('Adjust default window to 7 days and update template disclaimer for Q4').first(),
    ).toBeVisible({ timeout: 15_000 });
  });
});
