"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { ArrowUpRight, Layers, Lock, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function formatAED(amount: number): string {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function TransactionKpiCard({
  title,
  value,
  icon: Icon,
  iconColor,
}: {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}) {
  return (
    <Card className="px-3.5 py-3 rounded-lg border border-border/60 bg-card/80 backdrop-blur-xs shadow-xs hover:shadow-sm transition-all duration-200 flex flex-col justify-between min-h-[72px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
          {title}
        </span>
        <div className="p-1 rounded-md bg-muted/60 shrink-0">
          <Icon className={cn("h-3.5 w-3.5", iconColor)} />
        </div>
      </div>
      <div className="text-base font-semibold tracking-tight text-foreground tabular-nums mt-1 leading-tight">
        {value}
      </div>
    </Card>
  );
}

interface TransactionKpiStripProps {
  totalCount: number;
  totalVolume: number;
  lockedAmount: number;
  consumedAmount: number;
}

export function TransactionKpiStrip({
  totalCount,
  totalVolume,
  lockedAmount,
  consumedAmount,
}: TransactionKpiStripProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <TransactionKpiCard
        title="Total Transactions"
        value={totalCount.toLocaleString()}
        icon={Layers}
        iconColor="text-primary"
      />
      <TransactionKpiCard
        title="Transaction Volume"
        value={formatAED(totalVolume)}
        icon={ArrowUpRight}
        iconColor="text-indigo-600 dark:text-indigo-400"
      />
      <TransactionKpiCard
        title="Locked & Committed"
        value={formatAED(lockedAmount)}
        icon={Lock}
        iconColor="text-amber-600 dark:text-amber-400"
      />
      <TransactionKpiCard
        title="Consumed Expenditure"
        value={formatAED(consumedAmount)}
        icon={CheckCircle2}
        iconColor="text-emerald-600 dark:text-emerald-400"
      />
    </div>
  );
}

interface TransactionKpisLeftProps {
  totalCount: number;
  totalVolume: number;
  lockedAmount: number;
}

export function TransactionKpisLeft({
  totalCount,
  totalVolume,
  lockedAmount,
}: TransactionKpisLeftProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <TransactionKpiCard
        title="Total Transactions"
        value={totalCount.toLocaleString()}
        icon={Layers}
        iconColor="text-primary"
      />
      <TransactionKpiCard
        title="Transaction Volume"
        value={formatAED(totalVolume)}
        icon={ArrowUpRight}
        iconColor="text-indigo-600 dark:text-indigo-400"
      />
      <TransactionKpiCard
        title="Locked & Committed"
        value={formatAED(lockedAmount)}
        icon={Lock}
        iconColor="text-amber-600 dark:text-amber-400"
      />
    </div>
  );
}

interface TransactionKpiRightProps {
  consumedAmount: number;
}

export function TransactionKpiRight({ consumedAmount }: TransactionKpiRightProps) {
  return (
    <TransactionKpiCard
      title="Consumed Expenditure"
      value={formatAED(consumedAmount)}
      icon={CheckCircle2}
      iconColor="text-emerald-600 dark:text-emerald-400"
    />
  );
}
