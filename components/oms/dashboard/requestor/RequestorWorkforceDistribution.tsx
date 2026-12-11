"use client";

import Link from "next/link";

import { ChevronRight } from "lucide-react";

import { Card } from "@/components/ui/card";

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
    <Card
      surface="default"
      padding="sm"
      className="h-full min-w-0 gap-3 rounded-lg bg-card border-border/70 shadow-none hover:shadow-none"
    >

      {/* HEADER */}

      <div className="flex h-9 shrink-0 items-center border-b border-border/70">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Workforce Distribution
        </h2>
      </div>

      {/* COMPACT HORIZONTAL LAYOUT */}

      <div className="grid min-w-0 grid-cols-[100px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-5">

        {/* DONUT CHART */}

        <div className="flex items-center justify-center">

          <svg
            viewBox="0 0 120 120"
            className={`${styles.chart} h-[110px] w-full max-w-[120px]`}
            role="img"
            aria-label={`${total} employees. ${internalCount} internal and ${outsourcedCount} outsourced.`}
          >

            <circle
              cx="60"
              cy="60"
              r="49"
              fill="none"
              stroke="currentColor"
              strokeWidth="11"
              className="text-muted"
            />

            {internalCount > 0 && (
              <circle
                cx="60"
                cy="60"
                r="49"
                pathLength="100"
                fill="none"
                stroke={INTERNAL_COLOR}
                strokeWidth="11"
                strokeDasharray={`${internalRatio} 100`}
                transform="rotate(-90 60 60)"
              />
            )}

            {outsourcedCount > 0 && (
              <circle
                cx="60"
                cy="60"
                r="49"
                pathLength="100"
                fill="none"
                stroke={OUTSOURCE_COLOR}
                strokeWidth="11"
                strokeDasharray={`${outsourcedRatio} 100`}
                strokeDashoffset={-internalRatio}
                transform="rotate(-90 60 60)"
              />
            )}

            <text
              x="60"
              y="59"
              textAnchor="middle"
              className="fill-foreground text-[28px] font-semibold tabular-nums"
            >
              {total}
            </text>

            <text
              x="60"
              y="75"
              textAnchor="middle"
              className="fill-muted-foreground text-[9px]"
            >
              Total workforce
            </text>

          </svg>

        </div>

        {/* WORKFORCE BREAKDOWN */}

        <div className="min-w-0 divide-y divide-border/70">

          {workforce.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="group flex min-h-12 min-w-0 items-center gap-2 rounded-sm px-1 py-2 transition-colors duration-150 hover:bg-muted/30"
            >

              <span
                className="size-2.5 shrink-0 rounded-sm"
                style={{
                  backgroundColor: item.color,
                }}
              />

              <div className="min-w-0 flex-1">

                <p className="text-xs font-medium text-foreground">
                  {item.label}
                </p>

                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {item.percentage}% of workforce
                </p>

              </div>

              <span className="shrink-0 text-lg font-semibold tabular-nums">
                {item.value}
              </span>

              <ChevronRight
                className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5"
              />

            </Link>
          ))}

        </div>

      </div>

    </Card>
  );
}