
"use client";

import {
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  MapPin,
} from "lucide-react";

import {
  type AttendanceRecord,
  type WorkMode,
  durationLabel,
  getOpenSession,
  workedMinutes,
  timeLabel,
  timerLabel,
} from "@/lib/attendance";

type Props = {
  todayRecord: AttendanceRecord | null;
  activeRecord: AttendanceRecord | null;
  elapsedSeconds: number;
  workMode: WorkMode;
  onWorkModeChange: (value: WorkMode) => void;
  onClockIn: () => void;
  onClockOut: () => void;
};

export function AttendanceLiveStatus({
  todayRecord,
  activeRecord,
  elapsedSeconds,
  workMode,
  onWorkModeChange,
  onClockIn,
  onClockOut,
}: Props) {
  const active = Boolean(activeRecord);
  const completedMinutes = todayRecord
    ? workedMinutes(todayRecord)
    : 0;
  const totalSeconds =
    completedMinutes * 60 + (active ? elapsedSeconds : 0);
  const progress = Math.min(100, (totalSeconds / (8 * 3600)) * 100);

  const lastSession =
    todayRecord?.sessions[todayRecord.sessions.length - 1];

  const latestCheckIn = lastSession?.checkIn ?? null;
  const latestCheckOut = lastSession?.checkOut ?? null;

  const status = active
    ? "You're Clocked In"
    : todayRecord?.sessions.length
      ? "Ready for Next Session"
      : "Ready to Clock In";

  return (
    <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-[#f8fbff] to-indigo-50 p-4 shadow-sm sm:p-5">
      <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-blue-100/50" />

      <div className="relative flex flex-col items-center gap-5 md:flex-row md:justify-between">
        <div
          className="flex size-40 shrink-0 items-center justify-center rounded-full p-2"
          style={{
            background: `conic-gradient(#2563eb ${progress}%, #d7e5ff ${progress}% 100%)`,
          }}
        >
          <div className="flex size-full flex-col items-center justify-center rounded-full bg-white shadow-inner">
            <Clock3 className="mb-1 size-6 text-blue-500" />

            <p className="font-mono text-2xl font-extrabold text-[#252d55]">
              {timerLabel(totalSeconds)}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Total Worked Today
            </p>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <h2
            className={`flex items-center gap-2 text-lg font-bold ${
              active ? "text-emerald-700" : "text-[#252d55]"
            }`}
          >
            <CheckCircle2
              className={`size-5 ${
                active ? "text-emerald-600" : "text-slate-400"
              }`}
            />
            {status}
          </h2>

          <p className="text-sm text-slate-600">
            {latestCheckIn
              ? `Latest check-in: ${timeLabel(latestCheckIn)}`
              : "Clock in to start your first session."}
          </p>

          {latestCheckOut && (
            <p className="text-sm text-slate-600">
              Latest check-out: {timeLabel(latestCheckOut)}
            </p>
          )}

          <p className="text-xs text-slate-500">
            {todayRecord?.sessions.length ?? 0} session(s) ·{" "}
            {durationLabel(completedMinutes)} completed
          </p>

          <div className="flex max-w-64 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
            <MapPin className="size-4 shrink-0 text-blue-600" />

            <select
              aria-label="Work mode"
              value={
                activeRecord
                  ? getOpenSession(activeRecord)?.workMode ?? workMode
                  : workMode
              }
              disabled={active}
              onChange={(event) =>
                onWorkModeChange(event.target.value as WorkMode)
              }
              className="h-10 w-full bg-transparent text-sm text-slate-700 outline-none disabled:opacity-70"
            >
              <option value="office">Work Mode: Office</option>
              <option value="remote">Work Mode: Remote</option>
              <option value="field">Work Mode: Field</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={active ? onClockOut : onClockIn}
          className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-5 text-sm font-semibold shadow-sm ${
            active
              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
          }`}
        >
          {active ? (
            <LogOut className="size-4" />
          ) : (
            <LogIn className="size-4" />
          )}
          {active ? "Clock Out" : "Clock In"}
        </button>
      </div>
    </section>
  );
}
