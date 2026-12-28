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
  success: "bg-success text-white border-success dark:text-secondary",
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
            ? "bg-current"
            : spec.tone === "success"
              ? "bg-success"
              : spec.tone === "info"
                ? "bg-info"
                : spec.tone === "warning"
                  ? "bg-warning"
                  : spec.tone === "danger"
                    ? "bg-danger"
                    : "bg-muted-foreground",
        )}
      />
      <span>{label}</span>
    </Badge>
  );
}
