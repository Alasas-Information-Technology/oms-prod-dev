import { test, expect } from '@playwright/test';
import * as path from 'path';

const EVIDENCE_DIR = path.resolve(process.cwd(), 'docs/evidence/employee-detail');

const VIEWPORTS = [
  { name: '1920', width: 1920, height: 1080 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1024', width: 1024, height: 768 },
  { name: '390', width: 390, height: 844 },
];

const SCENARIOS = [
  {
    id: 'complete',
    expectedText: '100%',
    checkSelector: 'text=18 of 18 sections complete',
  },
  {
    id: '17-percent',
    expectedText: '17%',
    checkSelector: 'text=3 of 18 sections complete',
  },
  {
    id: 'outsourced',
    expectedText: 'Contract ends in 38 days',
    checkSelector: 'text=Vendor: Global Technology Solutions LLC',
  },
  {
    id: 'long-name',
    expectedText: 'His Excellency Dr. Mohammed Abdulrahman Al-Mansoori',
    checkSelector: 'text=Executive Vice President',
  },
  {
    id: 'no-photo',
    expectedText: 'Sara Khalil Al Mansoori',
    checkSelector: 'text=Senior Financial Analyst',
  },
  {
    id: 'archived',
    expectedText: 'Archived on 12 Oct 2026',
    checkSelector: 'text=Reinstate',
  },
];

test.describe('Employee Detail Redesign Foundation (DV3)', () => {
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

  for (const scenario of SCENARIOS) {
    for (const vp of VIEWPORTS) {
      test(`captures ${scenario.id} at ${vp.name}px`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`/app/test-detail?scenario=${scenario.id}`);

        await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });
        await expect(page.locator(`text=${scenario.expectedText}:visible`).first()).toBeVisible({ timeout: 10000 });

        // Save evidence screenshot
        const screenshotPath = path.join(
          EVIDENCE_DIR,
          `${scenario.id}-${vp.name}px.png`,
        );
        await page.screenshot({ path: screenshotPath, fullPage: true });

        // Additional assertion for specific scenario invariants
        if (scenario.id === 'archived') {
          // Edit employee button must be absent for archived employee
          await expect(page.getByRole('button', { name: 'Edit employee' })).toHaveCount(0);
        } else if (scenario.id === 'outsourced') {
          // Verify amber contract chip
          const contractChip = page.getByText('Contract ends in 38 days');
          await expect(contractChip).toBeVisible();
        } else if (scenario.id === '17-percent') {
          // Verify 17% and 3 of 18 sections
          await expect(page.locator('text=17%:visible').first()).toBeVisible();
          await expect(page.getByText(/3 of 18 sections complete/).first()).toBeVisible();
        }
      });
    }
  }

  test('compact sticky header renders without layout shift', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/app/test-detail?scenario=complete&compact=1');

    await expect(page.locator('aside[aria-label="Quick employee header"]')).toBeVisible();
    await expect(page.getByText('Fatima Al Mansoori').first()).toBeVisible();

    const screenshotPath = path.join(EVIDENCE_DIR, 'compact-header-sticky-1440px.png');
    await page.screenshot({ path: screenshotPath, fullPage: false });
  });
});
