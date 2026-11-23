"use client";

import React from "react";

interface CvSlotsProps {
  cvActive: number;
  cvLimit: number;
  isOpen: boolean;
}

/**
 * CV Slots Component
 *
 * Rule 6: Row of small squares per vendor (filled = sent, outlined = free, muted when closed),
 * always with the text "n of N CVs" beside it and an accessible name "n of N CVs".
 * Rule 6b: Contrast check - uses var(--primary-dark) for filled slots (reaches >= 3:1 against surface).
 */
export function CvSlots({ cvActive, cvLimit, isOpen }: CvSlotsProps) {
  const label = `${cvActive} of ${cvLimit} CVs`;
  const total = Math.max(cvLimit, 1);
  const active = Math.min(Math.max(cvActive, 0), total);

  return (
    <div className="flex items-center gap-2">
      <div
        role="img"
        aria-label={label}
        className="flex items-center gap-1 flex-wrap"
      >
        {Array.from({ length: total }).map((_, index) => {
          const isFilled = index < active;

          let slotClass = "w-3 h-3 rounded-[2px] transition-colors";

          if (isFilled) {
            if (isOpen) {
              // Filled & open: dark teal token for WCAG 3:1 contrast on surface
              slotClass += " bg-[var(--primary-dark)] border border-[var(--primary-dark)]";
            } else {
              // Filled & closed: muted
              slotClass += " bg-[var(--text-muted)] opacity-70 border border-[var(--text-muted)]";
            }
          } else {
            // Outlined & free
            slotClass += " border border-[var(--border)] bg-transparent";
          }

          return <div key={index} className={slotClass} aria-hidden="true" />;
        })}
      </div>
      <span className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
        {label}
      </span>
    </div>
  );
}
