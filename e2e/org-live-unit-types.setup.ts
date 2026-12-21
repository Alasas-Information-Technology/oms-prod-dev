import { request, type FullConfig } from "@playwright/test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const orgLiveTypesStatePath = path.resolve(
  ".test-output/org-live-unit-types-state.json",
);

export function orgLiveTypesApiOrigin() {
  const base = process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL;
  if (!base) throw new Error("Set E2E_API_BASE_URL or BACKEND_BASE_URL.");
  const url = base.replace(/\/+$/, "");
  return url.endsWith("/api/v1") ? url : `${url}/api/v1`;
}

export default async function setup(config: FullConfig) {
  const username = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error("Set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD.");
  }

  const baseURL = config.projects.find((p) => p.name === "chromium")?.use.baseURL;
  if (!baseURL) throw new Error("The Chromium project needs a base URL.");

  const apiOrigin = orgLiveTypesApiOrigin();
  const client = await request.newContext({ timeout: 45000 });
  let token = "";
  try {
    const health = await client.get(`${apiOrigin}/health`, { failOnStatusCode: false });
    if (!health.ok()) throw new Error(`API health returned HTTP ${health.status()}.`);

    const login = await client.post(`${apiOrigin}/auth/login`, {
      data: { username, password, confirmRevokeOldest: true },
    });
    const body = await login.json();
    if (!login.ok()) {
      const code = body.error?.code ?? body.code;
      throw new Error(`POST /auth/login returned HTTP ${login.status()}${typeof code === "string" ? ` (${code})` : ""}.`);
    }
    token = body.data?.accessToken ?? body.accessToken ?? "";
    if (!token) throw new Error("Login returned no access token.");

    const state = {
      cookies: [
        {
          name: "oms_access_token",
          value: token,
          domain: new URL(baseURL).hostname,
          path: "/",
          expires: -1,
          httpOnly: true,
          secure: new URL(baseURL).protocol === "https:",
          sameSite: "Lax" as const,
        },
      ],
      origins: [],
    };
    await mkdir(path.dirname(orgLiveTypesStatePath), { recursive: true });
    await writeFile(orgLiveTypesStatePath, JSON.stringify(state), { mode: 0o600 });
  } finally {
    await client.dispose();
  }

  const endSession = async () => {
    try {
      const logout = await request.newContext({ timeout: 15000 });
      try {
        await logout.post(`${apiOrigin}/auth/logout`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } finally {
        await logout.dispose();
      }
    } finally {
      await rm(orgLiveTypesStatePath, { force: true });
    }
  };

  // Warm up routes once so Next.js has compiled them before the tests start
  const warmup = await request.newContext({
    baseURL,
    storageState: orgLiveTypesStatePath,
    timeout: 60000,
  });
  try {
    for (const route of [
      "/app/administration/master-data/organization",
      "/app/settings/approvals",
    ]) {
      const res = await warmup.get(route, { maxRedirects: 0 });
      if (!res.ok()) {
        throw new Error(`Route warmup ${route} returned HTTP ${res.status()}.`);
      }
    }
  } catch (err) {
    await endSession();
    throw err;
  } finally {
    await warmup.dispose();
  }

  return endSession;
}
