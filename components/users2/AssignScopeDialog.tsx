"use client";

import * as React from "react";
import {
  Building2,
  Eye,
  Globe2,
  Network,
} from "lucide-react";
import { toast } from "sonner";

import { OrgUnitPicker } from "@/components/organization/OrgUnitPicker";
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

import {
  useAssignScope,
  useScopeCoveragePreview,
} from "@/hooks/useAuthorization";
import { useOrgUnitTypes } from "@/hooks/useOrganization";
import {
  buildScopeLevelDefinitions,
  normalizeScopeLevelCode,
} from "@/lib/constants/user-admin.constants";
import { OrgUnitSummaryDto } from "@/lib/types/organization.types";

interface AssignScopeDialogProps {
  open: boolean;
  onOpenChange: (
    open: boolean,
  ) => void;
  userId: string;
  userName?: string;
}

function ScopeIcon({
  code,
}: {
  code: string;
}) {
  if (
    code === "GLOBAL"
  ) {
    return (
      <Globe2 className="size-5" />
    );
  }

  if (
    code === "SECTION"
  ) {
    return (
      <Network className="size-5" />
    );
  }

  return (
    <Building2 className="size-5" />
  );
}

export function AssignScopeDialog({
  open,
  onOpenChange,
  userId,
  userName,
}: AssignScopeDialogProps) {
  const [
    selectedLevelCode,
    setSelectedLevelCode,
  ] =
    React.useState(
      "DEPARTMENT",
    );

  const [
    selectedUnit,
    setSelectedUnit,
  ] =
    React.useState<OrgUnitSummaryDto | null>(
      null,
    );

  const { data: orgUnitTypes } = useOrgUnitTypes();

  const assignableLevels = React.useMemo(
    () =>
      buildScopeLevelDefinitions(orgUnitTypes).filter(
        (level) => level.code !== "SELF_ONLY",
      ),
    [orgUnitTypes],
  );

  const selectedLevel =
    React.useMemo(
      () => {
        const normalized = normalizeScopeLevelCode(selectedLevelCode);
        return (
          assignableLevels.find((level) => level.code === normalized) ||
          assignableLevels[0]
        );
      },
      [assignableLevels, selectedLevelCode],
    );

  const isGlobal =
    selectedLevel.code ===
    "GLOBAL";

  const shouldFetchPreview =
    Boolean(
      selectedLevel.scopeDefinitionId,
    ) &&
    (isGlobal ||
      Boolean(
        selectedUnit,
      ));

  const {
    data: previewData,
    isLoading:
      isPreviewLoading,
  } =
    useScopeCoveragePreview(
      shouldFetchPreview
        ? selectedLevel.scopeDefinitionId
        : undefined,

      isGlobal
        ? undefined
        : selectedUnit?.orgUnitId,

      {
        enabled:
          shouldFetchPreview,
      },
    );

  const assignMutation =
    useAssignScope();

  const resetForm = () => {
    setSelectedLevelCode(
      "DEPARTMENT",
    );

    setSelectedUnit(
      null,
    );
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

    if (
      !isGlobal &&
      !selectedUnit
    ) {
      toast.error(
        "Please select an organizational unit.",
      );

      return;
    }

    try {
      await assignMutation.mutateAsync({
        userId,

        dto: {
          scopeDefinitionId:
            selectedLevel.scopeDefinitionId,

          orgUnitId:
            isGlobal
              ? undefined
              : selectedUnit?.orgUnitId,

          departmentId:
            selectedLevel.code ===
            "DEPARTMENT"
              ? selectedUnit?.orgUnitId
              : undefined,

          businessUnitId:
            selectedLevel.code === "BU_SECTOR" ||
            selectedLevel.code === "BUSINESS_UNIT"
              ? selectedUnit?.orgUnitId
              : undefined,

          organizationId:
            selectedLevel.code === "CHAIR" ||
            selectedLevel.code === "ORGANIZATION"
              ? selectedUnit?.orgUnitId
              : undefined,

          sectionId:
            selectedLevel.code ===
            "SECTION"
              ? selectedUnit?.orgUnitId
              : undefined,
        },
      });

      toast.success(
        "Organizational access assigned successfully.",
      );

      handleOpenChange(false);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to assign organizational scope",
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-[620px]">
        <div className="h-1 bg-emerald-500" />

        <div className="px-6 pt-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                <Building2 className="size-5" />
              </div>

              <div>
                <DialogTitle>
                  Assign organizational access
                </DialogTitle>

                <DialogDescription className="mt-1 leading-relaxed">
                  Define which part of the DIEZ organization{" "}
                  <strong>
                    {userName ||
                      "this user"}
                  </strong>{" "}
                  can view and work with.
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
            <Label htmlFor="users2-scope-level">
              Visibility level *
            </Label>

            <Select
              value={
                selectedLevelCode
              }
              onValueChange={(
                value,
              ) => {
                setSelectedLevelCode(
                  value,
                );

                setSelectedUnit(
                  null,
                );
              }}
            >
              <SelectTrigger id="users2-scope-level">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {assignableLevels.map(
                  (level) => (
                    <SelectItem
                      key={
                        level.code
                      }
                      value={
                        level.code
                      }
                    >
                      {level.label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                <ScopeIcon
                  code={
                    selectedLevel.code
                  }
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-foreground">
                  {selectedLevel.label}
                </p>

                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {selectedLevel.explanation}
                </p>
              </div>
            </div>
          </div>

          {!isGlobal && (
            <div className="space-y-2">
              <Label>
                Organizational unit *
              </Label>

              <OrgUnitPicker
                value={
                  selectedUnit?.orgUnitId ||
                  null
                }
                onChange={
                  setSelectedUnit
                }
                filterByType={
                  selectedLevel.unitTypeId
                }
                placeholder={`Search and select ${selectedLevel.label.toLowerCase()}...`}
              />
            </div>
          )}

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <Eye className="size-4" />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-blue-700 dark:text-blue-300">
                  Coverage preview
                </p>

                <p className="mt-1 text-sm font-semibold text-blue-950 dark:text-blue-200">
                  {isGlobal
                    ? "Enterprise-wide visibility"
                    : selectedUnit
                      ? selectedUnit.name
                      : "Select an organizational unit"}
                </p>

                <p className="mt-1 text-xs leading-relaxed text-blue-900/75 dark:text-blue-300/80">
                  {isGlobal
                    ? "This user will be able to access all organizational units available under enterprise scope."
                    : !selectedUnit
                      ? "Choose a unit above to calculate the resulting access coverage."
                      : isPreviewLoading
                        ? "Calculating accessible organizational units..."
                        : `This selection provides access to ${
                            previewData?.accessibleOrgUnitsCount ??
                            1
                          } organizational unit${
                            (previewData?.accessibleOrgUnitsCount ??
                              1) ===
                            1
                              ? ""
                              : "s"
                          }, including applicable descendants.`}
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
                (!isGlobal &&
                  !selectedUnit)
              }
            >
              {assignMutation.isPending
                ? "Assigning..."
                : "Assign access"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}