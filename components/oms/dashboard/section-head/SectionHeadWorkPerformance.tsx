"use client";

import { useState } from "react";

import { Card } from "@/components/ui/card";

import {
  SECTION_HEAD_PERFORMANCE,
  type PerformancePeriod,
  type SectionHeadPerformanceDay,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

import styles from "./SectionHeadDashboard.module.css";

const APPROVED_COLOR = "#343b62";
const OUTSTANDING_COLOR = "#dfe5ed";

const PERIODS: {
  value: PerformancePeriod;
  label: string;
}[] = [
  {
    value: "week",
    label: "This week",
  },
  {
    value: "last",
    label: "Last week",
  },
];

interface SectionHeadWorkPerformanceProps {
  data?: Record<
    PerformancePeriod,
    { dateRange: string; days: SectionHeadPerformanceDay[] }
  >;
}

export function SectionHeadWorkPerformance({
  data,
}: SectionHeadWorkPerformanceProps = {}) {
  const [period, setPeriod] =
    useState<PerformancePeriod>("week");

  const performance = (data ?? SECTION_HEAD_PERFORMANCE)[period];

  const days = performance.days;

  const submitted = days.reduce(
    (total, day) => total + day.submitted,
    0,
  );

  const approved = days.reduce(
    (total, day) => total + day.approved,
    0,
  );

  const outstanding = Math.max(
    0,
    submitted - approved,
  );

  const maxValue = Math.max(
    5,
    Math.ceil(
      Math.max(
        0,
        ...days.map((day) => day.submitted),
      ) / 5,
    ) * 5,
  );

  const axisValues = Array.from(
    { length: 5 },
    (_, index) =>
      (maxValue / 4) * (4 - index),
  );

  const statistics = [
    {
      label: "Submitted",
      value: submitted,
    },
    {
      label: "Approved",
      value: approved,
    },
    {
      label: "Not yet approved",
      value: outstanding,
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className="min-w-0 gap-4 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* HEADER AND PERIOD SELECTOR */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-sm font-semibold tracking-tight">
            Team Work Performance
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Daily work review snapshots · {performance.dateRange}
          </p>

        </div>

        <div
          role="group"
          aria-label="Work performance period"
          className="flex items-center gap-1 rounded-lg border border-border/70 bg-muted/30 p-0.5"
        >

          {PERIODS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={period === item.value}
              onClick={() => setPeriod(item.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                period === item.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}

        </div>

      </div>

      {/* SUMMARY */}

      <div
        key={`summary-${period}`}
        className={`${styles.tabContent} grid grid-cols-3 border-b border-border/70 pb-3`}
      >

        {statistics.map((statistic, index) => (
          <div
            key={statistic.label}
            className={`flex min-w-0 flex-col gap-1.5 ${
              index > 0
                ? "border-l border-border/70 px-4"
                : "pr-4"
            }`}
          >

            <span className="text-xs font-medium text-muted-foreground">
              {statistic.label}
            </span>

            <span className="text-2xl font-semibold leading-none tracking-tight text-foreground tabular-nums">
              {statistic.value}
            </span>

          </div>
        ))}

      </div>

      {/* WEEKLY BAR CHART */}

      <div className="min-w-0 overflow-x-auto">

        <div
          key={period}
          className="relative min-w-[280px]"
          role="img"
          aria-label={`${performance.dateRange}. ${submitted} reports submitted, ${approved} approved and ${outstanding} not yet approved in daily snapshots.`}
        >

          <div className="relative ml-8 h-[140px]">

            {/* GRID LINES */}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col justify-between"
            >

              {axisValues.map((value) => (
                <div
                  key={value}
                  className="relative w-full border-t border-dashed border-border/70"
                >

                  <span className="absolute -left-8 top-0 w-6 -translate-y-1/2 text-right text-[10px] text-muted-foreground tabular-nums">
                    {Number.isInteger(value)
                      ? value
                      : value.toFixed(1)}
                  </span>

                </div>
              ))}

            </div>

            {/* BARS */}

            <div
              className="relative grid h-full items-end"
              style={{
                gridTemplateColumns:
                  `repeat(${Math.max(
                    days.length,
                    1,
                  )}, minmax(0, 1fr))`,
              }}
            >

              {days.map((day, index) => {
                const approvedPercentage =
                  day.submitted > 0
                    ? Math.min(
                        100,
                        (day.approved /
                          day.submitted) * 100,
                      )
                    : 0;

                return (
                  <div
                    key={day.date}
                    className="flex h-full min-w-0 items-end justify-center"
                  >

                    <div
                      title={`${day.date}: ${day.submitted} submitted, ${day.approved} approved, ${day.submitted - day.approved} not yet approved`}
                      className={`${styles.bar} relative flex w-8 items-end rounded-t-md sm:w-10`}
                      style={{
                        height: `${(day.submitted / maxValue) * 100}%`,
                        backgroundColor:
                          OUTSTANDING_COLOR,
                        animationDelay: `${index * 55}ms`,
                      }}
                    >

                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-medium text-muted-foreground tabular-nums">
                        {day.submitted}
                      </span>

                      {day.approved > 0 && (
                        <div
                          className="flex w-full items-center justify-center rounded-t-md"
                          style={{
                            height: `${approvedPercentage}%`,
                            backgroundColor:
                              APPROVED_COLOR,
                          }}
                        >

                          {day.approved >= 3 && (
                            <span className="text-[11px] font-medium text-white tabular-nums">
                              {day.approved}
                            </span>
                          )}

                        </div>
                      )}

                    </div>

                  </div>
                );
              })}

            </div>

          </div>

          {/* DAY LABELS */}

          <div
            className="ml-8 grid pt-2"
            style={{
              gridTemplateColumns:
                `repeat(${Math.max(
                  days.length,
                  1,
                )}, minmax(0, 1fr))`,
            }}
          >

            {days.map((day) => (
              <span
                key={day.date}
                className="text-center text-[11px] font-medium text-muted-foreground"
              >
                {day.day}
              </span>
            ))}

          </div>

        </div>

      </div>

      {/* CHART LEGEND */}

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">

        <div className="flex items-center gap-1.5">

          <span
            className="size-2.5 rounded-sm"
            style={{
              backgroundColor: APPROVED_COLOR,
            }}
          />

          <span className="text-[11px] text-muted-foreground">
            Approved
          </span>

        </div>

        <div className="flex items-center gap-1.5">

          <span
            className="size-2.5 rounded-sm"
            style={{
              backgroundColor: OUTSTANDING_COLOR,
            }}
          />

          <span className="text-[11px] text-muted-foreground">
            Not yet approved
          </span>

        </div>

      </div>

    </Card>
  );
}