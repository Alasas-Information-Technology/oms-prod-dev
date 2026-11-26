"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function CvSquares({
  cvActive,
  cvLimit,
  closed = false,
  label,
}: {
  cvActive: number;
  cvLimit: number;
  closed?: boolean;
  label?: string;
}) {
  const total = Math.max(0, Math.min(cvLimit, 20));
  const filled = Math.max(0, Math.min(cvActive, total));
  const ariaLabel = label ?? `${cvActive} of ${cvLimit} CVs`;

  return (
    <div className="flex items-center gap-2 min-w-0">
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex flex-wrap items-center gap-1"
      >
        {Array.from({ length: total }).map((_, idx) => {
          const isFilled = idx < filled;
          return (
            <span
              key={idx}
              aria-hidden="true"
              className={cn(
                "inline-block size-2.5 rounded-[2px] border",
                isFilled
                  ? closed
                    ? "bg-[var(--text-muted)] border-[var(--text-muted)]"
                    : "bg-[var(--secondary)] border-[var(--secondary)]"
                  : closed
                    ? "bg-transparent border-[var(--border)]"
                    : "bg-transparent border-[var(--field-border)]",
              )}
            />
          );
        })}
      </div>
      <span className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
        {ariaLabel}
      </span>
    </div>
  );
}
