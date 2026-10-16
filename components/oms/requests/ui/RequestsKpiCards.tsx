"use client";

import type { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { Card } from "@/components/ui/card";
import { MagicCard } from "@/components/ui/magic-card";
import {
  ALL_MOCK_BUDGET_LINES,
  computeKpis,
} from "@/lib/requisition/mock-service";
import { cn } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";
import { DirhamPrice } from "dirham/react";
import {
  Banknote,
  CircleCheck,
  Layers,
  Users,
  type LucideIcon,
} from "lucide-react";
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
  id: LensType;
  title: string;
  count: React.ReactNode;
  caption?: React.ReactNode;
  Icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  className?: string;
  isActive?: boolean;
  onClick?: () => void;
  isMoney?: boolean
  color?: string
}

/**
 * Individual KPI card with refined tint square and lens toggle styling.
 */
export function RequestsKpiCard({
  title,
  count,
  Icon,
  iconColor,
  iconBg,
  className,
  isActive = false,
  onClick,
  isMoney = false,
  color = 'primary',
}: RequestsKpiCardProps) {


  const complementary = getComplementaryColor(color)

  return (
    <Card
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        className,
        "p-0 border-none! relative ",
        "hover:-translate-y-0.5 active:translate-y-0",
        `hover:shadow-2xl hover:!shadow-[#f05100]`
      )}
    >
      <MagicCard
        gradientColor={`${color}35`}
        gradientFrom={`${complementary}90`}
        gradientTo={`${color}90`}
        className="bg-card! group relative flex flex-row! justify-between text-left p-4.5 rounded-xl transition-all duration-200 cursor-pointer min-h-[80px] w-full"
      >
        <div className=" min-w-0 w-full">
          <span className="block text-[11px] mb-4 font-semibold uppercase tracking-wider whitespace-nowrap text-muted-foreground">
            {title}
          </span>

          <h2 className="block text-4xl font-medium tracking-tight text-foreground leading-none">
            {isMoney ? <DirhamPrice amount={count as number} className="text-4xl" notation="compact" /> : <span className="text-4xl font-medium">{count}</span>}
          </h2>
        </div>


        <div className="flex items-center justify-between w-full">
          {/* Icon in refined tint square */}


          {/* {isActive && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary text-primary-foreground shadow-2xs">
            Active Lens
          </span>
        )} */}
        </div>


      </MagicCard>

      <span
        className={cn(
          "size-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
          iconBg,
          iconColor,
          'absolute right-4 top-4'
        )}
      >
        <Icon aria-hidden="true" className="size-4.5" />
      </span>
    </Card >
  );
}

export interface RequestsKpiCardsProps {
  /**
   * Precomputed KPIs or pass requests to compute automatically.
   */
  kpis?: KpiData;
  /**
   * Requisitions list to compute KPIs from if kpis prop is not provided.
   */
  requests?: RequisitionDetail[];
  /**
   * Currently active lens filter id.
   */
  lens: LensType | null;
  /**
   * Callback when a KPI card lens is clicked/toggled.
   */
  onLensChange: (lens: LensType | null) => void;
  /**
   * Optional custom class for container.
   */
  className?: string;
}

/**
 * KPI Cards component for Requests, displaying:
 * 1. Requisitions
 * 2. Budget consumed
 * 3. Resources
 * 4. Average salary
 */
export function RequestsKpiCards({
  kpis: providedKpis,
  requests,
  lens,
  onLensChange,
  className,
}: RequestsKpiCardsProps) {
  const kpis = useMemo(() => {
    if (providedKpis) return providedKpis;
    if (requests) return computeKpis(requests, ALL_MOCK_BUDGET_LINES);
    return {
      requisitions: { count: 0, overBudget: 0 },
      budgetConsumed: { amount: 0, allocated: 0 },
      resources: { requested: 0, filled: 0 },
      averageSalary: { amount: 0 },
    };
  }, [providedKpis, requests]);

  const formattedConsumed = (kpis.budgetConsumed?.amount || 0) / 100;
  const rawAllocated = (kpis.budgetConsumed as any)?.requested ?? (kpis.budgetConsumed as any)?.allocated ?? 0;
  const formattedAllocated = rawAllocated / 100;
  const formattedSalary = (kpis.averageSalary?.amount || 0) / 100;

  const cards = [
    {
      id: "requisitions" as const,
      title: "Requisitions",
      count: kpis.requisitions?.count ?? 0,
      caption: kpis.requisitions?.overBudget != null ? `${kpis.requisitions.overBudget} over budget` : undefined,
      Icon: Layers,

      color: '#2b7fff',
      iconColor: "text-blue-500 dark:text-blue-400",
      iconBg: "bg-blue-500/20",

      className: "",
    },
    {
      id: "budget" as const,
      title: "Budget consumed",
      count: formattedConsumed,
      caption: formattedAllocated > 0 ? `of ${formattedAllocated.toLocaleString()} requested` : undefined,
      Icon: CircleCheck,

      color: '#fb64b6',
      iconColor: "text-pink-600 dark:text-pink-400",
      iconBg: "bg-pink-500/20",

      isMoney: true
    },
    {
      id: "resources" as const,
      title: "Resources",
      count: kpis.resources.requested,
      caption: `${kpis.resources.filled} filled`,
      Icon: Users,

      color: '#ffb900',
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-500/20",

    },
    {
      id: "salary" as const,
      title: "Average salary",
      count: formattedSalary,
      caption: "per month",
      Icon: Banknote,

      color: '#00d492',
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-500/20",

      className: "",
      isMoney: true
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className={className}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

              className={card.className}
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
