import { test, expect, Page } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { loginToken } from './request-flow-helpers';
import { runSqlQuery } from './db-helper';

test.describe.configure({ mode: 'serial' });

const vendorStorageStatePath = path.resolve(__dirname, '../.test-output/vendor-storage-state.json');

test.use({
  viewport: { width: 1440, height: 900 },
  baseURL: `http://localhost:${process.env.E2E_WEB_PORT || 3000}`,
  storageState: vendorStorageStatePath,
});

test.setTimeout(180000);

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

let activeInvitationId = '';

function resetDevCaseX01() {
  try {
    runSqlQuery(`
      DISABLE TRIGGER sourcing.TR_Sourcing_Events_Append_Only ON sourcing.tbl_Sourcing_Events;
      DELETE FROM sourcing.tbl_Sourcing_Events WHERE case_id = 'D1000000-0000-0000-0000-000000000021';
      DELETE FROM sourcing.tbl_Candidates WHERE case_id = 'D1000000-0000-0000-0000-000000000021';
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

  const apiPort = process.env.E2E_API_PORT || 4000;
  const webPort = process.env.E2E_WEB_PORT || 3000;

  // Invite DEV-V01 from Aisha Rahman through the API
  const aishaToken = await loginToken('aisha.rahman@diez.ae', 'Admin@123');
  const inviteRes = await fetch(`http://localhost:${apiPort}/api/v1/sourcing/cases/D1000000-0000-0000-0000-000000000021/invitations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${aishaToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      vendorIds: ['D0000001-0000-0000-0000-000000000001'],
      windowDays: 5,
      cvLimit: 10,
      singleSourceReason: 'Specialized seasonal coordinator needed for immediate deployment.',
    }),
  });
  const inviteData = await inviteRes.json();
  const boardItem = inviteData.data?.board?.[0];
  if (boardItem?.invitationId) {
    activeInvitationId = boardItem.invitationId;
  }

  // Pre-warm vendor pages using existing token from storageState
  let raniaToken = '';
  if (fs.existsSync(vendorStorageStatePath)) {
    try {
      const stateData = JSON.parse(fs.readFileSync(vendorStorageStatePath, 'utf8'));
      raniaToken = stateData.cookies?.[0]?.value || '';
    } catch {}
  }

  await Promise.all([
    fetch(`http://localhost:${webPort}/vendor/requisitions?tab=OPEN`, { headers: { Cookie: `oms_access_token=${raniaToken}` } }).catch(() => {}),
    fetch(`http://localhost:${webPort}/vendor/requisitions?tab=ANSWERED`, { headers: { Cookie: `oms_access_token=${raniaToken}` } }).catch(() => {}),
    fetch(`http://localhost:${webPort}/api/vendor/sourcing/invitations?tab=OPEN`, { headers: { Cookie: `oms_access_token=${raniaToken}` } }).catch(() => {}),
    fetch(`http://localhost:${webPort}/api/vendor/sourcing/invitations?tab=ANSWERED`, { headers: { Cookie: `oms_access_token=${raniaToken}` } }).catch(() => {}),
    ...(activeInvitationId
      ? [
          fetch(`http://localhost:${webPort}/vendor/requisitions/${activeInvitationId}`, { headers: { Cookie: `oms_access_token=${raniaToken}` } }).catch(() => {}),
          fetch(`http://localhost:${webPort}/api/vendor/sourcing/invitations/${activeInvitationId}`, { headers: { Cookie: `oms_access_token=${raniaToken}` } }).catch(() => {}),
        ]
      : []),
  ]);
});

test.afterAll(async () => {
  resetDevCaseX01();
});

test('F-4: Vendor portal: accept invitation, upload 2 CVs, withdraw one, duplicate message on same email', async ({
  page,
}) => {
  // 1. Open V1 (Requirements List)
  await page.goto('/vendor/requisitions?tab=OPEN');
  await expect(page.getByRole('heading', { name: 'Requirements' })).toBeVisible({ timeout: 20000 });

  // Verify REQ-DEV-X01 row is visible in Open tab
  const reqRow = page.getByRole('row', { name: /REQ-DEV-X01/i });
  await expect(reqRow).toBeVisible({ timeout: 20000 });
  await expect(reqRow).toContainText('Seasonal Event Coordinator');
  await expect(reqRow).toContainText(/No answer yet|Invited/i);

  // Click Open on the requirement row
  const openLink = reqRow.getByRole('link', { name: 'Open' });
  await openLink.click();

  // 2. On V2 (Requirement Detail)
  await expect(page.getByRole('heading', { name: 'Seasonal Event Coordinator' })).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('Requirement Brief')).toBeVisible();

  // Status line: deadline & limit
  await expect(page.getByText(/5 working days left/i)).toBeVisible();

  // Accept the invitation
  const acceptBtn = page.getByRole('button', { name: 'Accept invitation' });
  await expect(acceptBtn).toBeVisible();
  await acceptBtn.click();

  // Status updates to Accepted
  await expect(page.getByText('Accepted').first()).toBeVisible({ timeout: 15000 });

  // 3. Upload Candidate 1
  const cvBuffer = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Title (Dev CV) /Author (Sandstone) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF',
  );

  await page.getByLabel(/Candidate full name/i).fill('Hamza Malik');
  await page.getByLabel(/Nationality/i).selectOption('ARE');
  await page.getByLabel(/Email address/i).fill('hamza.malik@dev-test.com');
  await page.getByLabel(/Mobile number/i).fill('+971501112233');

  // Attach CV file
  await page.locator('input[type="file"]').setInputFiles({
    name: 'hamza-malik-cv.pdf',
    mimeType: 'application/pdf',
    buffer: cvBuffer,
  });

  // Submit candidate 1
  const uploadBtn = page.getByRole('button', { name: 'Upload candidate CV' });
  await uploadBtn.click();

  // Verify Hamza Malik appears in My CVs table
  await expect(page.getByText('Hamza Malik')).toBeVisible({ timeout: 20000 });

  // 4. Test Duplicate Email Submission
  // Submit with the exact same email 'hamza.malik@dev-test.com'
  await page.getByLabel(/Candidate full name/i).fill('Hamza Malik Duplicate');
  await page.getByLabel(/Nationality/i).selectOption('ARE');
  await page.getByLabel(/Email address/i).fill('hamza.malik@dev-test.com');
  await page.getByLabel(/Mobile number/i).fill('+971509998877');

  await page.locator('input[type="file"]').setInputFiles({
    name: 'hamza-duplicate-cv.pdf',
    mimeType: 'application/pdf',
    buffer: cvBuffer,
  });

  await uploadBtn.click();

  // Assert duplicate error sentence appears in words
  const duplicateError = page.getByText('This candidate is already in your submissions for this role.').first();
  await expect(duplicateError).toBeVisible({ timeout: 15000 });

  // Take screenshot 1: v2-duplicate-error.png
  await captureEvidence(page, 'v2-duplicate-error.png');

  // 5. Upload Candidate 2 (Valid)
  const bilalCvBuffer = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Title (Bilal Ahmed CV) /Author (Sandstone) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF',
  );

  await page.getByLabel(/Candidate full name/i).fill('Bilal Ahmed');
  await page.getByLabel(/Nationality/i).selectOption('ARE');
  await page.getByLabel(/Email address/i).fill('bilal.ahmed@dev-test.com');
  await page.getByLabel(/Mobile number/i).fill('+971502223344');

  await page.locator('input[type="file"]').setInputFiles({
    name: 'bilal-ahmed-cv.pdf',
    mimeType: 'application/pdf',
    buffer: bilalCvBuffer,
  });

  await uploadBtn.click();

  // Wait for submission confirmation and candidate in list
  await expect(page.getByText('Candidate submitted successfully.')).toBeVisible({ timeout: 20000 });
  await expect(page.getByText('Bilal Ahmed')).toBeVisible({ timeout: 15000 });

  // Verify counter shows "2 of 10 sent. 8 left."
  await expect(page.getByText('2 of 10 sent. 8 left.')).toBeVisible({ timeout: 15000 });

  // 6. Withdraw Candidate 2 (Bilal Ahmed)
  const bilalRow = page.getByRole('row', { name: /Bilal Ahmed/i });
  const withdrawBtn = bilalRow.getByRole('button', { name: 'Withdraw' });
  await withdrawBtn.click();

  // Confirm dialog opens
  const confirmDialog = page.getByRole('dialog', { name: 'Withdraw candidate' });
  await expect(confirmDialog).toBeVisible();
  const confirmBtn = confirmDialog.getByRole('button', { name: 'Confirm withdraw' });
  await confirmBtn.click();

  // Toast confirmation
  await expect(page.getByText('Candidate withdrawn.')).toBeVisible({ timeout: 15000 });

  // 7. Open V1 and take screenshot 2: v1-requirements.png
  await page.goto('/vendor/requisitions?tab=ANSWERED');
  await expect(page.getByRole('heading', { name: 'Requirements' })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('row', { name: /REQ-DEV-X01/i })).toBeVisible({ timeout: 30000 });

  // Take screenshot 2: v1-requirements.png
  await captureEvidence(page, 'v1-requirements.png');
});
