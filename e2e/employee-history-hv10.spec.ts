import { test, expect } from '@playwright/test';
import { SignJWT } from 'jose';
import * as path from 'path';

const SCREENSHOT_DIR = path.resolve(__dirname, '../../oms-backend/docs/evidence/employee-history');

test.describe('Employee History & Versioning (HV10)', () => {
  const MOCK_EMPLOYEE_ID = 'EMP-001';

  const mockProfile = {
    employee: {
      employeeId: MOCK_EMPLOYEE_ID,
      fullName: 'Alice Smith',
      firstName: 'Alice',
      middleName: '',
      lastName: 'Smith',
      dateOfJoin: '2024-01-15',
      dateOfBirth: '1990-05-20',
      status: 'ACTIVE',
      companyName: 'DIEZ Corp',
    },
    extras: {
      fields: {
        position: 'Senior Engineer',
        department: 'Technology',
        businessUnit: 'Engineering',
      },
      lists: {
        emergency: [
          {
            id: 'em-1',
            name: 'Bob Smith',
            contactName: 'Bob Smith',
            relation: 'Spouse',
            relationship: 'Spouse',
            mobile: '+971501234567',
            mobileNumber: '+971501234567',
          },
        ],
      },
      reviewed: {},
    },
    sections: [
      { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
    ],
    documents: [],
    version: 2,
    archivedOn: null,
  };

  const mockVersions = {
    items: [
      {
        version: 2,
        changeType: 'CHANGE',
        reason: 'Annual promotion',
        effectiveFrom: '2026-10-01',
        recordedAt: '2026-10-01T08:00:00Z',
        actor: { userId: 'usr-1', fullName: 'Admin User' },
        stateHash: 'a1b2c3d4e5f67890',
        changeCount: 2,
      },
      {
        version: 1,
        changeType: 'MIGRATION',
        reason: 'Initial migration',
        effectiveFrom: '2024-01-15',
        recordedAt: '2024-01-15T00:00:00Z',
        actor: { userId: 'system', fullName: 'Migration Script' },
        stateHash: 'f6e5d4c3b2a10987',
        changeCount: 10,
      },
    ],
    total: 2,
    page: 1,
    pageSize: 20,
  };

  test.beforeEach(async ({ context, page }) => {
    // Generate valid admin JWT for usePermission and auth
    const secret = new TextEncoder().encode(
      '6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a'
    );
    const validToken = await new SignJWT({
      userId: 'test-admin-id',
      username: 'admin',
      roles: ['SUPER_ADMIN'],
      permissions: ['*'],
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('OMS')
      .setAudience('OMS_USERS')
      .setExpirationTime('24h')
      .sign(secret);

    await page.addInitScript(() => {
      (window as any).devBypass = '1';
      try {
        localStorage.setItem(
          'diez_active_persona',
          JSON.stringify({
            userId: 'test-admin-id',
            email: 'admin@diez.ae',
            roles: ['SUPER_ADMIN'],
            permissions: ['*'],
          })
        );
      } catch {}
    });

    // Authenticate / dev bypass
    await context.addCookies([
      {
        name: 'devBypass',
        value: '1',
        url: 'http://localhost:3000',
      },
      {
        name: 'oms_access_token',
        value: validToken,
        url: 'http://localhost:3000',
      },
    ]);

    // Setup default route interception
    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}`, async (route) => {
      const method = route.request().method();
      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: mockProfile }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { id: MOCK_EMPLOYEE_ID, version: 3 } }),
      });
    });

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/versions*`, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: mockVersions }),
      });
    });

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/history/*`, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            section: 'personal',
            timeline: [
              {
                version: 2,
                effectiveFrom: '2026-10-01',
                recordedAt: '2026-10-01T08:00:00Z',
                changeType: 'CHANGE',
                reason: 'Promotion',
                actor: { userId: 'usr-1', fullName: 'Admin User' },
                snapshot: { position: 'Senior Engineer' },
              },
            ],
          },
        }),
      });
    });
  });

  // ---------------------------------------------------------------------------
  // 1. Change with effective date
  // ---------------------------------------------------------------------------
  test('1. Change with effective date: sends expectedVersion, effectiveDate, reason and blocks past dates', async ({ page }) => {
    let capturedBody: any = null;

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}`, async (route) => {
      if (route.request().method() === 'PUT') {
        capturedBody = JSON.parse(route.request().postData() || '{}');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { id: MOCK_EMPLOYEE_ID, version: 3 } }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: mockProfile }),
      });
    });

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}/edit`);
    await expect(page.locator('h1')).toContainText('Alice Smith');

    // Change details panel should be visible
    const changePanel = page.locator('[data-testid="change-details-panel"]');
    await expect(changePanel).toBeVisible();

    // Verify past date is blocked
    const dateInput = page.locator('[data-testid="change-effective-date-input"]');
    await dateInput.fill('2020-01-01');
    await expect(page.locator('p[role="alert"]')).toContainText('Effective date cannot be in the past');

    // Fill valid future effective date and reason
    await dateInput.fill('2026-12-01');
    const reasonInput = page.locator('[data-testid="change-reason-input"]');
    await reasonInput.fill('Promotion to Lead Engineer');

    // Modify a field to trigger save
    const positionInput = page.locator('input[value="Senior Engineer"]');
    if (await positionInput.count() > 0) {
      await positionInput.fill('Lead Engineer');
    }

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_1_change_effective_date.png`, fullPage: true });

    // Submit form
    await page.locator('button[type="submit"]').click();

    // Verify payload had expectedVersion, effectiveDate, and reason
    expect(capturedBody).not.toBeNull();
    expect(capturedBody.expectedVersion).toBe(2);
    expect(capturedBody.effectiveDate).toBe('2026-12-01');
    expect(capturedBody.reason).toBe('Promotion to Lead Engineer');
  });

  // ---------------------------------------------------------------------------
  // 2. Remove list item
  // ---------------------------------------------------------------------------
  test('2. Remove: renamed to Remove with explanatory text "The record is kept in history from <date>"', async ({ page }) => {
    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}/edit`);
    await expect(page.locator('h1')).toContainText('Alice Smith');

    // Navigate to Contact tab which has Emergency Contacts list
    await page.locator('button:has-text("Contact")').first().click();

    // Check for Remove button and explanatory text
    const removeButton = page.locator('button:has-text("Remove")').first();
    await expect(removeButton).toBeVisible();

    // Verify explanatory text contains "The record is kept in history from"
    const explanation = page.locator('text=/The record is kept in history from/');
    await expect(explanation.first()).toBeVisible();

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_2_remove_list_item.png`, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // 3. Scheduled change and cancel
  // ---------------------------------------------------------------------------
  test('3. Scheduled change and cancel: shows "Scheduled for <date>" chip with Cancel button', async ({ page }) => {
    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}/edit`);
    await expect(page.locator('[data-testid="change-details-panel"]')).toBeVisible();

    const dateInput = page.locator('[data-testid="change-effective-date-input"]');
    // Set future date
    await dateInput.fill('2026-12-25');

    // Verify future-date chip appears
    const scheduledChip = page.locator('[data-testid="scheduled-chip"]');
    await expect(scheduledChip).toBeVisible();
    await expect(scheduledChip).toContainText('Scheduled for');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_3_scheduled_change_chip.png`, fullPage: true });

    // Click Cancel button on the chip
    const cancelBtn = page.locator('[data-testid="cancel-scheduled-btn"]');
    await cancelBtn.click();

    // Verify chip disappears
    await expect(scheduledChip).not.toBeVisible();
  });

  // ---------------------------------------------------------------------------
  // 4. Compare two versions
  // ---------------------------------------------------------------------------
  test('4. Compare: History tab compares two versions and renders diff', async ({ page }) => {
    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/versions/2/diff*`, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            version: 2,
            againstVersion: 1,
            changes: [
              {
                section: 'personal',
                field: 'position',
                type: 'changed',
                old: 'Junior Engineer',
                new: 'Senior Engineer',
              },
              {
                section: 'assignment',
                field: 'department',
                type: 'changed',
                old: 'Support',
                new: 'Technology',
              },
            ],
          },
        }),
      });
    });

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}`);

    // Click History tab
    const historyTab = page.locator('button:has-text("History")');
    await expect(historyTab).toBeVisible();
    await historyTab.click();

    // Click Compare Versions subtab
    const compareSubTab = page.locator('[data-testid="tab-compare"]');
    await compareSubTab.click();

    // Verify diff table renders differences
    const diffTable = page.locator('[data-testid="version-diff-table"]');
    await expect(diffTable).toBeVisible();

    const diffRows = page.locator('[data-testid="diff-row"]');
    await expect(diffRows).toHaveCount(2);
    await expect(diffRows.first()).toContainText('personal');
    await expect(diffRows.first()).toContainText('Senior Engineer');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_4_version_diff_compare.png`, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // 5. Rollback with preview and reason
  // ---------------------------------------------------------------------------
  test('5. Rollback with preview: shows preview diff, non-undone effects, requires reason, and executes rollback', async ({ page }) => {
    let rollbackExecuted = false;

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/rollback/preview`, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            targetVersion: 1,
            currentVersion: 2,
            diff: [
              { section: 'personal', field: 'position', type: 'changed' },
            ],
            nonUndoneEffects: [
              'User portal accounts and linked login credentials will remain active.',
              'Past audit log records are preserved.',
            ],
          },
        }),
      });
    });

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/rollback`, async (route) => {
      rollbackExecuted = true;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { success: true, version: 3 } }),
      });
    });

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}`);
    await page.locator('button:has-text("History")').click();

    // Click Roll Back button on version 1
    const rollbackBtn = page.locator('[data-testid="rollback-btn-1"]');
    await expect(rollbackBtn).toBeVisible();
    await rollbackBtn.click();

    // Verify modal appears
    await expect(page.locator('text=Roll Back to Version 1')).toBeVisible();
    await expect(page.locator('text=Effects in other modules that are NOT undone')).toBeVisible();

    // Verify confirm button is disabled without reason
    const confirmBtn = page.locator('[data-testid="confirm-rollback-btn"]');
    await expect(confirmBtn).toBeDisabled();

    // Fill reason
    await page.locator('[data-testid="rollback-reason-input"]').fill('Reverting inaccurate promotion');
    await expect(confirmBtn).toBeEnabled();

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_5_rollback_preview_modal.png`, fullPage: true });

    // Execute rollback
    await confirmBtn.click();
    expect(rollbackExecuted).toBe(true);
    await expect(page.locator('text=Successfully rolled back')).toBeVisible();
  });

  // ---------------------------------------------------------------------------
  // 6. Archive and Reinstate
  // ---------------------------------------------------------------------------
  test('6. Archive and reinstate: displays archived banner and allows reinstatement', async ({ page }) => {
    let archived = false;
    let reinstated = false;

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}`, async (route) => {
      if (route.request().method() === 'DELETE') {
        archived = true;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            ...mockProfile,
            archivedOn: archived && !reinstated ? '2026-10-29' : null,
          },
        }),
      });
    });

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/reinstate`, async (route) => {
      reinstated = true;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { success: true, version: 3 } }),
      });
    });

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}`);
    await page.locator('button:has-text("History")').click();

    // Click Archive Record
    await page.locator('[data-testid="archive-employee-btn"]').click();
    await page.locator('[data-testid="confirm-archive-btn"]').click();
    expect(archived).toBe(true);

    // Verify Archived banner is visible
    const archivedBanner = page.locator('[data-testid="archived-banner"]');
    await expect(archivedBanner).toBeVisible();
    await expect(archivedBanner).toContainText('Archived Employee Record');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_6_archived_banner_reinstate.png`, fullPage: true });

    // Click Reinstate
    const reinstateBtn = page.locator('[data-testid="reinstate-button"]');
    await reinstateBtn.click();
    expect(reinstated).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // 7. Conflict message on 409
  // ---------------------------------------------------------------------------
  test('7. Conflict message: displays "Changed by someone else, reload" on 409 and reloads', async ({ page }) => {
    let reloaded = false;

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}`, async (route) => {
      const method = route.request().method();
      if (method === 'PUT') {
        return route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 'VERSION_CONFLICT',
            message: 'Changed by someone else, reload',
          }),
        });
      }
      if (method === 'GET') {
        reloaded = true;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: mockProfile }),
        });
      }
      return route.continue();
    });

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}/edit`);

    // Modify a field
    const positionInput = page.locator('input[value="Senior Engineer"]');
    if (await positionInput.count() > 0) {
      await positionInput.fill('Staff Engineer');
    }

    // Submit form -> triggers 409
    await page.locator('button[type="submit"]').click();

    // Verify conflict alert
    const conflictAlert = page.locator('[data-testid="conflict-alert"]');
    await expect(conflictAlert).toBeVisible();
    await expect(conflictAlert).toContainText('Changed by someone else, reload');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_7_conflict_409_reload.png`, fullPage: true });

    // Click Reload button
    reloaded = false;
    const reloadBtn = page.locator('[data-testid="reload-btn"]');
    await reloadBtn.click();
    expect(reloaded).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // 8. Low-privilege user: 403 / permission banner and hidden rollback/archive buttons
  // ---------------------------------------------------------------------------
  test('8. Low-privilege user: lacks EMPLOYEE_HISTORY_VIEW, EMPLOYEE_ROLLBACK, EMPLOYEE_ARCHIVE; shows permission banner, hides action buttons', async ({ page, context }) => {
    const secret = new TextEncoder().encode(
      '6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a'
    );
    const lowPrivToken = await new SignJWT({
      userId: 'low-priv-user',
      username: 'requestor',
      roles: ['REQUESTOR'],
      permissions: ['EMPLOYEE_VIEW', 'EMPLOYEE_EDIT'],
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('OMS')
      .setAudience('OMS_USERS')
      .setExpirationTime('24h')
      .sign(secret);

    await page.addInitScript(() => {
      try {
        localStorage.setItem(
          'diez_active_persona',
          JSON.stringify({
            userId: 'low-priv-user',
            email: 'requestor@diez.ae',
            roles: ['REQUESTOR'],
            permissions: ['EMPLOYEE_VIEW', 'EMPLOYEE_EDIT'],
          })
        );
      } catch {}
    });

    await context.addCookies([
      { name: 'devBypass', value: '1', url: 'http://localhost:3000' },
      { name: 'oms_access_token', value: lowPrivToken, url: 'http://localhost:3000' },
    ]);

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}`);

    // Click History tab
    const historyTab = page.locator('button:has-text("History")');
    if (await historyTab.count() > 0) {
      await historyTab.click();

      // Verify permission banner is displayed
      const banner = page.locator('text=/You do not have permission to view employee history/');
      await expect(banner).toBeVisible();

      // Verify rollback and archive buttons are NOT rendered
      await expect(page.locator('[data-testid^="rollback-btn-"]')).toHaveCount(0);
      await expect(page.locator('[data-testid="archive-employee-btn"]')).toHaveCount(0);
    }

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_8_low_privilege_hidden_actions_403.png`, fullPage: true });
  });

  // ---------------------------------------------------------------------------
  // 9. Medium-privilege user: masked values in history & diff, hidden rollback
  // ---------------------------------------------------------------------------
  test('9. Medium-privilege user: has EMPLOYEE_HISTORY_VIEW but lacks EMPLOYEE_SENSITIVE_VIEW and EMPLOYEE_ROLLBACK; shows masked values, hides rollback', async ({ page, context }) => {
    const secret = new TextEncoder().encode(
      '6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a'
    );
    const medPrivToken = await new SignJWT({
      userId: 'med-priv-user',
      username: 'auditor',
      roles: ['HR_VIEWER'],
      permissions: ['EMPLOYEE_VIEW', 'EMPLOYEE_HISTORY_VIEW'],
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer('OMS')
      .setAudience('OMS_USERS')
      .setExpirationTime('24h')
      .sign(secret);

    await page.addInitScript(() => {
      try {
        localStorage.setItem(
          'diez_active_persona',
          JSON.stringify({
            userId: 'med-priv-user',
            email: 'auditor@diez.ae',
            roles: ['HR_VIEWER'],
            permissions: ['EMPLOYEE_VIEW', 'EMPLOYEE_HISTORY_VIEW'],
          })
        );
      } catch {}
    });

    await context.addCookies([
      { name: 'devBypass', value: '1', url: 'http://localhost:3000' },
      { name: 'oms_access_token', value: medPrivToken, url: 'http://localhost:3000' },
    ]);

    await page.route(`**/api/workforce/employees/${MOCK_EMPLOYEE_ID}/versions/2/diff*`, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            version: 2,
            againstVersion: 1,
            changes: [
              {
                section: 'document',
                field: 'document_number',
                type: 'changed',
                old: '••••••••1234',
                new: '••••••••5678',
              },
              {
                section: 'personal',
                field: 'religion',
                type: 'changed',
                old: '[RESTRICTED]',
                new: '[RESTRICTED]',
              },
            ],
          },
        }),
      });
    });

    await page.goto(`/app/employees/${MOCK_EMPLOYEE_ID}`);
    await page.locator('button:has-text("History")').click();

    // Verify rollback buttons are NOT visible (no EMPLOYEE_ROLLBACK)
    await expect(page.locator('[data-testid^="rollback-btn-"]')).toHaveCount(0);

    // Open Compare subtab
    const compareSubTab = page.locator('[data-testid="tab-compare"]');
    await compareSubTab.click();

    // Verify masked values are displayed
    const diffTable = page.locator('[data-testid="version-diff-table"]');
    await expect(diffTable).toBeVisible();
    await expect(page.locator('text=••••••••5678')).toBeVisible();

    await page.screenshot({ path: `${SCREENSHOT_DIR}/T_UI_9_masked_sensitive_values_diff.png`, fullPage: true });
  });
});
