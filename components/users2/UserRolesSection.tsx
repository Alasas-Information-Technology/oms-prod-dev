"use client";

import * as React from "react";
import {
  AlertTriangle,
  Calendar,
  Lock,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { format, isFuture } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/components/ui/utils";

import {
  getRoleDisplayName,
  getRoleExplanation,
} from "@/lib/constants/user-admin.constants";
import {
  IUserRoleAssignmentDto,
  UserDetailDto,
} from "@/lib/types/authorization.types";

import { usePermission } from "@/hooks/usePermission";
import { useMasterRoles } from "@/hooks/useAuthorization";

import {
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";
import { RoleChip } from "@/components/users2/RoleChip";

export interface StagedRoleState {
  roleCode: string;
  roleId: string;
  isAssigned: boolean;
  effectiveFrom?: string;
  effectiveTo?: string;
  expandedDates?: boolean;
}

export interface UserRolesSectionProps {
  user: UserDetailDto;

  serverRoles: IUserRoleAssignmentDto[];

  stagedRoles: Map<
    string,
    StagedRoleState
  >;

  onToggleRole: (
    roleCode: string,
    roleId: string,
  ) => void;

  onUpdateRoleDates: (
    roleCode: string,
    roleId: string,
    effectiveFrom?: string,
    effectiveTo?: string,
  ) => void;

  className?: string;
}

const INTERNAL_ROLES = [
  {
    code: "HOD",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB305",
  },
  {
    code: "LINE_MANAGER",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB307",
  },
  {
    code: "REQUESTOR",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB308",
  },
  {
    code: "HR",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB309",
  },
  {
    code: "FINANCE",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB304",
  },
  {
    code: "PROCUREMENT",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB303",
  },
  {
    code: "INTERVIEWER",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB310",
  },
  {
    code: "MAIN_INTERVIEWER",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB311",
  },
  {
    code: "WORK_COMPLETION_ASSIGNEE",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB312",
  },
  {
    code: "AUDITOR",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB306",
  },
  {
    code: "ORG_ADMIN",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB302",
  },
  {
    code: "SYSTEM_ADMIN",
    roleId:
      "3053433E-F36B-1410-85ED-009A959FB301",
  },
];

function safeFutureDate(
  date?: string,
): string | null {
  if (!date) {
    return null;
  }

  try {
    const parsed =
      new Date(date);

    if (
      Number.isNaN(
        parsed.getTime(),
      )
    ) {
      return null;
    }

    if (
      !isFuture(
        parsed,
      )
    ) {
      return null;
    }

    return format(
      parsed,
      "d MMM yyyy",
    );
  } catch {
    return null;
  }
}

export function UserRolesSection({
  user,
  stagedRoles,
  onToggleRole,
  onUpdateRoleDates,
  className,
}: UserRolesSectionProps) {
  const { can } =
    usePermission();

  const {
    data: masterRoles,
  } = useMasterRoles();

  const canAssignRoles =
    can(
      "USER.ROLE.ASSIGN",
    );

  const [
    expandedRole,
    setExpandedRole,
  ] =
    React.useState<string | null>(
      null,
    );

  if (
    String(
      user.userType,
    ).toUpperCase() ===
    "VENDOR"
  ) {
    return null;
  }

  const allRoles =
    INTERNAL_ROLES.map(
      ({
        code,
        roleId:
          fallbackRoleId,
      }) => {
        const masterRole =
          masterRoles?.find(
            (role) =>
              role.roleCode
                .toUpperCase() ===
              code.toUpperCase(),
          );

        const staged =
          stagedRoles.get(
            code,
          );

        return {
          code,

          roleId:
            masterRole?.roleId ||
            fallbackRoleId,

          staged,

          isAssigned:
            Boolean(
              staged?.isAssigned,
            ),
        };
      },
    );

  const assignedRoles =
    allRoles.filter(
      (role) =>
        role.isAssigned,
    );

  const availableRoles =
    allRoles.filter(
      (role) =>
        !role.isAssigned,
    );

  return (
    <div
      id="roles-section"
      className={cn(
        "space-y-5",
        className,
      )}
    >
      {!canAssignRoles && (
        <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-muted/30 p-4">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Lock className="size-4" />
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground">
              Role assignments are read-only
            </p>

            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              You can view this user&apos;s roles, but only an administrator with role assignment authority can change them.
            </p>
          </div>
        </div>
      )}

      {assignedRoles.length ===
        0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

          <div>
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-300">
              No role assigned
            </p>

            <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80 dark:text-amber-400">
              The user may be able to sign in, but role-based OMS functionality will not be available until a role is assigned.
            </p>
          </div>
        </div>
      )}

      <UserPanelCard
        title="Assigned roles"
        description="Roles currently selected for this user."
      >
        {assignedRoles.length ===
        0 ? (
          <div className="px-5 py-8 text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <ShieldCheck className="size-5" />
            </div>

            <p className="mt-3 text-sm font-medium text-foreground">
              No assigned roles
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Choose one of the available roles below.
            </p>
          </div>
        ) : (
          assignedRoles.map(
            ({
              code,
              roleId,
              staged,
            }) => {
              const futureStart =
                safeFutureDate(
                  staged?.effectiveFrom,
                );

              return (
                <UserPanelRow
                  key={
                    code
                  }
                  className="gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <RoleChip
                        roleCode={
                          code
                        }
                      />

                      {futureStart && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">
                          <Calendar className="size-3" />
                          Starts{" "}
                          {
                            futureStart
                          }
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {getRoleExplanation(
                        code,
                      )}
                    </p>

                    {(staged?.effectiveFrom ||
                      staged?.effectiveTo) && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {staged.effectiveFrom && (
                          <span>
                            From{" "}
                            {
                              staged.effectiveFrom
                            }
                          </span>
                        )}

                        {staged.effectiveTo && (
                          <span>
                            Until{" "}
                            {
                              staged.effectiveTo
                            }
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {canAssignRoles && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onToggleRole(
                          code,
                          roleId,
                        )
                      }
                      className="shrink-0 gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30"
                    >
                      <X className="size-3.5" />
                      Remove
                    </Button>
                  )}
                </UserPanelRow>
              );
            },
          )
        )}
      </UserPanelCard>

      <UserPanelCard
        title="Available roles"
        description="Add additional responsibilities to this user."
      >
        {availableRoles.length ===
        0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            All available roles are already assigned.
          </div>
        ) : (
          availableRoles.map(
            ({
              code,
              roleId,
              staged,
            }) => {
              const expanded =
                expandedRole ===
                code;

              return (
                <div
                  key={
                    code
                  }
                  className="border-b border-border/50 last:border-b-0"
                >
                  <div className="flex min-h-[72px] items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {getRoleDisplayName(
                            code,
                          )}
                        </span>

                        <span className="font-mono text-[10px] text-muted-foreground">
                          {
                            code
                          }
                        </span>
                      </div>

                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {getRoleExplanation(
                          code,
                        )}
                      </p>
                    </div>

                    {canAssignRoles && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpandedRole(
                              expanded
                                ? null
                                : code,
                            )
                          }
                          className="text-xs text-muted-foreground"
                        >
                          <Calendar className="mr-1.5 size-3.5" />
                          Dates
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onToggleRole(
                              code,
                              roleId,
                            )
                          }
                          className="gap-1.5"
                        >
                          <Plus className="size-3.5" />
                          Add
                        </Button>
                      </div>
                    )}
                  </div>

                  {expanded &&
                    canAssignRoles && (
                      <div className="grid gap-4 border-t border-border/50 bg-muted/20 px-5 py-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`role-start-${code}`}
                            className="text-xs"
                          >
                            Effective from
                          </Label>

                          <Input
                            id={`role-start-${code}`}
                            type="date"
                            value={
                              staged?.effectiveFrom ||
                              ""
                            }
                            onChange={(
                              event,
                            ) =>
                              onUpdateRoleDates(
                                code,
                                roleId,
                                event
                                  .target
                                  .value ||
                                  undefined,
                                staged?.effectiveTo,
                              )
                            }
                            startIcon={
                              <Calendar className="size-4" />
                            }
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`role-end-${code}`}
                            className="text-xs"
                          >
                            Effective until
                          </Label>

                          <Input
                            id={`role-end-${code}`}
                            type="date"
                            value={
                              staged?.effectiveTo ||
                              ""
                            }
                            onChange={(
                              event,
                            ) =>
                              onUpdateRoleDates(
                                code,
                                roleId,
                                staged?.effectiveFrom,
                                event
                                  .target
                                  .value ||
                                  undefined,
                              )
                            }
                            startIcon={
                              <Calendar className="size-4" />
                            }
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <p className="text-[11px] leading-relaxed text-muted-foreground">
                            Leave both fields empty if the role should remain active without a scheduled start or end date.
                          </p>
                        </div>
                      </div>
                    )}
                </div>
              );
            },
          )
        )}
      </UserPanelCard>
    </div>
  );
}