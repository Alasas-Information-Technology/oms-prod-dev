import { test, expect, Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { runSqlQuery } from './db-helper';

test.describe.configure({ mode: 'serial' });

const sourcingStorageStatePath = path.resolve(__dirname, '../.test-output/sourcing-storage-state.json');
const hrStorageStatePath = path.resolve(__dirname, '../.test-output/hr-storage-state.json');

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

function restoreDevCaseI02() {
  try {
    runSqlQuery(`
      DISABLE TRIGGER sourcing.TR_Sourcing_Events_Append_Only ON sourcing.tbl_Sourcing_Events;
      UPDATE sourcing.tbl_Sourcing_Cases SET status = 'COLLECTING' WHERE case_id = 'D1000000-0000-0000-0000-000000000022';
      UPDATE sourcing.tbl_Invitations SET status = 'ACCEPTED', deadline_at = original_deadline_at, extended_count = 0 WHERE case_id = 'D1000000-0000-0000-0000-000000000022' AND invitation_id != 'D1000000-0000-0000-0000-000000000033';
      UPDATE sourcing.tbl_Invitations SET status = 'DECLINED', deadline_at = original_deadline_at, extended_count = 0 WHERE invitation_id = 'D1000000-0000-0000-0000-000000000033';
      ENABLE TRIGGER sourcing.TR_Sourcing_Events_Append_Only ON sourcing.tbl_Sourcing_Events;
    `);
  } catch {}
}

const webPort = process.env.E2E_WEB_PORT || 3000;
const apiPort = process.env.E2E_API_PORT || 4000;

test.beforeAll(async () => {
  restoreDevCaseI02();

  // Ensure HR storage state exists
  if (!fs.existsSync(hrStorageStatePath)) {
    try {
      const hrRes = await fetch(`http://127.0.0.1:${apiPort}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'mariam.zaabi@diez.ae',
          password: process.env.E2E_ADMIN_PASSWORD || 'Admin@123',
          confirmRevokeOldest: true,
        }),
      });
      if (hrRes.ok) {
        const body = await hrRes.json();
        const hrToken = body.data?.accessToken;
        if (hrToken) {
          const hrState = {
            cookies: [
              {
                name: 'oms_access_token',
                value: hrToken,
                domain: 'localhost',
                path: '/',
                expires: -1,
                httpOnly: false,
                secure: false,
                sameSite: 'Lax',
              },
              {
                name: 'oms_access_token',
                value: hrToken,
                domain: '127.0.0.1',
                path: '/',
                expires: -1,
                httpOnly: false,
                secure: false,
                sameSite: 'Lax',
              },
            ],
            origins: [],
          };
          fs.writeFileSync(hrStorageStatePath, JSON.stringify(hrState, null, 2), 'utf8');
        }
      }
    } catch {}
  }

  // Pre-warm pages
  let aishaToken = '';
  if (fs.existsSync(sourcingStorageStatePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(sourcingStorageStatePath, 'utf8'));
      aishaToken = data.cookies?.[0]?.value || '';
    } catch {}
  }

  await Promise.all([
    fetch(`http://localhost:${webPort}/app/sourcing/overview`, {
      headers: { Cookie: `oms_access_token=${aishaToken}` },
    }).catch(() => {}),
    fetch(`http://localhost:${webPort}/app/sourcing/D1000000-0000-0000-0000-000000000022`, {
      headers: { Cookie: `oms_access_token=${aishaToken}` },
    }).catch(() => {}),
    fetch(`http://localhost:${webPort}/api/sourcing/cases/D1000000-0000-0000-0000-000000000022`, {
      headers: { Cookie: `oms_access_token=${aishaToken}` },
    }).catch(() => {}),
    fetch(`http://localhost:${webPort}/api/sourcing/overview`, {
      headers: { Cookie: `oms_access_token=${aishaToken}` },
    }).catch(() => {}),
  ]);
});

test.afterAll(async () => {
  restoreDevCaseI02();
});

test.describe('SU3 - Case Owner Actions & S4 Overview', () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    baseURL: `http://localhost:${process.env.E2E_WEB_PORT || 3000}`,
    storageState: sourcingStorageStatePath,
  });

  test('F-3: Extend one vendor, then close collection (and capture S4 overview)', async ({ page }) => {
    test.setTimeout(120000);

    // 1. Visit S4 Sourcing Overview and capture evidence
    await page.goto('/app/sourcing/overview');
    await expect(page.getByRole('heading', { name: 'Sourcing Overview' })).toBeVisible({ timeout: 35000 });
    await expect(page.getByRole('heading', { name: /Sourcing Cases/i })).toBeVisible({ timeout: 35000 });
    await expect(page.getByRole('heading', { name: /Accredited Vendor Response Performance/i })).toBeVisible({ timeout: 35000 });

    // Verify presence of dev case REQ-DEV-I02 in overview
    await expect(page.getByText('REQ-DEV-I02')).toBeVisible({ timeout: 35000 });

    // Capture screenshot: s4-overview.png
    await captureEvidence(page, 's4-overview.png');

    // 2. Open S2 Sourcing Case Detail (REQ-DEV-I02)
    await page.goto('/app/sourcing/D1000000-0000-0000-0000-000000000022');
    await expect(page.getByRole('heading', { name: /REQ-DEV-I02/i })).toBeVisible({ timeout: 25000 });
    await expect(page.getByText('Interim Operations Project Manager')).toBeVisible();

    // Verify collection board rows
    const sandstoneRow = page.getByRole('row', { name: /Sandstone Staffing Services LLC/i });
    await expect(sandstoneRow).toBeVisible({ timeout: 15000 });

    // 3. Extend one vendor (Sandstone) from row menu
    const rowMenuBtn = sandstoneRow.getByRole('button', { name: /Actions for Sandstone Staffing Services LLC/i });
    await expect(rowMenuBtn).toBeVisible();
    await rowMenuBtn.click();

    const extendMenuItem = page.getByRole('menuitem', { name: 'Extend deadline' });
    await expect(extendMenuItem).toBeVisible();
    await extendMenuItem.click();

    // Extend dialog opens
    const extendDialog = page.getByRole('dialog', { name: /Extend deadline for Sandstone Staffing/i });
    await expect(extendDialog).toBeVisible();

    // Fill working days and reason
    const daysInput = extendDialog.getByLabel(/Additional working days/i);
    await daysInput.fill('2');

    const reasonInput = extendDialog.getByLabel(/Reason for extension/i);
    await reasonInput.fill('Candidate screening extension requested by agency');

    const confirmExtendBtn = extendDialog.getByRole('button', { name: 'Confirm extension' });
    await expect(confirmExtendBtn).toBeEnabled();
    await confirmExtendBtn.click();

    // Confirm dialog closes and toast / update appears
    await expect(page.getByText(/Extended deadline for Sandstone Staffing/i)).toBeVisible({ timeout: 35000 });

    // 4. Close collection
    const closeBtn = page.getByRole('button', { name: 'Close collection' });
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();

    // Confirm dialog with spec 6.2 sentence
    const closeDialog = page.getByRole('alertdialog');
    await expect(closeDialog).toBeVisible();
    await expect(closeDialog.getByText(/Close collection\? Vendors can no longer upload\./i)).toBeVisible();

    const confirmCloseBtn = closeDialog.getByRole('button', { name: 'Close collection' });
    await confirmCloseBtn.click();

    // Verify toast
    await expect(page.getByText('Collection closed successfully.')).toBeVisible({ timeout: 35000 });

    // Case should now reflect closed collection or CVs received
    await expect(page.getByText(/CVs received|Collection ended/i).first()).toBeVisible({ timeout: 35000 });
  });
});

test.describe('SU3 - HR Blind Review (Masking Rule M1)', () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    baseURL: `http://localhost:${process.env.E2E_WEB_PORT || 3000}`,
    storageState: hrStorageStatePath,
  });

  test('F-7: HR sees the CVs tab without a vendor column', async ({ page }) => {
    test.setTimeout(80000);

    // Open REQ-DEV-I02 as HR user (Mariam Al Zaabi)
    await page.goto('/app/sourcing/D1000000-0000-0000-0000-000000000022');
    await expect(page.getByRole('heading', { name: /REQ-DEV-I02/i })).toBeVisible({ timeout: 25000 });

    // Verify CVs tab button is visible
    const cvsTab = page.getByRole('button', { name: /CVs/i });
    await expect(cvsTab).toBeVisible({ timeout: 25000 });
    await cvsTab.click();

    // Verify candidate table loads with candidates
    await expect(page.getByText('C-0001')).toBeVisible({ timeout: 35000 });

    // Verify CV download button is available
    await expect(page.getByRole('link', { name: /Download CV/i }).first()).toBeVisible({ timeout: 15000 });

    // M1 Masking Rule: Assert that NO column header matches "Vendor"
    const vendorHeader = page.getByRole('columnheader', { name: /^vendor$/i });
    await expect(vendorHeader).toHaveCount(0);

    // Capture screenshot: s5-cvs-tab-hr.png
    await captureEvidence(page, 's5-cvs-tab-hr.png');
  });
});
