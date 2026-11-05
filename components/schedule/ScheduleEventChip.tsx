
"use client";

import type * as React from "react";
import { CalendarDays, Clock3, GraduationCap, UsersRound } from "lucide-react";
import { SCHEDULE_CATEGORIES, timeLabel, type ScheduleEvent } from "@/lib/schedule";

type Props = {
  event: ScheduleEvent;
  variant?: "timed" | "month";
  selected?: boolean;
  onClick: (event: ScheduleEvent) => void;
  style?: React.CSSProperties;
};

const iconMap = { shift: CalendarDays, meeting: UsersRound, training: GraduationCap, company: Clock3 };

export function ScheduleEventChip({ event, variant = "timed", selected, onClick, style }: Props) {
  const color = SCHEDULE_CATEGORIES.find((category) => category.value === event.category)!;
  const Icon = iconMap[event.category];
  if (variant === "month") {
    return (
      <button type="button" onClick={(e) => { e.stopPropagation(); onClick(event); }} title={`${event.title}: ${timeLabel(event.startTime)}`} className={`flex w-full min-w-0 items-center gap-1 rounded-md px-1.5 py-1 text-left text-[10px] font-semibold ${color.background} ${color.text} hover:brightness-95`}>
        <span className={`size-1.5 shrink-0 rounded-full ${color.dot}`} />
        <span className="truncate">{event.title}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      style={style}
      onClick={(e) => { e.stopPropagation(); onClick(event); }}
      className={`absolute z-10 flex min-w-0 flex-col overflow-hidden rounded-xl border-l-[3px] p-2 text-left shadow-sm transition-shadow hover:z-20 hover:shadow-lg ${color.background} ${color.border} ${color.text} ${selected ? "ring-2 ring-blue-500" : ""}`}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <Icon className="size-3 shrink-0" />
        <span className="truncate text-[11px] font-bold leading-4">{event.title}</span>
      </span>
      <span className="mt-1 truncate text-[10px] opacity-80">{timeLabel(event.startTime)} – {timeLabel(event.endTime)}</span>
      {event.location && <span className="mt-1 truncate text-[10px] opacity-75">{event.location}</span>}
    </button>
  );
}
