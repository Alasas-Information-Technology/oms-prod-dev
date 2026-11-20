
"use client";

import {
  CalendarDays,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import type { AttendanceFilter } from "@/lib/attendance";

type Props = {
  month: string;
  selectedDate: string | null;
  status: AttendanceFilter;
  query: string;
  onMonthChange: (value: string) => void;
  onClearDate: () => void;
  onStatusChange: (value: AttendanceFilter) => void;
  onQueryChange: (value: string) => void;
};

export function AttendanceFilters({
  month,
  selectedDate,
  status,
  query,
  onMonthChange,
  onClearDate,
  onStatusChange,
  onQueryChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">
          <CalendarDays className="size-4 text-blue-600" />
          <span className="sr-only">Select attendance month</span>

          <input
            type="month"
            value={month}
            onChange={(event) =>
              onMonthChange(event.target.value)
            }
            className="bg-transparent outline-none"
          />
        </label>

        {selectedDate && (
          <button
            type="button"
            onClick={onClearDate}
            className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            {selectedDate} ×
          </button>
        )}
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="relative">
          <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

          <select
            aria-label="Filter attendance status"
            value={status}
            onChange={(event) =>
              onStatusChange(event.target.value as AttendanceFilter)
            }
            className="h-10 rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="absent">Absent</option>
            <option value="leave">On Leave</option>
            <option value="in-progress">In Progress</option>
            <option value="missing-out">Missing Clock Out</option>
            <option value="pending-approval">Pending Approval</option>
          </select>
        </div>

        <div className="relative min-w-44 flex-1 sm:w-52">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

          <Input
            aria-label="Search attendance"
            value={query}
            onChange={(event) =>
              onQueryChange(event.target.value)
            }
            placeholder="Search..."
            className="h-10 rounded-xl pl-9 text-sm"
          />
        </div>
      </div>
    </div>
  );
}
