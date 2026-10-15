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
}

/**
 * KpiCard Component — Executive summary card with 3D convex luminous gradient surface
 * matching the transaction page design aesthetics, optimized with a compact height.
 */
export function KpiCard({
  icon: Icon,
  label,
  amount,
  delta,
  isTotal = false,
  statusDotColor,
  currency = "AED",
  className,
  ...props
}: KpiCardProps) {
  const filsBigInt = toBigIntFils(amount);
  const abbreviatedText = formatAbbreviated(filsBigInt, {
    currency,
    showCurrency: true,
  });
  const exactFormattedText = `${currency} ${formatAmount(filsBigInt)}`;

  // Determine ambient glow color based on card role or status beacon
  const glowColor = React.useMemo(() => {
    if (isTotal) return "#0284c7"; // Sky/Primary
    if (statusDotColor?.includes("emerald")) return "#10b981"; // Emerald
    if (statusDotColor?.includes("amber")) return "#f59e0b"; // Amber
    if (statusDotColor?.includes("indigo") || statusDotColor?.includes("blue")) return "#6366f1"; // Indigo
    if (statusDotColor?.includes("rose") || statusDotColor?.includes("red")) return "#f43f5e"; // Rose
    return "#64748b"; // Slate
  }, [isTotal, statusDotColor]);

  return (
    <Card
      data-slot="budget-kpi-card"
      className={cn(
        "group relative overflow-hidden p-3.5 sm:p-4 rounded-xl flex flex-col justify-between select-text transition-all duration-200",
        // 3D Luminous White Convex Gradient matching Transaction page:
        isTotal
          ? "bg-gradient-to-b from-primary/10 via-card to-card border-primary/30 border-b-[3.5px] border-b-primary/50 shadow-[0_3px_8px_-2px_rgba(0,0,0,0.06),inset_0_1.5px_0_0_#ffffff]"
          : "bg-gradient-to-b from-white via-[#FCFCFE] to-[#F5F7FA] dark:from-[#161922] dark:via-[#13161C] dark:to-[#0F1117] border border-slate-200/90 border-b-[3.5px] border-b-slate-300 dark:border-border/80 dark:border-b-border shadow-[0_3px_8px_-2px_rgba(0,0,0,0.05),inset_0_1.5px_0_0_#ffffff]",
        "hover:-translate-y-0.5 hover:shadow-md",
        className
      )}
      {...props}
    >
      {/* 3D Top Edge Specular Catchlight */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent opacity-90 rounded-t-xl"
        aria-hidden="true"
      />

      {/* 3D Ambient Colored Glow */}
      <div
        className="pointer-events-none absolute -top-6 -right-6 size-24 rounded-full blur-2xl opacity-25 group-hover:opacity-45 transition-opacity duration-300"
        style={{ background: glowColor }}
        aria-hidden="true"
      />

      {/* Header: Label + Tactile Icon Badge + Beacon */}
      <div className="flex items-center justify-between gap-2 mb-1.5 z-10">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={cn(
              "size-6.5 sm:size-7 rounded-lg flex items-center justify-center shrink-0 border border-b-[2px] shadow-2xs",
              isTotal
                ? "bg-primary/20 text-primary border-primary/30 border-b-primary/50"
                : "bg-gradient-to-b from-white to-slate-100/90 text-foreground border-slate-200 border-b-slate-300 dark:bg-card dark:border-border"
            )}
          >
            <Icon className="size-3.5" />
          </div>
          <span className="text-[11px] font-bold text-muted-foreground truncate uppercase tracking-wider">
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

      {/* Body: Value + Delta row (compact rhythm) */}
      <div className="space-y-0.5 z-10">
        <div
          title={exactFormattedText}
          className={cn(
            "text-lg sm:text-xl font-bold tracking-tight font-display tabular-nums cursor-help leading-tight",
            isTotal ? "text-foreground font-extrabold" : "text-foreground"
          )}
        >
          {abbreviatedText}
        </div>

        {delta ? (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground leading-none pt-0.5">
            <span
              className={cn(
                "font-semibold",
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
            {delta.label && <span className="text-muted-foreground/80">{delta.label}</span>}
          </div>
        ) : (
          <div className="h-3.5" />
        )}
      </div>
    </Card>
  );
}
