import { request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default async function setup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL;
  const password = process.env.E2E_PERSONA_PASSWORD;
  const pending = process.env.E2E_PENDING_REQUEST_ID;
  const sourced = process.env.E2E_SOURCED_REQUEST_ID;
  const candidate = process.env.E2E_REQUEST_CANDIDATE_ID;
  if (!pending || !sourced || !candidate || !password || !process.env.E2E_REQUESTER_USER || !process.env.E2E_APPROVER_USER) return;
  const dir = await mkdtemp(join(tmpdir(), "oms-hub-"));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    for (const role of ["REQUESTER", "APPROVER"]) {
      const api = await request.newContext({ baseURL });
      try {
        const login = await api.post("/api/auth/login", { data: { username: process.env[`E2E_${role}_USER`], password } });
        if (!login.ok()) throw new Error(`Persona login failed (${login.status()})`);
        await api.storageState({ path: join(dir, role) });
        await api.get(`/app/requests/${pending}`);
        if (role === "REQUESTER") {
          await api.get(`/app/requests/${sourced}`);
          await api.get(`/app/requests/${sourced}/candidates/${candidate}`);
        }
      } finally { await api.dispose(); }
    }
    process.env.OMS_HUB_STATE = dir;
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
