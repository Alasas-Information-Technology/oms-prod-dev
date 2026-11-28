import { request, type FullConfig } from "@playwright/test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const statePath = path.resolve(".test-output/approval-configuration-state.json");

export const viewerStatePath = path.resolve(".test-output/approval-configuration-viewer-state.json");

export function approvalConfigurationApiOrigin() {
  const base = process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL;
  if (!base) throw new Error("Set E2E_API_BASE_URL or BACKEND_BASE_URL.");
  const url = base.replace(/\/+$/, "");
  return url.endsWith("/api/v1") ? url : `${url}/api/v1`;
}

async function session(config: FullConfig, viewer = false) {
  const username = viewer ? "zz_e2e_cfg_viewer@diez.ae" : process.env.E2E_ADMIN_USER;
  const password = viewer ? process.env.E2E_PERSONA_PASSWORD : process.env.E2E_ADMIN_PASSWORD;
  const storage = viewer ? viewerStatePath : statePath;
  if (!username || !password) throw new Error(viewer ? "Set E2E_PERSONA_PASSWORD." : "Set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD.");
  const baseURL = config.projects.find((project) => project.name === "chromium")?.use.baseURL;
  if (!baseURL) throw new Error("The Chromium project needs a base URL.");

  const client = await request.newContext({ timeout: 15000 });
  try {
    const apiOrigin = approvalConfigurationApiOrigin();
    const health = await client.get(`${apiOrigin}/health`, { failOnStatusCode: false });
    if (!health.ok()) throw new Error(`API health returned HTTP ${health.status()}.`);
    const login = await client.post(`${apiOrigin}/auth/login`, {
      data: { username, password },
    });
    const body = await login.json();
    if (!login.ok()) {
      const code = body.error?.code ?? body.code;
      throw new Error(`POST /auth/login returned HTTP ${login.status()}${typeof code === "string" ? ` (${code})` : ""}.`);
    }
    const token: unknown = body.data?.accessToken ?? body.accessToken;
    if (typeof token !== "string" || !token) throw new Error("Login returned no access token.");
    const state = {
      cookies: [{
        name: "oms_access_token", value: token, domain: new URL(baseURL).hostname,
        path: "/", expires: -1, httpOnly: true, secure: new URL(baseURL).protocol === "https:", sameSite: "Lax",
      }],
      origins: [],
    };
    await mkdir(path.dirname(storage), { recursive: true });
    await writeFile(storage, JSON.stringify(state), { mode: 0o600 });

    const endSession = async () => {
      try {
        const logout = await request.newContext({ timeout: 15000 });
        try {
          await logout.post(`${apiOrigin}/auth/logout`, { headers: { Authorization: `Bearer ${token}` } });
        } finally {
          await logout.dispose();
        }
      } finally {
        await rm(storage, { force: true });
      }
    };
    const warmup = await request.newContext({ baseURL, storageState: storage, timeout: 15000 });
    try {
      const selected = process.argv;
      const routes = viewer ? ["/app/settings/requisitions", "/app/settings/approvals"] : [
        ...(selected.some((arg) => arg.endsWith("requisition-settings.spec.ts")) ? ["/app/settings/requisitions"] : []),
        ...(selected.some((arg) => arg.endsWith("approval-processes.spec.ts")) ? ["/app/settings/approvals"] : []),
      ];
      for (const route of routes) {
        const page = await warmup.get(route, { maxRedirects: 0 });
        if (!page.ok()) throw new Error(`${route} warmup returned HTTP ${page.status()}.`);
      }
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

export default async function setup(config: FullConfig) {
  const viewerOnly = process.env.E2E_APPROVAL_VIEWER_ONLY === "1";
  if (viewerOnly) return session(config, true);
  const admin = await session(config);
  if (!process.argv.some((arg) => arg.endsWith("approval-audit.spec.ts"))) return admin;
  try {
    const viewer = await session(config, true);
    return async () => {
      try { await viewer(); } finally { await admin(); }
    };
  } catch (error) {
    await admin();
    throw error;
  }
}
