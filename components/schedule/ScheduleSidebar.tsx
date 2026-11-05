
"use client";

import { CalendarPlus2, CalendarRange, Clock3, Plus } from "lucide-react";
import {
  SCHEDULE_CATEGORIES,
  dateKey,
  fromDateKey,
  type ScheduleCategory,
  type ScheduleEvent,
} from "@/lib/schedule";
import { ScheduleMiniCalendar } from "./ScheduleMiniCalendar";

type Props = {
  focusDate: Date;
  events: ScheduleEvent[];
  enabledCategories: ScheduleCategory[];
  onDateChange: (date: Date) => void;
  onToggleCategory: (category: ScheduleCategory) => void;
  onCreate: () => void;
  onEventClick: (event: ScheduleEvent) => void;
};

export function ScheduleSidebar({
  focusDate, events, enabledCategories, onDateChange,
  onToggleCategory, onCreate, onEventClick,
}: Props) {
  const upcoming = [...events]
    .filter((event) => enabledCategories.includes(event.category) && event.date >= dateKey(new Date()))
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
    .slice(0, 3);

  return (
    <aside className="min-w-0 space-y-4">
      <ScheduleMiniCalendar focusDate={focusDate} events={events} onDateChange={onDateChange} />
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <CalendarRange className="size-4 text-blue-600" />
          <h2 className="text-sm font-bold text-[#252d55]">My Schedules</h2>
        </div>
        <div className="space-y-1">
          {SCHEDULE_CATEGORIES.map((category) => {
            const checked = enabledCategories.includes(category.value);
            return (
              <label key={category.value} className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 hover:bg-slate-50">
                <input type="checkbox" checked={checked} onChange={() => onToggleCategory(category.value)} className="size-4 rounded border-slate-300 accent-blue-600" />
                <span className={`size-2 rounded-full ${category.dot}`} />
                <span className="text-sm text-slate-700">{category.label}</span>
              </label>
            );
          })}
        </div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <CalendarPlus2 className="size-4 text-blue-600" />
          <h2 className="text-sm font-bold text-[#252d55]">Quick Actions</h2>
        </div>
        <button type="button" onClick={onCreate} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-50 text-sm font-semibold text-blue-700 hover:bg-blue-100">
          <Plus className="size-4" /> Create Event
        </button>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Clock3 className="size-4 text-blue-600" />
          <h2 className="text-sm font-bold text-[#252d55]">Coming Up</h2>
        </div>
        {upcoming.length ? (
          <div className="space-y-2">
            {upcoming.map((event) => (
              <button key={event.id} type="button" onClick={() => { onDateChange(fromDateKey(event.date)); onEventClick(event); }} className="w-full rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-left hover:border-blue-200 hover:bg-blue-50">
                <p className="truncate text-xs font-semibold text-slate-800">{event.title}</p>
                <p className="mt-1 text-[11px] text-slate-500">{fromDateKey(event.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {event.startTime}</p>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs leading-5 text-slate-500">No upcoming events.</p>
        )}
      </section>
    </aside>
  );
}
