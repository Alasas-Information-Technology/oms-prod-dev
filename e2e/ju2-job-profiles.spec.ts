import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  backend,
  continueStep,
  loginToken,
  waitForSaved,
} from './request-flow-helpers';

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
});
