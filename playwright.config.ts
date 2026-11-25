import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

const requisitionSettingsRun = process.argv.some((arg) => arg.endsWith('requisition-settings.spec.ts'));
const envFile = path.resolve(__dirname, '.env');
if (requisitionSettingsRun && existsSync(envFile)) loadEnvFile(envFile);

const apiPort = Number(process.env.E2E_API_PORT || 4000);
const webPort = Number(process.env.E2E_WEB_PORT || 3000);
const backendDir = path.resolve(__dirname, process.env.E2E_BACKEND_DIR || '../oms-backend');
const captureDir = process.env.E2E_CAPTURE_DIR
  ? path.resolve(process.env.E2E_CAPTURE_DIR)
  : path.resolve(backendDir, '.test-output/advice-captures');

process.env.E2E_CAPTURE_DIR = captureDir;

const localApiOrigin = `http://127.0.0.1:${apiPort}`;
const apiOrigin = requisitionSettingsRun
  ? (process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL ?? localApiOrigin).replace(/\/+$/, '').replace(/\/api\/v1$/, '')
  : localApiOrigin;
const webOrigin = `http://127.0.0.1:${webPort}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 90000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: requisitionSettingsRun ? './e2e/requisition-settings.setup.ts' : './e2e/global-setup.ts',
  globalTeardown: requisitionSettingsRun ? undefined : './e2e/global-teardown.ts',
  use: {
    baseURL: webOrigin,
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
    ...(!requisitionSettingsRun ? [{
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
