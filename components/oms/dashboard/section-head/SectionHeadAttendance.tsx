"use client";

import {
  UserCheck,
  Clock,
  CalendarDays,
  UserX,
} from "lucide-react";

import { Card } from "@/components/ui/card";

import styles from "./SectionHeadDashboard.module.css";

interface SectionHeadAttendanceProps {
  present: number;
  late: number;
  onLeave: number;
  absent: number;
  shortHours: number;
}

export function SectionHeadAttendance({
  present,
  late,
  onLeave,
  absent,
}: SectionHeadAttendanceProps) {
  const total = present + late + onLeave + absent;

  const statistics = [
    {
      label: "Present",
      value: present,
      color: "#83c5b4",
      icon: UserCheck,
      cardClass:
        "border-emerald-100 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20",
      textClass:
        "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Late",
      value: late,
      color: "#d6a34d",
      icon: Clock,
      cardClass:
        "border-amber-100 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20",
      textClass:
        "text-amber-700 dark:text-amber-400",
    },
    {
      label: "On Leave",
      value: onLeave,
      color: "#9ba9c1",
      icon: CalendarDays,
      cardClass:
        "border-blue-100 bg-blue-50/70 dark:border-blue-900/40 dark:bg-blue-950/20",
      textClass:
        "text-blue-700 dark:text-blue-400",
    },
    {
      label: "Absent",
      value: absent,
      color: "#c66c6c",
      icon: UserX,
      cardClass:
        "border-red-100 bg-red-50/70 dark:border-red-900/40 dark:bg-red-950/20",
      textClass:
        "text-red-700 dark:text-red-400",
    },
  ];

  let offset = 0;

  const segments = statistics.map((statistic) => {
    const percentage =
      total > 0
        ? (statistic.value / total) * 100
        : 0;

    const segment = {
      ...statistic,
      percentage,
      offset,
    };

    offset += percentage;

    return segment;
  });

  return (
    <Card
      surface="default"
      padding="sm"
      className="w-full min-w-0 gap-3 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-2">

        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Attendance Today
        </h2>

        <span className="text-[11px] text-muted-foreground">
          Outsourced workforce
        </span>

      </div>

      {/* ATTENDANCE CONTENT */}

      <div className="flex min-w-0 flex-col items-center gap-3 sm:flex-row sm:gap-4">

        {/* DONUT CHART */}

        <div className="flex w-[100px] shrink-0 items-center justify-center sm:w-[110px]">

          <svg
            viewBox="0 0 120 120"
            className={`${styles.gauge} block h-auto w-full`}
            role="img"
            aria-label={`${total} employees: ${present} present on time, ${late} late, ${onLeave} on leave and ${absent} absent.`}
          >

            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              className="text-muted"
            />

            {segments
              .filter((segment) => segment.value > 0)
              .map((segment) => (
                <circle
                  key={segment.label}
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="12"
                  pathLength="100"
                  strokeDasharray={`${segment.percentage} 100`}
                  strokeDashoffset={-segment.offset}
                  transform="rotate(-90 60 60)"
                >
                  <title>
                    {segment.label}: {segment.value}
                  </title>
                </circle>
              ))}

            <text
              x="60"
              y="59"
              textAnchor="middle"
              className="fill-foreground text-[27px] font-semibold tabular-nums"
            >
              {total}
            </text>

            <text
              x="60"
              y="74"
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              Employees
            </text>

          </svg>

        </div>

        {/* ATTENDANCE STATISTIC CARDS */}

        <div className="grid w-full min-w-0 flex-1 grid-cols-2 gap-2 xl:grid-cols-4">

          {statistics.map((statistic) => {
            const Icon = statistic.icon;

            return (
              <div
                key={statistic.label}
                className={`flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-3 transition-colors duration-200 ${statistic.cardClass}`}
              >

                <Icon
                  strokeWidth={1.8}
                  className={`size-4 ${statistic.textClass}`}
                  aria-hidden="true"
                />

                <span
                  className={`text-2xl font-semibold leading-none tabular-nums ${statistic.textClass}`}
                >
                  {statistic.value}
                </span>

                <span
                  className={`text-center text-[11px] font-medium ${statistic.textClass}`}
                >
                  {statistic.label}
                </span>

              </div>
            );
          })}

        </div>

      </div>

    </Card>
  );
}