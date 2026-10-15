"use client";

import React from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Amount } from "@/components/budget/Amount";
import type { RequestSummaryResult } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface BudgetSummaryProps {
  summary: RequestSummaryResult;
  onScrollToFirstNeedsDetails?: () => void;
  className?: string;
  isCollapsible?: boolean;
}

const SHARE_BAR_COLORS = [
  "bg-primary",
  "bg-primary/80",
  "bg-primary/60",
  "bg-primary/40",
  "bg-primary/25",
  "bg-muted-foreground/30",
];

const SHARE_DOT_COLORS = [
  "bg-primary",
  "bg-primary/80",
  "bg-primary/60",
  "bg-primary/40",
  "bg-primary/25",
  "bg-muted-foreground/40",
];

export function BudgetSummary({
  summary,
  onScrollToFirstNeedsDetails,
  className,
}: BudgetSummaryProps) {
  const hasCostedLines = summary.linesCosted > 0;

  return (
    <div
      data-testid="budget-summary-card"
      className={cn(
        "rounded-lg border border-border/80 bg-card p-5 flex flex-col gap-4 text-xs shadow-xs",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 pb-3">
        <span className="font-heading font-semibold text-[11px] tracking-wider uppercase text-muted-foreground">
          Budget summary
        </span>
      </div>

      {/* Estimated Cost */}
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-medium text-muted-foreground">Estimated cost</span>
        <div className="flex items-baseline gap-2">
          <Amount
            value={summary.total}
            className="text-2xl font-bold font-heading text-foreground tracking-tight"
          />
        </div>
        <span className="text-[11px] text-muted-foreground">
          for {summary.linesCosted} {summary.linesCosted === 1 ? "line" : "lines"}
        </span>
      </div>

      <div className="border-t border-border/60" />

      {/* Key Metrics: Resources & Highest Line */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Resources</span>
          <span className="font-semibold text-foreground text-sm">{summary.resources}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Highest line</span>
          <Amount value={summary.highestLine} className="font-semibold text-foreground" />
        </div>
      </div>

      {/* Cost By Line (Stacked Bar & Legend) */}
      {hasCostedLines && summary.sharePerLine.length > 0 && (
        <>
          <div className="border-t border-border/60" />

          <div className="flex flex-col gap-2.5">
            <span className="font-medium text-foreground text-xs">Cost by line</span>

            {/* Stacked bar */}
            <div
              role="progressbar"
              aria-label="Cost distribution by line"
              className="h-3 w-full rounded-full overflow-hidden flex bg-muted/40 shadow-inner"
            >
              {summary.sharePerLine.map((item, idx) => {
                if (item.sharePercentage <= 0) return null;
                const colorClass = SHARE_BAR_COLORS[Math.min(idx, SHARE_BAR_COLORS.length - 1)];
                return (
                  <div
                    key={`${item.lineId}-${idx}`}
                    style={{ width: `${item.sharePercentage}%` }}
                    className={cn(colorClass, "h-full transition-all duration-300")}
                    title={`${item.designationName || "Line"}: ${item.sharePercentage}%`}
                  />
                );
              })}
            </div>

            {/* Legend (up to 5 lines + Others) */}
            <div className="flex flex-col gap-1.5 pt-1">
              {summary.sharePerLine.map((item, idx) => {
                const dotColor = SHARE_DOT_COLORS[Math.min(idx, SHARE_DOT_COLORS.length - 1)];
                return (
                  <div
                    key={`legend-${item.lineId}-${idx}`}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={cn("size-2 rounded-xs shrink-0", dotColor)} />
                      <span className="truncate text-foreground font-medium">
                        {item.designationName || `Line ${item.lineNo}`}
                      </span>
                    </div>
                    <span className="font-mono text-muted-foreground shrink-0">
                      {item.sharePercentage}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Needs Details Caption & Exclusion Note */}
      <div className="border-t border-border/60 pt-1">
        {summary.linesExcluded > 0 ? (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onScrollToFirstNeedsDetails}
              className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-semibold hover:underline text-left cursor-pointer"
            >
              <AlertCircle className="size-3.5 shrink-0 text-amber-500" />
              <span>
                {summary.linesExcluded} {summary.linesExcluded === 1 ? "line needs" : "lines need"}{" "}
                details
              </span>
            </button>
            <span className="text-[11px] text-muted-foreground italic">
              Total excludes {summary.linesExcluded}{" "}
              {summary.linesExcluded === 1 ? "line that needs" : "lines that need"} details
            </span>
          </div>
        ) : hasCostedLines ? (
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span>All lines complete</span>
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground italic">
            Add positions to calculate budget estimate.
          </span>
        )}
      </div>
    </div>
  );
}
