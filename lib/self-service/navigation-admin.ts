
import {
  fetchWithAccess,
} from "@/lib/self-service/fetch-with-access";

export const NAV_API =
  "/api/administration/navigation";

export type PreviewAudience =
  | "INTERNAL"
  | "OUTSOURCED"
  | "NO_LINK";

export interface NavigationRole {
  roleId: string;
  roleCode: string;
  roleName: string;
  isSystemRole: boolean;
  editable: boolean;
}

export interface NavigationItem {
  code: string;
  parentCode: string | null;
  label: string;
  icon: string | null;
  path: string | null;
  permission: string | null;
  defaultOrder: number;
  enabled: boolean;
  visible: boolean;
  audience: string;
  requiresEmployee: boolean;
  allowedForRole: boolean;
  blockedReason: string | null;
  labelOverride: string | null;
  orderOverride: number | null;
}

export interface NavigationConfiguration {
  role: NavigationRole;
  editable: boolean;
  expectedVersion: string;
  items: NavigationItem[];
}

export interface NavigationDraftItem {
  code: string;
  visible: boolean;
  labelOverride: string | null;
  orderOverride: number | null;
}

export interface NavigationPreviewNode {
  code: string;
  label: string;
  icon: string | null;
  path: string | null;
  children: NavigationPreviewNode[];
}

export interface NavigationPreviewResponse {
  previewType: string;
  note: string;
  menu: NavigationPreviewNode[];
}

export interface NavigationHistoryEntry {
  historyId: number;
  batchId: string;
  roleName?: string;
  itemLabel: string;
  itemCode: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  reason: string;
  changedAt: string;
}

export class NavigationApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | null,
    message: string,
  ) {
    super(message);
    this.name = "NavigationApiError";
  }
}

function record(
  value: unknown,
): Record<string, unknown> | null {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function unwrap(
  value: unknown,
): unknown {
  const root = record(value);

  return root?.success === true &&
    root.data !== undefined
    ? root.data
    : value;
}

function errorDetails(value: unknown) {
  const root = record(value);
  const nested = record(root?.error);

  const message =
    root?.message ?? nested?.message;

  return {
    code:
      typeof root?.code === "string"
        ? root.code
        : typeof nested?.code === "string"
          ? nested.code
          : null,
    message:
      typeof message === "string"
        ? message
        : "Unable to complete the request.",
  };
}

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetchWithAccess(
    `${NAV_API}${path}`,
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

    throw new NavigationApiError(
      response.status,
      details.code,
      details.message,
    );
  }

  return unwrap(raw) as T;
}

export const NavigationAdminApi = {
  async roles() {
    const result = await request<
      NavigationRole[]
    >("/roles");

    if (!Array.isArray(result)) {
      throw new Error(
        "Invalid navigation roles response.",
      );
    }

    return result;
  },

  async configuration(roleId: string) {
    const result = await request<
      NavigationConfiguration
    >(
      `/roles/${encodeURIComponent(roleId)}`,
    );

    if (
      !result ||
      !Array.isArray(result.items) ||
      !result.role ||
      typeof result.expectedVersion !==
        "string"
    ) {
      throw new Error(
        "Invalid navigation configuration.",
      );
    }

    return result;
  },

  preview(
    roleCode: string,
    audience: PreviewAudience,
  ) {
    return request<NavigationPreviewResponse>(
      "/preview",
      {
        method: "POST",
        body: JSON.stringify({
          roles: [roleCode],
          audience:
            audience === "NO_LINK"
              ? null
              : audience,
          hasEmployee:
            audience !== "NO_LINK",
        }),
      },
    );
  },

  history(roleId: string) {
    return request<
      NavigationHistoryEntry[]
    >(
      `/history?roleId=${encodeURIComponent(
        roleId,
      )}`,
    );
  },

  save(
    roleId: string,
    expectedVersion: string,
    reason: string,
    items: NavigationDraftItem[],
  ) {
    return request<{
      success: boolean;
      changedFields: number;
      expectedVersion: string;
      message: string;
    }>(
      `/roles/${encodeURIComponent(roleId)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          expectedVersion,
          reason,
          items,
        }),
      },
    );
  },
};

export function createNavigationDraft(
  config: NavigationConfiguration,
): NavigationDraftItem[] {
  return config.items.map((item) => ({
    code: item.code,
    visible: item.visible,
    labelOverride: item.labelOverride,
    orderOverride: item.orderOverride,
  }));
}

export function countNavigationChanges(
  config: NavigationConfiguration,
  draft: NavigationDraftItem[],
): number {
  const original = new Map(
    config.items.map(
      (item) => [item.code, item],
    ),
  );

  let count = 0;

  for (const item of draft) {
    const previous = original.get(
      item.code,
    );

    if (!previous) continue;

    if (
      previous.visible !== item.visible
    ) {
      count++;
    }

    if (
      previous.labelOverride !==
      item.labelOverride
    ) {
      count++;
    }

    if (
      previous.orderOverride !==
      item.orderOverride
    ) {
      count++;
    }
  }

  return count;
}

export function sortedSiblings(
  items: NavigationItem[],
  draft: NavigationDraftItem[],
  parentCode: string | null,
): NavigationItem[] {
  const edits = new Map(
    draft.map((item) => [
      item.code,
      item,
    ]),
  );

  return items
    .filter(
      (item) =>
        item.parentCode === parentCode,
    )
    .sort((a, b) => {
      const aOrder =
        edits.get(a.code)?.orderOverride ??
        a.defaultOrder;

      const bOrder =
        edits.get(b.code)?.orderOverride ??
        b.defaultOrder;

      return (
        aOrder - bOrder ||
        a.code.localeCompare(b.code)
      );
    });
}

export function moveNavigationItem(
  config: NavigationConfiguration,
  draft: NavigationDraftItem[],
  code: string,
  targetCode: string,
): NavigationDraftItem[] {
  const source = config.items.find(
    (item) => item.code === code,
  );

  const target = config.items.find(
    (item) => item.code === targetCode,
  );

  if (
    !source ||
    !target ||
    source.code === target.code ||
    source.parentCode !== target.parentCode ||
    !source.enabled ||
    !source.allowedForRole ||
    !target.enabled ||
    !target.allowedForRole
  ) {
    return draft;
  }

  const siblings = sortedSiblings(
    config.items.filter(
      (item) =>
        item.enabled &&
        item.allowedForRole,
    ),
    draft,
    source.parentCode,
  );

  const from = siblings.findIndex(
    (item) => item.code === code,
  );

  const to = siblings.findIndex(
    (item) => item.code === targetCode,
  );

  if (from < 0 || to < 0) {
    return draft;
  }

  const ordered = [...siblings];

  const [moving] = ordered.splice(
    from,
    1,
  );

  ordered.splice(to, 0, moving);

  const orders = new Map(
    ordered.map((item, index) => [
      item.code,
      (index + 1) * 10,
    ]),
  );

  return draft.map((item) =>
    orders.has(item.code)
      ? {
          ...item,
          orderOverride:
            orders.get(item.code)!,
        }
      : item,
  );
}

/**
 * This is a client-side draft preview.
 * It does not replace the backend's
 * authoritative saved-menu resolver.
 */
export function resolveDraftPreview(
  config: NavigationConfiguration,
  draft: NavigationDraftItem[],
  audience: PreviewAudience,
): NavigationPreviewNode[] {
  const edits = new Map(
    draft.map((item) => [
      item.code,
      item,
    ]),
  );

  const available = config.items.filter(
    (item) => {
      const edit = edits.get(
        item.code,
      );

      if (
        !edit?.visible ||
        !item.enabled ||
        !item.allowedForRole
      ) {
        return false;
      }

      if (
        item.requiresEmployee &&
        audience === "NO_LINK"
      ) {
        return false;
      }

      if (
        item.audience !== "ALL" &&
        (
          audience === "NO_LINK" ||
          item.audience !== audience
        )
      ) {
        return false;
      }

      return true;
    },
  );

  const availableCodes = new Set(
    available.map((item) => item.code),
  );

  function build(
    parentCode: string | null,
    ancestors: Set<string>,
  ): NavigationPreviewNode[] {
    return sortedSiblings(
      available,
      draft,
      parentCode,
    )
      .filter(
        (item) =>
          !ancestors.has(item.code),
      )
      .map((item) => {
        const next = new Set(
          ancestors,
        );

        next.add(item.code);

        return {
          code: item.code,
          label:
            edits.get(item.code)
              ?.labelOverride ||
            item.label,
          icon: item.icon,
          path: item.path,
          children: build(
            item.code,
            next,
          ),
        };
      })
      .filter(
        (node) =>
          node.path !== null ||
          node.children.length > 0,
      );
  }

  // Only items attached to a visible
  // parent are shown. Orphaned menu
  // items cannot become root items.
  const roots = config.items.filter(
    (item) =>
      availableCodes.has(item.code) &&
      item.parentCode === null,
  );

  if (!roots.length) {
    return [];
  }

  return build(null, new Set());
}
