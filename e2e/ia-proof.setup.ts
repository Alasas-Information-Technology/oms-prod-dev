import { expect, request, type FullConfig } from "@playwright/test";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const roles = ["ADMIN", "SECTION_HEAD", "DEPARTMENT_HEAD", "PANEL", "HR", "HR_SPECIALIST", "LINE_MANAGER", "REQUESTOR", "SYSTEM_ADMIN", "PROCUREMENT", "FINANCE", "OUTSOURCED", "VENDOR"];

export async function routes() {
  return (await readdir("app", { recursive: true }))
    .filter(path => /^(app|vendor)\/.*page\.tsx$/.test(path))
    .map(path => "/" + path.replace(/\/page\.tsx$/, ""));
}

const backendBase = () =>
  (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

interface PurgeResponse {
  success?: boolean;
  data?: {
    mode?: string;
    status?: string;
    counts?: {
      rowsFound?: number;
      tables?: number;
      tablesWithRealRowsCaught?: number;
      blockingLinks?: number;
      rowsRemoved?: number;
    };
    links?: Array<{ fkName?: string; childTable?: string; rowsFound?: number; blocking?: boolean }>;
  };
}

async function runPurge(
  token: string,
  mode: "REPORT" | "DELETE",
): Promise<{ status: number; body: PurgeResponse }> {
  const api = await request.newContext({ timeout: 30000 });
  try {
    const res = await api.post(`${backendBase()}/test-support/e2e/purge`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { mode },
    });
    const body = (await res.json().catch(() => ({}))) as PurgeResponse;
    return { status: res.status(), body };
  } finally {
    await api.dispose().catch(() => {});
  }
}

export default async function setup(config: FullConfig) {
  const dir = await mkdtemp(join(tmpdir(), "ia-proof-"));
  const sessions: Array<() => Promise<void>> = [];
  let adminToken: string | undefined;
  let purgeActive = false;

  const clean = async () => {
    try {
      for (const close of sessions.reverse()) await close();
      if (purgeActive && adminToken) {
        const teardown = await runPurge(adminToken, "DELETE");
        console.log("IA teardown purge:", teardown.status, teardown.body.data?.status, JSON.stringify(teardown.body.data?.counts ?? {}));
        expect(teardown.status).toBe(200);
        expect(teardown.body.data?.counts?.blockingLinks ?? 0).toBe(0);
      } else {
        console.log("IA cleanup ran. Temporary state removed. Purge DELETE skipped (not activated).");
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  };

  // Gate: verify IB4 purge endpoint REPORT before creating any ZZ_E2E personas.
  const adminUser = process.env.E2E_ADMIN_USER;
  const adminPassword = process.env.E2E_ADMIN_PASSWORD;
  if (adminUser && adminPassword) {
    const authApi = await request.newContext({ timeout: 15000 });
    try {
      const loginRes = await authApi.post(`${backendBase()}/auth/login`, {
        data: { username: adminUser, password: adminPassword, confirmRevokeOldest: true },
      });
      if (!loginRes.ok()) {
        console.log("IA purge gate DEFERRED: admin login", loginRes.status());
        process.env.IA_PURGE_STATUS = `DEFERRED_LOGIN_${loginRes.status()}`;
        return clean;
      }
      const loginJson = (await loginRes.json().catch(() => ({}))) as {
        accessToken?: string;
        token?: string;
        data?: { accessToken?: string; token?: string };
      };
      adminToken = loginJson.accessToken || loginJson.token || loginJson.data?.accessToken || loginJson.data?.token;
      if (!adminToken) {
        console.log("IA purge gate DEFERRED: no token returned");
        process.env.IA_PURGE_STATUS = "DEFERRED_NO_TOKEN";
        return clean;
      }

      const report = await runPurge(adminToken, "REPORT");
      const reportStatus = report.body.data?.status ?? "";
      console.log(
        "IA purge REPORT:",
        report.status,
        reportStatus,
        JSON.stringify(report.body.data?.counts ?? {}),
      );
      if (report.status !== 200 || !reportStatus.toLowerCase().startsWith("ready")) {
        process.env.IA_PURGE_STATUS = reportStatus || `HTTP_${report.status}`;
        const blockers = (report.body.data?.links ?? [])
          .filter(l => l.blocking)
          .map(l => `${l.fkName} (${l.childTable}: ${l.rowsFound})`);
        if (blockers.length) console.log("IA purge blockers:", blockers.join("; "));
        console.log("IA persona provisioning stopped because purge REPORT is not Ready.");
        return clean;
      }

      const del = await runPurge(adminToken, "DELETE");
      console.log("IA start purge DELETE:", del.status, del.body.data?.status, JSON.stringify(del.body.data?.counts ?? {}));
      if (del.status !== 200) {
        process.env.IA_PURGE_STATUS = `DELETE_FAILED_${del.status}`;
        return clean;
      }
      purgeActive = true;
      process.env.IA_PURGE_STATUS = "READY";
    } finally {
      await authApi.dispose().catch(() => {});
    }
  } else {
    console.log("IA purge gate DEFERRED: E2E_ADMIN_USER/E2E_ADMIN_PASSWORD not set");
    process.env.IA_PURGE_STATUS = "DEFERRED_MISSING_ENV";
    return clean;
  }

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
