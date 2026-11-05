
"use client";

import {
  useMemo,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldX,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import {
  RequirePermission,
} from "@/components/oms/self-service/RequirePermission";

import {
  activeRole,
  getUserAccessAudit,
  USER_ID_PATTERN,
  type AccessPermission,
  type AccessSource,
  type UserAccessAudit,
} from "@/lib/self-service/user-access-audit";

// =====================================================
// TYPES
// =====================================================

type PermissionFilter =
  | "ALL"
  | "ACTIVE"
  | "REVOKED";

type SourceFilter =
  | "ALL"
  | AccessSource;

interface PermissionResult {
  item: AccessPermission;
  revoked: boolean;
}

// =====================================================
// CONSTANTS
// =====================================================

const SOURCE_LABELS: Record<
  AccessSource,
  string
> = {
  ROLE: "Direct Role",
  ROLE_INHERITED: "Inherited Role",
  OVERRIDE_GRANT: "Individual Grant",
  DELEGATION: "Delegated",
  OVERRIDE_REVOKE: "Explicit Revocation",
};

// =====================================================
// HELPERS
// =====================================================

// FIXED: Complete function with valid return statement.
function errorMessage(
  error: unknown,
): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unable to load user access.";
}

function formatDate(
  value: string | null | undefined,
): string {
  if (!value) {
    return "No expiry";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-AE", {
    dateStyle: "medium",
    timeZone: "Asia/Dubai",
  }).format(date);
}

// =====================================================
// KPI METRIC CARD
// =====================================================

function Metric({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: number;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">
          {title}
        </p>

        <Icon className="size-5 text-blue-600" />
      </div>

      <p className="mt-3 text-3xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

// =====================================================
// PERMISSION SOURCE LABEL
// =====================================================

function SourceLabel({
  source,
}: {
  source: AccessSource;
}) {
  let color = "bg-blue-50 text-blue-700";

  if (source === "OVERRIDE_REVOKE") {
    color = "bg-red-50 text-red-700";
  } else if (source === "DELEGATION") {
    color = "bg-violet-50 text-violet-700";
  } else if (source === "OVERRIDE_GRANT") {
    color = "bg-amber-50 text-amber-800";
  }

  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-[11px] font-semibold ${color}`}
    >
      {SOURCE_LABELS[source]}
    </span>
  );
}

// =====================================================
// SINGLE PERMISSION ROW
// =====================================================

function PermissionLine({
  item,
  revoked,
}: {
  item: AccessPermission;
  revoked: boolean;
}) {
  return (
    <div className="border-b border-slate-100 px-4 py-4 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-all font-mono text-xs font-bold text-slate-900 sm:text-sm">
            {item.code}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SourceLabel source={item.source} />

            {item.via && (
              <span className="text-xs text-slate-600">
                Via: <strong>{item.via}</strong>
              </span>
            )}
          </div>
        </div>

        {revoked ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
            <ShieldX className="size-4" />
            Revoked
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="size-4" />
            Effective
          </span>
        )}
      </div>

      {item.reason && (
        <p className="mt-3 text-xs leading-5 text-slate-600">
          <strong>Reason:</strong> {item.reason}
        </p>
      )}

      {item.until && (
        <p className="mt-2 text-xs text-slate-500">
          Effective until: {formatDate(item.until)}
        </p>
      )}
    </div>
  );
}

// =====================================================
// AUDIT RESULTS
// =====================================================

function AuditResults({
  audit,
}: {
  audit: UserAccessAudit;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<PermissionFilter>("ALL");

  const [source, setSource] =
    useState<SourceFilter>("ALL");

  const activeRoles = useMemo(
    () => audit.roles.filter((role) => activeRole(role)),
    [audit.roles],
  );

  const allPermissionRows = useMemo<
    PermissionResult[]
  >(
    () => [
      ...audit.permissions.map((item) => ({
        item,
        revoked: false,
      })),
      ...audit.revoked.map((item) => ({
        item,
        revoked: true,
      })),
    ],
    [audit.permissions, audit.revoked],
  );

  const filteredPermissions = useMemo(() => {
    const term = search.trim().toLowerCase();

    return allPermissionRows.filter(
      ({ item, revoked }) => {
        if (filter === "ACTIVE" && revoked) {
          return false;
        }

        if (filter === "REVOKED" && !revoked) {
          return false;
        }

        if (
          source !== "ALL" &&
          item.source !== source
        ) {
          return false;
        }

        if (!term) {
          return true;
        }

        return [
          item.code,
          item.source,
          item.via ?? "",
          item.reason ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(term);
      },
    );
  }, [
    allPermissionRows,
    search,
    filter,
    source,
  ]);

  const fullName = [
    audit.user.firstName,
    audit.user.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-4">
      {/* USER DETAILS */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <UserRound className="size-6" />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900">
                {fullName || audit.user.username}
              </h2>

              <p className="mt-1 text-sm text-slate-600">
                @{audit.user.username}
              </p>

              {audit.user.email && (
                <p className="mt-1 text-xs text-slate-500">
                  {audit.user.email}
                </p>
              )}

              <p className="mt-2 break-all font-mono text-[11px] text-slate-400">
                {audit.user.userId}
              </p>
            </div>
          </div>

          <span
            className={
              audit.user.isActive
                ? "rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                : "rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600"
            }
          >
            {audit.user.isActive
              ? "Active Account"
              : "Inactive Account"}
          </span>
        </div>

        {!audit.user.isActive && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            This account is inactive. Its current
            effective access should be treated as
            unavailable until reactivated.
          </p>
        )}
      </section>

      {/* KPI CARDS */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric
          title="Active Assigned Roles"
          value={activeRoles.length}
          icon={UsersRound}
        />

        <Metric
          title="Effective Permissions"
          value={
            audit.user.isActive
              ? audit.permissions.length
              : 0
          }
          icon={ShieldCheck}
        />

        <Metric
          title="Explicit Revocations"
          value={audit.revoked.length}
          icon={ShieldX}
        />
      </div>

      {/* ASSIGNED ROLES */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <h2 className="text-sm font-bold text-slate-900">
            Assigned Roles
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Direct role assignments and their
            effective dates.
          </p>
        </div>

        {audit.roles.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            No role assignments found.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {audit.roles.map((role, index) => {
              const isActive = activeRole(role);

              return (
                <div
                  key={`${role.userRoleId}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {role.roleName}
                    </p>

                    <p className="mt-1 font-mono text-xs text-slate-500">
                      {role.roleCode}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      From{" "}
                      {formatDate(role.effectiveFrom)}
                      {" · "}To{" "}
                      {formatDate(role.effectiveTo)}
                    </p>
                  </div>

                  <span
                    className={
                      isActive
                        ? "rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700"
                        : "rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600"
                    }
                  >
                    {isActive
                      ? "Effective Now"
                      : "Not Currently Effective"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* EFFECTIVE PERMISSIONS */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <h2 className="text-sm font-bold text-slate-900">
            Effective Permission Audit
          </h2>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            Shows permission sources and explicit
            revocations returned by the OMS
            authorization system.
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_150px_180px]">
            <div className="relative">
              <Search className="absolute left-3 top-3 size-4 text-slate-400" />

              <input
                type="search"
                aria-label="Search permissions"
                placeholder="Search permission or source..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              aria-label="Permission status"
              value={filter}
              onChange={(event) =>
                setFilter(
                  event.target.value as PermissionFilter,
                )
              }
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="ALL">
                All statuses
              </option>
              <option value="ACTIVE">
                Effective
              </option>
              <option value="REVOKED">
                Revoked
              </option>
            </select>

            <select
              aria-label="Permission source"
              value={source}
              onChange={(event) =>
                setSource(
                  event.target.value as SourceFilter,
                )
              }
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="ALL">
                All sources
              </option>

              {(
                Object.keys(
                  SOURCE_LABELS,
                ) as AccessSource[]
              ).map((key) => (
                <option key={key} value={key}>
                  {SOURCE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-h-[650px] overflow-y-auto">
          {filteredPermissions.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No matching permissions.
            </p>
          ) : (
            filteredPermissions.map(
              ({ item, revoked }, index) => (
                <PermissionLine
                  key={`${item.code}-${item.source}-${index}`}
                  item={item}
                  revoked={revoked}
                />
              ),
            )
          )}
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-500">
          Showing {filteredPermissions.length} of{" "}
          {allPermissionRows.length} entries
        </div>
      </section>

      {/* NAVIGATION ACCESS INFORMATION */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <LockKeyhole className="size-4" />
          Navigation Visibility
        </p>

        <p className="mt-2 text-xs leading-6 text-slate-600">
          This authorization API shows a user's
          permissions and their sources, but it
          does not provide the complete resolved
          menu for the target user. That remains
          part of SS7 integration.
        </p>

        <Link
          href="/app/administration/navigation"
          className="mt-3 inline-flex min-h-9 items-center text-xs font-semibold text-blue-700 hover:underline"
        >
          Open Navigation Configuration
        </Link>
      </div>
    </div>
  );
}

// =====================================================
// CHECK USER ACCESS PAGE
// =====================================================

function UserAccessScreen() {
  const [userId, setUserId] =
    useState("");

  const [audit, setAudit] =
    useState<UserAccessAudit | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function inspect(
    event?: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event?.preventDefault();

    const id = userId.trim();

    if (loading) {
      return;
    }

    if (!USER_ID_PATTERN.test(id)) {
      setError("Enter a valid OMS User UUID.");
      return;
    }

    setLoading(true);
    setError(null);
    setAudit(null);

    try {
      const result = await getUserAccessAudit(id);
      setAudit(result);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1450px] space-y-5 p-4 pb-8 sm:p-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/app/administration/role-permissions"
            className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-blue-700 hover:underline"
          >
            <ArrowLeft className="size-4" />
            Roles & Permissions
          </Link>

          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Check a User's Access
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Review an existing OMS user's role
            assignments, effective permissions,
            and permission sources.
          </p>
        </div>

        <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
          Read only
        </span>
      </div>

      {/* USER LOOKUP */}
      <form
        onSubmit={(event) => {
          void inspect(event);
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <label
          htmlFor="access-user-id"
          className="block text-sm font-bold text-slate-800"
        >
          OMS User ID
        </label>

        <p className="mt-1 text-xs text-slate-500">
          Enter the User UUID from
          Administration → Users.
        </p>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="access-user-id"
            type="text"
            value={userId}
            onChange={(event) =>
              setUserId(event.target.value)
            }
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            spellCheck={false}
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 font-mono text-sm outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={
              loading ||
              !USER_ID_PATTERN.test(userId.trim())
            }
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
          >
            {loading ? (
              <RefreshCw className="size-4 animate-spin" />
            ) : (
              <KeyRound className="size-4" />
            )}

            {loading
              ? "Checking..."
              : "Check Access"}
          </button>
        </div>
      </form>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-700" />

          <p className="text-sm leading-6 text-red-700">
            {error}
          </p>
        </div>
      )}

      {/* RESULTS */}
      {audit && (
        <AuditResults
          key={audit.user.userId}
          audit={audit}
        />
      )}

      {!audit && !loading && !error && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <UserRound className="mx-auto size-10 text-slate-300" />

          <p className="mt-3 text-sm font-semibold text-slate-700">
            No user selected
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Enter an existing User ID to inspect
            its current access.
          </p>
        </div>
      )}
    </div>
  );
}

// =====================================================
// PAGE EXPORT
// =====================================================

export default function UserAccessPage() {
  return (
    <RequirePermission
      permission="USER.VIEW"
      backHref="/app/administration/role-permissions"
    >
      <UserAccessScreen />
    </RequirePermission>
  );
}
