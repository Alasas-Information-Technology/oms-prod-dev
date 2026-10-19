"use client";

<<<<<<< HEAD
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
import { Card, CardContent } from "@/components/ui/card";
import {
  PageBarActions,
  PageBarBreadcrumbs,
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/components/ui/utils";
import { AddOverrideDialog } from "@/components/users2/AddOverrideDialog";
import { CreateDelegationDialog } from "@/components/users2/CreateDelegationDialog";
import { EditUserDialog } from "@/components/users2/EditUserDialog";
import { ForceChangePasswordDialog } from "@/components/users2/ForceChangePasswordDialog";
import { RoleChip } from "@/components/users2/RoleChip";
import { UserActivityTimeline } from "@/components/users2/UserActivityTimeline";
import { UserAvatar } from "@/components/users2/UserAvatar";
import { UserKpiCard } from "@/components/users2/UserKpiCard";
import { UserDelegationsPanel } from "@/components/users2/UserDelegationsPanel";
import { UserPanelCard, UserPanelRow } from "@/components/users2/UserPanelCard";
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
import { format, formatDistanceToNow } from "date-fns";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock3,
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
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

const EMPTY_ROLES: IUserRoleAssignmentDto[] = [];
const EMPTY_SCOPES: IUserScopeAssignmentDto[] = [];
const EMPTY_ARRAY: any[] = [];

type TabKey =
  | "overview"
  | "roles"
  | "access"
  | "permissions"
  | "delegations"
  | "activity";

type InfoTone = "blue" | "teal" | "violet" | "green";

interface InfoRowProps {
  label: string;
  value?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: InfoTone;
}

const INFO_TONES: Record<InfoTone, string> = {
  blue: "border-[#C9D7F7] bg-[#EEF4FF] text-[#6685D5]",
  teal: "border-[#BDE9E1] bg-[#EAFBF7] text-[#34C3AE]",
  violet: "border-[#D8D4FA] bg-[#F4F2FF] text-[#7474C1]",
  green: "border-[#BDEED7] bg-[#F0FFF8] text-[#16A875]",
};

function InfoRow({
  label,
  value,
  icon: Icon,
  tone = "blue",
}: InfoRowProps) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-5 py-3">
      {Icon && (
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border",
            INFO_TONES[tone],
          )}
        >
          <Icon className="size-3.5" />
        </div>
      )}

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

function UserDetailPageContent() {
  const params = useParams();
  const userId = params?.id as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = usePermission();
  const { setCustomCrumbs } = usePageBarDispatch();

  const tabParam = searchParams.get("tab");

  const activeTab: TabKey = React.useMemo(() => {
    if (!tabParam) return "overview";
    if (tabParam === "scope" || tabParam === "access") return "access";
    if (tabParam === "roles") return "roles";
    if (tabParam === "permissions") return "permissions";
    if (tabParam === "delegations") return "delegations";
    if (tabParam === "activity") return "activity";
    return "overview";
  }, [tabParam]);

  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isAddOverrideOpen, setIsAddOverrideOpen] = React.useState(false);
  const [isCreateDelegationOpen, setIsCreateDelegationOpen] =
    React.useState(false);
  const [
    isForceChangePasswordOpen,
    setIsForceChangePasswordOpen,
  ] = React.useState(false);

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

  const [
    pendingTabTransition,
    setPendingTabTransition,
  ] = React.useState<TabKey | null>(null);

  const [
    showTabUnsavedModal,
    setShowTabUnsavedModal,
  ] = React.useState(false);

  const [
    showDangerousRoleModal,
    setShowDangerousRoleModal,
  ] = React.useState(false);

  const [
    isSaving,
    setIsSaving,
  ] = React.useState(false);

  const {
    data: user,
    isLoading: isUserLoading,
    isError: isUserError,
    refetch: refetchUser,
  } = useUserDetail(userId);

  const {
    data: serverRolesData,
    refetch: refetchRoles,
  } = useUserRoles(userId);

  const serverRoles: IUserRoleAssignmentDto[] =
    Array.isArray(serverRolesData)
      ? serverRolesData
      : Array.isArray((serverRolesData as any)?.data)
        ? (serverRolesData as any).data
        : EMPTY_ROLES;

  const {
    data: serverScopesData,
    refetch: refetchScopes,
  } = useUserScopes(userId);

  const serverScopes: IUserScopeAssignmentDto[] =
    Array.isArray(serverScopesData)
      ? serverScopesData
      : Array.isArray((serverScopesData as any)?.data)
        ? (serverScopesData as any).data
        : EMPTY_SCOPES;

  const {
    data: effectivePerms,
    isLoading: isPermsLoading,
    refetch: refetchPerms,
  } = useEffectivePermissions(userId);

  const {
    data: delegationsData,
  } = useUserDelegations(userId);

  const delegations: IDelegationDto[] =
    Array.isArray(delegationsData)
      ? delegationsData
      : Array.isArray((delegationsData as any)?.data)
        ? (delegationsData as any).data
        : EMPTY_ARRAY;

  const {
    data: sessionsData,
  } = useUserSessions(userId, {
    enabled:
      Boolean(userId) &&
      (can("USER.UPDATE") || can("USER.DEACTIVATE")),
  });

  const sessions =
    Array.isArray(sessionsData)
      ? sessionsData
      : Array.isArray((sessionsData as any)?.data)
        ? (sessionsData as any).data
        : EMPTY_ARRAY;

  const activeSessionCount =
    sessions.length;

  const displayName =
    user
      ? user.profile?.displayName ||
        `${user.profile?.firstName || ""} ${
          user.profile?.lastName || ""
        }`.trim() ||
        user.username
      : "User Details";

  React.useEffect(() => {
    if (user) {
      setCustomCrumbs([
        {
          label: "Administration",
          href: "/app/administration/users2",
        },
        {
          label: "Users",
          href: `/app/administration/users2?selected=${userId}`,
        },
        {
          label: displayName,
          isCurrent: true,
        },
      ]);
    }

    return () =>
      setCustomCrumbs(null);
  }, [
    user,
    userId,
    displayName,
    setCustomCrumbs,
  ]);

  const [
    stagedRoles,
    setStagedRoles,
  ] = React.useState<Map<string, StagedRoleState>>(
    new Map(),
  );

  const [
    stagedScope,
    setStagedScope,
  ] = React.useState<StagedScopeState>({
    levelCode: "SELF_ONLY",
    scopeDefinitionId: "",
    orgUnitId: null,
    orgUnitName: null,
  });

  React.useEffect(() => {
    if (!serverRolesData) return;

    const rolesList:
      IUserRoleAssignmentDto[] =
      Array.isArray(serverRolesData)
        ? serverRolesData
        : Array.isArray(
              (serverRolesData as any)?.data,
            )
          ? (serverRolesData as any).data
          : [];

    const next =
      new Map<string, StagedRoleState>();

    rolesList.forEach((role) => {
      if (role.isActive !== false) {
        next.set(role.roleCode, {
          roleCode: role.roleCode,
          roleId: role.roleId,
          isAssigned: true,
          effectiveFrom: role.effectiveFrom,
          effectiveTo:
            role.effectiveTo ||
            undefined,
        });
      }
    });

    setStagedRoles(next);
  }, [serverRolesData]);

  React.useEffect(() => {
    if (!serverScopesData) return;

    const scopesList:
      IUserScopeAssignmentDto[] =
      Array.isArray(serverScopesData)
        ? serverScopesData
        : Array.isArray(
              (serverScopesData as any)?.data,
            )
          ? (serverScopesData as any).data
          : [];

    const activeScope =
      scopesList.find(
        (scope) =>
          scope.isActive !== false,
      );

    if (!activeScope) {
      setStagedScope({
        levelCode: "SELF_ONLY",
        scopeDefinitionId: "",
        orgUnitId: null,
        orgUnitName: null,
      });

      return;
    }

    const code =
      (
        activeScope.scopeCode ||
        ""
      ).toUpperCase();

    let levelCode:
      StagedScopeState["levelCode"] =
      "SELF_ONLY";

    if (
      code === "GLOBAL" ||
      code === "ORGANIZATION"
    ) {
      levelCode = "GLOBAL";
    } else if (
      code === "BUSINESS_UNIT"
    ) {
      levelCode = "BUSINESS_UNIT";
    } else if (
      code === "DEPARTMENT"
    ) {
      levelCode = "DEPARTMENT";
    } else if (
      code === "SECTION"
    ) {
      levelCode = "SECTION";
    }

    const definition =
      SCOPE_LEVEL_DEFINITIONS.find(
        (item) =>
          item.code === levelCode,
      );

    setStagedScope({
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
    });
  }, [serverScopesData]);

  const isRolesDirty =
    React.useMemo(() => {
      const serverActive =
        serverRoles.filter(
          (role) =>
            role.isActive !== false,
        );

      const stagedActive =
        Array.from(
          stagedRoles.values(),
        ).filter(
          (role) =>
            role.isAssigned,
        );

      if (
        serverActive.length !==
        stagedActive.length
      ) {
        return true;
      }

      for (
        const staged
        of stagedActive
      ) {
        const found =
          serverActive.find(
            (role) =>
              role.roleCode ===
              staged.roleCode,
          );

        if (!found) {
          return true;
        }

        if (
          staged.effectiveFrom !==
          found.effectiveFrom
        ) {
          return true;
        }

        if (
          staged.effectiveTo !==
          (
            found.effectiveTo ||
            undefined
          )
        ) {
          return true;
        }
      }

      return false;
    }, [
      serverRoles,
      stagedRoles,
    ]);

  const isScopeDirty =
    React.useMemo(() => {
      const activeServerScope =
        serverScopes.find(
          (scope) =>
            scope.isActive !== false,
        );

      if (
        !activeServerScope &&
        stagedScope.levelCode ===
          "SELF_ONLY"
      ) {
        return false;
      }

      if (
        !activeServerScope &&
        stagedScope.levelCode !==
          "SELF_ONLY"
      ) {
        return true;
      }

      if (
        activeServerScope &&
        stagedScope.levelCode ===
          "SELF_ONLY"
      ) {
        return true;
      }

      if (activeServerScope) {
        const code =
          activeServerScope.scopeCode.toUpperCase();

        let serverLevel:
          StagedScopeState["levelCode"] =
          "SELF_ONLY";

        if (
          code === "GLOBAL" ||
          code === "ORGANIZATION"
        ) {
          serverLevel = "GLOBAL";
        } else if (
          code === "BUSINESS_UNIT"
        ) {
          serverLevel =
            "BUSINESS_UNIT";
        } else if (
          code === "DEPARTMENT"
        ) {
          serverLevel =
            "DEPARTMENT";
        } else if (
          code === "SECTION"
        ) {
          serverLevel =
            "SECTION";
        }

        if (
          serverLevel !==
          stagedScope.levelCode
        ) {
          return true;
        }

        const serverOrgUnitId =
          activeServerScope.orgUnitId ||
          activeServerScope.departmentId ||
          activeServerScope.businessUnitId ||
          activeServerScope.sectionId ||
          null;

        if (
          serverOrgUnitId !==
          (
            stagedScope.orgUnitId ||
            null
          )
        ) {
          return true;
        }
      }

      return false;
    }, [
      serverScopes,
      stagedScope,
    ]);

  const isCurrentTabDirty =
    (
      activeTab === "roles" &&
      isRolesDirty
    ) ||
    (
      activeTab === "access" &&
      isScopeDirty
    );

  const permissionsCount =
    React.useMemo(() => {
      if (!effectivePerms) {
        return 0;
      }

      if (
        Array.isArray(
          (effectivePerms as any)
            .permissions,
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
        return (
          effectivePerms as any
        ).length;
      }

      if (
        Array.isArray(
          (effectivePerms as any)
            .data,
        )
      ) {
        return (
          effectivePerms as any
        ).data.length;
      }

      return 0;
    }, [
      effectivePerms,
    ]);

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

  const navigateToTab = (
    newTab: TabKey,
  ) => {
    const nextParams =
      new URLSearchParams(
        searchParams.toString(),
      );

    nextParams.set(
      "tab",
      newTab,
    );

    router.replace(
      `/app/administration/users2/${userId}?${nextParams.toString()}`,
      {
        scroll: false,
      },
    );
  };

  const handleTabChange = (
    targetTab: string,
  ) => {
    const newTab =
      (
        targetTab === "scope"
          ? "access"
          : targetTab
      ) as TabKey;

    if (
      newTab === activeTab
    ) {
      return;
    }

    if (
      isCurrentTabDirty
    ) {
      setPendingTabTransition(
        newTab,
      );

      setShowTabUnsavedModal(
        true,
      );

      return;
    }

    navigateToTab(
      newTab,
    );
  };

  const handleDiscardCurrentTab =
    () => {
      if (
        activeTab === "roles"
      ) {
        const next =
          new Map<
            string,
            StagedRoleState
          >();

        serverRoles.forEach(
          (role) => {
            if (
              role.isActive !== false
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

        setStagedRoles(
          next,
        );

        return;
      }

      if (
        activeTab === "access"
      ) {
        const activeScope =
          serverScopes.find(
            (scope) =>
              scope.isActive !==
              false,
          );

        if (!activeScope) {
          setStagedScope({
            levelCode:
              "SELF_ONLY",

            scopeDefinitionId:
              "",

            orgUnitId:
              null,

            orgUnitName:
              null,
          });

          return;
        }

        const code =
          activeScope.scopeCode.toUpperCase();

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
          code ===
          "SECTION"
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

        setStagedScope({
          levelCode,

          scopeDefinitionId:
            activeScope
              .scopeDefinitionId ||
            definition
              ?.scopeDefinitionId ||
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
        });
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

        const existing =
          next.get(
            roleCode,
          );

        if (
          existing?.isAssigned
        ) {
          next.set(
            roleCode,
            {
              ...existing,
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
                existing
                  ?.effectiveFrom,

              effectiveTo:
                existing
                  ?.effectiveTo,
            },
          );
        }

        return next;
      },
    );
  };

  const handleUpdateRoleDates =
    (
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

          const existing =
            next.get(
              roleCode,
            );

          next.set(
            roleCode,
            {
              roleCode,

              roleId,

              isAssigned:
                existing
                  ? existing.isAssigned
                  : true,

              effectiveFrom,

              effectiveTo,
            },
          );

          return next;
        },
      );
    };

  const handleSaveCurrentTab =
    async () => {
      if (!userId) {
        return;
      }

      if (
        activeTab ===
        "roles"
      ) {
        const activeCount =
          Array.from(
            stagedRoles.values(),
          ).filter(
            (role) =>
              role.isAssigned,
          ).length;

        if (
          activeCount === 0 &&
          serverRoles.filter(
            (role) =>
              role.isActive !==
              false,
          ).length > 0
        ) {
          setShowDangerousRoleModal(
            true,
          );

          return;
        }
      }

      await executeSave();
    };

  const executeSave =
    async () => {
      setIsSaving(
        true,
      );

      try {
        if (
          activeTab ===
          "roles"
        ) {
          const serverMap =
            new Map(
              serverRoles.map(
                (role) => [
                  role.roleCode,
                  role,
                ],
              ),
            );

          for (
            const [
              code,
              staged,
            ] of Array.from(
              stagedRoles.entries(),
            )
          ) {
            const serverRole =
              serverMap.get(
                code,
              );

            if (
              staged.isAssigned
            ) {
              const needsUpdate =
                !serverRole ||
                serverRole.isActive ===
                  false ||
                serverRole.effectiveFrom !==
                  staged.effectiveFrom ||
                (
                  serverRole.effectiveTo ||
                  undefined
                ) !==
                  staged.effectiveTo;

              if (
                needsUpdate
              ) {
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
              serverRole &&
              serverRole.isActive !==
                false
            ) {
              await revokeRoleMutation.mutateAsync(
                {
                  userId,

                  roleId:
                    serverRole.roleId,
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
        }

        if (
          activeTab ===
          "access"
        ) {
          if (
            stagedScope.levelCode ===
            "SELF_ONLY"
          ) {
            for (
              const scope
              of serverScopes.filter(
                (item) =>
                  item.isActive !==
                  false,
              )
            ) {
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

            for (
              const scope
              of serverScopes.filter(
                (item) =>
                  item.isActive !==
                  false,
              )
            ) {
              if (
                scope.scopeDefinitionId !==
                  stagedScope.scopeDefinitionId ||
                scope.orgUnitId !==
                  stagedScope.orgUnitId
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
            "Organizational visibility updated successfully.",
          );

          await Promise.all([
            refetchScopes(),
            refetchPerms(),
            refetchUser(),
          ]);
        }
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
      } finally {
        setIsSaving(
          false,
        );
      }
    };

  const handleToggleActive =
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
          userId,
        );

        toast.success(
          `Account unlocked for ${displayName}.`,
        );

        refetchUser();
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

  const handleConfirmResetPassword =
    async () => {
      try {
        setShowResetPasswordConfirm(
          false,
        );

        await resetPasswordMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Password reset invitation sent to ${user?.email}.`,
        );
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

  const handleConfirmSignOutAll =
    async () => {
      try {
        setShowSignOutConfirm(
          false,
        );

        await revokeSessionsMutation.mutateAsync(
          userId,
        );

        toast.success(
          `Signed out everywhere for ${displayName}.`,
        );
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

  if (isUserLoading) {
    return (
      <div className="space-y-5 p-6">
        <div className="h-48 animate-pulse rounded-xl border border-border/60 bg-card/60" />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
          <div className="h-28 animate-pulse rounded-xl border border-border/60 bg-card/60" />
        </div>

        <div className="h-80 animate-pulse rounded-xl border border-border/60 bg-card/60" />
      </div>
    );
  }

  if (
    isUserError ||
    !user
  ) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-16 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-xl border border-[#C9D7F7] bg-[#EEF4FF] text-[#6685D5] shadow-xs">
          <Users className="size-8" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold text-foreground">
            Person not found
          </h2>

          <p className="text-sm leading-relaxed text-muted-foreground">
            The requested account could not be found or is no longer available in the organizational directory.
          </p>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Link href="/app/administration/users2">
            <ArrowLeft className="size-3.5" />

            Back to people list
          </Link>
        </Button>
      </div>
    );
  }

  const userStatus =
    computeUserStatus(
      user,
    );

  const isLocked =
    userStatus ===
    "LOCKED";

  const isInvited =
    userStatus ===
    "INVITED";

  const isActive =
    Boolean(
      user.isActive,
    );

  const isVendor =
    user.userType ===
    "VENDOR";

  const activeRoleList =
    serverRoles.filter(
      (role) =>
        role.isActive !==
        false,
    );

  const primaryRoleCode =
    activeRoleList[0]
      ?.roleCode ||
    user.roles?.[0];

  const activeRolesCount =
    activeRoleList.length;

  const activeScopeList =
    serverScopes.filter(
      (scope) =>
        scope.isActive !==
        false,
    );

  const primaryScope =
    activeScopeList[0];

  const activeScopesCount =
    activeScopeList.length;

  const activeDelegationsList =
    delegations.filter(
      (
        delegation:
          IDelegationDto,
      ) =>
        delegation.isActive,
    );

  const delegationsCount =
    activeDelegationsList.length;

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
=======
import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";

export default function User2DetailRedirect() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = params?.id as string;

  React.useEffect(() => {
    const q = searchParams.toString();
    const target = q
      ? `/app/administration/users/${userId}?${q}`
      : `/app/administration/users/${userId}`;
    router.replace(target);
  }, [router, searchParams, userId]);
>>>>>>> c8c8ab7797498b56b13b7543776e9ef9b294850b

  const invitationSent =
    user.createdAt
      ? formatDistanceToNow(
          new Date(
            user.createdAt,
          ),
          {
            addSuffix: true,
          },
        )
      : "Not available";

  const lastProfileChange =
    user.updatedAt
      ? formatDistanceToNow(
          new Date(
            user.updatedAt,
          ),
          {
            addSuffix: true,
          },
        )
      : "No recent update";

  const scopeLabel =
    primaryScope
      ? primaryScope.orgUnitName ||
        (
          primaryScope as any
        ).scopeName ||
        primaryScope.scopeCode ||
        "Assigned scope"
      : "Self only";

  const tabs:
    Array<{
      key: TabKey;
      label: string;
      icon:
        React.ComponentType<{
          className?: string;
        }>;
      count?: number;
      hide?: boolean;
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
          activeRolesCount,
        hide: isVendor,
      },
      {
        key: "access",
        label: "Access",
        icon: Network,
        count:
          activeScopesCount,
        hide: isVendor,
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
          delegationsCount,
      },
      {
        key: "activity",
        label: "Activity",
        icon: Activity,
      },
    ];

  const visibleTabs =
    tabs.filter(
      (tab) =>
        !tab.hide,
    );

  return (
<<<<<<< HEAD
    <div className="space-y-5 p-6 animate-in fade-in-50 duration-200">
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
            href:
              "/app/administration/users2",
          },
          {
            label:
              displayName,
            isCurrent:
              true,
          },
        ]}
      />

      <PageBarActions>
        <div className="flex items-center gap-2">
          {isCurrentTabDirty && (
            <div className="flex items-center gap-2 animate-in fade-in-50">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={
                  handleDiscardCurrentTab
                }
                disabled={
                  isSaving
                }
                className="h-9"
              >
                Cancel
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={
                  handleSaveCurrentTab
                }
                disabled={
                  isSaving
                }
                className="h-9 gap-1.5 shadow-xs"
              >
                <Save className="size-3.5" />

                {isSaving
                  ? "Saving..."
                  : "Save changes"}
              </Button>
            </div>
          )}

          {can(
            "USER.UPDATE",
          ) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setIsEditOpen(
                  true,
                )
              }
              className="h-9 gap-1.5"
            >
              <Edit3 className="size-3.5" />

              Edit profile
            </Button>
          )}
        </div>
      </PageBarActions>

      <div>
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

              <div className="min-w-0 pt-0.5">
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

                  <span className="hidden sm:inline">
                    •
                  </span>

                  <span>
                    {user.profile
                      ?.departmentName ||
                      "No department"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {primaryRoleCode ? (
                    <RoleChip
                      roleCode={
                        primaryRoleCode
                      }
                    />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                      <span className="size-1.5 rounded-full bg-amber-500" />

                      No role assigned
                    </span>
                  )}

                  {activeRolesCount >
                    1 && (
                    <Badge
                      variant="outline"
                      className="border-[#D8D4FA] bg-[#F4F2FF] text-xs text-[#51468C]"
                    >
                      +
                      {activeRolesCount -
                        1}{" "}
                      more
                    </Badge>
                  )}

                  {isVendor && (
                    <Badge
                      variant="outline"
                      className="border-amber-200 bg-amber-50 text-amber-800"
                    >
                      Vendor user
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {isLocked &&
                canUnlock && (
                  <Button
                    variant="outline"
                    onClick={
                      handleUnlock
                    }
                    disabled={
                      unlockMutation.isPending
                    }
                    className="h-9 gap-2"
                  >
                    <Unlock className="size-4" />

                    {unlockMutation.isPending
                      ? "Unlocking..."
                      : "Unlock"}
                  </Button>
                )}

              {isInvited &&
                canInvite && (
                  <Button
                    variant="outline"
                    onClick={
                      handleResendInvite
                    }
                    disabled={
                      inviteMutation.isPending
                    }
                    className="h-9 gap-2"
                  >
                    <Send className="size-4" />

                    {inviteMutation.isPending
                      ? "Sending..."
                      : "Resend invite"}
                  </Button>
                )}

              {canResetPassword && (
                <Button
                  variant="outline"
                  onClick={() =>
                    setShowResetPasswordConfirm(
                      true,
                    )
                  }
                  className="h-9 gap-2"
                >
                  <RotateCcw className="size-4" />

                  Reset password
                </Button>
              )}

              {canManageActive && (
                <div className="flex h-9 items-center gap-2 rounded-md border border-border/70 bg-background px-3">
                  <Power className="size-3.5 text-muted-foreground" />

                  <span className="text-xs font-medium text-foreground">
                    Access
                  </span>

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
                </div>
              )}
            </div>
          </div>

          <div className="grid border-t border-border/60 bg-muted/10 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-border/60">
            <div className="px-5 py-3.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Username
              </p>

              <p className="mt-1 truncate text-sm font-semibold text-foreground">
                @{user.username}
              </p>
            </div>

            <div className="border-t border-border/60 px-5 py-3.5 sm:border-l sm:border-t-0 lg:border-l-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Employee ID
              </p>

              <p className="mt-1 truncate text-sm font-semibold text-foreground">
                {user.profile
                  ?.employeeId ||
                  "—"}
              </p>
            </div>

            <div className="border-t border-border/60 px-5 py-3.5 lg:border-t-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Email
              </p>

              <p className="mt-1 truncate text-sm font-semibold text-foreground">
                {
                  user.email
                }
              </p>
            </div>

            <div className="border-t border-border/60 px-5 py-3.5 sm:border-l lg:border-l-0 lg:border-t-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                User type
              </p>

              <p className="mt-1 truncate text-sm font-semibold text-foreground">
                {isVendor
                  ? "Vendor"
                  : "Internal staff"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* NEW USER KPI CARDS */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <UserKpiCard
          title="Roles"
          count={
            activeRolesCount
          }
          caption={
            primaryRoleCode ||
            "No role assigned"
          }
          Icon={
            ShieldCheck
          }
          color="#2b7fff"
          iconColor="text-blue-500 dark:text-blue-400"
          iconBg="bg-blue-500/20"
          isActive={
            activeTab ===
            "roles"
          }
          onClick={
            !isVendor
              ? () =>
                  handleTabChange(
                    "roles",
                  )
              : undefined
          }
        />

        <UserKpiCard
          title="Access Scope"
          count={
            activeScopesCount ||
            1
          }
          caption={
            scopeLabel
          }
          Icon={
            Network
          }
          color="#00d492"
          iconColor="text-emerald-600 dark:text-emerald-400"
          iconBg="bg-emerald-500/20"
          isActive={
            activeTab ===
            "access"
          }
          onClick={
            !isVendor
              ? () =>
                  handleTabChange(
                    "access",
                  )
              : undefined
          }
        />

        <UserKpiCard
          title="Permissions"
          count={
            permissionsCount
          }
          caption="Effective permissions"
          Icon={
            KeyRound
          }
          color="#7474C1"
          iconColor="text-violet-600 dark:text-violet-400"
          iconBg="bg-violet-500/20"
          isActive={
            activeTab ===
            "permissions"
          }
          onClick={() =>
            handleTabChange(
              "permissions",
            )
          }
        />

        <UserKpiCard
          title="Active Sessions"
          count={
            activeSessionCount
          }
          caption={
            activeSessionCount ===
            1
              ? "Current session"
              : "Current sessions"
          }
          Icon={
            Activity
          }
          color="#ffb900"
          iconColor="text-amber-600 dark:text-amber-400"
          iconBg="bg-amber-500/20"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/70 bg-card px-2 shadow-2xs">
        <div className="flex min-w-max items-center gap-1">
          {visibleTabs.map(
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

                  <span>
                    {
                      tab.label
                    }
                  </span>

                  {typeof tab.count ===
                    "number" &&
                    tab.count >
                      0 && (
                    <span
                      className={cn(
                        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold",

                        selected
                          ? "bg-[#E8EFFF] text-[#18366F]"
                          : "bg-[#F4F2FF] text-[#625A96]",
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
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)] animate-in fade-in-30">
          <div className="space-y-5">
            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Profile details
                  </h2>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Identity and organizational information for this user.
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
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Edit3 className="size-3.5" />

                    Edit
                  </Button>
                )}
              </div>

              <div className="grid divide-y divide-border/50 sm:grid-cols-2 sm:divide-y-0">
                <div className="divide-y divide-border/50 sm:border-r sm:border-border/50">
                  <InfoRow
                    label="Full name"
                    value={
                      displayName
                    }
                    icon={
                      UserCog
                    }
                    tone="blue"
                  />

                  <InfoRow
                    label="Username"
                    value={`@${user.username}`}
                    icon={
                      IdCard
                    }
                    tone="teal"
                  />

                  <InfoRow
                    label="Email"
                    value={
                      user.email
                    }
                    icon={
                      Mail
                    }
                    tone="violet"
                  />
                </div>

                <div className="divide-y divide-border/50 border-t border-border/50 sm:border-t-0">
                  <InfoRow
                    label="Employee ID"
                    value={
                      user.profile
                        ?.employeeId ||
                      "—"
                    }
                    icon={
                      IdCard
                    }
                    tone="violet"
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
                    tone="blue"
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
                    tone="teal"
                  />
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Access overview
                  </h2>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Current role, organizational visibility and permission summary.
                  </p>
                </div>
              </div>

              <div className="grid gap-0 md:grid-cols-3 md:divide-x md:divide-border/50">
                <button
                  type="button"
                  disabled={
                    isVendor
                  }
                  onClick={() =>
                    !isVendor &&
                    handleTabChange(
                      "roles",
                    )
                  }
                  className="p-5 text-left transition-colors hover:bg-muted/30 disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <ShieldCheck className="size-4" />

                    Roles
                  </div>

                  <p className="mt-3 text-lg font-semibold text-foreground">
                    {
                      activeRolesCount
                    }
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {primaryRoleCode ||
                      "No role assigned"}
                  </p>
                </button>

                <button
                  type="button"
                  disabled={
                    isVendor
                  }
                  onClick={() =>
                    !isVendor &&
                    handleTabChange(
                      "access",
                    )
                  }
                  className="border-t border-border/50 p-5 text-left transition-colors hover:bg-muted/30 disabled:cursor-default disabled:hover:bg-transparent md:border-t-0"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <Network className="size-4" />

                    Visibility
                  </div>

                  <p className="mt-3 text-lg font-semibold text-foreground">
                    {activeScopesCount >
                    0
                      ? activeScopesCount
                      : "Self"}
                  </p>

                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {
                      scopeLabel
                    }
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleTabChange(
                      "permissions",
                    )
                  }
                  className="border-t border-border/50 p-5 text-left transition-colors hover:bg-muted/30 md:border-t-0"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <KeyRound className="size-4" />

                    Permissions
                  </div>

                  <p className="mt-3 text-lg font-semibold text-foreground">
                    {
                      permissionsCount
                    }
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Effective access rights
                  </p>
                </button>
              </div>
            </Card>

            <UserPanelCard
              title="Recent activity"
              headerAction={
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() =>
                    handleTabChange(
                      "activity",
                    )
                  }
                >
                  View full activity
                </button>
              }
            >
              <UserPanelRow>
                <div className="flex w-full items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <CheckCircle2 className="size-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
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

              {user.updatedAt &&
                user.updatedAt !==
                  user.createdAt && (
                  <UserPanelRow>
                    <div className="flex w-full items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                        <Clock3 className="size-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground">
                          Profile or access updated
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {
                            lastProfileChange
                          }
                        </p>
                      </div>
                    </div>
                  </UserPanelRow>
                )}

              {!!user.failedLoginCount &&
                user.failedLoginCount >
                  0 && (
                  <UserPanelRow>
                    <div className="flex w-full items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                        <AlertTriangle className="size-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
                          Failed sign-in attempts
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {
                            user.failedLoginCount
                          }{" "}
                          recorded attempt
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
                <h2 className="text-sm font-semibold text-foreground">
                  Account & security
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Sign-in status, invitation and session controls.
                </p>
              </div>

              <div className="divide-y divide-border/50">
                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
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

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        OMS access
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {isActive
                          ? "Access is enabled"
                          : "Access is disabled"}
                      </p>
                    </div>
                  </div>

                  {canManageActive ? (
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

                <div className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Invitation
                      </p>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Sent{" "}
                        {
                          invitationSent
                        }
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
                          disabled={
                            inviteMutation.isPending
                          }
                          className="h-8 gap-1.5 text-xs"
                        >
                          <Send className="size-3.5" />

                          Resend
                        </Button>
                      )}
                  </div>
                </div>

                <div className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Active sessions
                      </p>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {
                          activeSessionCount
                        }{" "}
                        active session
                        {activeSessionCount ===
                        1
                          ? ""
                          : "s"}
                      </p>
                    </div>

                    {canRevokeSessions &&
                      activeSessionCount >
                        0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setShowSignOutConfirm(
                              true,
                            )
                          }
                          className="h-8 gap-1.5 text-xs"
                        >
                          <LogOut className="size-3.5" />

                          Sign out all
                        </Button>
                      )}
                  </div>
                </div>

                {isLocked && (
                  <div className="bg-rose-50/60 px-5 py-4 dark:bg-rose-950/20">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <Lock className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />

                        <div>
                          <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                            Account locked
                          </p>

                          <p className="mt-0.5 text-xs text-rose-700/80 dark:text-rose-400">
                            {user.failedLoginCount ||
                              5}{" "}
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
                          disabled={
                            unlockMutation.isPending
                          }
                          className="h-8 gap-1.5 border-rose-200 bg-background text-xs text-rose-700 dark:border-rose-900 dark:text-rose-300"
                        >
                          <Unlock className="size-3.5" />

                          Unlock
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>

            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="border-b border-border/60 px-5 py-4">
                <h2 className="text-sm font-semibold text-foreground">
                  Security actions
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Password and session controls for this account.
                </p>
              </div>

              <div className="space-y-2 p-4">
                {canResetPassword && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setShowResetPasswordConfirm(
                        true,
                      )
                    }
                    className="w-full justify-start gap-2"
                  >
                    <RotateCcw className="size-4 text-muted-foreground" />

                    Send password reset link
                  </Button>
                )}

                {canForceChangePassword && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setIsForceChangePasswordOpen(
                        true,
                      )
                    }
                    className="w-full justify-start gap-2"
                  >
                    <KeyRound className="size-4 text-muted-foreground" />

                    Force password change
                  </Button>
                )}

                {canRevokeSessions && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setShowSignOutConfirm(
                        true,
                      )
                    }
                    disabled={
                      activeSessionCount ===
                      0
                    }
                    className="w-full justify-start gap-2"
                  >
                    <LogOut className="size-4 text-muted-foreground" />

                    Sign out from all sessions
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
          <div className="animate-in fade-in-30">
            <Card className="border-border/70 shadow-2xs">
              <CardContent className="p-5 sm:p-6">
                <div className="mb-5">
                  <h2 className="text-base font-semibold text-foreground">
                    Role assignments
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Choose the operational roles assigned to this user. Changes stay staged until you save them.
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
          </div>
        )}

      {!isVendor &&
        activeTab ===
          "access" && (
          <div className="animate-in fade-in-30">
            <Card className="border-border/70 shadow-2xs">
              <CardContent className="p-5 sm:p-6">
                <div className="mb-5">
                  <h2 className="text-base font-semibold text-foreground">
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
          </div>
        )}

      {activeTab ===
        "permissions" && (
        <div className="animate-in fade-in-30">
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
        </div>
      )}

      {activeTab ===
        "delegations" && (
        <div className="animate-in fade-in-30">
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
        </div>
      )}

      {activeTab ===
        "activity" && (
        <div className="animate-in fade-in-30">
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
        </div>
      )}

      {isVendor &&
        (
          activeTab ===
            "roles" ||
          activeTab ===
            "access"
        ) && (
          <Card className="border-border/70 shadow-2xs">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <ShieldCheck className="size-8 text-muted-foreground" />

              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Not available for vendor users
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  This access section is only available for internal users.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  navigateToTab(
                    "overview",
                  )
                }
              >
                Return to overview
              </Button>
            </CardContent>
          </Card>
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
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="size-5" />

              Turn off access for{" "}
              {
                displayName
              }
              ?
            </AlertDialogTitle>

            <AlertDialogDescription>
              They will be signed out and will not be able to access OMS until the account is reactivated.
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
            <AlertDialogTitle className="flex items-center gap-2">
              <RotateCcw className="size-5 text-primary" />

              Send a password reset link?
            </AlertDialogTitle>

            <AlertDialogDescription>
              A secure password reset link will be sent to{" "}
              {
                user.email
              }
              . Administrators do not set or see the user&apos;s password.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmResetPassword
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
            <AlertDialogTitle className="flex items-center gap-2">
              <LogOut className="size-5 text-primary" />

              Sign out all sessions?
            </AlertDialogTitle>

            <AlertDialogDescription>
              All active sessions for{" "}
              {
                displayName
              }{" "}
              will be revoked. The user will need to sign in again.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmSignOutAll
              }
            >
              Sign out all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          showTabUnsavedModal
        }
        onOpenChange={
          setShowTabUnsavedModal
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Save your changes to{" "}
              {activeTab ===
              "roles"
                ? "roles"
                : "access"}{" "}
              first?
            </AlertDialogTitle>

            <AlertDialogDescription>
              You have unsaved changes on this tab. Leaving without saving will discard them.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowTabUnsavedModal(
                  false,
                );

                setPendingTabTransition(
                  null,
                );
              }}
            >
              Stay
            </Button>

            <Button
              variant="ghost"
              onClick={() => {
                handleDiscardCurrentTab();

                setShowTabUnsavedModal(
                  false,
                );

                if (
                  pendingTabTransition
                ) {
                  navigateToTab(
                    pendingTabTransition,
                  );

                  setPendingTabTransition(
                    null,
                  );
                }
              }}
              className="text-rose-600 hover:text-rose-700"
            >
              Discard changes
            </Button>

            <Button
              onClick={
                async () => {
                  setShowTabUnsavedModal(
                    false,
                  );

                  await executeSave();

                  if (
                    pendingTabTransition
                  ) {
                    navigateToTab(
                      pendingTabTransition,
                    );

                    setPendingTabTransition(
                      null,
                    );
                  }
                }
              }
            >
              Save changes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          showDangerousRoleModal
        }
        onOpenChange={
          setShowDangerousRoleModal
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="size-5" />

              Remove all roles for{" "}
              {
                displayName
              }
              ?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This user will still be able to sign in, but they will have no operational capabilities until another role is assigned.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                async () => {
                  setShowDangerousRoleModal(
                    false,
                  );

                  await executeSave();
                }
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Remove all roles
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
        <div className="space-y-5 p-6 animate-pulse">
          <div className="h-48 rounded-xl border border-border/60 bg-card/60" />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="h-28 rounded-xl border border-border/60 bg-card/60" />
            <div className="h-28 rounded-xl border border-border/60 bg-card/60" />
            <div className="h-28 rounded-xl border border-border/60 bg-card/60" />
            <div className="h-28 rounded-xl border border-border/60 bg-card/60" />
          </div>
        </div>
      }
    >
      <UserDetailPageContent />
    </React.Suspense>
  );
=======
    <div className="p-8 text-center text-sm text-muted-foreground">
      Redirecting to User Profile...
    </div>
  );
>>>>>>> c8c8ab7797498b56b13b7543776e9ef9b294850b
}