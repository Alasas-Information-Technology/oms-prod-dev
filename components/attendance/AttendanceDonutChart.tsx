
import { ChartPie } from "lucide-react";
import { type AttendanceRecord, getAttendanceStats } from "@/lib/attendance";

type Props = { records: AttendanceRecord[] };
const COLORS = ["#16a34a", "#ef4444", "#f59e0b", "#8b5cf6"];
const RADIUS = 68;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function AttendanceDonutChart({ records }: Props) {
  const stats = getAttendanceStats(records);

  const segments = [
    { label: "Present", count: stats.present, color: COLORS[0] },
    { label: "Absent", count: stats.absent, color: COLORS[1] },
    { label: "Late", count: stats.late, color: COLORS[2] },
    { label: "On Leave", count: stats.leave, color: COLORS[3] },
  ];

  const total = segments.reduce((sum, segment) => sum + segment.count, 0);
  let offset = 0;

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="flex items-center gap-2 text-sm font-bold text-[#252d55]">
        <ChartPie className="size-4 text-blue-600" /> Attendance Overview
      </h3>
      <p className="mt-1 text-xs text-slate-500">Monthly attendance distribution</p>

      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:justify-around">
        <svg role="img" aria-label="Attendance distribution" viewBox="0 0 180 180" className="size-44 shrink-0">
          <circle cx="90" cy="90" r={RADIUS} stroke="#e2e8f0" strokeWidth="23" fill="none" />
          {total > 0 && segments.map((segment) => {
            const length = (segment.count / total) * CIRCUMFERENCE;
            const dashOffset = -offset;
            offset += length;

            return (
              <circle
                key={segment.label}
                cx="90"
                cy="90"
                r={RADIUS}
                fill="none"
                stroke={segment.color}
                strokeWidth="23"
                strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 90 90)"
              >
                <title>{`${segment.label}: ${segment.count} days (${(segment.count / total * 100).toFixed(1)}%)`}</title>
              </circle>
            );
          })}
          <text x="90" y="86" textAnchor="middle" fontSize="30" fontWeight="700" fill="#252d55">{total}</text>
          <text x="90" y="107" textAnchor="middle" fontSize="11" fill="#64748b">Total Days</text>
        </svg>

        <div className="w-full min-w-0 flex-1 space-y-1.5">
          {segments.map((segment) => (
            <div key={segment.label} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2 text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-700">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: segment.color }} />
                {segment.label}
              </span>
              <span className="whitespace-nowrap font-semibold text-slate-600">
                {segment.count} days ({total ? (segment.count / total * 100).toFixed(1) : "0.0"}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
