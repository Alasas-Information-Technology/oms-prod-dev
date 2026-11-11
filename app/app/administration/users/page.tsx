"use client";

import * as React from "react";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  AlertTriangle,
  ArrowUpDown,
  Briefcase,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Filter,
  LockKeyhole,
  Mail,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Store,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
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
  HaloTabs,
  HaloTabsIndicator,
  HaloTabsList,
  HaloTabsTrigger,
} from "@/components/ui/halo-tabs";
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
import {
  RoleChip,
  UserAvatar,
  UserDetailPanel,
  UserKpiCard,
  UserStatusBadge,
  resolveUserStatus,
} from "@/components/users2";
import {
  useDeactivateUser,
  useDeleteUser,
  useInviteUser,
  useReactivateUser,
  useResetPassword,
  useUnlockUser,
  useUsers,
  useCreateVendorUser,
  authKeys,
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

function getItems(data: unknown): UserSummaryDto[] {
  const value = data as any;
  if (Array.isArray(data)) return data as UserSummaryDto[];
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.data?.items)) return value.data.items;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

function getTotal(data: unknown, fallback = 0): number {
  const value = data as any;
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
  const queryClient = useQueryClient();
  const { can } = usePermission();

  const selectedUserId = searchParams.get("selected");

  // User type switcher: INTERNAL vs VENDOR
  const [selectedUserType, setSelectedUserType] = React.useState<UserType>(UserType.INTERNAL);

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
  const [vendorFilter, setVendorFilter] = React.useState<string>("");
  const [isLockedOnly, setIsLockedOnly] = React.useState<boolean>(false);

  // Sorting
  const [sortBy, setSortBy] = React.useState<string>("createdAt");
  const [sortOrder, setSortOrder] = React.useState<"ASC" | "DESC">("DESC");

  // Pagination
  const [page, setPage] = React.useState<number>(1);
  const [pageSize, setPageSize] = React.useState<number>(20);

  // Dialogs
  const [userToDelete, setUserToDelete] = React.useState<{ userId: string; username: string } | null>(null);
  const [isCreateVendorOpen, setIsCreateVendorOpen] = React.useState<boolean>(false);

  // Vendor User form state
  const [vendorUsername, setVendorUsername] = React.useState("");
  const [vendorEmail, setVendorEmail] = React.useState("");
  const [vendorFirstName, setVendorFirstName] = React.useState("");
  const [vendorLastName, setVendorLastName] = React.useState("");
  const [vendorCompanyId, setVendorCompanyId] = React.useState("");
  const [vendorJobTitle, setVendorJobTitle] = React.useState("");
  const [vendorPhoneNumber, setVendorPhoneNumber] = React.useState("");

  // =========================================================================
  // Queries
  // =========================================================================

  // Counter queries for tab badges
  const internalCountQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.INTERNAL,
  });

  const vendorCountQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.VENDOR,
  });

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
    userType: selectedUserType,
    departmentId:
      selectedUserType === UserType.INTERNAL
        ? selectedDepartment?.orgUnitId || undefined
        : undefined,
    role:
      selectedUserType === UserType.INTERNAL && selectedRole !== "ALL"
        ? selectedRole
        : undefined,
    hasNoRole:
      selectedUserType === UserType.INTERNAL && hasNoRoleOnly ? true : undefined,
    vendorId:
      selectedUserType === UserType.VENDOR && vendorFilter.trim()
        ? vendorFilter.trim()
        : undefined,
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

  // Vendor KPI metric queries
  const vendorTotalQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.VENDOR,
  });
  const vendorActiveQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.VENDOR,
    status: "ACTIVE",
  });
  const vendorInvitedQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.VENDOR,
    status: "INVITED",
  });
  const vendorLockedQuery = useUsers({
    page: 1,
    pageSize: 1,
    userType: UserType.VENDOR,
    status: "LOCKED",
  });

  // Mutations
  const deactivateMutation = useDeactivateUser();
  const reactivateMutation = useReactivateUser();
  const unlockMutation = useUnlockUser();
  const deleteMutation = useDeleteUser();
  const inviteMutation = useInviteUser();
  const resetPasswordMutation = useResetPassword();
  const createVendorMutation = useCreateVendorUser();

  const users = React.useMemo(() => getItems(usersData), [usersData]);
  const totalCount = getTotal(usersData, users.length);
  const totalPages =
    (usersData as any)?.meta?.totalPages ??
    (usersData as any)?.data?.meta?.totalPages ??
    (usersData as any)?.data?.totalPages ??
    Math.max(1, Math.ceil(totalCount / pageSize));

  const internalTotalCount = getTotal(internalCountQuery.data, 0);
  const vendorTotalCount = getTotal(vendorCountQuery.data, 0);

  // =========================================================================
  // Handlers
  // =========================================================================

  const handleUserTypeSwitch = (type: UserType) => {
    setSelectedUserType(type);
    setPage(1);
    setSelectedRole("ALL");
    setSelectedDepartment(null);
    setHasNoRoleOnly(false);
    setVendorFilter("");
    closeUser();
  };

  const clearFilters = () => {
    setSearchInput("");
    setSelectedStatus("ALL");
    setSelectedRole("ALL");
    setSelectedDepartment(null);
    setHasNoRoleOnly(false);
    setVendorFilter("");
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
    setVendorFilter("");
    setSearchInput("");
    setPage(1);
  };

  const openUser = (user: UserSummaryDto) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("selected", user.userId);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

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
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || fallbackError
      );
    }
  };

  const handleCreateVendorUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !vendorUsername.trim() ||
      !vendorEmail.trim() ||
      !vendorFirstName.trim() ||
      !vendorLastName.trim() ||
      !vendorCompanyId.trim()
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      await createVendorMutation.mutateAsync({
        username: vendorUsername.trim().toLowerCase(),
        email: vendorEmail.trim().toLowerCase(),
        vendorId: vendorCompanyId.trim(),
        firstName: vendorFirstName.trim(),
        lastName: vendorLastName.trim(),
        jobTitle: vendorJobTitle.trim() || undefined,
        phoneNumber: vendorPhoneNumber.trim() || undefined,
      });

      toast.success("Vendor user registered successfully. Onboarding invite sent.");
      setIsCreateVendorOpen(false);
      setVendorUsername("");
      setVendorEmail("");
      setVendorFirstName("");
      setVendorLastName("");
      setVendorCompanyId("");
      setVendorJobTitle("");
      setVendorPhoneNumber("");

      // Invalidate queries so lists and KPI badges update
      queryClient.invalidateQueries({ queryKey: authKeys.users() });
      queryClient.invalidateQueries({ queryKey: authKeys.vendorUsers() });
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to create vendor user"
      );
    }
  };

  // Filter count for badge
  const filterCount =
    (selectedStatus !== "ALL" ? 1 : 0) +
    (hasExceptionOnly ? 1 : 0) +
    (noEmployeeOnly ? 1 : 0) +
    (selectedRole !== "ALL" ? 1 : 0) +
    (selectedDepartment ? 1 : 0) +
    (hasNoRoleOnly ? 1 : 0) +
    (vendorFilter.trim() ? 1 : 0) +
    (isLockedOnly ? 1 : 0) +
    (sortBy !== "createdAt" || sortOrder !== "DESC" ? 1 : 0);

  const hasFilters = Boolean(searchInput || filterCount > 0);

  // =========================================================================
  // Table Columns
  // =========================================================================

  const columns: ColumnDef<UserSummaryDto>[] = React.useMemo(() => {
    const isVendor = selectedUserType === UserType.VENDOR;

    const baseColumns: ColumnDef<UserSummaryDto>[] = [
      {
        key: "user",
        header: "User",
        render: (_, row) => {
          const name =
            row.profile?.displayName ||
            `${row.profile?.firstName || ""} ${row.profile?.lastName || ""}`.trim() ||
            row.username;

          return (
            <div className="flex min-w-[210px] items-center gap-3">
              <UserAvatar
                name={name}
                username={row.username}
                email={row.email}
                size={40}
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-foreground">
                  {name}
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {row.email}
                </div>
              </div>
            </div>
          );
        },
      },
    ];

    if (!isVendor) {
      // INTERNAL COLUMNS: Linked Employee & Role
      baseColumns.push(
        {
          key: "linkedEmployee",
          header: "Linked Employee",
          width: "200px",
          render: (_, row) => {
            const empCode = row.linkedEmployeeCode || row.employeeId || row.profile?.employeeId;
            const empId = row.linkedEmployeeId || row.employeeId;
            const empName = row.linkedEmployeeName;

            if (!empCode && !empId) {
              return (
                <span
                  data-testid="no-linked-employee-badge"
                  className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
                >
                  No employee
                </span>
              );
            }

            return (
              <div className="flex flex-col min-w-[130px]">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/app/employees/${encodeURIComponent(empId || empCode || "")}`}
                    className="inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold hover:underline"
                    style={{
                      color: "#18366F",
                      borderColor: "#D8E1F2",
                      backgroundColor: "#F7FAFF",
                    }}
                  >
                    {empCode || "EMP"}
                  </Link>
                  {row.identityExceptionReason && (
                    <span
                      title={`Exception: ${row.identityExceptionReason}`}
                      className="inline-flex items-center rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 border border-rose-300"
                    >
                      Exception
                    </span>
                  )}
                </div>
                {empName && (
                  <span className="truncate text-xs text-muted-foreground mt-0.5">
                    {empName}
                  </span>
                )}
              </div>
            );
          },
        },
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
    } else {
      // VENDOR COLUMNS
      baseColumns.push(
        {
          key: "vendorPartner",
          header: "Vendor Partner",
          width: "180px",
          render: (_, row) => {
            const vName =
              (row as any).vendorName ||
              row.profile?.organizationName ||
              "Supplier Partner";
            const vId = (row as any).vendorId || row.profile?.vendorId;
            return (
              <div className="flex flex-col min-w-[130px]">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Store className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{vName}</span>
                </div>
                {vId && (
                  <span className="font-mono text-[10px] text-muted-foreground mt-0.5">
                    {vId}
                  </span>
                )}
              </div>
            );
          },
        },
        {
          key: "jobTitle",
          header: "Job Title",
          width: "160px",
          render: (_, row) => {
            const title = row.profile?.jobTitle || "External Representative";
            return (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground">
                <Briefcase className="size-3 text-muted-foreground shrink-0" />
                <span className="truncate max-w-[130px]">{title}</span>
              </span>
            );
          },
        }
      );
    }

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
        header: "Derived Status",
        width: "145px",
        render: (_, row) => {
          const effectiveStatus = (row as any).derivedStatus || resolveUserStatus(undefined, row);
          const metaMap: Record<string, { label: string; bg: string; text: string; border: string }> = {
            ACTIVE: { label: "Active", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-300" },
            INVITED: { label: "Invited", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-300" },
            NOT_ACTIVATED: { label: "Not activated", bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-300" },
            LOCKED: { label: "Locked", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-300" },
            DISABLED: { label: "Disabled", bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-300" },
            INVITATION_FAILED: { label: "Invitation failed", bg: "bg-rose-100", text: "text-rose-800", border: "border-rose-400" },
          };
          const meta = metaMap[effectiveStatus] || {
            label: effectiveStatus,
            bg: "bg-slate-50",
            text: "text-slate-700",
            border: "border-slate-200",
          };

          return (
            <span
              data-testid="user-derived-status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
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
                    className="size-8 text-muted-foreground hover:text-foreground cursor-pointer"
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
    selectedUserType,
    can,
    deactivateMutation,
    reactivateMutation,
    unlockMutation,
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased flex flex-col relative pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Administration",
            href: "/app/administration/settings",
          },
          {
            label: "Users",
            isCurrent: true,
          },
        ]}
      />

      <PageBarActions>
        <div className="flex items-center gap-2">
          {selectedUserType === UserType.INTERNAL ? (
            <>
              {can("USER.IMPORT") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/app/administration/portal-access")}
                  className="h-8 text-xs font-semibold gap-1.5 border-border/80"
                >
                  <FileSpreadsheet className="size-3.5 text-primary" />
                  <span>Bulk portal</span>
                </Button>
              )}

              {can("USER.CREATE") && (
                <Button
                  size="sm"
                  onClick={() => router.push("/app/employees/new")}
                  className="h-8 text-xs font-semibold gap-1.5 shadow-xs"
                >
                  <Plus className="size-3.5" />
                  <span>Add employee</span>
                </Button>
              )}
            </>
          ) : (
            can("VENDORUSER.MANAGE") && (
              <Button
                size="sm"
                onClick={() => setIsCreateVendorOpen(true)}
                className="h-8 text-xs font-semibold gap-1.5 shadow-xs"
              >
                <UserPlus className="size-3.5" />
                <span>Register vendor user</span>
              </Button>
            )
          )}
        </div>
      </PageBarActions>

      {/* Main Workspace Body */}
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-6 p-4 md:p-6 lg:p-8 flex-1">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              User Administration
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {selectedUserType === UserType.INTERNAL
                ? "Manage internal accounts, role assignments, organizational access scopes, and account security."
                : "Manage external vendor accounts, supplier access credentials, and partner onboarding."}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:hidden">
            {selectedUserType === UserType.INTERNAL ? (
              <>
                {can("USER.IMPORT") && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push("/app/administration/portal-access")}
                    className="h-8 text-xs font-semibold gap-1.5"
                  >
                    <FileSpreadsheet className="size-3.5" />
                    <span>Portal</span>
                  </Button>
                )}
                {can("USER.CREATE") && (
                  <Button
                    size="sm"
                    onClick={() => router.push("/app/employees/new")}
                    className="h-8 text-xs font-semibold gap-1.5"
                  >
                    <Plus className="size-3.5" />
                    <span>Add</span>
                  </Button>
                )}
              </>
            ) : (
              can("VENDORUSER.MANAGE") && (
                <Button
                  size="sm"
                  onClick={() => setIsCreateVendorOpen(true)}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  <UserPlus className="size-3.5" />
                  <span>Register</span>
                </Button>
              )
            )}
          </div>
        </div>

        {/* KPI CARDS (Dynamic based on selected user type) */}
        {selectedUserType === UserType.INTERNAL ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <UserKpiCard
              title="Total Internal"
              count={internalTotalQuery.isLoading ? "—" : internalTotalCount}
              caption="Internal user accounts"
              Icon={Users}
              color="#2b7fff"
              iconColor="text-blue-500 dark:text-blue-400"
              iconBg="bg-blue-500/20"
              isActive={selectedStatus === "ALL" && !hasNoRoleOnly && !isLockedOnly}
              onClick={() => applyMetric("ALL")}
            />
            <UserKpiCard
              title="Active"
              count={
                internalActiveQuery.isLoading
                  ? "—"
                  : getTotal(internalActiveQuery.data)
              }
              caption="Can currently access OMS"
              Icon={CheckCircle2}
              color="#00d492"
              iconColor="text-emerald-600 dark:text-emerald-400"
              iconBg="bg-emerald-500/20"
              isActive={selectedStatus === "ACTIVE" && !hasNoRoleOnly && !isLockedOnly}
              onClick={() => applyMetric("ACTIVE")}
            />
            <UserKpiCard
              title="No Role Assigned"
              count={
                internalNoRoleQuery.isLoading
                  ? "—"
                  : getTotal(internalNoRoleQuery.data)
              }
              caption="Requires role mapping"
              Icon={ShieldAlert}
              color="#f59e0b"
              iconColor="text-amber-600 dark:text-amber-400"
              iconBg="bg-amber-500/20"
              isActive={hasNoRoleOnly}
              onClick={() => applyMetric("ALL", true)}
            />
            <UserKpiCard
              title="Locked"
              count={
                internalLockedQuery.isLoading
                  ? "—"
                  : getTotal(internalLockedQuery.data)
              }
              caption="Exceeded failed login attempts"
              Icon={LockKeyhole}
              color="#fb64b6"
              iconColor="text-pink-600 dark:text-pink-400"
              iconBg="bg-pink-500/20"
              isActive={selectedStatus === "LOCKED" || isLockedOnly}
              onClick={() => applyMetric("LOCKED", false, true)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <UserKpiCard
              title="Total Vendor Users"
              count={vendorTotalQuery.isLoading ? "—" : vendorTotalCount}
              caption="Supplier & partner accounts"
              Icon={Store}
              color="#2b7fff"
              iconColor="text-blue-500 dark:text-blue-400"
              iconBg="bg-blue-500/20"
              isActive={selectedStatus === "ALL" && !isLockedOnly}
              onClick={() => applyMetric("ALL")}
            />
            <UserKpiCard
              title="Active Vendors"
              count={
                vendorActiveQuery.isLoading
                  ? "—"
                  : getTotal(vendorActiveQuery.data)
              }
              caption="Active vendor representatives"
              Icon={CheckCircle2}
              color="#00d492"
              iconColor="text-emerald-600 dark:text-emerald-400"
              iconBg="bg-emerald-500/20"
              isActive={selectedStatus === "ACTIVE" && !isLockedOnly}
              onClick={() => applyMetric("ACTIVE")}
            />
            <UserKpiCard
              title="Invited"
              count={
                vendorInvitedQuery.isLoading
                  ? "—"
                  : getTotal(vendorInvitedQuery.data)
              }
              caption="Onboarding invitation dispatched"
              Icon={Mail}
              color="#6366f1"
              iconColor="text-indigo-600 dark:text-indigo-400"
              iconBg="bg-indigo-500/20"
              isActive={selectedStatus === "INVITED"}
              onClick={() => applyMetric("INVITED")}
            />
            <UserKpiCard
              title="Locked / Suspended"
              count={
                vendorLockedQuery.isLoading
                  ? "—"
                  : getTotal(vendorLockedQuery.data)
              }
              caption="Suspended or locked access"
              Icon={LockKeyhole}
              color="#fb64b6"
              iconColor="text-pink-600 dark:text-pink-400"
              iconBg="bg-pink-500/20"
              isActive={selectedStatus === "LOCKED" || isLockedOnly}
              onClick={() => applyMetric("LOCKED", false, true)}
            />
          </div>
        )}

        {/* Unified Table Workspace Card */}
        <section
          aria-label="Users directory"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-card shadow-[0_4px_0_rgba(30,41,75,.035),0_12px_24px_rgba(30,41,75,.06)] overflow-hidden"
        >
          {/* Top Row: Tab switcher on left, Comprehensive Filter + Search on right */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-2 bg-slate-50/50 dark:bg-slate-900/40">
            <div className="flex items-center gap-1.5 min-w-0">
              <Button
                variant={selectedUserType === UserType.INTERNAL ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleUserTypeSwitch(UserType.INTERNAL)}
                className={cn(
                  "h-9 px-3.5 text-xs font-semibold gap-2 rounded-xl transition-all cursor-pointer",
                  selectedUserType === UserType.INTERNAL
                    ? "bg-white dark:bg-slate-800 text-[#252d55] dark:text-slate-100 shadow-2xs border border-slate-200 dark:border-slate-700"
                    : "text-slate-500 hover:text-[#252d55] dark:hover:text-slate-200"
                )}
              >
                <Users className="size-4 text-primary" />
                <span>Internal Users</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-normal ml-0.5 text-slate-600 dark:text-slate-400">
                  {internalTotalCount}
                </span>
              </Button>

              <Button
                variant={selectedUserType === UserType.VENDOR ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleUserTypeSwitch(UserType.VENDOR)}
                className={cn(
                  "h-9 px-3.5 text-xs font-semibold gap-2 rounded-xl transition-all cursor-pointer",
                  selectedUserType === UserType.VENDOR
                    ? "bg-white dark:bg-slate-800 text-[#252d55] dark:text-slate-100 shadow-2xs border border-slate-200 dark:border-slate-700"
                    : "text-slate-500 hover:text-[#252d55] dark:hover:text-slate-200"
                )}
              >
                <Store className="size-4 text-primary" />
                <span>Vendor Users</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-normal ml-0.5 text-slate-600 dark:text-slate-400">
                  {vendorTotalCount}
                </span>
              </Button>
            </div>

            {/* Filter and Search on right */}
            <div className="flex items-center gap-2 shrink-0">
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
                        className="inline-flex min-w-4.5 h-4.5 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white ml-0.5"
                        style={{ backgroundColor: "#18366F" }}
                      >
                        {filterCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  className="w-[360px] p-4 shadow-xl border-border/80"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Filter Directory
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {selectedUserType === UserType.INTERNAL
                            ? "Filter internal staff accounts"
                            : "Filter external vendor accounts"}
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
                    {selectedUserType === UserType.INTERNAL && (
                      <>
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
                      </>
                    )}

                    {/* VENDOR-SPECIFIC FILTERS */}
                    {selectedUserType === UserType.VENDOR && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                          Vendor Reference / Company ID
                        </label>
                        <Input
                          value={vendorFilter}
                          onChange={(e) => {
                            setVendorFilter(e.target.value);
                            setPage(1);
                          }}
                          placeholder="e.g. ven-falcon"
                          className="h-9 text-xs"
                        />
                      </div>
                    )}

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

              {/* SEARCH INPUT */}
              <div className="w-full sm:w-[260px] lg:w-[300px]">
                <Input
                  type="search"
                  placeholder={
                    selectedUserType === UserType.INTERNAL
                      ? "Search internal users..."
                      : "Search vendor users..."
                  }
                  value={searchInput}
                  onChange={(event) => {
                    setSearchInput(event.target.value);
                    setPage(1);
                  }}
                  startIcon={<Search className="size-4 text-slate-400" />}
                  className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-xs font-medium text-[#252d55] dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 shadow-2xs"
                />
              </div>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearFilters}
                  className="size-9.5 shrink-0 rounded-xl text-slate-500 hover:text-[#252d55] cursor-pointer"
                  title="Reset all filters"
                >
                  <RotateCcw className="size-4" />
                </Button>
              )}

              <Button
                variant="outline"
                size="icon"
                onClick={() => refetch()}
                disabled={isFetching}
                className="size-9.5 shrink-0 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-[#252d55] hover:bg-slate-50 shadow-2xs cursor-pointer"
                title="Refresh directory"
              >
                <RefreshCw
                  className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </div>

          {/* ACTIVE FILTER CHIPS */}
          {hasFilters && (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-2 bg-slate-50/40 dark:bg-slate-900/30">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400 dark:text-slate-500">
                Active filters:
              </span>

              {searchInput && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchInput("")}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Search: {searchInput}</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {selectedStatus !== "ALL" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedStatus("ALL")}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Status: {selectedStatus}</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {selectedRole !== "ALL" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRole("ALL")}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Role: {getRoleDisplayName(selectedRole)}</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {selectedDepartment && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDepartment(null)}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Dept: {selectedDepartment.name}</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {hasNoRoleOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHasNoRoleOnly(false)}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>No role assigned</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {vendorFilter.trim() && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setVendorFilter("")}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Vendor: {vendorFilter}</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {isLockedOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsLockedOnly(false)}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Locked accounts only</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {hasExceptionOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHasExceptionOnly(false)}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Identity exception</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {noEmployeeOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setNoEmployeeOnly(false)}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-[#252d55] dark:text-slate-200 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>No employee linked</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              {(sortBy !== "createdAt" || sortOrder !== "DESC") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortBy("createdAt");
                    setSortOrder("DESC");
                  }}
                  className="h-7 rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-slate-500 dark:text-slate-400 gap-1.5 shadow-2xs hover:bg-slate-50 cursor-pointer font-normal"
                >
                  <span>Sorted: {sortBy} ({sortOrder})</span>
                  <X className="size-3 text-slate-400" />
                </Button>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear all
              </Button>
            </div>
          )}

          {/* Directory Table and Docked Summary Pane */}
          <div className="flex gap-0 items-stretch min-h-[500px]">
            <div className="flex-1 min-w-0 h-full flex flex-col">
              <DataTable
                embedded
                columns={columns}
                data={users}
                keyField="userId"
                loading={isLoading}
                selectedRowKey={selectedUserId}
                compact
                onRowClick={openUser}
                emptyMessage={
                  selectedUserType === UserType.INTERNAL
                    ? "No internal users match the current criteria."
                    : "No vendor users match the current criteria."
                }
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
              <aside className="w-[390px] sm:w-[420px] shrink-0 border-l border-border/80 bg-card overflow-hidden flex flex-col animate-in slide-in-from-right-3 duration-200">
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

      {/* VENDOR REGISTRATION DIALOG */}
      <Dialog open={isCreateVendorOpen} onOpenChange={setIsCreateVendorOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Store className="size-4 text-primary" />
              Register Vendor User
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Create an external vendor representative profile and issue an onboarding invitation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateVendorUser} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">First name *</Label>
                <Input
                  value={vendorFirstName}
                  onChange={(e) => setVendorFirstName(e.target.value)}
                  placeholder="e.g. John"
                  required
                  className="h-8.5 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Last name *</Label>
                <Input
                  value={vendorLastName}
                  onChange={(e) => setVendorLastName(e.target.value)}
                  placeholder="e.g. Smith"
                  required
                  className="h-8.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Username *</Label>
                <Input
                  value={vendorUsername}
                  onChange={(e) => setVendorUsername(e.target.value)}
                  placeholder="e.g. jsmith"
                  required
                  className="h-8.5 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Email address *</Label>
                <Input
                  type="email"
                  value={vendorEmail}
                  onChange={(e) => setVendorEmail(e.target.value)}
                  placeholder="e.g. john@vendor.com"
                  required
                  className="h-8.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Vendor ID / Supplier Code *</Label>
              <Input
                value={vendorCompanyId}
                onChange={(e) => setVendorCompanyId(e.target.value)}
                placeholder="e.g. ven-falcon or supplier reference"
                required
                className="h-8.5 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Job Title (Optional)</Label>
                <Input
                  value={vendorJobTitle}
                  onChange={(e) => setVendorJobTitle(e.target.value)}
                  placeholder="e.g. Account Manager"
                  className="h-8.5 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Phone Number (Optional)</Label>
                <Input
                  value={vendorPhoneNumber}
                  onChange={(e) => setVendorPhoneNumber(e.target.value)}
                  placeholder="+971 50 123 4567"
                  className="h-8.5 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateVendorOpen(false)}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createVendorMutation.isPending}
                className="h-8 text-xs font-semibold gap-1.5"
              >
                {createVendorMutation.isPending && (
                  <RefreshCw className="size-3.5 animate-spin" />
                )}
                <span>Register & Send Invite</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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

export default function PeopleListPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[320px] items-center justify-center p-8 text-sm text-muted-foreground">
          Loading users...
        </div>
      }
    >
      <PeopleListPageContent />
    </React.Suspense>
  );
}