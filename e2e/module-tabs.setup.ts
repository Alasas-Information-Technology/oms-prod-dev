import { request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function sessions(config: FullConfig, routes: Record<string, string[]>) {
  const dir = await mkdtemp(join(tmpdir(), "oms-tabs-"));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    for (const [role, paths] of Object.entries(routes)) {
      const username = process.env[`E2E_${role}_USER`];
      const password = role === "ADMIN" ? process.env.E2E_ADMIN_PASSWORD : process.env.E2E_PERSONA_PASSWORD;
      if (!username || !password) continue;
      const api = await request.newContext({ baseURL: config.projects[0].use.baseURL });
      try {
        const login = await api.post("/api/auth/login", { data: { username, password } });
        if (!login.ok()) throw new Error(`Persona login failed (${login.status()})`);
        for (const path of paths) await api.get(path);
        const file = join(dir, role);
        await api.storageState({ path: file });
        process.env[`OMS_STATE_${role}`] = file;
      } finally { await api.dispose(); }
    }
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}

export default function setup(config: FullConfig) {
  return sessions(config, {
    DOCUMENT_REVIEWER: ["/app/vendors"], DEPARTMENT_HEAD: ["/app/vendors"],
    CV_SEARCH: ["/app/selection"], FAIRNESS: ["/app/selection"],
  });
}
