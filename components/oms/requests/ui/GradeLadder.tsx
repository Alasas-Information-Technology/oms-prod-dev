import React from "react";
import { AlertCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface GradeScale {
  id: string;
  name: string;
  minSalary: number; // minor units
  maxSalary: number; // minor units
  disabled?: boolean;
  disabledReason?: string;
}

export type GradeRungItem = any;

export interface GradeLadderProps {
  grades?: GradeScale[];
  rungs?: { id: string, code: string, title: string }[];
  value?: string;
  selectedGradeId?: string;
  suggestedId?: string;
  onChange?: (id: string) => void;
  onSelectGrade?: (id: string) => void;
  className?: string;
}

export function GradeLadder({ grades, rungs, value, selectedGradeId, suggestedId, onChange, onSelectGrade, className }: GradeLadderProps) {
  const mappedGrades: GradeScale[] = grades || rungs?.map(r => ({
    id: r.id,
    name: r.title || r.code,
    minSalary: 1000000,
    maxSalary: 2000000,
    disabled: false
  })) || [];

  const actualValue = value || selectedGradeId;
  const actualOnChange = onChange || onSelectGrade || (() => {});

  const globalMin = Math.min(...mappedGrades.map(g => g.minSalary));
  const globalMax = Math.max(...mappedGrades.map(g => g.maxSalary));
  const range = globalMax - globalMin;

  return (
    <div className={cn("flex flex-row flex-nowrap overflow-x-auto gap-2 pb-4", className)}>
      {mappedGrades.map((grade) => {
        const isSelected = grade.id === actualValue;
        const isSuggested = grade.id === suggestedId;
        const isDisabled = grade.disabled;

        const leftPercent = range > 0 ? ((grade.minSalary - globalMin) / range) * 100 : 0;
        const widthPercent = range > 0 ? ((grade.maxSalary - grade.minSalary) / range) * 100 : 100;

        const rungContent = (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => !isDisabled && actualOnChange(grade.id)}
            className={cn(
              "relative flex flex-col w-[120px] shrink-0 border rounded-lg p-3 text-left transition-colors min-h-[64px]",
              isSelected 
                ? "border-primary bg-primary-tint" 
                : "border-border bg-surface hover:bg-surface-2",
              isDisabled && "opacity-60 cursor-not-allowed bg-surface-2 hover:bg-surface-2",
              "focus-visible:ring-1 focus-visible:ring-primary focus-visible:bg-surface-2"
            )}
          >
            <div className="flex justify-between items-center w-full mb-3">
              <span className={cn("font-medium text-label", isSelected ? "text-primary" : "text-text-primary")}>
                {grade.name}
              </span>
              {isSuggested && (
                <span className="text-[10px] uppercase font-bold tracking-wider text-accent-dark bg-accent-tint px-1.5 py-0.5 rounded-sm">
                  Suggested
                </span>
              )}
            </div>

            {/* Shared scale visualization */}
            <div className="w-full h-1.5 bg-border rounded-full relative mt-auto">
              <div 
                className={cn("absolute h-full rounded-full", isSelected ? "bg-primary" : (isDisabled ? "bg-text-muted" : "bg-secondary"))}
                style={{ left: `${leftPercent}%`, width: `${widthPercent}%` }}
              />
            </div>
          </button>
        );

        if (isDisabled && grade.disabledReason) {
          return (
            <TooltipProvider key={grade.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="cursor-not-allowed">
                    {rungContent}
                  </div>
                </TooltipTrigger>
                <TooltipContent className="flex items-center gap-2" sideOffset={4}>
                  <AlertCircle className="w-4 h-4 text-warning" />
                  <span className="text-label">{grade.disabledReason}</span>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        }

        return <React.Fragment key={grade.id}>{rungContent}</React.Fragment>;
      })}
    </div>
  );
}
