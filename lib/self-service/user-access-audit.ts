
import {
  fetchWithAccess,
} from "@/lib/self-service/fetch-with-access";

export const USER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AccessSource =
  | "ROLE"
  | "ROLE_INHERITED"
  | "OVERRIDE_GRANT"
  | "DELEGATION"
  | "OVERRIDE_REVOKE";

export interface AccessUser {
  userId: string;
  username: string;
  email: string;
  userType: string;
  isActive: boolean;
  firstName: string | null;
  lastName: string | null;
}

export interface UserRoleAssignment {
  userRoleId: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface AccessPermission {
  code: string;
  source: AccessSource;
  via: string | null;
  reason: string | null;
  until: string | null;
}

export interface UserAccessAudit {
  user: AccessUser;
  roles: UserRoleAssignment[];
  permissions: AccessPermission[];
  revoked: AccessPermission[];
}

export class UserAccessApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "UserAccessApiError";
  }
}

function object(
  value: unknown,
): Record<string, unknown> | null {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function string(
  value: unknown,
  fallback = "",
): string {
  return typeof value === "string"
    ? value
    : fallback;
}

function optionalString(
  value: unknown,
): string | null {
  return typeof value === "string"
    ? value
    : null;
}

function unwrap(
  value: unknown,
): unknown {
  const root = object(value);

  if (
    root?.success === true &&
    root.data !== undefined
  ) {
    return root.data;
  }

  return value;
}

function errorText(
  value: unknown,
  status: number,
): string {
  const root = object(value);
  const nested = object(root?.error);

  const supplied =
    root?.message ?? nested?.message;

  if (typeof supplied === "string") {
    return supplied;
  }

  if (Array.isArray(supplied)) {
    return supplied
      .filter(
        (item): item is string =>
          typeof item === "string",
      )
      .join(". ");
  }

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (status === 403) {
    return "USER.VIEW permission is required to inspect this account.";
  }

  if (status === 404) {
    return "User not found or outside your authorized organization scope.";
  }

  return "Unable to load user access information.";
}

async function get(
  path: string,
): Promise<unknown> {
  const response =
    await fetchWithAccess(path, {
      method: "GET",
    });

  const raw: unknown =
    await response.json().catch(() => null);

  if (!response.ok) {
    throw new UserAccessApiError(
      response.status,
      errorText(raw, response.status),
    );
  }

  return unwrap(raw);
}

function parseUser(
  value: unknown,
): AccessUser {
  const row = object(value);

  if (
    !row ||
    typeof row.userId !== "string" ||
    typeof row.username !== "string"
  ) {
    throw new Error(
      "Invalid user details returned by OMS.",
    );
  }

  return {
    userId: row.userId,
    username: row.username,
    email: string(row.email),
    userType: string(row.userType),
    isActive: row.isActive === true,
    firstName:
      optionalString(row.firstName),
    lastName:
      optionalString(row.lastName),
  };
}

function parseRoles(
  value: unknown,
): UserRoleAssignment[] {
  if (!Array.isArray(value)) {
    throw new Error(
      "Invalid role assignments returned by OMS.",
    );
  }

  return value.map((entry) => {
    const row = object(entry);

    if (
      !row ||
      typeof row.roleCode !== "string"
    ) {
      throw new Error(
        "Invalid role assignment.",
      );
    }

    return {
      userRoleId:
        string(row.userRoleId),
      roleId:
        string(row.roleId),
      roleCode:
        row.roleCode,
      roleName:
        string(row.roleName, row.roleCode),
      isActive:
        row.isActive === true,
      effectiveFrom:
        string(row.effectiveFrom),
      effectiveTo:
        optionalString(row.effectiveTo),
    };
  });
}

function parsePermissions(
  value: unknown,
  revoked: boolean,
): AccessPermission[] {
  if (!Array.isArray(value)) {
    throw new Error(
      "Invalid permissions returned by OMS.",
    );
  }

  return value.map((entry) => {
    const row = object(entry);

    if (
      !row ||
      typeof row.code !== "string" ||
      typeof row.source !== "string"
    ) {
      throw new Error(
        "Invalid permission entry.",
      );
    }

    const allowed = [
      "ROLE",
      "ROLE_INHERITED",
      "OVERRIDE_GRANT",
      "DELEGATION",
      "OVERRIDE_REVOKE",
    ];

    if (!allowed.includes(row.source)) {
      throw new Error(
        "Unrecognized permission source.",
      );
    }

    if (
      revoked &&
      row.source !== "OVERRIDE_REVOKE"
    ) {
      throw new Error(
        "Invalid revoked permission source.",
      );
    }

    return {
      code: row.code,
      source:
        row.source as AccessSource,
      via:
        optionalString(row.via),
      reason:
        optionalString(row.reason),
      until:
        optionalString(row.until),
    };
  });
}

function parseEffective(
  value: unknown,
): {
  permissions: AccessPermission[];
  revoked: AccessPermission[];
} {
  const data = object(value);

  if (!data) {
    throw new Error(
      "Invalid effective access response.",
    );
  }

  return {
    permissions: parsePermissions(
      data.permissions,
      false,
    ),
    revoked: parsePermissions(
      data.revoked,
      true,
    ),
  };
}

export function activeRole(
  role: UserRoleAssignment,
  now = Date.now(),
): boolean {
  if (!role.isActive) {
    return false;
  }

  const from =
    new Date(role.effectiveFrom).getTime();

  const until = role.effectiveTo
    ? new Date(role.effectiveTo).getTime()
    : Infinity;

  return (
    Number.isFinite(from) &&
    from <= now &&
    until > now
  );
}

export async function getUserAccessAudit(
  userId: string,
): Promise<UserAccessAudit> {
  if (!USER_ID_PATTERN.test(userId)) {
    throw new Error(
      "Enter a valid OMS User UUID.",
    );
  }

  const base =
    "/api/authorization/users/" +
    encodeURIComponent(userId);

  // Fetch user details first so that an
  // out-of-scope or missing account does
  // not trigger further access queries.
  const user = parseUser(
    await get(base),
  );

  const [rolesRaw, effectiveRaw] =
    await Promise.all([
      get(`${base}/roles`),
      get(`${base}/effective-permissions`),
    ]);

  const effective =
    parseEffective(effectiveRaw);

  return {
    user,
    roles:
      parseRoles(rolesRaw),
    ...effective,
  };
}
