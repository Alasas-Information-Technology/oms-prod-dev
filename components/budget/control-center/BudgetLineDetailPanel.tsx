"use client";

import * as React from "react";
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IBudgetLine } from "@/lib/api/budget-lines";
import { toast } from "sonner";

interface BudgetLineDetailPanelProps {
  budgetLine: IBudgetLine | null;
  onClose?: () => void;
  onEdit?: (line: IBudgetLine) => void;
  onDelete?: (line: IBudgetLine) => void;
}

function formatAED(amount: number): string {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function StatusBadge({ status }: { status: string }) {
  const norm = (status || "").toUpperCase();
  if (norm === "ACTIVE" || norm === "OPEN") {
    return (
      <Badge tone="success" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
        ACTIVE
      </Badge>
    );
  }
  if (norm === "FROZEN") {
    return (
      <Badge tone="accent" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
        <span className="size-1.5 rounded-full bg-sky-500" />
        FROZEN
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
      <span className="size-1.5 rounded-full bg-muted-foreground/60" />
      {norm || "CLOSED"}
    </Badge>
  );
}

export function BudgetLineDetailPanel({
  budgetLine,
  onClose,
  onEdit,
  onDelete,
}: BudgetLineDetailPanelProps) {
  const [copiedOracle, setCopiedOracle] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState(false);

  const copyToClipboard = (text: string, type: "oracle" | "id") => {
    navigator.clipboard.writeText(text);
    if (type === "oracle") {
      setCopiedOracle(true);
      toast.success("Oracle account string copied");
      setTimeout(() => setCopiedOracle(false), 1800);
    } else {
      setCopiedId(true);
      toast.success("Budget line ID copied");
      setTimeout(() => setCopiedId(false), 1800);
    }
  };

  if (!budgetLine) {
    return (
      <div className="rounded-xl border border-dashed border-border/80 bg-card p-6 flex flex-col items-center justify-center text-center h-full min-h-[300px] max-h-[calc(100vh-320px)]">
        <div className="size-9 rounded-lg bg-muted/60 border border-border/60 flex items-center justify-center mb-2.5 text-muted-foreground">
          <Info className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">Budget Line Summary</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
          Click any budget line in the table to view its full details and actions.
        </p>
      </div>
    );
  }

  return (
    <Card className="rounded-xl border border-border/80 bg-card shadow-2xs p-3.5 flex flex-col justify-between max-h-[calc(100vh-320px)] animate-in fade-in-50 duration-200">
      {/* Scrollable details container (if viewport is ever tiny) */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border/70 pb-2.5 gap-2 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground font-mono truncate">
                {budgetLine.lineCode}
              </span>
              <StatusBadge status={budgetLine.status} />
            </div>
            <h2
              className="text-xs font-medium text-muted-foreground truncate"
              title={budgetLine.lineName}
            >
              {budgetLine.lineName}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onClose && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-6 w-6 p-0 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span className="sr-only">Close summary</span>
              </Button>
            )}
          </div>
        </div>

        {/* Annual Budget Box */}
        <div className="rounded-lg bg-surface-2/60 border border-border/80 px-3 py-2 flex items-center justify-between shadow-2xs">
          <div>
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
              Annual Budget
            </span>
            <div className="text-base font-bold tracking-tight text-foreground tabular-nums mt-0.5">
              {formatAED(budgetLine.annualBudget || 0)}
            </div>
          </div>

          <div className="flex flex-col items-end gap-0.5">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-card border border-border/80 text-foreground shadow-2xs">
              {budgetLine.currencyCode || "AED"}
            </span>
            {budgetLine.unitCode && (
              <span className="text-[10px] font-mono text-muted-foreground">
                {budgetLine.unitCode}
              </span>
            )}
          </div>
        </div>

        {/* Details Grid */}
        <div className="rounded-lg bg-surface-2/40 border border-border/80 p-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {/* Fiscal Year */}
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Fiscal Year
              </span>
              <span className="font-semibold text-foreground text-xs mt-0.5 block truncate">
                {budgetLine.fiscalYearCode || budgetLine.fiscalYearId}
              </span>
            </div>

            {/* Organization Unit */}
            <div>
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Org Unit
              </span>
              <span
                className="font-semibold text-foreground text-xs mt-0.5 block truncate"
                title={budgetLine.orgUnitName || budgetLine.orgUnitCode || budgetLine.orgUnitId}
              >
                {budgetLine.orgUnitName || budgetLine.orgUnitCode || budgetLine.orgUnitId}
              </span>
            </div>

            {/* Budget Category */}
            <div className="col-span-2">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Budget Category
              </span>
              <span
                className="font-semibold text-foreground text-xs mt-0.5 block truncate"
                title={budgetLine.budgetCategoryName || budgetLine.budgetCategoryCode || budgetLine.budgetCategoryId}
              >
                {budgetLine.budgetCategoryName || budgetLine.budgetCategoryCode || budgetLine.budgetCategoryId}
              </span>
            </div>
          </div>

          {/* Oracle Account String & Line UUID */}
          <div className="pt-2 border-t border-border/60 space-y-1.5">
            {/* Oracle Account String */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium text-[11px] shrink-0">Oracle Account:</span>
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="text-xs font-mono text-foreground truncate max-w-[170px]"
                  title={budgetLine.oracleAccountString}
                >
                  {budgetLine.oracleAccountString}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(budgetLine.oracleAccountString, "oracle")}
                  className="cursor-pointer text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors shrink-0"
                  title="Copy account string"
                >
                  {copiedOracle ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {/* Budget Line ID */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium text-[11px] shrink-0">Line ID:</span>
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="text-[11px] font-mono text-muted-foreground truncate max-w-[170px]"
                  title={budgetLine.budgetLineId}
                >
                  {budgetLine.budgetLineId}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(budgetLine.budgetLineId, "id")}
                  className="cursor-pointer text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors shrink-0"
                  title="Copy ID"
                >
                  {copiedId ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Ownership & Audit */}
        <div className="rounded-lg bg-surface-2/40 border border-border/80 px-2.5 py-2 space-y-1 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground font-medium text-[11px]">Owner:</span>
            <span
              className="font-semibold text-foreground truncate max-w-[190px] text-xs"
              title={budgetLine.ownerDisplayName || budgetLine.ownerUsername || budgetLine.ownerUserId}
            >
              {budgetLine.ownerDisplayName || budgetLine.ownerUsername || budgetLine.ownerUserId}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
            <span>Created:</span>
            <span className="text-foreground tabular-nums truncate max-w-[190px]">
              {budgetLine.createdDate || "—"} {budgetLine.createdBy ? `(${budgetLine.createdBy})` : ""}
            </span>
          </div>

          {budgetLine.modifiedDate && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Modified:</span>
              <span className="text-foreground tabular-nums truncate max-w-[190px]">
                {budgetLine.modifiedDate} {budgetLine.modifiedBy ? `(${budgetLine.modifiedBy})` : ""}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons in Panel */}
      <div className="flex items-center gap-2 pt-2 border-t border-border/70 mt-auto shrink-0">
        {onEdit && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(budgetLine)}
            className="flex-1 h-8 text-xs font-semibold rounded-md border-border/80 shadow-2xs gap-1.5 cursor-pointer"
          >
            <Pencil className="size-3.5 text-primary" />
            <span>Update</span>
          </Button>
        )}

        {onDelete && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDelete(budgetLine)}
            className="h-8 px-3 text-xs font-semibold rounded-md border-destructive/30 text-destructive hover:bg-destructive/10 shadow-2xs gap-1.5 cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            <span>Delete</span>
          </Button>
        )}
      </div>
    </Card>
  );
}
