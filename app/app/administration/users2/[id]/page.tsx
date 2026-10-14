"use client";

import * as React from "react";
import Link from "next/link";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";
import {
  format,
  formatDistanceToNow,
} from "date-fns";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit3,
  IdCard,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Network,
  Power,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Unlock,
  UserCog,
  Users,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/components/ui/utils";

import { AddOverrideDialog } from "@/components/users2/AddOverrideDialog";
import { CreateDelegationDialog } from "@/components/users2/CreateDelegationDialog";
import { EditUserDialog } from "@/components/users2/EditUserDialog";
import { ForceChangePasswordDialog } from "@/components/users2/ForceChangePasswordDialog";
import { RoleChip } from "@/components/users2/RoleChip";
import { UserActivityTimeline } from "@/components/users2/UserActivityTimeline";
import { UserAvatar } from "@/components/users2/UserAvatar";
import { UserDelegationsPanel } from "@/components/users2/UserDelegationsPanel";
import {
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";
import { UserPermissionsList } from "@/components/users2/UserPermissionsList";
import {
  StagedRoleState,
  UserRolesSection,
} from "@/components/users2/UserRolesSection";
import {
  StagedScopeState,
  UserScopeSection,
} from "@/components/users2/UserScopeSection";
import {
  computeUserStatus,
  UserStatusBadge,
} from "@/components/users2/UserStatusBadge";

import {
  useAssignRole,
  useAssignScope,
  useDeactivateUser,
  useEffectivePermissions,
  useInviteUser,
  useReactivateUser,
  useResetPassword,
  useRevokeRole,
  useRevokeScope,
  useRevokeUserSessions,
  useUnlockUser,
  useUserDelegations,
  useUserDetail,
  useUserRoles,
  useUserScopes,
  useUserSessions,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";
import {
  getPlainErrorMessage,
  SCOPE_LEVEL_DEFINITIONS,
} from "@/lib/constants/user-admin.constants";
import {
  IDelegationDto,
  IUserRoleAssignmentDto,
  IUserScopeAssignmentDto,
} from "@/lib/types/authorization.types";

type TabKey =
  | "overview"
  | "roles"
  | "access"
  | "permissions"
  | "delegations"
  | "activity";

const EMPTY_ROLES:
  IUserRoleAssignmentDto[] = [];

const EMPTY_SCOPES:
  IUserScopeAssignmentDto[] = [];

const EMPTY_DELEGATIONS:
  IDelegationDto[] = [];

interface StatCardProps {
  label: string;
  value: string | number;
  helper: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
  tone:
    | "blue"
    | "green"
    | "violet"
    | "amber";
  onClick?: () => void;
}

const STAT_TONES = {
  blue: {
    icon:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300",
    line:
      "bg-blue-500",
  },
  green: {
    icon:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
    line:
      "bg-emerald-500",
  },
  violet: {
    icon:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300",
    line:
      "bg-violet-500",
  },
  amber: {
    icon:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
    line:
      "bg-amber-500",
  },
};

function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
  onClick,
}: StatCardProps) {
  const styles =
    STAT_TONES[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative min-h-[112px] overflow-hidden rounded-xl border border-border/70 bg-card p-4 text-left shadow-2xs",
        onClick
          ? "transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-sm"
          : "cursor-default",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            {label}
          </p>

          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            {value}
          </p>

          <p className="mt-1 truncate text-xs text-muted-foreground">
            {helper}
          </p>
        </div>

        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
            styles.icon,
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 h-0.5",
          styles.line,
        )}
      />
    </button>
  );
}

interface InfoRowProps {
  label: string;
  value?: React.ReactNode;
  icon: React.ComponentType<{
    className?: string;
  }>;
}

function InfoRow({
  label,
  value,
  icon: Icon,
}: InfoRowProps) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-5 py-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
        <Icon className="size-3.5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
          {label}
        </p>

        <div className="mt-0.5 break-words text-sm font-medium text-foreground">
          {value || "—"}
        </div>
      </div>
    </div>
  );
}

function normalizeRoleState(
  roles: IUserRoleAssignmentDto[],
) {
  const next =
    new Map<
      string,
      StagedRoleState
    >();

  roles.forEach(
    (role) => {
      if (
        role.isActive !==
        false
      ) {
        next.set(
          role.roleCode,
          {
            roleCode:
              role.roleCode,
            roleId:
              role.roleId,
            isAssigned:
              true,
            effectiveFrom:
              role.effectiveFrom,
            effectiveTo:
              role.effectiveTo ||
              undefined,
          },
        );
      }
    },
  );

  return next;
}

function normalizeScopeState(
  scopes: IUserScopeAssignmentDto[],
): StagedScopeState {
  const activeScope =
    scopes.find(
      (scope) =>
        scope.isActive !==
        false,
    );

  if (!activeScope) {
    return {
      levelCode:
        "SELF_ONLY",
      scopeDefinitionId:
        "",
      orgUnitId: null,
      orgUnitName: null,
    };
  }

  const code = (
    activeScope.scopeCode ||
    ""
  ).toUpperCase();

  let levelCode:
    StagedScopeState["levelCode"] =
      "SELF_ONLY";

  if (
    code === "GLOBAL" ||
    code ===
      "ORGANIZATION"
  ) {
    levelCode =
      "GLOBAL";
  } else if (
    code ===
    "BUSINESS_UNIT"
  ) {
    levelCode =
      "BUSINESS_UNIT";
  } else if (
    code ===
    "DEPARTMENT"
  ) {
    levelCode =
      "DEPARTMENT";
  } else if (
    code === "SECTION"
  ) {
    levelCode =
      "SECTION";
  }

  const definition =
    SCOPE_LEVEL_DEFINITIONS.find(
      (item) =>
        item.code ===
        levelCode,
    );

  return {
    levelCode,
    scopeDefinitionId:
      activeScope.scopeDefinitionId ||
      definition?.scopeDefinitionId ||
      "",
    orgUnitId:
      activeScope.orgUnitId ||
      activeScope.departmentId ||
      activeScope.businessUnitId ||
      activeScope.sectionId ||
      null,
    orgUnitName:
      activeScope.orgUnitName ||
      null,
  };
}

function UserDetailPageContent() {
  const params =
    useParams();

  const router =
    useRouter();

  const searchParams =
    useSearchParams();

  const { can } =
    usePermission();

  const userId =
    String(
      params?.id || "",
    );

  const requestedTab =
    searchParams.get(
      "tab",
    );

  const activeTab: TabKey =
    requestedTab ===
      "roles" ||
    requestedTab ===
      "access" ||
    requestedTab ===
      "permissions" ||
    requestedTab ===
      "delegations" ||
    requestedTab ===
      "activity"
      ? requestedTab
      : "overview";

  const [
    isEditOpen,
    setIsEditOpen,
  ] = React.useState(
    false,
  );

  const [
    isAddOverrideOpen,
    setIsAddOverrideOpen,
  ] = React.useState(
    false,
  );

  const [
    isCreateDelegationOpen,
    setIsCreateDelegationOpen,
  ] = React.useState(
    false,
  );

  const [
    isForceChangePasswordOpen,
    setIsForceChangePasswordOpen,
  ] = React.useState(
    false,
  );

  const [
    showDeactivateConfirm,
    setShowDeactivateConfirm,
  ] = React.useState(
    false,
  );

  const [
    showResetConfirm,
    setShowResetConfirm,
  ] = React.useState(
    false,
  );

  const [
    showSignOutConfirm,
    setShowSignOutConfirm,
  ] = React.useState(
    false,
  );

  const [
    showDiscardConfirm,
    setShowDiscardConfirm,
  ] = React.useState(
    false,
  );

  const [
    nextTab,
    setNextTab,
  ] =
    React.useState<TabKey | null>(
      null,
    );

  const [
    isSaving,
    setIsSaving,
  ] = React.useState(
    false,
  );

  const {
    data: user,
    isLoading:
      isUserLoading,
    isError:
      isUserError,
    refetch:
      refetchUser,
  } = useUserDetail(
    userId,
  );

  const {
    data: rolesData,
    refetch:
      refetchRoles,
  } = useUserRoles(
    userId,
  );

  const serverRoles:
    IUserRoleAssignmentDto[] =
      Array.isArray(
        rolesData,
      )
        ? rolesData
        : Array.isArray(
              (
                rolesData as any
              )?.data,
            )
          ? (
              rolesData as any
            ).data
          : EMPTY_ROLES;

  const {
    data: scopesData,
    refetch:
      refetchScopes,
  } = useUserScopes(
    userId,
  );

  const serverScopes:
    IUserScopeAssignmentDto[] =
      Array.isArray(
        scopesData,
      )
        ? scopesData
        : Array.isArray(
              (
                scopesData as any
              )?.data,
            )
          ? (
              scopesData as any
            ).data
          : EMPTY_SCOPES;

  const {
    data:
      effectivePerms,
    isLoading:
      isPermsLoading,
    refetch:
      refetchPerms,
  } =
    useEffectivePermissions(
      userId,
    );

  const {
    data:
      delegationsData,
  } =
    useUserDelegations(
      userId,
    );

  const delegations:
    IDelegationDto[] =
      Array.isArray(
        delegationsData,
      )
        ? delegationsData
        : Array.isArray(
              (
                delegationsData as any
              )?.data,
            )
          ? (
              delegationsData as any
            ).data
          : EMPTY_DELEGATIONS;

  const {
    data:
      sessionsData,
  } =
    useUserSessions(
      userId,
      {
        enabled:
          Boolean(
            userId,
          ) &&
          (can(
            "USER.UPDATE",
          ) ||
            can(
              "USER.DEACTIVATE",
            )),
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

  const [
    stagedRoles,
    setStagedRoles,
  ] = React.useState<
    Map<
      string,
      StagedRoleState
    >
  >(new Map());

  const [
    stagedScope,
    setStagedScope,
  ] =
    React.useState<StagedScopeState>(
      {
        levelCode:
          "SELF_ONLY",
        scopeDefinitionId:
          "",
        orgUnitId:
          null,
        orgUnitName:
          null,
      },
    );

  React.useEffect(() => {
    if (rolesData) {
      setStagedRoles(
        normalizeRoleState(
          serverRoles,
        ),
      );
    }
  }, [rolesData]);

  React.useEffect(() => {
    if (scopesData) {
      setStagedScope(
        normalizeScopeState(
          serverScopes,
        ),
      );
    }
  }, [scopesData]);

  const isRolesDirty =
    React.useMemo(() => {
      const live =
        serverRoles.filter(
          (role) =>
            role.isActive !==
            false,
        );

      const staged =
        Array.from(
          stagedRoles.values(),
        ).filter(
          (role) =>
            role.isAssigned,
        );

      if (
        live.length !==
        staged.length
      ) {
        return true;
      }

      return staged.some(
        (role) => {
          const current =
            live.find(
              (item) =>
                item.roleCode ===
                role.roleCode,
            );

          if (!current) {
            return true;
          }

          return (
            current.effectiveFrom !==
              role.effectiveFrom ||
            (current.effectiveTo ||
              undefined) !==
              role.effectiveTo
          );
        },
      );
    }, [
      serverRoles,
      stagedRoles,
    ]);

  const isScopeDirty =
    React.useMemo(() => {
      const live =
        normalizeScopeState(
          serverScopes,
        );

      return (
        live.levelCode !==
          stagedScope.levelCode ||
        live.scopeDefinitionId !==
          stagedScope.scopeDefinitionId ||
        (live.orgUnitId ||
          null) !==
          (stagedScope.orgUnitId ||
            null)
      );
    }, [
      serverScopes,
      stagedScope,
    ]);

  const currentTabDirty =
    (activeTab ===
      "roles" &&
      isRolesDirty) ||
    (activeTab ===
      "access" &&
      isScopeDirty);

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

  const assignRoleMutation =
    useAssignRole();

  const revokeRoleMutation =
    useRevokeRole();

  const assignScopeMutation =
    useAssignScope();

  const revokeScopeMutation =
    useRevokeScope();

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

  const permissionsCount =
    React.useMemo(() => {
      if (
        Array.isArray(
          (
            effectivePerms as any
          )?.permissions,
        )
      ) {
        return (
          effectivePerms as any
        ).permissions.length;
      }

      if (
        Array.isArray(
          effectivePerms,
        )
      ) {
        return effectivePerms.length;
      }

      return 0;
    }, [
      effectivePerms,
    ]);

  const navigateToTab = (
    tab: TabKey,
  ) => {
    const next =
      new URLSearchParams(
        searchParams.toString(),
      );

    next.set(
      "tab",
      tab,
    );

    router.replace(
      `/app/administration/users2/${userId}?${next.toString()}`,
      {
        scroll: false,
      },
    );
  };

  const handleTabChange = (
    tab: TabKey,
  ) => {
    if (
      tab === activeTab
    ) {
      return;
    }

    if (
      currentTabDirty
    ) {
      setNextTab(
        tab,
      );

      setShowDiscardConfirm(
        true,
      );

      return;
    }

    navigateToTab(
      tab,
    );
  };

  const resetCurrentStage =
    () => {
      if (
        activeTab ===
        "roles"
      ) {
        setStagedRoles(
          normalizeRoleState(
            serverRoles,
          ),
        );
      }

      if (
        activeTab ===
        "access"
      ) {
        setStagedScope(
          normalizeScopeState(
            serverScopes,
          ),
        );
      }
    };

  const handleToggleRole = (
    roleCode: string,
    roleId: string,
  ) => {
    setStagedRoles(
      (previous) => {
        const next =
          new Map(
            previous,
          );

        const current =
          next.get(
            roleCode,
          );

        if (
          current?.isAssigned
        ) {
          next.set(
            roleCode,
            {
              ...current,
              isAssigned:
                false,
            },
          );
        } else {
          next.set(
            roleCode,
            {
              roleCode,
              roleId,
              isAssigned:
                true,
              effectiveFrom:
                current?.effectiveFrom,
              effectiveTo:
                current?.effectiveTo,
            },
          );
        }

        return next;
      },
    );
  };

  const handleUpdateRoleDates = (
    roleCode: string,
    roleId: string,
    effectiveFrom?: string,
    effectiveTo?: string,
  ) => {
    setStagedRoles(
      (previous) => {
        const next =
          new Map(
            previous,
          );

        const current =
          next.get(
            roleCode,
          );

        next.set(
          roleCode,
          {
            roleCode,
            roleId,
            isAssigned:
              current?.isAssigned ??
              true,
            effectiveFrom,
            effectiveTo,
          },
        );

        return next;
      },
    );
  };

  const saveRoles =
    async () => {
      const serverMap =
        new Map(
          serverRoles.map(
            (role) => [
              role.roleCode,
              role,
            ],
          ),
        );

      for (const [
        code,
        staged,
      ] of stagedRoles.entries()) {
        const current =
          serverMap.get(
            code,
          );

        if (
          staged.isAssigned
        ) {
          const changed =
            !current ||
            current.isActive ===
              false ||
            current.effectiveFrom !==
              staged.effectiveFrom ||
            (current.effectiveTo ||
              undefined) !==
              staged.effectiveTo;

          if (changed) {
            await assignRoleMutation.mutateAsync(
              {
                userId,
                dto: {
                  roleId:
                    staged.roleId,
                  effectiveFrom:
                    staged.effectiveFrom,
                  effectiveTo:
                    staged.effectiveTo,
                },
              },
            );
          }
        } else if (
          current &&
          current.isActive !==
            false
        ) {
          await revokeRoleMutation.mutateAsync(
            {
              userId,
              roleId:
                current.roleId,
            },
          );
        }
      }

      toast.success(
        "Roles updated successfully.",
      );

      await Promise.all([
        refetchRoles(),
        refetchPerms(),
        refetchUser(),
      ]);
    };

  const saveScope =
    async () => {
      const activeScopes =
        serverScopes.filter(
          (scope) =>
            scope.isActive !==
            false,
        );

      if (
        stagedScope.levelCode ===
        "SELF_ONLY"
      ) {
        for (const scope of activeScopes) {
          await revokeScopeMutation.mutateAsync(
            {
              userId,
              scopeId:
                scope.userOrganizationScopeId,
            },
          );
        }
      } else {
        await assignScopeMutation.mutateAsync(
          {
            userId,
            dto: {
              scopeDefinitionId:
                stagedScope.scopeDefinitionId,

              orgUnitId:
                stagedScope.orgUnitId ||
                undefined,

              departmentId:
                stagedScope.levelCode ===
                "DEPARTMENT"
                  ? stagedScope.orgUnitId ||
                    undefined
                  : undefined,

              businessUnitId:
                stagedScope.levelCode ===
                "BUSINESS_UNIT"
                  ? stagedScope.orgUnitId ||
                    undefined
                  : undefined,

              sectionId:
                stagedScope.levelCode ===
                "SECTION"
                  ? stagedScope.orgUnitId ||
                    undefined
                  : undefined,
            },
          },
        );

        for (const scope of activeScopes) {
          const currentOrgUnit =
            scope.orgUnitId ||
            scope.departmentId ||
            scope.businessUnitId ||
            scope.sectionId ||
            null;

          if (
            scope.scopeDefinitionId !==
              stagedScope.scopeDefinitionId ||
            currentOrgUnit !==
              (stagedScope.orgUnitId ||
                null)
          ) {
            await revokeScopeMutation.mutateAsync(
              {
                userId,
                scopeId:
                  scope.userOrganizationScopeId,
              },
            );
          }
        }
      }

      toast.success(
        "Organizational access updated successfully.",
      );

      await Promise.all([
        refetchScopes(),
        refetchPerms(),
        refetchUser(),
      ]);
    };

  const handleSave =
    async () => {
      setIsSaving(
        true,
      );

      try {
        if (
          activeTab ===
          "roles"
        ) {
          await saveRoles();
        }

        if (
          activeTab ===
          "access"
        ) {
          await saveScope();
        }
      } catch (err: any) {
        const code =
          err?.response
            ?.data?.code ||
          err?.code;

        toast.error(
          getPlainErrorMessage(
            code,
            err?.response
              ?.data
              ?.message ||
              err?.message,
          ),
        );
      } finally {
        setIsSaving(
          false,
        );
      }
    };

  const handleToggleAccess =
    async (
      checked: boolean,
    ) => {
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
        toast.error(
          err?.response
            ?.data?.message ||
            err?.message ||
            "Failed to reactivate user",
        );
      }
    };

  const handleDeactivate =
    async () => {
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
        toast.error(
          err?.response
            ?.data?.message ||
            err?.message ||
            "Failed to deactivate user",
        );
      }
    };

  const handleUnlock =
    async () => {
      try {
        await unlockMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Account unlocked for ${displayName}.`,
        );

        refetchUser();
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data?.message ||
            err?.message ||
            "Failed to unlock account",
        );
      }
    };

  const handleResendInvite =
    async () => {
      try {
        await inviteMutation.mutateAsync(
          {
            id: userId,
            resend: true,
          },
        );

        toast.success(
          `Invitation re-sent to ${user?.email}.`,
        );

        refetchUser();
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data?.message ||
            err?.message ||
            "Failed to resend invitation",
        );
      }
    };

  const handleResetPassword =
    async () => {
      try {
        setShowResetConfirm(
          false,
        );

        await resetPasswordMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Password reset link sent to ${user?.email}.`,
        );
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data?.message ||
            err?.message ||
            "Failed to send reset link",
        );
      }
    };

  const handleSignOutAll =
    async () => {
      try {
        setShowSignOutConfirm(
          false,
        );

        await revokeSessionsMutation.mutateAsync(
          userId,
        );

        toast.success(
          `All sessions revoked for ${displayName}.`,
        );
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data?.message ||
            err?.message ||
            "Failed to revoke sessions",
        );
      }
    };

  if (
    isUserLoading
  ) {
    return (
      <div className="space-y-5 p-6">
        <div className="h-48 animate-pulse rounded-xl border border-border/60 bg-card/60" />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
        </div>
      </div>
    );
  }

  if (
    isUserError ||
    !user
  ) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-16 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-xl border border-border/80 bg-muted/60 text-muted-foreground">
          <Users className="size-8" />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-foreground">
            User not found
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            This account could not be found or is no longer available.
          </p>
        </div>

        <Button
          asChild
          variant="outline"
        >
          <Link href="/app/administration/users2">
            <ArrowLeft className="mr-2 size-4" />
            Back to users
          </Link>
        </Button>
      </div>
    );
  }

  const status =
    computeUserStatus(
      user,
    );

  const isLocked =
    status ===
    "LOCKED";

  const isInvited =
    status ===
    "INVITED";

  const isActive =
    Boolean(
      user.isActive,
    );

  const isVendor =
    String(
      user.userType,
    ).toUpperCase() ===
    "VENDOR";

  const activeRoles =
    serverRoles.filter(
      (role) =>
        role.isActive !==
        false,
    );

  const activeScopes =
    serverScopes.filter(
      (scope) =>
        scope.isActive !==
        false,
    );

  const primaryRole =
    activeRoles[0]
      ?.roleCode ||
    user.roles?.[0];

  const primaryScope =
    activeScopes[0];

  const activeDelegations =
    delegations.filter(
      (delegation) =>
        delegation.isActive,
    );

  const scopeLabel =
    primaryScope?.orgUnitName ||
    primaryScope?.scopeName ||
    primaryScope?.scopeCode ||
    "Self only";

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: React.ComponentType<{
      className?: string;
    }>;
    count?: number;
    hidden?: boolean;
  }> = [
    {
      key: "overview",
      label: "Overview",
      icon: UserCog,
    },
    {
      key: "roles",
      label: "Roles",
      icon: ShieldCheck,
      count:
        activeRoles.length,
      hidden:
        isVendor,
    },
    {
      key: "access",
      label: "Access",
      icon: Network,
      count:
        activeScopes.length,
      hidden:
        isVendor,
    },
    {
      key: "permissions",
      label: "Permissions",
      icon: KeyRound,
      count:
        permissionsCount,
    },
    {
      key: "delegations",
      label: "Standing in",
      icon: Users,
      count:
        activeDelegations.length,
    },
    {
      key: "activity",
      label: "Activity",
      icon: Activity,
    },
  ];

  const canManageAccess =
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

  const canResetPassword =
    can(
      "USER.RESET_PASSWORD",
    );

  const canForcePassword =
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

  return (
    <div className="w-full space-y-5 p-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label:
              "Administration",
            href: "/app/administration/settings",
          },
          {
            label:
              "Users",
            href: "/app/administration/users2",
          },
          {
            label:
              displayName,
            isCurrent:
              true,
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            router.push(
              "/app/administration/users2",
            )
          }
          className="-ml-2 h-8 gap-1.5 text-xs text-muted-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to users
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {currentTabDirty && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={
                  resetCurrentStage
                }
                disabled={
                  isSaving
                }
              >
                Cancel changes
              </Button>

              <Button
                size="sm"
                onClick={
                  handleSave
                }
                disabled={
                  isSaving
                }
                className="gap-1.5"
              >
                <Save className="size-3.5" />
                {isSaving
                  ? "Saving..."
                  : "Save changes"}
              </Button>
            </>
          )}

          {can(
            "USER.UPDATE",
          ) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setIsEditOpen(
                  true,
                )
              }
              className="gap-1.5"
            >
              <Edit3 className="size-3.5" />
              Edit profile
            </Button>
          )}
        </div>
      </div>

      <Card className="overflow-hidden border-border/70 shadow-2xs">
        <div className="h-1 bg-primary" />

        <CardContent className="p-0">
          <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="flex min-w-0 items-start gap-4">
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
                  className="border-2 border-background shadow-sm"
                />

                <span
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 size-4 rounded-full border-[3px] border-background",
                    status ===
                      "ACTIVE" &&
                      "bg-emerald-500",
                    status ===
                      "LOCKED" &&
                      "bg-rose-500",
                    status ===
                      "INVITED" &&
                      "bg-sky-500",
                    status ===
                      "INACTIVE" &&
                      "bg-muted-foreground",
                  )}
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
                    {
                      displayName
                    }
                  </h1>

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

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <span>
                    {user.profile
                      ?.jobTitle ||
                      "No job title"}
                  </span>

                  <span>
                    •
                  </span>

                  <span>
                    {user.profile
                      ?.departmentName ||
                      "No department"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {primaryRole ? (
                    <RoleChip
                      roleCode={
                        primaryRole
                      }
                    />
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-amber-200 bg-amber-50 text-amber-800"
                    >
                      No role assigned
                    </Badge>
                  )}

                  {isVendor && (
                    <Badge variant="outline">
                      Vendor user
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isLocked &&
                canUnlock && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={
                      handleUnlock
                    }
                    className="gap-1.5"
                  >
                    <Unlock className="size-3.5" />
                    Unlock
                  </Button>
                )}

              {isInvited &&
                canInvite && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={
                      handleResendInvite
                    }
                    className="gap-1.5"
                  >
                    <Send className="size-3.5" />
                    Resend invite
                  </Button>
                )}

              {canResetPassword && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setShowResetConfirm(
                      true,
                    )
                  }
                  className="gap-1.5"
                >
                  <RotateCcw className="size-3.5" />
                  Reset password
                </Button>
              )}

              {canManageAccess && (
                <div className="flex h-9 items-center gap-2 rounded-md border border-border/70 px-3">
                  <Power className="size-3.5 text-muted-foreground" />

                  <span className="text-xs font-medium">
                    Access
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
              )}
            </div>
          </div>

          <div className="grid border-t border-border/60 bg-muted/10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="px-5 py-3.5">
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Username
              </p>

              <p className="mt-1 truncate text-sm font-semibold">
                @
                {
                  user.username
                }
              </p>
            </div>

            <div className="border-t border-border/60 px-5 py-3.5 sm:border-l sm:border-t-0">
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Employee ID
              </p>

              <p className="mt-1 truncate text-sm font-semibold">
                {user.employeeId ||
                  user.profile
                    ?.employeeId ||
                  "—"}
              </p>
            </div>

            <div className="border-t border-border/60 px-5 py-3.5 lg:border-l lg:border-t-0">
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                Email
              </p>

              <p className="mt-1 truncate text-sm font-semibold">
                {
                  user.email
                }
              </p>
            </div>

            <div className="border-t border-border/60 px-5 py-3.5 sm:border-l lg:border-t-0">
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                User type
              </p>

              <p className="mt-1 truncate text-sm font-semibold">
                {isVendor
                  ? "Vendor"
                  : "Internal staff"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Roles"
          value={
            activeRoles.length
          }
          helper={
            primaryRole ||
            "No role assigned"
          }
          icon={
            ShieldCheck
          }
          tone="blue"
          onClick={
            !isVendor
              ? () =>
                  handleTabChange(
                    "roles",
                  )
              : undefined
          }
        />

        <StatCard
          label="Access scope"
          value={
            activeScopes.length ||
            1
          }
          helper={
            scopeLabel
          }
          icon={
            Network
          }
          tone="green"
          onClick={
            !isVendor
              ? () =>
                  handleTabChange(
                    "access",
                  )
              : undefined
          }
        />

        <StatCard
          label="Permissions"
          value={
            permissionsCount
          }
          helper="Effective permissions"
          icon={
            KeyRound
          }
          tone="violet"
          onClick={() =>
            handleTabChange(
              "permissions",
            )
          }
        />

        <StatCard
          label="Active sessions"
          value={
            sessions.length
          }
          helper={
            sessions.length ===
            1
              ? "Current session"
              : "Current sessions"
          }
          icon={
            Activity
          }
          tone="amber"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/70 bg-card px-2 shadow-2xs">
        <div className="flex min-w-max items-center gap-1">
          {tabs
            .filter(
              (tab) =>
                !tab.hidden,
            )
            .map(
              (tab) => {
                const Icon =
                  tab.icon;

                const selected =
                  activeTab ===
                  tab.key;

                return (
                  <button
                    key={
                      tab.key
                    }
                    type="button"
                    onClick={() =>
                      handleTabChange(
                        tab.key,
                      )
                    }
                    className={cn(
                      "relative flex h-12 items-center gap-2 px-3 text-sm font-medium transition-colors",
                      selected
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" />

                    {
                      tab.label
                    }

                    {typeof tab.count ===
                      "number" &&
                      tab.count >
                        0 && (
                        <span
                          className={cn(
                            "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            selected
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {
                            tab.count
                          }
                        </span>
                      )}

                    {selected && (
                      <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />
                    )}
                  </button>
                );
              },
            )}
        </div>
      </div>

      {activeTab ===
        "overview" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <div className="space-y-5">
            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold">
                    Profile details
                  </h2>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Identity and organizational information.
                  </p>
                </div>

                {can(
                  "USER.UPDATE",
                ) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setIsEditOpen(
                        true,
                      )
                    }
                    className="gap-1.5 text-xs"
                  >
                    <Edit3 className="size-3.5" />
                    Edit
                  </Button>
                )}
              </div>

              <div className="grid sm:grid-cols-2">
                <div className="divide-y divide-border/50 sm:border-r sm:border-border/50">
                  <InfoRow
                    label="Full name"
                    value={
                      displayName
                    }
                    icon={
                      UserCog
                    }
                  />

                  <InfoRow
                    label="Username"
                    value={`@${user.username}`}
                    icon={
                      IdCard
                    }
                  />

                  <InfoRow
                    label="Email"
                    value={
                      user.email
                    }
                    icon={
                      Mail
                    }
                  />

                  <InfoRow
                    label="Phone"
                    value={
                      user.profile
                        ?.phoneNumber ||
                      "—"
                    }
                    icon={
                      UserCog
                    }
                  />
                </div>

                <div className="divide-y divide-border/50 border-t border-border/50 sm:border-t-0">
                  <InfoRow
                    label="Employee ID"
                    value={
                      user.employeeId ||
                      user.profile
                        ?.employeeId ||
                      "—"
                    }
                    icon={
                      IdCard
                    }
                  />

                  <InfoRow
                    label="Job title"
                    value={
                      user.profile
                        ?.jobTitle ||
                      "—"
                    }
                    icon={
                      UserCog
                    }
                  />

                  <InfoRow
                    label="Department"
                    value={
                      user.profile
                        ?.departmentName ||
                      "—"
                    }
                    icon={
                      Building2
                    }
                  />

                  <InfoRow
                    label="Section"
                    value={
                      user.profile
                        ?.sectionName ||
                      "—"
                    }
                    icon={
                      Building2
                    }
                  />
                </div>
              </div>
            </Card>

            <UserPanelCard title="Recent account activity">
              <UserPanelRow>
                <div className="flex w-full items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <CheckCircle2 className="size-4" />
                  </div>

                  <div>
                    <p className="text-sm font-medium">
                      Account created
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {user.createdAt
                        ? format(
                            new Date(
                              user.createdAt,
                            ),
                            "d MMM yyyy",
                          )
                        : "—"}
                    </p>
                  </div>
                </div>
              </UserPanelRow>

              <UserPanelRow>
                <div className="flex w-full items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Activity className="size-4" />
                  </div>

                  <div>
                    <p className="text-sm font-medium">
                      Last profile update
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {user.updatedAt
                        ? formatDistanceToNow(
                            new Date(
                              user.updatedAt,
                            ),
                            {
                              addSuffix:
                                true,
                            },
                          )
                        : "No recent update"}
                    </p>
                  </div>
                </div>
              </UserPanelRow>

              {user.failedLoginCount >
                0 && (
                <UserPanelRow>
                  <div className="flex w-full items-center gap-3">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                      <AlertTriangle className="size-4" />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        Failed sign-ins
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {
                          user.failedLoginCount
                        }{" "}
                        attempt
                        {user.failedLoginCount ===
                        1
                          ? ""
                          : "s"}
                      </p>
                    </div>
                  </div>
                </UserPanelRow>
              )}
            </UserPanelCard>
          </div>

          <div className="space-y-5">
            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="border-b border-border/60 px-5 py-4">
                <h2 className="text-sm font-semibold">
                  Account & security
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Sign-in, invitation and session controls.
                </p>
              </div>

              <div className="divide-y divide-border/50">
                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium">
                      OMS access
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {isActive
                        ? "Access is enabled"
                        : "Access is disabled"}
                    </p>
                  </div>

                  {canManageAccess ? (
                    <Switch
                      checked={
                        isActive
                      }
                      onCheckedChange={
                        handleToggleAccess
                      }
                    />
                  ) : (
                    <UserStatusBadge
                      user={
                        user
                      }
                      showIcon={
                        false
                      }
                      showDot
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium">
                      Invitation
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Created{" "}
                      {formatDistanceToNow(
                        new Date(
                          user.createdAt,
                        ),
                        {
                          addSuffix:
                            true,
                        },
                      )}
                    </p>
                  </div>

                  {isInvited &&
                    canInvite && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={
                          handleResendInvite
                        }
                        className="gap-1.5 text-xs"
                      >
                        <Send className="size-3.5" />
                        Resend
                      </Button>
                    )}
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium">
                      Active sessions
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {
                        sessions.length
                      }{" "}
                      session
                      {sessions.length ===
                      1
                        ? ""
                        : "s"}
                    </p>
                  </div>

                  {canRevokeSessions &&
                    sessions.length >
                      0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setShowSignOutConfirm(
                            true,
                          )
                        }
                        className="gap-1.5 text-xs"
                      >
                        <LogOut className="size-3.5" />
                        Sign out all
                      </Button>
                    )}
                </div>

                {isLocked && (
                  <div className="flex items-center justify-between gap-4 bg-rose-50/60 px-5 py-4 dark:bg-rose-950/20">
                    <div className="flex items-start gap-2.5">
                      <Lock className="mt-0.5 size-4 text-rose-600" />

                      <div>
                        <p className="text-sm font-semibold text-rose-800">
                          Account locked
                        </p>

                        <p className="text-xs text-rose-700/80">
                          {
                            user.failedLoginCount
                          }{" "}
                          failed sign-in attempts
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
                        className="gap-1.5 text-xs"
                      >
                        <Unlock className="size-3.5" />
                        Unlock
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>

            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="border-b border-border/60 px-5 py-4">
                <h2 className="text-sm font-semibold">
                  Security actions
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Credential and account controls.
                </p>
              </div>

              <div className="space-y-2 p-4">
                {canResetPassword && (
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() =>
                      setShowResetConfirm(
                        true,
                      )
                    }
                  >
                    <RotateCcw className="size-4" />
                    Send password reset link
                  </Button>
                )}

                {canForcePassword && (
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={() =>
                      setIsForceChangePasswordOpen(
                        true,
                      )
                    }
                  >
                    <KeyRound className="size-4" />
                    Force password change
                  </Button>
                )}

                {canRevokeSessions &&
                  sessions.length >
                    0 && (
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2"
                      onClick={() =>
                        setShowSignOutConfirm(
                          true,
                        )
                      }
                    >
                      <LogOut className="size-4" />
                      Sign out all sessions
                    </Button>
                  )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {!isVendor &&
        activeTab ===
          "roles" && (
          <Card className="border-border/70 shadow-2xs">
            <CardContent className="p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-base font-semibold">
                  Role assignments
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Select the roles this user should hold. Save when finished.
                </p>
              </div>

              <UserRolesSection
                user={
                  user
                }
                serverRoles={
                  serverRoles
                }
                stagedRoles={
                  stagedRoles
                }
                onToggleRole={
                  handleToggleRole
                }
                onUpdateRoleDates={
                  handleUpdateRoleDates
                }
              />
            </CardContent>
          </Card>
        )}

      {!isVendor &&
        activeTab ===
          "access" && (
          <Card className="border-border/70 shadow-2xs">
            <CardContent className="p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-base font-semibold">
                  Organizational access
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Control which part of the organization this user can see and work with.
                </p>
              </div>

              <UserScopeSection
                user={
                  user
                }
                serverScopes={
                  serverScopes
                }
                stagedScope={
                  stagedScope
                }
                onChangeScope={
                  setStagedScope
                }
              />
            </CardContent>
          </Card>
        )}

      {activeTab ===
        "permissions" && (
        <UserPermissionsList
          userId={
            userId
          }
          effectiveData={
            effectivePerms
          }
          isLoading={
            isPermsLoading
          }
          onOpenOverrideDialog={() =>
            setIsAddOverrideOpen(
              true,
            )
          }
        />
      )}

      {activeTab ===
        "delegations" && (
        <UserDelegationsPanel
          userId={
            userId
          }
          userName={
            displayName
          }
          delegations={
            delegations
          }
          onOpenCreateDialog={() =>
            setIsCreateDelegationOpen(
              true,
            )
          }
        />
      )}

      {activeTab ===
        "activity" && (
        <UserActivityTimeline
          userId={
            userId
          }
          createdAt={
            user.createdAt
          }
          updatedAt={
            user.updatedAt
          }
          failedLoginCount={
            user.failedLoginCount
          }
          lockedUntil={
            user.lockedUntil
          }
        />
      )}

      <EditUserDialog
        open={
          isEditOpen
        }
        onOpenChange={
          setIsEditOpen
        }
        user={
          user
        }
      />

      <ForceChangePasswordDialog
        open={
          isForceChangePasswordOpen
        }
        onOpenChange={
          setIsForceChangePasswordOpen
        }
        user={
          user
        }
      />

      <AddOverrideDialog
        open={
          isAddOverrideOpen
        }
        onOpenChange={
          setIsAddOverrideOpen
        }
        userId={
          userId
        }
        userName={
          displayName
        }
      />

      <CreateDelegationDialog
        open={
          isCreateDelegationOpen
        }
        onOpenChange={
          setIsCreateDelegationOpen
        }
        fromUserId={
          userId
        }
        fromUserName={
          displayName
        }
      />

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
              The user will no longer be able to access OMS until the account is reactivated.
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
          showResetConfirm
        }
        onOpenChange={
          setShowResetConfirm
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send password reset link?
            </AlertDialogTitle>

            <AlertDialogDescription>
              A secure reset link will be sent to{" "}
              {user.email}.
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
              All active sessions for{" "}
              {displayName}{" "}
              will be revoked.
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
            >
              Sign out all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          showDiscardConfirm
        }
        onOpenChange={
          setShowDiscardConfirm
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Leave without saving?
            </AlertDialogTitle>

            <AlertDialogDescription>
              You have unsaved changes on this tab.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setShowDiscardConfirm(
                  false,
                );

                setNextTab(
                  null,
                );
              }}
            >
              Stay here
            </AlertDialogCancel>

            <Button
              variant="outline"
              onClick={() => {
                resetCurrentStage();

                setShowDiscardConfirm(
                  false,
                );

                if (
                  nextTab
                ) {
                  navigateToTab(
                    nextTab,
                  );
                }

                setNextTab(
                  null,
                );
              }}
            >
              Discard changes
            </Button>

            <AlertDialogAction
              onClick={async () => {
                await handleSave();

                setShowDiscardConfirm(
                  false,
                );

                if (
                  nextTab
                ) {
                  navigateToTab(
                    nextTab,
                  );
                }

                setNextTab(
                  null,
                );
              }}
            >
              Save and continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function UserDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-5 p-6">
          <div className="h-48 animate-pulse rounded-xl border border-border/60 bg-card/60" />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
            <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
            <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
            <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          </div>
        </div>
      }
    >
      <UserDetailPageContent />
    </React.Suspense>
  );
}