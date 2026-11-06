
"use client";

import { Plus } from "lucide-react";
import { dateKey, monthGridDates, type ScheduleEvent } from "@/lib/schedule";
import { ScheduleEventChip } from "./ScheduleEventChip";

type Props = {
  focusDate: Date;
  events: ScheduleEvent[];
  onSelectEvent: (event: ScheduleEvent) => void;
  onOpenDay: (date: Date) => void;
  onCreate: (date: string) => void;
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ScheduleMonthGrid({ focusDate, events, onSelectEvent, onOpenDay, onCreate }: Props) {
  const dates = monthGridDates(focusDate);
  const today = dateKey(new Date());
  return (
    <div className="min-w-0 overflow-x-auto rounded-b-2xl bg-white">
      <div className="min-w-[740px]">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
          {DAYS.map((day) => <div key={day} className="border-r border-slate-100 px-2 py-3 text-center text-xs font-semibold text-slate-600">{day}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {dates.map((date) => {
            const key = dateKey(date);
            const dayEvents = events.filter((event) => event.date === key).sort((a, b) => a.startTime.localeCompare(b.startTime));
            const inMonth = date.getMonth() === focusDate.getMonth();
            return (
              <div key={key} className={`group min-h-32 border-b border-r border-slate-100 p-2 ${inMonth ? "bg-white" : "bg-slate-50/70"}`}>
                <div className="mb-2 flex items-center justify-between gap-1">
                  <button type="button" onClick={() => onOpenDay(date)} aria-label={`Open ${date.toDateString()}`} className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${key === today ? "bg-blue-600 text-white" : inMonth ? "text-slate-700 hover:bg-blue-50" : "text-slate-400 hover:bg-slate-100"}`}>{date.getDate()}</button>
                  <button type="button" onClick={() => onCreate(key)} aria-label={`Add event on ${date.toDateString()}`} className="rounded-md p-1 text-slate-300 opacity-0 hover:bg-blue-50 hover:text-blue-700 group-hover:opacity-100 focus:opacity-100"><Plus className="size-3.5" /></button>
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((event) => <ScheduleEventChip key={event.id} event={event} variant="month" onClick={onSelectEvent} />)}
                  {dayEvents.length > 3 && <button type="button" onClick={() => onOpenDay(date)} className="px-1 text-[11px] font-semibold text-blue-600 hover:underline">+{dayEvents.length - 3} more</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
