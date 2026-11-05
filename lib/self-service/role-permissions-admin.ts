
import {
  fetchWithAccess,
} from "@/lib/self-service/fetch-with-access";

const BASE =
  "/api/administration/role-permissions";

export type PermissionClass =
  | "SELF"
  | "ORG"
  | "GLOBAL";

export interface RoleSummary {
  roleId: string;
  roleCode: string;
  roleName: string;
  isSystemRole: boolean;
  maxPermissionClass: PermissionClass;
  activeUsers: number;
}

export interface PermissionItem {
  permissionId: string;
  code: string;
  module: string;
  group: string;
  description: string;
  permissionClass: PermissionClass;
  isSensitive: boolean;
  granted: boolean;
  allowedForRole: boolean;
  blockedReason: string | null;
}

export interface PermissionGroup {
  group: string;
  items: PermissionItem[];
}

export interface RolePermissionDetail {
  role: RoleSummary;
  expectedVersion: string;
  groups: PermissionGroup[];
}

export interface PermissionMenuImpact {
  code: string;
  label: string;
  requiredPermission: string;
}

export interface PermissionPreview {
  role: RoleSummary;
  expectedVersion: string;
  permissionsAdded: PermissionItem[];
  permissionsRemoved: PermissionItem[];
  usersAffected: number;
  sensitiveWarnings: string[];
  candidateMenuAdditions: PermissionMenuImpact[];
  menuItemsHiddenWithoutPermission: PermissionMenuImpact[];
  alsoAddMenuItems: boolean;
  note: string;
}

export interface PermissionSaveResult {
  success: boolean;
  roleId: string;
  added: string[];
  removed: string[];
  menuItemsAdded: string[];
  menuItemsSkipped: string[];
  changedFields: number;
  expectedVersion: string;
  message: string;
}

export interface PermissionHistoryEntry {
  historyId: number;
  batchId: string;
  permissionCode: string;
  action: string;
  changedBy: string;
  changedAt: string;
  reason: string;
}

export interface PermissionHolder {
  roleId: string;
  roleCode: string;
  roleName: string;
  activeUsers: number;
}

export interface PermissionHoldersResponse {
  permission: {
    permissionId: string;
    code: string;
  };
  roles: PermissionHolder[];
  note: string;
}

export interface PermissionDraft {
  expectedVersion: string;
  permissionCodes: string[];
  alsoAddMenuItems: boolean;
}

export class RolePermissionApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | null,
    message: string,
  ) {
    super(message);
    this.name = "RolePermissionApiError";
  }
}

function asRecord(
  value: unknown,
): Record<string, unknown> | null {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function unwrap(value: unknown): unknown {
  const root = asRecord(value);

  if (
    root?.success === true &&
    root.data !== undefined
  ) {
    return root.data;
  }

  return value;
}

function errorDetails(value: unknown) {
  const root = asRecord(value);
  const nested = asRecord(root?.error);

  const code =
    typeof root?.code === "string"
      ? root.code
      : typeof nested?.code === "string"
        ? nested.code
        : null;

  const messageValue =
    root?.message ?? nested?.message;

  return {
    code,
    message:
      typeof messageValue === "string"
        ? messageValue
        : Array.isArray(messageValue)
          ? messageValue
              .filter(
                (item): item is string =>
                  typeof item === "string",
              )
              .join(", ")
          : "Unable to complete the request.",
  };
}

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetchWithAccess(
    `${BASE}${path}`,
    {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options?.body
          ? {
              "Content-Type":
                "application/json",
            }
          : {}),
        ...options?.headers,
      },
    },
  );

  const raw: unknown =
    await response.json().catch(() => null);

  if (!response.ok) {
    const details = errorDetails(raw);

    throw new RolePermissionApiError(
      response.status,
      details.code,
      details.message,
    );
  }

  return unwrap(raw) as T;
}

function validDetail(
  value: unknown,
): value is RolePermissionDetail {
  const record = asRecord(value);

  return Boolean(
    record &&
    asRecord(record.role) &&
    typeof record.expectedVersion === "string" &&
    Array.isArray(record.groups) &&
    record.groups.every(
      (group) =>
        asRecord(group) &&
        Array.isArray(group.items),
    ),
  );
}

export const RolePermissionsApi = {
  async roles(): Promise<RoleSummary[]> {
    const data = await request<unknown>(
      "/roles",
    );

    if (!Array.isArray(data)) {
      throw new Error(
        "Invalid roles response.",
      );
    }

    return data as RoleSummary[];
  },

  async detail(
    roleId: string,
  ): Promise<RolePermissionDetail> {
    const data = await request<unknown>(
      `/roles/${encodeURIComponent(roleId)}`,
    );

    if (!validDetail(data)) {
      throw new Error(
        "Invalid role-permissions response.",
      );
    }

    return data;
  },

  async preview(
    roleId: string,
    draft: PermissionDraft,
  ): Promise<PermissionPreview> {
    const data =
      await request<PermissionPreview>(
        `/roles/${encodeURIComponent(roleId)}/preview`,
        {
          method: "POST",
          body: JSON.stringify(draft),
        },
      );

    if (
      !data ||
      !Array.isArray(data.permissionsAdded) ||
      !Array.isArray(data.permissionsRemoved) ||
      !Array.isArray(data.sensitiveWarnings)
    ) {
      throw new Error(
        "Invalid permission preview.",
      );
    }

    return data;
  },

  save(
    roleId: string,
    draft: PermissionDraft,
    reason: string,
  ): Promise<PermissionSaveResult> {
    return request<PermissionSaveResult>(
      `/roles/${encodeURIComponent(roleId)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          ...draft,
          reason,
        }),
      },
    );
  },

  async history(
    roleId: string,
  ): Promise<PermissionHistoryEntry[]> {
    const data = await request<unknown>(
      `/roles/${encodeURIComponent(roleId)}/history`,
    );

    if (!Array.isArray(data)) {
      throw new Error(
        "Invalid permission history response.",
      );
    }

    return data as PermissionHistoryEntry[];
  },

  async holders(
    code: string,
  ): Promise<PermissionHoldersResponse> {
    const data =
      await request<PermissionHoldersResponse>(
        `/permissions/${encodeURIComponent(code)}/holders`,
      );

    if (
      !data ||
      !Array.isArray(data.roles)
    ) {
      throw new Error(
        "Invalid permission holders response.",
      );
    }

    return data;
  },
};

export function allPermissions(
  detail: RolePermissionDetail,
): PermissionItem[] {
  const byCode = new Map<
    string,
    PermissionItem
  >();

  for (const group of detail.groups) {
    for (const item of group.items) {
      byCode.set(item.code, item);
    }
  }

  return [...byCode.values()];
}

export function originalCodes(
  detail: RolePermissionDetail,
): string[] {
  return allPermissions(detail)
    .filter((item) => item.granted)
    .map((item) => item.code)
    .sort();
}

export function changedPermissions(
  detail: RolePermissionDetail,
  selectedCodes: ReadonlySet<string>,
) {
  const items = allPermissions(detail);

  return {
    added: items.filter(
      (item) =>
        selectedCodes.has(item.code) &&
        !item.granted,
    ),
    removed: items.filter(
      (item) =>
        !selectedCodes.has(item.code) &&
        item.granted,
    ),
  };
}

export function draftFromSelection(
  detail: RolePermissionDetail,
  selected: ReadonlySet<string>,
  alsoAddMenuItems: boolean,
): PermissionDraft {
  return {
    expectedVersion: detail.expectedVersion,
    permissionCodes: [...selected].sort(),
    alsoAddMenuItems,
  };
}

export function draftSignature(
  roleId: string,
  draft: PermissionDraft,
): string {
  return JSON.stringify({
    roleId,
    expectedVersion: draft.expectedVersion,
    permissionCodes: [...draft.permissionCodes].sort(),
    alsoAddMenuItems: draft.alsoAddMenuItems,
  });
}
