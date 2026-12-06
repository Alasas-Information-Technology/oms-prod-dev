
import { Clock3 } from "lucide-react";

import {
  type AttendanceRecord,
  sessionMinutes,
  durationLabel,
  timeLabel,
} from "@/lib/attendance";

import {
  dubaiDateTimeInput,
} from "@/lib/api/attendance";

type Props = {
  record: AttendanceRecord;
};

function fullTime(
  timestamp: string | null,
  time: string | null
): string {
  if (!timestamp) {
    return timeLabel(time);
  }

  return dubaiDateTimeInput(
    timestamp,
    ""
  ).replace("T", " ");
}

export function AttendanceSessions({
  record,
}: Props) {
  if (!record.sessions.length) {
    return (
      <p className="py-6 text-center text-sm text-slate-500">
        No clock sessions recorded.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {record.sessions.map(
        (session, index) => (
          <div
            key={session.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex items-center gap-2">
              <Clock3 className="size-4 text-blue-600" />

              <div>
                <p className="text-xs font-bold text-[#252d55]">
                  Session {index + 1}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  {fullTime(
                    session.checkInAt,
                    session.checkIn
                  )}
                  {" – "}
                  {fullTime(
                    session.checkOutAt,
                    session.checkOut
                  )}
                </p>
              </div>
            </div>

            <span className="text-xs font-semibold text-slate-700">
              {session.checkOut
                ? durationLabel(
                    sessionMinutes(
                      session
                    )
                  )
                : "Missing Clock Out"}
            </span>
          </div>
        )
      )}
    </div>
  );
}
