"use client";

import * as React from "react";
import { User, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PersonStepperProps {
  value: number; // 1..max
  onChange: (value: number) => void;
  max?: number; // default 8
  min?: number; // default 1
  disabled?: boolean;
  className?: string;
  label?: string;
}

/**
 * PersonStepper — Visual position count selector.
 * Hard rule (§3.3): Person icons 1–N. Clicking the n-th sets the count.
 * All controls minimum 44px hit targets (§3.12).
 */
export function PersonStepper({
  value = 1,
  onChange,
  max = 8,
  min = 1,
  disabled = false,
  className,
  label = "Positions needed",
}: PersonStepperProps) {
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);

  const displayCount = hoverIndex !== null ? hoverIndex : value;

  return (
    <div className={cn("flex flex-col gap-2 select-none", className)}>
      <div className="flex items-center justify-between text-xs">
        <label className="font-semibold text-text-primary flex items-center gap-1.5">
          <Users className="size-3.5 text-primary" aria-hidden="true" />
          <span>{label}</span>
        </label>
        <span className="font-bold text-sm text-primary">
          {displayCount} {displayCount === 1 ? "position" : "positions"}
        </span>
      </div>

      <div
        className="flex items-center flex-wrap gap-1.5"
        role="group"
        aria-label={`${label} selector`}
      >
        {Array.from({ length: max }, (_, idx) => {
          const positionNum = idx + 1;
          const isActive = positionNum <= value;
          const isHovered = hoverIndex !== null && positionNum <= hoverIndex;

          return (
            <button
              key={positionNum}
              type="button"
              disabled={disabled}
              onClick={() => onChange(positionNum)}
              onMouseEnter={() => !disabled && setHoverIndex(positionNum)}
              onMouseLeave={() => !disabled && setHoverIndex(null)}
              aria-label={`Select ${positionNum} position${positionNum > 1 ? "s" : ""}`}
              aria-pressed={isActive}
              className={cn(
                "size-11 rounded-md flex flex-col items-center justify-center border transition-all cursor-pointer",
                // Focus state without outline ring: border color & background change (§3.12)
                "focus-visible:outline-none focus-visible:border-primary focus-visible:bg-primary-tint/30",
                isActive
                  ? "bg-primary text-surface border-primary shadow-2xs"
                  : isHovered
                  ? "bg-primary-tint/30 text-primary border-primary/50"
                  : "bg-surface text-text-secondary border-border hover:border-primary/40 hover:bg-surface-2",
                disabled && "opacity-50 cursor-not-allowed border-border/60 bg-surface-2"
              )}
            >
              <User
                className={cn(
                  "size-4 transition-transform",
                  isActive ? "stroke-[2.5]" : "stroke-[1.8]"
                )}
                aria-hidden="true"
              />
              <span className="text-[10px] font-bold mt-0.5 leading-none">
                {positionNum}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
