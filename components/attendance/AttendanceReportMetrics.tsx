
"use client";

import { Clock3, Timer, TrendingUp } from "lucide-react";
import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";
import { durationLabel, type AttendanceRecord, getAttendanceStats } from "@/lib/attendance";

type Props = { records: AttendanceRecord[] };

export function AttendanceReportMetrics({ records }: Props) {
  const stats = getAttendanceStats(records);
  const cards = [
    { title: "Attendance Rate", value: `${stats.attendanceRate.toFixed(1)}%`, icon: TrendingUp, color: "#16a34a", iconBg: "bg-emerald-50", iconColor: "text-emerald-600" },
    { title: "Average Work Hours", value: durationLabel(stats.averageMinutes), icon: Clock3, color: "#2563eb", iconBg: "bg-blue-50", iconColor: "text-blue-600" },
    { title: "Overtime Hours", value: durationLabel(stats.overtime), icon: Timer, color: "#8b5cf6", iconBg: "bg-violet-50", iconColor: "text-violet-600" },
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
      {cards.map((card) => (
        <SimpleKpiCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
          color={card.color}
          iconBg={card.iconBg}
          iconColor={card.iconColor}
        />
      ))}
    </div>
  );
}
