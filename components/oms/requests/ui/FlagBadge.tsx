"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Amount } from "@/components/budget/Amount";

export interface FlagBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Optional positive shortfall in fils */
  overBy?: number;
  /** Explicit label override */
  label?: string;
  /** Size variant */
  size?: "sm" | "md";
  /** Whether to show warning icon */
  showIcon?: boolean;
}

/**
 * FlagBadge — Flags over-budget or attention-needed states.
 * Hard rule (§3.12, §1.8): Never relies on color alone; always pairs an icon with clear text.
 * Uses only existing CSS tokens (warning, danger, surface, text-primary).
 */
export function FlagBadge({
  overBy,
  label,
  size = "md",
  showIcon = true,
  className,
  ...props
}: FlagBadgeProps) {
  const isSm = size === "sm";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm font-medium border select-none transition-colors",
        "bg-warning/15 text-text-primary border-warning/40",
        isSm ? "text-xs px-2 py-0.5 gap-1 min-h-[22px]" : "text-xs px-2.5 py-1 gap-1.5 min-h-[26px]",
        className
      )}
      role="status"
      aria-label={label || (overBy ? `Over budget by ${overBy} fils` : "Over budget flag")}
      {...props}
    >
      {showIcon && (
        <AlertTriangle
          className={cn(isSm ? "size-3 text-warning shrink-0" : "size-3.5 text-warning shrink-0")}
          aria-hidden="true"
        />
      )}
      {overBy ? (
        <span className="flex items-center gap-1 font-semibold">
          <span>Over by</span>
          <Amount value={overBy} variant="inline" size="sm" showCurrency={true} />
        </span>
      ) : (
        <span className="font-semibold">{label || "Over budget"}</span>
      )}
    </span>
  );
}
