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
    <Card className="p-3.5 rounded-lg border border-border/60 bg-card/60 backdrop-blur-sm shadow-xs flex flex-col justify-between h-[74px]">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium">
          {title}
        </span>
        <Icon className={cn("h-4 w-4", iconColor)} />
      </div>
      <div className="text-base font-semibold text-foreground">
        {value}
      </div>
    </Card>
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
