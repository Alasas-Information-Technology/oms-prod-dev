"use client";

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
import { PageBarActions, PageBarBreadcrumbs, usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";
import { AddOverrideDialog } from "@/components/users/AddOverrideDialog";
import { CreateDelegationDialog } from "@/components/users/CreateDelegationDialog";
import { EditUserDialog } from "@/components/users/EditUserDialog";
import { ForceChangePasswordDialog } from "@/components/users/ForceChangePasswordDialog";
import { UserActivityTimeline } from "@/components/users/UserActivityTimeline";
import { UserDelegationsPanel } from "@/components/users/UserDelegationsPanel";
import { UserPanelCard, UserPanelRow } from "@/components/users/UserPanelCard";
import { UserPermissionsList } from "@/components/users/UserPermissionsList";
import { UserProfileCard } from "@/components/users/UserProfileCard";
import { StagedRoleState, UserRolesSection } from "@/components/users/UserRolesSection";
import { StagedScopeState, UserScopeSection } from "@/components/users/UserScopeSection";
import { computeUserStatus } from "@/components/users/UserStatusBadge";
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
import { useOrgUnitTypes } from "@/hooks/useOrganization";
import { usePermission } from "@/hooks/usePermission";
import {
  buildScopeLevelDefinitions,
  getPlainErrorMessage,
  normalizeScopeLevelCode,
} from "@/lib/constants/user-admin.constants";
import {
  IDelegationDto,
  IUserRoleAssignmentDto,
  IUserScopeAssignmentDto,
} from "@/lib/types/authorization.types";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
  Edit,
  Eye,
  IdCard,
  KeyRound,
  Lock,
  Mail,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  Store,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

const EMPTY_ROLES: IUserRoleAssignmentDto[] = [];
const EMPTY_SCOPES: IUserScopeAssignmentDto[] = [];
const EMPTY_ARRAY: any[] = [];

type TabKey = "overview" | "roles" | "access" | "permissions" | "delegations" | "activity";

function formatSafeDate(value?: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : format(parsed, "d MMM yyyy");
}

function UserDetailPageContent() {
  const params = useParams();
  const userId = params?.id as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = usePermission();
  const { setCustomCrumbs } = usePageBarDispatch();

  // Tab State & Deep Linking (§Part 3 & Part 5)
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

  // Modal Dialog States
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isAddOverrideOpen, setIsAddOverrideOpen] = React.useState(false);
  const [isCreateDelegationOpen, setIsCreateDelegationOpen] = React.useState(false);
  const [isForceChangePasswordOpen, setIsForceChangePasswordOpen] = React.useState(false);

  // Immediate Action Dialogs (Moved into UserProfileCard, only keeping unused state references to not break existing callbacks for now, will clean up)
  const [showDeactivateConfirm, setShowDeactivateConfirm] = React.useState(false);
  const [showResetPasswordConfirm, setShowResetPasswordConfirm] = React.useState(false);

  // Tab Transition Guard State (§Part 5)
  const [pendingTabTransition, setPendingTabTransition] = React.useState<TabKey | null>(null);
  const [showTabUnsavedModal, setShowTabUnsavedModal] = React.useState(false);
  const [showDangerousRoleModal, setShowDangerousRoleModal] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  // Queries
  const {
    data: user,
    error: userError,
    isLoading: isUserLoading,
    isError: isUserError,
    refetch: refetchUser,
  } = useUserDetail(userId);

  const {
    data: serverRolesData,
    isLoading: isRolesLoading,
    isError: isRolesError,
    refetch: refetchRoles,
  } = useUserRoles(userId);
  const serverRoles: IUserRoleAssignmentDto[] = Array.isArray(serverRolesData)
    ? serverRolesData
    : Array.isArray((serverRolesData as any)?.data)
      ? (serverRolesData as any).data
      : EMPTY_ROLES;

  const {
    data: serverScopesData,
    isLoading: isScopesLoading,
    isError: isScopesError,
    refetch: refetchScopes,
  } = useUserScopes(userId);
  const { data: orgUnitTypes } = useOrgUnitTypes();
  const scopeLevelDefinitions = React.useMemo(
    () => buildScopeLevelDefinitions(orgUnitTypes),
    [orgUnitTypes],
  );
  const serverScopes: IUserScopeAssignmentDto[] = Array.isArray(serverScopesData)
    ? serverScopesData
    : Array.isArray((serverScopesData as any)?.data)
      ? (serverScopesData as any).data
      : EMPTY_SCOPES;

  const {
    data: effectivePerms,
    isLoading: isPermsLoading,
    isError: isPermsError,
    refetch: refetchPerms,
  } = useEffectivePermissions(userId);
  const { data: delegationsData } = useUserDelegations(userId);
  const delegations: IDelegationDto[] = Array.isArray(delegationsData)
    ? delegationsData
    : Array.isArray((delegationsData as any)?.data)
      ? (delegationsData as any).data
      : EMPTY_ARRAY;

  const {
    data: sessionsData,
    isLoading: isSessionsLoading,
    isError: isSessionsError,
    refetch: refetchSessions,
  } = useUserSessions(userId, {
    enabled: Boolean(userId) && (can("USER.UPDATE") || can("USER.DEACTIVATE")),
  });
  const sessions = Array.isArray(sessionsData)
    ? sessionsData
    : Array.isArray((sessionsData as any)?.data)
      ? (sessionsData as any).data
      : EMPTY_ARRAY;
  const activeSessionCount = sessions.length;

  const displayName = user
    ? user.profile?.displayName ||
    `${user.profile?.firstName || ""} ${user.profile?.lastName || ""}`.trim() ||
    user.username
    : "User Details";

  // Sync breadcrumb with application shell PageBar (§Part 2, 4, 5 of APP-SHELL-SPEC)
  React.useEffect(() => {
    if (user) {
      setCustomCrumbs([
        { label: "Administration", href: "/app/administration/users" },
        { label: "Users", href: `/app/administration/users?selected=${userId}` },
        { label: displayName, isCurrent: true },
      ]);
    }
    return () => setCustomCrumbs(null);
  }, [user?.userId, userId, displayName, setCustomCrumbs]);

  // Staged Roles State (§Part 3.5 & Part 5)
  const [stagedRoles, setStagedRoles] = React.useState<Map<string, StagedRoleState>>(new Map());

  // Staged Scope State (§Part 3.6 & Part 5)
  const [stagedScope, setStagedScope] = React.useState<StagedScopeState>({
    levelCode: "SELF_ONLY",
    scopeDefinitionId: "",
    orgUnitId: null,
    orgUnitName: null,
  });

  // Sync server data to staged state
  React.useEffect(() => {
    if (!serverRolesData) return;
    const rolesList: IUserRoleAssignmentDto[] = Array.isArray(serverRolesData)
      ? serverRolesData
      : Array.isArray((serverRolesData as any)?.data)
        ? (serverRolesData as any).data
        : [];

    const map = new Map<string, StagedRoleState>();
    rolesList.forEach((r) => {
      if (r.isActive !== false) {
        map.set(r.roleCode, {
          roleCode: r.roleCode,
          roleId: r.roleId,
          isAssigned: true,
          effectiveFrom: r.effectiveFrom,
          effectiveTo: r.effectiveTo || undefined,
        });
      }
    });
    setStagedRoles(map);
  }, [serverRolesData]);

  React.useEffect(() => {
    if (!serverScopesData) return;
    const scopesList: IUserScopeAssignmentDto[] = Array.isArray(serverScopesData)
      ? serverScopesData
      : Array.isArray((serverScopesData as any)?.data)
        ? (serverScopesData as any).data
        : [];

    const activeScope = scopesList.find((s) => s.isActive !== false);
    if (activeScope) {
      const levelCode = normalizeScopeLevelCode(activeScope.scopeCode);
      const def = scopeLevelDefinitions.find((l) => l.code === levelCode);

      setStagedScope({
        levelCode,
        scopeDefinitionId: activeScope.scopeDefinitionId || def?.scopeDefinitionId || "",
        orgUnitId:
          activeScope.orgUnitId ||
          activeScope.departmentId ||
          activeScope.businessUnitId ||
          activeScope.sectionId ||
          null,
        orgUnitName: activeScope.orgUnitName || null,
      });
    } else {
      setStagedScope({
        levelCode: "SELF_ONLY",
        scopeDefinitionId: "",
        orgUnitId: null,
        orgUnitName: null,
      });
    }
  }, [serverScopesData, scopeLevelDefinitions]);

  // Dirty State Computations (§Part 5)
  const isRolesDirty = React.useMemo(() => {
    const serverActive = serverRoles.filter((r) => r.isActive !== false);
    const stagedActive = Array.from(stagedRoles.values()).filter((r) => r.isAssigned);

    if (serverActive.length !== stagedActive.length) return true;

    for (const staged of stagedActive) {
      const found = serverActive.find((s) => s.roleCode === staged.roleCode);
      if (!found) return true;
      if (staged.effectiveFrom !== found.effectiveFrom) return true;
      if (staged.effectiveTo !== (found.effectiveTo || undefined)) return true;
    }
    return false;
  }, [serverRoles, stagedRoles]);

  const isScopeDirty = React.useMemo(() => {
    const activeServerScope = serverScopes.find((s) => s.isActive !== false);
    if (!activeServerScope && stagedScope.levelCode === "SELF_ONLY") return false;
    if (!activeServerScope && stagedScope.levelCode !== "SELF_ONLY") return true;
    if (activeServerScope && stagedScope.levelCode === "SELF_ONLY") return true;

    if (activeServerScope) {
      const serverLevel = normalizeScopeLevelCode(activeServerScope.scopeCode);

      if (serverLevel !== normalizeScopeLevelCode(stagedScope.levelCode)) return true;
      const serverOrgUnitId =
        activeServerScope.orgUnitId ||
        activeServerScope.departmentId ||
        activeServerScope.businessUnitId ||
        activeServerScope.sectionId ||
        null;
      if (serverOrgUnitId !== (stagedScope.orgUnitId || null)) return true;
    }
    return false;
  }, [serverScopes, stagedScope]);

  // Current Active Tab Dirty Status
  const isCurrentTabDirty = (activeTab === "roles" && isRolesDirty) || (activeTab === "access" && isScopeDirty);

  // Derived metrics with hooks (must be unconditionally called before early returns)
  const permissionsCount = React.useMemo(() => {
    if (!effectivePerms) return 0;
    if (Array.isArray((effectivePerms as any).permissions)) return (effectivePerms as any).permissions.length;
    if (Array.isArray(effectivePerms)) return (effectivePerms as any).length;
    if (Array.isArray((effectivePerms as any).data)) return (effectivePerms as any).data.length;
    return 0;
  }, [effectivePerms]);

  // Mutations
  const deactivateMutation = useDeactivateUser();
  const reactivateMutation = useReactivateUser();
  const unlockMutation = useUnlockUser();
  const inviteMutation = useInviteUser();
  const resetPasswordMutation = useResetPassword();
  const revokeSessionsMutation = useRevokeUserSessions();
  const assignRoleMutation = useAssignRole();
  const revokeRoleMutation = useRevokeRole();
  const assignScopeMutation = useAssignScope();
  const revokeScopeMutation = useRevokeScope();

  // Tab switching with unsaved changes guard (§Part 5)
  const navigateToTab = (newTab: TabKey) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("tab", newTab);
    router.replace(`/app/administration/users/${userId}?${nextParams.toString()}`, { scroll: false });
  };

  const handleTabChange = (targetTab: string) => {
    const newTab = (targetTab === "scope" ? "access" : targetTab) as TabKey;
    if (newTab === activeTab) return;

    if (isCurrentTabDirty) {
      setPendingTabTransition(newTab);
      setShowTabUnsavedModal(true);
    } else {
      navigateToTab(newTab);
    }
  };

  // Revert / Discard current tab changes
  const handleDiscardCurrentTab = () => {
    if (activeTab === "roles") {
      const map = new Map<string, StagedRoleState>();
      serverRoles.forEach((r) => {
        if (r.isActive !== false) {
          map.set(r.roleCode, {
            roleCode: r.roleCode,
            roleId: r.roleId,
            isAssigned: true,
            effectiveFrom: r.effectiveFrom,
            effectiveTo: r.effectiveTo || undefined,
          });
        }
      });
      setStagedRoles(map);
    } else if (activeTab === "access") {
      const activeScope = serverScopes.find((s) => s.isActive !== false);
      if (activeScope) {
        const levelCode = normalizeScopeLevelCode(activeScope.scopeCode);
        const def = scopeLevelDefinitions.find((l) => l.code === levelCode);

        setStagedScope({
          levelCode,
          scopeDefinitionId: activeScope.scopeDefinitionId || def?.scopeDefinitionId || "",
          orgUnitId:
            activeScope.orgUnitId ||
            activeScope.departmentId ||
            activeScope.businessUnitId ||
            activeScope.sectionId ||
            null,
          orgUnitName: activeScope.orgUnitName || null,
        });
      } else {
        setStagedScope({
          levelCode: "SELF_ONLY",
          scopeDefinitionId: "",
          orgUnitId: null,
          orgUnitName: null,
        });
      }
    }
  };

  // Staged Role Updates
  const handleToggleRole = (roleCode: string, roleId: string) => {
    setStagedRoles((prev) => {
      const next = new Map(prev);
      const existing = next.get(roleCode);
      if (existing && existing.isAssigned) {
        next.set(roleCode, { ...existing, isAssigned: false });
      } else {
        next.set(roleCode, {
          roleCode,
          roleId,
          isAssigned: true,
          effectiveFrom: existing?.effectiveFrom,
          effectiveTo: existing?.effectiveTo,
        });
      }
      return next;
    });
  };

  const handleUpdateRoleDates = (
    roleCode: string,
    roleId: string,
    effectiveFrom?: string,
    effectiveTo?: string
  ) => {
    setStagedRoles((prev) => {
      const next = new Map(prev);
      const existing = next.get(roleCode);
      next.set(roleCode, {
        roleCode,
        roleId,
        isAssigned: existing ? existing.isAssigned : true,
        effectiveFrom,
        effectiveTo,
      });
      return next;
    });
  };

  // Save current tab modifications (§Part 5)
  const handleSaveCurrentTab = async () => {
    if (!userId) return;

    if (activeTab === "roles") {
      const activeCount = Array.from(stagedRoles.values()).filter((r) => r.isAssigned).length;
      if (activeCount === 0 && serverRoles.filter((r) => r.isActive !== false).length > 0) {
        setShowDangerousRoleModal(true);
        return;
      }
    }

    await executeSave();
  };

  const executeSave = async () => {
    setIsSaving(true);
    try {
      if (activeTab === "roles") {
        const serverMap = new Map(serverRoles.map((r) => [r.roleCode, r]));

        for (const [code, staged] of Array.from(stagedRoles.entries())) {
          const serverRole = serverMap.get(code);

          if (staged.isAssigned) {
            const needsUpdate =
              !serverRole ||
              serverRole.isActive === false ||
              serverRole.effectiveFrom !== staged.effectiveFrom ||
              (serverRole.effectiveTo || undefined) !== staged.effectiveTo;

            if (needsUpdate) {
              await assignRoleMutation.mutateAsync({
                userId,
                dto: {
                  roleId: staged.roleId,
                  effectiveFrom: staged.effectiveFrom,
                  effectiveTo: staged.effectiveTo,
                },
              });
            }
          } else if (serverRole && serverRole.isActive !== false) {
            await revokeRoleMutation.mutateAsync({
              userId,
              roleId: serverRole.roleId,
            });
          }
        }

        toast.success("Roles updated successfully.");
        await Promise.all([refetchRoles(), refetchPerms(), refetchUser()]);
      } else if (activeTab === "access") {
        if (stagedScope.levelCode === "SELF_ONLY") {
          for (const s of serverScopes.filter((s) => s.isActive !== false)) {
            await revokeScopeMutation.mutateAsync({
              userId,
              scopeId: s.userOrganizationScopeId,
            });
          }
        } else {
          await assignScopeMutation.mutateAsync({
            userId,
            dto: {
              scopeDefinitionId: stagedScope.scopeDefinitionId,
              orgUnitId: stagedScope.orgUnitId || undefined,
              departmentId: stagedScope.levelCode === "DEPARTMENT" ? stagedScope.orgUnitId || undefined : undefined,
              businessUnitId:
                stagedScope.levelCode === "BU_SECTOR" || stagedScope.levelCode === "BUSINESS_UNIT"
                  ? stagedScope.orgUnitId || undefined
                  : undefined,
              sectionId: stagedScope.levelCode === "SECTION" ? stagedScope.orgUnitId || undefined : undefined,
            },
          });

          for (const s of serverScopes.filter((s) => s.isActive !== false)) {
            if (
              s.scopeDefinitionId !== stagedScope.scopeDefinitionId ||
              s.orgUnitId !== stagedScope.orgUnitId
            ) {
              await revokeScopeMutation.mutateAsync({
                userId,
                scopeId: s.userOrganizationScopeId,
              });
            }
          }
        }

        toast.success("Organizational visibility updated successfully.");
        await Promise.all([refetchScopes(), refetchPerms(), refetchUser()]);
      }
    } catch (err: any) {
      const errorCode = err?.response?.data?.code || err?.code;
      const msg = getPlainErrorMessage(errorCode, err?.response?.data?.message || err?.message);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Immediate Action Handlers (Overview Tab)
  const handleConfirmDeactivate = async () => {
    if (deactivateMutation.isPending) return;
    try {
      setShowDeactivateConfirm(false);
      await deactivateMutation.mutateAsync(userId);
      toast.success(`Access turned off for ${displayName}.`);
      await Promise.all([refetchUser(), refetchSessions()]);
    } catch (err: any) {
      const errorCode = err?.response?.data?.code || err?.code;
      toast.error(getPlainErrorMessage(errorCode, err?.response?.data?.message || err?.message));
    }
  };

  const handleUnlock = async () => {
    if (unlockMutation.isPending) return;
    try {
      await unlockMutation.mutateAsync(userId);
      toast.success(`Account unlocked for ${displayName}.`);
      refetchUser();
    } catch (err: any) {
      const errorCode = err?.response?.data?.code || err?.code;
      toast.error(getPlainErrorMessage(errorCode, err?.response?.data?.message || err?.message));
    }
  };

  const handleConfirmResetPassword = async () => {
    if (resetPasswordMutation.isPending) return;
    try {
      setShowResetPasswordConfirm(false);
      await resetPasswordMutation.mutateAsync(userId);
      toast.success(`Password reset invitation sent to ${user?.email}.`);
    } catch (err: any) {
      const errorCode = err?.response?.data?.code || err?.code;
      toast.error(getPlainErrorMessage(errorCode, err?.response?.data?.message || err?.message));
    }
  };

  const handleConfirmSignOutAll = async () => {
    if (revokeSessionsMutation.isPending) return;
    try {
      await revokeSessionsMutation.mutateAsync(userId);
      toast.success(`Signed out everywhere for ${displayName}.`);
      await refetchSessions();
    } catch (err: any) {
      const errorCode = err?.response?.data?.code || err?.code;
      toast.error(getPlainErrorMessage(errorCode, err?.response?.data?.message || err?.message));
    }
  };

  // Loading state matching the real two-column layout to avoid layout shift
  if (isUserLoading) {
    return (
      <div className="p-6" aria-busy="true" aria-label="Loading user profile">
        <div className="grid grid-cols-1 min-[1100px]:grid-cols-[340px_1fr] gap-6 items-start">
          <div className="h-[520px] rounded-xl bg-card/70 border border-border/60 animate-pulse" />
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-[92px] rounded-xl bg-card/70 border border-border/60 animate-pulse" />
              ))}
            </div>
            <div className="h-36 rounded-xl bg-card/70 border border-border/60 animate-pulse" />
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <div className="h-56 rounded-xl bg-card/70 border border-border/60 animate-pulse" />
              <div className="h-56 rounded-xl bg-card/70 border border-border/60 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Distinguish 404, 403, and transient network/server errors with recovery
  if (isUserError || !user) {
    const statusCode =
      (userError as { response?: { status?: number }; status?: number } | null)?.response?.status ??
      (userError as { status?: number } | null)?.status;
    const isForbidden = statusCode === 403;
    const isNotFound = !isUserError || statusCode === 404;

    return (
      <div className="p-16 max-w-md mx-auto text-center space-y-5" role="alert">
        <div className="size-16 rounded-xl bg-muted/60 border border-border/80 flex items-center justify-center text-muted-foreground mx-auto shadow-xs">
          {isForbidden ? (
            <Lock className="size-7 text-amber-600 dark:text-amber-400" />
          ) : (
            <Users className="size-7 text-muted-foreground/70" />
          )}
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold font-display text-foreground">
            {isForbidden
              ? "Access denied"
              : isNotFound
                ? "Person not found"
                : "Could not load user profile"}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {isForbidden
              ? "You do not have permission to view this account. Contact an administrator if you need access."
              : isNotFound
                ? "The requested account could not be found or is no longer available in the directory."
                : "A network or server error prevented loading this profile. Please try again."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!isNotFound && !isForbidden && (
            <Button
              type="button"
              size="sm"
              onClick={() => refetchUser()}
              className="gap-2 text-xs rounded-md cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              Try again
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="gap-2 text-xs rounded-md">
            <Link href="/app/administration/users">
              <ArrowLeft className="size-3.5" />
              Back to people list
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // Never show an empty panel if someone deep-links to ?tab=roles or ?tab=access on a vendor user
  const effectiveTab: TabKey =
    user.userType === "VENDOR" && (activeTab === "roles" || activeTab === "access")
      ? "overview"
      : activeTab;

  const userStatus = computeUserStatus(user);

  const activeRoleList = serverRoles.filter((r) => r.isActive !== false);
  const primaryRoleCode = activeRoleList[0]?.roleCode || user.roles?.[0];
  const activeRolesCount = activeRoleList.length;

  const activeScopeList = serverScopes.filter((s) => s.isActive !== false);
  const activeScopesCount = activeScopeList.length;

  const activeDelegationsList = delegations.filter((d: IDelegationDto) => d.isActive);
  const delegationsCount = activeDelegationsList.length;

  const canManageActive = can("USER.DEACTIVATE") || can("USER.REACTIVATE");

  return (
    <div className="p-6 space-y-6 animate-in fade-in-50 duration-200">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Administration", href: "/app/administration/settings" },
          { label: "Users", href: "/app/administration/users" },
          { label: displayName || "User Profile", isCurrent: true },
        ]}
      />
      {/* Action Injection into Shell Page Bar */}
      <PageBarActions>
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 text-xs rounded-lg gap-1.5 cursor-pointer font-medium hover:bg-muted"
          >
            <Link href={`/app/administration/users?selected=${userId}`}>
              <ArrowLeft className="size-3.5 text-muted-foreground" />
              Back to users
            </Link>
          </Button>

          {/* Staged Tab Dirty Actions */}
          {isCurrentTabDirty && (
            <div className="flex items-center gap-2 animate-in fade-in-50">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDiscardCurrentTab}
                disabled={isSaving}
                className="text-xs rounded-md cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveCurrentTab}
                disabled={isSaving}
                className="text-xs rounded-md shadow-xs gap-1.5 font-semibold cursor-pointer"
              >
                <Save className="size-3.5" />
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          )}

          {can("USER.UPDATE") && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditOpen(true)}
              className="h-9 text-xs rounded-lg gap-1.5 cursor-pointer font-medium"
            >
              <Edit className="size-3.5 text-muted-foreground" />
              Edit profile
            </Button>
          )}
        </div>
      </PageBarActions>

      {/* Main Grid Layout (Part 1) */}
      <div className="grid grid-cols-1 min-[1100px]:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left Column: Profile Card */}
        <UserProfileCard
          user={user}
          activeTab={effectiveTab}
          onTabChange={handleTabChange}
          counts={{
            roles: activeRolesCount,
            access: activeScopesCount,
            permissions: permissionsCount,
            delegations: delegationsCount,
            sessions: activeSessionCount,
          }}
          primaryRoleCode={primaryRoleCode}
          onDeactivate={handleConfirmDeactivate}
          onResetPassword={handleConfirmResetPassword}
          onForceChangePassword={() => setIsForceChangePasswordOpen(true)}
          onSignOutAll={handleConfirmSignOutAll}
        />

        {/* Right Column: Tab Content */}
        <div className="min-w-0">
          <div className="space-y-6">


            {/* Tab 1: Overview */}
            {effectiveTab === "overview" && (
              <div className="space-y-5 animate-in fade-in-30">
                {/* At-a-glance KPI strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {user.userType !== "VENDOR" ? (
                    <button
                      type="button"
                      onClick={() => handleTabChange("roles")}
                      className="group min-w-0 text-left rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-secondary/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground truncate">Assigned Roles</span>
                        <span className="size-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                          <Shield className="size-4" />
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-2 min-w-0">
                        <span className="text-2xl font-bold font-display tabular-nums text-foreground">
                          {isRolesLoading || isRolesError ? "—" : activeRolesCount}
                        </span>
                        {!isRolesLoading && !isRolesError && activeRolesCount === 0 && (
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 truncate">
                            None assigned
                          </span>
                        )}
                        {isRolesError && (
                          <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400 truncate">
                            Unavailable
                          </span>
                        )}
                      </div>
                    </button>
                  ) : (
                    <div className="min-w-0 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground truncate">Account Type</span>
                        <span className="size-8 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                          <Store className="size-4" />
                        </span>
                      </div>
                      <div className="mt-2.5 text-lg font-semibold font-display text-foreground truncate">
                        Vendor User
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleTabChange("permissions")}
                    className="group min-w-0 text-left rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-sky-500/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground truncate">Permissions</span>
                      <span className="size-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        <KeyRound className="size-4" />
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-2 min-w-0">
                      <span className="text-2xl font-bold font-display tabular-nums text-foreground">
                        {isPermsLoading || isPermsError ? "—" : permissionsCount}
                      </span>
                      <span className="text-[11px] text-muted-foreground truncate">
                        {isPermsError ? "Unavailable" : "effective"}
                      </span>
                    </div>
                  </button>

                  {user.userType !== "VENDOR" ? (
                    <button
                      type="button"
                      onClick={() => handleTabChange("access")}
                      className="group min-w-0 text-left rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-emerald-500/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground truncate">Data Scope</span>
                        <span className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Eye className="size-4" />
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-2 min-w-0">
                        <span className="text-2xl font-bold font-display tabular-nums text-foreground">
                          {isScopesLoading || isScopesError ? "—" : activeScopesCount}
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate">
                          {isScopesError ? "Unavailable" : activeScopesCount === 1 ? "rule" : "rules"}
                        </span>
                      </div>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTabChange("delegations")}
                      className="group min-w-0 text-left rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-emerald-500/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground truncate">Standing In</span>
                        <span className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Users className="size-4" />
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline gap-2 min-w-0">
                        <span className="text-2xl font-bold font-display tabular-nums text-foreground">
                          {delegationsCount}
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate">active</span>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleTabChange("activity")}
                    className="group min-w-0 text-left rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-all hover:border-border hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground truncate">Active Sessions</span>
                      <span
                        className={
                          userStatus === "LOCKED"
                            ? "size-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0"
                            : userStatus === "ACTIVE"
                              ? "size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"
                              : "size-8 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0"
                        }
                      >
                        {userStatus === "LOCKED" ? (
                          <Lock className="size-4" />
                        ) : (
                          <ShieldAlert className="size-4" />
                        )}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-2 min-w-0">
                      <span className="text-2xl font-bold font-display tabular-nums text-foreground">
                        {isSessionsLoading || isSessionsError ? "—" : activeSessionCount}
                      </span>
                      <span className="text-[11px] text-muted-foreground truncate">
                        {isSessionsError
                          ? "Unavailable"
                          : userStatus === "LOCKED"
                            ? "locked"
                            : activeSessionCount === 1
                              ? "session"
                              : "sessions"}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Lockout Banner when applicable */}
                {userStatus === "LOCKED" && (
                  <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-9 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
                        <Lock className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                          Account locked out
                        </p>
                        <p className="text-xs text-rose-700/90 dark:text-rose-300/90">
                          Locked after {user.failedLoginCount || 5} failed sign-in attempts.
                        </p>
                      </div>
                    </div>
                    {canManageActive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleUnlock}
                        disabled={unlockMutation.isPending}
                        className="border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer shrink-0"
                      >
                        {unlockMutation.isPending ? "Unlocking..." : "Unlock account"}
                      </Button>
                    )}
                  </div>
                )}

                {/* Linked Employee (or Vendor) Card */}
                {user.userType === "VENDOR" && user.profile?.vendorId ? (
                  <UserPanelCard
                    title="Linked Vendor"
                    description="External vendor organization associated with this portal login"
                    icon={
                      <span className="size-8 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                        <Store className="size-4" />
                      </span>
                    }
                    headerAction={
                      <Link
                        href={`/app/vendors/${encodeURIComponent(user.profile.vendorId)}?tab=users`}
                        className="text-secondary hover:underline text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        Open vendor <ChevronRight className="size-3.5" />
                      </Link>
                    }
                  >
                    <UserPanelRow>
                      <span className="text-muted-foreground">Vendor Name</span>
                      <span className="text-foreground font-semibold">
                        {user.vendorName || "—"}
                      </span>
                    </UserPanelRow>
                    {user.vendorCode && (
                      <UserPanelRow>
                        <span className="text-muted-foreground">Vendor Code</span>
                        <span className="font-mono text-xs bg-muted/70 border border-border/60 px-2 py-0.5 rounded-md text-foreground">
                          {user.vendorCode}
                        </span>
                      </UserPanelRow>
                    )}
                  </UserPanelCard>
                ) : (
                  <UserPanelCard
                    title="Linked Employee"
                    description="Directory record backing this account's identity and photo"
                    icon={
                      <span className="size-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center">
                        <IdCard className="size-4" />
                      </span>
                    }
                    headerAction={
                      (user.linkedEmployeeId || user.employeeId) ? (
                        <Link
                          href={`/app/employees/${encodeURIComponent(user.linkedEmployeeId || user.employeeId || "")}`}
                          className="text-secondary hover:underline text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          data-testid="view-linked-employee-link"
                        >
                          View employee profile <ChevronRight className="size-3.5" />
                        </Link>
                      ) : null
                    }
                  >
                    {(user.linkedEmployeeId || user.employeeId) ? (
                      <>
                        <UserPanelRow>
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar className="size-10 border border-border/60 shrink-0">
                              <AvatarImage
                                src={`/api/workforce/employees/${encodeURIComponent(user.linkedEmployeeId || user.employeeId || "")}/photo?size=128${
                                  user.linkedEmployeePhotoVersion
                                    ? `&v=${encodeURIComponent(user.linkedEmployeePhotoVersion)}`
                                    : ""
                                }`}
                                alt={user.linkedEmployeeName || displayName}
                                className="object-cover"
                              />
                              <AvatarFallback className="text-xs font-semibold bg-secondary/10 text-secondary">
                                {(user.linkedEmployeeName || displayName).slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-foreground truncate" data-testid="detail-linked-employee-name">
                                {user.linkedEmployeeName || displayName}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span
                                  className="inline-flex items-center rounded-md bg-muted/70 border border-border/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground/85"
                                  data-testid="detail-linked-employee-code"
                                >
                                  {user.linkedEmployeeCode || user.employeeId || "—"}
                                </span>
                                <span className="text-xs text-muted-foreground">Employee record</span>
                              </div>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 px-2.5 py-0.5 text-xs font-medium shrink-0">
                            <BadgeCheck className="size-3.5" />
                            Linked
                          </span>
                        </UserPanelRow>
                        {user.identityExceptionReason && (
                          <UserPanelRow className="bg-rose-50/40 dark:bg-rose-950/20">
                            <span className="text-rose-700 dark:text-rose-400 font-medium">Identity Exception</span>
                            <span className="text-rose-700 dark:text-rose-300 font-medium text-right">
                              {user.identityExceptionReason}
                            </span>
                          </UserPanelRow>
                        )}
                      </>
                    ) : (
                      <UserPanelRow className="bg-amber-50/40 dark:bg-amber-950/20">
                        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-medium">
                          <AlertTriangle className="size-4 shrink-0" />
                          No employee is linked to this account.
                        </div>
                      </UserPanelRow>
                    )}
                  </UserPanelCard>
                )}

                {/* Two-column balanced grid for Account & Profile Details */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <UserPanelCard
                    title="Account & Sign-in"
                    icon={
                      <span className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <UserCheck className="size-4" />
                      </span>
                    }
                  >
                    <UserPanelRow>
                      <span className="text-muted-foreground">Status</span>
                      <div className="flex items-center gap-2">
                        {userStatus === "ACTIVE" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-medium">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        )}
                        {userStatus === "LOCKED" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 px-2.5 py-0.5 text-xs font-medium">
                            <span className="size-1.5 rounded-full bg-rose-500" />
                            Locked out
                          </span>
                        )}
                        {userStatus === "INVITED" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 px-2.5 py-0.5 text-xs font-medium">
                            <span className="size-1.5 rounded-full bg-sky-500" />
                            Hasn&apos;t signed in yet
                          </span>
                        )}
                        {userStatus === "INACTIVE" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted text-muted-foreground px-2.5 py-0.5 text-xs font-medium">
                            <span className="size-1.5 rounded-full bg-muted-foreground" />
                            Access turned off
                          </span>
                        )}
                      </div>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        Last signed in
                      </span>
                      <span className="text-foreground font-medium">Never</span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="size-3.5" />
                        Account created
                      </span>
                      <span className="text-foreground font-medium tabular-nums">
                        {formatSafeDate(user.createdAt)}
                      </span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <ShieldAlert className="size-3.5" />
                        Failed attempts
                      </span>
                      <span
                        className={
                          user.failedLoginCount > 0
                            ? "font-semibold tabular-nums text-rose-600 dark:text-rose-400"
                            : "font-medium tabular-nums text-foreground"
                        }
                      >
                        {user.failedLoginCount || 0}
                      </span>
                    </UserPanelRow>
                  </UserPanelCard>

                  <UserPanelCard
                    title="Profile Details"
                    icon={
                      <span className="size-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                        <Mail className="size-4" />
                      </span>
                    }
                  >
                    <UserPanelRow>
                      <span className="text-muted-foreground shrink-0">Full Name</span>
                      <span className="text-foreground font-medium text-right break-words min-w-0 max-w-[260px]" dir="auto">
                        {displayName}
                      </span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground shrink-0">Username</span>
                      <span className="text-foreground font-mono text-xs bg-muted/60 px-2 py-0.5 rounded-md break-all min-w-0">
                        @{user.username}
                      </span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground shrink-0">Email</span>
                      <span className="text-foreground font-medium text-right break-all min-w-0 max-w-[260px]" title={user.email}>
                        {user.email}
                      </span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                        <Building2 className="size-3.5" />
                        Department
                      </span>
                      <span className="text-foreground font-medium text-right break-words min-w-0 max-w-[260px]" dir="auto">
                        {user.profile?.departmentName || "—"}
                      </span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground shrink-0">Job Title</span>
                      <span className="text-foreground font-medium text-right break-words min-w-0 max-w-[260px]" dir="auto">
                        {user.profile?.jobTitle || "—"}
                      </span>
                    </UserPanelRow>
                    <UserPanelRow>
                      <span className="text-muted-foreground">User Type</span>
                      <span className="text-foreground font-medium">
                        {user.userType === "VENDOR" ? (
                          <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
                            Vendor
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-secondary/10 text-secondary border-secondary/20">
                            Staff
                          </Badge>
                        )}
                      </span>
                    </UserPanelRow>
                  </UserPanelCard>
                </div>

                {/* Recent Activity */}
                <UserPanelCard
                  title="Recent Activity"
                  description="Latest account milestones and security events"
                  icon={
                    <span className="size-8 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
                      <Clock className="size-4" />
                    </span>
                  }
                  headerAction={
                    <button
                      type="button"
                      className="text-secondary hover:underline text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      onClick={() => handleTabChange("activity")}
                    >
                      See all <ChevronRight className="size-3.5" />
                    </button>
                  }
                >
                  <UserPanelRow>
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className="mt-1.5 sm:mt-0 size-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="w-[104px] text-xs text-muted-foreground font-medium tabular-nums shrink-0">
                        {formatSafeDate(user.createdAt)}
                      </span>
                      <span className="text-foreground font-medium">Account created</span>
                    </div>
                  </UserPanelRow>
                  {user.updatedAt && user.updatedAt !== user.createdAt && formatSafeDate(user.updatedAt) !== "—" && (
                    <UserPanelRow>
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <span className="mt-1.5 sm:mt-0 size-2 rounded-full bg-sky-500 shrink-0" />
                        <span className="w-[104px] text-xs text-muted-foreground font-medium tabular-nums shrink-0">
                          {formatSafeDate(user.updatedAt)}
                        </span>
                        <span className="text-foreground font-medium">Profile or security settings updated</span>
                      </div>
                    </UserPanelRow>
                  )}
                  {!!user.failedLoginCount && user.failedLoginCount > 0 && (
                    <UserPanelRow className="bg-rose-50/40 dark:bg-rose-950/20">
                      <div className="flex items-start sm:items-center gap-3 text-rose-700 dark:text-rose-400 min-w-0">
                        <span className="mt-1.5 sm:mt-0 size-2 rounded-full bg-rose-500 shrink-0" />
                        <span className="w-[104px] text-xs text-rose-600/80 dark:text-rose-400/80 font-medium shrink-0">
                          Recent
                        </span>
                        <span className="font-medium">
                          {user.failedLoginCount} failed sign-in {user.failedLoginCount === 1 ? "attempt" : "attempts"}
                        </span>
                      </div>
                    </UserPanelRow>
                  )}
                </UserPanelCard>
              </div>
            )}

            {/* Tab 2: Roles (§Part 3.5) */}
            {user.userType !== "VENDOR" && activeTab === "roles" && (
              <div className="space-y-6 animate-in fade-in-30">
                <Card className="border-border/70 shadow-xs bg-card/80 backdrop-blur-sm rounded-md">
                  <CardContent className="pt-6">
                    <UserRolesSection
                      user={user}
                      serverRoles={serverRoles}
                      stagedRoles={stagedRoles}
                      onToggleRole={handleToggleRole}
                      onUpdateRoleDates={handleUpdateRoleDates}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Tab 3: Access (§Part 3.6 — "What they can see") */}
            {user.userType !== "VENDOR" && activeTab === "access" && (
              <div className="space-y-6 animate-in fade-in-30">
                <Card className="border-border/70 shadow-xs bg-card/80 backdrop-blur-sm rounded-md">
                  <CardContent className="pt-6">
                    <UserScopeSection
                      user={user}
                      serverScopes={serverScopes}
                      stagedScope={stagedScope}
                      onChangeScope={setStagedScope}
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Tab 4: Permissions (§Part 3.7 — Full Audit View) */}
            {activeTab === "permissions" && (
              <div className="space-y-6 animate-in fade-in-30">
                <UserPermissionsList
                  userId={userId}
                  effectiveData={effectivePerms}
                  isLoading={isPermsLoading}
                  onOpenOverrideDialog={() => setIsAddOverrideOpen(true)}
                />
              </div>
            )}

            {/* Tab 5: Standing in (§Part 3.8) */}
            {activeTab === "delegations" && (
              <div className="space-y-6 animate-in fade-in-30">
                <UserDelegationsPanel
                  userId={userId}
                  userName={displayName}
                  delegations={delegations}
                  onOpenCreateDialog={() => setIsCreateDelegationOpen(true)}
                />
              </div>
            )}

            {/* Tab 6: Activity */}
            {activeTab === "activity" && (
              <div className="space-y-6 animate-in fade-in-30">
                <UserActivityTimeline
                  userId={userId}
                  createdAt={user.createdAt}
                  updatedAt={user.updatedAt}
                  failedLoginCount={user.failedLoginCount}
                  lockedUntil={user.lockedUntil}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation & Modal Dialogs */}
      {user && (
        <>
          <EditUserDialog open={isEditOpen} onOpenChange={setIsEditOpen} user={user} />
          <ForceChangePasswordDialog
            open={isForceChangePasswordOpen}
            onOpenChange={setIsForceChangePasswordOpen}
            user={user}
          />
        </>
      )}

      {/* Special Access Override Dialog */}
      <AddOverrideDialog
        open={isAddOverrideOpen}
        onOpenChange={setIsAddOverrideOpen}
        userId={userId}
        userName={displayName}
      />

      {/* Create Standing-in Arrangement Dialog */}
      <CreateDelegationDialog
        open={isCreateDelegationOpen}
        onOpenChange={setIsCreateDelegationOpen}
        fromUserId={userId}
        fromUserName={displayName}
      />

      {/* Confirmation Dialog: Turn off access */}
      <AlertDialog open={showDeactivateConfirm} onOpenChange={setShowDeactivateConfirm}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600 font-display">
              <AlertTriangle className="size-5 text-rose-600" />
              Turn off access for {displayName}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-foreground leading-relaxed">
              They&apos;ll be signed out immediately and won&apos;t be able to sign in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-md">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeactivate}
              className="bg-rose-600 hover:bg-rose-700 text-white shadow-xs rounded-md"
            >
              Turn off access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmation Dialog: Ask to set new password */}
      <AlertDialog open={showResetPasswordConfirm} onOpenChange={setShowResetPasswordConfirm}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 font-display">
              <RotateCcw className="size-5 text-primary" />
              Ask them to set a new password?
            </AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed">
              We&apos;ll send an email to <strong className="text-foreground">{user.email}</strong> with a secure link to establish a new password. Administrators never set or see user passwords.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-md">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmResetPassword} className="shadow-xs rounded-md">
              Send password link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>



      {/* Unsaved Tab Transition Modal (§Part 5) */}
      <AlertDialog open={showTabUnsavedModal} onOpenChange={setShowTabUnsavedModal}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              Save your changes to {activeTab === "roles" ? "roles" : "access"} first?
            </AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed">
              You have unsaved changes on the current tab. If you leave without saving, your changes will be discarded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowTabUnsavedModal(false);
                setPendingTabTransition(null);
              }}
              className="rounded-md"
            >
              Stay
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                handleDiscardCurrentTab();
                setShowTabUnsavedModal(false);
                if (pendingTabTransition) {
                  navigateToTab(pendingTabTransition);
                  setPendingTabTransition(null);
                }
              }}
              className="text-rose-600 hover:text-rose-700 rounded-md"
            >
              Discard changes
            </Button>
            <Button
              onClick={async () => {
                setShowTabUnsavedModal(false);
                await executeSave();
                if (pendingTabTransition) {
                  navigateToTab(pendingTabTransition);
                  setPendingTabTransition(null);
                }
              }}
              className="shadow-xs rounded-md"
            >
              Save changes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dangerous Changes Confirmation Modal (§Part 4 & 5) */}
      <AlertDialog open={showDangerousRoleModal} onOpenChange={setShowDangerousRoleModal}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600 font-display">
              <AlertTriangle className="size-5 text-rose-600" />
              Remove all roles for {displayName}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-foreground leading-relaxed">
              You are removing all assigned roles from <strong className="text-foreground">{displayName}</strong>. They will be able to sign in but will have no operational capabilities until a role is granted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-md">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                setShowDangerousRoleModal(false);
                await executeSave();
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white shadow-xs rounded-md"
            >
              Confirm and remove roles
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
        <div className="p-6 space-y-6 animate-pulse">
          <div className="h-44 rounded-md bg-card/60 border border-border/60" />
          <div className="h-12 w-96 rounded-md bg-card/60 border border-border/60" />
        </div>
      }
    >
      <UserDetailPageContent />
    </React.Suspense>
  );
}
