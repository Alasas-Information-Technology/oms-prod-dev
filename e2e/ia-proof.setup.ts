import { request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const roles = ["ADMIN", "SECTION_HEAD", "DEPARTMENT_HEAD", "PANEL", "HR", "PROCUREMENT", "FINANCE", "OUTSOURCED", "VENDOR"];

export async function routes() {
  return (await readdir("app", { recursive: true }))
    .filter(path => /^(app|vendor)\/.*page\.tsx$/.test(path))
    .map(path => "/" + path.replace(/\/page\.tsx$/, ""));
}

export default async function setup(config: FullConfig) {
  const dir = await mkdtemp(join(tmpdir(), "ia-proof-"));
  const clean = () => rm(dir, { recursive: true, force: true });
  const inventory = await routes();
  const warmed = new Set<string>();
  try {
    for (const role of roles) {
      const username = process.env[`E2E_${role}_USER`];
      const password = role === "ADMIN" ? process.env.E2E_ADMIN_PASSWORD : process.env.E2E_PERSONA_PASSWORD;
      if (!username || !password) {
        console.log(role, "DEFERRED missing environment");
        continue;
      }
      const api = await request.newContext({ baseURL: config.projects[0].use.baseURL, timeout: 15000 });
      try {
        const login = await api.post("/api/auth/login", { data: { username, password } });
        if (!login.ok()) {
          console.log(role, "DEFERRED login", login.status());
          continue;
        }
        const file = join(dir, role);
        await api.storageState({ path: file });
        process.env[`IA_STATE_${role}`] = file;
        const root = role === "VENDOR" ? "/vendor" : "/app";
        if (warmed.has(root)) continue;
        warmed.add(root);
        const remaining = inventory.filter(url => url.startsWith(root) && !url.includes("["));
        while (remaining.length) {
          await Promise.all(remaining.splice(0, 3).map(url => api.get(url).catch(() => console.log("Warm timeout", url))));
        }
      } catch {
        console.log(role, "Setup failed");
      } finally {
        await api.dispose();
      }
    }
    return clean;
  } catch {
    await clean();
    throw new Error("Persona setup failed");
  }
}
