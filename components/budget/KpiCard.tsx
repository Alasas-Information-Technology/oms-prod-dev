import * as React from "react";
import { LucideIcon } from "lucide-react";
import { formatAmount, formatAbbreviated, MinorUnitInput, toBigIntFils } from "@/lib/money";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface KpiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Icon component to display in the card header */
  icon: LucideIcon;
  /** Label describing the KPI metric */
  label: string;
  /** Amount in minor units (fils) */
  amount: MinorUnitInput;
  /** Optional comparative delta information against previous period */
  delta?: {
    valueFils?: MinorUnitInput;
    percent?: number | string;
    isPositive?: boolean;
    label?: string;
  };
  /** Whether this card represents the master Total figure (visually distinct) */
  isTotal?: boolean;
  /** Custom status beacon dot color */
  statusDotColor?: string;
  /** Currency abbreviation prefix (default "AED") */
  currency?: string;
  /** Compact sizing mode */
  compact?: boolean;
}

/**
 * KpiCard Component — Executive summary card for Budget Control Center.
 *
 * Rules:
 * - Abbreviates amounts (e.g. "AED 24.80M").
 * - Displays exact value in hover tooltip.
 * - Tabular numbers with crisp typography.
 * - Total card is visually distinct from the 4 additive breakdown cards.
 */
export function KpiCard({
  icon: Icon,
  label,
  amount,
  delta,
  isTotal = false,
  statusDotColor,
  currency = "AED",
  compact = true,
  className,
  ...props
}: KpiCardProps) {
  const filsBigInt = toBigIntFils(amount);
  const abbreviatedText = formatAbbreviated(filsBigInt, {
    currency,
    showCurrency: true,
  });
  const exactFormattedText = `${currency} ${formatAmount(filsBigInt)}`;

  return (
    <Card
      data-slot="budget-kpi-card"
      className={cn(
        "relative overflow-hidden rounded-lg border transition-all duration-200",
        compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4",
        isTotal
          ? "border-primary/30 bg-primary/5 shadow-xs hover:shadow-sm"
          : "border-border/60 bg-card/80 backdrop-blur-xs shadow-xs hover:shadow-sm hover:border-border/90",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-1.5 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className={cn(
              "rounded-md flex items-center justify-center shrink-0",
              compact ? "size-5.5" : "size-6.5",
              isTotal
                ? "bg-primary/20 text-primary"
                : "bg-muted/80 text-muted-foreground"
            )}
          >
            <Icon className={compact ? "size-3" : "size-3.5"} />
          </div>
          <span className="text-[10px] font-semibold text-muted-foreground truncate uppercase tracking-wider">
            {label}
          </span>
        </div>

        {statusDotColor && (
          <span
            className={cn("size-2 rounded-full shrink-0 shadow-2xs", statusDotColor)}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex items-baseline justify-between gap-1 mt-0.5">
        <div
          title={exactFormattedText}
          className={cn(
            "font-semibold tracking-tight tabular-nums cursor-help truncate",
            compact ? "text-sm sm:text-base" : "text-lg sm:text-xl",
            isTotal ? "text-foreground font-bold" : "text-foreground"
          )}
        >
          {abbreviatedText}
        </div>

        {delta && (
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground shrink-0">
            <span
              className={cn(
                "font-medium",
                delta.isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              )}
            >
              {delta.isPositive ? "+" : ""}
              {delta.percent !== undefined
                ? typeof delta.percent === "number"
                  ? `${delta.percent.toFixed(1)}%`
                  : delta.percent
                : delta.valueFils !== undefined
                ? formatAbbreviated(delta.valueFils, { showCurrency: true })
                : ""}
            </span>
            {delta.label && <span className="text-muted-foreground/70 hidden xl:inline">{delta.label}</span>}
          </div>
        )}
      </div>
    </Card>
  );
}

