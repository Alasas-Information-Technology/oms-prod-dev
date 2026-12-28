import { request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default async function setup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL;
  const dir = await mkdtemp(join(tmpdir(), "oms-home-"));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    const password = process.env.E2E_PERSONA_PASSWORD;
    for (const role of ["SECTION_HEAD", "HR", "OUTSOURCED"]) {
      const username = process.env[`E2E_${role}_USER`];
      if (!username || !password) continue;
      const api = await request.newContext({ baseURL });
      try {
        const login = await api.post("/api/auth/login", { data: { username, password } });
        if (!login.ok()) throw new Error(`Persona login failed (${login.status()})`);
        await api.storageState({ path: join(dir, role) });
        for (const path of role === "OUTSOURCED"
          ? ["/app", "/app/me", "/app/me/leave", "/app/me/attendance", "/app/me/work-reports", "/app/me/security"]
          : ["/app"]) await api.get(path);
      } finally {
        await api.dispose();
      }
    }
    process.env.OMS_HOME_STATE = dir;
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
