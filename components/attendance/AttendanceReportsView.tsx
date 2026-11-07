
"use client";

import { CalendarDays, Download } from "lucide-react";
import { type AttendanceRecord, fromMonthKey } from "@/lib/attendance";
import { AttendanceReportMetrics } from "./AttendanceReportMetrics";
import { AttendanceDonutChart } from "./AttendanceDonutChart";
import { AttendanceWeeklyHoursChart } from "./AttendanceWeeklyHoursChart";
import { AttendanceReportBreakdown } from "./AttendanceReportBreakdown";

type Props = {
  month: string;
  records: AttendanceRecord[];
  onMonthChange: (month: string) => void;
  onExport: () => void;
};

export function AttendanceReportsView({ month, records, onMonthChange, onExport }: Props) {
  const title = fromMonthKey(month).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#252d55]">Attendance Reports</h2>
          <p className="mt-1 text-xs text-slate-500">Analyze attendance trends and working hours for {title}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700">
            <CalendarDays className="size-4 text-blue-600" />
            <span className="sr-only">Report month</span>
            <input type="month" value={month} onChange={(event) => onMonthChange(event.target.value)} className="bg-transparent outline-none" />
          </label>
          <button type="button" onClick={onExport} className="inline-flex h-10 items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50">
            <Download className="size-4" /> Export
          </button>
        </div>
      </div>

      <AttendanceReportMetrics records={records} />

      <div className="grid min-w-0 grid-cols-1 gap-4 2xl:grid-cols-2">
        <AttendanceDonutChart records={records} />
        <AttendanceWeeklyHoursChart month={month} records={records} />
      </div>

      <AttendanceReportBreakdown records={records} />
    </div>
  );
}
