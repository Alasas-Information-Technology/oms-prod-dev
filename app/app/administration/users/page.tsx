"use client";

import * as React from "react";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ArrowUpDown, CheckCircle2, FileSpreadsheet, Filter, LockKeyhole, Mail, MoreHorizontal, Plus, RefreshCw, RotateCcw, Search, ShieldAlert, Unlock, UserCheck, Users, UserX, X } from "lucide-react";
import { toast } from "sonner";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import VendorUsers from "./VendorUsers";
import PortalAccess from "./PortalAccess";

import { ColumnDef, DataTable } from "@/components/shared/DataTable";
import { OrgUnitPicker } from "@/components/organization/OrgUnitPicker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  PageBarBreadcrumbs,
  PageBarActions,
} from "@/components/ui/layouts/page-bar-context";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RoleChip, UserAvatar, UserDetailPanel, UserKpiCard, resolveUserStatus } from "@/components/users2";
import {
  useDeactivateUser,
  useDeleteUser,
  useReactivateUser,
  useUnlockUser,
  useUsers,
} from "@/hooks/useAuthorization";
import { useDebounce } from "@/hooks/useDebounce";
import { usePermission } from "@/hooks/usePermission";
import {
  ROLE_DEFINITIONS,
  getRoleDisplayName,
} from "@/lib/constants/user-admin.constants";
import {
  UserSummaryDto,
  UserType,
} from "@/lib/types/authorization.types";
import { OrgUnitSummaryDto } from "@/lib/types/organization.types";

type PageInfo = { total?: number; totalPages?: number };
type UserPage = PageInfo & { meta?: PageInfo; items?: UserSummaryDto[] };
type UserResponse = UserPage & { data?: UserPage };

function getItems(data: unknown): UserSummaryDto[] {
  const value = data as UserResponse;
  if (Array.isArray(data)) return data as UserSummaryDto[];
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.data?.items)) return value.data.items;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

function getTotal(data: unknown, fallback = 0): number {
  const value = data as UserResponse;
  return Number(
    value?.meta?.total ??
    value?.data?.meta?.total ??
    value?.data?.total ??
    value?.total ??
    fallback
  );
}

function PeopleListPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { can } = usePermission();

  const selectedUserId = searchParams.get("selected");
  const detailPanel = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (selectedUserId && window.matchMedia("(width < 80rem)").matches) {
      detailPanel.current?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedUserId]);

  // Search
  const [searchInput, setSearchInput] = React.useState("");
  const debouncedSearch = useDebounce(searchInput, 400);

  // Comprehensive Filter states
  const [selectedStatus, setSelectedStatus] = React.useState<string>("ALL");
  const [hasExceptionOnly, setHasExceptionOnly] = React.useState<boolean>(false);
  const [noEmployeeOnly, setNoEmployeeOnly] = React.useState<boolean>(false);
  const [selectedRole, setSelectedRole] = React.useState<string>("ALL");
  const [selectedDepartment, setSelectedDepartment] = React.useState<OrgUnitSummaryDto | null>(null);
  const [hasNoRoleOnly, setHasNoRoleOnly] = React.useState<boolean>(false);
  const [isLockedOnly, setIsLockedOnly] = React.useState<boolean>(false);

  // Sorting
  const [sortBy, setSortBy] = React.useState<string>("createdAt");
  const [sortOrder, setSortOrder] = React.useState<"ASC" | "DESC">("DESC");

  // Pagination
  const [page, setPage] = React.useState<number>(1);
  const [pageSize, setPageSize] = React.useState<number>(20);

  // Dialogs
  const [userToDelete, setUserToDelete] = React.useState<{ userId: string; username: string } | null>(null);
  // =========================================================================
  // Queries
  // =========================================================================

  // Main data list query
  const {
    data: usersData,
    isLoading,
    isFetching,
    refetch,
  } = useUsers({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    userType: UserType.INTERNAL,
    departmentId: selectedDepartment?.orgUnitId || undefined,
    role: selectedRole !== "ALL" ? selectedRole : undefined,
    hasNoRole: hasNoRoleOnly || undefined,
    status:
      selectedStatus !== "ALL"
        ? selectedStatus
        : isLockedOnly
          ? "LOCKED"
          : undefined,
    derivedStatus:
      selectedStatus !== "ALL"
        ? selectedStatus
        : undefined,
    hasException: hasExceptionOnly || undefined,
    noEmployee: noEmployeeOnly || undefined,
    isLocked: isLockedOnly || undefined,
    sortBy,
    sortOrder,
  });

  // Internal KPI metric queries
  const internalTotalQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.INTERNAL,
  });
  const internalActiveQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.INTERNAL,
    status: "ACTIVE",
  });
  const internalNoRoleQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.INTERNAL,
    hasNoRole: true,
  });
  const internalLockedQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.INTERNAL,
    status: "LOCKED",
  });

  // Mutations
  const deactivateMutation = useDeactivateUser();
  const reactivateMutation = useReactivateUser();
  const unlockMutation = useUnlockUser();
  const deleteMutation = useDeleteUser();

  const users = React.useMemo(() => getItems(usersData), [usersData]);
  const totalCount = getTotal(usersData, users.length);
  const totalPages =
    (usersData as UserResponse)?.meta?.totalPages ??
    (usersData as UserResponse)?.data?.meta?.totalPages ??
    (usersData as UserResponse)?.data?.totalPages ??
    Math.max(1, Math.ceil(totalCount / pageSize));

  const internalTotalCount = getTotal(internalTotalQuery.data);

  // =========================================================================
  // Handlers
  // =========================================================================

  const clearFilters = () => {
    setSearchInput("");
    setSelectedStatus("ALL");
    setHasExceptionOnly(false);
    setNoEmployeeOnly(false);
    setSelectedRole("ALL");
    setSelectedDepartment(null);
    setHasNoRoleOnly(false);
    setIsLockedOnly(false);
    setSortBy("createdAt");
    setSortOrder("DESC");
    setPage(1);
  };

  const applyMetric = (status: string, noRole = false, locked = false) => {
    setSelectedStatus(status);
    setHasNoRoleOnly(noRole);
    setIsLockedOnly(locked);
    setSelectedRole("ALL");
    setSelectedDepartment(null);
    setSearchInput("");
    setPage(1);
  };

  const openUser = React.useCallback((user: UserSummaryDto) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("selected", user.userId);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const closeUser = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("selected");
    router.push(next.toString() ? `${pathname}?${next.toString()}` : pathname, {
      scroll: false,
    });
  };

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
    fallbackError: string
  ) => {
    try {
      await action();
      toast.success(successMessage);
    } catch (error) {
      const err = error as { message?: string; response?: { data?: { message?: string } } };
      toast.error(
        err?.response?.data?.message || err?.message || fallbackError
      );
    }
  };

  const activeFilters = [
    { label: searchInput && `Search: ${searchInput}`, clear: () => setSearchInput("") },
    { label: selectedStatus !== "ALL" && `Status: ${selectedStatus}`, clear: () => setSelectedStatus("ALL") },
    { label: selectedRole !== "ALL" && `Role: ${getRoleDisplayName(selectedRole)}`, clear: () => setSelectedRole("ALL") },
    { label: selectedDepartment && `Dept: ${selectedDepartment.name}`, clear: () => setSelectedDepartment(null) },
    { label: hasNoRoleOnly && "No role assigned", clear: () => setHasNoRoleOnly(false) },
    { label: isLockedOnly && "Locked accounts only", clear: () => setIsLockedOnly(false) },
    { label: hasExceptionOnly && "Identity exception", clear: () => setHasExceptionOnly(false) },
    { label: noEmployeeOnly && "No employee linked", clear: () => setNoEmployeeOnly(false) },
    {
      label: (sortBy !== "createdAt" || sortOrder !== "DESC") && `Sorted: ${sortBy} (${sortOrder})`,
      clear: () => { setSortBy("createdAt"); setSortOrder("DESC"); },
    },
  ].filter((filter): filter is { label: string; clear: () => void } =>
    typeof filter.label === "string" && filter.label.length > 0);
  const hasFilters = activeFilters.length > 0;
  const filterCount = activeFilters.length - Number(Boolean(searchInput));

  // =========================================================================
  // Table Columns
  // =========================================================================

  const columns: ColumnDef<UserSummaryDto>[] = React.useMemo(() => {

    const baseColumns: ColumnDef<UserSummaryDto>[] = [
      {
        key: "user",
        header: "User",
        render: (_, row) => {
          const empId = row.linkedEmployeeId || row.employeeId;
          const empCode = row.linkedEmployeeCode || row.profile?.employeeId;
          const profileFullName = `${row.profile?.firstName || ""} ${row.profile?.lastName || ""}`.trim();
          const name =
            row.linkedEmployeeName?.trim() ||
            (row.profile?.displayName && row.profile.displayName !== row.username ? row.profile.displayName : "") ||
            (profileFullName && profileFullName !== row.username ? profileFullName : "") ||
            row.username;
          const avatarUrl = empId
            ? `/api/workforce/employees/${encodeURIComponent(empId)}/photo?size=128${row.linkedEmployeePhotoVersion ? `&v=${encodeURIComponent(row.linkedEmployeePhotoVersion)}` : ""}`
            : null;

          return (
            <div className="flex min-w-[230px] items-center gap-3">
              <UserAvatar
                name={name}
                username={row.username}
                email={row.email}
                avatarUrl={avatarUrl}
                size={40}
              />
              <div className="min-w-0 space-y-0.5">
                <button
                  type="button"
                  className="block max-w-full truncate text-start text-sm font-semibold text-foreground underline-offset-4 hover:text-secondary hover:underline dark:hover:text-primary"
                  onClick={(event) => {
                    event.stopPropagation();
                    openUser(row);
                  }}
                >
                  <bdi>{name}</bdi>
                </button>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {empCode || empId ? (
                    <Link
                      href={`/app/employees/${encodeURIComponent(empId || empCode || "")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center rounded border border-secondary/25 bg-secondary/10 px-1.5 py-0.2 font-mono text-[11px] font-medium text-secondary hover:underline dark:border-primary/30 dark:bg-primary/15 dark:text-primary"
                    >
                      {empCode || "EMP"}
                    </Link>
                  ) : (
                    <span
                      data-testid="no-linked-employee-badge"
                      className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-2 py-0.2 text-[10px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      No employee
                    </span>
                  )}
                  {row.identityExceptionReason && (
                    <span
                      title={`Exception: ${row.identityExceptionReason}`}
                      className="inline-flex items-center rounded-full border border-rose-300 bg-rose-100 px-1.5 py-0.2 text-[10px] font-bold text-rose-800 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      Exception
                    </span>
                  )}
                  {row.username && (
                    <span className="truncate text-muted-foreground">
                      <bdi>@{row.username}</bdi>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
    ];

      // INTERNAL COLUMN: Role (employee name + number live once in User column)
      baseColumns.push(
        {
          key: "roles",
          header: "Role",
          render: (_, row) => {
            const roles = row.roles || [];
            if (roles.length === 0) {
              return (
                <span
                  className="inline-flex min-h-[26px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "#F7FAFF",
                    borderColor: "#CAD7F2",
                    color: "#18366F",
                  }}
                >
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: "#6685D5" }}
                  />
                  No role
                </span>
              );
            }
            return (
              <div className="flex items-center gap-1.5">
                <RoleChip roleCode={roles[0]} />
                {roles.length > 1 && (
                  <span
                    className="inline-flex min-h-[24px] items-center rounded-full border px-1.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: "#EEF4FF",
                      borderColor: "#C5D5F5",
                      color: "#18366F",
                    }}
                  >
                    +{roles.length - 1}
                  </span>
                )}
              </div>
            );
          },
        }
      );

    // COMMON COLUMNS
    baseColumns.push(
      {
        key: "lastActivity",
        header: "Last activity",
        width: "135px",
        render: (_, row) => {
          const date = row.updatedAt || row.createdAt;
          if (!date) {
            return <span className="text-xs text-muted-foreground">Never</span>;
          }
          try {
            return (
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(date), { addSuffix: true })}
              </span>
            );
          } catch {
            return <span className="text-xs text-muted-foreground">Never</span>;
          }
        },
      },
      {
        key: "status",
        header: "Status",
        width: "145px",
        render: (_, row) => {
          const effectiveStatus = row.derivedStatus || resolveUserStatus(undefined, row);
          const metaMap: Record<string, { label: string; cls: string }> = {
            ACTIVE: { label: "Active", cls: "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800" },
            INVITED: { label: "Invited", cls: "bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800" },
            NOT_ACTIVATED: { label: "Not activated", cls: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700" },
            LOCKED: { label: "Locked", cls: "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800" },
            DISABLED: { label: "Disabled", cls: "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800" },
            INVITATION_FAILED: { label: "Invitation failed", cls: "bg-rose-100 text-rose-900 border-rose-400 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700" },
          };
          const meta = metaMap[effectiveStatus] || {
            label: effectiveStatus,
            cls: "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
          };

          return (
            <span
              data-testid="user-derived-status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${meta.cls}`}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {meta.label}
            </span>
          );
        },
      },
      {
        key: "actions",
        header: "",
        width: "54px",
        align: "right",
        render: (_, row) => {
          const realStatus = resolveUserStatus(undefined, row);
          const isLocked =
            Boolean(row.lockedUntil) || row.status === "LOCKED";

          return (
            <div
              className="flex justify-end"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Actions for ${row.profile?.displayName || "user"}`}
                    className="size-11 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem
                    onClick={() => openUser(row)}
                    className="gap-2"
                  >
                    <Users className="size-4" />
                    Inspect summary
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => {
                      navigator.clipboard.writeText(row.email);
                      toast.success(`Copied ${row.email} to clipboard.`);
                    }}
                    className="gap-2"
                  >
                    <Mail className="size-4" />
                    Copy email
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  {isLocked && can("USER.UNLOCK") && (
                    <DropdownMenuItem
                      onClick={() =>
                        runAction(
                          () => unlockMutation.mutateAsync(row.userId),
                          `Account unlocked for ${row.username}.`,
                          "Failed to unlock account"
                        )
                      }
                      className="gap-2 text-emerald-600 focus:text-emerald-600"
                    >
                      <Unlock className="size-4" />
                      Unlock account
                    </DropdownMenuItem>
                  )}

                  {realStatus === "ACTIVE" && can("USER.DEACTIVATE") && (
                    <DropdownMenuItem
                      onClick={() =>
                        runAction(
                          () => deactivateMutation.mutateAsync(row.userId),
                          `Access paused for ${row.username}.`,
                          "Failed to pause access"
                        )
                      }
                      className="gap-2 text-amber-600 focus:text-amber-600"
                    >
                      <UserX className="size-4" />
                      Turn off access
                    </DropdownMenuItem>
                  )}

                  {realStatus === "INACTIVE" && can("USER.REACTIVATE") && (
                    <DropdownMenuItem
                      onClick={() =>
                        runAction(
                          () => reactivateMutation.mutateAsync(row.userId),
                          `Access restored for ${row.username}.`,
                          "Failed to restore access"
                        )
                      }
                      className="gap-2 text-emerald-600 focus:text-emerald-600"
                    >
                      <UserCheck className="size-4" />
                      Turn on access
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      }
    );

    return baseColumns;
  }, [
    openUser,
    can,
    deactivateMutation,
    reactivateMutation,
    unlockMutation,
  ]);

  const metrics = [
      {
        title: "Total Internal", caption: "Internal user accounts", Icon: Users, iconColor: "text-primary",
        count: internalTotalQuery.isLoading ? "—" : internalTotalCount,
        isActive: selectedStatus === "ALL" && !hasNoRoleOnly && !isLockedOnly,
        onClick: () => applyMetric("ALL"),
      },
      {
        title: "Active", caption: "Can currently access OMS", Icon: CheckCircle2, iconColor: "text-success",
        count: internalActiveQuery.isLoading ? "—" : getTotal(internalActiveQuery.data),
        isActive: selectedStatus === "ACTIVE" && !hasNoRoleOnly && !isLockedOnly,
        onClick: () => applyMetric("ACTIVE"),
      },
      {
        title: "No Role Assigned", caption: "Requires role mapping", Icon: ShieldAlert, iconColor: "text-warning",
        count: internalNoRoleQuery.isLoading ? "—" : getTotal(internalNoRoleQuery.data),
        isActive: hasNoRoleOnly,
        onClick: () => applyMetric("ALL", true),
      },
      {
        title: "Locked", caption: "Exceeded failed login attempts", Icon: LockKeyhole, iconColor: "text-destructive",
        count: internalLockedQuery.isLoading ? "—" : getTotal(internalLockedQuery.data),
        isActive: selectedStatus === "LOCKED" || isLockedOnly,
        onClick: () => applyMetric("LOCKED", false, true),
      },
    ];

  return (
    <div className="min-h-full text-foreground">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Administration",
          },
          {
            label: "Users",
            isCurrent: true,
          },
        ]}
      />

      <PageBarActions>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {can("USER.IMPORT") && <PortalAccessAction />}
          {can("USER.CREATE") && (
            <Button
              size="sm"
              onClick={() => router.push("/app/employees/new")}
              className="h-9 gap-1.5 text-xs font-semibold shadow-xs"
            >
              <Plus className="size-3.5" />
              <span>Add employee</span>
            </Button>
          )}
        </div>
      </PageBarActions>

      {/* Main Workspace Body */}
      <div className="mx-auto flex w-full min-w-0 flex-col gap-4 p-4 sm:p-6">
        <header className="space-y-0.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">User Administration</h1>
          <p className="text-sm text-muted-foreground">
            Manage internal accounts, role assignments, organizational scopes, and account security.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="User account totals">
          {metrics.map((metric) => <UserKpiCard key={metric.title} {...metric} />)}
        </div>

        {/* Unified Table Workspace Card */}
        <section
          aria-label="Users directory"
          className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-2xs"
        >
          {/* Single-row Search + Quick Status Chips + Filter Toolbar */}
          <div className="flex flex-col gap-3 border-b border-border p-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="min-w-[200px] flex-1 sm:max-w-sm">
                <Input
                  type="search"
                  placeholder="Search name, employee no., username…"
                  value={searchInput}
                  onChange={(event) => {
                    setSearchInput(event.target.value);
                    setPage(1);
                  }}
                  startIcon={<Search className="size-4 text-muted-foreground" />}
                  className="h-9 w-full text-sm"
                  aria-label="Search users"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick status filters">
                {[
                  { label: "All", active: selectedStatus === "ALL" && !hasNoRoleOnly && !isLockedOnly, onClick: () => applyMetric("ALL") },
                  { label: "Active", active: selectedStatus === "ACTIVE" && !hasNoRoleOnly && !isLockedOnly, onClick: () => applyMetric("ACTIVE") },
                  { label: "No role", active: hasNoRoleOnly, onClick: () => applyMetric("ALL", true) },
                  { label: "Locked", active: selectedStatus === "LOCKED" || isLockedOnly, onClick: () => applyMetric("LOCKED", false, true) },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.onClick}
                    className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                      chip.active
                        ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                        : "border-border bg-background text-foreground hover:bg-muted/60"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              {/* COMPREHENSIVE FILTER BUTTON */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="relative h-9 shrink-0 gap-1.5 rounded-md border-border/80 bg-card px-3 text-xs font-medium hover:bg-muted/60 shadow-2xs cursor-pointer"
                  >
                    <Filter className="size-3.5 text-muted-foreground" />
                    <span>Filter</span>
                    {filterCount > 0 && (
                      <span
                        className="inline-flex min-w-4.5 h-4.5 items-center justify-center rounded-full px-1 text-[10px] font-semibold bg-primary/15 text-foreground ml-0.5"
                      >
                        {filterCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  className="w-[min(360px,calc(100vw-1.5rem))] max-h-(--radix-popover-content-available-height) overflow-y-auto p-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Filter Directory
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Filter internal staff accounts
                        </p>
                      </div>
                      {filterCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearFilters}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <RotateCcw className="size-3 mr-1" />
                          Reset
                        </Button>
                      )}
                    </div>

                    {/* STATUS FILTER */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">
                        Derived Status
                      </label>
                      <Select
                        value={selectedStatus}
                        onValueChange={(value) => {
                          setSelectedStatus(value);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger className="h-9" data-testid="status-filter-trigger">
                          <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">All statuses</SelectItem>
                          <SelectItem value="ACTIVE">Active</SelectItem>
                          <SelectItem value="INVITED">Invited</SelectItem>
                          <SelectItem value="NOT_ACTIVATED">Not activated</SelectItem>
                          <SelectItem value="LOCKED">Locked</SelectItem>
                          <SelectItem value="DISABLED">Disabled</SelectItem>
                          <SelectItem value="INVITATION_FAILED">Invitation failed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* IDENTITY EXCEPTION & NO EMPLOYEE FILTERS */}
                    <div className="flex flex-col gap-2 pt-2 border-t border-border/50">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-foreground">
                        <Checkbox
                          data-testid="filter-exception-checkbox"
                          checked={hasExceptionOnly}
                          onCheckedChange={(checked) => {
                            setHasExceptionOnly(Boolean(checked));
                            setPage(1);
                          }}
                        />
                        <span>Identity exception only</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-foreground">
                        <Checkbox
                          data-testid="filter-no-employee-checkbox"
                          checked={noEmployeeOnly}
                          onCheckedChange={(checked) => {
                            setNoEmployeeOnly(Boolean(checked));
                            setPage(1);
                          }}
                        />
                        <span>No employee linked</span>
                      </label>
                    </div>

                    {/* INTERNAL-SPECIFIC FILTERS */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Role Assignment
                          </label>
                          <Select
                            value={selectedRole}
                            onValueChange={(value) => {
                              setSelectedRole(value);
                              setPage(1);
                            }}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="All roles" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ALL">All roles</SelectItem>
                              {Object.values(ROLE_DEFINITIONS)
                                .filter((role) => role.category !== "VENDOR")
                                .map((role) => (
                                  <SelectItem key={role.code} value={role.code}>
                                    {role.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Department
                          </label>
                          <OrgUnitPicker
                            value={selectedDepartment?.orgUnitId || null}
                            onChange={(unit) => {
                              setSelectedDepartment(unit);
                              setPage(1);
                            }}
                            filterByType={3}
                            placeholder="Choose department..."
                            className="h-9 w-full"
                          />
                        </div>

                        <label className="flex cursor-pointer items-start gap-2.5 border-t border-border/60 pt-2.5">
                          <Checkbox
                            checked={hasNoRoleOnly}
                            onCheckedChange={(checked) => {
                              setHasNoRoleOnly(Boolean(checked));
                              setPage(1);
                            }}
                            className="mt-0.5"
                          />
                          <div>
                            <p className="text-xs font-medium">
                              Only accounts without role
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              Find users who need role assignments.
                            </p>
                          </div>
                        </label>
                    {/* ACCOUNT SECURITY CHECKBOX */}
                    <label className="flex cursor-pointer items-start gap-2.5 border-t border-border/60 pt-2.5">
                      <Checkbox
                        checked={isLockedOnly}
                        onCheckedChange={(checked) => {
                          setIsLockedOnly(Boolean(checked));
                          setPage(1);
                        }}
                        className="mt-0.5"
                      />
                      <div>
                        <p className="text-xs font-medium">
                          Only locked accounts
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Filter accounts temporarily locked due to failed logins.
                        </p>
                      </div>
                    </label>

                    {/* SORTING & ORDER */}
                    <div className="border-t border-border/60 pt-3 space-y-2">
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <ArrowUpDown className="size-3.5 text-muted-foreground" />
                        Sort Order
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          value={sortBy}
                          onValueChange={(val) => {
                            setSortBy(val);
                            setPage(1);
                          }}
                        >
                          <SelectTrigger className="h-8.5 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="createdAt">Date Created</SelectItem>
                            <SelectItem value="name">Name</SelectItem>
                            <SelectItem value="username">Username</SelectItem>
                            <SelectItem value="status">Status</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select
                          value={sortOrder}
                          onValueChange={(val: "ASC" | "DESC") => {
                            setSortOrder(val);
                            setPage(1);
                          }}
                        >
                          <SelectTrigger className="h-8.5 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DESC">Descending</SelectItem>
                            <SelectItem value="ASC">Ascending</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearFilters}
                  className="size-9 shrink-0"
                  aria-label="Reset all filters" title="Reset all filters"
                >
                  <RotateCcw className="size-4" />
                </Button>
              )}

              <Button
                variant="outline"
                size="icon"
                onClick={() => refetch()}
                disabled={isFetching}
                className="size-9 shrink-0"
                aria-label="Refresh directory" title="Refresh directory"
              >
                <RefreshCw
                  className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </div>

          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2">
              <span className="text-xs text-muted-foreground">Active filters</span>
              {activeFilters.map(({ label, clear }) => (
                <Button key={label} type="button" variant="ghost" size="sm" onClick={clear}
                  aria-label={`Remove filter: ${label}`} className="h-8 max-w-full gap-1.5 rounded-full bg-muted px-2.5 text-xs">
                  <span className="truncate">{label}</span><X aria-hidden="true" />
                </Button>
              ))}
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs">Clear all</Button>
            </div>
          )}

          {/* Directory Table and Docked Summary Pane */}
          <div className="flex min-w-0 flex-col items-stretch xl:flex-row">
            <div className="flex-1 min-w-0 h-full flex flex-col">
              <DataTable
                embedded
                columns={columns}
                data={users}
                keyField="userId"
                loading={isLoading}
                selectedRowKey={selectedUserId}
                compact
                emptyMessage="No internal users match the current criteria."
                manualPagination
                pageIndex={page - 1}
                pageCount={totalPages}
                totalCount={totalCount}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageChange={setPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(1);
                }}
              />
            </div>

            {/* DOCKED SUMMARY PANE */}
            {selectedUserId && (
              <aside ref={detailPanel} className="order-first flex min-w-0 shrink-0 flex-col overflow-hidden border-b border-border bg-muted/10 animate-in fade-in slide-in-from-right-2 duration-200 xl:order-none xl:w-[400px] xl:border-b-0 xl:border-l">
                <UserDetailPanel
                  isOpen
                  userId={selectedUserId}
                  onClose={closeUser}
                  className="border-none shadow-none rounded-none h-full"
                />
              </aside>
            )}
          </div>
        </section>
      </div>

      {/* DELETE CONFIRMATION */}
      <AlertDialog
        open={Boolean(userToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setUserToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove user account?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong>{userToDelete?.username}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!userToDelete) return;
                await runAction(
                  () => deleteMutation.mutateAsync(userToDelete.userId),
                  "User removed.",
                  "Failed to remove user"
                );
                if (selectedUserId === userToDelete.userId) {
                  closeUser();
                }
                setUserToDelete(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove user
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PortalAccessAction() {
  const params = useSearchParams();
  return <Sheet open={params.get("panel") === "portal-access"} onOpenChange={open => {
    const url = new URL(window.location.href);
    if (open) url.searchParams.set("panel", "portal-access");
    else url.searchParams.delete("panel");
    window.history.replaceState(null, "", url);
  }}>
    <SheetTrigger asChild>
      <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs font-medium">
        <FileSpreadsheet className="size-3.5" aria-hidden="true" />Give portal access
      </Button>
    </SheetTrigger>
    <SheetContent aria-describedby={undefined} className="w-full overflow-auto sm:max-w-3xl">
      <SheetTitle className="px-6 pt-6">Give portal access</SheetTitle>
      <PortalAccess />
    </SheetContent>
  </Sheet>;
}

export default function PeopleListPage() {
  const { can, user } = usePermission();
  if (!user) return null;
  const internal = can("USER.VIEW");
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[320px] items-center justify-center p-8 text-sm text-muted-foreground">
          Loading users...
        </div>
      }
    >
      <ModuleTabs param="type" label="Account type" tabs={[
        { id: "internal", label: "Internal", allowed: internal, content: <PeopleListPageContent /> },
        { id: "vendor", label: "Vendor", allowed: can("VENDORUSER.MANAGE"), content: <VendorUsers /> },
      ]} />
    </React.Suspense>
  );
}
