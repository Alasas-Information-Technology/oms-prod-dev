export interface PlatformHealthCheck {
  name: string;
  status: string;
  durationMs: number | null;
  checkedAt: string;
}

export interface PlatformJob {
  name: string;
  label: string;
  schedule: string;
  route: string;
  lastRunAt: string | null;
  result: string;
  durationMs: number | null;
  nextRunHint: string;
}

export interface PlatformSettingItem {
  key: string;
  label: string;
  description: string;
  type: "BOOL" | "INT" | "TEXT" | "DECIMAL";
  defaultValue: string;
  storedValue: string;
  effectiveValue: string;
  forcedOffByEnv: boolean;
  envVar: string | null;
  limits: { min: number | null; max: number | null; maxLength: number | null };
  revision: string | null;
  updatedAt: string | null;
}

export interface PlatformDashboardData {
  environment: {
    database: string;
    nodeEnv: string;
    commit: string;
    storageProvider: string;
    storageRegion: string | null;
    testRoutesEnabled: boolean;
  };
  health: PlatformHealthCheck[];
  jobs: PlatformJob[];
  queues: {
    approvalOverdue: number;
    stagingWaiting: number;
    notificationFailures: number;
    kscrOutboxPending: number;
  };
  errors: { last24h5xx: number; byRoute: Array<{ route: string; count: number }> };
  securitySignals: {
    failedLogins24h: number;
    lockedAccounts: number;
    activeSessions: number;
    replayEvents24h: number;
  };
  integrity: {
    identityDrift: number;
    usersWithoutScope: number;
    rolesWithNoHolders: number;
    unitsWithoutManager: number;
    permissionSpellingPairs: string[];
    baselineMatches: boolean;
  };
  switches: PlatformSettingItem[];
}

export interface AdminDashboardData {
  people: {
    headcountInternal: number;
    headcountOutsourced: number;
    headcountTotal: number;
    joinersThisMonth: number;
    leaversThisMonth: number;
    docsExpiring30d: number;
    href: string;
  };
  vendors: {
    active: number;
    accredited: number;
    docsToReview: number;
    docsExpiring: number;
    href: string;
  };
  requisitions: { open: number; overdueApprovals: number; href: string };
  approvals: { overdue: number; href: string };
  dataCollection: {
    openRounds: number;
    submitted: number;
    toReview: number;
    approved: number;
    href: string;
  };
  access: {
    activeUsers: number;
    invitedUsers: number;
    lockedUsers: number;
    superAdmins: Array<{ userId: string; displayName: string; roleName: string }>;
    href: string;
  };
  security: { failedLogins7d: number; activeSessions: number; href: string };
  setup: {
    unitsWithoutManager: number;
    usersWithoutScope: number;
    gradesWithoutAmounts: number;
    href: string;
  };
  recentAdminChanges: Array<{
    eventType: string;
    description: string;
    createdAt: string;
    actor: string;
  }>;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error?.message || body?.message || `Request failed (${res.status})`);
  }
  return (body?.data ?? body) as T;
}

export const getPlatformDashboard = () =>
  fetchJson<PlatformDashboardData>("/api/platform/dashboard");

export const getPlatformSettings = () =>
  fetchJson<{
    settings: PlatformSettingItem[];
    history: Array<{
      historyId: string;
      settingKey: string;
      oldValue: string | null;
      newValue: string | null;
      reason: string;
      changedAt: string;
      changedByName: string;
    }>;
  }>("/api/platform/settings");

export const updatePlatformSetting = (payload: {
  key: string;
  value: unknown;
  revision: string | null;
  reason: string;
}) =>
  fetchJson("/api/platform/settings", {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const runPlatformJob = (name: string, reason: string) =>
  fetchJson<{ job: string; result: string; durationMs: number; audited: boolean }>(
    `/api/platform/jobs/${encodeURIComponent(name)}/run`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );

export const explainPlatformPermission = (userId: string, permission: string) =>
  fetchJson<{
    userId: string;
    displayName: string;
    permissionCode: string;
    allowed: boolean;
    steps: string[];
  }>(
    `/api/platform/diagnostics/permissions?userId=${encodeURIComponent(userId)}&permission=${encodeURIComponent(permission)}`,
  );

export const getPrivilegedAccounts = () =>
  fetchJson<{
    accounts: Array<{
      userId: string;
      displayName: string;
      email: string;
      username: string;
      isActive: boolean;
      isPlatformAccount: boolean;
      roleRank: number;
      roles: string;
    }>;
  }>("/api/platform/accounts");

export const changePrivilegedAccountEmail = (
  userId: string,
  email: string,
  reason: string,
) =>
  fetchJson(`/api/platform/accounts/${encodeURIComponent(userId)}/email`, {
    method: "PATCH",
    body: JSON.stringify({ email, reason }),
  });

export const getPlatformCatalog = () =>
  fetchJson<{
    permissions: Array<{
      permissionId: string;
      code: string;
      moduleName: string;
      description: string;
      permissionClass: string;
    }>;
    roles: Array<{
      roleId: string;
      roleCode: string;
      roleName: string;
      roleRank: number;
      holdsAllPermissions: boolean;
      isActive: boolean;
      permissionCount: number;
      activeHolders: number;
    }>;
    menus: Array<{ code: string; label: string; routePath: string; isActive: boolean }>;
  }>("/api/platform/catalog");

export const getAdminDashboard = () =>
  fetchJson<AdminDashboardData>("/api/admin/dashboard");
