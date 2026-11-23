import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const apiPort = Number(process.env.E2E_API_PORT || 4000);
const webPort = Number(process.env.E2E_WEB_PORT || 3000);
const backendDir = path.resolve(__dirname, process.env.E2E_BACKEND_DIR || '../oms-backend');
const captureDir = process.env.E2E_CAPTURE_DIR
  ? path.resolve(process.env.E2E_CAPTURE_DIR)
  : path.resolve(backendDir, '.test-output/advice-captures');

process.env.E2E_CAPTURE_DIR = captureDir;

const apiOrigin = `http://127.0.0.1:${apiPort}`;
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
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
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
    {
      command: `cd "${backendDir}" && NODE_ENV=test ADVICE_PROVIDER=stub PORT=${apiPort} E2E_CAPTURE_DIR="${captureDir}" npm run start:test-api`,
      url: `${apiOrigin}/api/v1/health`,
      reuseExistingServer: true,
      timeout: 240000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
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
