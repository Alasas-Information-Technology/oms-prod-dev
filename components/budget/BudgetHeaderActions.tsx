"use client";

import * as React from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { usePermission } from "@/hooks/usePermission";
import { PERMISSIONS } from "@/lib/constants/permissions";
import { IBudgetPeriodDto } from "@/lib/types/budget.types";

export interface BudgetHeaderActionsProps {
  selectedPeriod: string;
  onPeriodChange: (periodId: string) => void;
  periodData?: IBudgetPeriodDto;
  onOpenUploadDialog?: () => void;
  onOpenManagePeriodDialog?: () => void;
}

const AVAILABLE_PERIODS = [
  { id: "period-fy26", code: "FY 2026", name: "Financial Year 2026", status: "OPEN" },
  { id: "period-fy25", code: "FY 2025", name: "Financial Year 2025", status: "CLOSED" },
  { id: "period-fy27", code: "FY 2027", name: "Financial Year 2027 (Draft)", status: "DRAFT" },
];

/**
 * BudgetHeaderActions Component — Embedded directly in the 56px sticky Page Bar.
 *
 * Rules (Part 3 & Part 5 of BUDGET-CONTROL-CENTER-UI.md):
 * 1. Period selector lives in HEADER, not filter row.
 * 2. Status badge beside selector: Open (emerald) / Closed (zinc/amber).
 * 3. Upload budget (ghost/outline), Manage period (primary filled).
 * 4. ONE filled button only.
 * 5. Gate Upload on BUDGET.UPLOAD, Manage period on BUDGET.PERIOD.MANAGE (hide rather than disable).
 * 6. When period is closed, mutating actions show visible reason.
 */
export function BudgetHeaderActions({
  selectedPeriod,
  onPeriodChange,
  periodData,
  onOpenUploadDialog,
  onOpenManagePeriodDialog,
}: BudgetHeaderActionsProps) {
  const { can } = usePermission();

  const currentPeriodMeta =
    AVAILABLE_PERIODS.find((p) => p.id === selectedPeriod || p.code === selectedPeriod) ||
    AVAILABLE_PERIODS[0];

  const isClosed = periodData ? periodData.status === "CLOSED" : currentPeriodMeta.status === "CLOSED";
  const isOpen = periodData ? periodData.status === "OPEN" : currentPeriodMeta.status === "OPEN";

  // Permission Gates: Hide rather than disable if unauthorized
  const canUpload = can(PERMISSIONS.BUDGET_UPLOAD);
  const canManagePeriod = can(PERMISSIONS.BUDGET_PERIOD_MANAGE);

  return (
    <div className="flex items-center gap-2.5">
      {/* Upload Budget Button — Primary Action */}
      {canUpload && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  variant="default"
                  size="sm"
                  disabled={isClosed}
                  onClick={onOpenUploadDialog}
                  className="h-9 px-3.5 gap-1.5 text-xs font-semibold rounded-md shadow-xs transition-all cursor-pointer"
                >
                  <Upload className="size-3.5" />
                  <span>Upload budget</span>
                </Button>
              </span>
            </TooltipTrigger>
            {isClosed && (
              <TooltipContent className="text-xs">
                Financial period is closed. Uploads and baseline adjustments are locked.
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}
