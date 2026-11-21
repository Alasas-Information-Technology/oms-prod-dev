import React from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SuggestionChip {
  label: string;
  value: string;
}

export interface SuggestionChipsProps {
  suggestions?: SuggestionChip[];
  onSelect?: (value: string) => void;
  label?: string;
  "aria-pressed"?: boolean;
  onClick?: () => void;
  isSuggested?: boolean;
  selected?: boolean;
  className?: string;
}

export function SuggestionChips({ suggestions, onSelect, label, onClick, isSuggested, selected, className, "aria-pressed": ariaPressed }: SuggestionChipsProps) {
  if (label && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={ariaPressed}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface hover:bg-surface-2 transition-colors min-h-[44px] text-label",
          selected ? "border-primary bg-primary-tint text-primary" : "text-text-primary",
          "focus-visible:ring-1 focus-visible:ring-primary focus-visible:bg-surface-2",
          className
        )}
      >
        {isSuggested && <Plus className="w-3.5 h-3.5 text-text-muted" />}
        {label}
      </button>
    );
  }

  if (!suggestions?.length) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-caption text-text-secondary font-medium">Suggested starters:</span>
      {suggestions.map((s) => (
        <button
          key={s.value}
          type="button"
          onClick={() => onSelect?.(s.value)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface hover:bg-surface-2 transition-colors min-h-[44px] text-label text-text-primary",
            "focus-visible:ring-1 focus-visible:ring-primary focus-visible:bg-surface-2"
          )}
        >
          <Plus className="w-3.5 h-3.5 text-text-muted" />
          {s.label}
        </button>
      ))}
    </div>
  );
}
