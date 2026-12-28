import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import { tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

const approvalConfigurationRun = process.argv.some((arg) => /(?:requisition-settings|approval-processes|approval-draft|approval-preview|approval-publish|approval-audit)\.spec\.ts$/.test(arg));
const orgLiveTypesRun = process.argv.some((arg) => /org-live-unit-types\.spec\.ts$/.test(arg));
const kscrFixtureRun = process.argv.some((arg) => /(?:ju2-job-profiles|mu1-advice-mix|mu2-advice-submit)\.spec\.ts$/.test(arg));
const kscrUiRun = process.argv.some((arg) => /kscr-kf[1-5]\.spec\.ts$/.test(arg));
const revisionTenRun = process.argv.some((arg) => /revision10-[^/]+\.spec\.ts$/.test(arg));
const redirectsRun = process.argv.some(arg => arg.endsWith('/redirects.spec.ts'));
const homeRun = process.argv.some(arg => arg.endsWith('/home-space.spec.ts'));
const hubRun = process.argv.some(arg => arg.endsWith('/request-hub.spec.ts'));
const inboxRun = process.argv.some(arg => arg.endsWith('/unified-inbox.spec.ts'));
const moduleRun = process.argv.some(arg => arg.endsWith('/module-tabs.spec.ts'));
const settingsRun = process.argv.some(arg => arg.endsWith('/settings-moves.spec.ts'));
const masterRun = process.argv.some(arg => /\/vendor-master-.*\.spec\.ts$/.test(arg));
const proofRun = process.argv.some(arg => arg.endsWith('/ia-proof.spec.ts'));
const festivalRun = process.argv.some(arg => /festival-[^/]+\.spec\.ts$/.test(arg));
const authenticatedRun = festivalRun || masterRun || proofRun || settingsRun || moduleRun || inboxRun || hubRun || kscrUiRun || revisionTenRun || redirectsRun || homeRun;
const requisitionRevisionRun = process.argv.some((arg) => /revision[789]-[^/]+\.spec\.ts$/.test(arg));
const requestFlowJdRun = kscrFixtureRun || process.argv.some((arg) => /(?:request-flow-job-descriptions|request-flow-budget-auto|request-flow-a11y|request-flow-settings-ru4|kscr-settings)\.spec\.ts$/.test(arg));
const vendorAccountRun = process.argv.some((arg) => /vendor-portal-account\.spec\.ts$/.test(arg));
const vendorPortalRun = process.argv.some((arg) => /vendor-portal-[^/\\]+\.spec\.ts$/.test(arg));
const envFile = path.resolve(__dirname, '.env');
if ((approvalConfigurationRun || orgLiveTypesRun || vendorPortalRun || requestFlowJdRun || requisitionRevisionRun || authenticatedRun) && existsSync(envFile)) loadEnvFile(envFile);
if (kscrFixtureRun && !process.env.E2E_BACKEND_DIR?.trim()) {
  throw new Error('Set E2E_BACKEND_DIR to the oms-backend checkout before running the KSCR fixture tests.');
}

const apiPort = Number(process.env.E2E_API_PORT || 4000);
const webPort = Number(process.env.E2E_WEB_PORT || 3000);
const backendDir = path.resolve(__dirname, process.env.E2E_BACKEND_DIR || '../oms-backend');
const captureDir = process.env.E2E_CAPTURE_DIR
  ? path.resolve(process.env.E2E_CAPTURE_DIR)
  : path.resolve(backendDir, '.test-output/advice-captures');

process.env.E2E_CAPTURE_DIR = captureDir;

const localApiOrigin = `http://127.0.0.1:${apiPort}`;
const apiOrigin = approvalConfigurationRun || orgLiveTypesRun || vendorAccountRun || requisitionRevisionRun || authenticatedRun
  ? (process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL ?? localApiOrigin).replace(/\/+$/, '').replace(/\/api\/v1$/, '')
  : localApiOrigin;
const webOrigin = `http://127.0.0.1:${webPort}`;

export default defineConfig({
  testDir: './e2e',
  timeout: orgLiveTypesRun || vendorAccountRun || authenticatedRun ? 60000 : 90000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: festivalRun ? undefined : masterRun ? "./e2e/vendor-master.setup.ts" : proofRun ? './e2e/ia-proof.setup.ts' : settingsRun ? './e2e/settings-moves.setup.ts' : moduleRun ? './e2e/module-tabs.setup.ts' : inboxRun ? './e2e/inbox.setup.ts' : hubRun ? './e2e/request-hub.setup.ts' : homeRun ? './e2e/home-space.setup.ts' : redirectsRun ? undefined : orgLiveTypesRun ? './e2e/org-live-unit-types.setup.ts' : authenticatedRun ? './e2e/kscr-ui.setup.ts' : kscrFixtureRun
    ? './e2e/kscr-fixture.setup.ts'
    : requestFlowJdRun || requisitionRevisionRun
    ? undefined
    : vendorAccountRun
      ? './e2e/vendor-account.setup.ts'
      : approvalConfigurationRun
        ? './e2e/approval-configuration.setup.ts'
        : vendorPortalRun
          ? './e2e/vendor-portal.setup.ts'
          : './e2e/global-setup.ts',
  globalTeardown: orgLiveTypesRun || authenticatedRun || requestFlowJdRun || requisitionRevisionRun || approvalConfigurationRun || vendorPortalRun ? undefined : './e2e/global-teardown.ts',
  use: {
    baseURL: webOrigin,
    ...(authenticatedRun && !festivalRun && !masterRun && !proofRun && !settingsRun && !moduleRun && !inboxRun && !hubRun && !homeRun && !redirectsRun ? { storageState: path.join(tmpdir(), `oms-authenticated-ui-${process.pid}.json`) } : {}),
    trace: 'off',
    video: 'off',
    screenshot: 'off',
    headless: true,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
  webServer: [
    ...(!approvalConfigurationRun && !orgLiveTypesRun && !vendorAccountRun && !requestFlowJdRun && !requisitionRevisionRun && !authenticatedRun ? [{
      command: `cd "${backendDir}" && NODE_ENV=test ADVICE_PROVIDER=stub PORT=${apiPort} E2E_CAPTURE_DIR="${captureDir}" npm run start:test-api`,
      url: `${apiOrigin}/api/v1/health`,
      reuseExistingServer: true,
      timeout: 240000,
      stdout: 'pipe',
      stderr: 'pipe',
    } as const] : []),
    {
      command: `NEXT_DIST_DIR=.next-test BACKEND_BASE_URL=${apiOrigin} E2E_CAPTURE_DIR="${captureDir}" npm run dev -- --port ${webPort} --hostname 127.0.0.1`,
      url: webOrigin,
      reuseExistingServer: true,
      timeout: 180000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
