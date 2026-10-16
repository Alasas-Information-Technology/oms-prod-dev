"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  PieChart,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Amount } from "@/components/budget/Amount";
import NumberFlow from "@number-flow/react";
import { Badge } from "@/components/ui/badge";
import type { RequestSummaryResult } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface BudgetSummaryProps {
  summary: RequestSummaryResult;
  onScrollToFirstNeedsDetails?: () => void;
  className?: string;
  isCollapsible?: boolean;
}

const SHARE_BAR_COLORS = [
  "bg-secondary",
  "bg-accent",
  "bg-primary",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-muted-foreground/40",
];

const SHARE_DOT_COLORS = [
  "bg-secondary",
  "bg-accent",
  "bg-primary",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-muted-foreground/40",
];

export function BudgetSummary({
  summary,
  onScrollToFirstNeedsDetails,
  className,
}: BudgetSummaryProps) {
  const hasCostedLines = summary.linesCosted > 0;
  const totalLines = summary.linesCosted + summary.linesExcluded;

  return (
    <div
      data-testid="budget-summary-card"
      className={cn(
        "rounded-2xl border border-border/80 bg-card p-6 sm:p-7 flex flex-col gap-5 text-sm shadow-xs relative overflow-hidden transition-all hover:shadow-md",
        className
      )}
    >
      {/* Subtle Top Multi-Color Brand Trim */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-accent via-secondary to-primary" />

      {/* Header: Icon, Titles, and Live Status Badge */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center shrink-0 border border-secondary/20 shadow-2xs">
            <PieChart className="size-5 text-secondary" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-foreground">
              Budget Projection
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live estimated requisition costs
            </p>
          </div>
        </div>

        {totalLines > 0 && summary.linesExcluded === 0 ? (
          <Badge
            variant="outline"
            className="shrink-0 font-semibold px-2.5 py-1 text-xs rounded-lg border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1.5"
          >
            <CheckCircle2 className="size-3.5 text-emerald-500 stroke-[2.5]" />
            <span>Fully Costed</span>
          </Badge>
        ) : summary.linesExcluded > 0 ? (
          <Badge
            variant="outline"
            className="shrink-0 font-semibold px-2.5 py-1 text-xs rounded-lg border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 gap-1.5"
          >
            <AlertCircle className="size-3.5 text-amber-500" />
            <span className="inline-flex items-center gap-1">
              <NumberFlow value={summary.linesExcluded} /> Pending
            </span>
          </Badge>
        ) : null}
      </div>

      {/* Estimated Total Cost Hero Block */}
      <div className="rounded-xl border border-border/70 bg-muted/30 p-4 sm:p-5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground uppercase tracking-wider">
            Estimated Total Cost
          </span>
          <span className="text-[11px] font-semibold text-secondary px-2 py-0.5 rounded-md bg-secondary/10 border border-secondary/20">
            AED
          </span>
        </div>
        <div className="flex items-baseline gap-2 mt-1">
          <NumberFlow
            value={summary.total / 100}
            format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
            locales="en-AE"
            className="text-3xl font-extrabold font-heading text-foreground tracking-tight"
          />
        </div>
        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
          Calculated for <NumberFlow value={summary.linesCosted} /> {summary.linesCosted === 1 ? "role line" : "role lines"}
        </span>
      </div>

      {/* Key Metrics: Resources & Highest Line */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <Users className="size-3.5 text-secondary" />
            <span>Total Resources</span>
          </div>
          <NumberFlow value={summary.resources} className="text-xl font-bold text-foreground tabular-nums" />
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <TrendingUp className="size-3.5 text-accent" />
            <span>Highest Line</span>
          </div>
          <NumberFlow
            value={summary.highestLine / 100}
            format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
            locales="en-AE"
            className="text-base font-bold text-foreground tabular-nums truncate"
          />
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
              className="h-3 w-full rounded-full overflow-hidden flex bg-muted/50 p-0.5 gap-0.5"
            >
              {summary.sharePerLine.map((item, idx) => {
                if (item.sharePercentage <= 0) return null;
                const colorClass = SHARE_BAR_COLORS[Math.min(idx, SHARE_BAR_COLORS.length - 1)];
                return (
                  <div
                    key={`${item.lineId}-${idx}`}
                    style={{ width: `${item.sharePercentage}%` }}
                    className={cn(colorClass, "h-full rounded-full transition-all duration-300")}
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
              className="text-left text-xs font-semibold text-primary hover:underline cursor-pointer ml-6"
            >
              Review incomplete lines &rarr;
            </button>
          )}
        </div>
      )}

      {/* Complete State Indicator */}
      {totalLines > 0 && summary.linesExcluded === 0 && (
        <div className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-4 shrink-0 stroke-[2.5]" />
          <span>All lines complete and costed</span>
        </div>
      )}

      {/* Governance & Costing Guidelines */}
      <div className="mt-1 pt-4 border-t border-border/60">
        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-secondary" />
          <span>Costing & Governance Guidelines</span>
        </h4>
        <ul className="space-y-2 text-xs text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-secondary font-bold">•</span>
            <span>Calculations reflect <strong>maximum salary thresholds</strong> approved for the selected grade bands.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-secondary font-bold">•</span>
            <span>Final ledger allocation is verified during finance approval based on active cost center balances.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
