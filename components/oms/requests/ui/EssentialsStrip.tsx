"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface EssentialItem {
  label: string;
  value: React.ReactNode;
  flag?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface EssentialsStripProps {
  items: EssentialItem[];
  className?: string;
}

/**
 * EssentialsStrip — High-hierarchy key facts strip (up to five facts).
 * Hard rule (§1.3, §2.4, §3.7):
 * Replaces overcrowded row details with the essential 5 facts:
 * Role/Status, Positions, Budget with flag, Period, Waiting on.
 */
export function EssentialsStrip({ items, className }: EssentialsStripProps) {
  if (!items || items.length === 0) return null;

  return (
    <div
      className={cn(
        "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 p-3.5 rounded-lg border border-border bg-surface shadow-2xs",
        className
      )}
    >
      {items.slice(0, 5).map((item, idx) => (
        <div
          key={`${item.label}-${idx}`}
          className={cn(
            "flex flex-col justify-center min-w-0",
            idx < items.length - 1 && "sm:border-r sm:border-border/60 sm:pr-3"
          )}
        >
          <span className="text-[11.5px] font-medium text-text-muted uppercase tracking-wider mb-1 truncate flex items-center gap-1">
            {item.icon}
            {item.label}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="text-sm font-semibold text-text-primary truncate">
              {item.value}
            </div>
            {item.flag}
          </div>
        </div>
      ))}
    </div>
  );
}
