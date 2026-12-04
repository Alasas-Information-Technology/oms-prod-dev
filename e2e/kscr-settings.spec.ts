import { test, expect, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial', timeout: 240000 });

async function authenticate(page: Page) {
  const res = await page.request.post('/api/auth/login', {
    data: {
      username: process.env.E2E_ADMIN_USER,
      password: process.env.E2E_ADMIN_PASSWORD,
      confirmRevokeOldest: true,
    },
  });
  expect(res.ok()).toBeTruthy();
}

test.describe('KU1 KSCR settings: Job families and Job profiles', () => {
  test('F-K1: Job families section + description persist across reload, 422 inline error, and 390px/1440px layout', async ({
    page,
  }) => {
    await authenticate(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    const [familiesRes, unitsRes] = await Promise.all([
      page.request.get('/api/kscr/job-families'),
      page.request.get('/api/kscr/owner-units'),
    ]);
    expect(familiesRes.ok()).toBeTruthy();
    expect(unitsRes.ok()).toBeTruthy();

    const families = (await familiesRes.json()) as Array<{
      jobFamilyId: string;
      familyCode: string;
      familyName: string;
      ownerUnit: { orgUnitId: string; orgName: string; unitType: string } | null;
    }>;
    const units = (await unitsRes.json()) as Array<{
      orgUnitId: string;
      orgName: string;
      unitType: string;
    }>;

    expect(families.length).toBeGreaterThan(0);
    const targetFamily = families[0];
    const targetSection = units.find(
      (u) => u.unitType.toUpperCase() === 'SECTION' && u.orgUnitId !== targetFamily.ownerUnit?.orgUnitId,
    ) ?? units.find((u) => u.unitType.toUpperCase() === 'SECTION');
    expect(targetSection).toBeTruthy();

    const detailRes = await page.request.get(`/api/kscr/job-families/${targetFamily.jobFamilyId}`);
    expect(detailRes.ok()).toBeTruthy();
    const originalDetail = (await detailRes.json()) as {
      ownerUnit: { orgUnitId: string } | null;
      jobDescription: string | null;
    };

    try {
      await page.goto('/app/settings/job-families');
      await expect(page.getByRole('heading', { name: 'Job families', exact: true })).toBeVisible();

      // Verify nav placement under KSCR engine settings
      const kscrBtn = page.getByRole('button', { name: 'KSCR engine settings' });
      await expect(kscrBtn).toBeVisible();
      await kscrBtn.hover();
      const jobFamiliesLink = page.getByRole('link', { name: 'Job families' });
      if (!(await jobFamiliesLink.isVisible())) {
        await kscrBtn.click();
      }
      await expect(jobFamiliesLink).toBeVisible();
      await expect(page.getByRole('link', { name: 'Job profiles' })).toBeVisible();

      const row = page.getByTestId(`job-family-row-${targetFamily.familyCode}`);
      await expect(row).toBeVisible();
      await row.getByRole('button', { name: `Edit ${targetFamily.familyName}` }).click();

      // Verify 422 error from real backend is shown inline in the form
      let intercepted = false;
      await page.route(`**/api/kscr/job-families/${targetFamily.jobFamilyId}/ownership`, async (route) => {
        if (!intercepted && route.request().method() === 'PUT') {
          intercepted = true;
          const raw = route.request().postDataJSON() as Record<string, unknown>;
          await route.continue({
            postData: JSON.stringify({
              ...raw,
              ownerUnitId: '00000000-0000-0000-0000-000000000000',
            }),
          });
          return;
        }
        await route.continue();
      });

      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByTestId('job-family-form-error')).toBeVisible();

      // Select a real Section and set a job description
      await page.getByRole('textbox', { name: 'Owning unit' }).fill(targetSection!.orgName);
      await page
        .getByRole('listbox', { name: 'Owning units' })
        .getByRole('button', { name: new RegExp(targetSection!.orgName) })
        .first()
        .click();

      const testDesc = 'E2E test job description for KSCR';
      await page.getByLabel('Job description').fill(testDesc);
      await expect(page.getByText(`${testDesc.length} characters`)).toBeVisible();

      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByRole('dialog')).toBeHidden();

      await page.reload();
      const updatedRow = page.getByTestId(`job-family-row-${targetFamily.familyCode}`);
      await expect(updatedRow).toContainText(targetSection!.orgName);
      await expect(updatedRow).toContainText('Section');
      await expect(updatedRow).toContainText('Yes');

      // Mobile viewport check (390 px)
      await page.setViewportSize({ width: 390, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    } finally {
      await page.request.put(`/api/kscr/job-families/${targetFamily.jobFamilyId}/ownership`, {
        data: {
          ownerUnitId: originalDetail.ownerUnit?.orgUnitId ?? null,
          jobDescription: originalDetail.jobDescription ?? null,
        },
      });
    }
  });

  test('F-K2: Job profiles code/name/families persist and weights tab validates 90 vs 100 without saving weights', async ({
    page,
  }) => {
    await authenticate(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    const [profilesRes, familiesRes] = await Promise.all([
      page.request.get('/api/kscr/job-profiles'),
      page.request.get('/api/kscr/job-families'),
    ]);
    expect(profilesRes.ok()).toBeTruthy();
    expect(familiesRes.ok()).toBeTruthy();

    const profiles = (await profilesRes.json()) as Array<{
      salaryGradeId: string;
      gradeCode: string;
    }>;
    const families = (await familiesRes.json()) as Array<{
      jobFamilyId: string;
      familyCode: string;
      familyName: string;
      isActive: boolean;
    }>;
    expect(profiles.length).toBeGreaterThan(0);
    const activeFamilies = families.filter((f) => f.isActive);
    expect(activeFamilies.length).toBeGreaterThan(0);

    const targetProfile = profiles[0];
    const detailRes = await page.request.get(
      `/api/kscr/job-profiles/${targetProfile.salaryGradeId}`,
    );
    expect(detailRes.ok()).toBeTruthy();
    const originalDetail = (await detailRes.json()) as {
      profileCode: string | null;
      profileName: string | null;
      families: Array<{ jobFamilyId: string; familyCode: string }>;
      weights: Array<{ pillarCode: string }>;
    };

    const targetFamily =
      activeFamilies.find(
        (f) => !originalDetail.families.some((of) => of.jobFamilyId === f.jobFamilyId),
      ) ?? activeFamilies[0];

    try {
      await page.goto('/app/settings/job-profiles');
      await expect(page.getByRole('heading', { name: 'Job profiles', exact: true })).toBeVisible();

      const row = page.getByTestId(`job-profile-row-${targetProfile.salaryGradeId}`);
      await expect(row).toBeVisible();
      await row.getByRole('button', { name: `Edit profile ${targetProfile.gradeCode}` }).click();

      // Tab 1: Profile (uppercase as typed)
      const codeInput = page.getByLabel('Profile code');
      await codeInput.fill('zz_e2e_p1');
      await expect(codeInput).toHaveValue('ZZ_E2E_P1');

      const nameInput = page.getByLabel('Profile name');
      await nameInput.fill('ZZ E2E Profile Name');

      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Profile details saved')).toBeVisible();

      // Tab 2: Families
      await page.getByRole('tab', { name: 'Families' }).click();
      const familyLabel = page.locator('label', { hasText: targetFamily.familyName }).first();
      const checkbox = familyLabel.getByRole('checkbox');
      if ((await checkbox.getAttribute('aria-checked')) !== 'true') {
        await familyLabel.click();
      }
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Job families updated')).toBeVisible();

      // Reload and verify persisted code, name, and family chip
      await page.reload();
      const reloadedRow = page.getByTestId(`job-profile-row-${targetProfile.salaryGradeId}`);
      await expect(reloadedRow).toContainText('ZZ_E2E_P1');
      await expect(reloadedRow).toContainText('ZZ E2E Profile Name');
      await expect(reloadedRow).toContainText(targetFamily.familyCode);

      // Re-open and test Weights tab (NO Save click!)
      await reloadedRow
        .getByRole('button', { name: `Edit profile ${targetProfile.gradeCode}` })
        .click();
      await page.getByRole('tab', { name: 'Weights' }).click();

      const pillarCodes = originalDetail.weights.map((w) => w.pillarCode);
      expect(pillarCodes.length).toBeGreaterThan(0);

      // Zero all pillars, then set first pillar to 90
      for (const code of pillarCodes) {
        await page.locator(`#weight-${code}`).fill('0');
      }
      await page.locator(`#weight-${pillarCodes[0]}`).fill('90');
      await expect(page.getByTestId('weights-running-total')).toHaveText('90 of 100');
      await expect(page.getByTestId('weights-save-button')).toBeDisabled();

      // Set first pillar to 100 + enter reason -> Save enabled (do NOT click Save)
      await page.locator(`#weight-${pillarCodes[0]}`).fill('100');
      await page.getByLabel('Reason for change').fill('E2E check');
      await expect(page.getByTestId('weights-running-total')).toHaveText('100 of 100');
      await expect(page.getByTestId('weights-save-button')).toBeEnabled();

      // Close sheet and verify 390px layout
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 390, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    } finally {
      await page.request.patch(`/api/kscr/job-profiles/${targetProfile.salaryGradeId}`, {
        data: {
          profileCode: originalDetail.profileCode ?? '',
          profileName: originalDetail.profileName ?? '',
        },
      });
      await page.request.put(`/api/kscr/job-profiles/${targetProfile.salaryGradeId}/families`, {
        data: {
          jobFamilyIds: originalDetail.families.map((f) => f.jobFamilyId),
        },
      });
    }
  });
});
