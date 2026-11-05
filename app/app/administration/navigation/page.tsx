
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type DragEvent,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Eye,
  GripVertical,
  History,
  LockKeyhole,
  RotateCcw,
  Save,
  Settings2,
  X,
} from "lucide-react";

import {
  RequirePermission,
} from "@/components/oms/self-service/RequirePermission";

import {
  useAppContext,
} from "@/components/oms/self-service/AppContextProvider";

import {
  NavigationAdminApi,
  NavigationApiError,
  countNavigationChanges,
  createNavigationDraft,
  moveNavigationItem,
  resolveDraftPreview,
  sortedSiblings,
  type NavigationConfiguration,
  type NavigationDraftItem,
  type NavigationHistoryEntry,
  type NavigationItem,
  type NavigationPreviewNode,
  type NavigationPreviewResponse,
  type NavigationRole,
  type PreviewAudience,
} from "@/lib/self-service/navigation-admin";

// =====================================================
// HELPERS
// =====================================================

function message(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

function formatDate(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-AE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Dubai",
      }).format(date);
}

// =====================================================
// NAVIGATION PREVIEW TREE
// =====================================================

function PreviewTree({
  nodes,
  depth = 0,
}: {
  nodes: NavigationPreviewNode[];
  depth?: number;
}) {
  if (!nodes.length) {
    return (
      <p className="rounded-lg border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
        No menu items are visible for this selection.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {nodes.map((node) => (
        <div key={node.code}>
          <div
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700"
            style={{
              paddingInlineStart:
                `${12 + depth * 18}px`,
            }}
          >
            {node.label}
          </div>

          {node.children.length > 0 && (
            <PreviewTree
              nodes={node.children}
              depth={depth + 1}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// =====================================================
// CHANGE HISTORY DRAWER
// =====================================================

function HistoryDrawer({
  loading,
  history,
  error,
  onClose,
}: {
  loading: boolean;
  history: NavigationHistoryEntry[];
  error: string | null;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[100]"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close navigation history"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation change history"
        className="absolute inset-y-0 end-0 flex w-full max-w-lg flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Change History
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Recent navigation configuration changes
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="flex size-10 items-center justify-center rounded-lg hover:bg-slate-100"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          {loading ? (
            <p className="text-sm text-slate-500">
              Loading history...
            </p>
          ) : error ? (
            <p
              role="alert"
              className="text-sm text-red-600"
            >
              {error}
            </p>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-500">
              No navigation changes are recorded for this role.
            </p>
          ) : (
            history.map((entry, index) => (
              <div
                key={`${entry.historyId}-${index}`}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {entry.itemLabel ||
                      entry.itemCode}
                  </p>

                  <span className="text-[11px] text-slate-500">
                    {formatDate(entry.changedAt)}
                  </span>
                </div>

                <p className="mt-2 text-xs font-semibold text-slate-600">
                  {entry.fieldName.replaceAll(
                    "_",
                    " ",
                  )}
                </p>

                <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-slate-500">
                      Previous
                    </span>

                    <p className="mt-1 break-words font-medium text-slate-800">
                      {entry.oldValue ?? "Not set"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-blue-50 p-3">
                    <span className="text-blue-600">
                      New
                    </span>

                    <p className="mt-1 break-words font-medium text-blue-900">
                      {entry.newValue ?? "Not set"}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-600">
                  <strong>Reason:</strong>{" "}
                  {entry.reason}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

// =====================================================
// MAIN NAVIGATION ADMINISTRATION SCREEN
// =====================================================

function NavigationScreen() {
  const { can } = useAppContext();

  const canManage = can(
    "NAVIGATION_MANAGE",
  );

  const [roles, setRoles] =
    useState<NavigationRole[]>([]);

  const [rolesLoading, setRolesLoading] =
    useState(true);

  const [selectedRoleId, setSelectedRoleId] =
    useState("");

  const [config, setConfig] =
    useState<NavigationConfiguration | null>(
      null,
    );

  const [draft, setDraft] =
    useState<NavigationDraftItem[]>([]);

  const [roleLoading, setRoleLoading] =
    useState(false);

  const [audience, setAudience] =
    useState<PreviewAudience>("INTERNAL");

  const [serverPreview, setServerPreview] =
    useState<NavigationPreviewResponse | null>(
      null,
    );

  const [previewLoading, setPreviewLoading] =
    useState(false);

  const [previewError, setPreviewError] =
    useState<string | null>(null);

  const [previewMode, setPreviewMode] =
    useState<"DRAFT" | "SAVED">("DRAFT");

  const [reason, setReason] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const [conflict, setConflict] =
    useState(false);

  const [dragCode, setDragCode] =
    useState<string | null>(null);

  const [showUnavailable, setShowUnavailable] =
    useState(false);

  const [historyOpen, setHistoryOpen] =
    useState(false);

  const [historyLoading, setHistoryLoading] =
    useState(false);

  const [history, setHistory] =
    useState<NavigationHistoryEntry[]>([]);

  const [historyError, setHistoryError] =
    useState<string | null>(null);

  const [previewRevision, setPreviewRevision] =
    useState(0);

  // ===================================================
  // LOAD ROLES
  // ===================================================

  useEffect(() => {
    let active = true;

    async function loadRoles() {
      try {
        const result =
          await NavigationAdminApi.roles();

        if (!active) return;

        setRoles(result);

        if (result.length) {
          const preferred =
            result.find(
              (role) =>
                role.roleCode === "EMPLOYEE",
            ) ?? result[0];

          setSelectedRoleId(
            preferred.roleId,
          );
        }
      } catch (cause) {
        if (active) {
          setError(message(cause));
        }
      } finally {
        if (active) {
          setRolesLoading(false);
        }
      }
    }

    void loadRoles();

    return () => {
      active = false;
    };
  }, []);

  // ===================================================
  // LOAD SELECTED ROLE CONFIGURATION
  // ===================================================

  useEffect(() => {
    if (!selectedRoleId) return;

    let active = true;

    setRoleLoading(true);
    setConfig(null);
    setDraft([]);
    setError(null);
    setSuccess(null);
    setConflict(false);
    setReason("");

    async function loadRole() {
      try {
        const result =
          await NavigationAdminApi.configuration(
            selectedRoleId,
          );

        if (!active) return;

        setConfig(result);
        setDraft(
          createNavigationDraft(result),
        );
      } catch (cause) {
        if (active) {
          setError(message(cause));
        }
      } finally {
        if (active) {
          setRoleLoading(false);
        }
      }
    }

    void loadRole();

    return () => {
      active = false;
    };
  }, [selectedRoleId]);

  // ===================================================
  // BACKEND PREVIEW OF SAVED CONFIGURATION
  // ===================================================

  useEffect(() => {
    if (!config) {
      setServerPreview(null);
      return;
    }

    let active = true;

    setPreviewLoading(true);
    setPreviewError(null);
    setServerPreview(null);

    async function loadPreview() {
      try {
        const result =
          await NavigationAdminApi.preview(
            config!.role.roleCode,
            audience,
          );

        if (!active) return;

        if (!Array.isArray(result.menu)) {
          throw new Error(
            "Invalid menu preview.",
          );
        }

        setServerPreview(result);
      } catch (cause) {
        if (active) {
          setPreviewError(
            message(cause),
          );
        }
      } finally {
        if (active) {
          setPreviewLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      active = false;
    };
  }, [
    config?.role.roleCode,
    audience,
    previewRevision,
  ]);

  // ===================================================
  // DERIVED STATE
  // ===================================================

  const changeCount = useMemo(
    () =>
      config
        ? countNavigationChanges(
            config,
            draft,
          )
        : 0,
    [config, draft],
  );

  const draftMap = useMemo(
    () =>
      new Map(
        draft.map(
          (item) => [item.code, item],
        ),
      ),
    [draft],
  );

  const editable =
    canManage &&
    config?.editable === true;

  const available = useMemo(
    () =>
      config?.items.filter(
        (item) =>
          item.enabled &&
          item.allowedForRole,
      ) ?? [],
    [config],
  );

  const unavailable = useMemo(
    () =>
      config?.items.filter(
        (item) =>
          !item.enabled ||
          !item.allowedForRole,
      ) ?? [],
    [config],
  );

  const draftPreview = useMemo(
    () =>
      config
        ? resolveDraftPreview(
            config,
            draft,
            audience,
          )
        : [],
    [config, draft, audience],
  );

  const previewNodes =
    previewMode === "DRAFT"
      ? draftPreview
      : serverPreview?.menu ?? [];

  // ===================================================
  // EDIT NAVIGATION ITEM
  // ===================================================

  function updateDraft(
    code: string,
    patch: Partial<NavigationDraftItem>,
  ) {
    setDraft((current) =>
      current.map((item) =>
        item.code === code
          ? {
              ...item,
              ...patch,
            }
          : item,
      ),
    );

    setSuccess(null);
  }

  // ===================================================
  // SHOW / HIDE NAVIGATION ITEM
  // ===================================================

  function toggleVisibility(
    code: string,
    visible: boolean,
  ) {
    if (!config || !editable) return;

    const hidden = new Set<string>();

    if (!visible) {
      hidden.add(code);

      let changed = true;

      while (changed) {
        changed = false;

        for (const item of config.items) {
          if (
            item.parentCode &&
            hidden.has(item.parentCode) &&
            !hidden.has(item.code)
          ) {
            hidden.add(item.code);
            changed = true;
          }
        }
      }
    }

    setDraft((current) =>
      current.map((item) => {
        if (item.code === code) {
          return {
            ...item,
            visible,
          };
        }

        return hidden.has(item.code)
          ? {
              ...item,
              visible: false,
            }
          : item;
      }),
    );

    setSuccess(null);
  }

  // ===================================================
  // MOVE NAVIGATION ITEM
  // ===================================================

  function move(
    code: string,
    targetCode: string,
  ) {
    if (!config || !editable) return;

    setDraft((current) =>
      moveNavigationItem(
        config,
        current,
        code,
        targetCode,
      ),
    );

    setSuccess(null);
  }

  // ===================================================
  // CHANGE ROLE
  // ===================================================

  function changeRole(
    nextRoleId: string,
  ) {
    if (
      changeCount > 0 &&
      !window.confirm(
        "Discard your unsaved navigation changes and switch roles?",
      )
    ) {
      return;
    }

    setHistoryOpen(false);
    setSelectedRoleId(nextRoleId);
  }

  // ===================================================
  // DISCARD CHANGES
  // ===================================================

  function discard() {
    if (!config) return;

    setDraft(
      createNavigationDraft(config),
    );

    setReason("");
    setError(null);
    setSuccess(null);
    setConflict(false);
  }

  // ===================================================
  // RELOAD CONFIGURATION FROM SERVER
  // ===================================================

  async function reloadFromServer() {
    if (!config) return;

    if (
      changeCount > 0 &&
      !window.confirm(
        "Reloading will discard your unsaved changes. Continue?",
      )
    ) {
      return;
    }

    setRoleLoading(true);

    try {
      const result =
        await NavigationAdminApi.configuration(
          config.role.roleId,
        );

      setConfig(result);
      setDraft(
        createNavigationDraft(result),
      );

      setReason("");
      setConflict(false);
      setError(null);

      setPreviewRevision(
        (value) => value + 1,
      );
    } catch (cause) {
      setError(message(cause));
    } finally {
      setRoleLoading(false);
    }
  }

  // ===================================================
  // SAVE NAVIGATION CONFIGURATION
  // ===================================================

  async function save() {
    if (
      !config ||
      !editable ||
      saving ||
      changeCount === 0
    ) {
      return;
    }

    if (
      reason.trim().length < 10 ||
      reason.trim().length > 1000
    ) {
      setError(
        "Enter a reason between 10 and 1000 characters.",
      );

      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const result =
        await NavigationAdminApi.save(
          config.role.roleId,
          config.expectedVersion,
          reason.trim(),
          draft,
        );

      setSuccess(
        result.message ||
        "Navigation saved successfully.",
      );

      setConflict(false);

      const refreshed =
        await NavigationAdminApi.configuration(
          config.role.roleId,
        );

      setConfig(refreshed);

      setDraft(
        createNavigationDraft(refreshed),
      );

      setReason("");

      setPreviewRevision(
        (value) => value + 1,
      );
    } catch (cause) {
      if (
        cause instanceof NavigationApiError &&
        (
          cause.status === 409 ||
          cause.code === "MENU_CHANGED"
        )
      ) {
        setConflict(true);

        setError(
          "Another administrator changed this menu. Your edits are still here. Review them before reloading.",
        );
      } else {
        setError(message(cause));
      }
    } finally {
      setSaving(false);
    }
  }

  // ===================================================
  // LOAD NAVIGATION HISTORY
  // ===================================================

  useEffect(() => {
    if (
      !historyOpen ||
      !selectedRoleId
    ) {
      return;
    }

    let active = true;

    setHistoryLoading(true);
    setHistoryError(null);

    async function loadHistory() {
      try {
        const rows =
          await NavigationAdminApi.history(
            selectedRoleId,
          );

        if (active) {
          setHistory(rows);
        }
      } catch (cause) {
        if (active) {
          setHistoryError(
            message(cause),
          );
        }
      } finally {
        if (active) {
          setHistoryLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      active = false;
    };
  }, [
    historyOpen,
    selectedRoleId,
  ]);

  // ===================================================
  // RENDER NAVIGATION ITEMS
  // ===================================================

  function renderItems(
    parentCode: string | null,
    depth = 0,
  ): React.ReactNode {
    if (!config || depth > 7) {
      return null;
    }

    const siblings = sortedSiblings(
      available,
      draft,
      parentCode,
    );

    return siblings.map((item, index) => {
      const edited =
        draftMap.get(item.code);

      const visible =
        edited?.visible ?? false;

      const parentVisible =
        !item.parentCode ||
        draftMap.get(
          item.parentCode,
        )?.visible === true;

      const canToggle =
        editable && parentVisible;

      const canReorder = editable;

      const isGroup =
        config.items.some(
          (other) =>
            other.parentCode === item.code,
        );

      return (
        <div
          key={item.code}
          className={
            depth === 0
              ? "mb-3 overflow-hidden rounded-xl border border-slate-200 bg-white"
              : "border-t border-slate-100"
          }
        >
          <div
            draggable={canReorder}

            // FIX 1:
            // Prevent child drag-start events
            // from reaching parent menu groups.
            onDragStart={(
              event: DragEvent<HTMLDivElement>,
            ) => {
              event.stopPropagation();

              if (!canReorder) {
                event.preventDefault();
                return;
              }

              setDragCode(item.code);

              event.dataTransfer.effectAllowed =
                "move";

              event.dataTransfer.setData(
                "text/plain",
                item.code,
              );
            }}

            // FIX 2:
            // Keep drag-over handling inside
            // the correct menu item.
            onDragOver={(event) => {
              event.stopPropagation();

              if (
                dragCode &&
                canReorder
              ) {
                event.preventDefault();

                event.dataTransfer.dropEffect =
                  "move";
              }
            }}

            // FIX 3:
            // Drop only on the intended
            // menu item, not its parent.
            onDrop={(event) => {
              event.stopPropagation();
              event.preventDefault();

              if (
                dragCode &&
                dragCode !== item.code
              ) {
                move(
                  dragCode,
                  item.code,
                );
              }

              setDragCode(null);
            }}

            // FIX 4:
            // Stop nested drag-end events
            // from bubbling.
            onDragEnd={(event) => {
              event.stopPropagation();
              setDragCode(null);
            }}

            className={
              dragCode === item.code
                ? "bg-blue-50/70 p-4 opacity-60"
                : "bg-white p-4"
            }

            style={{
              paddingInlineStart:
                `${16 + depth * 14}px`,
            }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <GripVertical
                aria-hidden="true"
                className="size-4 shrink-0 cursor-grab text-slate-400"
              />

              <label className="flex min-w-0 flex-1 items-center gap-3">
                <input
                  type="checkbox"
                  checked={visible}
                  disabled={!canToggle}
                  onChange={(event) =>
                    toggleVisibility(
                      item.code,
                      event.target.checked,
                    )
                  }
                  className="size-4 shrink-0 accent-blue-600"
                />

                <span
                  className={
                    isGroup
                      ? "text-sm font-bold text-slate-900"
                      : "text-sm font-medium text-slate-800"
                  }
                >
                  {item.label}
                </span>
              </label>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${item.label} up`}
                  title="Move up"
                  disabled={
                    !canReorder ||
                    index === 0
                  }
                  onClick={() =>
                    move(
                      item.code,
                      siblings[index - 1].code,
                    )
                  }
                  className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>

                <button
                  type="button"
                  aria-label={`Move ${item.label} down`}
                  title="Move down"
                  disabled={
                    !canReorder ||
                    index === siblings.length - 1
                  }
                  onClick={() =>
                    move(
                      item.code,
                      siblings[index + 1].code,
                    )
                  }
                  className="flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                >
                  <ArrowDown className="size-4" />
                </button>
              </div>
            </div>

            <div
              className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]"
              style={{
                marginInlineStart: "28px",
              }}
            >
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-500">
                  Display label
                </span>

                <input
                  type="text"
                  maxLength={40}
                  disabled={!editable}
                  value={
                    edited?.labelOverride ?? ""
                  }
                  placeholder={item.label}
                  onChange={(event) =>
                    updateDraft(
                      item.code,
                      {
                        labelOverride:
                          event.target.value ||
                          null,
                      },
                    )
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50"
                />
              </label>

              <div className="flex flex-col justify-end gap-1">
                <span className="text-xs text-slate-500">
                  {item.permission
                    ? `Requires: ${item.permission}`
                    : "No specific permission"}
                </span>

                {item.path && (
                  <span className="max-w-52 truncate text-[11px] text-slate-400">
                    {item.path}
                  </span>
                )}
              </div>
            </div>
          </div>

          {renderItems(
            item.code,
            depth + 1,
          )}
        </div>
      );
    });
  }

  // ===================================================
  // PAGE UI
  // ===================================================

  return (
    <div className="mx-auto w-full max-w-[1550px] space-y-5 p-4 pb-28 sm:p-6 sm:pb-28">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-blue-600">
            Administration
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Navigation Configuration
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Configure which My Space menu items
            a role can see, their labels and order.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setHistoryOpen(true)
          }
          disabled={!config}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <History className="size-4" />
          View History
        </button>
      </div>

      {/* ROLE AND AUDIENCE */}
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-semibold text-slate-700">
            Configure Role
          </span>

          <select
            value={selectedRoleId}
            disabled={rolesLoading || saving}
            onChange={(event) =>
              changeRole(
                event.target.value,
              )
            }
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
          >
            {roles.length === 0 && (
              <option value="">
                {rolesLoading
                  ? "Loading roles..."
                  : "No roles available"}
              </option>
            )}

            {roles.map((role) => (
              <option
                key={role.roleId}
                value={role.roleId}
              >
                {role.roleName} ({role.roleCode})
              </option>
            ))}
          </select>
        </label>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">
            Preview As
          </p>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ["INTERNAL", "Internal"],
                ["OUTSOURCED", "Outsourced"],
                ["NO_LINK", "No employee link"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() =>
                  setAudience(value)
                }
                aria-pressed={
                  audience === value
                }
                className={
                  audience === value
                    ? "min-h-10 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white"
                    : "min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="size-5 shrink-0" />

          <div className="min-w-0 flex-1">
            {error}
          </div>

          {conflict && (
            <button
              type="button"
              onClick={() =>
                void reloadFromServer()
              }
              className="rounded-lg border border-red-300 px-3 py-2 text-xs font-bold"
            >
              Reload and discard edits
            </button>
          )}
        </div>
      )}

      {/* SUCCESS MESSAGE */}
      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700"
        >
          <CheckCircle2 className="size-5" />
          {success}
        </div>
      )}

      {/* VIEW-ONLY MESSAGE */}
      {config && !editable && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <LockKeyhole className="mt-0.5 size-5 shrink-0" />

          <p>
            {config.role.roleCode ===
            "SYSTEM_ADMIN"
              ? "System Administrator navigation is protected from editing until the complete OMS menu registry has been verified."
              : "Your account has view access only. NAVIGATION_MANAGE is required to save changes."}
          </p>
        </div>
      )}

      {/* EDITOR AND PREVIEW */}
      {roleLoading || rolesLoading ? (
        <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
      ) : config ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
          <section className="min-w-0 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Menu for {config.role.roleName}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Show or hide items, customize labels,
                and reorder using drag or arrow buttons.
              </p>
            </div>

            {renderItems(null)}

            {available.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-500">
                No configurable menu items are currently available.
              </p>
            )}

            {/* UNAVAILABLE MENU ITEMS */}
            {unavailable.length > 0 && (
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  aria-expanded={showUnavailable}
                  onClick={() =>
                    setShowUnavailable(
                      (value) => !value,
                    )
                  }
                  className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-start"
                >
                  <span className="text-sm font-bold text-slate-800">
                    Not Available for This Role
                    {" "}
                    ({unavailable.length})
                  </span>

                  <ChevronDown
                    className={
                      showUnavailable
                        ? "size-4 rotate-180"
                        : "size-4"
                    }
                  />
                </button>

                {showUnavailable && (
                  <div className="divide-y divide-slate-100 border-t border-slate-100">
                    {unavailable.map(
                      (item: NavigationItem) => (
                        <div
                          key={item.code}
                          className="p-4"
                        >
                          <p className="text-sm font-semibold text-slate-800">
                            {item.label}
                          </p>

                          <p className="mt-1 text-xs text-amber-700">
                            {!item.enabled
                              ? "Module not live yet"
                              : item.blockedReason ||
                                `Requires permission: ${item.permission}`}
                          </p>

                          {!item.allowedForRole && (
                            <Link
                              href="/app/administration/role-permissions"
                              className="mt-2 inline-flex min-h-9 items-center text-xs font-semibold text-blue-700 hover:underline"
                            >
                              View Roles & Permissions
                            </Link>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </section>
            )}
          </section>

          {/* PREVIEW PANEL */}
          <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-4">
              <div className="flex items-center gap-2">
                <Eye className="size-4 text-blue-600" />

                <h2 className="text-sm font-bold text-slate-900">
                  Menu Preview
                </h2>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewMode("DRAFT")
                  }
                  aria-pressed={
                    previewMode === "DRAFT"
                  }
                  className={
                    previewMode === "DRAFT"
                      ? "rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                      : "rounded-lg px-3 py-2 text-xs font-medium text-slate-500"
                  }
                >
                  Draft Preview
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPreviewMode("SAVED")
                  }
                  aria-pressed={
                    previewMode === "SAVED"
                  }
                  className={
                    previewMode === "SAVED"
                      ? "rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                      : "rounded-lg px-3 py-2 text-xs font-medium text-slate-500"
                  }
                >
                  Saved Menu
                </button>
              </div>
            </div>

            <div className="space-y-3 p-4">
              {previewMode === "SAVED" &&
              previewLoading ? (
                <p className="text-sm text-slate-500">
                  Loading saved menu...
                </p>
              ) : previewMode === "SAVED" &&
                previewError ? (
                <p
                  role="alert"
                  className="text-sm text-red-600"
                >
                  {previewError}
                </p>
              ) : (
                <PreviewTree
                  nodes={previewNodes}
                />
              )}

              <p className="border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                {previewMode === "DRAFT"
                  ? "Draft preview shows your unsaved changes locally. The backend determines the final menu after saving."
                  : serverPreview?.note ||
                    "Saved preview uses the backend role-menu resolver."}
              </p>
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Navigation settings could not be loaded.
          The SS1 navigation migration may not yet be installed.
        </div>
      )}

      {/* SAVE BAR */}
      {config && editable && (
        <div className="sticky bottom-3 z-30 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex min-w-32 items-center gap-2">
              <Settings2 className="size-5 text-blue-600" />

              <div>
                <p className="text-lg font-bold text-slate-900">
                  {changeCount}
                </p>

                <p className="text-xs text-slate-500">
                  Unsaved changes
                </p>
              </div>
            </div>

            <label className="min-w-48 flex-1 space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                Reason for Changes
              </span>

              <input
                type="text"
                maxLength={1000}
                value={reason}
                disabled={saving}
                onChange={(event) =>
                  setReason(
                    event.target.value,
                  )
                }
                placeholder="Enter at least 10 characters"
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
              />
            </label>

            <button
              type="button"
              disabled={
                saving ||
                changeCount === 0
              }
              onClick={discard}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 disabled:opacity-40"
            >
              <RotateCcw className="size-4" />
              Discard
            </button>

            <button
              type="button"
              disabled={
                saving ||
                changeCount === 0 ||
                reason.trim().length < 10 ||
                reason.trim().length > 1000
              }
              onClick={() =>
                void save()
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-40"
            >
              <Save className="size-4" />

              {saving
                ? "Saving..."
                : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {/* HISTORY DRAWER */}
      {historyOpen && (
        <HistoryDrawer
          loading={historyLoading}
          history={history}
          error={historyError}
          onClose={() =>
            setHistoryOpen(false)
          }
        />
      )}
    </div>
  );
}

// =====================================================
// PAGE EXPORT WITH PERMISSION GUARD
// =====================================================

export default function NavigationAdminPage() {
  return (
    <RequirePermission
      permission="NAVIGATION_VIEW"
      backHref="/app"
    >
      <NavigationScreen />
    </RequirePermission>
  );
}
