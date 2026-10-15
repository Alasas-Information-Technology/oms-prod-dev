"use client";

import * as React from "react";
import Link from "next/link";

import {
  AlertTriangle,
  ExternalLink,
  Lock,
  Send,
  Unlock,
  X,
} from "lucide-react";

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
} from "@/components/ui/card";

import {
  Skeleton,
} from "@/components/ui/skeleton";

import {
  Switch,
} from "@/components/ui/switch";

import {
  cn,
} from "@/components/ui/utils";

import {
  RoleChip,
} from "@/components/users2/RoleChip";

import {
  UserAvatar,
} from "@/components/users2/UserAvatar";

import {
  computeUserStatus,
  UserStatusBadge,
} from "@/components/users2/UserStatusBadge";

import {
  useDeactivateUser,
  useEffectivePermissions,
  useInviteUser,
  useReactivateUser,
  useUnlockUser,
  useUserDetail,
  useUserRoles,
  useUserScopes,
} from "@/hooks/useAuthorization";

import {
  usePermission,
} from "@/hooks/usePermission";

import {
  getPlainErrorMessage,
} from "@/lib/constants/user-admin.constants";

import type {
  IUserRoleAssignmentDto,
  IUserScopeAssignmentDto,
} from "@/lib/types/authorization.types";

import {
  formatDistanceToNow,
} from "date-fns";

import {
  toast,
} from "sonner";

export interface UserDetailPanelProps {
  userId?: string | null;
  isOpen?: boolean;
  onClose: () => void;
  className?: string;
}

interface DetailItemProps {
  label: string;
  value?: React.ReactNode;
}

function DetailItem({
  label,
  value,
}: DetailItemProps) {
  return (
    <div className="min-w-0">
      <span className="block text-[10px] font-semibold uppercase tracking-[0.09em] text-muted-foreground">
        {label}
      </span>

      <div className="mt-1 break-words text-xs font-semibold leading-5 text-foreground">
        {value || "—"}
      </div>
    </div>
  );
}

interface SummaryRowProps {
  label: string;
  children: React.ReactNode;
}

function SummaryRow({
  label,
  children,
}: SummaryRowProps) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 border-b border-border/50 py-2.5 last:border-b-0">
      <span className="shrink-0 text-xs font-medium text-muted-foreground">
        {label}
      </span>

      <div className="min-w-0 text-right text-xs font-semibold text-foreground">
        {children}
      </div>
    </div>
  );
}

export function UserDetailPanel({
  userId,
  isOpen = true,
  onClose,
  className,
}: UserDetailPanelProps) {
  const {
    can,
  } =
    usePermission();

  const safeUserId =
    userId ||
    "";

  const [
    showDeactivateConfirm,
    setShowDeactivateConfirm,
  ] =
    React.useState(
      false,
    );

  /*
   * Same Escape-to-close behaviour,
   * but this is NOT an overlay/drawer.
   */
  React.useEffect(
    () => {
      if (
        !isOpen
      ) {
        return;
      }

      const handleKeyDown =
        (
          event:
            KeyboardEvent,
        ) => {
          if (
            event.key ===
            "Escape"
          ) {
            onClose();
          }
        };

      window.addEventListener(
        "keydown",
        handleKeyDown,
      );

      return () => {
        window.removeEventListener(
          "keydown",
          handleKeyDown,
        );
      };
    },
    [
      isOpen,
      onClose,
    ],
  );

  const {
    data:
      user,

    isLoading:
      isUserLoading,

    refetch:
      refetchUser,
  } =
    useUserDetail(
      safeUserId,
    );

  const {
    data:
      serverRolesData,
  } =
    useUserRoles(
      safeUserId,
    );

  const {
    data:
      serverScopesData,
  } =
    useUserScopes(
      safeUserId,
    );

  const {
    data:
      effectivePermissions,
  } =
    useEffectivePermissions(
      safeUserId,
    );

  const deactivateMutation =
    useDeactivateUser();

  const reactivateMutation =
    useReactivateUser();

  const unlockMutation =
    useUnlockUser();

  const inviteMutation =
    useInviteUser();

  if (
    !userId ||
    !isOpen
  ) {
    return null;
  }

  const serverRoles:
    IUserRoleAssignmentDto[] =
    Array.isArray(
      serverRolesData,
    )
      ? serverRolesData
      : Array.isArray(
            (
              serverRolesData as any
            )?.data,
          )
        ? (
            serverRolesData as any
          ).data
        : [];

  const serverScopes:
    IUserScopeAssignmentDto[] =
    Array.isArray(
      serverScopesData,
    )
      ? serverScopesData
      : Array.isArray(
            (
              serverScopesData as any
            )?.data,
          )
        ? (
            serverScopesData as any
          ).data
        : [];

  const displayName =
    user
      ? user.profile
          ?.displayName ||
        `${
          user.profile
            ?.firstName ||
          ""
        } ${
          user.profile
            ?.lastName ||
          ""
        }`.trim() ||
        user.username
      : "User";

  const userStatus =
    user
      ? computeUserStatus(
          user,
        )
      : "ACTIVE";

  const isActive =
    Boolean(
      user?.isActive,
    );

  const isLocked =
    userStatus ===
    "LOCKED";

  const isInvited =
    userStatus ===
    "INVITED";

  const activeRoles =
    serverRoles.filter(
      (
        role,
      ) =>
        role.isActive !==
        false,
    );

  const primaryRoleCode =
    activeRoles[0]
      ?.roleCode ||
    user?.roles?.[0];

  const activeRolesCount =
    activeRoles.length ||
    (
      user?.roles?.length ||
      0
    );

  const activeScopes =
    serverScopes.filter(
      (
        scope,
      ) =>
        scope.isActive !==
        false,
    );

  const primaryScope =
    activeScopes[0];

  const scopeLabel =
    primaryScope
      ? primaryScope
          .orgUnitName ||
        (
          primaryScope as any
        ).scopeName ||
        primaryScope
          .scopeCode ||
        "Assigned scope"
      : "Self only";

  const permissionCount =
    Array.isArray(
      (
        effectivePermissions as any
      )?.permissions,
    )
      ? (
          effectivePermissions as any
        ).permissions
          .length
      : Array.isArray(
            (
              effectivePermissions as any
            )?.data,
          )
        ? (
            effectivePermissions as any
          ).data.length
        : Array.isArray(
              effectivePermissions,
            )
          ? effectivePermissions.length
          : 0;

  const lastActivity =
    user?.updatedAt
      ? formatDistanceToNow(
          new Date(
            user.updatedAt,
          ),
          {
            addSuffix:
              true,
          },
        )
      : "Never";

  const accountCreated =
    user?.createdAt
      ? formatDistanceToNow(
          new Date(
            user.createdAt,
          ),
          {
            addSuffix:
              true,
          },
        )
      : "—";

  const canManageActive =
    can(
      "USER.DEACTIVATE",
    ) ||
    can(
      "USER.REACTIVATE",
    );

  const canUnlock =
    can(
      "USER.UNLOCK",
    );

  const canInvite =
    can(
      "USER.INVITE",
    );

  const handleToggleAccess =
    async (
      checked:
        boolean,
    ) => {
      if (
        !user
      ) {
        return;
      }

      if (
        !checked
      ) {
        setShowDeactivateConfirm(
          true,
        );

        return;
      }

      try {
        await reactivateMutation.mutateAsync(
          safeUserId,
        );

        toast.success(
          `Access restored for ${displayName}.`,
        );

        await refetchUser();
      } catch (
        err: any
      ) {
        const errorCode =
          err?.response
            ?.data
            ?.code ||
          err?.code;

        toast.error(
          getPlainErrorMessage(
            errorCode,
            err?.response
              ?.data
              ?.message ||
              err?.message,
          ),
        );
      }
    };

  const handleConfirmDeactivate =
    async () => {
      if (
        !user
      ) {
        return;
      }

      try {
        setShowDeactivateConfirm(
          false,
        );

        await deactivateMutation.mutateAsync(
          safeUserId,
        );

        toast.success(
          `Access turned off for ${displayName}.`,
        );

        await refetchUser();
      } catch (
        err: any
      ) {
        const errorCode =
          err?.response
            ?.data
            ?.code ||
          err?.code;

        toast.error(
          getPlainErrorMessage(
            errorCode,
            err?.response
              ?.data
              ?.message ||
              err?.message,
          ),
        );
      }
    };

  const handleUnlock =
    async () => {
      try {
        await unlockMutation.mutateAsync(
          safeUserId,
        );

        toast.success(
          `Account unlocked for ${displayName}.`,
        );

        await refetchUser();
      } catch (
        err: any
      ) {
        const errorCode =
          err?.response
            ?.data
            ?.code ||
          err?.code;

        toast.error(
          getPlainErrorMessage(
            errorCode,
            err?.response
              ?.data
              ?.message ||
              err?.message,
          ),
        );
      }
    };

  const handleResendInvite =
    async () => {
      if (
        !user
      ) {
        return;
      }

      try {
        await inviteMutation.mutateAsync(
          {
            id:
              safeUserId,

            resend:
              true,
          },
        );

        toast.success(
          `Invitation re-sent to ${user.email}.`,
        );

        await refetchUser();
      } catch (
        err: any
      ) {
        const errorCode =
          err?.response
            ?.data
            ?.code ||
          err?.code;

        toast.error(
          getPlainErrorMessage(
            errorCode,
            err?.response
              ?.data
              ?.message ||
              err?.message,
          ),
        );
      }
    };

  return (
    <>
      <Card
        role="complementary"
        aria-label={`User Summary: ${displayName}`}
        className={cn(
          "sticky top-4 overflow-hidden rounded-lg border border-border/80 bg-card shadow-2xs",
          "animate-in fade-in-50 duration-200",
          className,
        )}
      >
        {/* =====================================================
            PROFILE HEADER
            ===================================================== */}
        <div className="border-b border-border/70 p-4">
          {isUserLoading ||
          !user ? (
            <div className="flex items-center gap-3">
              <Skeleton className="size-12 shrink-0 rounded-lg" />

              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-36" />

                <Skeleton className="h-3 w-44" />

                <Skeleton className="h-5 w-24" />
              </div>

              <Skeleton className="size-7 rounded-md" />
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <UserAvatar
                name={
                  displayName
                }
                username={
                  user.username
                }
                email={
                  user.email
                }
                size={
                  56
                }
                className="shrink-0"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-bold text-foreground">
                    {
                      displayName
                    }
                  </h2>

                  <UserStatusBadge
                    user={
                      user
                    }
                    showIcon={
                      false
                    }
                    showDot
                  />
                </div>

                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {
                    user.email
                  }
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {primaryRoleCode ? (
                    <RoleChip
                      roleCode={
                        primaryRoleCode
                      }
                    />
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">
                      No role assigned
                    </span>
                  )}

                  {activeRolesCount >
                    1 && (
                    <span className="text-[11px] font-medium text-muted-foreground">
                      +
                      {activeRolesCount -
                        1}{" "}
                      more
                    </span>
                  )}
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={
                  onClose
                }
                className="size-7 shrink-0 rounded-md text-muted-foreground"
                aria-label="Close user summary"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          )}
        </div>

        {isUserLoading ||
        !user ? (
          <div className="space-y-4 p-4">
            <Skeleton className="h-36 w-full rounded-lg" />

            <Skeleton className="h-40 w-full rounded-lg" />

            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        ) : (
          <div className="space-y-4 p-4">
            {/* =================================================
                USER DETAILS
                ================================================= */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                User Details
              </h3>

              <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-lg border border-border/80 bg-surface-2/40 p-3.5">
                <DetailItem
                  label="Employee ID"
                  value={
                    user.profile
                      ?.employeeId ||
                    "—"
                  }
                />

                <DetailItem
                  label="Department"
                  value={
                    user.profile
                      ?.departmentName ||
                    "—"
                  }
                />

                <DetailItem
                  label="Username"
                  value={
                    `@${user.username}`
                  }
                />

                <DetailItem
                  label="Job Title"
                  value={
                    user.profile
                      ?.jobTitle ||
                    "—"
                  }
                />

                <DetailItem
                  label="Email"
                  value={
                    user.email
                  }
                />

                <DetailItem
                  label="User Type"
                  value={
                    user.userType ===
                    "VENDOR"
                      ? "Vendor"
                      : "Internal Staff"
                  }
                />
              </div>
            </section>

            {/* =================================================
                EXCEPTIONAL STATES
                Only shown when relevant.
                ================================================= */}
            {isLocked &&
              canUnlock && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Lock className="size-4 shrink-0 text-red-600" />

                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-red-800">
                          Account is locked
                        </p>

                        <p className="mt-0.5 text-[11px] text-red-700">
                          {
                            user.failedLoginCount ||
                            0
                          }{" "}
                          failed login attempts
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={
                        handleUnlock
                      }
                      disabled={
                        unlockMutation.isPending
                      }
                      className="h-7 shrink-0 gap-1.5 border-red-200 bg-white px-2.5 text-[11px] text-red-700"
                    >
                      <Unlock className="size-3" />

                      Unlock
                    </Button>
                  </div>
                </div>
              )}

            {isInvited &&
              canInvite && (
                <div
                  className="rounded-lg border p-3"
                  style={{
                    backgroundColor:
                      "#F5F8FF",

                    borderColor:
                      "#B9C9F0",
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className="text-xs font-semibold"
                        style={{
                          color:
                            "#18366F",
                        }}
                      >
                        Invitation pending
                      </p>

                      <p
                        className="mt-0.5 text-[11px]"
                        style={{
                          color:
                            "#52617D",
                        }}
                      >
                        Account created{" "}
                        {
                          accountCreated
                        }
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={
                        handleResendInvite
                      }
                      disabled={
                        inviteMutation.isPending
                      }
                      className="h-7 shrink-0 gap-1.5 px-2.5 text-[11px]"
                    >
                      <Send className="size-3" />

                      Resend
                    </Button>
                  </div>
                </div>
              )}

            {/* =================================================
                ACCESS
                ================================================= */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Access
              </h3>

              <div className="rounded-lg border border-border/80 bg-surface-2/40 px-3.5">
                <SummaryRow label="Roles">
                  {activeRolesCount >
                  0
                    ? activeRolesCount
                    : "None"}
                </SummaryRow>

                <SummaryRow label="Scope">
                  <span className="block max-w-[190px] truncate">
                    {
                      scopeLabel
                    }
                  </span>
                </SummaryRow>

                <SummaryRow label="Permissions">
                  {
                    permissionCount
                  }
                </SummaryRow>

                <SummaryRow label="Account Access">
                  {canManageActive ? (
                    <div className="flex items-center justify-end gap-2">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          isActive
                            ? "bg-emerald-500 shadow-[0_0_7px_2px_rgba(16,185,129,0.45)]"
                            : "bg-red-500 shadow-[0_0_7px_2px_rgba(239,68,68,0.40)]",
                        )}
                      />

                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em]">
                        {isActive
                          ? "Active"
                          : "Inactive"}
                      </span>

                      <Switch
                        checked={
                          isActive
                        }
                        onCheckedChange={
                          handleToggleAccess
                        }
                        disabled={
                          deactivateMutation.isPending ||
                          reactivateMutation.isPending
                        }
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-2">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          isActive
                            ? "bg-emerald-500"
                            : "bg-red-500",
                        )}
                      />

                      <span className="text-[11px] font-semibold uppercase">
                        {isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </div>
                  )}
                </SummaryRow>
              </div>
            </section>

            {/* =================================================
                SECURITY / ACCOUNT
                ================================================= */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Account
              </h3>

              <div className="rounded-lg border border-border/80 bg-surface-2/40 px-3.5">
                <SummaryRow label="Status">
                  <UserStatusBadge
                    user={
                      user
                    }
                    showIcon={
                      false
                    }
                    showDot
                  />
                </SummaryRow>

                <SummaryRow label="Failed Attempts">
                  {
                    user.failedLoginCount ||
                    0
                  }
                </SummaryRow>

                <SummaryRow label="Last Activity">
                  {
                    lastActivity
                  }
                </SummaryRow>

                <SummaryRow label="Created">
                  {
                    accountCreated
                  }
                </SummaryRow>
              </div>
            </section>
          </div>
        )}

        {/* =====================================================
            FOOTER
            ===================================================== */}
        {!isUserLoading &&
          user && (
            <div className="border-t border-border/70 p-4">
              <Button
                asChild
                className="w-full gap-2"
              >
                <Link
                  href={`/app/administration/users2/${safeUserId}?tab=overview`}
                >
                  View Full Details

                  <ExternalLink className="size-3.5" />
                </Link>
              </Button>
            </div>
          )}
      </Card>

      {/* =====================================================
          DEACTIVATE CONFIRMATION
          ===================================================== */}
      <AlertDialog
        open={
          showDeactivateConfirm
        }
        onOpenChange={
          setShowDeactivateConfirm
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-red-600" />

              Turn off access for{" "}
              {
                displayName
              }
              ?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This user will no longer be able to access OMS until their account is reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmDeactivate
              }
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Turn off access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}