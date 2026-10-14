import React from "react";
import { cn } from "@/lib/utils";

export interface PeriodTimelineProps {
  start?: Date;
  end?: Date;
  startDate?: string | Date;
  endDate?: string | Date;
  months: number;
  fiscalYearEnd?: Date;
  className?: string;
}

export function PeriodTimeline({ start, end, startDate, endDate, months, fiscalYearEnd, className }: PeriodTimelineProps) {
  const actualStart = start || (startDate ? new Date(startDate) : new Date());
  const actualEnd = end || (endDate ? new Date(endDate) : new Date());
  
  const formatDate = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  
  const totalMs = actualEnd.getTime() - actualStart.getTime();
  let fyPercent = -1;
  if (fiscalYearEnd && fiscalYearEnd >= actualStart && fiscalYearEnd <= actualEnd) {
    fyPercent = ((fiscalYearEnd.getTime() - actualStart.getTime()) / totalMs) * 100;
  }

  return (
    <div className={cn("flex flex-col w-full gap-2", className)}>
      <div className="flex justify-between items-end text-label font-medium text-text-primary">
        <span>{formatDate(actualStart)}</span>
        <span className="text-caption text-text-secondary font-normal">{months} months</span>
        <span>{formatDate(actualEnd)}</span>
      </div>
      
      <div className="relative w-full h-3 bg-surface-2 rounded-full border border-border overflow-hidden">
        <div className="absolute top-0 left-0 h-full bg-secondary w-full" />
        
        {fyPercent >= 0 && (
          <div 
            className="absolute top-0 h-full w-[2px] bg-warning z-10"
            style={{ left: `${fyPercent}%` }}
          />
        )}
      </div>

      {fyPercent >= 0 && (
        <div className="text-caption text-text-muted mt-0.5">
          Note: This period crosses the fiscal year end on {formatDate(fiscalYearEnd!)}.
        </div>
      )}
    </div>
  );
}
