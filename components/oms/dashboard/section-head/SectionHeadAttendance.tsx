"use client";

import {
  CalendarDays,
  CircleCheck,
  Clock,
  CalendarOff,
  UserMinus,
} from "lucide-react";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

interface SectionHeadAttendanceProps {
  present: number;
  late: number;
  onLeave: number;
  absent: number;
  approvedWork: number;
  totalEmployees: number;
  shortHours: number;
}

export function SectionHeadAttendance({
  present,
  late,
  onLeave,
  absent,
  approvedWork,
  totalEmployees,
  shortHours,
}: SectionHeadAttendanceProps) {
  const approvedPercentage =
    totalEmployees > 0
      ? Math.min(
          100,
          Math.round(
            (approvedWork / totalEmployees) * 100,
          ),
        )
      : 0;

  const statistics = [
    {
      label: "Present",
      value: present,
      icon: CircleCheck,
      color: "text-emerald-600",
    },
    {
      label: "Late",
      value: late,
      icon: Clock,
      color: "text-amber-600",
    },
    {
      label: "On Leave",
      value: onLeave,
      icon: CalendarOff,
      color: "text-blue-600",
    },
    {
      label: "Absent",
      value: absent,
      icon: UserMinus,
      color: "text-red-600",
    },
  ];

  return (
    <WidgetShell
      title="Outsource Workforce Today"
      minHeight={0}
      className="h-full gap-2 rounded-xl"
      headerActions={
        <CalendarDays className="size-4 text-muted-foreground" />
      }
    >
      <div className="flex h-full flex-col gap-3">

        {/* ATTENDANCE STATISTICS */}

        <div className="grid grid-cols-2 gap-2.5">
          {statistics.map((statistic) => (
            <div
              key={statistic.label}
              className="flex flex-col gap-2 rounded-lg border border-border/50 bg-muted/25 p-3"
            >
              <div className="flex items-center justify-between">

                <span
                  className={`text-2xl font-semibold leading-none tabular-nums ${statistic.color}`}
                >
                  {statistic.value}
                </span>

                <statistic.icon
                  className={`size-4 ${statistic.color}`}
                />

              </div>

              <span className="text-xs font-medium text-muted-foreground">
                {statistic.label}
              </span>
            </div>
          ))}
        </div>

        {/* DAILY WORK APPROVAL PROGRESS */}

        <div className="flex flex-col gap-2 border-t border-border/60 pt-3">

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Daily work approved
            </span>

            <span className="text-xs font-semibold tabular-nums">
              {approvedWork} / {totalEmployees}
            </span>
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Daily work approval progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={approvedPercentage}
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{
                width: `${approvedPercentage}%`,
              }}
            />
          </div>

          <p className="text-[11px] text-muted-foreground">
            {approvedPercentage}% of outsourced
            workforce reviewed and approved.
          </p>

        </div>

        {/* SHORT WORKING HOURS */}

        <div className="mt-auto flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2.5 dark:bg-amber-500/10">

          <div className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-amber-600" />

            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Employees with short hours
            </span>
          </div>

          <span className="text-lg font-semibold text-amber-700 tabular-nums dark:text-amber-400">
            {shortHours}
          </span>

        </div>

      </div>
    </WidgetShell>
  );
}