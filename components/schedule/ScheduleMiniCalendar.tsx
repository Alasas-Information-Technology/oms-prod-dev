
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateKey, monthGridDates, type ScheduleEvent } from "@/lib/schedule";

type Props = {
  focusDate: Date;
  events: ScheduleEvent[];
  onDateChange: (date: Date) => void;
};

const HEADERS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export function ScheduleMiniCalendar({ focusDate, events, onDateChange }: Props) {
  const dates = monthGridDates(focusDate);
  const today = dateKey(new Date());
  const focused = dateKey(focusDate);
  const withEvents = new Set(events.map((event) => event.date));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#252d55]">
          {focusDate.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        </h2>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" onClick={() => onDateChange(new Date(focusDate.getFullYear(), focusDate.getMonth() - 1, 1))} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><ChevronLeft className="size-4" /></button>
          <button type="button" aria-label="Next month" onClick={() => onDateChange(new Date(focusDate.getFullYear(), focusDate.getMonth() + 1, 1))} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><ChevronRight className="size-4" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {HEADERS.map((header) => <span key={header} className="py-1 text-[11px] font-semibold text-slate-400">{header}</span>)}
        {dates.map((date) => {
          const key = dateKey(date);
          const active = key === focused;
          const isToday = key === today;
          const inMonth = date.getMonth() === focusDate.getMonth();
          return (
            <button
              key={key}
              type="button"
              onClick={() => onDateChange(date)}
              aria-label={date.toLocaleDateString("en-GB", { dateStyle: "full" })}
              aria-pressed={active}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-xs font-semibold transition-colors ${active ? "bg-blue-600 text-white" : isToday ? "bg-blue-50 text-blue-700" : inMonth ? "text-slate-700 hover:bg-slate-100" : "text-slate-300 hover:bg-slate-50"}`}
            >
              {date.getDate()}
              {withEvents.has(key) && <span className={`absolute bottom-1 size-1 rounded-full ${active ? "bg-white" : "bg-blue-500"}`} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
