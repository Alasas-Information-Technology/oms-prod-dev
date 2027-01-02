
"use client";

import Link from "next/link";

import {
  CalendarDays,
  LogIn,
  LogOut,
  Zap,
} from "lucide-react";

type Props = {
  canCheckIn: boolean;
  canCheckOut: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
  canContinuePrevious?: boolean;
  usePreviousWorkDate?: boolean;
  onUsePreviousWorkDate?: (value: boolean) => void;
};

export function AttendanceQuickActions({
  canCheckIn,
  canCheckOut,
  onCheckIn,
  onCheckOut,
  canContinuePrevious,
  usePreviousWorkDate,
  onUsePreviousWorkDate,
}: Props) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 text-sm font-bold text-[#252d55]">
        <Zap className="size-4 text-blue-600" />
        Quick Actions
      </h2>

      <div className="space-y-2">
        {canContinuePrevious &&
          canCheckIn && (
            <div className="space-y-1">
              <label
                htmlFor="attendance-work-date"
                className="text-xs font-semibold text-slate-600"
              >
                Clock-in work date
              </label>

              <select
                id="attendance-work-date"
                value={
                  usePreviousWorkDate
                    ? "previous"
                    : "today"
                }
                onChange={(event) =>
                  onUsePreviousWorkDate?.(
                    event.target.value ===
                      "previous"
                  )
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
              >
                <option value="today">
                  Today — new work date
                </option>

                <option value="previous">
                  Continue yesterday&apos;s overnight shift
                </option>
              </select>
            </div>
          )}

        <button
          type="button"
          disabled={!canCheckIn}
          onClick={onCheckIn}
          className="flex h-11 w-full items-center gap-3 rounded-xl bg-emerald-50 px-4 text-sm font-bold text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <LogIn className="size-5" />
          Clock In
        </button>

        <button
          type="button"
          disabled={!canCheckOut}
          onClick={onCheckOut}
          className="flex h-11 w-full items-center gap-3 rounded-xl bg-rose-50 px-4 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <LogOut className="size-5" />
          Clock Out
        </button>

        <Link
          href="/app/me/leave"
          className="flex h-11 w-full items-center gap-3 rounded-xl bg-blue-50 px-4 text-sm font-bold text-blue-700 hover:bg-blue-100"
        >
          <CalendarDays className="size-5" />
          Apply Leave
        </Link>
      </div>
    </section>
  );
}
