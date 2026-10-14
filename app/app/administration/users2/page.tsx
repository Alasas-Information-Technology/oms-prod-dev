"use client";

import * as React from "react";

import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  formatDistanceToNow,
} from "date-fns";

import {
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
  UserRoundCheck,
  Users,
  UserX,
  X,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  ColumnDef,
  DataTable,
} from "@/components/shared/DataTable";

import {
  OrgUnitPicker,
} from "@/components/organization/OrgUnitPicker";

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
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Checkbox,
} from "@/components/ui/checkbox";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Input,
} from "@/components/ui/input";

import {
  PageBarBreadcrumbs,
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
} from "@/hooks/useAuthorization";

import {
  useDebounce,
} from "@/hooks/useDebounce";

import {
  usePermission,
} from "@/hooks/usePermission";

import {
  ROLE_DEFINITIONS,
  getRoleDisplayName,
} from "@/lib/constants/user-admin.constants";

import {
  UserSummaryDto,
  UserType,
} from "@/lib/types/authorization.types";

import {
  OrgUnitSummaryDto,
} from "@/lib/types/organization.types";

type PreviewStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "LOCKED"
  | "INVITED";

const STATUS_PREVIEW_PATTERN:
  PreviewStatus[] = [
    "ACTIVE",
    "ACTIVE",
    "INACTIVE",
    "ACTIVE",
    "LOCKED",
    "INVITED",
    "ACTIVE",
    "INACTIVE",
    "ACTIVE",
    "LOCKED",
    "INVITED",
    "ACTIVE",
  ];

function getPreviewStatus(
  index:
    number,
): PreviewStatus {
  return STATUS_PREVIEW_PATTERN[
    index %
      STATUS_PREVIEW_PATTERN.length
  ];
}

function getItems(
  data:
    unknown,
): UserSummaryDto[] {
  const value =
    data as any;

  if (
    Array.isArray(
      data,
    )
  ) {
    return data as UserSummaryDto[];
  }

  if (
    Array.isArray(
      value?.data,
    )
  ) {
    return value.data;
  }

  if (
    Array.isArray(
      value?.data
        ?.items,
    )
  ) {
    return value.data.items;
  }

  if (
    Array.isArray(
      value?.items,
    )
  ) {
    return value.items;
  }

  return [];
}

function getTotal(
  data:
    unknown,

  fallback =
    0,
): number {
  const value =
    data as any;

  return Number(
    value?.meta
      ?.total ??
      value?.data
        ?.meta
        ?.total ??
      value?.data
        ?.total ??
      value?.total ??
      fallback,
  );
}

function PeopleListPageContent() {
  const router =
    useRouter();

  const pathname =
    usePathname();

  const searchParams =
    useSearchParams();

  const {
    can,
  } =
    usePermission();

  const selectedUserId =
    searchParams.get(
      "selected",
    );

  const [
    searchInput,
    setSearchInput,
  ] =
    React.useState(
      "",
    );

  const debouncedSearch =
    useDebounce(
      searchInput,
      500,
    );

  const [
    selectedStatus,
    setSelectedStatus,
  ] =
    React.useState(
      "ALL",
    );

  const [
    selectedRole,
    setSelectedRole,
  ] =
    React.useState(
      "ALL",
    );

  const [
    selectedDepartment,
    setSelectedDepartment,
  ] =
    React.useState<OrgUnitSummaryDto | null>(
      null,
    );

  const [
    hasNoRoleOnly,
    setHasNoRoleOnly,
  ] =
    React.useState(
      false,
    );

  const [
    page,
    setPage,
  ] =
    React.useState(
      1,
    );

  const [
    pageSize,
    setPageSize,
  ] =
    React.useState(
      20,
    );

  const [
    userToDelete,
    setUserToDelete,
  ] =
    React.useState<{
      userId:
        string;

      username:
        string;
    } | null>(
      null,
    );

  const {
    data:
      usersData,

    isLoading,

    isFetching,

    refetch,
  } =
    useUsers({
      page,

      pageSize,

      search:
        debouncedSearch ||
        undefined,

      departmentId:
        selectedDepartment
          ?.orgUnitId ||
        undefined,

      userType:
        UserType.INTERNAL,

      status:
        selectedStatus !==
        "ALL"
          ? selectedStatus
          : undefined,

      role:
        selectedRole !==
        "ALL"
          ? selectedRole
          : undefined,

      hasNoRole:
        hasNoRoleOnly ||
        undefined,
    });

  const totalQuery =
    useUsers({
      page:
        1,

      pageSize:
        1,

      userType:
        UserType.INTERNAL,
    });

  const activeQuery =
    useUsers({
      page:
        1,

      pageSize:
        1,

      userType:
        UserType.INTERNAL,

      status:
        "ACTIVE",
    });

  const noRoleQuery =
    useUsers({
      page:
        1,

      pageSize:
        1,

      userType:
        UserType.INTERNAL,

      hasNoRole:
        true,
    });

  const lockedQuery =
    useUsers({
      page:
        1,

      pageSize:
        1,

      userType:
        UserType.INTERNAL,

      status:
        "LOCKED",
    });

  const deactivateMutation =
    useDeactivateUser();

  const reactivateMutation =
    useReactivateUser();

  const unlockMutation =
    useUnlockUser();

  const deleteMutation =
    useDeleteUser();

  const inviteMutation =
    useInviteUser();

  const resetPasswordMutation =
    useResetPassword();

  const users =
    React.useMemo(
      () =>
        getItems(
          usersData,
        ),
      [
        usersData,
      ],
    );

  const totalCount =
    getTotal(
      usersData,
      users.length,
    );

  const totalPages =
    (
      usersData as any
    )?.meta
      ?.totalPages ??
    (
      usersData as any
    )?.data
      ?.meta
      ?.totalPages ??
    (
      usersData as any
    )?.data
      ?.totalPages ??
    (
      usersData as any
    )?.totalPages ??
    Math.max(
      1,
      Math.ceil(
        totalCount /
          pageSize,
      ),
    );

  const clearFilters =
    () => {
      setSearchInput(
        "",
      );

      setSelectedStatus(
        "ALL",
      );

      setSelectedRole(
        "ALL",
      );

      setSelectedDepartment(
        null,
      );

      setHasNoRoleOnly(
        false,
      );

      setPage(
        1,
      );
    };

  const applyMetric =
    (
      status:
        string,

      noRole =
        false,
    ) => {
      setSelectedStatus(
        status,
      );

      setHasNoRoleOnly(
        noRole,
      );

      setSelectedRole(
        "ALL",
      );

      setSelectedDepartment(
        null,
      );

      setSearchInput(
        "",
      );

      setPage(
        1,
      );
    };

  /*
   * SALARY & GRADE STYLE:
   *
   * Clicking a row no longer opens
   * a floating drawer.
   *
   * We only set ?selected=USER_ID.
   * The page grid then displays the
   * detail card beside the table.
   */
  const openUser =
    (
      user:
        UserSummaryDto,
    ) => {
      const next =
        new URLSearchParams(
          searchParams.toString(),
        );

      next.set(
        "selected",
        user.userId,
      );

      router.push(
        `${pathname}?${next.toString()}`,
        {
          scroll:
            false,
        },
      );
    };

  const closeUser =
    () => {
      const next =
        new URLSearchParams(
          searchParams.toString(),
        );

      next.delete(
        "selected",
      );

      router.push(
        next.toString()
          ? `${pathname}?${next.toString()}`
          : pathname,
        {
          scroll:
            false,
        },
      );
    };

  const runAction =
    async (
      action:
        () => Promise<unknown>,

      successMessage:
        string,

      fallbackError:
        string,
    ) => {
      try {
        await action();

        toast.success(
          successMessage,
        );
      } catch (
        err: any
      ) {
        toast.error(
          err?.response
            ?.data
            ?.message ||
            err?.message ||
            fallbackError,
        );
      }
    };

  const filterCount =
    (
      selectedStatus !==
      "ALL"
        ? 1
        : 0
    ) +
    (
      selectedRole !==
      "ALL"
        ? 1
        : 0
    ) +
    (
      selectedDepartment
        ? 1
        : 0
    ) +
    (
      hasNoRoleOnly
        ? 1
        : 0
    );

  const hasFilters =
    Boolean(
      searchInput ||
        filterCount >
          0,
    );

  const columns:
    ColumnDef<UserSummaryDto>[] =
    [
      {
        key:
          "user",

        header:
          "User",

        render: (
          _,
          row,
        ) => {
          const name =
            row.profile
              ?.displayName ||
            `${
              row.profile
                ?.firstName ||
              ""
            } ${
              row.profile
                ?.lastName ||
              ""
            }`.trim() ||
            row.username;

          return (
            <div className="flex min-w-[210px] items-center gap-3">
              <UserAvatar
                name={
                  name
                }
                username={
                  row.username
                }
                email={
                  row.email
                }
                size={
                  40
                }
              />

              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-foreground">
                  {
                    name
                  }
                </div>

                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {
                    row.email
                  }
                </div>
              </div>
            </div>
          );
        },
      },

      {
        key:
          "employeeId",

        header:
          "Employee ID",

        width:
          "125px",

        render: (
          _,
          row,
        ) => {
          const employeeId =
            row.employeeId ||
            row.profile
              ?.employeeId;

          if (
            !employeeId
          ) {
            return (
              <span className="text-xs text-muted-foreground">
                —
              </span>
            );
          }

          return (
            <span
              className="inline-flex rounded-md border px-2 py-1 font-mono text-[11px] font-medium"
              style={{
                color:
                  "#18366F",

                borderColor:
                  "#D8E1F2",

                backgroundColor:
                  "#F7FAFF",
              }}
            >
              {
                employeeId
              }
            </span>
          );
        },
      },

      {
        key:
          "roles",

        header:
          "Role",

        render: (
          _,
          row,
        ) => {
          const roles =
            row.roles ||
            [];

          if (
            roles.length ===
            0
          ) {
            return (
              <span
                className="inline-flex min-h-[28px] items-center gap-2 rounded-full border px-2.5 text-[11px] font-semibold"
                style={{
                  backgroundColor:
                    "#F7FAFF",

                  borderColor:
                    "#CAD7F2",

                  color:
                    "#18366F",
                }}
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      "#6685D5",
                  }}
                />

                No role
              </span>
            );
          }

          return (
            <div className="flex items-center gap-1.5">
              <RoleChip
                roleCode={
                  roles[0]
                }
              />

              {roles.length >
                1 && (
                <span
                  className="inline-flex min-h-[26px] items-center rounded-full border px-2 text-[10px] font-semibold"
                  style={{
                    backgroundColor:
                      "#EEF4FF",

                    borderColor:
                      "#C5D5F5",

                    color:
                      "#18366F",
                  }}
                >
                  +
                  {roles.length -
                    1}
                </span>
              )}
            </div>
          );
        },
      },

      {
        key:
          "lastActivity",

        header:
          "Last activity",

        width:
          "135px",

        render: (
          _,
          row,
        ) => {
          const date =
            row.updatedAt ||
            row.createdAt;

          if (
            !date
          ) {
            return (
              <span className="text-xs text-muted-foreground">
                Never
              </span>
            );
          }

          try {
            return (
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(
                  new Date(
                    date,
                  ),
                  {
                    addSuffix:
                      true,
                  },
                )}
              </span>
            );
          } catch {
            return (
              <span className="text-xs text-muted-foreground">
                Never
              </span>
            );
          }
        },
      },

      {
        key:
          "status",

        header:
          "Status",

        width:
          "135px",

        render: (
          _,
          row,
        ) => {
          const rowIndex =
            users.findIndex(
              (
                item,
              ) =>
                item.userId ===
                row.userId,
            );

          const previewStatus =
            getPreviewStatus(
              Math.max(
                rowIndex,
                0,
              ),
            );

          return (
            <UserStatusBadge
              status={
                previewStatus
              }
              showIcon={
                false
              }
              showDot
            />
          );
        },
      },

      {
        key:
          "actions",

        header:
          "",

        width:
          "54px",

        align:
          "right",

        render: (
          _,
          row,
        ) => {
          const realStatus =
            resolveUserStatus(
              undefined,
              row,
            );

          return (
            <div
              onClick={(
                event,
              ) =>
                event.stopPropagation()
              }
            >
              <DropdownMenu>
                <DropdownMenuTrigger
                  asChild
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Actions for ${row.username}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="w-56"
                >
                  <DropdownMenuItem
                    onClick={() =>
                      router.push(
                        `/app/administration/users2/${row.userId}?tab=overview`,
                      )
                    }
                    className="gap-2"
                  >
                    <UserRoundCheck className="size-4" />

                    View full details
                  </DropdownMenuItem>

                  {can(
                    "USER.RESET_PASSWORD",
                  ) && (
                    <DropdownMenuItem
                      onClick={() =>
                        runAction(
                          () =>
                            resetPasswordMutation.mutateAsync(
                              row.userId,
                            ),

                          `Password reset link sent to ${row.username}.`,

                          "Failed to send reset link",
                        )
                      }
                      className="gap-2"
                    >
                      <RotateCcw className="size-4" />

                      Send password reset
                    </DropdownMenuItem>
                  )}

                  {realStatus ===
                    "LOCKED" &&
                    can(
                      "USER.UNLOCK",
                    ) && (
                      <DropdownMenuItem
                        onClick={() =>
                          runAction(
                            () =>
                              unlockMutation.mutateAsync(
                                row.userId,
                              ),

                            `Account unlocked for ${row.username}.`,

                            "Failed to unlock account",
                          )
                        }
                        className="gap-2"
                      >
                        <Unlock className="size-4" />

                        Unlock account
                      </DropdownMenuItem>
                    )}

                  {realStatus ===
                    "INVITED" &&
                    can(
                      "USER.INVITE",
                    ) && (
                      <DropdownMenuItem
                        onClick={() =>
                          runAction(
                            () =>
                              inviteMutation.mutateAsync(
                                {
                                  id:
                                    row.userId,

                                  resend:
                                    true,
                                },
                              ),

                            `Invitation re-sent to ${row.username}.`,

                            "Failed to resend invitation",
                          )
                        }
                        className="gap-2"
                      >
                        <Mail className="size-4" />

                        Resend invitation
                      </DropdownMenuItem>
                    )}

                  <DropdownMenuSeparator />

                  {realStatus ===
                    "ACTIVE" &&
                    can(
                      "USER.DEACTIVATE",
                    ) && (
                      <DropdownMenuItem
                        onClick={() =>
                          runAction(
                            () =>
                              deactivateMutation.mutateAsync(
                                row.userId,
                              ),

                            `Access turned off for ${row.username}.`,

                            "Failed to turn off access",
                          )
                        }
                        className="gap-2 text-red-600 focus:text-red-600"
                      >
                        <UserX className="size-4" />

                        Turn off access
                      </DropdownMenuItem>
                    )}

                  {realStatus ===
                    "INACTIVE" &&
                    can(
                      "USER.REACTIVATE",
                    ) && (
                      <DropdownMenuItem
                        onClick={() =>
                          runAction(
                            () =>
                              reactivateMutation.mutateAsync(
                                row.userId,
                              ),

                            `Access restored for ${row.username}.`,

                            "Failed to restore access",
                          )
                        }
                        className="gap-2"
                      >
                        <UserCheck className="size-4" />

                        Turn on access
                      </DropdownMenuItem>
                    )}

                  {can(
                    "USER.DELETE",
                  ) && (
                    <DropdownMenuItem
                      onClick={() =>
                        setUserToDelete(
                          {
                            userId:
                              row.userId,

                            username:
                              row.username,
                          },
                        )
                      }
                      className="gap-2 text-destructive focus:text-destructive"
                    >
                      <Trash2 className="size-4" />

                      Remove user
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ];

  return (
    <div className="w-full space-y-5 p-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label:
              "Administration",

            href:
              "/app/administration/settings",
          },

          {
            label:
              "Users",

            isCurrent:
              true,
          },
        ]}
      />

      {/* HEADER */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex size-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor:
                "#EEF4FF",

              color:
                "#18366F",
            }}
          >
            <Users className="size-5" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              User Administration
            </h1>

            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage internal accounts, roles, access and security.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can(
            "USER.IMPORT",
          ) && (
            <Button
              variant="outline"
              onClick={() =>
                router.push(
                  "/app/administration/users2/import",
                )
              }
              className="gap-2"
            >
              <FileSpreadsheet className="size-4" />

              Import users
            </Button>
          )}

          {can(
            "USER.CREATE",
          ) && (
            <Button
              onClick={() =>
                router.push(
                  "/app/administration/users2/new",
                )
              }
              className="gap-2"
            >
              <Plus className="size-4" />

              Invite user
            </Button>
          )}
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <UserKpiCard
          title="Total People"
          count={
            totalQuery.isLoading
              ? "—"
              : getTotal(
                  totalQuery.data,
                  totalCount,
                )
          }
          caption="Internal user accounts"
          Icon={
            Users
          }
          color="#2b7fff"
          iconColor="text-blue-500 dark:text-blue-400"
          iconBg="bg-blue-500/20"
          isActive={
            selectedStatus ===
              "ALL" &&
            !hasNoRoleOnly
          }
          onClick={() =>
            applyMetric(
              "ALL",
            )
          }
        />

        <UserKpiCard
          title="Active"
          count={
            activeQuery.isLoading
              ? "—"
              : getTotal(
                  activeQuery.data,
                )
          }
          caption="Can currently access OMS"
          Icon={
            CheckCircle2
          }
          color="#00d492"
          iconColor="text-emerald-600 dark:text-emerald-400"
          iconBg="bg-emerald-500/20"
          isActive={
            selectedStatus ===
              "ACTIVE" &&
            !hasNoRoleOnly
          }
          onClick={() =>
            applyMetric(
              "ACTIVE",
            )
          }
        />

        <UserKpiCard
          title="No Role Assigned"
          count={
            noRoleQuery.isLoading
              ? "—"
              : getTotal(
                  noRoleQuery.data,
                )
          }
          caption="Needs role-based access"
          Icon={
            ShieldAlert
          }
          color="#ffb900"
          iconColor="text-amber-600 dark:text-amber-400"
          iconBg="bg-amber-500/20"
          isActive={
            hasNoRoleOnly
          }
          onClick={() =>
            applyMetric(
              "ALL",
              true,
            )
          }
        />

        <UserKpiCard
          title="Locked Accounts"
          count={
            lockedQuery.isLoading
              ? "—"
              : getTotal(
                  lockedQuery.data,
                )
          }
          caption="Requires administrator review"
          Icon={
            LockKeyhole
          }
          color="#fb64b6"
          iconColor="text-pink-600 dark:text-pink-400"
          iconBg="bg-pink-500/20"
          isActive={
            selectedStatus ===
              "LOCKED" &&
            !hasNoRoleOnly
          }
          onClick={() =>
            applyMetric(
              "LOCKED",
            )
          }
        />
      </div>

      {/*
       * ======================================================
       * DIRECTORY + INLINE USER SUMMARY
       *
       * No overlay.
       * No fixed drawer.
       * No backdrop.
       *
       * When a row is selected:
       *
       * TABLE | USER SUMMARY
       *
       * exactly like the Salary & Grade page pattern.
       * ======================================================
       */}
      <div
        className={
          selectedUserId
            ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_390px]"
            : "grid grid-cols-1"
        }
      >
        <Card className="min-w-0 overflow-hidden border-border/80 shadow-2xs">
          <CardContent className="p-0">
            {/* DIRECTORY TOOLBAR */}
            <div className="border-b border-border/70 px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex shrink-0 items-center rounded-lg border p-1"
                    style={{
                      backgroundColor:
                        "#F7FAFF",

                      borderColor:
                        "#D8E1F2",
                    }}
                  >
                    <button
                      type="button"
                      className="flex h-8 items-center gap-2 rounded-md bg-white px-3 text-xs font-semibold shadow-sm"
                      style={{
                        color:
                          "#18366F",
                      }}
                    >
                      <Users className="size-3.5" />

                      People
                    </button>

                    {can(
                      "VENDORUSER.MANAGE",
                    ) && (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            "/app/administration/users2/vendors",
                          )
                        }
                        className="flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors"
                        style={{
                          color:
                            "#6F7D99",
                        }}
                      >
                        <Store className="size-3.5" />

                        Vendor users
                      </button>
                    )}
                  </div>

                  <div className="hidden min-w-0 sm:block">
                    <p className="text-sm font-semibold">
                      People Directory
                    </p>

                    <p className="truncate text-xs text-muted-foreground">
                      {totalCount.toLocaleString()}{" "}
                      matching account
                      {totalCount ===
                      1
                        ? ""
                        : "s"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2 sm:flex-row xl:max-w-[620px] xl:justify-end">
                  <Input
                    placeholder="Search name, email or username..."
                    value={
                      searchInput
                    }
                    onChange={(
                      event,
                    ) => {
                      setSearchInput(
                        event.target
                          .value,
                      );

                      setPage(
                        1,
                      );
                    }}
                    startIcon={
                      <Search className="size-4" />
                    }
                    className="h-9 min-w-0 xl:max-w-[300px]"
                  />

                  <Popover>
                    <PopoverTrigger
                      asChild
                    >
                      <Button
                        variant="outline"
                        className="relative h-9 shrink-0 gap-2"
                      >
                        <Filter className="size-4" />

                        Filters

                        {filterCount >
                          0 && (
                          <span
                            className="inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white"
                            style={{
                              backgroundColor:
                                "#18366F",
                            }}
                          >
                            {
                              filterCount
                            }
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>

                    <PopoverContent
                      align="end"
                      className="w-[340px] p-4"
                    >
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-semibold">
                            Filter users
                          </p>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Narrow the directory by status, role or department.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Status
                          </label>

                          <Select
                            value={
                              selectedStatus
                            }
                            onValueChange={(
                              value,
                            ) => {
                              setSelectedStatus(
                                value,
                              );

                              setPage(
                                1,
                              );
                            }}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="ALL">
                                All statuses
                              </SelectItem>

                              <SelectItem value="ACTIVE">
                                Active
                              </SelectItem>

                              <SelectItem value="INVITED">
                                Invited
                              </SelectItem>

                              <SelectItem value="LOCKED">
                                Locked
                              </SelectItem>

                              <SelectItem value="INACTIVE">
                                Inactive
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Role
                          </label>

                          <Select
                            value={
                              selectedRole
                            }
                            onValueChange={(
                              value,
                            ) => {
                              setSelectedRole(
                                value,
                              );

                              setPage(
                                1,
                              );
                            }}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="ALL">
                                All roles
                              </SelectItem>

                              {Object.values(
                                ROLE_DEFINITIONS,
                              )
                                .filter(
                                  (
                                    role,
                                  ) =>
                                    role.category !==
                                    "VENDOR",
                                )
                                .map(
                                  (
                                    role,
                                  ) => (
                                    <SelectItem
                                      key={
                                        role.code
                                      }
                                      value={
                                        role.code
                                      }
                                    >
                                      {
                                        role.name
                                      }
                                    </SelectItem>
                                  ),
                                )}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">
                            Department
                          </label>

                          <OrgUnitPicker
                            value={
                              selectedDepartment
                                ?.orgUnitId ||
                              null
                            }
                            onChange={(
                              unit,
                            ) => {
                              setSelectedDepartment(
                                unit,
                              );

                              setPage(
                                1,
                              );
                            }}
                            filterByType={
                              3
                            }
                            placeholder="Choose department..."
                            className="h-9 w-full"
                          />
                        </div>

                        <label className="flex cursor-pointer items-start gap-2.5 border-t border-border/60 pt-3">
                          <Checkbox
                            checked={
                              hasNoRoleOnly
                            }
                            onCheckedChange={(
                              checked,
                            ) => {
                              setHasNoRoleOnly(
                                Boolean(
                                  checked,
                                ),
                              );

                              setPage(
                                1,
                              );
                            }}
                            className="mt-0.5"
                          />

                          <div>
                            <p className="text-xs font-medium">
                              Only people without a role
                            </p>

                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              Find accounts that still need role-based access.
                            </p>
                          </div>
                        </label>

                        {filterCount >
                          0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={
                              clearFilters
                            }
                            className="w-full gap-2"
                          >
                            <RotateCcw className="size-3.5" />

                            Clear filters
                          </Button>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>

                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      refetch()
                    }
                    disabled={
                      isFetching
                    }
                    className="size-9 shrink-0"
                  >
                    <RefreshCw
                      className={`size-4 ${
                        isFetching
                          ? "animate-spin"
                          : ""
                      }`}
                    />
                  </Button>
                </div>
              </div>

              {/* ACTIVE FILTERS */}
              {hasFilters && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    Active filters
                  </span>

                  {searchInput && (
                    <button
                      type="button"
                      onClick={() =>
                        setSearchInput(
                          "",
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs"
                      style={{
                        borderColor:
                          "#D8E1F2",

                        color:
                          "#18366F",
                      }}
                    >
                      Search:{" "}
                      {
                        searchInput
                      }

                      <X className="size-3" />
                    </button>
                  )}

                  {selectedStatus !==
                    "ALL" && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedStatus(
                          "ALL",
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs"
                      style={{
                        borderColor:
                          "#D8E1F2",

                        color:
                          "#18366F",
                      }}
                    >
                      Status:{" "}
                      {
                        selectedStatus
                      }

                      <X className="size-3" />
                    </button>
                  )}

                  {selectedRole !==
                    "ALL" && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRole(
                          "ALL",
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs"
                      style={{
                        borderColor:
                          "#D8E1F2",

                        color:
                          "#18366F",
                      }}
                    >
                      Role:{" "}
                      {getRoleDisplayName(
                        selectedRole,
                      )}

                      <X className="size-3" />
                    </button>
                  )}

                  {selectedDepartment && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDepartment(
                          null,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs"
                      style={{
                        borderColor:
                          "#D8E1F2",

                        color:
                          "#18366F",
                      }}
                    >
                      Department:{" "}
                      {
                        selectedDepartment.name
                      }

                      <X className="size-3" />
                    </button>
                  )}

                  {hasNoRoleOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        setHasNoRoleOnly(
                          false,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-2.5 py-1 text-xs"
                      style={{
                        borderColor:
                          "#C5D5F5",

                        color:
                          "#18366F",
                      }}
                    >
                      No role assigned

                      <X className="size-3" />
                    </button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={
                      clearFilters
                    }
                    className="h-7 px-2 text-xs"
                  >
                    Clear all
                  </Button>
                </div>
              )}
            </div>

            {/* TABLE */}
            <DataTable
              columns={
                columns
              }
              data={
                users
              }
              keyField="userId"
              loading={
                isLoading
              }
              selectedRowKey={
                selectedUserId
              }
              compact
              onRowClick={
                openUser
              }
              emptyMessage="No people match the current filters."
              manualPagination
              pageIndex={
                page -
                1
              }
              pageCount={
                totalPages
              }
              totalCount={
                totalCount
              }
              pageSize={
                pageSize
              }
              pageSizeOptions={[
                10,
                20,
                50,
                100,
              ]}
              onPageChange={
                setPage
              }
              onPageSizeChange={(
                newSize,
              ) => {
                setPageSize(
                  newSize,
                );

                setPage(
                  1,
                );
              }}
            />
          </CardContent>
        </Card>

        {/* INLINE DETAILS - NOT A DRAWER */}
        {selectedUserId && (
          <div className="min-w-0">
            <UserDetailPanel
              isOpen
              userId={
                selectedUserId
              }
              onClose={
                closeUser
              }
            />
          </div>
        )}
      </div>

      {/* DELETE CONFIRMATION */}
      <AlertDialog
        open={
          Boolean(
            userToDelete,
          )
        }
        onOpenChange={(
          open,
        ) => {
          if (
            !open
          ) {
            setUserToDelete(
              null,
            );
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove user account?
            </AlertDialogTitle>

            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong>
                {
                  userToDelete
                    ?.username
                }
              </strong>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={async () => {
                if (
                  !userToDelete
                ) {
                  return;
                }

                await runAction(
                  () =>
                    deleteMutation.mutateAsync(
                      userToDelete.userId,
                    ),

                  "User removed.",

                  "Failed to remove user",
                );

                if (
                  selectedUserId ===
                  userToDelete.userId
                ) {
                  closeUser();
                }

                setUserToDelete(
                  null,
                );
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