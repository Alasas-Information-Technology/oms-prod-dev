"use client";

import React from "react";
import { UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActingForBadgeProps {
  actingFor?: { id?: string; userId?: string; name: string } | null;
  className?: string;
}

export function ActingForBadge({ actingFor, className }: ActingForBadgeProps) {
  if (!actingFor || !actingFor.name) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20",
        className,
      )}
      title={`Acting on behalf of ${actingFor.name} via active delegation`}
    >
      <UserCheck className="h-3.5 w-3.5 shrink-0" />
      <span>Acting for <strong>{actingFor.name}</strong></span>
    </span>
  );
}
