"use client";

import * as React from "react";
import {
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/components/ui/utils";

import {
  getRoleDisplayName,
  getRoleExplanation,
} from "@/lib/constants/user-admin.constants";

export interface RoleOptionProps {
  roleCode: string;

  checked?: boolean;

  onCheckedChange?: (
    checked: boolean,
  ) => void;

  readOnly?: boolean;

  futureStartDate?:
    | string
    | null;

  onSetDatesClick?: () => void;

  className?: string;
}

export function RoleOption({
  roleCode,
  checked = false,
  onCheckedChange,
  readOnly = false,
  futureStartDate,
  onSetDatesClick,
  className,
}: RoleOptionProps) {
  const displayName =
    getRoleDisplayName(
      roleCode,
    );

  const explanation =
    getRoleExplanation(
      roleCode,
    );

  const checkboxId =
    `users2-role-${roleCode
      .toLowerCase()
      .replace(
        /_/g,
        "-",
      )}`;

  return (
    <div
      className={cn(
        "group flex min-h-[94px] items-start gap-3 rounded-xl border p-4 transition-all duration-200",

        checked
          ? "border-primary/30 bg-primary/[0.04] shadow-2xs ring-1 ring-primary/10"
          : "border-border/70 bg-card hover:border-primary/20 hover:bg-muted/20",

        readOnly &&
          "cursor-default",

        className,
      )}
    >
      <div className="pt-0.5">
        {!readOnly ? (
          <Checkbox
            id={checkboxId}
            checked={checked}
            onCheckedChange={(
              value,
            ) =>
              onCheckedChange?.(
                Boolean(value),
              )
            }
          />
        ) : (
          <div
            className={cn(
              "flex size-4 items-center justify-center rounded border",

              checked
                ? "border-primary bg-primary text-primary-foreground"
                : "border-[#B9C9F0] bg-[#F5F8FF]",
            )}
          >
            {checked && (
              <ShieldCheck className="size-3" />
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <label
            htmlFor={
              readOnly
                ? undefined
                : checkboxId
            }
            className={cn(
              "text-sm font-semibold text-foreground",

              !readOnly &&
                "cursor-pointer",
            )}
          >
            {displayName}
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {futureStartDate && (
              <Badge
                variant="outline"
                className="gap-1 border-amber-200 bg-amber-50 text-[10px] text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
              >
                <CalendarDays className="size-3" />
                Starts{" "}
                {futureStartDate}
              </Badge>
            )}

            {!readOnly &&
              checked &&
              onSetDatesClick && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();

                    onSetDatesClick();
                  }}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Set dates
                </button>
              )}
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {explanation}
        </p>

        <p className="mt-2 font-mono text-[10px] text-muted-foreground/70">
          {roleCode}
        </p>
      </div>
    </div>
  );
}