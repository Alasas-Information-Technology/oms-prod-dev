"use client";

import * as React from "react";
import {
  ArrowRight,
  CalendarDays,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";

import {
  useCancelDelegation,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";

import {
  IDelegationDto,
} from "@/lib/types/authorization.types";

interface UserDelegationsPanelProps {
  userId: string;

  userName?: string;

  delegations:
    IDelegationDto[];

  onOpenCreateDialog?: () => void;
}

function safeFormatDate(
  value?:
    | string
    | Date
    | null,
): string {
  if (!value) {
    return "—";
  }

  try {
    const parsed =
      new Date(value);

    if (
      Number.isNaN(
        parsed.getTime(),
      )
    ) {
      return "—";
    }

    return format(
      parsed,
      "d MMM yyyy",
    );
  } catch {
    return "—";
  }
}

function DelegationRow({
  delegation,
  title,
  subtitle,
  canManage,
  onCancel,
}: {
  delegation:
    IDelegationDto;

  title: string;

  subtitle: string;

  canManage:
    boolean;

  onCancel:
    () => void;
}) {
  return (
    <UserPanelRow
      className={
        !delegation.isActive
          ? "bg-[#FFF9F9] opacity-80"
          : undefined
      }
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
            delegation.isActive
              ? "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300"
              : "bg-[#FFF1F1] text-[#D77C7C]"
          }`}
        >
          <UserCheck className="size-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-foreground">
              {
                title
              }
            </p>

            <Badge
              variant="outline"
              className={
                delegation.isActive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                  : "border-[#EAC2C2] bg-[#FFF7F7] text-[#B95F5F]"
              }
            >
              {delegation.isActive
                ? "Active"
                : "Ended"}
            </Badge>
          </div>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {
              subtitle
            }
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <CalendarDays className="size-3.5" />

            <span>
              {safeFormatDate(
                delegation.startDate,
              )}
            </span>

            <ArrowRight className="size-3" />

            <span>
              {safeFormatDate(
                delegation.endDate,
              )}
            </span>
          </div>

          {delegation.reason && (
            <p className="mt-2 line-clamp-2 text-xs italic leading-relaxed text-muted-foreground">
              &quot;
              {
                delegation.reason
              }
              &quot;
            </p>
          )}

          {delegation.permissionCodes &&
            delegation.permissionCodes.length >
              0 && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                {
                  delegation.permissionCodes
                    .length
                }{" "}
                delegated permission
                {delegation.permissionCodes
                  .length ===
                1
                  ? ""
                  : "s"}
              </p>
            )}
        </div>
      </div>

      {delegation.isActive &&
        canManage && (
        <Button
          variant="ghost"
          size="icon"
          onClick={
            onCancel
          }
          className="size-8 shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30"
          title="End standing-in arrangement"
        >
          <Trash2 className="size-4" />
        </Button>
      )}
    </UserPanelRow>
  );
}

export function UserDelegationsPanel({
  userId,
  userName = "this user",
  delegations,
  onOpenCreateDialog,
}: UserDelegationsPanelProps) {
  const { can } =
    usePermission();

  const [
    delegationToCancel,
    setDelegationToCancel,
  ] =
    React.useState<IDelegationDto | null>(
      null,
    );

  const cancelMutation =
    useCancelDelegation();

  const canManage =
    can(
      "USER.DELEGATION.MANAGE",
    );

  const standingInForOthers =
    delegations.filter(
      (delegation) =>
        delegation.toUserId ===
        userId,
    );

  const othersStandingIn =
    delegations.filter(
      (delegation) =>
        delegation.fromUserId ===
        userId,
    );

  const activeReceived =
    standingInForOthers.filter(
      (delegation) =>
        delegation.isActive,
    ).length;

  const activeGranted =
    othersStandingIn.filter(
      (delegation) =>
        delegation.isActive,
    ).length;

  const handleCancel =
    async () => {
      if (
        !delegationToCancel
      ) {
        return;
      }

      try {
        await cancelMutation.mutateAsync(
          delegationToCancel.delegationId,
        );

        toast.success(
          "Standing-in arrangement ended successfully.",
        );

        setDelegationToCancel(
          null,
        );
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data
            ?.message ||
            err?.message ||
            "Failed to end standing-in arrangement",
        );
      }
    };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
              <UserCheck className="size-4" />
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Standing in for others
              </p>

              <p className="mt-0.5 text-xl font-semibold text-foreground">
                {
                  activeReceived
                }
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300">
              <Users className="size-4" />
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Others standing in
              </p>

              <p className="mt-0.5 text-xl font-semibold text-foreground">
                {
                  activeGranted
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      <UserPanelCard
        title="Standing in for colleagues"
        description="Temporary authority this user has received from another person."
      >
        {standingInForOthers.length ===
        0 ? (
          <div className="px-5 py-10 text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-xl border border-[#C9D7F7] bg-[#EEF4FF] text-[#6685D5]">
              <UserCheck className="size-5" />
            </div>

            <p className="mt-3 text-sm font-medium text-foreground">
              No received arrangements
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              This user is not currently standing in for anyone.
            </p>
          </div>
        ) : (
          standingInForOthers.map(
            (
              delegation,
            ) => (
              <DelegationRow
                key={
                  delegation.delegationId
                }
                delegation={
                  delegation
                }
                title={`Standing in for ${
                  delegation.fromUserName ||
                  delegation.fromUserId
                }`}
                subtitle="Temporary access received from another user."
                canManage={
                  canManage
                }
                onCancel={() =>
                  setDelegationToCancel(
                    delegation,
                  )
                }
              />
            ),
          )
        )}
      </UserPanelCard>

      <UserPanelCard
        title={`Colleagues standing in for ${userName}`}
        description="People temporarily acting with this user's delegated authority."
        headerAction={
          canManage &&
          onOpenCreateDialog ? (
            <Button
              type="button"
              size="sm"
              onClick={
                onOpenCreateDialog
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" />
              Add arrangement
            </Button>
          ) : undefined
        }
      >
        {othersStandingIn.length ===
        0 ? (
          <div className="px-5 py-10 text-center">
            <div className="mx-auto flex size-10 items-center justify-center rounded-xl border border-[#D8D4FA] bg-[#F4F2FF] text-[#7474C1]">
              <Users className="size-5" />
            </div>

            <p className="mt-3 text-sm font-medium text-foreground">
              Nobody is standing in
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              There are currently no delegation arrangements created by this user.
            </p>
          </div>
        ) : (
          othersStandingIn.map(
            (
              delegation,
            ) => (
              <DelegationRow
                key={
                  delegation.delegationId
                }
                delegation={
                  delegation
                }
                title={`${
                  delegation.toUserName ||
                  delegation.toUserId
                } standing in`}
                subtitle={`Acting temporarily on behalf of ${userName}.`}
                canManage={
                  canManage
                }
                onCancel={() =>
                  setDelegationToCancel(
                    delegation,
                  )
                }
              />
            ),
          )
        )}
      </UserPanelCard>

      <AlertDialog
        open={Boolean(
          delegationToCancel,
        )}
        onOpenChange={(
          open,
        ) =>
          !open &&
          setDelegationToCancel(
            null,
          )
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              End standing-in arrangement?
            </AlertDialogTitle>

            <AlertDialogDescription>
              Ending this arrangement will immediately remove the delegated access. Previous actions remain preserved in the audit trail.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleCancel
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {cancelMutation.isPending
                ? "Ending..."
                : "End arrangement"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}