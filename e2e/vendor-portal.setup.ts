import { request, type FullConfig } from "@playwright/test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const vendorStatePath = path.resolve(".test-output/vendor-portal-state.json");

function apiOrigin() {
  const port = Number(process.env.E2E_API_PORT || 4000);
  return `http://127.0.0.1:${port}/api/v1`;
}

export default async function globalSetup(config: FullConfig) {
  const username = process.env.E2E_VENDOR_USER ?? "rania.haddad@v01.diez-dev.test";
  const password = process.env.E2E_PERSONA_PASSWORD;
  if (!password) {
    throw new Error("Set E2E_PERSONA_PASSWORD before running vendor portal UI tests.");
  }

  const baseURL = config.projects.find((p) => p.name === "chromium")?.use.baseURL;
  if (!baseURL) throw new Error("Chromium project needs a baseURL.");

  const client = await request.newContext({ timeout: 15000 });
  let token = "";
  const origin = apiOrigin();
  try {
    const deadline = Date.now() + 180000;
    let healthy = false;
    while (Date.now() < deadline) {
      try {
        const res = await client.get(`${origin}/health`, { failOnStatusCode: false });
        if (res.ok()) {
          healthy = true;
          break;
        }
      } catch {
        // wait for webServer
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (!healthy) throw new Error("API health check timed out.");

    const login = await client.post(`${origin}/auth/login`, {
      data: { username, password, confirmRevokeOldest: true },
    });
    const body = await login.json();
    if (!login.ok()) {
      throw new Error(`Vendor login failed with HTTP ${login.status()}.`);
    }
    token = body.data?.accessToken ?? body.accessToken ?? "";
    if (!token) throw new Error("Vendor login returned no accessToken.");

    // Ensure English baseline before tests start
    await client.put(`${origin}/vendor/portal/me/preferences`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { language: "en" },
    });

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
    await mkdir(path.dirname(vendorStatePath), { recursive: true });
    await writeFile(vendorStatePath, JSON.stringify(state), { mode: 0o600 });
  } finally {
    await client.dispose();
  }

  return async () => {
    const cleanup = await request.newContext({ timeout: 15000 });
    try {
      if (token) {
        await cleanup.put(`${origin}/vendor/portal/me/preferences`, {
          headers: { Authorization: `Bearer ${token}` },
          data: { language: "en" },
        });
        await cleanup.post(`${origin}/auth/logout`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } finally {
      await cleanup.dispose();
      await rm(vendorStatePath, { force: true });
    }
  };
}
