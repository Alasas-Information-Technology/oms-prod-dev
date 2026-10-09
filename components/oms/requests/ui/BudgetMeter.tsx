"use client";

import * as React from "react";
import { AlertTriangle, Sparkles, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Amount } from "@/components/budget/Amount";

import {
  computeBudgetMeterSegments,
  BudgetMeterSegments,
} from "@/lib/requisition/mock-service";

export interface BudgetMeterProps {
  /** Already committed funds in fils (reserved + locked + consumed + other lines) */
  committed: number;
  /** Estimated cost for this line in fils */
  thisLine: number;
  /** Still available funds on this budget line in fils */
  available: number;
  /** Overrun boolean flag */
  over: boolean;
  /** Overrun shortfall in fils (positive number per Requirement 1) */
  overBy: number;
  /** Optional pre-computed visual segment percentages */
  segments?: BudgetMeterSegments;
  /** Budget line label or name */
  budgetLineName?: string;
  /** Suggested estimate in fils from server preview */
  suggestedEstimate?: number;
  /** Callback when applying suggested estimate */
  onApplySuggestedEstimate?: (amount: number) => void;
  className?: string;
}

/**
 * BudgetMeter — 3-part financial meter visualizing budget availability and overruns.
 * Hard rules (§3.4, §3.12):
 * - Three parts: Already committed | This line | Still available.
 * - Over budget is a flag, NEVER a block. Overrun renders hatched pattern of existing tokens.
 * - Exact sentence from §3.4: "Over the available budget by [Amount]. You can still send this. It will be flagged for review."
 * - Zero arithmetic on money inside the component. Figures are pre-computed props.
 */
export function BudgetMeter({
  committed,
  thisLine,
  available,
  over,
  overBy,
  segments: explicitSegments,
  budgetLineName,
  suggestedEstimate,
  onApplySuggestedEstimate,
  className,
}: BudgetMeterProps) {
  const { committedPct, thisLinePct, remainingPct } =
    explicitSegments || computeBudgetMeterSegments(committed, thisLine, available);

  return (
    <div className={cn("flex flex-col gap-3 w-full p-3.5 rounded-lg border border-border bg-surface", className)}>
      {/* Header with Line Name & Exact Figures */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-text-primary">
            {budgetLineName || "Budget Allocation"}
          </span>
          {over && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-[11px] font-bold bg-warning/15 text-text-primary border border-warning/40">
              <AlertTriangle className="size-3 text-warning shrink-0" aria-hidden="true" />
              Over budget
            </span>
          )}
        </div>

        {/* Server Suggested Estimate Chip */}
        {suggestedEstimate && onApplySuggestedEstimate && (
          <button
            type="button"
            onClick={() => onApplySuggestedEstimate(suggestedEstimate)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-accent/40 bg-accent-tint/30 text-text-primary hover:bg-accent-tint/60 transition-colors select-none cursor-pointer"
          >
            <Sparkles className="size-3 text-accent shrink-0" aria-hidden="true" />
            <span>Use</span>
            <Amount value={suggestedEstimate} variant="inline" size="sm" />
          </button>
        )}
      </div>

      {/* 3-Part Horizontal Progress Bar */}
      <div className="relative w-full h-4 rounded-xs bg-surface-2 border border-border overflow-hidden flex">
        {/* 1. Already committed */}
        <div
          className="h-full bg-primary-dark/80 transition-all border-r border-surface/50"
          style={{ width: `${committedPct}%` }}
          title="Already committed"
        />

        {/* 2. This line (normal portion or hatched overrun) */}
        <div
          className={cn(
            "h-full transition-all border-r border-surface/50",
            over ? "bg-warning/80" : "bg-primary"
          )}
          style={{ width: `${thisLinePct}%` }}
          title={over ? "This line (overrun)" : "This line"}
        />

        {/* Overrun hatching: repeating pattern of two existing tokens */}
        {over && (
          <div
            className="h-full flex-1 transition-all"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, var(--warning), var(--warning) 6px, var(--surface-2) 6px, var(--surface-2) 12px)",
            }}
            title="Budget Overrun"
          />
        )}

        {/* 3. Still available */}
        {!over && (
          <div
            className="h-full bg-secondary/30 transition-all"
            style={{ width: `${remainingPct}%` }}
            title="Still available"
          />
        )}
      </div>

      {/* Legend & Exact Values */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1 border-t border-border/50 text-text-secondary">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-2xs bg-primary-dark/80 shrink-0" aria-hidden="true" />
            <span>Committed:</span>
            <Amount value={committed} variant="inline" size="sm" showCurrency={true} />
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={cn("size-2.5 rounded-2xs shrink-0", over ? "bg-warning" : "bg-primary")}
              aria-hidden="true"
            />
            <span className="font-semibold text-text-primary">This line:</span>
            <Amount value={thisLine} variant="inline" size="sm" showCurrency={true} />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-2xs bg-secondary/40 shrink-0" aria-hidden="true" />
            <span>Available:</span>
            <Amount value={available} variant="inline" size="sm" showCurrency={true} />
          </div>
        </div>
      </div>

      {/* Exact Over-Budget Sentence from §3.4 */}
      {over && (
        <div
          className="flex items-start gap-2 p-2.5 rounded-md bg-warning/10 border border-warning/30 text-xs text-text-primary leading-relaxed"
          role="alert"
        >
          <AlertTriangle className="size-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Over the available budget by{" "}
            <Amount value={overBy} variant="inline" size="sm" showCurrency={true} className="font-bold text-text-primary" />
            . You can still send this. It will be flagged for review.
          </span>
        </div>
      )}
    </div>
  );
}
