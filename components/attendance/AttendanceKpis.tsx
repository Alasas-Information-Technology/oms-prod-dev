
"use client";

import { CalendarCheck2, CalendarX2, Clock3, Coffee, Timer } from "lucide-react";
import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";
import { durationLabel, type AttendanceRecord, getAttendanceStats } from "@/lib/attendance";

type Props = { records: AttendanceRecord[]; active: string; onSelect: (filter: string) => void };

export function AttendanceKpis({ records, active, onSelect }: Props) {
  const stats = getAttendanceStats(records);

  const cards = [
    { key: "present", title: "Present Days", value: stats.present, icon: CalendarCheck2, color: "#16a34a", iconColor: "text-emerald-600", iconBg: "bg-emerald-50" },
    { key: "absent", title: "Absent Days", value: stats.absent, icon: CalendarX2, color: "#ef4444", iconColor: "text-rose-600", iconBg: "bg-rose-50" },
    { key: "late", title: "Late Arrivals", value: stats.late, icon: Clock3, color: "#f59e0b", iconColor: "text-amber-600", iconBg: "bg-amber-50" },
    { key: "leave", title: "On Leave", value: stats.leave, icon: Coffee, color: "#8b5cf6", iconColor: "text-violet-600", iconBg: "bg-violet-50" },
    { key: "hours", title: "Total Hours", value: durationLabel(stats.minutes), icon: Timer, color: "#2563eb", iconColor: "text-blue-600", iconBg: "bg-blue-50" },
  ] as const;

  return (
    <section className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-5" aria-label="Monthly attendance summary">
      {cards.map((card) => (
        <SimpleKpiCard
          key={card.key}
          title={card.title}
          value={card.value}
          icon={card.icon}
          color={card.color}
          iconColor={card.iconColor}
          iconBg={card.iconBg}
          isActive={active === card.key}
          onClick={() => onSelect(card.key)}
        />
      ))}
    </section>
  );
}
