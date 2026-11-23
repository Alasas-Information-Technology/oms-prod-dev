
"use client";

import { useMemo, useState } from "react";

import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import {
  todayWorkDate,
  type WorkReviewStatus,
} from "@/lib/work-management";

type Props = {
  selectedDate: string;
  datesWithWork: Set<string>;
  reviewStatusByDate?: Record<
    string,
    WorkReviewStatus
  >;
  onChange: (date: string) => void;
};

function asUtcDate(value: string) {
  return new Date(
    `${value}T12:00:00.000Z`,
  );
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function shiftDate(
  value: string,
  days: number,
) {
  const date = asUtcDate(value);
  date.setUTCDate(
    date.getUTCDate() + days,
  );

  return dateKey(date);
}

function weekStart(value: string) {
  const date = asUtcDate(value);
  const offset =
    (date.getUTCDay() + 6) % 7;

  date.setUTCDate(
    date.getUTCDate() - offset,
  );

  return dateKey(date);
}

function labelForWeek(
  start: string,
  end: string,
) {
  const format = (date: string) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(asUtcDate(date));

  return `${format(start)} – ${format(end)}`;
}

export function WorkDateNavigator({
  selectedDate,
  datesWithWork,
  reviewStatusByDate = {},
  onChange,
}: Props) {
  const [currentWeek, setCurrentWeek] =
    useState(() => weekStart(selectedDate));

  const week = useMemo(
    () =>
      Array.from(
        { length: 7 },
        (_, i) =>
          shiftDate(currentWeek, i),
      ),
    [currentWeek],
  );

  const today = todayWorkDate();
  const nextWeek = shiftDate(
    currentWeek,
    7,
  );

  return (
    <Card
      surface="bordered"
      padding="sm"
      className="gap-3 bg-white"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#252d55]">
          {labelForWeek(
            week[0],
            week[6],
          )}
        </h3>

        <div className="flex items-center gap-1">
          <Button
            size="icon-sm"
            variant="outline"
            type="button"
            aria-label="Previous week"
            onClick={() =>
              setCurrentWeek(
                shiftDate(
                  currentWeek,
                  -7,
                ),
              )
            }
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Button
            size="icon-sm"
            variant="outline"
            type="button"
            aria-label="Next week"
            disabled={nextWeek > today}
            onClick={() =>
              setCurrentWeek(
                nextWeek,
              )
            }
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {week.map((date) => {
          const selected =
            selectedDate === date;

          const hasWork =
            datesWithWork.has(date);

          const accepted =
            hasWork &&
            reviewStatusByDate[date] ===
              "accepted";

          const status = accepted
            ? "Accepted"
            : hasWork
              ? "Work recorded"
              : "No work";

          const day = asUtcDate(date);

          const disabled =
            date > today;

          const weekday =
            new Intl.DateTimeFormat(
              "en-GB",
              {
                weekday: "short",
                timeZone: "UTC",
              },
            ).format(day);

          return (
            <button
              key={date}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={`${weekday} ${date}: ${status}`}
              title={`${date}: ${status}`}
              onClick={() =>
                onChange(date)
              }
              className={`flex min-h-[78px] flex-col items-center justify-start gap-1 rounded-xl border px-1 py-2 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                selected
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-slate-50"
              }`}
            >
              <span className="text-[10px] font-medium sm:text-xs">
                {weekday}
              </span>

              <span className="text-base font-semibold sm:text-lg">
                {day.getUTCDate()}
              </span>

              <span className="flex h-4 items-center justify-center text-blue-600">
                {accepted ? (
                  <CheckCheck
                    className="size-4"
                    aria-label="Manager accepted"
                  />
                ) : hasWork ? (
                  <Check
                    className="size-4"
                    aria-label="Awaiting manager approval"
                  />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Check className="size-3.5 text-blue-600" />
          Submitted / awaiting approval
        </span>

        <span className="inline-flex items-center gap-1">
          <CheckCheck className="size-3.5 text-blue-600" />
          Accepted by manager
        </span>
      </p>
    </Card>
  );
}
