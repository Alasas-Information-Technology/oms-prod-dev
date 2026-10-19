"use client";

import * as React from "react";
import Link from "next/link";

import {
  AlertTriangle,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Hash,
  Lock,
  Mail,
  Send,
  Shield,
  ShieldCheck,
  Unlock,
  Users,
  X,
} from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

  const [copied, setCopied] = React.useState(false);

  const handleCopyUserId = () => {
    if (!safeUserId) return;
    navigator.clipboard.writeText(safeUserId);
    setCopied(true);
    toast.success("User ID copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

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

  const userStatusStyles = {
    ACTIVE: {
      dot: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]",
      badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
      label: "Active Account",
    },
    LOCKED: {
      dot: "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]",
      badge: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30",
      label: "Account Locked",
    },
    INVITED: {
      dot: "bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.8)]",
      badge: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30",
      label: "Invitation Pending",
    },
    INACTIVE: {
      dot: "bg-muted-foreground",
      badge: "bg-muted text-muted-foreground border-border/80",
      label: "Deactivated",
    },
  }[userStatus] || {
    dot: "bg-emerald-500",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    label: "Active Account",
  };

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
      <TooltipProvider delayDuration={150}>
        <aside
        role="complementary"
        aria-label={`User Summary: ${displayName}`}
        className={cn(
          "bg-card shadow-xs flex flex-col h-full overflow-hidden text-foreground text-sm",
          "animate-in fade-in-50 duration-200",
          className,
        )}
      >
        {/* ── 1. HEADER: Action summary, User Hero Strip, Status & Role Row ── */}
        <div className="shadow-xs p-4 pb-3.5 bg-gradient-to-b from-card via-card/95 to-muted/20 border-b border-border/75 shrink-0">
          {/* Top Bar: Eyebrow + Utility Action Cluster */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary ring-4 ring-primary/15 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground/90">
                User Summary
              </span>
            </div>

            {/* Quick Action Tools with popping colors */}
            <div className="flex items-center gap-1.5">
              {/* Copy user ID button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleCopyUserId}
                    className={cn(
                      "group inline-flex items-center justify-center size-6 rounded-full border text-xs font-semibold transition-all duration-150 shadow-xs cursor-pointer hover:scale-105 active:scale-95",
                      copied
                        ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shadow-emerald-500/30"
                        : "border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 hover:border-emerald-500/60 shadow-emerald-500/10"
                    )}
                    aria-label="Copy user ID"
                  >
                    {copied ? (
                      <Check className="size-3.5 text-emerald-600 dark:text-emerald-300 stroke-[2.5] drop-shadow-[0_0_6px_rgba(16,185,129,0.7)] animate-in zoom-in-75 duration-150" />
                    ) : (
                      <Copy className="size-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.2] drop-shadow-[0_0_4px_rgba(16,185,129,0.5)] group-hover:drop-shadow-[0_0_6px_rgba(16,185,129,0.85)] transition-all duration-150" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {copied ? "Copied to clipboard!" : `Click to copy ID`}
                </TooltipContent>
              </Tooltip>

              {/* Open Full User Detail */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`/app/administration/users/${safeUserId}?tab=overview`}
                    className="group inline-flex items-center justify-center size-6 rounded-full border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 hover:border-amber-500/60 text-amber-600 dark:text-amber-400 transition-all duration-150 shadow-xs shadow-amber-500/10 hover:shadow-amber-500/25 hover:scale-105 active:scale-95 cursor-pointer"
                    aria-label="Open full user profile"
                  >
                    <ExternalLink className="size-3.5 text-amber-600 dark:text-amber-400 stroke-[2.2] drop-shadow-[0_0_4px_rgba(245,158,11,0.5)] group-hover:drop-shadow-[0_0_6px_rgba(245,158,11,0.85)] transition-all duration-150" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  Open full profile
                </TooltipContent>
              </Tooltip>

              {/* Close button */}
              {onClose && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={onClose}
                      className="group inline-flex items-center justify-center size-6 rounded-full border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 hover:border-rose-500/60 text-rose-600 dark:text-rose-400 transition-all duration-150 shadow-xs shadow-rose-500/10 hover:shadow-rose-500/25 hover:scale-105 active:scale-95 cursor-pointer"
                      aria-label="Close user summary"
                    >
                      <X className="size-3.5 text-rose-600 dark:text-rose-400 stroke-[2.2] drop-shadow-[0_0_4px_rgba(244,63,94,0.5)] group-hover:drop-shadow-[0_0_6px_rgba(244,63,94,0.85)] transition-all duration-150" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    Close summary
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>

          {/* User Hero Strip: Name, Avatar & Metadata */}
          {isUserLoading || !user ? (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full shrink-0" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border/60">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-28 rounded-md" />
              </div>
            </div>
          ) : (
            <>
              {/* User Identity & Info Strip */}
              <div className="mt-3 flex items-start gap-3">
                <UserAvatar
                  name={displayName}
                  username={user.username}
                  email={user.email}
                  size={40}
                  className="shrink-0 ring-2 ring-primary/20 shadow-xs"
                />

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight leading-snug truncate">
                      {displayName}
                    </h2>
                    <span className="font-mono text-[11px] font-medium text-muted-foreground/80 shrink-0">
                      @{user.username}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    {user.profile?.departmentName && (
                      <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                        <Building2 className="size-3.5 text-muted-foreground/70 shrink-0" />
                        <span className="truncate max-w-[150px]">
                          {user.profile.departmentName}
                        </span>
                      </span>
                    )}

                    {user.profile?.departmentName && user.email && (
                      <span className="text-muted-foreground/40 select-none">·</span>
                    )}

                    {user.email && (
                      <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                        <Mail className="size-3 text-muted-foreground/70 shrink-0" />
                        <span className="truncate">{user.email}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status and Role Governance Row (Matches Requisition's Status & Stage Row) */}
              <div className="mt-3.5 flex items-center justify-between gap-3 pt-3 border-t border-border/60">
                <div
                  className={cn(
                    "inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-2xs tracking-tight transition-all",
                    userStatusStyles.badge
                  )}
                >
                  <span className="relative flex size-2 shrink-0 items-center justify-center">
                    <span className={cn("size-2 rounded-full", userStatusStyles.dot)} />
                  </span>
                  <span>{userStatusStyles.label}</span>
                </div>

                {primaryRoleCode ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <RoleChip roleCode={primaryRoleCode} />
                    {activeRolesCount > 1 && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-[10px] font-bold text-muted-foreground bg-muted/80 px-1.5 py-0.5 rounded-full border border-border/60 cursor-default">
                            +{activeRolesCount - 1}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          {activeRolesCount - 1} additional role{activeRolesCount > 2 ? "s" : ""}
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground">
                    No role assigned
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── 2. SCROLLABLE BODY ── */}
        {isUserLoading || !user ? (
          <div className="p-3.5 space-y-3 flex-1 overflow-y-auto">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        ) : (
          <div className="p-3.5 space-y-3 flex-1 overflow-y-auto">
            {/* Exceptional alerts: Locked or Invited */}
            {isLocked && canUnlock && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 flex items-center justify-between gap-3 animate-in fade-in duration-200">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-7 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
                    <Lock className="size-3.5 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                      Account is locked
                    </p>
                    <p className="text-[11px] text-red-600/80 dark:text-red-400/80 truncate">
                      {user.failedLoginCount || 0} failed login attempts
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleUnlock}
                  disabled={unlockMutation.isPending}
                  className="h-7 shrink-0 gap-1 border-red-500/30 bg-card hover:bg-red-500/10 text-xs text-red-600 dark:text-red-400 font-medium px-2.5 cursor-pointer"
                >
                  <Unlock className="size-3" />
                  Unlock
                </Button>
              </div>
            )}

            {isInvited && canInvite && (
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-2.5 flex items-center justify-between gap-3 animate-in fade-in duration-200">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-7 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Send className="size-3.5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Invitation pending
                    </p>
                    <p className="text-[11px] text-blue-600/80 dark:text-blue-400/80 truncate">
                      Account created {accountCreated}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResendInvite}
                  disabled={inviteMutation.isPending}
                  className="h-7 shrink-0 gap-1 border-blue-500/30 bg-card hover:bg-blue-500/10 text-xs text-blue-600 dark:text-blue-400 font-medium px-2.5 cursor-pointer"
                >
                  <Send className="size-3" />
                  Resend
                </Button>
              </div>
            )}

            {/* ── Section 1: Organization & Job Profile ── */}
            <section className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Building2 className="size-3.5 text-muted-foreground/80" />
                <span>Organization & Job</span>
              </div>

              <div className="rounded-lg border border-border/75 bg-muted/15 p-2.5 divide-y divide-border/50 text-xs">
                <div className="flex items-center justify-between py-1.5 first:pt-0">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Hash className="size-3 text-muted-foreground/70" />
                    Employee ID
                  </span>
                  <span className="font-mono text-xs font-semibold text-foreground bg-background/80 px-2 py-0.5 rounded border border-border/50">
                    {user.profile?.employeeId || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Building2 className="size-3 text-muted-foreground/70" />
                    Department
                  </span>
                  <span className="font-semibold text-foreground text-right truncate max-w-[200px]">
                    {user.profile?.departmentName || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Briefcase className="size-3 text-muted-foreground/70" />
                    Job Title
                  </span>
                  <span className="font-semibold text-foreground text-right truncate max-w-[200px]">
                    {user.profile?.jobTitle || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 last:pb-0">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Users className="size-3 text-muted-foreground/70" />
                    User Type
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-semibold px-2 py-0.5 rounded-full border",
                      user.userType === "VENDOR"
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
                        : "bg-primary/10 border-primary/20 text-primary"
                    )}
                  >
                    {user.userType === "VENDOR" ? "Vendor Partner" : "Internal Staff"}
                  </span>
                </div>
              </div>
            </section>

            {/* ── Section 2: Access & Governance ── */}
            <section className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-muted-foreground/80" />
                  <span>Access & Governance</span>
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {permissionCount} permissions
                </span>
              </div>

              <div className="rounded-lg border border-border/75 bg-muted/15 p-2.5 divide-y divide-border/50 text-xs">
                {/* Account Enabled Switch */}
                <div className="flex items-center justify-between py-1.5 first:pt-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "size-2 rounded-full transition-all",
                        isActive
                          ? "bg-emerald-500 shadow-[0_0_8px_2px_rgba(16,185,129,0.5)]"
                          : "bg-red-500 shadow-[0_0_8px_2px_rgba(239,68,68,0.4)]"
                      )}
                    />
                    <span className="font-medium text-foreground">
                      {isActive ? "Account Enabled" : "Account Disabled"}
                    </span>
                  </div>

                  {canManageActive && (
                    <Switch
                      checked={isActive}
                      onCheckedChange={handleToggleAccess}
                      disabled={
                        deactivateMutation.isPending ||
                        reactivateMutation.isPending
                      }
                      aria-label="Toggle user active status"
                    />
                  )}
                </div>

                {/* Scope */}
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Building2 className="size-3 text-muted-foreground/70" />
                    Org Unit Scope
                  </span>
                  <span
                    className="font-semibold text-foreground truncate max-w-[200px]"
                    title={scopeLabel}
                  >
                    {scopeLabel}
                  </span>
                </div>

                {/* Assigned Roles */}
                <div className="py-1.5 space-y-1.5 last:pb-0">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-medium flex items-center gap-1.5">
                      <Shield className="size-3 text-muted-foreground/70" />
                      Assigned Roles
                    </span>
                    <span className="text-[11px] font-semibold">
                      {activeRolesCount}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {activeRoles.length > 0 ? (
                      activeRoles.map((r, i) => (
                        <RoleChip
                          key={r.roleCode || i}
                          roleCode={r.roleCode}
                        />
                      ))
                    ) : primaryRoleCode ? (
                      <RoleChip roleCode={primaryRoleCode} />
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">
                        No roles assigned
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* ── Section 3: Security & Activity ── */}
            <section className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Clock className="size-3.5 text-muted-foreground/80" />
                <span>Security & Activity</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-border/75 bg-muted/15 p-2.5 space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    Last Active
                  </span>
                  <p className="text-xs font-bold text-foreground truncate">
                    {lastActivity}
                  </p>
                </div>

                <div className="rounded-lg border border-border/75 bg-muted/15 p-2.5 space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Calendar className="size-3" />
                    Created
                  </span>
                  <p className="text-xs font-bold text-foreground truncate">
                    {accountCreated}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ── 3. FOOTER: View Full Profile Action ── */}
        {!isUserLoading && user && (
          <div className="border-t border-border/70 p-3 bg-card/90 shrink-0">
            <Button
              asChild
              size="sm"
              className="w-full gap-2 font-semibold text-xs h-8.5 shadow-2xs cursor-pointer"
            >
              <Link href={`/app/administration/users/${safeUserId}?tab=overview`}>
                <span>View Full Details</span>
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          </div>
        )}
      </aside>
    </TooltipProvider>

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