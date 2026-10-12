import React from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PersonStepperProps {
  count?: number;
  value?: number;
  onChange: (count: number) => void;
  max?: number;
  className?: string;
}

export function PersonStepper({ count, value, onChange, max = 10, className }: PersonStepperProps) {
  const actualCount = count !== undefined ? count : (value !== undefined ? value : 1);
  const icons = Array.from({ length: max }, (_, i) => i + 1);

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)} role="group" aria-label="Set number of positions">
      {icons.map((i) => {
        const isFilled = i <= actualCount;
        return (
          <button
            key={i}
            type="button"
            aria-label={`${i} position${i > 1 ? 's' : ''}`}
            onClick={() => onChange(i)}
            className={cn(
              "w-11 h-11 flex items-center justify-center rounded-full transition-colors",
              isFilled ? "bg-primary-tint text-primary" : "bg-surface text-border border border-border hover:bg-surface-2",
              "focus-visible:ring-1 focus-visible:ring-primary"
            )}
          >
            <User className={cn("w-5 h-5", isFilled ? "fill-current" : "")} />
          </button>
        );
      })}
    </div>
  );
}
