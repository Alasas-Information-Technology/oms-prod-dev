
import type {
  UserSession,
} from "@/lib/types/auth.types";

export interface LoginLandingContext {
  home: string;
  roles: string[];
  permissions: string[];
  menu: unknown[];
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

export function isEmployeeOnly(
  roles: readonly string[],
): boolean {
  const unique = [
    ...new Set(
      roles.map((role) =>
        role.trim().toUpperCase(),
      ),
    ),
  ].filter(Boolean);

  return (
    unique.length === 1 &&
    unique[0] === "EMPLOYEE"
  );
}

export function safeAppPath(
  input: unknown,
): string | null {
  if (
    typeof input !== "string" ||
    !input.startsWith("/") ||
    input.startsWith("//") ||
    input.includes("\\") ||
    input.length > 2048 ||
    /[\u0000-\u001f\u007f]/.test(input) ||
    /%(?:2f|5c|00|0d|0a)/i.test(input)
  ) {
    return null;
  }

  try {
    const url = new URL(
      input,
      "https://oms.invalid",
    );

    if (
      url.origin !==
      "https://oms.invalid"
    ) {
      return null;
    }

    const path = url.pathname;

    const permitted =
      path === "/app" ||
      path.startsWith("/app/") ||
      path === "/vendor" ||
      path.startsWith("/vendor/");

    if (!permitted) return null;

    return (
      path +
      url.search +
      url.hash
    );
  } catch {
    return null;
  }
}

function menuContains(
  nodes: unknown[],
  path: string,
  depth = 0,
): boolean {
  if (depth > 8) return false;

  for (const unknownNode of nodes) {
    if (!isRecord(unknownNode)) {
      continue;
    }

    const route =
      unknownNode.path;

     if (
      typeof route === "string" &&
      (
        path === route ||
        (
          route !== "/app/me" &&
          path.startsWith(`${route}/`)
        )
      )
    ) {
      return true;
    }

    if (
      Array.isArray(
        unknownNode.children,
      ) &&
      menuContains(
        unknownNode.children,
        path,
        depth + 1,
      )
    ) {
      return true;
    }
  }

  return false;
}

function employeeCanOpen(
  url: string,
  context: LoginLandingContext,
): boolean {
  const path =
    new URL(
      url,
      "https://oms.invalid",
    ).pathname;

  const permissions =
    new Set(
      context.permissions,
    );

  if (path === "/app/me") {
    return permissions.has(
      "SELF_PROFILE_VIEW",
    );
  }

  if (
    path === "/app/approvals" ||
    path.startsWith(
      "/app/approvals/",
    )
  ) {
    return (
      permissions.has(
        "APPROVAL_VIEW_OWN",
      ) &&
      menuContains(
        context.menu,
        "/app/approvals",
      )
    );
  }

  if (
    path.startsWith(
      "/app/me/",
    )
  ) {
    return menuContains(
      context.menu,
      path,
    );
  }

  return false;
}

export async function fetchLoginLandingContext():
  Promise<LoginLandingContext> {
  const response = await fetch(
    "/api/auth/me/context",
    {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      "Sign-in succeeded, but your portal access could not be verified. Please contact your administrator if the problem continues.",
    );
  }

  const body: unknown =
    await response.json();

  if (!isRecord(body)) {
    throw new Error(
      "Invalid application context.",
    );
  }

  const data =
    body.success === true &&
    isRecord(body.data)
      ? body.data
      : body;

  if (
    !Array.isArray(data.roles) ||
    !Array.isArray(
      data.permissions,
    ) ||
    !Array.isArray(data.menu)
  ) {
    throw new Error(
      "The application context is incomplete.",
    );
  }

  return {
    home:
      safeAppPath(data.home) ??
      "/app",
    roles: data.roles.filter(
      (value): value is string =>
        typeof value === "string",
    ),
    permissions:
      data.permissions.filter(
        (value): value is string =>
          typeof value === "string",
      ),
    menu: data.menu,
  };
}

export function resolvePostLoginDestination(
  session: UserSession,
  context: LoginLandingContext | null,
  requestedNext: string | null,
): string {
  const requested =
    safeAppPath(requestedNext);

  if (
    session.userType?.toUpperCase() ===
    "VENDOR"
  ) {
    return requested &&
      (
        requested === "/vendor" ||
        requested.startsWith(
          "/vendor/",
        )
      )
      ? requested
      : "/vendor";
  }

  if (!context) {
    return "/app";
  }

  if (
    isEmployeeOnly(
      context.roles,
    )
  ) {
    return requested &&
      employeeCanOpen(
        requested,
        context,
      )
      ? requested
      : "/app/me";
  }

  if (
    requested &&
    (
      requested === "/app" ||
      requested.startsWith(
        "/app/",
      )
    )
  ) {
    return requested;
  }

  const home =
    safeAppPath(context.home);

  return home &&
    (
      home === "/app" ||
      home.startsWith(
        "/app/",
      )
    )
    ? home
    : "/app";
}
