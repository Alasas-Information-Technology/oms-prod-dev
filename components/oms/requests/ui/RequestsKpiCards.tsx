"use client";

import type { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { MagicCard } from "@/components/ui/magic-card";
import { Icon as Iconify, type IconifyIcon } from "@iconify/react";

import { cn } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";
import { DirhamPrice } from "dirham/react";
import React, { useMemo } from "react";
import { div } from "three/src/nodes/math/OperatorNode.js";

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
    <div className="w-full md:flex-1 border-secondary-light dark:border-border/80 border-r max-sm:even:border-r-0 sm:last:border-r-0 border-b nth-3:border-b-0 nth-4:border-b-0 sm:border-b-0">
      {/* Top Row: Title on Left, Tinted Icon Badge on Top-Right */}
      <div className="flex items-start md:flex-col lg:flex-row md:items-stretch lg:items-center justify-between px-6 py-4 gap-2 lg:rounded-tl-2xl lg:rounded-bl-2xl m-0">
        <div className="flex flex-col gap-1.5 md:order-2 lg:order-1">
          <span className="text-accent-tint dark:text-muted-foreground block text-[8px] sm:text-[10px] lg:text-[11px] font-light uppercase tracking-wider leading-snug">
            {title}
          </span>
          {/* Middle Row: Large Value */}
          <span className="block text-xl sm:text-2xl md:text-3xl font-medium tracking-tight text-surface dark:text-foreground leading-none">
            {isMoney ? (
              <DirhamPrice amount={count as number} className="text-2xl xl:text-3xl" notation="compact" />
            ) : (
              <span className="flex gap-1 items-baseline text-2xl xl:text-3xl font-medium">
                {count}
                {caption && (
                  <div className="truncate text-xs text-slate-300/80 dark:text-muted-foreground mt-auto">
                    {caption}
                  </div>
                )}
              </span>
            )}
          </span>
          {/* Bottom Row: Caption */}

        </div>
        <span
          className={cn(
            "size-8 lg:size-10 hidden xl:flex rounded-md items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs bg-secondary-light/40 dark:bg-primary/10 dark:ring-1 dark:ring-primary/20 md:order-1 lg:order-2",

          )}
        >
          <Iconify icon={Icon} aria-hidden="true" className="size-5 lg:size-6 text-primary " />
        </span>
      </div>




    </div>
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
        Icon: 'solar:layers-linear',
        color: "#2b7fff",
        iconColor: "text-blue-500 dark:text-blue-400",
        iconBg: "bg-blue-500/20",
      },
      {
        id: "budget" as const,
        title: "Budget consumed",
        count: formattedConsumed,
        caption: formattedAllocated > 0 ? `of ${formattedAllocated.toLocaleString()} requested` : undefined,
        Icon: 'solar:wallet-linear',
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
        Icon: 'solar:users-group-two-rounded-linear',
        color: "#ffb900",
        iconColor: "text-amber-600 dark:text-amber-400",
        iconBg: "bg-amber-500/20",
      },
      {
        id: "salary" as const,
        title: "Average salary",
        count: formattedSalary,
        caption: "per month",
        Icon: 'solar:banknote-linear',
        color: "#00d492",
        iconColor: "text-emerald-600 dark:text-emerald-400",
        iconBg: "bg-emerald-500/20",
        isMoney: true,
      },
    ];
  }, [kpis]);

  return (
    <section aria-label="Key Performance Indicators" className={className}>
      <div className="w-full  grid grid-cols-2 sm:grid-cols-4!  max-md:snap-x max-md:overflow-x-auto max-md:overscroll-x-contain">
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
