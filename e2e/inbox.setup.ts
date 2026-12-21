import { request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default async function setup(config: FullConfig) {
  const username = process.env.E2E_MANAGER_USER;
  const password = process.env.E2E_PERSONA_PASSWORD;
  if (!username || !password) return;
  const api = await request.newContext({ baseURL: config.projects[0].use.baseURL });
  const dir = await mkdtemp(join(tmpdir(), "oms-inbox-"));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    const login = await api.post("/api/auth/login", { data: { username, password } });
    if (!login.ok()) throw new Error(`Manager login failed (${login.status()})`);
    await api.get("/app/approvals");
    const file = join(dir, "manager");
    await api.storageState({ path: file });
    process.env.OMS_INBOX_STATE = file;
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  } finally { await api.dispose(); }
}
