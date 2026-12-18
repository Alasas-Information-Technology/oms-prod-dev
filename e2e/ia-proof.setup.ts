import { request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const roles = ["ADMIN", "SECTION_HEAD", "DEPARTMENT_HEAD", "PANEL", "HR", "HR_SPECIALIST", "LINE_MANAGER", "REQUESTOR", "SYSTEM_ADMIN", "PROCUREMENT", "FINANCE", "OUTSOURCED", "VENDOR"];

export async function routes() {
  return (await readdir("app", { recursive: true }))
    .filter(path => /^(app|vendor)\/.*page\.tsx$/.test(path))
    .map(path => "/" + path.replace(/\/page\.tsx$/, ""));
}

export default async function setup(config: FullConfig) {
  const dir = await mkdtemp(join(tmpdir(), "ia-proof-"));
  const sessions: Array<() => Promise<void>> = [];
  // The user API forbids deletion. Never create persistent accounts for a proof.
  const clean = async () => {
    try {
      for (const close of sessions.reverse()) await close();
    } finally {
      await rm(dir, { recursive: true, force: true });
      console.log("IA cleanup ran. Temporary state removed. No users or vendors created or removed.");
    }
  };
  const inventory = await routes();
  const used = new Set<string>();
  const expected: Record<string, string> = { DEPARTMENT_HEAD: "HOD", PANEL: "PANEL_INTERVIEWER", OUTSOURCED: "EMPLOYEE" };
  const warmed = new Set<string>();
  try {
    for (const role of roles) {
      const username = process.env[`E2E_${role}_USER`];
      const password = role === "ADMIN" ? process.env.E2E_ADMIN_PASSWORD : process.env.E2E_PERSONA_PASSWORD;
      if (!username || !password) {
        console.log(role, "DEFERRED missing environment");
        continue;
      }
      if (used.has(username.toLowerCase())) {
        console.log(role, "DEFERRED duplicate account");
        continue;
      }
      used.add(username.toLowerCase());
      const api = await request.newContext({ baseURL: config.projects[0].use.baseURL, timeout: 15000 });
      sessions.push(async () => {
        try {
          await api.post("/api/auth/logout", { timeout: 5000 });
        } catch {
          console.log(role, "logout unavailable");
        } finally {
          await api.dispose().catch(() => {});
        }
      });
      try {
        const login = await api.post("/api/auth/login", { data: { username, password } });
        if (!login.ok()) {
          console.log(role, "DEFERRED login", login.status());
          continue;
        }
        const context = await api.get("/api/auth/me/context");
        if (!context.ok()) {
          console.log(role, "DEFERRED context", context.status());
          continue;
        }
        const { employee, roles: codes, permissions, user } = await context.json();
        const session = (await login.json()).session;
        if (!user?.userId || user.userId !== session?.userId || !Array.isArray(codes) || !Array.isArray(permissions)
          || (role !== "ADMIN" && (codes.includes("SUPER_ADMIN") || !codes.includes(expected[role] ?? role)))
          || (role === "OUTSOURCED" && employee?.audience !== "OUTSOURCED")) {
          console.log(role, "DEFERRED context mismatch");
          continue;
        }
        const required = new Set<string>();
        if (role !== "VENDOR") {
          if (employee?.employeeId && (permissions.includes("SELF_PROFILE_VIEW") || session.permissions?.includes("*"))) required.add("/app/me");
          if (codes.some((code: string) => ["HOD","HR","HR_SPECIALIST","LINE_MANAGER","SECTION_HEAD","SYSTEM_ADMIN"].includes(code))) required.add("/app/employees");
          if (codes.some((code: string) => ["REQUESTOR","SYSTEM_ADMIN"].includes(code))) required.add("/app/approvals");
          if (codes.some((code: string) => ["PROCUREMENT","SYSTEM_ADMIN"].includes(code))) required.add("/app/requests");
          if (codes.includes("SYSTEM_ADMIN")) required.add("/app/requests/new");
          if (codes.some((code: string) => ["FINANCE","HR_SPECIALIST"].includes(code))) required.add("/app/settings/requisitions");
        }
        process.env[`IA_REQUIRED_${role}`] = JSON.stringify([...required]);
        console.log(role, "context PASS");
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

      }
    }
    return clean;
  } catch {
    await clean();
    throw new Error("Persona setup failed");
  }
}
