"use client";

import * as React from "react";

import {
  Check,
  Copy,
  Info,
  Layers3,
  X,
} from "lucide-react";

import {
  Badge,
} from "@/components/ui/badge";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
} from "@/components/ui/card";

import type {
  SalaryGradeConfigurationDto,
} from "./salary-grade.api";

interface SalaryGradeDetailPanelProps {
  record:
    SalaryGradeConfigurationDto | null;

  onClose?:
    () => void;

  onRequestStatusChange: (
    record:
      SalaryGradeConfigurationDto,
  ) => void;
}

/* =========================================================
   AED FORMAT
   ========================================================= */

function formatAED(
  amount: number,
): string {
  return new Intl.NumberFormat(
    "en-AE",
    {
      style:
        "currency",

      currency:
        "AED",

      minimumFractionDigits:
        2,

      maximumFractionDigits:
        2,
    },
  ).format(
    amount,
  );
}

/* =========================================================
   STATUS BADGE
   ========================================================= */

function StatusBadge({
  active,
}: {
  active:
    boolean;
}) {
  if (
    active
  ) {
    return (
      <Badge
        tone="success"
        className="h-5 gap-1.5 px-2 text-[11px] font-semibold leading-none"
      >
        <span className="size-1.5 rounded-full bg-emerald-500" />

        ACTIVE
      </Badge>
    );
  }

  return (
    <Badge
      tone="neutral"
      className="h-5 gap-1.5 border-red-200 bg-red-50 px-2 text-[11px] font-semibold leading-none text-red-700"
    >
      <span className="size-1.5 rounded-full bg-red-500" />

      INACTIVE
    </Badge>
  );
}

/* =========================================================
   DEPLOYMENT BADGE
   ========================================================= */

function DeploymentBadge({
  code,
  name,
}: {
  code:
    string;

  name:
    string;
}) {
  switch (
    code
  ) {
    case "ONS-REM":
      return (
        <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
          {name}
        </span>
      );

    case "OFF-ABR":
      return (
        <span className="inline-flex items-center rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
          {name}
        </span>
      );

    case "UAE-NAT":
      return (
        <span className="inline-flex items-center rounded border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
          {name}
        </span>
      );

    default:
      return (
        <span className="inline-flex items-center rounded border border-border/80 bg-muted/70 px-2 py-0.5 text-[11px] font-semibold text-foreground">
          {name}
        </span>
      );
  }
}

/* =========================================================
   PANEL
   ========================================================= */

export function SalaryGradeDetailPanel({
  record,
  onClose,
  onRequestStatusChange,
}: SalaryGradeDetailPanelProps) {
  const [
    copied,
    setCopied,
  ] =
    React.useState(
      false,
    );

  async function copyGradeCode(
    text:
      string,
  ) {
    try {
      await navigator.clipboard.writeText(
        text,
      );

      setCopied(
        true,
      );

      window.setTimeout(
        () => {
          setCopied(
            false,
          );
        },
        1800,
      );
    } catch {
      setCopied(
        false,
      );
    }
  }

  /* =========================================================
     NOTHING SELECTED
     ========================================================= */

  if (
    !record
  ) {
    return (
      <div className="sticky top-4 flex min-h-[300px] flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-card p-8 text-center">
        <div className="mb-2.5 flex size-9 items-center justify-center rounded-md border border-border/60 bg-muted/60 text-muted-foreground">
          <Info className="size-4" />
        </div>

        <h3 className="text-sm font-semibold text-foreground">
          Grade Summary
        </h3>

        <p className="mt-1 max-w-[210px] text-xs leading-5 text-muted-foreground">
          Click any row in
          the Grade
          Directory to view
          its full details.
        </p>
      </div>
    );
  }

  const hasSalary =
    record.minSalary !==
      null &&
    record.maxSalary !==
      null;

  return (
    <Card className="sticky top-4 animate-in space-y-4 rounded-lg border border-border/80 bg-card p-4 shadow-2xs fade-in-50 duration-200">

      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3">

        <div className="flex min-w-0 items-center gap-2">

          <span className="truncate text-sm font-bold tabular-nums text-foreground">
            Grade{" "}
            {
              record.gradeCode
            }
          </span>

          <StatusBadge
            active={
              record.isActive
            }
          />

        </div>

        <div className="flex shrink-0 items-center gap-2">

          <DeploymentBadge
            code={
              record.deploymentCode
            }
            name={
              record.deploymentName
            }
          />

          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={
                onClose
              }
              className="size-7 rounded-md p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />

              <span className="sr-only">
                Close details
              </span>
            </Button>
          )}

        </div>

      </div>

      {/* =====================================================
          SALARY RANGE
          ===================================================== */}

      <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 bg-surface-2/60 p-3.5 shadow-2xs">

        <div className="min-w-0">

          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Salary Range
          </span>

          <div className="mt-0.5 text-lg font-semibold tracking-tight text-foreground tabular-nums">
            {hasSalary
              ? `${formatAED(
                  record.minSalary!,
                )} – ${formatAED(
                  record.maxSalary!,
                )}`
              : "Not configured"}
          </div>

        </div>

      </div>

      {/* =====================================================
          DETAILS GRID
          ===================================================== */}

      <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-lg border border-border/80 bg-surface-2/40 p-3.5">

        {/* DEPLOYMENT */}

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Deployment
          </span>

          <span className="mt-0.5 block text-xs font-semibold text-foreground">
            {
              record.deploymentName
            }
          </span>
        </div>

        {/* CATEGORY */}

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Category
          </span>

          <span className="mt-0.5 block text-xs font-semibold text-foreground">
            {
              record.categoryCode
            }
          </span>
        </div>

        {/* DESIGNATION */}

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Designation
          </span>

          <span className="mt-0.5 block text-xs font-semibold text-foreground">
            {
              record.designationName
            }
          </span>
        </div>

        {/* GRADE CODE */}

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Grade Code
          </span>

          <div className="mt-0.5 flex items-center gap-1.5">

            <span className="text-xs font-semibold tabular-nums text-foreground">
              {
                record.gradeCode
              }
            </span>

            <button
              type="button"
              onClick={() => {
                void copyGradeCode(
                  record.gradeCode,
                );
              }}
              className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Copy grade code"
            >
              {copied ? (
                <Check className="size-3 text-emerald-500" />
              ) : (
                <Copy className="size-3" />
              )}
            </button>

          </div>
        </div>

        {/* MINIMUM */}

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Minimum Salary
          </span>

          <span className="mt-0.5 block text-xs font-semibold tabular-nums text-foreground">
            {record.minSalary !==
            null
              ? formatAED(
                  record.minSalary,
                )
              : "—"}
          </span>
        </div>

        {/* MAXIMUM */}

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Maximum Salary
          </span>

          <span className="mt-0.5 block text-xs font-semibold tabular-nums text-foreground">
            {record.maxSalary !==
            null
              ? formatAED(
                  record.maxSalary,
                )
              : "—"}
          </span>
        </div>

      </div>

      {/* =====================================================
          CATEGORY + GRADE SUMMARY
          ===================================================== */}

      <div className="space-y-3 rounded-lg border border-border/80 bg-surface-2/40 p-3.5">

        {/* CATEGORY SUMMARY */}

        <div>

          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Category Summary
          </span>

          <p className="mt-1 text-xs leading-5 text-foreground">
            {record.categoryDetails ||
              "No category summary has been provided."}
          </p>

        </div>

        <div className="border-t border-border/60" />

        {/* GRADE SUMMARY */}

        <div>

          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Grade Summary
          </span>

          <p className="mt-1 text-xs leading-5 text-foreground">
            {record.gradeDetails ||
              "No grade summary has been provided."}
          </p>

        </div>

      </div>

      {/* =====================================================
          AUDIT / STATUS
          ===================================================== */}

      <div className="space-y-2 rounded-lg border border-border/80 bg-surface-2/40 p-3.5">

        <div className="flex items-center justify-between gap-3 text-xs">

          <span className="font-medium text-muted-foreground">
            Status:
          </span>

          <StatusBadge
            active={
              record.isActive
            }
          />

        </div>

        <div className="flex items-center justify-between gap-3 text-xs">

          <span className="font-medium text-muted-foreground">
            Modified By:
          </span>

          <span
            className="max-w-[185px] truncate font-semibold text-foreground"
            title={
              record.modifiedBy ??
              record.createdBy
            }
          >
            {record.modifiedBy ??
              record.createdBy}
          </span>

        </div>

        <div className="flex items-center justify-between gap-3 text-xs">

          <span className="font-medium text-muted-foreground">
            Modified:
          </span>

          <span className="tabular-nums text-foreground">
            {record.modifiedDate ??
              record.createdDate}
          </span>

        </div>

      </div>

      {/* =====================================================
          STATUS ACTION
          ===================================================== */}

      <div className="border-t border-border/70 pt-3">

        <Button
          type="button"
          variant="outline"
          size="sm"
          className={`w-full ${
            record.isActive
              ? "border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
          }`}
          onClick={() => {
            onRequestStatusChange(
              record,
            );
          }}
        >
          <Layers3 className="mr-2 size-3.5" />

          {record.isActive
            ? "Change to Inactive"
            : "Change to Active"}
        </Button>

      </div>

    </Card>
  );
}