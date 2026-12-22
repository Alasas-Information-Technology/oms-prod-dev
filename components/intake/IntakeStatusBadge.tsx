"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/utils";
import {
  getEntryStatusLabel,
  getLinkStateLabel,
  getMatchResultLabel,
  getRoundStatusLabel,
  type IntakeLabelSpec,
} from "@/lib/intake/labels";

interface IntakeStatusBadgeProps {
  kind: "entry" | "round" | "link" | "match";
  code?: string | null;
  audience?: "hr" | "vendor";
  isReady?: boolean;
  lockedUntilLabel?: string | null;
  className?: string;
}

const SOLID_CLASS: Partial<Record<IntakeLabelSpec["tone"], string>> = {
  success: "bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-600 dark:border-emerald-600",
};

export function IntakeStatusBadge({
  kind,
  code,
  audience = "hr",
  isReady,
  lockedUntilLabel,
  className,
}: IntakeStatusBadgeProps) {
  const spec =
    kind === "round"
      ? getRoundStatusLabel(code)
      : kind === "link"
        ? getLinkStateLabel(code, lockedUntilLabel)
        : kind === "match"
          ? getMatchResultLabel(code)
          : getEntryStatusLabel(code, isReady);

  const label = audience === "vendor" ? spec.vendorLabel : spec.hrLabel;
  if (!label) return null;

  return (
    <Badge
      tone={spec.solid ? undefined : spec.tone}
      className={cn(spec.solid ? SOLID_CLASS[spec.tone] : undefined, className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full shrink-0",
          spec.solid
            ? "bg-white"
            : spec.tone === "success"
              ? "bg-emerald-600 dark:bg-emerald-400"
              : spec.tone === "info"
                ? "bg-secondary dark:bg-secondary-light"
                : spec.tone === "warning"
                  ? "bg-amber-600 dark:bg-amber-400"
                  : spec.tone === "danger"
                    ? "bg-destructive dark:bg-red-400"
                    : "bg-muted-foreground",
        )}
      />
      <span>{label}</span>
    </Badge>
  );
}
