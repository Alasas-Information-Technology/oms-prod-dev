import React from "react";
import { cn } from "@/lib/utils";
import { Amount } from "@/components/oms/budget/Amount";
import { FlagBadge } from "./FlagBadge";

export interface BudgetMeterProps {
  committed: number; // minor units
  thisLine: number;  // minor units
  available: number; // minor units
  over?: boolean;
  overBy?: number;
  suggestedEstimate?: number;
  onApplySuggestedEstimate?: () => void;
  budgetLineName?: string;
  className?: string;
}

export function BudgetMeter({ 
  committed, 
  thisLine, 
  available, 
  over,
  overBy,
  suggestedEstimate,
  onApplySuggestedEstimate,
  budgetLineName,
  className 
}: BudgetMeterProps) {
  const isOver = over !== undefined ? over : thisLine > available;
  const actualOverBy = overBy !== undefined ? overBy : (isOver ? thisLine - available : 0);
  
  // To visualize, if over budget, we show available part as normal and the overrun part as hatched.
  // Actually, the spec says: "Already committed, This line, Still available".
  // If thisLine > available, "This line" part extends past the end with a hatched overrun.
  // So the "total bar capacity" for rendering is committed + Math.max(thisLine, available).
  const maxCapacity = committed + Math.max(thisLine, available);
  
  const committedPct = (committed / maxCapacity) * 100;
  const thisLineAvailablePct = isOver ? (available / maxCapacity) * 100 : (thisLine / maxCapacity) * 100;
  const thisLineOverPct = isOver ? (actualOverBy / maxCapacity) * 100 : 0;
  const remainingPct = isOver ? 0 : ((available - thisLine) / maxCapacity) * 100;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex justify-between items-center text-caption text-text-secondary mb-1">
        <span>Committed</span>
        <span>This line</span>
        <span>Available</span>
      </div>
      
      <div className="relative w-full h-3 bg-surface-2 rounded-full flex overflow-hidden border border-border">
        {/* Committed */}
        {committedPct > 0 && (
          <div className="h-full bg-border" style={{ width: `${committedPct}%` }} />
        )}
        {/* This line (within available) */}
        {thisLineAvailablePct > 0 && (
          <div className={cn("h-full", isOver ? "bg-warning" : "bg-primary")} style={{ width: `${thisLineAvailablePct}%` }} />
        )}
        {/* This line (overrun, hatched) */}
        {thisLineOverPct > 0 && (
          <div 
            className="h-full bg-warning opacity-70"
            style={{ 
              width: `${thisLineOverPct}%`, 
              backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.2) 4px, rgba(255,255,255,0.2) 8px)" 
            }} 
          />
        )}
        {/* Still Available */}
        {remainingPct > 0 && (
          <div className="h-full bg-surface-2" style={{ width: `${remainingPct}%` }} />
        )}
      </div>

      {isOver && (
        <div className="flex items-start gap-2 mt-2 bg-warning/10 border border-warning/30 p-3 rounded-lg text-text-primary text-label">
          <FlagBadge />
          <span>
            Over the available budget by <Amount value={actualOverBy} className="font-semibold" />. You can still send this. It will be flagged for review.
          </span>
        </div>
      )}
      
      {/* Suggestions if provided */}
      {(budgetLineName || suggestedEstimate) && (
        <div className="flex flex-wrap gap-2 mt-2">
          {budgetLineName && (
            <div className="flex flex-col gap-1">
              <span className="text-caption text-text-secondary">Suggested budget line</span>
              <button className="text-label text-text-primary border border-border bg-surface hover:bg-surface-2 px-3 py-1.5 rounded-full">
                {budgetLineName}
              </button>
            </div>
          )}
          {suggestedEstimate && (
            <div className="flex flex-col gap-1">
              <span className="text-caption text-text-secondary">Suggested estimate</span>
              <button 
                onClick={onApplySuggestedEstimate}
                className="text-label text-primary border border-primary bg-primary-tint hover:bg-surface-2 px-3 py-1.5 rounded-full"
              >
                Use <Amount value={suggestedEstimate} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
