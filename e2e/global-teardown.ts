import { existsSync, readFileSync } from 'fs';
import { readFile } from 'fs/promises';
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

const apiPort = Number(process.env.E2E_API_PORT || 4100);
const apiOrigin = `http://127.0.0.1:${apiPort}/api/v1`;
const stateFile = path.resolve(__dirname, '../.test-output/advice-settings.json');

export default async function globalTeardown(): Promise<void> {
  let previous: Record<string, unknown>;
  try {
    previous = JSON.parse(await readFile(stateFile, 'utf8'));
  } catch {
    return;
  }
  if (!previous || Object.keys(previous).length === 0) return;

  const username = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!username || !password) return;

  const login = await fetch(`${apiOrigin}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, confirmRevokeOldest: true }),
  });
  if (!login.ok) return;
  const body = await login.json();
  const token = body.data?.accessToken ?? body.accessToken ?? body.token;
  if (!token) return;

  await fetch(`${apiOrigin}/requisition/settings`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(previous),
  });
}
