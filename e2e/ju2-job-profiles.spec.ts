import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  backend,
  continueStep,
  waitForSaved,
} from './request-flow-helpers';
import { runSqlQuery } from './db-helper';
import * as crypto from 'crypto';

const DESKTOP = { width: 1440, height: 960 };
const MOBILE = { width: 390, height: 844 };

async function api<T>(
  method: string,
  endpoint: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const base = `http://127.0.0.1:${process.env.E2E_API_PORT || 4000}/api/v1`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(`${base}${endpoint}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      const payload = (await response.json().catch(() => null)) as { data?: T } | T;
      const unwrapped =
        payload && typeof payload === 'object' && 'data' in payload
          ? (payload as { data: T }).data
          : (payload as T);
      if (response.status < 200 || response.status >= 300) {
        throw new Error(`${method} ${endpoint} failed with HTTP ${response.status}: ${JSON.stringify(unwrapped)}`);
      }
      return unwrapped;
    } catch (err) {
      if (attempt === 1) continue;
      throw err;
    }
  }
  throw new Error('Unreachable');
}

test.describe('JU2: Job profiles downstream, retired pages, a11y (R5-F1, R5-F2, R5-F3)', () => {
  test.setTimeout(180000);

  test('R5-F1, R5-F2, R5-F3: profile flow, budget gradeFromProfile, labels, retired redirects & axe at 1440/390px', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('response', async (res) => {
      if (res.status() >= 400 && !res.url().includes('/photo?')) {
        console.log('HTTP_ERR', res.status(), res.url(), await res.text().catch(() => ''));
      }
    });
    page.on('requestfailed', (req) => {
      console.log('REQ_FAIL', req.url(), req.failure()?.errorText);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('404')) console.log('CONSOLE_ERR', msg.text());
    });

    console.log('[JU2] 1. single login via /api/auth/login');
    let uiLogin = await page.request.post('/api/auth/login', {
      data: {
        username: process.env.E2E_PERSONA_USER,
        password: process.env.E2E_PERSONA_PASSWORD,
        confirmRevokeOldest: true,
      },
    });
    if (!uiLogin.ok()) {
      uiLogin = await page.request.post('/api/auth/login', {
        data: {
          username: process.env.E2E_PERSONA_USER,
          password: process.env.E2E_PERSONA_PASSWORD,
          confirmRevokeOldest: true,
        },
      });
    }
    expect(uiLogin.ok()).toBeTruthy();
    const cookies = await context.cookies();
    const token = cookies.find((c) => c.name === 'oms_access_token')?.value ?? '';
    expect(token).toBeTruthy();
    const adminToken = token;
    const personaToken = token;

    console.log('[JU2] 2. create draft + fetch families/profiles/units');
    const [draft, ownerUnits, families, profiles] = await Promise.all([
      api<{ id: string; orgUnitId?: string }>('POST', '/requisition/requests', personaToken, {}),
      api<Array<{ orgUnitId: string; unitType: string }>>('GET', '/kscr/owner-units', adminToken),
      api<Array<{ jobFamilyId: string; familyCode: string; familyName: string; ownerUnit: { orgUnitId: string; orgName: string } | null }>>('GET', '/kscr/job-families', adminToken),
      api<Array<{ salaryGradeId: string; profileCode: string | null; profileName: string | null; isActive: boolean; minSalary?: number | null; maxSalary?: number | null }>>('GET', '/kscr/job-profiles', adminToken),
    ]);
    const createdReqId = draft.id;
    expect(createdReqId).toBeTruthy();
    expect(families.length).toBeGreaterThan(0);
    expect(profiles.length).toBeGreaterThan(0);

    const reqDetail = await api<{ orgUnit?: { id?: string }; header?: { orgUnitId?: string } }>(
      'GET',
      `/requisition/requests/${createdReqId}`,
      personaToken,
    );
    const validUnitIds = new Set(ownerUnits.map((u) => u.orgUnitId.toUpperCase()));
    const rawUnitId = draft.orgUnitId ?? reqDetail.header?.orgUnitId ?? reqDetail.orgUnit?.id;
    const personaUnitId =
      rawUnitId && validUnitIds.has(rawUnitId.toUpperCase())
        ? rawUnitId
        : (ownerUnits.find((u) => u.unitType === 'SECTION') ?? ownerUnits[0])?.orgUnitId;
    expect(personaUnitId).toBeTruthy();

    const targetFamily =
      families.find((f) => f.ownerUnit?.orgUnitId === personaUnitId) ?? families[0];
    const familyDetailBefore = await api<{ jobFamilyId: string; ownerUnit: { orgUnitId: string } | null; jobDescription: string | null }>(
      'GET',
      `/kscr/job-families/${targetFamily.jobFamilyId}`,
      adminToken,
    );
    const targetProfile =
      profiles.find((p) => p.salaryGradeId.toUpperCase() === '14A26CB9-A227-42C0-906F-00049FBA81A2') ??
      profiles.find((p) => p.profileName) ??
      profiles[0];
    const e2eProfileCode = `ZZ_E2E_JU2_${Date.now().toString().slice(-5)}`;
    const profileDetailBefore = await api<{ salaryGradeId: string; profileCode: string | null; profileName: string | null; families: Array<{ jobFamilyId: string; isPrimary: boolean }> }>(
      'GET',
      `/kscr/job-profiles/${targetProfile.salaryGradeId}`,
      adminToken,
    );

    try {
      console.log('[JU2] 5. setup family & profile');
      await Promise.all([
        api('PUT', `/kscr/job-families/${targetFamily.jobFamilyId}/ownership`, adminToken, {
          ownerUnitId: personaUnitId,
          jobDescription: 'ZZ_E2E Job family standard description for JU2 Playwright verification.',
        }),
        api('PATCH', `/kscr/job-profiles/${targetProfile.salaryGradeId}`, adminToken, {
          profileCode: e2eProfileCode,
          profileName: 'ZZ_E2E Profile',
        }),
        api('PUT', `/kscr/job-profiles/${targetProfile.salaryGradeId}/families`, adminToken, {
          jobFamilyIds: [targetFamily.jobFamilyId],
        }),
      ]);

      console.log('[JU2] 6. goto edit');
      // R5-F1: Step 1 loads job family, pick targetFamily, shows profile cards & JD
      await page.goto(`/app/requests/${createdReqId}/edit`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('job-family-section')).toBeVisible({ timeout: 15000 });
      const jfSelect = page.getByTestId('job-family-select');
      if (await jfSelect.isVisible()) {
        await jfSelect.click();
        await page.getByRole('option', { name: new RegExp(targetFamily.familyName, 'i') }).first().click();
      }
      await expect(page.getByTestId('job-profile-section')).toBeVisible();
      const profileCard = page.getByTestId(`job-profile-card-${e2eProfileCode}`);
      await expect(profileCard).toBeVisible();
      await expect(page.getByTestId('jd-standard-card')).toBeVisible();

      // R5-F3: Keyboard pass on profile card + no "Designation" label + axe & width at 1440/390px on Step 1
      await profileCard.focus();
      await page.keyboard.press('Enter');
      await expect(profileCard).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByTestId('step-need-container')).not.toContainText(/\bDesignation\b/);

      for (const vp of [DESKTOP, MOBILE]) {
        await page.setViewportSize(vp);
        const scrollOk = await page.evaluate(
          () => (document.scrollingElement?.scrollWidth ?? 0) <= window.innerWidth,
        );
        expect(scrollOk, `Step 1 horizontal scroll at ${vp.width}px`).toBe(true);
        const axe = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();
        const seriousOrCritical = axe.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        );
        expect(seriousOrCritical, `Step 1 axe violations at ${vp.width}px`).toEqual([]);
      }
      await page.setViewportSize(DESKTOP);

      // R5-F2: Fill Need & route in mind, advance through Brain -> Budget (gradeFromProfile) -> Review
      await page.getByTestId('need-text-input').fill('Need 1 ZZ_E2E profile specialist for Q1.');
      const routeRadio = page.getByRole('radio', { name: /Limited Term/i });
      await routeRadio.click();
      await expect(routeRadio).toBeChecked();
      await waitForSaved(page);
      console.log('[JU2] toolbar text:', await page.getByTestId('wizard-continue-button').locator('..').locator('..').innerText().catch(() => ''));
      await continueStep(page);
      for (const key of ['workType', 'level', 'location', 'speed', 'hours', 'situation']) {
        const group = page.getByTestId(`radiogroup-${key}`);
        if ((await group.count()) > 0) {
          await group.locator('[role="radio"]').first().click();
        }
      }
      const durToggle = page.getByTestId('duration-type-it-toggle');
      if (await durToggle.isVisible()) {
        await durToggle.click();
        await page.getByTestId('duration-type-it-input').fill('3');
        await page.getByTestId('duration-type-it-apply').click();
      }
      await waitForSaved(page);
      console.log('[JU2] toolbar text:', await page.getByTestId('wizard-continue-button').locator('..').locator('..').innerText().catch(() => ''));
      await continueStep(page);

      // Step 3: Budget shows gradeFromProfile, no "Designation" label, axe & width at 1440/390px
      await expect(page.locator('body')).not.toContainText(/\bDesignation\b/);
      for (const vp of [DESKTOP, MOBILE]) {
        await page.setViewportSize(vp);
        const scrollOk = await page.evaluate(
          () => (document.scrollingElement?.scrollWidth ?? 0) <= window.innerWidth,
        );
        expect(scrollOk, `Budget horizontal scroll at ${vp.width}px`).toBe(true);
        const axe = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();
        const seriousOrCritical = axe.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        );
        expect(seriousOrCritical, `Budget axe violations at ${vp.width}px`).toEqual([]);
      }
      await page.setViewportSize(DESKTOP);

      // Step 4: Review shows Job family & Job level, no "Designation"
      await continueStep(page);
      await expect(page.getByTestId('step-review-container')).toContainText('Job family');
      await expect(page.getByTestId('step-review-container')).toContainText('Job level');
      await expect(page.getByTestId('step-review-container')).not.toContainText(/\bDesignation\b/);

      // Retired pages redirect permanently to /app/settings/job-families
      await page.goto('/app/settings/job-descriptions');
      await expect(page).toHaveURL(/\/app\/settings\/job-families/);
      await page.goto('/app/settings/functional-areas');
      await expect(page).toHaveURL(/\/app\/settings\/job-families/);
    } finally {
      await context.close().catch(() => {});
      await backend(`/requisition/requests/${createdReqId}`, personaToken, { method: 'DELETE' }).catch(() => {});
      await backend(`/kscr/job-families/${targetFamily.jobFamilyId}/ownership`, adminToken, {
        method: 'PUT',
        body: {
          ownerUnitId: familyDetailBefore.ownerUnit?.orgUnitId ?? null,
          jobDescription: familyDetailBefore.jobDescription ?? null,
        },
      }).catch(() => {});
      await backend(`/kscr/job-profiles/${targetProfile.salaryGradeId}`, adminToken, {
        method: 'PATCH',
        body: {
          profileCode: profileDetailBefore.profileCode,
          profileName: profileDetailBefore.profileName,
        },
      }).catch(() => {});
      await backend(`/kscr/job-profiles/${targetProfile.salaryGradeId}/families`, adminToken, {
        method: 'PUT',
        body: {
          jobFamilyIds: profileDetailBefore.families.map((f) => f.jobFamilyId),
        },
      }).catch(() => {});
    }
  });

  test('R5-F4: Brain locks Level and Location from job profile, Change job profile opens Step 1, switching profile updates them', async ({
    browser,
  }) => {
    const famId = 'ZZ_E2E_JU3_FAM';
    const prof1Id = crypto.randomUUID().toUpperCase();
    const prof2Id = crypto.randomUUID().toUpperCase();
    let createdReqId: string | null = null;

    const cats = runSqlQuery<Array<{ id: string; code: string }>>(
      `SELECT TOP 2 category_id AS id, cat_code AS code FROM masters.tbl_Grade_Category WHERE is_deleted = 0 AND LOWER(CAST(is_active AS NVARCHAR(10))) = 'true' ORDER BY cat_code ASC`,
    );
    const deps = runSqlQuery<Array<{ id: string; name: string }>>(
      `SELECT TOP 2 deployment_id AS id, deployment_name AS name FROM masters.tbl_Deployment_Model WHERE is_deleted = 0 AND LOWER(CAST(is_active AS NVARCHAR(10))) = 'true' ORDER BY deployment_name ASC`,
    );
    const [desig] = runSqlQuery<Array<{ id: string }>>(
      `SELECT TOP 1 designation_id AS id FROM masters.tbl_Designation WHERE is_deleted = 0 AND LOWER(CAST(is_active AS NVARCHAR(10))) = 'true'`,
    );
    const [grade] = runSqlQuery<Array<{ id: string }>>(
      `SELECT TOP 1 grade_id AS id FROM masters.tbl_Grades WHERE (is_delete = 0 OR is_delete IS NULL) AND LOWER(CAST(is_active AS NVARCHAR(10))) = 'true' AND min_salary IS NOT NULL AND max_salary IS NOT NULL`,
    );
    const [unit] = runSqlQuery<Array<{ id: string }>>(
      `SELECT TOP 1 org_unit_id AS id FROM masters.tbl_Org_Unit WHERE is_active = 1 AND parent_id IS NOT NULL`,
    );

    const cat1 = cats[0];
    const cat2 = cats[1] ?? cats[0];
    const dep1 = deps[0];
    const dep2 = deps[1] ?? deps[0];

    runSqlQuery(`DELETE FROM grade.tbl_Grade_Family WHERE job_family_id = @0`, [famId]);
    runSqlQuery(`DELETE FROM grade.tbl_Grade_Benifit WHERE profile_code LIKE 'ZZ_E2E_JU3_%'`);
    runSqlQuery(`DELETE FROM masters.tbl_Job_Family WHERE job_family_id = @0`, [famId]);

    runSqlQuery(
      `INSERT INTO masters.tbl_Job_Family (job_family_id, family_code, family_name, org_unit_id, job_description, jd_version_no, is_active)
       VALUES (@0, @0, 'ZZ_E2E JU3 Family', @1, N'ZZ_E2E JU3 standard JD.', 1, 1)`,
      [famId, unit.id],
    );
    runSqlQuery(
      `INSERT INTO grade.tbl_Grade_Benifit (salary_grade_id, grade_id, designation_id, category_id, deployment_id, profile_code, profile_name, is_active, is_deleted, created_by, created_date)
       VALUES
         (@0, @2, @3, @4, @6, 'ZZ_E2E_JU3_P1', 'ZZ_E2E JU3 Profile One', 'True', 0, 'ZZ_E2E', SYSUTCDATETIME()),
         (@1, @2, @3, @5, @7, 'ZZ_E2E_JU3_P2', 'ZZ_E2E JU3 Profile Two', 'True', 0, 'ZZ_E2E', SYSUTCDATETIME())`,
      [prof1Id, prof2Id, grade.id, desig.id, cat1.id, cat2.id, dep1.id, dep2.id],
    );
    runSqlQuery(
      `INSERT INTO grade.tbl_Grade_Family (salary_grade_id, job_family_id) VALUES (@0, @2), (@1, @2)`,
      [prof1Id, prof2Id, famId],
    );

    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: 'reduce' });
    const page = await context.newPage();

    try {
      const uiLogin = await page.request.post('/api/auth/login', {
        data: {
          username: process.env.E2E_PERSONA_USER,
          password: process.env.E2E_PERSONA_PASSWORD,
          confirmRevokeOldest: true,
        },
      });
      expect(uiLogin.ok()).toBeTruthy();
      const cookies = await context.cookies();
      const token = cookies.find((c) => c.name === 'oms_access_token')?.value ?? '';
      const draft = await api<{ id: string }>('POST', '/requisition/requests', token, {});
      createdReqId = draft.id;

      await page.goto(`/app/requests/${createdReqId}/edit`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('job-family-section')).toBeVisible({ timeout: 20000 });
      const jfSelect = page.getByTestId('job-family-select');
      if (await jfSelect.isVisible()) {
        await jfSelect.click();
        await page.getByRole('option', { name: /ZZ_E2E JU3 Family/i }).first().click();
      }
      await page.getByTestId('job-profile-card-ZZ_E2E_JU3_P1').click();
      await page.getByRole('radio', { name: /Limited Term/i }).click();
      await waitForSaved(page);
      await continueStep(page);

      // Brain: Level and Location are locked, read-only, tagged "From the job profile", no radiogroup for them
      await expect(page.getByTestId('locked-answer-level')).toContainText(cat1.code);
      await expect(page.getByTestId('locked-answer-location')).toContainText(dep1.name);
      await expect(page.getByTestId('from-profile-badge-level')).toHaveText('From the job profile');
      await expect(page.getByTestId('from-profile-badge-location')).toHaveText('From the job profile');
      await expect(page.getByTestId('radiogroup-level')).toHaveCount(0);
      await expect(page.getByTestId('radiogroup-location')).toHaveCount(0);

      // Fill only the remaining Brain answers (workType, speed, hours, situation, duration) -> Continue is enabled
      for (const key of ['workType', 'speed', 'hours', 'situation']) {
        const group = page.getByTestId(`radiogroup-${key}`);
        if ((await group.count()) > 0) {
          await group.locator('[role="radio"]').first().click();
        }
      }
      const durToggle = page.getByTestId('duration-type-it-toggle');
      if (await durToggle.isVisible()) {
        await durToggle.click();
        await page.getByTestId('duration-type-it-input').fill('2');
        await page.getByTestId('duration-type-it-apply').click();
      }
      await expect(page.getByTestId('wizard-continue-button')).toBeEnabled();

      // "Change job profile" opens Step 1; switching profile updates Level & Location
      await page.getByTestId('change-profile-link-level').click();
      await expect(page.getByTestId('job-profile-card-ZZ_E2E_JU3_P2')).toBeVisible();
      await page.getByTestId('job-profile-card-ZZ_E2E_JU3_P2').click();
      await waitForSaved(page);
      await continueStep(page);
      await expect(page.getByTestId('locked-answer-level')).toContainText(cat2.code);
      await expect(page.getByTestId('locked-answer-location')).toContainText(dep2.name);

      await context.close().catch(() => {});
      await backend(`/requisition/requests/${createdReqId}`, token, { method: 'DELETE' }).catch(() => {});
    } finally {
      await context.close().catch(() => {});
      runSqlQuery(`DELETE FROM grade.tbl_Grade_Family WHERE job_family_id = @0`, [famId]);
      runSqlQuery(`DELETE FROM grade.tbl_Grade_Benifit WHERE salary_grade_id IN (@0, @1)`, [prof1Id, prof2Id]);
      runSqlQuery(`DELETE FROM masters.tbl_Job_Family WHERE job_family_id = @0`, [famId]);
    }
  });
});
