import { test, expect, Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { loginToken } from './request-flow-helpers';
import { runSqlQuery } from './db-helper';

test.describe.configure({ mode: 'serial' });

const storageStatePath = path.resolve(__dirname, '../.test-output/sourcing-storage-state.json');

test.use({
  viewport: { width: 1440, height: 900 },
  baseURL: `http://localhost:${process.env.E2E_WEB_PORT || 3000}`,
  storageState: storageStatePath,
});

test.setTimeout(60000);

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

function resetDevCaseX01() {
  try {
    runSqlQuery(`
      DISABLE TRIGGER sourcing.TR_Sourcing_Events_Append_Only ON sourcing.tbl_Sourcing_Events;
      DELETE FROM sourcing.tbl_Sourcing_Events WHERE case_id = 'D1000000-0000-0000-0000-000000000021';
      DELETE FROM sourcing.tbl_Invitations WHERE case_id = 'D1000000-0000-0000-0000-000000000021';
      UPDATE sourcing.tbl_Sourcing_Cases SET status = 'TO_INVITE' WHERE case_id = 'D1000000-0000-0000-0000-000000000021';
      ENABLE TRIGGER sourcing.TR_Sourcing_Events_Append_Only ON sourcing.tbl_Sourcing_Events;
    `);
  } catch (e) {
    console.error('Failed to reset REQ-DEV-X01:', e);
  }
}

test.beforeAll(async () => {
  resetDevCaseX01();
  const webPort = process.env.E2E_WEB_PORT || 3000;
  try {
    const token = await loginToken('aisha.rahman@diez.ae', 'Admin@123');
    // Pre-warm Next.js pages and API
    await Promise.all([
      fetch(`http://localhost:${webPort}/api/sourcing/cases?tab=COLLECTING&scope=all`, { headers: { Cookie: `oms_access_token=${token}` } }).catch(() => {}),
      fetch(`http://localhost:${webPort}/app/sourcing?tab=COLLECTING&scope=all`, { headers: { Cookie: `oms_access_token=${token}` } }).catch(() => {}),
      fetch(`http://localhost:${webPort}/app/sourcing/D1000000-0000-0000-0000-000000000021`, { headers: { Cookie: `oms_access_token=${token}` } }).catch(() => {}),
      fetch(`http://localhost:${webPort}/api/sourcing/cases/D1000000-0000-0000-0000-000000000021/eligible-vendors`, { headers: { Cookie: `oms_access_token=${token}` } }).catch(() => {}),
    ]);
  } catch (err) {
    console.warn('Pre-warming pages failed:', err);
  }
});

test.afterAll(async () => {
  resetDevCaseX01();
});

test('F-1: My sourcing opens on the right tab with counts', async ({ page }) => {
  await page.goto('/app/sourcing?tab=COLLECTING&scope=all');

  // Verify page header
  await expect(page.getByRole('heading', { name: /Vendor Invitations|My sourcing/i })).toBeVisible({ timeout: 25000 });

  // Wait for loading to finish
  await expect(page.getByText('Loading sourcing cases...')).toHaveCount(0, { timeout: 35000 });

  // Verify all 4 tab buttons exist with counts
  const toInviteTab = page.getByRole('button', { name: /To invite/i });
  const collectingTab = page.getByRole('button', { name: /Collecting/i });
  const cvsReceivedTab = page.getByRole('button', { name: /CVs received/i });
  const closedTab = page.getByRole('button', { name: /Closed/i });

  await expect(toInviteTab).toBeVisible();
  await expect(collectingTab).toBeVisible();
  await expect(cvsReceivedTab).toBeVisible();
  await expect(closedTab).toBeVisible();

  // Verify REQ-DEV-I02 in Collecting tab
  await expect(page.getByText('REQ-DEV-I02')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Interim Operations Project Manager')).toBeVisible();

  // Next action: "Follow up"
  const followUpBtn = page.getByRole('button', { name: 'Follow up' }).or(page.getByRole('link', { name: 'Follow up' }));
  await expect(followUpBtn.first()).toBeVisible();

  // Take screenshot 1: s1-collecting.png
  await captureEvidence(page, 's1-collecting.png');
});

test('F-2: Invite 2 vendors from the TO_INVITE dev case and see both on the board', async ({ page }) => {
  // Open REQ-DEV-X01 case detail directly
  await page.goto('/app/sourcing/D1000000-0000-0000-0000-000000000021');

  // Verify header facts
  await expect(page.getByRole('heading', { name: 'REQ-DEV-X01' })).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('Seasonal Event Coordinator')).toBeVisible();
  await expect(page.getByText('No vendors invited yet')).toBeVisible();

  // Verify stage line
  const stageLine = page.locator('[data-testid="stage-line"]');
  await expect(stageLine).toBeVisible({ timeout: 15000 });
  await expect(stageLine).toContainText('Invite');
  await expect(stageLine).toContainText('Collect');
  await expect(stageLine).toContainText('CVs received');

  // Click board action: "Invite vendors"
  const openInviteDialogBtn = page.getByRole('button', { name: 'Invite vendors' });
  await expect(openInviteDialogBtn).toBeVisible();
  await openInviteDialogBtn.click();

  // Verify dialog opens
  const dialog = page.getByRole('dialog', { name: 'Invite vendors' });
  await expect(dialog).toBeVisible();

  // Verify eligible vendors list
  await expect(dialog.getByText('Sandstone Staffing Services LLC')).toBeVisible({ timeout: 15000 });
  await expect(dialog.getByText('Corniche Workforce Solutions')).toBeVisible();

  // Verify collapsible "Can't be invited"
  const cantInviteTrigger = dialog.getByRole('button', { name: /Can't be invited/i });
  await expect(cantInviteTrigger).toBeVisible();
  await cantInviteTrigger.click();

  // Verify ineligible reasons are visible
  await expect(
    dialog.getByText('Trade licence expired').or(dialog.getByText('EXPIRED_TRADE_LICENSE')),
  ).toBeVisible();

  // Select 1 vendor: Sandstone Staffing Services LLC
  const v01Checkbox = dialog.getByLabel('Select Sandstone Staffing Services LLC');
  await v01Checkbox.click();

  // Single-source reason must appear
  const singleSourceInput = dialog.getByLabel('Single-source reason');
  await expect(singleSourceInput).toBeVisible({ timeout: 10000 });

  // Verify deadline sentence updates with window change
  const windowDaysInput = dialog.getByLabel(/Window \(working days\)/i);
  await windowDaysInput.fill('7');
  await expect(dialog.getByText(/Deadline.*(working days|Dubai time)/i)).toBeVisible({ timeout: 15000 });

  // Select 2nd vendor: Corniche Workforce Solutions
  const v02Checkbox = dialog.getByLabel('Select Corniche Workforce Solutions');
  await v02Checkbox.click();

  // Single-source reason must disappear
  await expect(singleSourceInput).toHaveCount(0);

  // Submit button must update to "Invite 2 vendors"
  const submitBtn = dialog.getByRole('button', { name: 'Invite 2 vendors' });
  await expect(submitBtn).toBeVisible();
  await expect(submitBtn).toBeEnabled();

  // Submit invitations
  await submitBtn.click();

  // Toast confirmation
  await expect(page.getByText('Invited 2 vendors.')).toBeVisible({ timeout: 20000 });

  // Dialog must close
  await expect(dialog).toBeHidden();

  // Board should now show both invited vendors
  await expect(page.getByText('Sandstone Staffing Services LLC')).toBeVisible({ timeout: 20000 });
  await expect(page.getByText('Corniche Workforce Solutions')).toBeVisible();

  // Take screenshot 2: s2-board.png
  await captureEvidence(page, 's2-board.png');
});
