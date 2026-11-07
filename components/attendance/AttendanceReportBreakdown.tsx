
import { CalendarCheck2, CalendarX2, Clock3, Coffee, Timer, Layers3 } from "lucide-react";
import { getAttendanceStats, durationLabel, type AttendanceRecord } from "@/lib/attendance";

type Props = { records: AttendanceRecord[] };

export function AttendanceReportBreakdown({ records }: Props) {
  const stats = getAttendanceStats(records);

  const rows = [
    { name: "Present", value: `${stats.present} days`, summary: "Recorded present days", icon: CalendarCheck2, css: "text-emerald-600" },
    { name: "Absent", value: `${stats.absent} days`, summary: "Recorded absences", icon: CalendarX2, css: "text-rose-600" },
    { name: "Late Arrivals", value: `${stats.late} days`, summary: "Marked late arrivals", icon: Clock3, css: "text-amber-600" },
    { name: "On Leave", value: `${stats.leave} days`, summary: "Leave entries", icon: Coffee, css: "text-violet-600" },
    { name: "Overtime", value: durationLabel(stats.overtime), summary: "Hours above 8 per completed day", icon: Timer, css: "text-blue-600" },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#252d55]">
        <Layers3 className="size-4 text-blue-600" /> Monthly Attendance Breakdown
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="rounded-l-lg px-4 py-3 font-bold">Metric</th>
              <th className="px-4 py-3 font-bold">Total</th>
              <th className="rounded-r-lg px-4 py-3 font-bold">Summary</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const Icon = row.icon;
              return (
                <tr key={row.name} className="border-b border-slate-100 last:border-b-0">
                  <td className="px-4 py-3 font-semibold text-[#252d55]">
                    <span className="flex items-center gap-2"><Icon className={`size-4 ${row.css}`} />{row.name}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{row.value}</td>
                  <td className="px-4 py-3 text-slate-500">{row.summary}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
