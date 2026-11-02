"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  Building2,
  KeyRound,
  LogOut,
  Network,
  RotateCcw,
  ShieldCheck,
  UserCog,
  Users,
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
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/utils";

import { RoleChip } from "@/components/users2/RoleChip";
import { UserAvatar } from "@/components/users2/UserAvatar";
import {
  computeUserStatus,
  UserStatusBadge,
} from "@/components/users2/UserStatusBadge";

import { usePermission } from "@/hooks/usePermission";
import { UserDetailDto } from "@/lib/types/authorization.types";

type TabKey =
  | "overview"
  | "roles"
  | "access"
  | "permissions"
  | "delegations"
  | "activity";

export interface UserProfileCardProps {
  user: UserDetailDto;

  activeTab:
    TabKey;

  onTabChange: (
    tab: string,
  ) => void;

  counts: {
    roles: number;
    access: number;
    permissions: number;
    delegations: number;
    sessions: number;
  };

  primaryRoleCode?: string;

  onDeactivate: () => void;

  onResetPassword: () => void;

  onForceChangePassword?: () => void;

  onSignOutAll: () => void;
}

export function UserProfileCard({
  user,
  activeTab,
  onTabChange,
  counts,
  primaryRoleCode,
  onDeactivate,
  onResetPassword,
  onForceChangePassword,
  onSignOutAll,
}: UserProfileCardProps) {
  const { can } =
    usePermission();

  const [
    showDeactivateConfirm,
    setShowDeactivateConfirm,
  ] = React.useState(false);

  const [
    showResetPasswordConfirm,
    setShowResetPasswordConfirm,
  ] = React.useState(false);

  const [
    showSignOutConfirm,
    setShowSignOutConfirm,
  ] = React.useState(false);

  const displayName =
    user.profile?.displayName ||
    `${user.profile?.firstName || ""} ${
      user.profile?.lastName || ""
    }`.trim() ||
    user.username;

  const status =
    computeUserStatus(
      user,
    );

  const canDeactivate =
    can(
      "USER.DEACTIVATE",
    );

  const canResetPassword =
    can(
      "USER.RESET_PASSWORD",
    );

  const canForceChangePassword =
    can(
      "USER.FORCE_PASSWORD_CHANGE",
    );

  const canRevokeSessions =
    can(
      "USER.UPDATE",
    ) ||
    can(
      "USER.DEACTIVATE",
    );

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: React.ComponentType<{
      className?: string;
    }>;
    count?: number;
  }> = [
    {
      key:
        "overview",
      label:
        "Overview",
      icon:
        UserCog,
    },
    {
      key:
        "roles",
      label:
        "Roles",
      icon:
        ShieldCheck,
      count:
        counts.roles,
    },
    {
      key:
        "access",
      label:
        "Access",
      icon:
        Network,
      count:
        counts.access,
    },
    {
      key:
        "permissions",
      label:
        "Permissions",
      icon:
        KeyRound,
      count:
        counts.permissions,
    },
    {
      key:
        "delegations",
      label:
        "Standing in",
      icon:
        Users,
      count:
        counts.delegations,
    },
    {
      key:
        "activity",
      label:
        "Activity",
      icon:
        Activity,
    },
  ];

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-2xs">
        <div className="h-1 bg-primary" />

        <div className="p-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="relative shrink-0">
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
                  64
                }
              />

              <span
                className={cn(
                  "absolute -bottom-0.5 -right-0.5 size-4 rounded-full border-[3px] border-card",

                  status ===
                    "ACTIVE" &&
                    "bg-emerald-500",

                  status ===
                    "INVITED" &&
                    "bg-sky-500",

                  status ===
                    "LOCKED" &&
                    "bg-rose-500",

                  status ===
                    "INACTIVE" &&
                    "bg-[#D77C7C]",
                )}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-semibold tracking-tight text-foreground">
                  {displayName}
                </h2>

                <UserStatusBadge
                  user={
                    user
                  }
                  showDot
                  showIcon={
                    false
                  }
                />
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                {user.profile?.jobTitle ||
                  "No job title"}{" "}
                ·{" "}
                {user.profile?.departmentName ||
                  "No department"}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {primaryRoleCode ? (
                  <RoleChip
                    roleCode={
                      primaryRoleCode
                    }
                  />
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    No role assigned
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#C9D7F7] bg-[#F7FAFF] p-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#5B6F9C]">
                Email
              </p>

              <p className="mt-1 truncate text-sm font-medium text-foreground">
                {user.email}
              </p>
            </div>

            <div className="rounded-lg border border-[#D8D4FA] bg-[#FAF9FF] p-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#625A96]">
                Employee ID
              </p>

              <p className="mt-1 text-sm font-medium text-foreground">
                {user.employeeId ||
                  user.profile?.employeeId ||
                  "—"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            {canResetPassword && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setShowResetPasswordConfirm(
                    true,
                  )
                }
                className="justify-start gap-2"
              >
                <RotateCcw className="size-4" />
                Reset password
              </Button>
            )}

            {canForceChangePassword &&
              onForceChangePassword && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={
                    onForceChangePassword
                  }
                  className="justify-start gap-2"
                >
                  <KeyRound className="size-4" />
                  Force password change
                </Button>
              )}

            {canRevokeSessions &&
              counts.sessions >
                0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setShowSignOutConfirm(
                      true,
                    )
                  }
                  className="justify-between gap-2 text-rose-600 hover:text-rose-700"
                >
                  <span className="flex items-center gap-2">
                    <LogOut className="size-4" />
                    Sign out everywhere
                  </span>

                  <span className="text-xs text-muted-foreground">
                    {counts.sessions}
                  </span>
                </Button>
              )}

            {canDeactivate &&
              user.isActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setShowDeactivateConfirm(
                      true,
                    )
                  }
                  className="justify-start gap-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <AlertTriangle className="size-4" />
                  Turn off account access
                </Button>
              )}
          </div>
        </div>

        <div className="border-t border-border/60">
          <nav
            className="flex overflow-x-auto p-1.5"
            role="tablist"
          >
            {navItems.map(
              (item) => {
                const Icon =
                  item.icon;

                const active =
                  activeTab ===
                  item.key;

                return (
                  <button
                    key={
                      item.key
                    }
                    type="button"
                    role="tab"
                    aria-selected={
                      active
                    }
                    onClick={() =>
                      onTabChange(
                        item.key,
                      )
                    }
                    className={cn(
                      "relative flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-medium transition-colors",

                      active
                        ? "bg-primary/8 text-primary"
                        : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5" />

                    {item.label}

                    {typeof item.count ===
                      "number" &&
                      item.count >
                        0 && (
                        <span className="text-[10px] opacity-70">
                          {item.count}
                        </span>
                      )}
                  </button>
                );
              },
            )}
          </nav>
        </div>

        <div className="grid border-t border-border/60 bg-muted/15 sm:grid-cols-2">
          <div className="flex items-center gap-3 px-4 py-3">
            <Building2 className="size-4 shrink-0 text-[#34C3AE]" />

            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                Department
              </p>

              <p className="truncate text-xs font-medium text-foreground">
                {user.profile?.departmentName ||
                  "Not assigned"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-border/50 px-4 py-3 sm:border-l sm:border-t-0">
            <ShieldCheck className="size-4 shrink-0 text-[#7474C1]" />

            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                Roles
              </p>

              <p className="text-xs font-medium text-foreground">
                {counts.roles} role
                {counts.roles ===
                1
                  ? ""
                  : "s"}
              </p>
            </div>
          </div>
        </div>
      </div>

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
            <AlertDialogTitle>
              Turn off access?
            </AlertDialogTitle>

            <AlertDialogDescription>
              {displayName} will no longer be able to sign in to OMS.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                onDeactivate
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Turn off access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          showResetPasswordConfirm
        }
        onOpenChange={
          setShowResetPasswordConfirm
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send password reset?
            </AlertDialogTitle>

            <AlertDialogDescription>
              A reset link will be sent to{" "}
              <strong>
                {user.email}
              </strong>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                onResetPassword
              }
            >
              Send reset link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          showSignOutConfirm
        }
        onOpenChange={
          setShowSignOutConfirm
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Sign out all sessions?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This will revoke all{" "}
              {counts.sessions} active session
              {counts.sessions ===
              1
                ? ""
                : "s"}{" "}
              for {displayName}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                onSignOutAll
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Sign out all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}