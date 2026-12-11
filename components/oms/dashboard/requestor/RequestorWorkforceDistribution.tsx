"use client";

import Link from "next/link";

import { ChevronRight } from "lucide-react";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import styles from "./RequestorDashboard.module.css";

interface RequestorWorkforceDistributionProps {
  internalCount: number;
  outsourcedCount: number;
}

const INTERNAL_COLOR = "#282c52";
const OUTSOURCE_COLOR = "#9ba9c1";

export function RequestorWorkforceDistribution({
  internalCount,
  outsourcedCount,
}: RequestorWorkforceDistributionProps) {
  const total = internalCount + outsourcedCount;

  const internalRatio = total
    ? (internalCount / total) * 100
    : 0;

  const outsourcedRatio = total
    ? (outsourcedCount / total) * 100
    : 0;

  const internalPercent = Math.round(
    internalRatio,
  );

  const outsourcedPercent = total
    ? 100 - internalPercent
    : 0;

  const workforce = [
    {
      label: "Internal Workforce",
      value: internalCount,
      percentage: internalPercent,
      color: INTERNAL_COLOR,
      href: "/app/employees",
    },
    {
      label: "Outsource Workforce",
      value: outsourcedCount,
      percentage: outsourcedPercent,
      color: OUTSOURCE_COLOR,
      href: "/app/work-reports",
    },
  ];

  return (
    <WidgetShell
      title="Workforce Distribution"
      minHeight={0}
      className="h-full gap-3 rounded-lg border-border/70 shadow-none"
    >
      <div className="flex h-full flex-col gap-3">

        {/* WORKFORCE CHART */}

        <div className="flex flex-1 items-center justify-center py-1">

          <svg
            viewBox="0 0 180 140"
            className={`${styles.chart} h-[150px] w-full max-w-[230px]`}
            role="img"
            aria-label={`${total} employees. ${internalCount} internal and ${outsourcedCount} outsourced.`}
          >
            <circle
              cx="90"
              cy="70"
              r="49"
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              className="text-muted"
            />

            {/* INTERNAL */}

            {internalCount > 0 && (
              <circle
                cx="90"
                cy="70"
                r="49"
                pathLength="100"
                fill="none"
                stroke={INTERNAL_COLOR}
                strokeWidth="12"
                strokeDasharray={`${internalRatio} 100`}
                transform="rotate(-90 90 70)"
              />
            )}

            {/* OUTSOURCED */}

            {outsourcedCount > 0 && (
              <circle
                cx="90"
                cy="70"
                r="49"
                pathLength="100"
                fill="none"
                stroke={OUTSOURCE_COLOR}
                strokeWidth="12"
                strokeDasharray={`${outsourcedRatio} 100`}
                strokeDashoffset={-internalRatio}
                transform="rotate(-90 90 70)"
              />
            )}

            <text
              x="90"
              y="67"
              textAnchor="middle"
              className="fill-foreground text-[28px] font-semibold tabular-nums"
            >
              {total}
            </text>

            <text
              x="90"
              y="83"
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              Total workforce
            </text>
          </svg>

        </div>

        {/* WORKFORCE BREAKDOWN */}

        <div className="divide-y divide-border/70 border-t border-border/70">

          {workforce.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group flex items-center gap-3 px-1 py-3 transition-colors duration-150 hover:bg-muted/30"
            >
              <span
                className="size-2.5 shrink-0 rounded-sm"
                style={{
                  backgroundColor: item.color,
                }}
              />

              <span className="min-w-0 flex-1 text-xs font-medium">
                {item.label}
              </span>

              <span className="text-[11px] text-muted-foreground tabular-nums">
                {item.percentage}%
              </span>

              <span className="min-w-7 text-right text-sm font-semibold tabular-nums">
                {item.value}
              </span>

              <ChevronRight
                className="size-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
          ))}

        </div>

      </div>
    </WidgetShell>
  );
}