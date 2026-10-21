"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  ShieldAlert,
  XCircle,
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";

import { useCreateOverride } from "@/hooks/useAuthorization";

interface AddOverrideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userName?: string;
}

const COMMON_PERMISSIONS = [
  {
    id: "3053433E-F36B-1410-85ED-009A959FB501",
    code: "USER.CREATE",
    name: "Create User Accounts",
    area: "Administration",
  },
  {
    id: "3053433E-F36B-1410-85ED-009A959FB502",
    code: "USER.DELETE",
    name: "Delete User Accounts",
    area: "Administration",
  },
  {
    id: "3053433E-F36B-1410-85ED-009A959FB503",
    code: "USER.IMPORT",
    name: "Bulk User Import",
    area: "Administration",
  },
  {
    id: "3053433E-F36B-1410-85ED-009A959FB504",
    code: "ORG.DELETE",
    name: "Delete Organization Units",
    area: "Organization",
  },
  {
    id: "3053433E-F36B-1410-85ED-009A959FB505",
    code: "PROCUREMENT.APPROVE",
    name: "Approve Purchase Requests",
    area: "Procurement",
  },
  {
    id: "3053433E-F36B-1410-85ED-009A959FB506",
    code: "BUDGET.REALLOCATE",
    name: "Reallocate Budgets",
    area: "Budget",
  },
];

export function AddOverrideDialog({
  open,
  onOpenChange,
  userId,
  userName,
}: AddOverrideDialogProps) {
  const [selectedPermId, setSelectedPermId] =
    React.useState(COMMON_PERMISSIONS[0].id);

  const [isGranted, setIsGranted] =
    React.useState(true);

  const [reason, setReason] =
    React.useState("");

  const overrideMutation =
    useCreateOverride();

  const selectedPermission =
    COMMON_PERMISSIONS.find(
      (permission) =>
        permission.id ===
        selectedPermId,
    ) ?? COMMON_PERMISSIONS[0];

  const resetForm = () => {
    setSelectedPermId(
      COMMON_PERMISSIONS[0].id,
    );

    setIsGranted(true);
    setReason("");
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

    if (!reason.trim()) {
      toast.error(
        "A business justification is required for every permission override.",
      );

      return;
    }

    try {
      await overrideMutation.mutateAsync({
        userId,

        dto: {
          permissionId:
            selectedPermId,

          isGranted,

          reason:
            reason.trim(),
        },
      });

      toast.success(
        isGranted
          ? "Special permission granted successfully."
          : "Permission restriction applied successfully.",
      );

      handleOpenChange(false);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create permission override",
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-[620px]">
        <div className="h-1 bg-violet-500" />

        <div className="px-6 pt-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300">
                <KeyRound className="size-5" />
              </div>

              <div className="min-w-0">
                <DialogTitle>
                  Special permission access
                </DialogTitle>

                <DialogDescription className="mt-1 leading-relaxed">
                  Create an explicit exception for{" "}
                  <strong>
                    {userName ||
                      "this user"}
                  </strong>
                  . Direct overrides take precedence over normal role access.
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
            <Label>
              Override type *
            </Label>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  setIsGranted(true)
                }
                className={cn(
                  "flex min-h-[92px] items-start gap-3 rounded-xl border p-4 text-left transition-all",

                  isGranted
                    ? "border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/20 dark:ring-emerald-900"
                    : "border-border/70 bg-card dark:bg-background hover:bg-muted/30",
                )}
              >
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",

                    isGranted
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <CheckCircle2 className="size-4" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Grant access
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Give the user one capability they would not normally receive.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setIsGranted(false)
                }
                className={cn(
                  "flex min-h-[92px] items-start gap-3 rounded-xl border p-4 text-left transition-all",

                  !isGranted
                    ? "border-rose-400 bg-rose-50/70 ring-1 ring-rose-200 dark:border-rose-800 dark:bg-rose-950/20 dark:ring-rose-900"
                    : "border-border/70 bg-card dark:bg-background hover:bg-muted/30",
                )}
              >
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",

                    !isGranted
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <XCircle className="size-4" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Block access
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Explicitly prevent one capability even if a role normally grants it.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="users2-permission-override">
              Permission *
            </Label>

            <Select
              value={selectedPermId}
              onValueChange={
                setSelectedPermId
              }
            >
              <SelectTrigger id="users2-permission-override">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {COMMON_PERMISSIONS.map(
                  (permission) => (
                    <SelectItem
                      key={
                        permission.id
                      }
                      value={
                        permission.id
                      }
                    >
                      {permission.name} —{" "}
                      {permission.code}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300">
                <ShieldAlert className="size-4" />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  Selected permission
                </p>

                <p className="mt-1 text-sm font-semibold text-foreground">
                  {selectedPermission.name}
                </p>

                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                  {selectedPermission.code}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Area:{" "}
                  {selectedPermission.area}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="users2-override-reason">
                Business justification *
              </Label>

              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-rose-600">
                Required
              </span>
            </div>

            <Textarea
              id="users2-override-reason"
              rows={4}
              value={reason}
              onChange={(event) =>
                setReason(
                  event.target.value,
                )
              }
              placeholder="State why this exception is required, including a ticket or approval reference when applicable..."
              required
            />

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              This justification becomes part of the security audit trail.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />

            <p className="leading-relaxed">
              Use direct overrides only for genuine exceptions. Long-term access should normally be provided through roles and organizational scope.
            </p>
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
                overrideMutation.isPending ||
                !reason.trim()
              }
              className={cn(
                isGranted
                  ? ""
                  : "bg-rose-600 text-white hover:bg-rose-700",
              )}
            >
              {overrideMutation.isPending
                ? "Applying..."
                : isGranted
                  ? "Grant permission"
                  : "Block permission"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}