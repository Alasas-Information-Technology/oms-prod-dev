
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateKey, fromMonthKey, monthKey, type AttendanceRecord } from "@/lib/attendance";

type Props = {
  month: string;
  selectedDate: string | null;
  records: AttendanceRecord[];
  onMonthChange: (month: string) => void;
  onDayClick: (value: string) => void;
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const DOT_COLORS = { present: "bg-emerald-500", late: "bg-amber-500", absent: "bg-rose-500", leave: "bg-violet-500" };

export function AttendanceMiniCalendar({ month, selectedDate, records, onMonthChange, onDayClick }: Props) {
  const monthDate = fromMonthKey(month);
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const cells = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const today = dateKey(new Date());
  const statuses = new Map(records.map((item) => [item.date, item.status]));

  function step(value: number) {
    onMonthChange(monthKey(new Date(first.getFullYear(), first.getMonth() + value, 1)));
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#252d55]">
          {first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
        </h2>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" onClick={() => step(-1)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" aria-label="Next month" onClick={() => step(1)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1 text-[11px] font-semibold text-slate-500">{day}</span>
        ))}

        {cells.map((day) => {
          const key = dateKey(day);
          const status = statuses.get(key);
          const selected = selectedDate === key;
          const isToday = today === key;
          const inMonth = day.getMonth() === first.getMonth();

          return (
            <button
              type="button"
              key={key}
              onClick={() => onDayClick(key)}
              aria-pressed={selected}
              aria-label={day.toDateString()}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-xs font-semibold ${selected ? "bg-blue-600 text-white" : isToday ? "bg-blue-50 text-blue-700" : inMonth ? "text-slate-700 hover:bg-slate-100" : "text-slate-300 hover:bg-slate-50"}`}
            >
              {day.getDate()}
              {status && <span className={`absolute bottom-0.5 size-1 rounded-full ${selected ? "bg-white" : DOT_COLORS[status]}`} />}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <button type="button" onClick={() => onDayClick(selectedDate)} className="mt-3 w-full text-center text-xs font-semibold text-blue-600 hover:underline">
          Show full month
        </button>
      )}

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-100 pt-3">
        {(["present", "late", "absent", "leave"] as const).map((status) => (
          <span key={status} className="flex items-center gap-1 text-[10px] capitalize text-slate-500">
            <i className={`size-1.5 rounded-full ${DOT_COLORS[status]}`} />
            {status === "leave" ? "Leave" : status}
          </span>
        ))}
      </div>
    </section>
  );
}
