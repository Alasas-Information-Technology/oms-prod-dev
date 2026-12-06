"use client";

import * as React from "react";
import {
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  useAssignRole,
  useMasterRoles,
} from "@/hooks/useAuthorization";
import {
  getRoleDisplayName,
  getRoleExplanation,
} from "@/lib/constants/user-admin.constants";

interface AssignRoleDialogProps {
  open: boolean;
  onOpenChange: (
    open: boolean,
  ) => void;
  userId: string;
  userName?: string;
}

export function AssignRoleDialog({
  open,
  onOpenChange,
  userId,
  userName,
}: AssignRoleDialogProps) {
  const [
    selectedRoleId,
    setSelectedRoleId,
  ] = React.useState("");

  const [
    effectiveFrom,
    setEffectiveFrom,
  ] = React.useState("");

  const [
    effectiveTo,
    setEffectiveTo,
  ] = React.useState("");

  const {
    data: masterRoles,
  } = useMasterRoles();

  const assignMutation =
    useAssignRole();

  const availableRoles =
    React.useMemo(() => {
      if (
        masterRoles &&
        masterRoles.length >
          0
      ) {
        return masterRoles
          .filter(
            (role) =>
              !role.roleCode
                .toUpperCase()
                .startsWith(
                  "VENDOR",
                ),
          )
          .map(
            (role) => ({
              roleId:
                role.roleId,

              code:
                role.roleCode,

              name:
                role.roleName ||
                getRoleDisplayName(
                  role.roleCode,
                ),

              desc:
                role.description ||
                getRoleExplanation(
                  role.roleCode,
                ),
            }),
          );
      }

      return [
        {
          roleId: "HOD",
          code: "HOD",
          name: "Head of Department",
          desc: "Approves requisitions and manages department responsibilities.",
        },
        {
          roleId:
            "LINE_MANAGER",
          code:
            "LINE_MANAGER",
          name: "Line Manager",
          desc: "Supervises direct team members and operational work.",
        },
        {
          roleId:
            "REQUESTOR",
          code:
            "REQUESTOR",
          name: "Requestor",
          desc: "Creates operational and workforce requisitions.",
        },
        {
          roleId: "HR",
          code: "HR",
          name: "Human Resources",
          desc: "Supports workforce governance and candidate review.",
        },
        {
          roleId:
            "FINANCE",
          code:
            "FINANCE",
          name: "Finance Officer",
          desc: "Reviews budget allocations and financial controls.",
        },
        {
          roleId:
            "PROCUREMENT",
          code:
            "PROCUREMENT",
          name: "Procurement Specialist",
          desc: "Coordinates vendor sourcing and procurement activity.",
        },
        {
          roleId:
            "AUDITOR",
          code:
            "AUDITOR",
          name: "Compliance Auditor",
          desc: "Provides read-only access for governance and audit.",
        },
        {
          roleId:
            "ORG_ADMIN",
          code:
            "ORG_ADMIN",
          name: "Organization Administrator",
          desc: "Maintains organization structures and related administration.",
        },
        {
          roleId:
            "SYSTEM_ADMIN",
          code:
            "SYSTEM_ADMIN",
          name: "System Administrator",
          desc: "Provides full platform-level administrative access.",
        },
      ];
    }, [masterRoles]);

  const selectedRole =
    availableRoles.find(
      (role) =>
        role.roleId ===
        selectedRoleId,
    );

  const resetForm = () => {
    setSelectedRoleId("");
    setEffectiveFrom("");
    setEffectiveTo("");
  };

  const handleOpenChange = (
    nextOpen: boolean,
  ) => {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      resetForm();
    }
  };

  const handleSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!selectedRoleId) {
      toast.error(
        "Please select a role to assign.",
      );

      return;
    }

    if (
      effectiveFrom &&
      effectiveTo &&
      new Date(effectiveTo) <
        new Date(effectiveFrom)
    ) {
      toast.error(
        "The role end date cannot be before the start date.",
      );

      return;
    }

    try {
      await assignMutation.mutateAsync({
        userId,

        dto: {
          roleId:
            selectedRoleId,

          effectiveFrom:
            effectiveFrom
              ? new Date(
                  effectiveFrom,
                ).toISOString()
              : new Date().toISOString(),

          ...(effectiveTo
            ? {
                effectiveTo:
                  new Date(
                    effectiveTo,
                  ).toISOString(),
              }
            : {}),
        },
      });

      toast.success(
        `${selectedRole?.name || "Role"} assigned successfully.`,
      );

      handleOpenChange(false);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to assign role",
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-[600px]">
        <div className="h-1 bg-blue-500" />

        <div className="px-6 pt-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                <ShieldCheck className="size-5" />
              </div>

              <div>
                <DialogTitle>
                  Assign role
                </DialogTitle>

                <DialogDescription className="mt-1 leading-relaxed">
                  Grant operational responsibility to{" "}
                  <strong>
                    {userName ||
                      "this user"}
                  </strong>
                  . Role assignments may be permanent or effective-dated.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 px-6 pb-6 pt-5"
        >
          <div className="space-y-2">
            <Label htmlFor="users2-assign-role">
              Role *
            </Label>

            <Select
              value={selectedRoleId}
              onValueChange={
                setSelectedRoleId
              }
            >
              <SelectTrigger id="users2-assign-role">
                <SelectValue placeholder="Choose a role..." />
              </SelectTrigger>

              <SelectContent>
                {availableRoles.map(
                  (role) => (
                    <SelectItem
                      key={
                        role.roleId
                      }
                      value={
                        role.roleId
                      }
                    >
                      {role.name} —{" "}
                      {role.code}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          {selectedRole && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  <CheckCircle2 className="size-4" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-blue-950 dark:text-blue-200">
                    {selectedRole.name}
                  </p>

                  <p className="mt-0.5 font-mono text-[10px] text-blue-700/70 dark:text-blue-400">
                    {selectedRole.code}
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-blue-900/80 dark:text-blue-300/80">
                    {selectedRole.desc}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays className="size-4 text-muted-foreground" />

              <div>
                <p className="text-sm font-semibold text-foreground">
                  Effective period
                </p>

                <p className="text-xs text-muted-foreground">
                  Leave the dates empty for immediate, permanent access.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="users2-role-from">
                  Effective from
                </Label>

                <Input
                  id="users2-role-from"
                  type="date"
                  value={
                    effectiveFrom
                  }
                  onChange={(event) =>
                    setEffectiveFrom(
                      event.target
                        .value,
                    )
                  }
                />

                <p className="text-[11px] text-muted-foreground">
                  Default: immediately
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="users2-role-to">
                  Effective until
                </Label>

                <Input
                  id="users2-role-to"
                  type="date"
                  value={
                    effectiveTo
                  }
                  min={
                    effectiveFrom ||
                    undefined
                  }
                  onChange={(event) =>
                    setEffectiveTo(
                      event.target
                        .value,
                    )
                  }
                />

                <p className="text-[11px] text-muted-foreground">
                  Default: no expiry
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                handleOpenChange(false)
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                assignMutation.isPending ||
                !selectedRoleId
              }
            >
              {assignMutation.isPending
                ? "Assigning..."
                : "Assign role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}