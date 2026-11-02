"use client";

import * as React from "react";
import { Wallet, Coins, Layers, Lock, CheckCircle2 } from "lucide-react";
import { SimpleKpiCard } from "./SimpleKpiCard";
import { Skeleton } from "@/components/ui/skeleton";
import { IBudgetSummaryDto } from "@/lib/types/budget.types";
import { formatAbbreviated, toBigIntFils } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface BudgetKpiStripProps {
  summary?: IBudgetSummaryDto;
  isLoading?: boolean;
  className?: string;
}

/**
 * BudgetKpiStrip Component — Renders the 5 headline executive summary cards
 * using the exact same SimpleKpiCard 3D luminous convex gradient aesthetics as the transaction page.
 */
export function BudgetKpiStrip({
  summary,
  isLoading = false,
  className,
}: BudgetKpiStripProps) {
  if (isLoading || !summary) {
    return (
      <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3.5", className)}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="p-3.5 rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white to-[#F5F7FA] space-y-2 shadow-2xs min-h-[108px] flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
            <Skeleton className="h-6 w-28 rounded-lg" />
            <Skeleton className="h-3 w-16 rounded-md" />
          </div>
        ))}
      </div>
    );
  }

  const deltaPercent = summary.deltaAgainstPreviousPeriod?.totalDeltaPercent;

  return (
    <div
      data-slot="budget-kpi-strip"
      className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3.5", className)}
    >
      {/* 1. Master Total Budget Card */}
      <SimpleKpiCard
        title="Total Budget"
        value={formatAbbreviated(toBigIntFils(summary.totalFils), { showCurrency: false })}
        prefix="AED"
        icon={Wallet}
        color="blue"
        description={
          deltaPercent !== undefined
            ? `${deltaPercent >= 0 ? "+" : ""}${deltaPercent.toFixed(1)}% vs FY25`
            : "Master fund allocation"
        }
        compact={true}
      />

      {/* 2. Available Funds Card */}
      <SimpleKpiCard
        title="Available"
        value={formatAbbreviated(toBigIntFils(summary.availableFils), { showCurrency: false })}
        prefix="AED"
        icon={Coins}
        color="emerald"
        description={`+${summary.breakdown?.availablePercent ?? 41.1}% share`}
        compact={true}
      />

      {/* 3. Reserved Funds Card */}
      <SimpleKpiCard
        title="Reserved"
        value={formatAbbreviated(toBigIntFils(summary.reservedFils), { showCurrency: false })}
        prefix="AED"
        icon={Layers}
        color="amber"
        description={`+${summary.breakdown?.reservedPercent ?? 21.8}% share`}
        compact={true}
      />

      {/* 4. Locked & Committed Funds Card */}
      <SimpleKpiCard
        title="Locked & Committed"
        value={formatAbbreviated(toBigIntFils(summary.lockedFils), { showCurrency: false })}
        prefix="AED"
        icon={Lock}
        color="indigo"
        description={`+${summary.breakdown?.lockedPercent ?? 28.6}% share`}
        compact={true}
      />

      {/* 5. Consumed Expenditure Card */}
      <SimpleKpiCard
        title="Consumed Expenditure"
        value={formatAbbreviated(toBigIntFils(summary.consumedFils), { showCurrency: false })}
        prefix="AED"
        icon={CheckCircle2}
        color="emerald"
        description={`${summary.breakdown?.consumedPercent ?? 8.5}% share`}
        compact={true}
      />
    </div>
  );
}
