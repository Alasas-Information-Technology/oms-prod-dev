"use client";

import * as React from "react";
import { Sparkles, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SuggestionChipItem {
  id: string;
  label: string;
  value: string;
  description?: string;
}

export interface SuggestionChipsProps {
  label?: string;
  suggestions: SuggestionChipItem[];
  selectedId?: string;
  onSelect: (item: SuggestionChipItem) => void;
  className?: string;
}

/**
 * SuggestionChips — Quick-suggestion pills for starter justifications, recommended designations,
 * or suggested budget lines/estimates.
 * Hard rule (§3.12): Visually distinct from a chosen value (subtle border, spark marker).
 */
export function SuggestionChips({
  label = "Suggested",
  suggestions,
  selectedId,
  onSelect,
  className,
}: SuggestionChipsProps) {
  if (!suggestions || suggestions.length === 0) {
    return null;
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center gap-1.5 text-xs text-text-secondary font-medium">
        <Sparkles className="size-3 text-accent" aria-hidden="true" />
        <span>{label}</span>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {suggestions.map((item) => {
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              aria-pressed={isSelected}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all select-none cursor-pointer",
                "min-h-[36px] sm:min-h-[32px] border",
                // Focus state without outline ring: border color & background change
                "focus-visible:outline-none focus-visible:border-accent focus-visible:bg-accent-tint/30",
                isSelected
                  ? "bg-accent-tint/40 text-text-primary border-accent/60 shadow-2xs font-semibold"
                  : "bg-surface text-text-secondary border-dashed border-border hover:border-accent/50 hover:bg-surface-2 hover:text-text-primary"
              )}
            >
              {isSelected ? (
                <Check className="size-3 text-accent shrink-0 stroke-[2.5]" aria-hidden="true" />
              ) : (
                <span className="size-1.5 rounded-full bg-accent/60 shrink-0" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
