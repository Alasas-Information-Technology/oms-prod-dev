import { request, type FullConfig } from "@playwright/test";
import { chmod, unlink, writeFile } from "node:fs/promises";

export default async function setup(config: FullConfig) {
  const use = config.projects[0].use;
  const state = typeof use.storageState === "string" ? use.storageState : undefined;
  const username = process.env.E2E_ADMIN_USER;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!username || !password || !state) throw new Error("KSCR UI test credentials or storage path are missing.");
  const api = await request.newContext({ baseURL: use.baseURL });
  try {
    const response = await api.post("/api/auth/login", { data: { username, password } });
    if (!response.ok()) throw new Error(`KSCR UI API login failed (HTTP ${response.status()}).`);
    await writeFile(state, JSON.stringify(await api.storageState()), { mode: 0o600, flag: "wx" });
    await chmod(state, 0o600);
  } finally {
    await api.dispose();
  }
  return async () => { await unlink(state).catch(() => undefined); };
}
