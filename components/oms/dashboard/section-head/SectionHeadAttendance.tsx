"use client";

import {
  CalendarDays,
  Clock,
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
  shortHours,
}: SectionHeadAttendanceProps) {
  const total =
    present + late + onLeave + absent;

  const totalPresent = present + late;

  const attendancePercentage =
    total > 0
      ? Math.round(
          (totalPresent / total) * 100,
        )
      : 0;

  const statistics = [
    {
      label: "On time",
      value: present,
      color: "#438b72",
    },
    {
      label: "Late",
      value: late,
      color: "#d6a34d",
    },
    {
      label: "On Leave",
      value: onLeave,
      color: "#9ba9c1",
    },
    {
      label: "Absent",
      value: absent,
      color: "#c66c6c",
    },
  ];

  let offset = 0;

  const segments = statistics.map(
    (statistic) => {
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
    },
  );

  return (
    <Card
      surface="default"
      padding="sm"
      className="h-full min-w-0 gap-3 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* HEADER */}

      <div className="flex items-start justify-between gap-3">

        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Attendance Today
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Outsourced workforce
          </p>
        </div>

        <CalendarDays
          className="size-4 text-muted-foreground"
          aria-hidden="true"
        />

      </div>

      {/* ATTENDANCE GAUGE */}

      <div className="flex flex-1 items-center justify-center">

        <svg
          viewBox="0 0 240 120"
          className={`${styles.gauge} h-[125px] w-full max-w-[280px]`}
          role="img"
          aria-label={`${attendancePercentage}% attendance. ${totalPresent} of ${total} employees present. ${present} on time, ${late} late, ${onLeave} on leave and ${absent} absent.`}
        >

          <path
            d="M25 104 A95 95 0 0 1 215 104"
            fill="none"
            stroke="currentColor"
            strokeWidth="17"
            pathLength="100"
            className="text-muted"
          />

          {segments
            .filter(
              (segment) => segment.value > 0,
            )
            .map((segment) => (
              <path
                key={segment.label}
                d="M25 104 A95 95 0 0 1 215 104"
                fill="none"
                stroke={segment.color}
                strokeWidth="17"
                pathLength="100"
                strokeDasharray={`${Math.max(
                  0,
                  segment.percentage -
                    Math.min(
                      0.65,
                      segment.percentage * 0.15,
                    ),
                )} 100`}
                strokeDashoffset={
                  -segment.offset
                }
              >
                <title>
                  {segment.label}: {segment.value}
                </title>
              </path>
            ))}

          <text
            x="120"
            y="79"
            textAnchor="middle"
            className="fill-foreground text-[32px] font-semibold tabular-nums"
          >
            {attendancePercentage}%
          </text>

          <text
            x="120"
            y="98"
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            {totalPresent} of {total} present
          </text>

        </svg>

      </div>

      {/* ATTENDANCE BREAKDOWN */}

      <div className="grid grid-cols-2 gap-x-5 gap-y-3">

        {statistics.map((statistic) => (
          <div
            key={statistic.label}
            className="flex items-center gap-2"
          >

            <span
              className="size-2 shrink-0 rounded-full"
              style={{
                backgroundColor: statistic.color,
              }}
            />

            <span className="min-w-0 flex-1 text-xs text-muted-foreground">
              {statistic.label}
            </span>

            <span className="text-sm font-semibold text-foreground tabular-nums">
              {statistic.value}
            </span>

          </div>
        ))}

      </div>

      {/* SHORT WORKING HOURS */}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-3">

        <div className="flex items-center gap-2">

          <Clock
            className="size-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />

          <span className="text-xs font-medium text-muted-foreground">
            Short working hours
          </span>

        </div>

        <span
          className={`text-lg font-semibold tabular-nums ${
            shortHours > 0
              ? "text-amber-700 dark:text-amber-400"
              : "text-foreground"
          }`}
        >
          {shortHours}
        </span>

      </div>

    </Card>
  );
}