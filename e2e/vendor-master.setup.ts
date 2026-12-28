import { request, type FullConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default async function setup(config: FullConfig) {
  const dir = await mkdtemp(join(tmpdir(), "vendor-proof-"));
  const marker = join(dir, "pending");
  process.env.MASTER_PENDING = marker;
  const baseURL = config.projects[0].use.baseURL;
  const sessions: import("@playwright/test").APIRequestContext[] = [];
  const proof = process.argv.some((a) => a.endsWith("master-proof.spec.ts"));
  const roles = proof
    ? [
        "PROCUREMENT",
        "DEPARTMENT_HEAD",
        "SECTION_HEAD",
        "APPROVER",
        ...Object.keys(process.env)
          .filter((k) => /^E2E_APPROVER_\d+_USER$/.test(k))
          .sort()
          .map((k) => k.slice(4, -5)),
      ]
    : ["PROCUREMENT", "HR"];
  for (const role of roles) {
    const username = process.env["E2E_" + role + "_USER"],
      password = process.env.E2E_PERSONA_PASSWORD;
    if (!username || !password || username === process.env.E2E_ADMIN_USER) {
      console.log(role, "DEFERRED login unavailable");
      continue;
    }
    const api = await request.newContext({ baseURL, timeout: 15000 });
    sessions.push(api);
    try {
      const response = await api.post("/api/auth/login", {
        data: { username, password },
      });
      if (!response.ok()) {
        console.log(role, "DEFERRED", response.status());
        continue;
      }
      const state = join(dir, role);
      await api.storageState({ path: state });
      process.env["MASTER_" + role] = state;
      if (role === "PROCUREMENT") {
        const directory = await api.get("/api/vendors");
        console.log("Directory", directory.status());
        if (directory.ok()) process.env.MASTER_READY = "yes";
        for (const path of [
          "/app/vendors",
          "/app/vendors/new",
          "/app/vendors/ZZ_E2E",
        ])
          await api.get(path);
      }
    } catch {
      console.log(role, "DEFERRED setup unavailable");
    }
  }
  return async () => {
    try {
      // A hard browser timeout can interrupt the test's finally block.
      if (existsSync(marker)) {
        const scope = await readFile(marker, "utf8");
        const recovery = await request.newContext({
          baseURL,
          storageState: process.env.MASTER_PROCUREMENT,
          timeout: 15000,
        });
        try {
          const response = await recovery.delete(scope);
          if (!response.ok()) throw new Error("Fixture cleanup failed");
          console.log("Fallback cleanup ran");
        } finally {
          await recovery.dispose();
        }
      } else console.log("Cleanup check ran. No pending fixture.");
    } finally {
      for (const api of sessions.reverse()) {
        await api.post("/api/auth/logout").catch(() => {});
        await api.dispose();
      }
      await rm(dir, { recursive: true, force: true });
    }
  };
}
