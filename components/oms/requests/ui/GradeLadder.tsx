"use client";

import * as React from "react";
import { Sparkles, Check, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Amount } from "@/components/budget/Amount";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface GradeRungItem {
  id: string;
  code: string; // e.g. "G4", "G5", "G6"
  title?: string;
  minSalary: number; // in fils
  maxSalary: number; // in fils
  isSuggested?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export interface GradeLadderProps {
  rungs: GradeRungItem[];
  selectedGradeId?: string;
  onSelectGrade: (gradeId: string) => void;
  scaleMin?: number; // Lowest boundary across all grades
  scaleMax?: number; // Highest boundary across all grades
  className?: string;
}

/**
 * GradeLadder — Horizontal ladder displaying salary grade rungs on ONE shared scale.
 * Hard rule (§3.3):
 * - Each rung draws its min_salary–max_salary bar on one shared scale so ranges can be compared at a glance.
 * - The suggested rung carries a "Suggested" marker.
 * - Rungs not valid for chosen designation & deployment are greyed with the reason on hover.
 */
export function GradeLadder({
  rungs,
  selectedGradeId,
  onSelectGrade,
  scaleMin,
  scaleMax,
  className,
}: GradeLadderProps) {
  // Determine scale boundaries if not explicitly provided
  const globalMin = React.useMemo(() => {
    if (typeof scaleMin === "number") return scaleMin;
    return Math.min(...rungs.map((r) => r.minSalary));
  }, [rungs, scaleMin]);

  const globalMax = React.useMemo(() => {
    if (typeof scaleMax === "number") return scaleMax;
    return Math.max(...rungs.map((r) => r.maxSalary));
  }, [rungs, scaleMax]);

  const rangeSpan = Math.max(1, globalMax - globalMin);

  return (
    <TooltipProvider delayDuration={150}>
      <div className={cn("flex flex-col gap-2.5 w-full", className)}>
        <div className="flex items-center justify-between text-xs text-text-secondary">
          <span className="font-semibold text-text-primary">Grade Salary Ranges</span>
          <span>Shared Scale: <Amount value={globalMin} variant="inline" size="sm" /> – <Amount value={globalMax} variant="inline" size="sm" /> / mo</span>
        </div>

        <div className="flex flex-col gap-2 w-full">
          {rungs.map((rung) => {
            const isSelected = selectedGradeId === rung.id;
            const leftPercent = Math.max(0, Math.min(100, ((rung.minSalary - globalMin) / rangeSpan) * 100));
            const widthPercent = Math.max(8, Math.min(100 - leftPercent, ((rung.maxSalary - rung.minSalary) / rangeSpan) * 100));

            const rungButton = (
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-disabled={rung.disabled}
                disabled={rung.disabled}
                onClick={rung.disabled ? undefined : () => onSelectGrade(rung.id)}
                className={cn(
                  "group relative w-full flex items-center justify-between px-3 py-2.5 rounded-md border text-left transition-all",
                  "min-h-[48px] select-none cursor-pointer",
                  // Focus state without outline ring: border color & background change (§3.12)
                  "focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/20",
                  isSelected
                    ? "border-primary bg-primary-tint/25 shadow-xs"
                    : "border-border bg-surface hover:border-primary/50 hover:bg-surface-2",
                  rung.disabled && "opacity-50 cursor-not-allowed border-border/50 bg-surface-2/40 hover:border-border/50 hover:bg-surface-2/40"
                )}
              >
                {/* Left: Code, Title, Suggested Badge */}
                <div className="flex items-center gap-2.5 w-36 shrink-0">
                  <span
                    className={cn(
                      "size-7 rounded-sm flex items-center justify-center font-bold text-xs border",
                      isSelected
                        ? "bg-primary text-surface border-primary"
                        : "bg-surface-2 text-text-primary border-border"
                    )}
                  >
                    {rung.code}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold truncate text-text-primary">
                        {rung.title || `Grade ${rung.code}`}
                      </span>
                      {rung.isSuggested && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-xs text-[10px] font-bold bg-accent-tint text-accent border border-accent/30">
                          <Sparkles className="size-2.5" aria-hidden="true" />
                          Suggested
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Center: Shared Scale Visual Bar */}
                <div className="hidden sm:block flex-1 mx-4 relative h-3.5 bg-surface-2 rounded-xs border border-border/60 overflow-hidden">
                  <div
                    className={cn(
                      "absolute top-0 bottom-0 rounded-xs transition-all",
                      isSelected
                        ? "bg-primary shadow-xs"
                        : rung.disabled
                        ? "bg-text-muted/40"
                        : "bg-primary-light/70 group-hover:bg-primary"
                    )}
                    style={{
                      left: `${leftPercent}%`,
                      width: `${widthPercent}%`,
                    }}
                  />
                </div>

                {/* Right: Exact Figures */}
                <div className="flex items-center gap-3 shrink-0 text-right">
                  <div className="text-xs font-medium text-text-secondary">
                    <Amount value={rung.minSalary} variant="inline" size="sm" showCurrency={false} />
                    <span className="mx-1 text-text-muted">–</span>
                    <Amount value={rung.maxSalary} variant="inline" size="sm" showCurrency={true} />
                  </div>

                  <div className="size-4 shrink-0 flex items-center justify-center">
                    {isSelected ? (
                      <Check className="size-4 text-primary stroke-[3]" aria-label="Selected" />
                    ) : rung.disabled && rung.disabledReason ? (
                      <HelpCircle className="size-3.5 text-text-muted" aria-hidden="true" />
                    ) : null}
                  </div>
                </div>
              </button>
            );

            if (rung.disabled && rung.disabledReason) {
              return (
                <Tooltip key={rung.id}>
                  <TooltipTrigger asChild>
                    <div>{rungButton}</div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs max-w-xs bg-surface text-text-primary border-border">
                    {rung.disabledReason}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return <div key={rung.id}>{rungButton}</div>;
          })}
        </div>
      </div>
    </TooltipProvider>
  );
}
