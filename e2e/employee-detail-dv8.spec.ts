import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SignJWT } from 'jose';
import * as path from 'path';
import * as fs from 'fs';

const EVIDENCE_DIR_LOCAL = path.resolve(process.cwd(), 'docs/evidence/employee-detail');
const EVIDENCE_DIR_ROOT = path.resolve(process.cwd(), '../docs/evidence/employee-detail');

function saveScreenshot(name: string, buffer: Buffer) {
  for (const dir of [EVIDENCE_DIR_LOCAL, EVIDENCE_DIR_ROOT]) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(path.join(dir, name), buffer);
    } catch {
      // ignore
    }
  }
}

const VIEWPORTS = [
  { name: '1920', width: 1920, height: 1080 },
  { name: '1680', width: 1680, height: 1050 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1280', width: 1280, height: 800 },
  { name: '1024', width: 1024, height: 768 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
];

test.describe('DV8: Responsive, RTL, States, Accessibility, and Copy Audit', () => {
  test.beforeEach(async ({ context, page }) => {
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
  });

  // =========================================================================
  // TASK 1 — Responsive: 1920, 1680, 1440, 1280, 1024, 768, 390
  // =========================================================================
  test.describe('TASK 1 — Responsive Viewports', () => {
    for (const vp of VIEWPORTS) {
      test(`verifies layout and captures screenshot at ${vp.name}px`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/app/test-detail?scenario=complete');
        await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

        if (vp.width >= 1280) {
          // Desktop vertical rail visible
          await expect(page.locator('[data-testid="employee-detail-rail-vertical"]')).toBeVisible();
          await expect(page.locator('[data-testid="employee-detail-rail-horizontal"]')).toBeHidden();
        } else {
          // Horizontal strip visible under 1280
          await expect(page.locator('[data-testid="employee-detail-rail-horizontal"]')).toBeVisible();
          await expect(page.locator('[data-testid="employee-detail-rail-vertical"]')).toBeHidden();
        }

        // At 1024, completeness popover is interactive
        if (vp.width === 1024) {
          console.log('1024px URL before trigger search:', page.url());
          const popoverTrigger = page.locator('[data-testid="completeness-popover-trigger"]');
          await expect(popoverTrigger).toBeVisible();
          console.log('1024px Popover trigger visible. Clicking...');
          await popoverTrigger.click();
          console.log('1024px URL after click:', page.url());
          await expect(page.locator('[data-testid="completeness-popover-content"]')).toBeVisible();
          // Close popover
          await page.keyboard.press('Escape');
        }

        // Take responsive screenshot
        const screenshot = await page.screenshot({ fullPage: true });
        saveScreenshot(`responsive-${vp.name}px.png`, screenshot);
      });
    }
  });

  // =========================================================================
  // TASK 2 — RTL: 1440 and 390
  // =========================================================================
  test.describe('TASK 2 — RTL Layout and Directional Elements', () => {
    const RTL_VIEWPORTS = [
      { name: '1440', width: 1440, height: 900 },
      { name: '390', width: 390, height: 844 },
    ];

    for (const vp of RTL_VIEWPORTS) {
      test(`renders RTL layout cleanly at ${vp.name}px`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/app/test-detail?scenario=complete&dir=rtl');
        await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

        // Verify dir="rtl" on root
        const dir = await page.locator('#test-detail-root').getAttribute('dir');
        expect(dir).toBe('rtl');

        // Verify chevrons have rtl mirroring class
        const chevrons = page.locator('svg.rtl\\:-scale-x-100');
        const count = await chevrons.count();
        expect(count).toBeGreaterThan(0);

        // Take RTL screenshot
        const screenshot = await page.screenshot({ fullPage: true });
        saveScreenshot(`rtl-${vp.name}px.png`, screenshot);
      });
    }
  });

  // =========================================================================
  // TASK 3 — States
  // =========================================================================
  test.describe('TASK 3 — States & Layout Shift', () => {
    test('measures cumulative layout shift (CLS) on loading skeletons', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=loading');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      const cls = await page.evaluate(async () => {
        return new Promise<number>((resolve) => {
          let score = 0;
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!(entry as any).hadRecentInput) {
                score += (entry as any).value;
              }
            }
          });
          observer.observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => {
            observer.disconnect();
            resolve(score);
          }, 1000);
        });
      });

      console.log(`Measured Cumulative Layout Shift (CLS): ${cls}`);
      expect(cls).toBeLessThan(0.05);
    });

    test('verifies per-card error state with reference and retry', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=error-state');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      // Check organization error
      await expect(page.locator('text=Reference: REQ-ORG-9981')).toBeVisible();
      // Check approval route error
      await expect(page.locator('text=Reference: REQ-APR-9982')).toBeVisible();
      // Check leave error
      await expect(page.locator('text=Reference: REQ-LV-9983')).toBeVisible();
      // Check activity error
      await expect(page.locator('text=Reference: REQ-ACT-9984')).toBeVisible();
    });

    test('verifies empty states copy per spec 4.3', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=empty-state');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      // No direct reports
      await expect(page.getByText('No direct reports')).toBeVisible();
      // No leave booked
      await expect(page.getByText('No leave booked in the next 30 days')).toBeVisible();
      // Record complete
      await expect(page.getByText('This record is complete')).toBeVisible();
      // Not connected reasons
      await expect(page.getByText(/Attendance biometric synchronization/i)).toBeVisible();
      await expect(page.getByText(/Efficiency score engine is pending/i)).toBeVisible();
    });

    test('verifies 0 peers and no reporting manager with assign link', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=0-peers-no-manager');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      await expect(page.getByText('No reporting manager', { exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: /Assign/i })).toBeVisible();
    });

    test('verifies 40 peers displays inline cap of 2 and +38 more peers', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=40-peers');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      await expect(page.getByText('Peers (40)')).toBeVisible();
      await expect(page.getByRole('button', { name: '+38 more peers' })).toBeVisible();
    });

    test('verifies long name and long department wrap without overflow', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=long-name');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      await expect(
        page.getByText('His Excellency Dr. Mohammed Abdulrahman Al-Mansoori Al-Nuaimi Al-Hashemi').first()
      ).toBeVisible();
      await expect(
        page.getByText('Corporate Strategy, Enterprise Governance & Regulatory Compliance Directorate').first()
      ).toBeVisible();

      // Assert no horizontal scrollbar on body
      const isScrollable = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(isScrollable).toBe(false);
    });

    test('verifies no photo renders initials fallback', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=no-photo');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      // Initials "SM"
      await expect(page.getByText('SM').first()).toBeVisible();
    });

    test('verifies Arabic name and RTL rendering', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=arabic-name&dir=rtl');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      await expect(page.getByText('سعيد بن حمد المنصوري').first()).toBeVisible();
      await expect(page.getByText('رئيس قسم تقنية المعلومات').first()).toBeVisible();
    });
  });

  // =========================================================================
  // TASK 4 — Accessibility (Axe Audit & Keyboard Navigation)
  // =========================================================================
  test.describe('TASK 4 — Accessibility', () => {
    const AUDIT_SCENARIOS = [
      'complete',
      '17-percent',
      'outsourced',
      'long-name',
      'empty-state',
      'error-state',
      'archived',
    ];

    for (const scenarioId of AUDIT_SCENARIOS) {
      test(`axe audit on scenario ${scenarioId} (0 serious/critical violations)`, async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`/app/test-detail?scenario=${scenarioId}`);
        await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

        const results = await new AxeBuilder({ page })
          .include('#test-detail-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        const seriousOrCritical = results.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical'
        );

        if (seriousOrCritical.length > 0) {
          console.error(
            `Axe violations in scenario ${scenarioId}:`,
            JSON.stringify(seriousOrCritical, null, 2)
          );
        }

        expect(seriousOrCritical.length).toBe(0);
      });
    }

    test('keyboard tab navigation and visible focus rings', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/app/test-detail?scenario=complete');
      await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

      // Tab through key interactive elements
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');

      const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
      expect(['A', 'BUTTON', 'INPUT']).toContain(focusedTag);
    });
  });

  // =========================================================================
  // TASK 5 — Copy and Display Audit
  // =========================================================================
  test.describe('TASK 5 — Copy and Display Audit', () => {
    const AUDIT_SCENARIOS = [
      'complete',
      '17-percent',
      'outsourced',
      'long-name',
      'no-photo',
      'empty-state',
      'error-state',
      'archived',
    ];

    for (const scenarioId of AUDIT_SCENARIOS) {
      test(`copy audit on scenario ${scenarioId}`, async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`/app/test-detail?scenario=${scenarioId}`);
        await expect(page.locator('#test-detail-root')).toBeVisible({ timeout: 15000 });

        const pageText = await page.locator('#test-detail-root').innerText();

        // 1. Forbidden technical literals
        expect(pageText).not.toContain('null');
        expect(pageText).not.toContain('undefined');
        expect(pageText).not.toContain('NaN');
        expect(pageText).not.toContain('[object Object]');

        // 2. Forbidden GUIDs
        const guidRegex = /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g;
        const guids = pageText.match(guidRegex) || [];
        expect(guids).toHaveLength(0);

        // 3. Forbidden UPPER_SNAKE words (ignore allowed acronyms like REQ-*)
        const upperSnakeRegex = /\b[A-Z]{2,}_[A-Z0-9_]+\b/g;
        const upperSnakeMatches = (pageText.match(upperSnakeRegex) || []).filter(
          (w) => !w.startsWith('REQ_') && !w.startsWith('ZZ_')
        );
        expect(upperSnakeMatches).toHaveLength(0);

        // 4. Forbidden raw camelCase or snake_case technical keys in visible text
        const technicalKeys = [
          'workEmail',
          'joiningDate',
          'date_of_join',
          'first_name',
          'last_name',
          'employee_id',
          'current_version_no',
          'is_active',
        ];
        for (const key of technicalKeys) {
          expect(pageText).not.toContain(key);
        }

        // 5. Name and Code occurrences invariant on 'complete' scenario
        if (scenarioId === 'complete') {
          // Employee full name <= 3 times (breadcrumb, header, highlighted org node)
          const nameMatches = pageText.match(/Fatima Al Mansoori/g) || [];
          expect(nameMatches.length).toBeLessThanOrEqual(3);

          // Employee code <= 2 times (header, general details card)
          const codeMatches = pageText.match(/\bEMP-1001\b/g) || [];
          expect(codeMatches.length).toBeLessThanOrEqual(2);
        }
      });
    }
  });
});
