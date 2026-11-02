"use client";

import * as React from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  format,
  isFuture,
  isPast,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  RoleChip,
} from "@/components/users2/RoleChip";
import {
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";

import {
  useRevokeRole,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";

import {
  IUserRoleAssignmentDto,
} from "@/lib/types/authorization.types";

interface UserRolesTimelineProps {
  userId: string;

  roles:
    IUserRoleAssignmentDto[];

  onOpenAssignDialog?: () => void;
}

function safeDate(
  value?:
    | string
    | null,
): Date | null {
  if (!value) {
    return null;
  }

  const parsed =
    new Date(value);

  if (
    Number.isNaN(
      parsed.getTime(),
    )
  ) {
    return null;
  }

  return parsed;
}

export function UserRolesTimeline({
  userId,
  roles,
  onOpenAssignDialog,
}: UserRolesTimelineProps) {
  const { can } =
    usePermission();

  const [
    roleToRevoke,
    setRoleToRevoke,
  ] =
    React.useState<IUserRoleAssignmentDto | null>(
      null,
    );

  const revokeMutation =
    useRevokeRole();

  const sortedRoles =
    React.useMemo(
      () =>
        [...roles].sort(
          (
            first,
            second,
          ) => {
            const firstDate =
              safeDate(
                first.effectiveFrom,
              );

            const secondDate =
              safeDate(
                second.effectiveFrom,
              );

            return (
              (secondDate?.getTime() ||
                0) -
              (firstDate?.getTime() ||
                0)
            );
          },
        ),
      [roles],
    );

  const handleRevoke =
    async () => {
      if (
        !roleToRevoke
      ) {
        return;
      }

      try {
        await revokeMutation.mutateAsync({
          userId,

          roleId:
            roleToRevoke.roleId,
        });

        toast.success(
          `${roleToRevoke.roleName || roleToRevoke.roleCode} revoked successfully.`,
        );

        setRoleToRevoke(
          null,
        );
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to revoke role",
        );
      }
    };

  return (
    <UserPanelCard
      title="Role assignment history"
      description="Current, scheduled and historical role assignments."
      headerAction={
        can(
          "USER.ROLE.ASSIGN",
        ) &&
        onOpenAssignDialog ? (
          <Button
            size="sm"
            onClick={
              onOpenAssignDialog
            }
            className="gap-1.5"
          >
            <Plus className="size-3.5" />
            Assign role
          </Button>
        ) : undefined
      }
    >
      {sortedRoles.length ===
      0 ? (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-[#D8D4FA] bg-[#F4F2FF] text-[#7474C1]">
            <ShieldCheck className="size-5" />
          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            No role assignments
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            No current or historical roles are available for this user.
          </p>
        </div>
      ) : (
        sortedRoles.map(
          (role) => {
            const start =
              safeDate(
                role.effectiveFrom,
              );

            const end =
              safeDate(
                role.effectiveTo,
              );

            const future =
              start
                ? isFuture(
                    start,
                  )
                : false;

            const expired =
              end
                ? isPast(end)
                : false;

            const active =
              role.isActive &&
              !future &&
              !expired;

            return (
              <UserPanelRow
                key={
                  role.userRoleId ||
                  `${role.roleId}-${role.effectiveFrom}`
                }
                className="items-start gap-4 py-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                      active
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : future
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                          : "bg-[#FFF1F1] text-[#D77C7C]"
                    }`}
                  >
                    {active ? (
                      <CheckCircle2 className="size-4" />
                    ) : future ? (
                      <Clock3 className="size-4" />
                    ) : (
                      <ShieldCheck className="size-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <RoleChip
                        roleCode={
                          role.roleCode
                        }
                        roleName={
                          role.roleName
                        }
                      />

                      {active && (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                        >
                          Active now
                        </Badge>
                      )}

                      {future && (
                        <Badge
                          variant="outline"
                          className="border-amber-200 bg-amber-50 text-[10px] text-amber-700"
                        >
                          Scheduled
                        </Badge>
                      )}

                      {expired && (
                        <Badge
                          variant="outline"
                          className="border-[#EAC2C2] bg-[#FFF7F7] text-[10px] text-[#B95F5F]"
                        >
                          Expired
                        </Badge>
                      )}

                      {!role.isActive &&
                        !expired && (
                          <Badge
                            variant="outline"
                            className="border-[#D8D4FA] bg-[#F4F2FF] text-[10px] text-[#625A96]"
                          >
                            Revoked
                          </Badge>
                        )}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      {start && (
                        <span className="flex items-center gap-1.5">
                          <CalendarDays className="size-3" />
                          From{" "}
                          {format(
                            start,
                            "dd MMM yyyy",
                          )}
                        </span>
                      )}

                      {end && (
                        <span className="flex items-center gap-1.5">
                          <Clock3 className="size-3" />
                          Until{" "}
                          {format(
                            end,
                            "dd MMM yyyy",
                          )}
                        </span>
                      )}

                      {!end && (
                        <span>
                          No expiry
                        </span>
                      )}
                    </div>

                    {role.assignedAt && (
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Assigned{" "}
                        {format(
                          new Date(
                            role.assignedAt,
                          ),
                          "dd MMM yyyy",
                        )}
                        {role.assignedBy
                          ? " by administrator"
                          : ""}
                      </p>
                    )}
                  </div>
                </div>

                {active &&
                  can(
                    "USER.ROLE.ASSIGN",
                  ) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setRoleToRevoke(
                          role,
                        )
                      }
                      className="size-8 shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
              </UserPanelRow>
            );
          },
        )
      )}

      <AlertDialog
        open={Boolean(
          roleToRevoke,
        )}
        onOpenChange={(open) =>
          !open &&
          setRoleToRevoke(
            null,
          )
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Revoke role?
            </AlertDialogTitle>

            <AlertDialogDescription>
              Revoking{" "}
              <strong>
                {roleToRevoke?.roleName ||
                  roleToRevoke?.roleCode}
              </strong>{" "}
              immediately removes the permissions provided by that role.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleRevoke
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {revokeMutation.isPending
                ? "Revoking..."
                : "Revoke role"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </UserPanelCard>
  );
}