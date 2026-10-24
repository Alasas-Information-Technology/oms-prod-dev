"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronUp,
  FileSpreadsheet,
  MoreVertical,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Amount } from "@/components/budget/Amount";
import NumberFlow from "@number-flow/react";
import type { RequestSummaryResult, LineShareItem } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface BudgetSummaryProps {
  summary: RequestSummaryResult;
  onScrollToFirstNeedsDetails?: () => void;
  className?: string;
  isCollapsible?: boolean;
}

// ---------------------------------------------------------------------------
// Color palettes for line distribution segments (from previous summary)
// ---------------------------------------------------------------------------
const SHARE_BAR_COLORS = [
  "bg-primary",
  "bg-secondary",
  "bg-accent",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-indigo-500",
  "bg-rose-500",
  "bg-muted-foreground/40",
];

const SHARE_DOT_COLORS = [
  "bg-primary",
  "bg-secondary",
  "bg-accent",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-indigo-500",
  "bg-rose-500",
  "bg-muted-foreground/40",
];

// Waveform equalizer bars for governance visualizer
const GOVERNANCE_WAVEFORM_BARS = [
  { h: 3, active: false },
  { h: 3, active: false },
  { h: 4, active: false },
  { h: 4, active: false },
  { h: 7, active: true },
  { h: 12, active: true },
  { h: 20, active: true },
  { h: 16, active: true },
  { h: 24, active: true },
  { h: 18, active: true },
  { h: 26, active: true },
  { h: 22, active: true },
  { h: 14, active: true },
  { h: 22, active: true },
  { h: 16, active: true },
  { h: 10, active: true },
  { h: 6, active: true },
  { h: 12, active: false },
  { h: 16, active: false },
  { h: 22, active: false },
  { h: 16, active: false },
  { h: 18, active: false },
  { h: 12, active: false },
  { h: 8, active: false },
  { h: 5, active: false },
  { h: 4, active: false },
  { h: 3, active: false },
  { h: 3, active: false },
  { h: 3, active: false },
  { h: 3, active: false },
];

function formatFilsToAedCompact(fils: number): string {
  const aed = Math.round(fils / 100);
  if (aed >= 1_000_000) return `${(aed / 1_000_000).toFixed(1)}M`;
  if (aed >= 1_000) return `${Math.round(aed / 1_000)}k`;
  return `${aed}`;
}

// ---------------------------------------------------------------------------
// Sub-component: CostTrendsChart
// Real requisition dual-axis chart:
// - Left Y-Axis: Actual Line Cost (AED)
// - Right Y-Axis: Budget Share %
// - Vertical Bars: Each actual role line in the requisition (highest highlighted)
// - Spline Line: Smooth cubic bezier curve connecting the line peaks
// ---------------------------------------------------------------------------
interface CostTrendsChartProps {
  lines: LineShareItem[];
  highestCost: number;
}

function CostTrendsChart({ lines, highestCost }: CostTrendsChartProps) {
  const chartHeight = 160;
  const chartWidth = 320;
  const baselineY = 132;
  const maxBarH = 96;

  // Empty state when no lines exist yet
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-7 px-4 text-center bg-muted/20 rounded-2xl border border-dashed border-border/70 my-1">
        <FileSpreadsheet className="size-7 text-muted-foreground/50 mb-2 stroke-[1.5]" />
        <span className="font-semibold text-foreground text-xs">No role lines added yet</span>
        <span className="text-[11px] text-muted-foreground max-w-[210px] mt-0.5 leading-relaxed">
          Add role lines in the workspace to view cost allocation and share trends.
        </span>
      </div>
    );
  }

  // Calculate coordinates for each actual line
  const maxFils = highestCost > 0 ? highestCost : 1;
  const lineCount = lines.length;
  const startX = 54;
  const endX = 266;
  const step = lineCount === 1 ? 0 : (endX - startX) / (lineCount - 1);
  const barWidth = Math.min(28, Math.max(12, Math.floor(180 / Math.max(lineCount, 3))));

  const bars = lines.map((item, idx) => {
    const x = lineCount === 1 ? (chartWidth / 2) - (barWidth / 2) : startX + idx * step - barWidth / 2;
    const ratio = item.cost / maxFils;
    const h = Math.max(14, Math.round(ratio * maxBarH));
    const y = baselineY - h;
    const isPeak = item.cost === highestCost && highestCost > 0;

    return {
      id: item.lineId || `line-${idx}`,
      lineNo: item.lineNo,
      x,
      centerX: x + barWidth / 2,
      y,
      width: barWidth,
      height: h,
      isPeak,
      label: item.designationName || `Line #${item.lineNo}`,
      shortLabel: item.designationName
        ? item.designationName.length > 7
          ? `${item.designationName.slice(0, 6)}…`
          : item.designationName
        : `L${item.lineNo}`,
      cost: item.cost,
      percentage: item.sharePercentage,
    };
  });

  // Smooth spline curve through the tops of the bars
  let splinePath = "";
  if (bars.length === 1) {
    const b = bars[0];
    splinePath = `M ${b.centerX - 30} ${b.y + 12} Q ${b.centerX} ${b.y - 4} ${b.centerX + 30} ${b.y + 12}`;
  } else if (bars.length > 1) {
    splinePath = `M ${bars[0].centerX} ${bars[0].y}`;
    for (let i = 0; i < bars.length - 1; i++) {
      const p0 = bars[i];
      const p1 = bars[i + 1];
      const mx = (p0.centerX + p1.centerX) / 2;
      splinePath += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.centerX} ${p1.y}`;
    }
  }

  // Left Y-axis ticks (Cost in AED)
  const costTicks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="w-full relative py-1">
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full h-auto overflow-visible select-none"
        aria-label="Cost and line allocation trends chart"
      >
        {/* Left Y-Axis: Cost (AED) */}
        <text
          transform="rotate(-90)"
          x="-75"
          y="12"
          textAnchor="middle"
          className="text-[9px] fill-muted-foreground font-semibold"
        >
          Cost (AED)
        </text>
        {costTicks.map((fraction, i) => {
          const y = 36 + i * 24;
          const val = Math.round(maxFils * fraction);
          return (
            <text
              key={`left-tick-${i}`}
              x="36"
              y={y}
              textAnchor="end"
              className="text-[9px] fill-muted-foreground/80 font-sans tabular-nums font-medium"
            >
              {formatFilsToAedCompact(val)}
            </text>
          );
        })}

        {/* Right Y-Axis: Share % */}
        <text
          transform="rotate(90)"
          x="75"
          y="-308"
          textAnchor="middle"
          className="text-[9px] fill-muted-foreground font-semibold"
        >
          Share %
        </text>
        {["100%", "75%", "50%", "25%", "0%"].map((pct, i) => {
          const y = 36 + i * 24;
          return (
            <text
              key={`right-tick-${i}`}
              x="286"
              y={y}
              textAnchor="start"
              className="text-[9px] fill-muted-foreground/80 font-sans tabular-nums font-medium"
            >
              {pct}
            </text>
          );
        })}

        {/* Bottom baseline */}
        <line
          x1="45"
          y1={baselineY}
          x2="275"
          y2={baselineY}
          stroke="currentColor"
          className="text-border/70"
          strokeWidth="1"
        />

        {/* Vertical Bars for each role line */}
        {bars.map((bar) => (
          <g key={bar.id} className="group">
            <rect
              x={bar.x}
              y={bar.y}
              width={bar.width}
              height={bar.height}
              rx={3.5}
              className={cn(
                "transition-all duration-300 cursor-pointer",
                bar.isPeak
                  ? "fill-primary"
                  : "fill-sky-100 dark:fill-sky-950/70 hover:fill-sky-200 dark:hover:fill-sky-900"
              )}
            >
              <title>{`${bar.label}: ${formatFilsToAedCompact(bar.cost)} AED (${bar.percentage}%)`}</title>
            </rect>

            {/* Bottom X-Axis line designation label */}
            <text
              x={bar.centerX}
              y={baselineY + 14}
              textAnchor="middle"
              className={cn(
                "text-[9px] font-sans transition-colors tabular-nums",
                bar.isPeak ? "fill-primary font-bold" : "fill-muted-foreground font-medium"
              )}
            >
              {bar.shortLabel}
            </text>
          </g>
        ))}

        {/* Smooth Orange Spline Line */}
        {splinePath && (
          <path
            d={splinePath}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Nodes on Spline Points */}
        {bars.map((bar) => (
          <circle
            key={`node-${bar.id}`}
            cx={bar.centerX}
            cy={bar.y}
            r="3"
            fill="#F59E0B"
            stroke="white"
            strokeWidth="1.5"
            className="filter drop-shadow-xs"
          >
            <title>{`${bar.label}: ${bar.percentage}%`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root export: BudgetSummary
// Combines the reference UI design with full requisition summary features:
// - Dark Hero Card with 3 KPIs: Total Cost, Resources, Highest Line
// - Role Lines pill chips
// - Real Cost & Share Trends Chart (Left Axis AED, Right Axis Share %, Real Lines)
// - Proportional Multi-Color Stacked Share Bar (from previous summary)
// - Legend with Color Dots, Line Names, % and exact Amounts (from previous summary)
// - Tools / Governance Card with Equalizer, Thresholds, and Incomplete Line alert
// ---------------------------------------------------------------------------
export function BudgetSummary({
  summary,
  onScrollToFirstNeedsDetails,
  className,
  isCollapsible = true,
}: BudgetSummaryProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const hasCostedLines = summary.linesCosted > 0;
  const totalLines = summary.linesCosted + summary.linesExcluded;
  const isFullyCosted = totalLines > 0 && summary.linesExcluded === 0;

  return (
    <div
      data-testid="budget-summary-card"
      className={cn("flex flex-col gap-4 text-sm select-none", className)}
    >
      {/* ── CARD 1: Main Budget Projection Card ───────────────────────────── */}
      <div className="rounded-[26px] border border-border/70 bg-card p-3 sm:p-2 shadow-sm flex flex-col gap-5 transition-all">
        {/* Dark Hero Card */}
        <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-b from-[#24273E] via-[#18192A] to-[#10111D] p-5 text-white shadow-md">
          {/* Subtle Ambient Glows */}
          <div className="pointer-events-none absolute -top-12 -left-12 size-36 rounded-full bg-rose-500/15 blur-2xl" />
          <div className="pointer-events-none absolute -top-12 -right-12 size-36 rounded-full bg-blue-500/15 blur-2xl" />

          {/* Top Row: Title + Live Status Badge + Chevron Toggle */}
          <div className="relative z-10 flex items-center justify-between">


            <h3 className="text-lg font-bold tracking-tight text-white">
              Budget Projection
            </h3>

            <div className="flex items-center gap-2">
              {isFullyCosted ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="size-3 text-emerald-400 stroke-[2.5]" />
                  Fully Costed
                </span>
              ) : summary.linesExcluded > 0 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <AlertCircle className="size-3 text-amber-400" />
                  {summary.linesExcluded} Pending
                </span>
              ) : null}

              {isCollapsible && (
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="text-white/70 hover:text-white transition-colors cursor-pointer p-1 rounded-lg hover:bg-white/10 ml-1"
                  aria-label={isExpanded ? "Collapse budget summary" : "Expand budget summary"}
                >
                  <ChevronUp
                    className={cn(
                      "size-4 transition-transform duration-300 stroke-[2.5]",
                      !isExpanded && "rotate-180"
                    )}
                  />
                </button>
              )}
            </div>
          </div>

          {/* Estimated Total Cost Hero (Total Cost only) */}
          <div className="relative z-10 mt-5 pt-3 border-t border-white/10 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Total Estimated Cost
              </span>
              <span className="text-[11px] font-bold text-secondary px-2 py-0.5 rounded-md bg-secondary/15 border border-secondary/25">
                AED
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums mt-0.5">
              <NumberFlow
                value={summary.total / 100}
                format={{
                  style: "currency",
                  currency: "AED",
                  maximumFractionDigits: 0,
                }}
                locales="en-AE"
              />
            </div>
            <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5">
              Calculated for <NumberFlow value={summary.linesCosted} />{" "}
              {summary.linesCosted === 1 ? "role line" : "role lines"}
            </span>
          </div>
        </div>

        {/* Collapsible Body */}
        {isExpanded && (
          <div className="flex flex-col gap-5 px-1 animate-in fade-in-50 duration-200 sm:px-3 sm:pb-3">
            {/* ── Key Metrics List (Resources & Highest Line below the card) ─ */}
            <div className="flex flex-col divide-y divide-border/60 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-1">
              {/* Total Resources Row */}
              <div className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <div className="size-6 rounded-md bg-secondary/10 flex items-center justify-center">
                    <Users className="size-3.5 text-secondary" />
                  </div>
                  <span className="font-semibold text-foreground">Total Resources</span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-foreground tabular-nums text-sm">
                  <NumberFlow value={summary.resources} />
                  <span className="text-xs font-normal text-muted-foreground">
                    {summary.resources === 1 ? "resource" : "resources"}
                  </span>
                </div>
              </div>

              {/* Highest Line Row */}
              <div className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <div className="size-6 rounded-md bg-accent/10 flex items-center justify-center">
                    <TrendingUp className="size-3.5 text-accent" />
                  </div>
                  <span className="font-semibold text-foreground">Highest Line</span>
                </div>
                <div className="font-bold text-foreground tabular-nums text-sm">
                  <Amount value={summary.highestLine} />
                </div>
              </div>
            </div>
            {/* ── Section: Key Roles (Pill Chips) ───────────────────────── */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-foreground">
                  Role Lines
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {summary.sharePerLine.length || (totalLines > 0 ? totalLines : 0)}
                </span>
              </div>

              {/* Pill Chips for each Line */}
              <div className="flex flex-wrap gap-2">
                {summary.sharePerLine.length > 0 ? (
                  summary.sharePerLine.map((item, idx) => (
                    <span
                      key={`${item.lineId}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-100 dark:border-sky-800/60 shadow-2xs transition-colors hover:bg-sky-100 dark:hover:bg-sky-900/50"
                      title={`${item.designationName || "Line"}: ${item.sharePercentage}%`}
                    >
                      <span className="truncate max-w-[130px]">
                        {item.designationName || `Line #${item.lineNo}`}
                      </span>
                      {item.sharePercentage > 0 && (
                        <span className="text-[10px] font-semibold opacity-80 bg-sky-200/50 dark:bg-sky-800/50 px-1.5 py-0.2 rounded-full">
                          {item.sharePercentage}%
                        </span>
                      )}
                    </span>
                  ))
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/60">
                    No role lines added yet
                  </span>
                )}
              </div>
            </div>

            {/* ── Section: Cost Allocation & Distribution Trends ─────────── */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold tracking-tight text-foreground">
                  Cost &amp; Line Allocation Trends
                </span>
                {summary.highestLine > 0 && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    Peak: <Amount value={summary.highestLine} className="font-semibold text-foreground" />
                  </span>
                )}
              </div>

              {/* Real Dual-Axis Chart */}
              <CostTrendsChart
                lines={summary.sharePerLine}
                highestCost={summary.highestLine}
              />

              {/* Multi-Color Stacked Distribution Bar (from previous summary) */}
              {hasCostedLines && summary.sharePerLine.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground font-medium px-0.5">
                    <span>Budget Distribution Share</span>
                    <span>100%</span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label="Cost distribution by line"
                    className="h-2.5 w-full rounded-full overflow-hidden flex bg-muted/60 p-0.5 gap-0.5"
                  >
                    {summary.sharePerLine.map((item, idx) => {
                      if (item.sharePercentage <= 0) return null;
                      const colorClass = SHARE_BAR_COLORS[Math.min(idx, SHARE_BAR_COLORS.length - 1)];
                      return (
                        <div
                          key={`stacked-seg-${item.lineId}-${idx}`}
                          style={{ width: `${item.sharePercentage}%` }}
                          className={cn(colorClass, "h-full rounded-full transition-all duration-300")}
                          title={`${item.designationName || "Line"}: ${item.sharePercentage}%`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Line Share Breakdown Legend List (from previous summary) */}
              {hasCostedLines && summary.sharePerLine.length > 0 && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-border/50">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1 mb-0.5">
                    <span>Role Breakdown</span>
                    <span>{summary.linesCosted} costed</span>
                  </div>

                  <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
                    {summary.sharePerLine.map((item, idx) => {
                      const dotColor = SHARE_DOT_COLORS[Math.min(idx, SHARE_DOT_COLORS.length - 1)];
                      const isHighest = item.cost === summary.highestLine && summary.highestLine > 0;
                      return (
                        <div
                          key={`share-row-${item.lineId}-${idx}`}
                          className={cn(
                            "flex items-center justify-between text-xs py-1.5 px-2 rounded-lg transition-colors",
                            isHighest
                              ? "bg-primary/10 border border-primary/20"
                              : "hover:bg-muted/40"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={cn("size-2 rounded-full shrink-0", dotColor)} />
                            <span className="font-medium text-foreground truncate max-w-[150px]">
                              {item.designationName || `Line #${item.lineNo}`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 tabular-nums">
                            <span className="text-muted-foreground font-medium">
                              {item.sharePercentage}%
                            </span>
                            <Amount value={item.cost} className="font-semibold text-foreground" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── CARD 2: Tools / Governance & Guidelines ───────────────────────── */}
      <div className="flex flex-col gap-2">
        <span className="px-1 text-xs font-semibold text-muted-foreground">
          Tools / Governance &amp; Policy
        </span>

        <div className="rounded-[22px] border border-border/70 bg-card p-4 sm:p-5 flex flex-col gap-3.5 shadow-2xs">
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-foreground stroke-[2.2]" />
              <span className="font-bold text-foreground text-sm tracking-tight">
                Costing Policy &amp; Validation
              </span>
            </div>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer p-0.5 rounded-md hover:bg-muted/50"
              aria-label="More governance options"
            >
              <MoreVertical className="size-4" />
            </button>
          </div>

          {/* Equalizer Visualizer */}
          <div
            className="flex items-center justify-between gap-1 py-1 px-0.5 overflow-hidden"
            aria-hidden="true"
          >
            {GOVERNANCE_WAVEFORM_BARS.map((bar, idx) => (
              <span
                key={idx}
                style={{ height: `${bar.h}px` }}
                className={cn(
                  "w-1 rounded-full shrink-0 transition-all duration-300",
                  bar.active
                    ? "bg-[#FA6E5D] dark:bg-[#FB7185]"
                    : "bg-slate-300 dark:bg-slate-700"
                )}
              />
            ))}
          </div>

          {/* Needs Details Alert Caption (from previous summary) */}
          {summary.linesExcluded > 0 && (
            <div
              data-testid="needs-details-caption"
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-col gap-1 mt-1"
            >
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-semibold text-xs">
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

          {/* Fully Verified State (from previous summary) */}
          {isFullyCosted && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              <CheckCircle2 className="size-4 shrink-0 stroke-[2.5]" />
              <span>All lines complete &amp; verified against grade band limits</span>
            </div>
          )}

          {/* Governance Rules (from previous summary) */}
          <div className="border-t border-border/50 pt-3 text-[11px] text-muted-foreground space-y-1.5">
            <p className="flex items-start gap-1.5">
              <span className="text-secondary font-bold">•</span>
              <span>
                Calculations reflect <strong>maximum salary thresholds</strong> approved for selected grade bands.
              </span>
            </p>
            <p className="flex items-start gap-1.5">
              <span className="text-secondary font-bold">•</span>
              <span>
                Final ledger allocation is verified during finance approval based on active cost center balances.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
