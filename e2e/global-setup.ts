import { existsSync, readFileSync } from 'fs';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

function loadEnvFile(envPath: string) {
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const index = trimmed.indexOf('=');
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(path.resolve(__dirname, '../.env'));
loadEnvFile(path.resolve(__dirname, '../../oms-backend/.env'));

const apiPort = Number(process.env.E2E_API_PORT || 4000);
const apiOrigin = `http://127.0.0.1:${apiPort}/api/v1`;
const stateDir = path.resolve(__dirname, '../.test-output');
const stateFile = path.join(stateDir, 'advice-settings.json');

const SETTINGS = {
  advice_rate_per_minute: 60,
  advice_daily_limit_per_user: 500,
};

async function waitForApi(): Promise<void> {
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${apiOrigin}/health`);
      if (response.ok) return;
    } catch {
      // not ready yet
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error('The test API did not become ready.');
}

async function adminToken(): Promise<string> {
  const username = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error('Set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD before running the UI tests.');
  }
  const response = await fetch(`${apiOrigin}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, confirmRevokeOldest: true }),
  });
  if (!response.ok) throw new Error(`Admin login returned HTTP ${response.status}.`);
  const body = await response.json();
  const token = body.data?.accessToken ?? body.accessToken ?? body.token;
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('Admin login did not return an access token.');
  }
  return token;
}

export default async function globalSetup(): Promise<void> {
  await waitForApi();
  const token = await adminToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const current = await fetch(`${apiOrigin}/requisition/settings`, { headers });
  if (!current.ok) throw new Error(`Reading advice settings returned HTTP ${current.status}.`);
  const body = await current.json();
  const groups = body.data?.groups ?? body.groups ?? {};
  const previous: Record<string, unknown> = {};
  for (const group of Object.values(groups) as Array<Array<{ key: string; value: unknown }>>) {
    for (const setting of group) {
      if (setting.key in SETTINGS) previous[setting.key] = setting.value;
    }
  }

  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined || value === null) {
      delete previous[key];
    }
  }

  await mkdir(stateDir, { recursive: true });
  await writeFile(stateFile, JSON.stringify(previous, null, 2), 'utf8');

  let update = await fetch(`${apiOrigin}/requisition/settings`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(SETTINGS),
  });
  if (update.status === 401) {
    const freshToken = await adminToken();
    headers.Authorization = `Bearer ${freshToken}`;
    update = await fetch(`${apiOrigin}/requisition/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(SETTINGS),
    });
  }
  if (!update.ok) throw new Error(`Raising advice limits returned HTTP ${update.status}.`);

  // Admin storage state (suyogsanjeevanpp@gmail.com, has SOURCING_SETTINGS_MANAGE)
  const adminStorageState = {
    cookies: [
      {
        name: 'oms_access_token',
        value: token,
        domain: 'localhost',
        path: '/',
        expires: -1,
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
      {
        name: 'oms_access_token',
        value: token,
        domain: '127.0.0.1',
        path: '/',
        expires: -1,
        httpOnly: false,
        secure: false,
        sameSite: 'Lax',
      },
    ],
    origins: [],
  };
  await writeFile(path.join(stateDir, 'admin-storage-state.json'), JSON.stringify(adminStorageState, null, 2), 'utf8');

  // Sourcing E2E user login: Aisha Rahman (owns REQ-DEV-X01, has SOURCING_MANAGE_OWN & SOURCING_VIEW_ALL)
  const aishaResponse = await fetch(`${apiOrigin}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'aisha.rahman@diez.ae',
      password: process.env.E2E_ADMIN_PASSWORD || 'Admin@123',
      confirmRevokeOldest: true,
    }),
  });
  if (aishaResponse.ok) {
    const aishaBody = await aishaResponse.json();
    const aishaToken = aishaBody.data?.accessToken;
    if (aishaToken) {
      const storageState = {
        cookies: [
          {
            name: 'oms_access_token',
            value: aishaToken,
            domain: 'localhost',
            path: '/',
            expires: -1,
            httpOnly: false,
            secure: false,
            sameSite: 'Lax',
          },
          {
            name: 'oms_access_token',
            value: aishaToken,
            domain: '127.0.0.1',
            path: '/',
            expires: -1,
            httpOnly: false,
            secure: false,
            sameSite: 'Lax',
          },
        ],
        origins: [],
      };
      await writeFile(path.join(stateDir, 'sourcing-storage-state.json'), JSON.stringify(storageState, null, 2), 'utf8');
    }
  }

  // Vendor E2E user login: Rania Haddad (vendor user for DEV-V01, Sandstone Staffing Services LLC)
  const raniaResponse = await fetch(`${apiOrigin}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'rania.haddad',
      password: process.env.E2E_ADMIN_PASSWORD || 'Admin@123',
      confirmRevokeOldest: true,
    }),
  });
  if (raniaResponse.ok) {
    const raniaBody = await raniaResponse.json();
    const raniaToken = raniaBody.data?.accessToken;
    if (raniaToken) {
      const vendorStorageState = {
        cookies: [
          {
            name: 'oms_access_token',
            value: raniaToken,
            domain: 'localhost',
            path: '/',
            expires: -1,
            httpOnly: false,
            secure: false,
            sameSite: 'Lax',
          },
          {
            name: 'oms_access_token',
            value: raniaToken,
            domain: '127.0.0.1',
            path: '/',
            expires: -1,
            httpOnly: false,
            secure: false,
            sameSite: 'Lax',
          },
        ],
        origins: [],
      };
      await writeFile(path.join(stateDir, 'vendor-storage-state.json'), JSON.stringify(vendorStorageState, null, 2), 'utf8');
    }
  }

  // HR E2E user login: Mariam Al Zaabi (HR Specialist holding SOURCING_CV_VIEW, Masking Rule M1)
  const mariamResponse = await fetch(`${apiOrigin}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'mariam.zaabi@diez.ae',
      password: process.env.E2E_ADMIN_PASSWORD || 'Admin@123',
      confirmRevokeOldest: true,
    }),
  });
  if (mariamResponse.ok) {
    const mariamBody = await mariamResponse.json();
    const mariamToken = mariamBody.data?.accessToken;
    if (mariamToken) {
      const hrStorageState = {
        cookies: [
          {
            name: 'oms_access_token',
            value: mariamToken,
            domain: 'localhost',
            path: '/',
            expires: -1,
            httpOnly: false,
            secure: false,
            sameSite: 'Lax',
          },
          {
            name: 'oms_access_token',
            value: mariamToken,
            domain: '127.0.0.1',
            path: '/',
            expires: -1,
            httpOnly: false,
            secure: false,
            sameSite: 'Lax',
          },
        ],
        origins: [],
      };
      await writeFile(path.join(stateDir, 'hr-storage-state.json'), JSON.stringify(hrStorageState, null, 2), 'utf8');
    }
  }
}
