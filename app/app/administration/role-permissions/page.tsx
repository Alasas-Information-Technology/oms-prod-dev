
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  Globe2,
  History,
  Info,
  LockKeyhole,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  RequirePermission,
} from "@/components/oms/self-service/RequirePermission";

import {
  useAppContext,
} from "@/components/oms/self-service/AppContextProvider";

import {
  RolePermissionsApi,
  RolePermissionApiError,
  allPermissions,
  changedPermissions,
  draftFromSelection,
  draftSignature,
  originalCodes,
  type PermissionClass,
  type PermissionItem,
  type PermissionPreview,
  type PermissionHistoryEntry,
  type PermissionHoldersResponse,
  type RolePermissionDetail,
  type RoleSummary,
} from "@/lib/self-service/role-permissions-admin";

type ClassFilter =
  | "ALL"
  | PermissionClass;

type DrawerState =
  | { type: "history" }
  | { type: "holders"; code: string }
  | null;

function errorMessage(error: unknown): string {
  if (error instanceof RolePermissionApiError) {
    if (
      error.code === "WOULD_LOCK_OUT_ADMINS"
    ) {
      return "This change would remove the last active administrator who can manage both Navigation and Roles & Permissions.";
    }

    if (
      error.code === "ROLE_CHANGED" ||
      error.status === 409
    ) {
      return "Another administrator changed this role. Your edits have been kept. Reload the role before trying again.";
    }

    if (
      error.code ===
      "PERMISSION_NOT_ALLOWED_FOR_ROLE"
    ) {
      return "One or more selected permissions exceed the role's permitted class.";
    }
  }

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

function ClassChip({
  value,
}: {
  value: PermissionClass;
}) {
  const Icon =
    value === "SELF"
      ? ShieldCheck
      : value === "ORG"
        ? UsersRound
        : Globe2;

  const classes =
    value === "SELF"
      ? "bg-emerald-50 text-emerald-700"
      : value === "ORG"
        ? "bg-blue-50 text-blue-700"
        : "bg-violet-50 text-violet-700";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${classes}`}
    >
      <Icon className="size-3" />
      {value}
    </span>
  );
}

function PermissionRow({
  item,
  checked,
  editable,
  onToggle,
  onHolders,
}: {
  item: PermissionItem;
  checked: boolean;
  editable: boolean;
  onToggle: (checked: boolean) => void;
  onHolders: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start gap-3 border-b border-slate-100 px-4 py-4 last:border-b-0 sm:flex-nowrap">
      <input
        type="checkbox"
        aria-label={`Grant ${item.code}`}
        checked={checked}
        disabled={!editable}
        onChange={(event) =>
          onToggle(event.target.checked)
        }
        className="mt-1 size-4 shrink-0 accent-blue-600 disabled:cursor-not-allowed"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-bold text-slate-900">
            {item.description || item.code}
          </p>

          <ClassChip value={item.permissionClass} />

          {item.isSensitive && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800">
              <ShieldAlert className="size-3" />
              Sensitive
            </span>
          )}
        </div>

        <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
          {item.code}
        </p>

        <p className="mt-1 text-xs text-slate-400">
          {item.module}
        </p>

        {!item.allowedForRole && (
          <p className="mt-2 text-xs font-medium text-amber-700">
            {item.blockedReason ||
              "Not available for this role"}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onHolders}
        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
      >
        <Eye className="size-3.5" />
        Who has it?
      </button>
    </div>
  );
}

function ImpactSection({
  title,
  values,
  variant = "neutral",
}: {
  title: string;
  values: Array<{
    code: string;
    label?: string;
  }>;
  variant?: "added" | "removed" | "neutral";
}) {
  const classes =
    variant === "added"
      ? "bg-emerald-50 text-emerald-800"
      : variant === "removed"
        ? "bg-red-50 text-red-800"
        : "bg-slate-50 text-slate-700";

  return (
    <div>
      <p className="mb-2 text-xs font-bold text-slate-700">
        {title} ({values.length})
      </p>

      {values.length === 0 ? (
        <p className="text-xs text-slate-400">
          None
        </p>
      ) : (
        <div className="max-h-40 space-y-1 overflow-y-auto">
          {values.map((value) => (
            <div
              key={value.code}
              className={`rounded-md px-3 py-2 text-xs ${classes}`}
            >
              <p className="font-semibold">
                {value.label || value.code}
              </p>

              {value.label && (
                <p className="mt-1 font-mono opacity-75">
                  {value.code}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RolesPermissionScreen() {
  const app = useAppContext();

  const canManage =
    app.can("ROLE_PERMISSION_MANAGE");

  const [roles, setRoles] =
    useState<RoleSummary[]>([]);

  const [rolesLoading, setRolesLoading] =
    useState(true);

  const [selectedRoleId, setSelectedRoleId] =
    useState("");

  const [detail, setDetail] =
    useState<RolePermissionDetail | null>(
      null,
    );

  const [roleLoading, setRoleLoading] =
    useState(false);

  const [selectedCodes, setSelectedCodes] =
    useState<Set<string>>(
      () => new Set(),
    );

  const [roleSearch, setRoleSearch] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [classFilter, setClassFilter] =
    useState<ClassFilter>("ALL");

  const [grantedOnly, setGrantedOnly] =
    useState(false);

  const [
    showUnavailable,
    setShowUnavailable,
  ] = useState(false);

  const [
    alsoAddMenuItems,
    setAlsoAddMenuItems,
  ] = useState(true);

  const [reviewOpen, setReviewOpen] =
    useState(false);

  const [previewState, setPreviewState] =
    useState<{
      result: PermissionPreview;
      signature: string;
    } | null>(null);

  const [reason, setReason] =
    useState("");

  const [previewing, setPreviewing] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const [conflict, setConflict] =
    useState(false);

  const [drawer, setDrawer] =
    useState<DrawerState>(null);

  const [drawerLoading, setDrawerLoading] =
    useState(false);

  const [drawerError, setDrawerError] =
    useState<string | null>(null);

  const [history, setHistory] =
    useState<PermissionHistoryEntry[]>([]);

  const [holders, setHolders] =
    useState<PermissionHoldersResponse | null>(
      null,
    );

  // ==================================================
  // LOAD ROLES
  // ==================================================

  useEffect(() => {
    let active = true;

    async function loadRoles() {
      try {
        const result =
          await RolePermissionsApi.roles();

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
          setError(errorMessage(cause));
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

  // ==================================================
  // LOAD ROLE PERMISSIONS
  // ==================================================

  useEffect(() => {
    if (!selectedRoleId) return;

    let active = true;

    setRoleLoading(true);
    setDetail(null);
    setSelectedCodes(new Set());
    setPreviewState(null);
    setReviewOpen(false);
    setError(null);
    setSuccess(null);
    setConflict(false);
    setReason("");

    async function loadDetail() {
      try {
        const result =
          await RolePermissionsApi.detail(
            selectedRoleId,
          );

        if (!active) return;

        setDetail(result);
        setSelectedCodes(
          new Set(originalCodes(result)),
        );
      } catch (cause) {
        if (active) {
          setError(errorMessage(cause));
        }
      } finally {
        if (active) {
          setRoleLoading(false);
        }
      }
    }

    void loadDetail();

    return () => {
      active = false;
    };
  }, [selectedRoleId]);

  // ==================================================
  // DERIVED VALUES
  // ==================================================

  const allItems = useMemo(
    () =>
      detail
        ? allPermissions(detail)
        : [],
    [detail],
  );

  const changes = useMemo(
    () =>
      detail
        ? changedPermissions(
            detail,
            selectedCodes,
          )
        : {
            added: [],
            removed: [],
          },
    [detail, selectedCodes],
  );

  const changeCount =
    changes.added.length +
    changes.removed.length;

  const currentDraft = useMemo(
    () =>
      detail
        ? draftFromSelection(
            detail,
            selectedCodes,
            alsoAddMenuItems,
          )
        : null,
    [
      detail,
      selectedCodes,
      alsoAddMenuItems,
    ],
  );

  const signature =
    detail && currentDraft
      ? draftSignature(
          detail.role.roleId,
          currentDraft,
        )
      : "";

  const previewIsCurrent =
    previewState !== null &&
    previewState.signature === signature;

  const filteredRoles = useMemo(
    () => {
      const q =
        roleSearch.trim().toLowerCase();

      return roles.filter(
        (role) =>
          !q ||
          role.roleName
            .toLowerCase()
            .includes(q) ||
          role.roleCode
            .toLowerCase()
            .includes(q),
      );
    },
    [roles, roleSearch],
  );

  const filteredGroups = useMemo(
    () => {
      if (!detail) return [];

      const q = search.trim().toLowerCase();

      return detail.groups
        .map((group) => ({
          group: group.group,
          items: group.items.filter(
            (item) => {
              if (!item.allowedForRole) {
                return false;
              }

              if (
                classFilter !== "ALL" &&
                item.permissionClass !==
                  classFilter
              ) {
                return false;
              }

              if (
                grantedOnly &&
                !selectedCodes.has(
                  item.code,
                )
              ) {
                return false;
              }

              if (!q) return true;

              return [
                item.code,
                item.description,
                item.module,
                group.group,
              ]
                .join(" ")
                .toLowerCase()
                .includes(q);
            },
          ),
        }))
        .filter(
          (group) =>
            group.items.length > 0,
        );
    },
    [
      detail,
      search,
      classFilter,
      grantedOnly,
      selectedCodes,
    ],
  );

  const unavailableItems = useMemo(
    () =>
      allItems.filter(
        (item) =>
          !item.allowedForRole,
      ),
    [allItems],
  );

  const selectedRole = detail?.role;

  // ==================================================
  // SELECT ROLE
  // ==================================================

  function selectRole(roleId: string) {
    if (
      roleId === selectedRoleId ||
      saving
    ) {
      return;
    }

    if (
      changeCount > 0 &&
      !window.confirm(
        "Discard your unsaved permission changes and switch roles?",
      )
    ) {
      return;
    }

    setDrawer(null);
    setSelectedRoleId(roleId);
  }

  // ==================================================
  // TOGGLE PERMISSION
  // ==================================================

  function togglePermission(
    item: PermissionItem,
    checked: boolean,
  ) {
    if (!canManage) return;

    if (
      checked &&
      !item.allowedForRole
    ) {
      return;
    }

    setSelectedCodes((previous) => {
      const next = new Set(previous);

      if (checked) {
        next.add(item.code);
      } else {
        next.delete(item.code);
      }

      return next;
    });

    setPreviewState(null);
    setError(null);
    setSuccess(null);
  }

  // ==================================================
  // DISCARD
  // ==================================================

  function discard() {
    if (!detail) return;

    setSelectedCodes(
      new Set(originalCodes(detail)),
    );

    setAlsoAddMenuItems(true);
    setReason("");
    setPreviewState(null);
    setReviewOpen(false);
    setError(null);
    setConflict(false);
    setSuccess(null);
  }

  // ==================================================
  // RELOAD
  // ==================================================

  async function reloadRole() {
    if (!detail || saving) return;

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
        await RolePermissionsApi.detail(
          detail.role.roleId,
        );

      setDetail(result);
      setSelectedCodes(
        new Set(originalCodes(result)),
      );

      setPreviewState(null);
      setReviewOpen(false);
      setReason("");
      setError(null);
      setConflict(false);
      setSuccess(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setRoleLoading(false);
    }
  }

  // ==================================================
  // SERVER-SIDE REVIEW
  // ==================================================

  async function reviewChanges() {
    if (
      !detail ||
      !currentDraft ||
      !canManage ||
      changeCount === 0 ||
      previewing ||
      saving
    ) {
      return;
    }

    setPreviewing(true);
    setError(null);
    setSuccess(null);
    setPreviewState(null);

    try {
      const result =
        await RolePermissionsApi.preview(
          detail.role.roleId,
          currentDraft,
        );

      setPreviewState({
        result,
        signature,
      });

      setReviewOpen(true);
    } catch (cause) {
      const isConflict =
        cause instanceof RolePermissionApiError &&
        (
          cause.status === 409 ||
          cause.code === "ROLE_CHANGED"
        );

      setConflict(isConflict);
      setError(errorMessage(cause));
    } finally {
      setPreviewing(false);
    }
  }

  // ==================================================
  // SAVE AFTER SUCCESSFUL PREVIEW
  // ==================================================

  async function saveChanges() {
    if (
      !detail ||
      !currentDraft ||
      !canManage ||
      !previewIsCurrent ||
      !previewState ||
      saving
    ) {
      return;
    }

    const cleanReason =
      reason.trim();

    if (
      cleanReason.length < 10 ||
      cleanReason.length > 1000
    ) {
      setError(
        "Enter a reason between 10 and 1000 characters.",
      );
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const result =
        await RolePermissionsApi.save(
          detail.role.roleId,
          currentDraft,
          cleanReason,
        );

      setReviewOpen(false);
      setPreviewState(null);
      setConflict(false);
      setSuccess(
        result.message ||
        "Permissions saved successfully.",
      );

      // Read the server's authoritative state.
      const refreshed =
        await RolePermissionsApi.detail(
          detail.role.roleId,
        );

      setDetail(refreshed);
      setSelectedCodes(
        new Set(originalCodes(refreshed)),
      );

      setReason("");
      setAlsoAddMenuItems(true);

      // This may also refresh the current
      // administrator's own permissions.
      app.reload();
    } catch (cause) {
      const isConflict =
        cause instanceof RolePermissionApiError &&
        (
          cause.status === 409 ||
          cause.code === "ROLE_CHANGED"
        );

      if (isConflict) {
        setReviewOpen(false);
        setPreviewState(null);
        setConflict(true);
      }

      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  // ==================================================
  // HISTORY AND PERMISSION HOLDERS
  // ==================================================

  const drawerKey =
    drawer?.type === "holders"
      ? `holders:${drawer.code}`
      : drawer?.type ?? "";

  useEffect(() => {
    if (
      !drawer ||
      !selectedRoleId
    ) {
      return;
    }

    let active = true;

    setDrawerLoading(true);
    setDrawerError(null);
    setHistory([]);
    setHolders(null);

    async function loadDrawer() {
      try {
        if (!drawer) return;

        if (drawer.type === "history") {
          const rows =
            await RolePermissionsApi.history(
              selectedRoleId,
            );

          if (active) {
            setHistory(rows);
          }
        } else {
          const result =
            await RolePermissionsApi.holders(
              drawer.code,
            );

          if (active) {
            setHolders(result);
          }
        }
      } catch (cause) {
        if (active) {
          setDrawerError(
            errorMessage(cause),
          );
        }
      } finally {
        if (active) {
          setDrawerLoading(false);
        }
      }
    }

    void loadDrawer();

    return () => {
      active = false;
    };
  }, [
    drawerKey,
    selectedRoleId,
  ]);

  // ==================================================
  // PAGE
  // ==================================================

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 p-4 pb-28 sm:p-6 sm:pb-28">
      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Administration
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Roles & Permissions
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Configure role permissions with
            class restrictions, change review,
            and audit history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/app/administration/navigation"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
          >
            Navigation
            <ArrowRight className="size-4" />
          </Link>

          <button
            type="button"
            onClick={() =>
              setDrawer({
                type: "history",
              })
            }
            disabled={!detail}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            <History className="size-4" />
            History
          </button>
        </div>
      </div>

      {/* ERRORS */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="size-5 shrink-0" />

          <p className="min-w-0 flex-1">
            {error}
          </p>

          {conflict && (
            <button
              type="button"
              onClick={() =>
                void reloadRole()
              }
              className="rounded-lg border border-red-300 px-3 py-2 text-xs font-bold"
            >
              Reload Role
            </button>
          )}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 className="size-5 shrink-0" />
          {success}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* ROLE SELECTOR */}
        <aside className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <h2 className="text-sm font-bold text-slate-900">
              Roles
            </h2>

            <div className="relative mt-3">
              <Search className="absolute start-3 top-3 size-4 text-slate-400" />

              <input
                type="search"
                aria-label="Search roles"
                placeholder="Search roles..."
                value={roleSearch}
                onChange={(event) =>
                  setRoleSearch(
                    event.target.value,
                  )
                }
                className="h-10 w-full rounded-lg border border-slate-200 ps-9 pe-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="max-h-[560px] space-y-1 overflow-y-auto p-2">
            {rolesLoading ? (
              <p className="p-4 text-sm text-slate-500">
                Loading roles...
              </p>
            ) : filteredRoles.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">
                No matching roles.
              </p>
            ) : (
              filteredRoles.map((role) => {
                const active =
                  role.roleId ===
                  selectedRoleId;

                return (
                  <button
                    key={role.roleId}
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      selectRole(
                        role.roleId,
                      )
                    }
                    aria-pressed={active}
                    className={
                      active
                        ? "flex w-full items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-3 text-start text-blue-800"
                        : "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-3 text-start text-slate-700 hover:bg-slate-50"
                    }
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">
                        {role.roleName}
                      </span>

                      <span className="mt-1 block text-[11px]">
                        {role.activeUsers} active users
                      </span>

                      {role.roleCode ===
                        "EMPLOYEE" && (
                        <span className="mt-1 block text-[11px] font-semibold">
                          System role · SELF only
                        </span>
                      )}
                    </span>

                    <ChevronRight className="size-4 shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* PERMISSION MATRIX */}
        <section className="min-w-0 space-y-4">
          {roleLoading ? (
            <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
          ) : !detail ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Select a role to load its permissions.
              If the API is unavailable, check the
              SS1 migration and backend status.
            </div>
          ) : (
            <>
              {/* ROLE SUMMARY */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {selectedRole?.roleName}
                    </h2>

                    <p className="mt-1 font-mono text-xs text-slate-500">
                      {selectedRole?.roleCode}
                    </p>
                  </div>

                  <ClassChip
                    value={
                      selectedRole!.maxPermissionClass
                    }
                  />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Active Users
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {selectedRole?.activeUsers}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Selected Permissions
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {selectedCodes.size}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Pending Changes
                    </p>
                    <p className="mt-1 text-xl font-bold text-blue-700">
                      {changeCount}
                    </p>
                  </div>
                </div>

                {selectedRole?.roleCode ===
                  "EMPLOYEE" && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    The Employee system role
                    can receive only SELF-class
                    permissions. Organization
                    and global permissions cannot
                    be granted to this role.
                  </div>
                )}

                {!canManage && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                    <LockKeyhole className="size-4 shrink-0" />
                    View only. ROLE_PERMISSION_MANAGE
                    is required to make changes.
                  </div>
                )}
              </div>

              {/* FILTER BAR */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px_auto]">
                  <div className="relative">
                    <Search className="absolute start-3 top-3 size-4 text-slate-400" />

                    <input
                      type="search"
                      aria-label="Search permissions"
                      placeholder="Search permission name, code or module..."
                      value={search}
                      onChange={(event) =>
                        setSearch(
                          event.target.value,
                        )
                      }
                      className="h-10 w-full rounded-lg border border-slate-200 ps-9 pe-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <select
                    aria-label="Filter by permission class"
                    value={classFilter}
                    onChange={(event) =>
                      setClassFilter(
                        event.target.value as ClassFilter,
                      )
                    }
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="ALL">
                      All classes
                    </option>
                    <option value="SELF">
                      SELF
                    </option>
                    <option value="ORG">
                      ORG
                    </option>
                    <option value="GLOBAL">
                      GLOBAL
                    </option>
                  </select>

                  <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={grantedOnly}
                      onChange={(event) =>
                        setGrantedOnly(
                          event.target.checked,
                        )
                      }
                      className="size-4 accent-blue-600"
                    />
                    Selected only
                  </label>
                </div>
              </div>

              {/* GROUPED PERMISSIONS */}
              {filteredGroups.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No permissions match your filters.
                </div>
              ) : (
                filteredGroups.map((group) => (
                  <section
                    key={group.group}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        {group.group}
                      </h3>

                      <span className="text-xs font-semibold text-slate-500">
                        {group.items.length} permissions
                      </span>
                    </div>

                    {group.items.map((item) => (
                      <PermissionRow
                        key={item.code}
                        item={item}
                        checked={selectedCodes.has(
                          item.code,
                        )}
                        editable={canManage}
                        onToggle={(checked) =>
                          togglePermission(
                            item,
                            checked,
                          )
                        }
                        onHolders={() =>
                          setDrawer({
                            type: "holders",
                            code: item.code,
                          })
                        }
                      />
                    ))}
                  </section>
                ))
              )}

              {/* RESTRICTED PERMISSIONS */}
              {unavailableItems.length > 0 && (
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
                      ({unavailableItems.length})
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
                    <div className="border-t border-slate-100">
                      {unavailableItems.map((item) => {
                        const checked =
                          selectedCodes.has(
                            item.code,
                          );

                        return (
                          <PermissionRow
                            key={item.code}
                            item={item}
                            checked={checked}
                            editable={
                              canManage &&
                              checked
                            }
                            onToggle={(value) =>
                              togglePermission(
                                item,
                                value,
                              )
                            }
                            onHolders={() =>
                              setDrawer({
                                type: "holders",
                                code: item.code,
                              })
                            }
                          />
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </section>
      </div>

      {/* STICKY ACTION BAR */}
      {detail && canManage && (
        <div className="sticky bottom-3 z-30 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900">
                {changeCount} unsaved changes
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {changes.added.length} grants ·{" "}
                {changes.removed.length} revocations
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  changeCount === 0 ||
                  saving ||
                  previewing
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
                  changeCount === 0 ||
                  saving ||
                  previewing
                }
                onClick={() =>
                  void reviewChanges()
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-40"
              >
                <ShieldCheck className="size-4" />

                {previewing
                  ? "Checking..."
                  : "Review Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW AND SAVE DIALOG */}
      <Dialog
        open={reviewOpen}
        onOpenChange={(open) => {
          if (!saving) {
            setReviewOpen(open);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Review Permission Changes
            </DialogTitle>

            <DialogDescription>
              Review the impact before saving
              permissions for{" "}
              {selectedRole?.roleName}.
            </DialogDescription>
          </DialogHeader>

          {previewState && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Users Affected
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {previewState.result.usersAffected}
                  </p>
                </div>

                <div className="rounded-lg bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">
                    Permissions Added
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800">
                    {previewState.result.permissionsAdded.length}
                  </p>
                </div>

                <div className="rounded-lg bg-red-50 p-3">
                  <p className="text-xs text-red-700">
                    Permissions Removed
                  </p>
                  <p className="mt-1 text-2xl font-bold text-red-800">
                    {previewState.result.permissionsRemoved.length}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ImpactSection
                  title="Permissions to grant"
                  values={
                    previewState.result.permissionsAdded
                  }
                  variant="added"
                />

                <ImpactSection
                  title="Permissions to revoke"
                  values={
                    previewState.result.permissionsRemoved
                  }
                  variant="removed"
                />
              </div>

              {previewState.result.sensitiveWarnings.length >
                0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
                    <ShieldAlert className="size-4" />
                    Sensitive Permission Warning
                  </p>

                  {previewState.result.sensitiveWarnings.map(
                    (warning, index) => (
                      <p
                        key={index}
                        className="mt-2 text-xs leading-5 text-amber-800"
                      >
                        {warning}
                      </p>
                    ),
                  )}
                </div>
              )}

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={alsoAddMenuItems}
                  disabled={saving}
                  onChange={(event) => {
                    setAlsoAddMenuItems(
                      event.target.checked,
                    );
                    setPreviewState(null);
                  }}
                  className="mt-1 size-4 accent-blue-600"
                />

                <span>
                  <span className="block text-sm font-bold text-slate-800">
                    Also add newly available menu items
                  </span>

                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                    Enabled by default. Existing manually
                    hidden menu items will not be overridden.
                  </span>
                </span>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <ImpactSection
                  title="Candidate menu additions"
                  values={
                    previewState.result.candidateMenuAdditions
                  }
                />

                <ImpactSection
                  title="Menu items affected by revocation"
                  values={
                    previewState.result.menuItemsHiddenWithoutPermission
                  }
                />
              </div>

              <p className="text-xs leading-5 text-slate-500">
                {previewState.result.note}
              </p>
            </div>
          )}

          {!previewIsCurrent && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Preview options changed. Close this dialog
              and select Review Changes again before saving.
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="text-sm text-red-600"
            >
              {error}
            </p>
          )}

          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-800">
              Reason for changes
            </span>

            <textarea
              rows={3}
              maxLength={1000}
              value={reason}
              disabled={saving}
              onChange={(event) =>
                setReason(
                  event.target.value,
                )
              }
              placeholder="Explain why these permissions are being changed (minimum 10 characters)"
              className="w-full resize-y rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
            />

            <span className="block text-xs text-slate-500">
              {reason.trim().length}/1000 characters
            </span>
          </label>

          <DialogFooter>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                setReviewOpen(false)
              }
              className="min-h-11 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={
                !previewIsCurrent ||
                saving ||
                reason.trim().length < 10 ||
                reason.trim().length > 1000
              }
              onClick={() =>
                void saveChanges()
              }
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white disabled:opacity-40"
            >
              <ShieldCheck className="size-4" />

              {saving
                ? "Saving..."
                : "Confirm & Save"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* HISTORY / WHO HAS THIS PERMISSION */}
      <Sheet
        open={drawer !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDrawer(null);
          }
        }}
      >
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg"
        >
          <SheetHeader>
            <SheetTitle>
              {drawer?.type === "history"
                ? "Permission Change History"
                : "Who Has This Permission?"}
            </SheetTitle>

            <SheetDescription>
              {drawer?.type === "history"
                ? `Recent changes for ${selectedRole?.roleName ?? "this role"}`
                : drawer?.type === "holders"
                  ? drawer.code
                  : ""}
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-6">
            {drawerLoading ? (
              <p className="text-sm text-slate-500">
                Loading information...
              </p>
            ) : drawerError ? (
              <p
                role="alert"
                className="text-sm text-red-600"
              >
                {drawerError}
              </p>
            ) : drawer?.type === "history" ? (
              history.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No permission changes are recorded.
                </p>
              ) : (
                history.map((entry, index) => (
                  <div
                    key={`${entry.historyId}-${index}`}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="break-all text-xs font-bold text-slate-900">
                        {entry.permissionCode}
                      </p>

                      <span
                        className={
                          entry.action === "GRANTED"
                            ? "rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700"
                            : "rounded-md bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700"
                        }
                      >
                        {entry.action}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      {formatDate(entry.changedAt)}
                    </p>

                    <p className="mt-3 text-xs leading-5 text-slate-700">
                      <strong>Reason:</strong>{" "}
                      {entry.reason}
                    </p>
                  </div>
                ))
              )
            ) : holders ? (
              <>
                {holders.roles.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No active roles directly hold this permission.
                  </p>
                ) : (
                  holders.roles.map((role) => (
                    <div
                      key={role.roleId}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <p className="text-sm font-bold text-slate-900">
                        {role.roleName}
                      </p>

                      <p className="mt-1 font-mono text-xs text-slate-500">
                        {role.roleCode}
                      </p>

                      <p className="mt-3 text-xs font-semibold text-blue-700">
                        {role.activeUsers} active users
                      </p>
                    </div>
                  ))
                )}

                <div className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                  {holders.note}
                </div>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function RolePermissionsPage() {
  return (
    <RequirePermission
      permission="ROLE_PERMISSION_VIEW"
      backHref="/app"
    >
      <RolesPermissionScreen />
    </RequirePermission>
  );
}
