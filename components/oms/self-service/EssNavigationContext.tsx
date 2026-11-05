
"use client";

import {
  useMemo,
  type ReactNode,
} from "react";

import {
  useAppContext,
  type AppMenuItem,
} from "./AppContextProvider";

export type EssMenuCode =
  | "ESS_HOME"
  | "ESS_PROFILE"
  | "ESS_DOCUMENTS"
  | "ESS_LEAVE"
  | "ESS_APPROVALS"
  | "ESS_TEAM"
  | "ESS_SECURITY";

export interface EssNavigationItem {
  code: EssMenuCode;
  label: string;
  href: string;
  workingOnIt: boolean;
}

type NavigationStatus =
  | "loading"
  | "ready"
  | "not_linked"
  | "forbidden"
  | "error";

interface EssNavigationValue {
  status: NavigationStatus;
  items: EssNavigationItem[];
  error: string | null;
  reload: () => void;
}

const ROUTES: Record<EssMenuCode, string> = {
  ESS_HOME: "/app/me",
  ESS_PROFILE: "/app/me/profile",
  ESS_DOCUMENTS: "/app/me/documents",
  ESS_LEAVE: "/app/me/leave",
  ESS_APPROVALS: "/app/approvals",
  ESS_TEAM: "/app/me/team",
  ESS_SECURITY: "/app/me/security",
};

const WORKING_ON_IT =
  new Set<EssMenuCode>([
    "ESS_DOCUMENTS",
    "ESS_LEAVE",
  ]);

const LABELS: Record<
  EssMenuCode,
  string
> = {
  ESS_HOME: "Home",
  ESS_PROFILE: "My Profile",
  ESS_DOCUMENTS: "My Documents",
  ESS_LEAVE: "My Leave",
  ESS_APPROVALS: "My Approvals",
  ESS_TEAM: "My Team",
  ESS_SECURITY: "Security",
};

function isEssCode(
  code: string,
): code is EssMenuCode {
  return Object.prototype.hasOwnProperty.call(
    ROUTES,
    code,
  );
}

function resolveItems(
  menu: AppMenuItem[],
  permissions: string[],
): EssNavigationItem[] {
  const allowed =
    new Set(permissions);

  const seen =
    new Set<EssMenuCode>();

  const result: EssNavigationItem[] = [];

  function walk(
    nodes: AppMenuItem[],
    depth: number,
  ) {
    if (depth > 8) return;

    for (const node of nodes) {
      if (
        isEssCode(node.code) &&
        !seen.has(node.code) &&
        node.path === ROUTES[node.code]
      ) {
        const code = node.code;

        // Additional presentation check.
        // The backend must independently
        // authorize approvals.
        if (
          code !== "ESS_APPROVALS" ||
          allowed.has("APPROVAL_VIEW_OWN")
        ) {
          seen.add(code);

          const rawLabel =
            node.label.trim() ||
            LABELS[code];

          result.push({
            code,
            href: ROUTES[code],
            label: rawLabel.replace(
              /\s*\(Working on it\)$/i,
              "",
            ),
            workingOnIt:
              WORKING_ON_IT.has(code),
          });
        }
      }

      if (node.children.length) {
        walk(
          node.children,
          depth + 1,
        );
      }
    }
  }

  walk(menu, 0);

  return result;
}

/**
 * Compatibility wrapper.
 *
 * The actual API context is now managed
 * by AppContextProvider in providers.tsx.
 */
export function EssNavigationProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}

export function useEssNavigation():
  EssNavigationValue {
  const app = useAppContext();

  const items = useMemo(
    () =>
      resolveItems(
        app.menu,
        app.permissions,
      ),
    [
      app.menu,
      app.permissions,
    ],
  );

  let status: NavigationStatus;

  if (app.status === "loading") {
    status = "loading";
  } else if (
    app.status === "unauthenticated"
  ) {
    status = "forbidden";
  } else if (
    app.status === "error"
  ) {
    status = "error";
  } else if (!app.employee) {
    status = "not_linked";
  } else {
    status = "ready";
  }

  return {
    status,
    items,
    error: app.error,
    reload: app.reload,
  };
}
