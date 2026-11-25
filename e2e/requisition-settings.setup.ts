import { request, type FullConfig } from "@playwright/test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const statePath = path.resolve(".test-output/requisition-settings-state.json");

export function settingsApiOrigin() {
  const base = process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL;
  if (!base) throw new Error("Set E2E_API_BASE_URL or BACKEND_BASE_URL.");
  const url = base.replace(/\/+$/, "");
  return url.endsWith("/api/v1") ? url : `${url}/api/v1`;
}

export default async function setup(config: FullConfig) {
  const username = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!username || !password) throw new Error("Set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD.");
  const baseURL = config.projects.find((project) => project.name === "chromium")?.use.baseURL;
  if (!baseURL) throw new Error("The Chromium project needs a base URL.");

  const client = await request.newContext({ timeout: 15000 });
  try {
    const apiOrigin = settingsApiOrigin();
    const health = await client.get(`${apiOrigin}/health`, { failOnStatusCode: false });
    if (!health.ok()) throw new Error(`API health returned HTTP ${health.status()}.`);
    const login = await client.post(`${settingsApiOrigin()}/auth/login`, {
      data: { username, password },
    });
    const body = await login.json();
    if (!login.ok()) {
      const code = body.error?.code ?? body.code;
      throw new Error(`POST /auth/login returned HTTP ${login.status()}${typeof code === "string" ? ` (${code})` : ""}.`);
    }
    const token: unknown = body.data?.accessToken ?? body.accessToken;
    if (typeof token !== "string" || !token) throw new Error("Admin login returned no access token.");
    const state = {
      cookies: [{
        name: "oms_access_token", value: token, domain: new URL(baseURL).hostname,
        path: "/", expires: -1, httpOnly: true, secure: new URL(baseURL).protocol === "https:", sameSite: "Lax",
      }],
      origins: [],
    };
    await mkdir(path.dirname(statePath), { recursive: true });
    await writeFile(statePath, JSON.stringify(state), { mode: 0o600 });

    const endSession = async () => {
      try {
        const logout = await request.newContext({ timeout: 15000 });
        try {
          await logout.post(`${apiOrigin}/auth/logout`, { headers: { Authorization: `Bearer ${token}` } });
        } finally {
          await logout.dispose();
        }
      } finally {
        await rm(statePath, { force: true });
      }
    };
    const warmup = await request.newContext({ baseURL, storageState: statePath, timeout: 15000 });
    try {
      const page = await warmup.get("/app/settings/requisitions", { maxRedirects: 0 });
      if (!page.ok()) throw new Error(`Requisition settings page warmup returned HTTP ${page.status()}.`);
    } catch (error) {
      await endSession();
      throw error;
    } finally {
      await warmup.dispose();
    }
    return endSession;
  } finally {
    await client.dispose();
  }
}
