
import { ClipboardList } from "lucide-react";

import {
  type AttendanceCorrection,
  dateLabel,
  timeLabel,
} from "@/lib/attendance";

type Props = {
  corrections: AttendanceCorrection[];
};

const styles = {
  pending: "bg-indigo-50 text-indigo-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-rose-50 text-rose-700",
};

export function AttendanceCorrectionHistory({
  corrections,
}: Props) {
  if (!corrections.length) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#252d55]">
        <ClipboardList className="size-4 text-blue-600" />
        Correction Requests
      </h3>

      <div className="space-y-2">
        {[...corrections]
          .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
          .map((request) => (
            <div
              key={request.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-100 p-3"
            >
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  {dateLabel(request.date)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Requested: {timeLabel(request.requestedCheckIn)} –{" "}
                  {timeLabel(request.requestedCheckOut)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {request.remarks}
                </p>

                {request.reviewerRemarks && (
                  <p className="mt-1 text-xs text-slate-600">
                    Manager: {request.reviewerRemarks}
                  </p>
                )}
              </div>

              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                  styles[request.status]
                }`}
              >
                {request.status === "pending"
                  ? "Pending Approval"
                  : request.status}
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}
