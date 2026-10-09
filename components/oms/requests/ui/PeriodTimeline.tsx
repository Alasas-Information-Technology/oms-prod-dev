"use client";

import * as React from "react";
import { Calendar, Info, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PeriodTimelineProps {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  months?: number;
  fiscalYearEnd?: string; // default YYYY-12-31 based on start year
  className?: string;
  onStartDateChange?: (date: string) => void;
  onEndDateChange?: (date: string) => void;
  readOnly?: boolean;
}

/**
 * PeriodTimeline — Visual engagement period timeline bar.
 * Hard rule (§3.3): Two dates over a timeline bar, duration in months,
 * marker at fiscal-year end with a quiet note when the period crosses it.
 */
export function PeriodTimeline({
  startDate,
  endDate,
  months: explicitMonths,
  fiscalYearEnd,
  className,
  onStartDateChange,
  onEndDateChange,
  readOnly = false,
}: PeriodTimelineProps) {
  // Compute months if not explicitly provided
  const durationMonths = React.useMemo(() => {
    if (typeof explicitMonths === "number") return explicitMonths;
    if (!startDate || !endDate) return 12;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    return Math.max(1, diff || 12);
  }, [startDate, endDate, explicitMonths]);

  // Determine fiscal year boundary
  const fyYear = startDate ? new Date(startDate).getFullYear() : new Date().getFullYear();
  const fyEnd = fiscalYearEnd || `${fyYear}-12-31`;

  // Check if engagement crosses fiscal year
  const crossesFy = React.useMemo(() => {
    if (!startDate || !endDate) return false;
    return new Date(endDate) > new Date(fyEnd);
  }, [startDate, endDate, fyEnd]);

  // Format dates for display
  const formatDateDisplay = (isoStr: string) => {
    if (!isoStr) return "—";
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className={cn("flex flex-col gap-2.5 w-full", className)}>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-text-primary">
          <Calendar className="size-3.5 text-primary" aria-hidden="true" />
          <span>Engagement Period</span>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-surface-2 text-text-primary border border-border text-xs font-semibold">
          <Clock className="size-3 text-text-secondary" aria-hidden="true" />
          {durationMonths} {durationMonths === 1 ? "month" : "months"}
        </span>
      </div>

      {/* Date Inputs / Badges */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-text-secondary">Start Date</span>
          {readOnly || !onStartDateChange ? (
            <div className="px-3 py-2 rounded-md border border-border bg-surface text-text-primary text-xs font-medium min-h-[38px] flex items-center">
              {formatDateDisplay(startDate)}
            </div>
          ) : (
            <input
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="px-3 py-2 rounded-md border border-border bg-surface text-text-primary text-xs font-medium min-h-[44px] focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/20"
            />
          )}
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-text-secondary">End Date</span>
          {readOnly || !onEndDateChange ? (
            <div className="px-3 py-2 rounded-md border border-border bg-surface text-text-primary text-xs font-medium min-h-[38px] flex items-center">
              {formatDateDisplay(endDate)}
            </div>
          ) : (
            <input
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="px-3 py-2 rounded-md border border-border bg-surface text-text-primary text-xs font-medium min-h-[44px] focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/20"
            />
          )}
        </div>
      </div>

      {/* Visual Timeline Bar */}
      <div className="relative pt-4 pb-1">
        <div className="h-2 w-full bg-surface-2 rounded-full border border-border/80 relative overflow-hidden">
          <div className="absolute top-0 bottom-0 left-0 right-0 bg-primary/70 rounded-full" />
        </div>

        {/* Fiscal Year End Marker */}
        {crossesFy && (
          <div
            className="absolute top-0 flex flex-col items-center"
            style={{ left: "65%" }}
            title={`FY End: ${formatDateDisplay(fyEnd)}`}
          >
            <span className="text-[10px] font-bold text-accent uppercase leading-none mb-0.5">
              FY End
            </span>
            <div className="w-0.5 h-4 bg-accent" />
          </div>
        )}
      </div>

      {/* Quiet Note when Crossing Fiscal Year */}
      {crossesFy && (
        <div className="flex items-start gap-1.5 p-2 rounded-sm bg-accent-tint/40 border border-accent/30 text-[11.5px] text-text-primary">
          <Info className="size-3.5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Period crosses fiscal-year end (31 Dec {fyYear}). Budget commitments will span FY{fyYear} and FY{fyYear + 1}.
          </span>
        </div>
      )}
    </div>
  );
}
