"use client";

import * as React from "react";
import {
  AlertTriangle,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Power,
  RotateCcw,
  Send,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import {
  formatDistanceToNow,
} from "date-fns";
import { toast } from "sonner";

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
import { Switch } from "@/components/ui/switch";
import { cn } from "@/components/ui/utils";

import {
  useDeactivateUser,
  useInviteUser,
  useReactivateUser,
  useResetPassword,
  useRevokeUserSessions,
  useUnlockUser,
  useUserSessions,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";

import {
  getPlainErrorMessage,
} from "@/lib/constants/user-admin.constants";
import {
  UserDetailDto,
} from "@/lib/types/authorization.types";

import {
  resolveUserStatus,
} from "@/components/users2/UserStatusBadge";
import {
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";

export interface UserAccessSectionProps {
  user: UserDetailDto;

  onUserMutated?: () => void;

  className?: string;
}

function SecurityAction({
  icon: Icon,
  title,
  description,
  buttonLabel,
  onClick,
  disabled,
  danger = false,
}: {
  icon: React.ComponentType<{
    className?: string;
  }>;

  title: string;

  description: string;

  buttonLabel: string;

  onClick: () => void;

  disabled?: boolean;

  danger?: boolean;
}) {
  return (
    <UserPanelRow className="gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",

            danger
              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
              : "bg-[#EEF4FF] text-[#6685D5]",
          )}
        >
          <Icon className="size-4" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {title}
          </p>

          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onClick}
        disabled={disabled}
        className={cn(
          "shrink-0",

          danger &&
            "border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/30",
        )}
      >
        {buttonLabel}
      </Button>
    </UserPanelRow>
  );
}

export function UserAccessSection({
  user,
  onUserMutated,
  className,
}: UserAccessSectionProps) {
  const { can } =
    usePermission();

  const [
    showDeactivate,
    setShowDeactivate,
  ] = React.useState(false);

  const [
    showResetPassword,
    setShowResetPassword,
  ] = React.useState(false);

  const [
    showSignOutAll,
    setShowSignOutAll,
  ] = React.useState(false);

  const deactivateMutation =
    useDeactivateUser();

  const reactivateMutation =
    useReactivateUser();

  const unlockMutation =
    useUnlockUser();

  const inviteMutation =
    useInviteUser();

  const resetPasswordMutation =
    useResetPassword();

  const revokeSessionsMutation =
    useRevokeUserSessions();

  const canDeactivate =
    can(
      "USER.DEACTIVATE",
    );

  const canReactivate =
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

  const canResetPassword =
    can(
      "USER.RESET_PASSWORD",
    );

  const canRevokeSessions =
    can(
      "USER.UPDATE",
    ) ||
    can(
      "USER.DEACTIVATE",
    );

  const {
    data: sessionsData = [],
  } = useUserSessions(
    user.userId,
    {
      enabled:
        Boolean(
          user.userId,
        ) &&
        canRevokeSessions,
    },
  );

  const sessions =
    Array.isArray(
      sessionsData,
    )
      ? sessionsData
      : Array.isArray(
            (
              sessionsData as any
            )?.data,
          )
        ? (
            sessionsData as any
          ).data
        : [];

  const status =
    resolveUserStatus(
      undefined,
      user,
    );

  const isActive =
    Boolean(
      user.isActive,
    );

  const isLocked =
    status ===
    "LOCKED";

  const isInvited =
    status ===
    "INVITED";

  const invitationAge =
    user.createdAt
      ? formatDistanceToNow(
          new Date(
            user.createdAt,
          ),
          {
            addSuffix:
              true,
          },
        )
      : null;

  const displayName =
    user.profile?.displayName ||
    user.username;

  const errorMessage = (
    err: any,
    fallback: string,
  ) => {
    const errorCode =
      err?.response?.data?.code ||
      err?.code;

    return getPlainErrorMessage(
      errorCode,
      err?.response?.data?.message ||
        err?.message ||
        fallback,
    );
  };

  const handleToggleActive =
    async (
      checked: boolean,
    ) => {
      if (!checked) {
        setShowDeactivate(
          true,
        );

        return;
      }

      try {
        await reactivateMutation.mutateAsync(
          user.userId,
        );

        toast.success(
          `Access turned on for ${displayName}.`,
        );

        onUserMutated?.();
      } catch (err: any) {
        toast.error(
          errorMessage(
            err,
            "Failed to reactivate user",
          ),
        );
      }
    };

  const handleDeactivate =
    async () => {
      try {
        setShowDeactivate(
          false,
        );

        await deactivateMutation.mutateAsync(
          user.userId,
        );

        toast.success(
          `Access turned off for ${displayName}.`,
        );

        onUserMutated?.();
      } catch (err: any) {
        toast.error(
          errorMessage(
            err,
            "Failed to deactivate user",
          ),
        );
      }
    };

  const handleUnlock =
    async () => {
      try {
        await unlockMutation.mutateAsync(
          user.userId,
        );

        toast.success(
          `Account unlocked for ${displayName}.`,
        );

        onUserMutated?.();
      } catch (err: any) {
        toast.error(
          errorMessage(
            err,
            "Failed to unlock user",
          ),
        );
      }
    };

  const handleResendInvite =
    async () => {
      try {
        await inviteMutation.mutateAsync({
          id:
            user.userId,

          resend:
            true,
        });

        toast.success(
          `Invitation re-sent to ${user.email}.`,
        );

        onUserMutated?.();
      } catch (err: any) {
        toast.error(
          errorMessage(
            err,
            "Failed to resend invitation",
          ),
        );
      }
    };

  const handleResetPassword =
    async () => {
      try {
        setShowResetPassword(
          false,
        );

        await resetPasswordMutation.mutateAsync(
          user.userId,
        );

        toast.success(
          `Password reset link sent to ${user.email}.`,
        );
      } catch (err: any) {
        toast.error(
          errorMessage(
            err,
            "Failed to send reset link",
          ),
        );
      }
    };

  const handleSignOutAll =
    async () => {
      try {
        setShowSignOutAll(
          false,
        );

        await revokeSessionsMutation.mutateAsync(
          user.userId,
        );

        toast.success(
          `All sessions revoked for ${displayName}.`,
        );

        onUserMutated?.();
      } catch (err: any) {
        toast.error(
          errorMessage(
            err,
            "Failed to revoke sessions",
          ),
        );
      }
    };

  return (
    <div
      id="credentials-section"
      className={cn(
        "space-y-5",
        className,
      )}
    >
      <UserPanelCard
        title="Account access"
        description="Control whether this user can sign in to OMS."
      >
        <UserPanelRow>
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg",

                isActive
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                  : "bg-[#FFF1F1] text-[#D77C7C] dark:bg-rose-950/30 dark:text-rose-300",
              )}
            >
              <Power className="size-4" />
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">
                OMS account access
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                {isActive
                  ? "This user can currently sign in."
                  : "This user's access is currently disabled."}
              </p>
            </div>
          </div>

          {(canDeactivate ||
            canReactivate) && (
            <Switch
              checked={
                isActive
              }
              onCheckedChange={
                handleToggleActive
              }
              disabled={
                deactivateMutation.isPending ||
                reactivateMutation.isPending
              }
            />
          )}
        </UserPanelRow>

        {isLocked && (
          <UserPanelRow className="bg-rose-50/40 dark:bg-rose-950/10">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <Lock className="size-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                  Account locked
                </p>

                <p className="mt-0.5 text-xs text-rose-800/80 dark:text-rose-300/80">
                  {user.failedLoginCount} failed sign-in attempt
                  {user.failedLoginCount ===
                  1
                    ? ""
                    : "s"}{" "}
                  recorded.
                </p>
              </div>
            </div>

            {canUnlock && (
              <Button
                variant="outline"
                size="sm"
                onClick={
                  handleUnlock
                }
                disabled={
                  unlockMutation.isPending
                }
                className="gap-1.5"
              >
                <Unlock className="size-3.5" />
                Unlock
              </Button>
            )}
          </UserPanelRow>
        )}

        {isInvited && (
          <UserPanelRow className="bg-sky-50/40 dark:bg-sky-950/10">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                <Mail className="size-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-sky-900 dark:text-sky-200">
                  Invitation pending
                </p>

                <p className="mt-0.5 text-xs text-sky-800/80 dark:text-sky-300/80">
                  {invitationAge
                    ? `Invitation created ${invitationAge}.`
                    : "The onboarding invitation has not yet been accepted."}
                </p>
              </div>
            </div>

            {canInvite && (
              <Button
                variant="outline"
                size="sm"
                onClick={
                  handleResendInvite
                }
                disabled={
                  inviteMutation.isPending
                }
                className="gap-1.5"
              >
                <Send className="size-3.5" />
                Resend
              </Button>
            )}
          </UserPanelRow>
        )}
      </UserPanelCard>

      <UserPanelCard
        title="Credentials & sessions"
        description="Security actions affecting passwords and active sessions."
      >
        {canResetPassword && (
          <SecurityAction
            icon={
              RotateCcw
            }
            title="Password reset"
            description="Send a secure password-reset link to the user's registered email."
            buttonLabel="Send reset"
            onClick={() =>
              setShowResetPassword(
                true,
              )
            }
          />
        )}

        <SecurityAction
          icon={
            ShieldCheck
          }
          title="Active sessions"
          description={`${sessions.length} active session${
            sessions.length ===
            1
              ? ""
              : "s"
          } currently recorded for this account.`}
          buttonLabel={
            sessions.length >
            0
              ? "Sign out all"
              : "No sessions"
          }
          onClick={() =>
            setShowSignOutAll(
              true,
            )
          }
          disabled={
            !canRevokeSessions ||
            sessions.length ===
              0
          }
          danger={
            sessions.length >
            0
          }
        />

        <UserPanelRow>
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#D8D4FA] bg-[#F4F2FF] text-[#7474C1]">
              <KeyRound className="size-4" />
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">
                Failed login count
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                {user.failedLoginCount || 0} failed attempt
                {(user.failedLoginCount ||
                  0) ===
                1
                  ? ""
                  : "s"}{" "}
                currently recorded.
              </p>
            </div>
          </div>
        </UserPanelRow>
      </UserPanelCard>

      <AlertDialog
        open={
          showDeactivate
        }
        onOpenChange={
          setShowDeactivate
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-rose-600" />
              Turn off access?
            </AlertDialogTitle>

            <AlertDialogDescription>
              {displayName} will no longer be able to sign in to OMS until the account is reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleDeactivate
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
          showResetPassword
        }
        onOpenChange={
          setShowResetPassword
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send password reset?
            </AlertDialogTitle>

            <AlertDialogDescription>
              A secure reset link will be sent to{" "}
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
                handleResetPassword
              }
            >
              Send reset link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          showSignOutAll
        }
        onOpenChange={
          setShowSignOutAll
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Sign out all sessions?
            </AlertDialogTitle>

            <AlertDialogDescription>
              All active sessions for{" "}
              <strong>
                {displayName}
              </strong>{" "}
              will immediately be revoked.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleSignOutAll
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              <LogOut className="mr-2 size-4" />
              Sign out all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}