"use client";

import * as React from "react";
import {
  Building2,
  Eye,
  Globe2,
  Network,
  Plus,
  Trash2,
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
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";

import {
  useRevokeScope,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";

import {
  IUserScopeAssignmentDto,
  ScopeCode,
} from "@/lib/types/authorization.types";

interface UserScopeCoverageCardProps {
  userId: string;

  scopes:
    IUserScopeAssignmentDto[];

  onOpenAssignDialog?: () => void;
}

function scopeIcon(
  code: string,
) {
  if (
    code ===
    ScopeCode.GLOBAL
  ) {
    return Globe2;
  }

  if (
    code ===
    ScopeCode.SECTION
  ) {
    return Network;
  }

  return Building2;
}

export function UserScopeCoverageCard({
  userId,
  scopes,
  onOpenAssignDialog,
}: UserScopeCoverageCardProps) {
  const { can } =
    usePermission();

  const [
    scopeToRevoke,
    setScopeToRevoke,
  ] =
    React.useState<IUserScopeAssignmentDto | null>(
      null,
    );

  const revokeMutation =
    useRevokeScope();

  const activeScopes =
    scopes.filter(
      (scope) =>
        scope.isActive,
    );

  const handleRevoke =
    async () => {
      if (
        !scopeToRevoke
      ) {
        return;
      }

      try {
        await revokeMutation.mutateAsync({
          userId,

          scopeId:
            scopeToRevoke.userOrganizationScopeId,
        });

        toast.success(
          "Organizational scope revoked successfully.",
        );

        setScopeToRevoke(
          null,
        );
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to revoke scope",
        );
      }
    };

  return (
    <UserPanelCard
      title="Organizational coverage"
      description="The organizational units this user is currently allowed to access."
      headerAction={
        can(
          "USER.SCOPE.ASSIGN",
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
            Assign scope
          </Button>
        ) : undefined
      }
    >
      {activeScopes.length ===
      0 ? (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-[#BDE9E1] bg-[#EAFBF7] text-[#34C3AE]">
            <Globe2 className="size-5" />
          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            No organizational scope assigned
          </p>

          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            This user currently has no explicit organizational coverage.
          </p>

          {can(
            "USER.SCOPE.ASSIGN",
          ) &&
            onOpenAssignDialog && (
              <Button
                variant="outline"
                size="sm"
                onClick={
                  onOpenAssignDialog
                }
                className="mt-4 gap-1.5"
              >
                <Plus className="size-3.5" />
                Assign scope
              </Button>
            )}
        </div>
      ) : (
        activeScopes.map(
          (scope) => {
            const Icon =
              scopeIcon(
                scope.scopeCode,
              );

            const global =
              scope.scopeCode ===
              ScopeCode.GLOBAL;

            const title =
              scope.scopeName ||
              scope.scopeCode;

            const unit =
              scope.orgUnitName ||
              scope.orgUnitCode ||
              (global
                ? "Entire organization"
                : "Assigned organizational unit");

            return (
              <UserPanelRow
                key={
                  scope.userOrganizationScopeId
                }
                className="items-start gap-4 py-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                      global
                        ? "bg-primary/10 text-primary"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                    }`}
                  >
                    <Icon className="size-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {title}
                      </p>

                      <Badge
                        variant="outline"
                        className="border-[#BDE9E1] bg-[#F2FFFC] text-[10px] text-[#277F72]"
                      >
                        {scope.scopeCode}
                      </Badge>
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {unit}
                    </p>

                    <div className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      <Eye className="mt-0.5 size-3.5 shrink-0 text-primary" />

                      <span>
                        {global
                          ? "Includes all organizational units permitted by enterprise policy."
                          : "Includes applicable child units underneath this organizational node."}
                      </span>
                    </div>
                  </div>
                </div>

                {can(
                  "USER.SCOPE.ASSIGN",
                ) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setScopeToRevoke(
                        scope,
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
          scopeToRevoke,
        )}
        onOpenChange={(open) =>
          !open &&
          setScopeToRevoke(
            null,
          )
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Revoke organizational scope?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This immediately removes access to{" "}
              <strong>
                {scopeToRevoke?.orgUnitName ||
                  scopeToRevoke?.scopeName ||
                  scopeToRevoke?.scopeCode}
              </strong>
              {" "}and the applicable descendant units.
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
                : "Revoke scope"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </UserPanelCard>
  );
}