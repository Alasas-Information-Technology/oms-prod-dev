"use client";

import type { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { MagicCard } from "@/components/ui/magic-card";
import { Icon as Iconify } from "@iconify/react";

import { cn } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";
import { DirhamPrice } from "dirham/react";
import React, { useMemo } from "react";

export type LensType = "requisitions" | "budget" | "resources" | "salary";

export interface KpiData {
  requisitions: {
    count: number;
    overBudget: number | null;
  };
  budgetConsumed: {
    amount: number;
    allocated?: number;
    requested?: number;
  };
  resources: {
    requested: number;
    filled: number;
  };
  averageSalary: {
    amount: number;
    per?: string;
  };
}

export interface RequestsKpiCardProps {
  id?: LensType;
  title: string;
  count: React.ReactNode;
  caption?: React.ReactNode;
  Icon: string;
  iconColor: string;
  iconBg: string;
  className?: string;
  isActive?: boolean;
  onClick?: () => void;
  isMoney?: boolean;
  color?: string;
}

/**
 * Individual KPI card with refined tint square and lens toggle styling.
 */
export function RequestsKpiCard({
  title,
  count,
  caption,
  Icon,
  iconColor,
  iconBg,
  className,
  isActive = false,
  onClick,
  isMoney = false,
  color = "#262C50",
}: RequestsKpiCardProps) {
  const complementary = getComplementaryColor(color);

  return (
    <MagicCard
      gradientColor={`${color}35`}
      gradientFrom={`${complementary}90`}
      gradientTo={`${color}90`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? isActive : undefined}
      onKeyDown={event => {
        if (onClick && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "group relative flex flex-col justify-between text-left p-3 sm:p-4.5 rounded-lg border border-border/80 transition-all duration-200 min-h-[105px] w-full select-none",
        "bg-card hover:-translate-y-0.5 active:translate-y-0 hover:shadow-md",
        isActive && "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary",
        onClick && "cursor-pointer",
        className
      )}
    >
      {/* Top Row: Title on Left, Tinted Icon Badge on Top-Right */}
      <div className="flex items-start justify-between gap-2 w-full">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-snug">
          {title}
        </span>
        <span
          className={cn(
            "size-6 sm:size-8 rounded-md flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs",
            iconBg,
            iconColor
          )}
        >
          <Iconify icon={Icon} aria-hidden="true" className="size-3.5 sm:size-4.5" />
        </span>
      </div>

      {/* Middle Row: Large Value */}
      <div className="mt-2.5 mb-1">
        <h2 className="block text-3xl sm:text-4xl font-medium tracking-tight text-foreground leading-none">
          {isMoney ? (
            <DirhamPrice amount={count as number} className="text-3xl sm:text-4xl" notation="compact" />
          ) : (
            <span className="text-3xl sm:text-4xl font-medium">{count}</span>
          )}
        </h2>
      </div>

      {/* Bottom Row: Caption */}
      {caption && (
        <div className="truncate text-xs text-muted-foreground mt-auto">
          {caption}
        </div>
      )}
    </MagicCard>
  );
}

export interface RequestsKpiCardsProps {
  kpis?: KpiData;
  requests?: RequisitionDetail[];
  lens: LensType | null;
  onLensChange: (lens: LensType | null) => void;
  className?: string;
}

const DEFAULT_KPIS: KpiData = {
  requisitions: { count: 0, overBudget: null },
  budgetConsumed: { amount: 0, requested: 0 },
  resources: { requested: 0, filled: 0 },
  averageSalary: { amount: 0, per: "MONTH" },
};

/**
 * KPI Cards component for Requests, displaying:
 * 1. Requisitions
 * 2. Budget consumed
 * 3. Resources
 * 4. Average salary
 */
export function RequestsKpiCards({
  kpis = DEFAULT_KPIS,
  lens,
  onLensChange,
  className,
}: RequestsKpiCardsProps) {
  const cards = useMemo(() => {
    const formattedConsumed = (kpis.budgetConsumed?.amount || 0) / 100;
    const rawAllocated = kpis.budgetConsumed?.requested ?? kpis.budgetConsumed?.allocated ?? 0;
    const formattedAllocated = rawAllocated / 100;
    const formattedSalary = (kpis.averageSalary?.amount || 0) / 100;

    return [
      {
        id: "requisitions" as const,
        title: "Requisitions",
        count: kpis.requisitions?.count ?? 0,
        caption: kpis.requisitions?.overBudget != null ? `${kpis.requisitions.overBudget} over budget` : undefined,
        Icon: 'solar:layers-bold-duotone',
        color: "#2b7fff",
        iconColor: "text-blue-500 dark:text-blue-400",
        iconBg: "bg-blue-500/20",
      },
      {
        id: "budget" as const,
        title: "Budget consumed",
        count: formattedConsumed,
        caption: formattedAllocated > 0 ? `of ${formattedAllocated.toLocaleString()} requested` : undefined,
        Icon: 'solar:check-circle-bold-duotone',
        color: "#fb64b6",
        iconColor: "text-pink-600 dark:text-pink-400",
        iconBg: "bg-pink-500/20",
        isMoney: true,
      },
      {
        id: "resources" as const,
        title: "Resources",
        count: kpis.resources?.requested ?? 0,
        caption: `${kpis.resources?.filled ?? 0} filled`,
        Icon: 'solar:users-group-two-rounded-bold-duotone',
        color: "#ffb900",
        iconColor: "text-amber-600 dark:text-amber-400",
        iconBg: "bg-amber-500/20",
      },
      {
        id: "salary" as const,
        title: "Average salary",
        count: formattedSalary,
        caption: "per month",
        Icon: 'solar:banknote-bold-duotone',
        color: "#00d492",
        iconColor: "text-emerald-600 dark:text-emerald-400",
        iconBg: "bg-emerald-500/20",
        isMoney: true,
      },
    ];
  }, [kpis]);

  return (
    <section aria-label="Key Performance Indicators" className={className}>
      <div role="group" aria-label="Request totals" tabIndex={0} className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4 max-md:auto-cols-[minmax(9.5rem,43%)] max-md:grid-flow-col max-md:grid-cols-none max-md:snap-x max-md:overflow-x-auto max-md:overscroll-x-contain max-md:pb-1 max-md:[&>*]:snap-start">
        {cards.map((card) => {
          const isLensActive = lens === card.id;
          return (
            <RequestsKpiCard
              key={card.id}
              id={card.id}
              title={card.title}
              count={card.count}
              caption={card.caption}
              Icon={card.Icon}
              iconColor={card.iconColor}
              iconBg={card.iconBg}
              color={card.color}
              isActive={isLensActive}
              onClick={() => onLensChange(isLensActive ? null : card.id)}
              isMoney={card.isMoney}
            />
          );
        })}
      </div>
    </section>
  );
}
