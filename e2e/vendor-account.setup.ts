import { request, type FullConfig } from "@playwright/test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const vendorAccountStates = {
  admin: path.resolve(".test-output/vendor-account-admin.json"),
  member: path.resolve(".test-output/vendor-account-member.json"),
  internal: path.resolve(".test-output/vendor-account-internal.json"),
};

export function vendorTestApi() {
  return (process.env.E2E_API_BASE_URL ?? process.env.BACKEND_BASE_URL ?? `http://127.0.0.1:${process.env.E2E_API_PORT || 4000}`)
    .replace(/\/+$/, "").replace(/\/api\/v1$/, "").replace("://localhost:", "://127.0.0.1:") + "/api/v1";
}

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects.find((project) => project.name === "chromium")?.use.baseURL;
  if (!baseURL) throw new Error("Chromium base URL is required.");
  const password = process.env.E2E_PERSONA_PASSWORD;
  if (!password) throw new Error("E2E_PERSONA_PASSWORD is required.");
  const api = await request.newContext({ baseURL: vendorTestApi() + "/", timeout: 15_000 });
  const tokens: string[] = [];
  const onlyDocuments = process.argv.includes("F-V4");
  const onlyUsers = process.argv.includes("F-V5");

  async function cleanup() {
    try {
      await Promise.allSettled(tokens.map((token) => api.post("auth/logout", {
        headers: { Authorization: `Bearer ${token}` },
      })));
    } finally {
      await api.dispose();
      await Promise.all(Object.values(vendorAccountStates).map((file) => rm(file, { force: true })));
    }
  }

  async function login(role: keyof typeof vendorAccountStates, username: string, secret: string) {
    const response = await api.post("auth/login", { data: { username, password: secret } });
    if (!response.ok()) {
      const body = await response.json().catch(() => null);
      throw new Error(`${role} login returned HTTP ${response.status()} ${body?.error?.code ?? body?.code ?? ""}`);
    }
    const body = await response.json();
    const token: string | undefined = body.data?.accessToken ?? body.accessToken;
    if (!token) throw new Error(`${role} login returned no access token.`);
    tokens.push(token);
    const state = { cookies: [{
      name: "oms_access_token", value: token, domain: new URL(baseURL!).hostname, path: "/",
      expires: -1, httpOnly: true, secure: new URL(baseURL!).protocol === "https:", sameSite: "Lax" as const,
    }], origins: [] };
    await writeFile(vendorAccountStates[role], JSON.stringify(state), { mode: 0o600 });
    return state;
  }

  try {
    await mkdir(path.dirname(vendorAccountStates.admin), { recursive: true });
    await Promise.all(Object.values(vendorAccountStates).map((file) => rm(file, { force: true })));
    const admin = await login("admin", "rania.haddad@v01.diez-dev.test", password);
    await login("member", "joseph.mathew@v01.diez-dev.test", password);
    if (!onlyUsers) {
      const hrUsers = ["zz_e2e_hr_head@diez.ae", "aisha.alnuaimi"];
      for (const username of hrUsers) {
        try {
          await login("internal", username, password);
          break;
        } catch (error) {
          console.log(error instanceof Error ? error.message : "HR persona login failed.");
        }
      }
    }
    const routes = onlyDocuments
      ? ["/vendor/account/documents", "/vendor/account/documents/warmup"]
      : onlyUsers ? ["/vendor/account/users"]
        : ["/vendor/account/company", "/vendor/account/documents", "/vendor/account/documents/warmup", "/vendor/account/users"];
    const warm = await request.newContext({ baseURL, storageState: admin, timeout: 30_000 });
    try {
      for (const route of routes) {
        const response = await warm.get(route, { maxRedirects: 0 });
        if (!response.ok()) throw new Error(`Page warmup ${route} returned HTTP ${response.status()}.`);
      }
    } finally {
      await warm.dispose();
    }
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
