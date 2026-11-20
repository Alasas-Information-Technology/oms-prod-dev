
import { ChartColumnIncreasing } from "lucide-react";
import { getWeeklyHours, type AttendanceRecord } from "@/lib/attendance";

type Props = { month: string; records: AttendanceRecord[] };

export function AttendanceWeeklyHoursChart({ month, records }: Props) {
  const weeks = getWeeklyHours(records, month);
  const maximum = Math.max(8, ...weeks.flatMap((week) => [week.actual, week.expected]));

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#252d55]">
            <ChartColumnIncreasing className="size-4 text-blue-600" /> Working Hours Trend
          </h3>
          <p className="mt-1 text-xs text-slate-500">Hours worked each week</p>
        </div>
        <div className="flex gap-3 text-[11px] text-slate-600">
          <span className="flex items-center gap-1"><i className="size-2.5 rounded bg-blue-500" />Hours Worked</span>
          <span className="flex items-center gap-1"><i className="size-2.5 rounded bg-blue-200" />Expected</span>
        </div>
      </div>

      <div className="mt-5 flex h-56 items-end gap-2 border-b border-slate-200 pb-0 sm:gap-4">
        {weeks.map((week) => (
          <div key={week.label} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
            <div className="flex h-full items-end justify-center gap-1.5">
              <div className="flex h-full w-1/2 max-w-10 flex-col justify-end" title={`${week.actual.toFixed(1)} hours worked`}>
                <span className="mb-1 text-[10px] font-semibold text-slate-600">{week.actual.toFixed(1)}h</span>
                <div className="min-h-0 rounded-t-md bg-blue-500" style={{ height: `${week.actual / maximum * 85}%` }} />
              </div>
              <div className="flex h-full w-1/2 max-w-10 flex-col justify-end" title={`${week.expected.toFixed(1)} expected hours`}>
                <span className="mb-1 text-[10px] font-semibold text-slate-600">{week.expected.toFixed(1)}h</span>
                <div className="min-h-0 rounded-t-md bg-blue-200" style={{ height: `${week.expected / maximum * 85}%` }} />
              </div>
            </div>
            <p className="mt-2 whitespace-nowrap text-[10px] font-semibold text-slate-500 sm:text-xs">{week.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
