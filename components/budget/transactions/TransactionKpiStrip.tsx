"use client";

import * as React from "react";
import { ArrowUpRight, Layers, Lock, CheckCircle2 } from "lucide-react";
import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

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
  icon,
  iconColor,
  description,
  className,
}: {
  title: string;
  value: string | number | bigint;
  icon?: any;
  iconColor?: string;
  description?: string;
  className?: string;
}) {
  return (
    <SimpleKpiCard
      title={title}
      value={value}
      icon={icon}
      color={iconColor}
      description={description}
      className={className}
    />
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
      <SimpleKpiCard
        title="Total Transactions"
        value={totalCount}
        icon={Layers}
        description="Audit ledger entries"
      />
      <SimpleKpiCard
        title="Transaction Volume"
        value={formatAED(totalVolume)}
        icon={ArrowUpRight}
        description="Gross allocation sum"
      />
      <SimpleKpiCard
        title="Locked & Committed"
        value={formatAED(lockedAmount)}
        icon={Lock}
        description="Active reservations & POs"
      />
    </div>
  );
}

interface TransactionKpiRightProps {
  consumedAmount: number;
}

export function TransactionKpiRight({ consumedAmount }: TransactionKpiRightProps) {
  return (
    <SimpleKpiCard
      title="Consumed Expenditure"
      value={formatAED(consumedAmount)}
      icon={CheckCircle2}
      description="Invoiced and paid actuals"
    />
  );
}

export interface TransactionKpiStripProps {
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
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
      <SimpleKpiCard
        title="Total Transactions"
        value={totalCount}
        icon={Layers}
        description="Audit ledger entries"
      />
      <SimpleKpiCard
        title="Transaction Volume"
        value={formatAED(totalVolume)}
        icon={ArrowUpRight}
        description="Gross allocation sum"
      />
      <SimpleKpiCard
        title="Locked & Committed"
        value={formatAED(lockedAmount)}
        icon={Lock}
        description="Active reservations & POs"
      />
      <SimpleKpiCard
        title="Consumed Expenditure"
        value={formatAED(consumedAmount)}
        icon={CheckCircle2}
        description="Invoiced and paid actuals"
      />
    </div>
  );
}
