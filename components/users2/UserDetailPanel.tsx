"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  AtSign,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  Clock3,
  ExternalLink,
  IdCard,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Power,
  Send,
  ShieldCheck,
  Unlock,
  UserRound,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
import { cn } from "@/components/ui/utils";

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
import { usePermission } from "@/hooks/usePermission";
import { getPlainErrorMessage } from "@/lib/constants/user-admin.constants";
import {
  IUserRoleAssignmentDto,
  IUserScopeAssignmentDto,
} from "@/lib/types/authorization.types";

import { RoleChip } from "@/components/users2/RoleChip";
import { UserAvatar } from "@/components/users2/UserAvatar";
import {
  computeUserStatus,
  UserStatusBadge,
} from "@/components/users2/UserStatusBadge";

export interface UserDetailPanelProps {
  userId?: string | null;
  isOpen?: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  className?: string;
  [key: string]: any;
}

interface NavigationCardProps {
  icon: React.ComponentType<{
    className?: string;
  }>;
  title: string;
  value: string;
  href: string;
}

function NavigationCard({
  icon: Icon,
  title,
  value,
  href,
}: NavigationCardProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background p-3.5 transition-all duration-200 hover:border-primary/25 hover:bg-muted/30 hover:shadow-xs"
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
        <Icon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          {title}
        </p>

        <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
          {value}
        </p>
      </div>

      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
    </Link>
  );
}

interface DetailItemProps {
  icon: React.ComponentType<{
    className?: string;
  }>;
  label: string;
  value?: string | null;
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: DetailItemProps) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
        <Icon className="size-3.5" />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
          {label}
        </p>

        <p className="mt-0.5 break-words text-sm font-medium text-foreground">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export function UserDetailPanel({
  userId,
  isOpen = true,
  onClose,
  children,
  className,
}: UserDetailPanelProps) {
  const { can } = usePermission();

  const [
    showDeactivateConfirm,
    setShowDeactivateConfirm,
  ] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (
        event.key === "Escape"
      ) {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () =>
      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
  }, [isOpen, onClose]);

  const {
    data: user,
    isLoading: isUserLoading,
    refetch: refetchUser,
  } = useUserDetail(
    userId || undefined,
    {
      enabled:
        Boolean(userId) &&
        isOpen !== false,
    },
  );

  const {
    data: serverRolesData = [],
  } = useUserRoles(
    userId || undefined,
    {
      enabled:
        Boolean(userId) &&
        isOpen !== false,
    },
  );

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

  const {
    data: serverScopesData = [],
  } = useUserScopes(
    userId || undefined,
    {
      enabled:
        Boolean(userId) &&
        isOpen !== false,
    },
  );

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

  const {
    data: effectivePerms,
  } = useEffectivePermissions(
    userId || undefined,
    {
      enabled:
        Boolean(userId) &&
        isOpen !== false,
    },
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

  const displayName = user
    ? user.profile
        ?.displayName ||
      `${
        user.profile
          ?.firstName || ""
      } ${
        user.profile
          ?.lastName || ""
      }`.trim() ||
      user.username
    : "User Profile";

  const userStatus = user
    ? computeUserStatus(
        user,
      )
    : "ACTIVE";

  const isLocked =
    userStatus === "LOCKED";

  const isInvited =
    userStatus === "INVITED";

  const isActive =
    Boolean(
      user?.isActive,
    );

  const activeRoles =
    serverRoles.filter(
      (role) =>
        role.isActive !==
        false,
    );

  const primaryRoleCode =
    activeRoles[0]
      ?.roleCode ||
    user?.roles?.[0];

  const rolesValue =
    activeRoles.length >
    0
      ? `${
          activeRoles.length
        } ${
          activeRoles.length ===
          1
            ? "role"
            : "roles"
        }`
      : user?.roles
            ?.length
        ? `${
            user.roles
              .length
          } ${
            user.roles
              .length ===
            1
              ? "role"
              : "roles"
          }`
        : "No roles assigned";

  const activeScopes =
    serverScopes.filter(
      (scope) =>
        scope.isActive !==
        false,
    );

  const scopeValue =
    activeScopes.length ===
    0
      ? "No organizational scope"
      : activeScopes[0]
          ?.orgUnitName ||
        activeScopes[0]
          ?.scopeName ||
        activeScopes[0]
          ?.scopeCode ||
        "Assigned access";

  const permissionsList =
    Array.isArray(
      (
        effectivePerms as any
      )?.permissions,
    )
      ? (
          effectivePerms as any
        ).permissions
      : Array.isArray(
            effectivePerms,
          )
        ? effectivePerms
        : [];

  const permissionsCount =
    permissionsList.length;

  const permissionsValue = `${permissionsCount} ${
    permissionsCount === 1
      ? "permission"
      : "permissions"
  }`;

  const activityValue =
    user?.updatedAt
      ? formatDistanceToNow(
          new Date(
            user.updatedAt,
          ),
          {
            addSuffix: true,
          },
        )
      : "No activity recorded";

  const invitationSentDate =
    user?.createdAt
      ? formatDistanceToNow(
          new Date(
            user.createdAt,
          ),
          {
            addSuffix: true,
          },
        )
      : null;

  const employeeId =
    user?.employeeId ||
    user?.profile
      ?.employeeId ||
    null;

  const department =
    user?.profile
      ?.departmentName ||
    null;

  const section =
    user?.profile
      ?.sectionName ||
    null;

  const organization =
    user?.profile
      ?.organizationName ||
    null;

  const businessUnit =
    user?.profile
      ?.businessUnitName ||
    null;

  const jobTitle =
    user?.profile
      ?.jobTitle ||
    null;

  const phoneNumber =
    user?.profile
      ?.phoneNumber ||
    null;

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

  const handleToggleActive =
    async (
      checked: boolean,
    ) => {
      if (
        !userId ||
        !user
      ) {
        return;
      }

      if (!checked) {
        setShowDeactivateConfirm(
          true,
        );

        return;
      }

      try {
        await reactivateMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Access turned on for ${displayName}.`,
        );

        refetchUser();
      } catch (err: any) {
        const errorCode =
          err?.response
            ?.data?.code ||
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
        !userId ||
        !user
      ) {
        return;
      }

      try {
        setShowDeactivateConfirm(
          false,
        );

        await deactivateMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Access turned off for ${displayName}.`,
        );

        refetchUser();
      } catch (err: any) {
        const errorCode =
          err?.response
            ?.data?.code ||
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
      if (
        !userId ||
        !user
      ) {
        return;
      }

      try {
        await unlockMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Account unlocked for ${displayName}.`,
        );

        refetchUser();
      } catch (err: any) {
        const errorCode =
          err?.response
            ?.data?.code ||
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
        !userId ||
        !user
      ) {
        return;
      }

      try {
        await inviteMutation.mutateAsync(
          {
            id: userId,
            resend: true,
          },
        );

        toast.success(
          `Invitation re-sent to ${user.email}.`,
        );

        refetchUser();
      } catch (err: any) {
        const errorCode =
          err?.response
            ?.data?.code ||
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
      <button
        type="button"
        aria-label="Close user panel"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px] lg:hidden"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`User details: ${displayName}`}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border/70 bg-background shadow-2xl",
          "sm:w-[500px] lg:w-[470px]",
          "animate-in slide-in-from-right duration-300",
          className,
        )}
      >
        <div className="relative overflow-hidden border-b border-border/70 bg-card">
          <div className="absolute inset-x-0 top-0 h-1 bg-primary" />

          <div className="px-5 pb-5 pt-6">
            <div className="flex items-start justify-between gap-4">
              {isUserLoading ||
              !user ? (
                <div className="flex flex-1 items-center gap-4">
                  <Skeleton className="size-14 rounded-xl" />

                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-56" />
                    <Skeleton className="h-5 w-24" />
                  </div>
                </div>
              ) : (
                <div className="flex min-w-0 flex-1 items-start gap-4">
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
                        56
                      }
                      className="border-2 border-background shadow-md"
                    />

                    <span
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-background",
                        userStatus ===
                          "ACTIVE" &&
                          "bg-emerald-500",
                        userStatus ===
                          "LOCKED" &&
                          "bg-rose-500",
                        userStatus ===
                          "INVITED" &&
                          "bg-sky-500",
                        userStatus ===
                          "INACTIVE" &&
                          "bg-muted-foreground",
                      )}
                    />
                  </div>

                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">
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

                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {jobTitle ||
                        "No job title assigned"}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {primaryRoleCode ? (
                        <RoleChip
                          roleCode={
                            primaryRoleCode
                          }
                        />
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                          No role assigned
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <Button
                variant="ghost"
                size="icon"
                onClick={
                  onClose
                }
                className="size-8 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close user details"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isUserLoading ||
          !user ? (
            <div className="space-y-4 p-5">
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : (
            <div className="space-y-5 p-5">
              <section className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-2xs">
                <div className="flex items-center justify-between gap-4 border-b border-border/60 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex size-9 items-center justify-center rounded-lg",
                        isActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Power className="size-4" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Account access
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {isActive
                          ? "User can currently access OMS."
                          : "OMS access is currently disabled."}
                      </p>
                    </div>
                  </div>

                  {canManageActive && (
                    <Switch
                      id="users2-account-active"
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
                </div>

                {isLocked &&
                  canUnlock && (
                    <div className="flex items-center justify-between gap-3 bg-rose-50/70 px-4 py-3 dark:bg-rose-950/20">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Lock className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />

                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                            Account locked
                          </p>

                          <p className="truncate text-[11px] text-rose-700/80 dark:text-rose-400">
                            {
                              user.failedLoginCount
                            }{" "}
                            failed sign-in attempts
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={
                          handleUnlock
                        }
                        disabled={
                          unlockMutation.isPending
                        }
                        className="h-8 shrink-0 gap-1.5 border-rose-200 bg-background text-xs text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
                      >
                        <Unlock className="size-3.5" />
                        Unlock
                      </Button>
                    </div>
                  )}

                {isInvited &&
                  canInvite && (
                    <div className="flex items-center justify-between gap-3 bg-sky-50/70 px-4 py-3 dark:bg-sky-950/20">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Mail className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />

                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                            Invitation pending
                          </p>

                          <p className="truncate text-[11px] text-sky-700/80 dark:text-sky-400">
                            {invitationSentDate
                              ? `Sent ${invitationSentDate}`
                              : "Invitation has been sent"}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={
                          handleResendInvite
                        }
                        disabled={
                          inviteMutation.isPending
                        }
                        className="h-8 shrink-0 gap-1.5 border-sky-200 bg-background text-xs text-sky-700 hover:bg-sky-50 dark:border-sky-900 dark:text-sky-300"
                      >
                        <Send className="size-3.5" />
                        Resend
                      </Button>
                    </div>
                  )}
              </section>

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    User information
                  </h3>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Identity and organizational details.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
                  <DetailItem
                    icon={
                      IdCard
                    }
                    label="Employee ID"
                    value={
                      employeeId
                    }
                  />

                  <DetailItem
                    icon={
                      UserRound
                    }
                    label="User type"
                    value={
                      String(
                        user.userType ||
                          "",
                      ) ||
                      "—"
                    }
                  />

                  <DetailItem
                    icon={
                      AtSign
                    }
                    label="Username"
                    value={
                      user.username
                    }
                  />

                  <DetailItem
                    icon={
                      Mail
                    }
                    label="Email"
                    value={
                      user.email
                    }
                  />

                  <DetailItem
                    icon={
                      BriefcaseBusiness
                    }
                    label="Job title"
                    value={
                      jobTitle
                    }
                  />

                  <DetailItem
                    icon={
                      Building2
                    }
                    label="Department"
                    value={
                      department
                    }
                  />

                  {(businessUnit ||
                    organization) && (
                    <DetailItem
                      icon={
                        Building2
                      }
                      label="Business unit"
                      value={
                        businessUnit ||
                        organization
                      }
                    />
                  )}

                  {section && (
                    <DetailItem
                      icon={
                        MapPin
                      }
                      label="Section"
                      value={
                        section
                      }
                    />
                  )}

                  {phoneNumber && (
                    <DetailItem
                      icon={
                        UserRound
                      }
                      label="Phone"
                      value={
                        phoneNumber
                      }
                    />
                  )}
                </div>
              </section>

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    Access summary
                  </h3>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Open any area to manage the user&apos;s access.
                  </p>
                </div>

                <div className="space-y-2">
                  <NavigationCard
                    icon={
                      ShieldCheck
                    }
                    title="Roles"
                    value={
                      rolesValue
                    }
                    href={`/app/administration/users2/${userId}?tab=roles`}
                  />

                  <NavigationCard
                    icon={
                      Building2
                    }
                    title="Access scope"
                    value={
                      scopeValue
                    }
                    href={`/app/administration/users2/${userId}?tab=access`}
                  />

                  <NavigationCard
                    icon={
                      KeyRound
                    }
                    title="Permissions"
                    value={
                      permissionsValue
                    }
                    href={`/app/administration/users2/${userId}?tab=permissions`}
                  />

                  <NavigationCard
                    icon={
                      Clock3
                    }
                    title="Recent activity"
                    value={
                      activityValue
                    }
                    href={`/app/administration/users2/${userId}?tab=activity`}
                  />
                </div>
              </section>

              {children}
            </div>
          )}
        </div>

        <div className="border-t border-border/70 bg-card p-4">
          <Button
            asChild
            className="h-10 w-full gap-2 shadow-xs"
          >
            <Link
              href={`/app/administration/users2/${userId}?tab=overview`}
            >
              Open full user profile
              <ExternalLink className="size-4" />
            </Link>
          </Button>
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
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="size-5 text-rose-600" />
                Turn off access for{" "}
                {displayName}?
              </AlertDialogTitle>

              <AlertDialogDescription>
                This user will be signed out and will no longer be able to access OMS until their account is reactivated.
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
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                Turn off access
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </aside>
    </>
  );
}