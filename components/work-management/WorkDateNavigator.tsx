
"use client";

import { useMemo, useState } from "react";

import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  todayWorkDate,
  validWorkDate,
} from "@/lib/work-management";

type Props = {
  selectedDate: string;
  datesWithWork: Set<string>;
  onChange: (date: string) => void;
};

function atNoon(date: string): Date {
  return new Date(`${date}T12:00:00`);
}

function dateKey(date: Date): string {
  const y = date.getFullYear();

  const m = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const d = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function shiftDays(
  date: string,
  amount: number,
): string {
  const next = atNoon(date);
  next.setDate(next.getDate() + amount);

  return dateKey(next);
}

export function WorkDateNavigator({
  selectedDate,
  datesWithWork,
  onChange,
}: Props) {
  const [calendarOpen, setCalendarOpen] = useState(false);

  const today = todayWorkDate();

  const week = useMemo(() => {
    const chosen = validWorkDate(selectedDate)
      ? selectedDate
      : todayWorkDate();

    const day = atNoon(chosen).getDay();

    const monday = shiftDays(
      chosen,
      -((day + 6) % 7),
    );

    return Array.from(
      { length: 7 },
      (_, i) => shiftDays(monday, i),
    );
  }, [selectedDate]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#252d55]">
          Select a work date
        </h3>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onChange(today)}
          >
            Today
          </Button>

          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Previous week"
            onClick={() =>
              onChange(shiftDays(selectedDate, -7))
            }
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Next week"
            disabled={
              shiftDays(selectedDate, 7) > today
            }
            onClick={() =>
              onChange(shiftDays(selectedDate, 7))
            }
          >
            <ChevronRight className="size-4" />
          </Button>

          <Popover
            open={calendarOpen}
            onOpenChange={setCalendarOpen}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                size="sm"
                variant="outline"
              >
                <CalendarDays className="mr-1 size-4" />
                Choose date
              </Button>
            </PopoverTrigger>

            <PopoverContent
              align="end"
              className="w-auto p-0"
            >
              <Calendar
                mode="single"
                selected={atNoon(selectedDate)}
                disabled={{
                  after: atNoon(today),
                }}
                onSelect={(date) => {
                  if (!date) return;

                  onChange(dateKey(date));
                  setCalendarOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {week.map((date) => {
          const day = atNoon(date);

          const selected = date === selectedDate;
          const disabled = date > today;
          const hasWork = datesWithWork.has(date);

          return (
            <button
              key={date}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={`${date}${hasWork ? ", work recorded" : ""}`}
              onClick={() => onChange(date)}
              className={`flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                selected
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50"
              }`}
            >
              <span className="text-[11px] font-medium">
                {day.toLocaleDateString("en-GB", {
                  weekday: "short",
                })}
              </span>

              <span className="text-lg font-bold">
                {day.getDate()}
              </span>

              <span className="flex h-4 w-4 items-center justify-center">
                {hasWork && (
                  <Check
                    className="size-4 text-blue-600"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
