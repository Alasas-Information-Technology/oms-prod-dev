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
        "rounded-2xl border border-border/70 bg-card p-6 sm:p-7 flex flex-col gap-5 text-sm shadow-xs",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
        <span className="font-heading font-bold text-xs tracking-wider uppercase text-muted-foreground">
          Budget summary
        </span>
      </div>

      {/* Estimated Cost */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs sm:text-sm font-medium text-muted-foreground">Estimated Total Cost</span>
        <div className="flex items-baseline gap-2">
          <Amount
            value={summary.total}
            className="text-3xl font-extrabold font-heading text-foreground tracking-tight"
          />
        </div>
        <span className="text-xs sm:text-[13px] text-muted-foreground">
          Calculated for {summary.linesCosted} {summary.linesCosted === 1 ? "role line" : "role lines"}
        </span>
      </div>

      <div className="border-t border-border/60" />

      {/* Key Metrics: Resources & Highest Line */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Total Resources</span>
          <span className="font-bold text-foreground text-base tabular-nums">{summary.resources}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Highest Line Cost</span>
          <Amount value={summary.highestLine} className="font-bold text-foreground text-sm sm:text-base tabular-nums" />
        </div>
      </div>

      {/* Cost By Line (Stacked Bar & Legend) */}
      {hasCostedLines && summary.sharePerLine.length > 0 && (
        <>
          <div className="border-t border-border/60" />

          <div className="flex flex-col gap-3">
            <span className="font-bold text-foreground text-xs sm:text-sm">Cost distribution by line</span>

            {/* Stacked bar */}
            <div
              role="progressbar"
              aria-label="Cost distribution by line"
              className="h-3.5 w-full rounded-full overflow-hidden flex bg-muted/40 shadow-inner"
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
            <div className="flex flex-col gap-2 pt-1">
              {summary.sharePerLine.map((item, idx) => {
                const dotColor = SHARE_DOT_COLORS[Math.min(idx, SHARE_DOT_COLORS.length - 1)];
                return (
                  <div
                    key={`legend-${item.lineId}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs sm:text-[13px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={cn("size-2.5 rounded-full shrink-0", dotColor)} />
                      <span className="text-foreground truncate font-medium">
                        {item.designationName || "Line"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums font-semibold">
                      <span className="text-muted-foreground">{item.sharePercentage}%</span>
                      <Amount value={item.cost} className="text-foreground" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Needs Details Caption */}
      {summary.linesExcluded > 0 && (
        <div
          data-testid="needs-details-caption"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-col gap-1.5"
        >
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-semibold text-xs sm:text-[13px]">
            <AlertCircle className="size-4 shrink-0 text-amber-500" />
            <span>
              {summary.linesExcluded}{" "}
              {summary.linesExcluded === 1 ? "line needs" : "lines need"} details
            </span>
          </div>
          {onScrollToFirstNeedsDetails && (
            <button
              type="button"
              onClick={onScrollToFirstNeedsDetails}
              className="text-left text-xs font-medium text-primary hover:underline cursor-pointer ml-6"
            >
              Review incomplete lines &rarr;
            </button>
          )}
        </div>
      )}

      {/* Complete State Indicator */}
      {(summary.linesCosted + summary.linesExcluded) > 0 && summary.linesExcluded === 0 && (
        <div className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-4 shrink-0 stroke-[2.5]" />
          <span>All lines complete and costed</span>
        </div>
      )}

      {/* Exclusion Note */}
      <div className="border-t border-border/60 pt-3 text-xs text-muted-foreground leading-relaxed">
        Estimated figures are based on maximum salary bands for selected grades across configured tenure.
      </div>
    </div>
  );
}
