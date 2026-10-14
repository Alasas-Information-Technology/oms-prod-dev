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
import { toast } from "sonner";

import {
  ColumnDef,
  DataTable,
} from "@/components/shared/DataTable";
import { OrgUnitPicker } from "@/components/organization/OrgUnitPicker";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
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
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import {
  RoleChip,
  UserAvatar,
  UserDetailPanel,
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

import {
  OrgUnitSummaryDto,
} from "@/lib/types/organization.types";

type MetricTone =
  | "blue"
  | "green"
  | "amber"
  | "rose";

type PreviewStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "LOCKED"
  | "INVITED";

interface MetricStyle {
  border: string;
  iconBackground: string;
  iconBorder: string;
  iconColor: string;
  accent: string;
  glow: string;
}

const METRIC_TONES: Record<
  MetricTone,
  MetricStyle
> = {
  blue: {
    border: "#B9C9F0",
    iconBackground: "#E8EFFF",
    iconBorder: "#9DB3EA",
    iconColor: "#6685D5",
    accent: "#6685D5",
    glow:
      "rgba(102,133,213,0.20)",
  },

  green: {
    border: "#B9E4D3",
    iconBackground: "#E2F8EF",
    iconBorder: "#92D5BA",
    iconColor: "#1BA977",
    accent: "#1BA977",
    glow:
      "rgba(27,169,119,0.18)",
  },

  amber: {
    border: "#EAD6A0",
    iconBackground: "#FFF3D4",
    iconBorder: "#E4C46C",
    iconColor: "#C58A14",
    accent: "#C58A14",
    glow:
      "rgba(197,138,20,0.18)",
  },

  rose: {
    border: "#EAC4C4",
    iconBackground: "#FCE7E7",
    iconBorder: "#E2AAAA",
    iconColor: "#D77C7C",
    accent: "#D77C7C",
    glow:
      "rgba(215,124,124,0.18)",
  },
};

/*
  TEMPORARY USERS 2 STATUS PREVIEW

  This affects ONLY what is displayed in the Status column.

  It does NOT:
  - update the database
  - update the API
  - change the user's actual isActive value
  - change three-dot action behaviour

  Remove this helper later when you want to display only real statuses.
*/
const STATUS_PREVIEW_PATTERN: PreviewStatus[] = [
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
  index: number,
): PreviewStatus {
  return STATUS_PREVIEW_PATTERN[
    index %
      STATUS_PREVIEW_PATTERN.length
  ];
}

function getItems(
  data: unknown,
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
      value?.data?.items,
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
  data: unknown,
  fallback = 0,
): number {
  const value =
    data as any;

  return Number(
    value?.meta?.total ??
      value?.data?.meta
        ?.total ??
      value?.data?.total ??
      value?.total ??
      fallback,
  );
}

interface MetricCardProps {
  label: string;
  value: number;
  helper: string;
  icon: React.ReactNode;
  tone: MetricTone;
  active?: boolean;
  loading?: boolean;
  onClick: () => void;
}

function MetricCard({
  label,
  value,
  helper,
  icon,
  tone,
  active = false,
  loading = false,
  onClick,
}: MetricCardProps) {
  const styles =
    METRIC_TONES[
      tone
    ];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative min-h-[118px] overflow-hidden rounded-xl bg-white text-left transition-all duration-200 hover:-translate-y-0.5"
      style={{
        border: `1px solid ${
          active
            ? styles.accent
            : styles.border
        }`,

        boxShadow: active
          ? `0 0 0 1px ${styles.accent}, 0 8px 22px ${styles.glow}`
          : "0 2px 8px rgba(24,54,111,0.07)",
      }}
    >
      <div className="flex h-full items-start justify-between gap-4 p-4">
        <div className="min-w-0">
          <p
            className="text-[11px] font-bold uppercase tracking-[0.12em]"
            style={{
              color:
                "#75819A",
            }}
          >
            {label}
          </p>

          <div className="mt-2 flex min-h-8 items-center">
            {loading ? (
              <div
                className="h-7 w-14 animate-pulse rounded-md"
                style={{
                  backgroundColor:
                    "#E9EDF5",
                }}
              />
            ) : (
              <span
                className="text-2xl font-bold tracking-tight"
                style={{
                  color:
                    "#102A5C",
                }}
              >
                {value.toLocaleString()}
              </span>
            )}
          </div>

          <p
            className="mt-1 text-xs"
            style={{
              color:
                "#75819A",
            }}
          >
            {helper}
          </p>
        </div>

        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105"
          style={{
            backgroundColor:
              styles.iconBackground,

            borderColor:
              styles.iconBorder,

            color:
              styles.iconColor,

            boxShadow: `0 5px 14px ${styles.glow}`,
          }}
        >
          {icon}
        </div>
      </div>

      <div
        className="absolute inset-x-0 bottom-0 h-[3px]"
        style={{
          backgroundColor:
            styles.accent,
        }}
      />
    </button>
  );
}

function PeopleListPageContent() {
  const router =
    useRouter();

  const pathname =
    usePathname();

  const searchParams =
    useSearchParams();

  const { can } =
    usePermission();

  const selectedUserId =
    searchParams.get(
      "selected",
    );

  const [
    searchInput,
    setSearchInput,
  ] =
    React.useState("");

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
      userId: string;
      username: string;
    } | null>(
      null,
    );

  const {
    data: usersData,
    isLoading,
    isFetching,
    refetch,
  } = useUsers({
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
      page: 1,
      pageSize: 1,

      userType:
        UserType.INTERNAL,
    });

  const activeQuery =
    useUsers({
      page: 1,
      pageSize: 1,

      userType:
        UserType.INTERNAL,

      status:
        "ACTIVE",
    });

  const noRoleQuery =
    useUsers({
      page: 1,
      pageSize: 1,

      userType:
        UserType.INTERNAL,

      hasNoRole:
        true,
    });

  const lockedQuery =
    useUsers({
      page: 1,
      pageSize: 1,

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
      [usersData],
    );

  const totalCount =
    getTotal(
      usersData,
      users.length,
    );

  const totalPages =
    (usersData as any)
      ?.meta
      ?.totalPages ??
    (usersData as any)
      ?.data?.meta
      ?.totalPages ??
    (usersData as any)
      ?.data
      ?.totalPages ??
    (usersData as any)
      ?.totalPages ??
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

      setPage(1);
    };

  const applyMetric = (
    status: string,
    noRole = false,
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

    setPage(1);
  };

  const openUser = (
    user:
      UserSummaryDto,
  ) => {
    if (
      typeof window !==
        "undefined" &&
      window.innerWidth <
        1024
    ) {
      router.push(
        `/app/administration/users2/${user.userId}?tab=overview`,
      );

      return;
    }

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
      );
    };

  const runAction =
    async (
      action: () => Promise<unknown>,
      successMessage: string,
      fallbackError: string,
    ) => {
      try {
        await action();

        toast.success(
          successMessage,
        );
      } catch (err: any) {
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
    (selectedStatus !==
    "ALL"
      ? 1
      : 0) +
    (selectedRole !==
    "ALL"
      ? 1
      : 0) +
    (selectedDepartment
      ? 1
      : 0) +
    (hasNoRoleOnly
      ? 1
      : 0);

  const hasFilters =
    Boolean(
      searchInput ||
        filterCount >
          0,
    );

  const columns: ColumnDef<UserSummaryDto>[] =
    [
      {
        key: "user",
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
            <div className="flex min-w-[220px] items-center gap-3">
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
          "130px",

        render: (
          _,
          row,
        ) => {
          const employeeId =
            row.employeeId ||
            row.profile
              ?.employeeId;

          return employeeId ? (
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
          ) : (
            <span className="text-xs text-muted-foreground">
              —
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
                className="inline-flex min-h-[30px] items-center gap-2 rounded-full border px-3 text-xs font-semibold"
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
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor:
                      "#6685D5",
                  }}
                />

                No role assigned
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
                  className="inline-flex min-h-[28px] items-center rounded-full border px-2 text-[11px] font-semibold"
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
          "150px",

        render: (
          _,
          row,
        ) => {
          const date =
            row.updatedAt ||
            row.createdAt;

          if (!date) {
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
          "150px",

        render: (
          _,
          row,
        ) => {
          /*
            IMPORTANT:
            Preview status is based on the row's
            position in the current result set.

            This is DISPLAY ONLY.
          */
          const rowIndex =
            users.findIndex(
              (user) =>
                user.userId ===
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

        header: "",

        width:
          "64px",

        align:
          "right",

        render: (
          _,
          row,
        ) => {
          /*
            IMPORTANT:
            Actions still use the REAL backend status.
          */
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
                        className="gap-2 text-rose-600 focus:text-rose-600"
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total people"
          value={getTotal(
            totalQuery.data,
            totalCount,
          )}
          helper="Internal user accounts"
          icon={
            <Users className="size-5" />
          }
          tone="blue"
          active={
            selectedStatus ===
              "ALL" &&
            !hasNoRoleOnly
          }
          loading={
            totalQuery.isLoading
          }
          onClick={() =>
            applyMetric(
              "ALL",
            )
          }
        />

        <MetricCard
          label="Active"
          value={getTotal(
            activeQuery.data,
          )}
          helper="Can currently access OMS"
          icon={
            <CheckCircle2 className="size-5" />
          }
          tone="green"
          active={
            selectedStatus ===
              "ACTIVE" &&
            !hasNoRoleOnly
          }
          loading={
            activeQuery.isLoading
          }
          onClick={() =>
            applyMetric(
              "ACTIVE",
            )
          }
        />

        <MetricCard
          label="No role assigned"
          value={getTotal(
            noRoleQuery.data,
          )}
          helper="Needs role-based access"
          icon={
            <ShieldAlert className="size-5" />
          }
          tone="amber"
          active={
            hasNoRoleOnly
          }
          loading={
            noRoleQuery.isLoading
          }
          onClick={() =>
            applyMetric(
              "ALL",
              true,
            )
          }
        />

        <MetricCard
          label="Locked accounts"
          value={getTotal(
            lockedQuery.data,
          )}
          helper="Requires administrator review"
          icon={
            <LockKeyhole className="size-5" />
          }
          tone="rose"
          active={
            selectedStatus ===
              "LOCKED" &&
            !hasNoRoleOnly
          }
          loading={
            lockedQuery.isLoading
          }
          onClick={() =>
            applyMetric(
              "LOCKED",
            )
          }
        />
      </div>

      <Card className="overflow-hidden border-border/80 shadow-2xs">
        <CardContent className="p-0">
          <div className="border-b border-border/70 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="flex items-center rounded-lg border p-1"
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

                <div className="hidden sm:block">
                  <p className="text-sm font-semibold">
                    People Directory
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {totalCount.toLocaleString()}{" "}
                    matching account
                    {totalCount ===
                    1
                      ? ""
                      : "s"}
                  </p>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2 sm:flex-row xl:max-w-[760px] xl:justify-end">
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
                  className="h-9 xl:max-w-[360px]"
                />

                <Popover>
                  <PopoverTrigger
                    asChild
                  >
                    <Button
                      variant="outline"
                      className="relative h-9 gap-2"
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
                            selectedDepartment?.orgUnitId ||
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
                  className="size-9"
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
              page - 1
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

      <UserDetailPanel
        isOpen={
          Boolean(
            selectedUserId,
          )
        }
        userId={
          selectedUserId
        }
        onClose={
          closeUser
        }
      />

      <AlertDialog
        open={
          Boolean(
            userToDelete,
          )
        }
        onOpenChange={(
          open,
        ) =>
          !open &&
          setUserToDelete(
            null,
          )
        }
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
                  userToDelete?.username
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