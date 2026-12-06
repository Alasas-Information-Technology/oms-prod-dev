
export type AttendanceStatus = "present" | "late" | "absent" | "leave";
export type WorkMode = "office" | "remote" | "field";
export type AttendanceTab = "mine" | "reports";
export type AttendanceDisplayStatus = AttendanceStatus | "in-progress" | "missing-out" | "pending-approval";
export type AttendanceFilter = "all" | AttendanceDisplayStatus;
export type CorrectionReason = "forgot" | "device" | "incorrect" | "other";
export type CorrectionStatus = "pending" | "approved" | "rejected";

export type AttendanceSession = {
  id: string;
  checkIn: string;
  checkOut: string | null;
  checkInAt: string | null;
  checkOutAt: string | null;
  workMode: WorkMode;
};

export type AttendanceRecord = {
  [key: string]: unknown;
  id: string;
  date: string;
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
  checkInAt: string | null;
  checkOutAt: string | null;
  workMode: WorkMode;
  remarks: string;
  updatedAt: string;
  sessions: AttendanceSession[];
};

export type AttendanceInput = {
  date: string;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  workMode: WorkMode;
  remarks: string;
};

export type CorrectionInput = {
  recordId: string;
  sessionId: string;
  requestedCheckIn: string;
  requestedCheckOut: string;
  reason: CorrectionReason;
  remarks: string;
};

export type AttendanceCorrection = CorrectionInput & {
  id: string;
  date: string;
  originalCheckIn: string;
  originalCheckOut: string | null;
  status: CorrectionStatus;
  submittedAt: string;
  reviewedAt: string | null;
  reviewerRemarks: string;
};

export const ATTENDANCE_STORAGE_KEY = "diez-oms-attendance-v1";
export const EXPECTED_DAILY_MINUTES = 480;
const DEMO_SEED_KEY = "diez-oms-attendance-demo-seeded-v1";

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function monthKey(date: Date): string {
  return dateKey(new Date(date.getFullYear(), date.getMonth(), 1)).slice(0, 7);
}

export function fromDateKey(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function fromMonthKey(value: string): Date {
  const [y, m] = value.split("-").map(Number);
  return new Date(y, m - 1, 1);
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return dateKey(fromDateKey(value)) === value;
}

export function minutesFromTime(value: string): number {
  if (!/^\d{2}:\d{2}$/.test(value)) return NaN;
  const [h, m] = value.split(":").map(Number);
  return h < 24 && m < 60 ? h * 60 + m : NaN;
}

export function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function timeLabel(value: string | null): string {
  if (!value || !Number.isFinite(minutesFromTime(value))) return "—";
  const total = minutesFromTime(value);
  const hour = Math.floor(total / 60);
  return `${String(hour % 12 || 12).padStart(2, "0")}:${String(total % 60).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function dateLabel(value: string): string {
  return fromDateKey(value).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function durationLabel(totalMinutes: number): string {
  const total = Math.max(0, Math.round(totalMinutes));
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;
}

export function timerLabel(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ].map((part) => String(part).padStart(2, "0")).join(":");
}

export function getRecordSessions(record: AttendanceRecord): AttendanceSession[] {
  return record.sessions ?? [];
}

export function getOpenSession(record: AttendanceRecord): AttendanceSession | null {
  return [...getRecordSessions(record)].reverse().find((session) => session.checkIn && !session.checkOut) ?? null;
}

export function isActiveRecord(record: AttendanceRecord): boolean {
  return getOpenSession(record) !== null;
}

export function sessionMinutes(session: AttendanceSession): number {
  if (!session.checkOut) return 0;

  if (session.checkInAt && session.checkOutAt) {
    const elapsed = Date.parse(session.checkOutAt) - Date.parse(session.checkInAt);
    if (Number.isFinite(elapsed) && elapsed >= 0) return Math.round(elapsed / 60000);
  }

  const minutes = minutesFromTime(session.checkOut) - minutesFromTime(session.checkIn);
  return Number.isFinite(minutes) ? Math.max(0, minutes) : 0;
}

export function workedMinutes(record: AttendanceRecord): number {
  return getRecordSessions(record).reduce(
    (sum, session) => sum + sessionMinutes(session),
    0
  );
}

export function firstCheckIn(record: AttendanceRecord): string | null {
  return getRecordSessions(record)[0]?.checkIn ?? null;
}

export function lastCheckOut(record: AttendanceRecord): string | null {
  const sessions = getRecordSessions(record);
  if (!sessions.length || sessions.some((session) => !session.checkOut)) return null;
  return sessions[sessions.length - 1]?.checkOut ?? null;
}

export function getDisplayStatus(
  record: AttendanceRecord,
  requests: AttendanceCorrection[],
  today = dateKey(new Date())
): AttendanceDisplayStatus {
  if (requests.some((request) => request.recordId === record.id && request.status === "pending")) {
    return "pending-approval";
  }
  if (getOpenSession(record)) return record.date < today ? "missing-out" : "in-progress";
  return record.status;
}

export function getMonthlyRecords(records: AttendanceRecord[], month: string): AttendanceRecord[] {
  return records.filter((record) => record.date.startsWith(`${month}-`));
}

export function getAttendanceStats(records: AttendanceRecord[]) {
  const present = records.filter((item) => item.status === "present").length;
  const late = records.filter((item) => item.status === "late").length;
  const absent = records.filter((item) => item.status === "absent").length;
  const leave = records.filter((item) => item.status === "leave").length;
  const minutes = records.reduce((sum, item) => sum + workedMinutes(item), 0);
  const completed = records.filter((item) => item.sessions.some((session) => session.checkOut));
  const overtime = completed.reduce(
    (sum, item) => sum + Math.max(0, workedMinutes(item) - EXPECTED_DAILY_MINUTES),
    0
  );
  const eligible = present + late + absent;

  return {
    present,
    late,
    absent,
    leave,
    minutes,
    overtime,
    workedDays: completed.length,
    attendanceRate: eligible ? ((present + late) / eligible) * 100 : 0,
    averageMinutes: completed.length ? Math.round(minutes / completed.length) : 0,
  };
}

export function getWeeklyHours(records: AttendanceRecord[], month: string) {
  const start = fromMonthKey(month);
  const totalDays = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();

  return Array.from({ length: Math.ceil(totalDays / 7) }, (_, index) => {
    const completed = records.filter((record) => {
      const day = Number(record.date.slice(-2));
      return day > index * 7 &&
        day <= Math.min((index + 1) * 7, totalDays) &&
        record.sessions.some((session) => session.checkOut);
    });

    return {
      label: `Week ${index + 1}`,
      actual: completed.reduce((sum, item) => sum + workedMinutes(item), 0) / 60,
      expected: (completed.length * EXPECTED_DAILY_MINUTES) / 60,
    };
  });
}

function normalizeRecord(value: unknown): AttendanceRecord | null {
  if (!value || typeof value !== "object") return null;

  const item = value as Partial<AttendanceRecord>;

  if (
    typeof item.id !== "string" ||
    typeof item.date !== "string" ||
    !isValidDateKey(item.date) ||
    !["present", "late", "absent", "leave"].includes(String(item.status))
  ) return null;

  const workMode: WorkMode =
    item.workMode === "remote" || item.workMode === "field"
      ? item.workMode
      : "office";

  const sessions: AttendanceSession[] = Array.isArray(item.sessions)
    ? item.sessions
        .filter((session): session is AttendanceSession =>
          Boolean(
            session &&
            typeof session.id === "string" &&
            typeof session.checkIn === "string" &&
            (session.checkOut === null || typeof session.checkOut === "string") &&
            (session.checkInAt === null || typeof session.checkInAt === "string") &&
            (session.checkOutAt === null || typeof session.checkOutAt === "string")
          )
        )
        .map((session) => ({
          ...session,
          workMode: session.workMode || workMode,
        }))
    : item.checkIn
      ? [{
          id: `legacy-${item.id}`,
          checkIn: item.checkIn,
          checkOut: item.checkOut ?? null,
          checkInAt: item.checkInAt ?? null,
          checkOutAt: item.checkOutAt ?? null,
          workMode,
        }]
      : [];

  return {
    id: item.id,
    date: item.date,
    status: item.status!,
    sessions,
    checkIn: sessions[0]?.checkIn ?? null,
    checkOut: sessions.length && sessions.every((session) => session.checkOut)
      ? sessions[sessions.length - 1].checkOut
      : null,
    checkInAt: sessions[0]?.checkInAt ?? null,
    checkOutAt: sessions.length && sessions.every((session) => session.checkOut)
      ? sessions[sessions.length - 1].checkOutAt
      : null,
    workMode,
    remarks: typeof item.remarks === "string" ? item.remarks : "",
    updatedAt: typeof item.updatedAt === "string"
      ? item.updatedAt
      : new Date().toISOString(),
  };
}

function isCorrection(value: unknown): value is AttendanceCorrection {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<AttendanceCorrection>;
  return typeof item.id === "string" &&
    typeof item.recordId === "string" &&
    typeof item.sessionId === "string" &&
    typeof item.date === "string" &&
    typeof item.requestedCheckIn === "string" &&
    typeof item.requestedCheckOut === "string" &&
    ["pending", "approved", "rejected"].includes(String(item.status));
}

function generateSamples(now: Date): AttendanceRecord[] {
  const result: AttendanceRecord[] = [];
  const patterns: AttendanceStatus[] = [
    "present", "late", "present", "present", "absent",
    "present", "leave", "present", "late", "present",
  ];

  for (const offset of [1, 0]) {
    const start = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const total = offset
      ? new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
      : now.getDate() - 1;

    let index = 0;

    for (let day = 1; day <= total; day++) {
      const date = new Date(start.getFullYear(), start.getMonth(), day);
      if (date.getDay() === 0) continue;

      const status = patterns[index % patterns.length];
      const key = dateKey(date);
      const checkIn = status === "late"
        ? `09:${String(12 + day % 18).padStart(2, "0")}`
        : `08:${String(45 + day % 12).padStart(2, "0")}`;
      const checkOut = `17:${String(25 + day % 22).padStart(2, "0")}`;
      const worked = status === "present" || status === "late";

      const sessions: AttendanceSession[] = worked
        ? [{
            id: `seed-session-${key}`,
            checkIn,
            checkOut,
            checkInAt: null,
            checkOutAt: null,
            workMode: "office",
          }]
        : [];

      result.push({
        id: `demo-attendance-${key}`,
        date: key,
        status,
        sessions,
        checkIn: worked ? checkIn : null,
        checkOut: worked ? checkOut : null,
        checkInAt: null,
        checkOutAt: null,
        workMode: "office",
        remarks: status === "late"
          ? "Traffic delay"
          : status === "leave"
            ? "Annual leave"
            : "",
        updatedAt: date.toISOString(),
      });

      index++;
    }
  }
  return result;
}

export function readAttendanceWorkspace(): {
  records: AttendanceRecord[];
  corrections: AttendanceCorrection[];
} {
  if (typeof window === "undefined") {
    return { records: [], corrections: [] };
  }

  let records: AttendanceRecord[] = [];
  let corrections: AttendanceCorrection[] = [];

  try {
    const raw = window.localStorage.getItem(ATTENDANCE_STORAGE_KEY);

    if (raw) {
      const value: unknown = JSON.parse(raw);
      const stored = Array.isArray(value)
        ? { records: value, corrections: [] }
        : value;

      if (stored && typeof stored === "object") {
        const data = stored as {
          records?: unknown;
          corrections?: unknown;
        };
        if (Array.isArray(data.records)) {
          records = data.records
            .map(normalizeRecord)
            .filter((record): record is AttendanceRecord => record !== null);
        }
        if (Array.isArray(data.corrections)) {
          corrections = data.corrections.filter(isCorrection);
        }
      }
    }
  } catch (error) {
    console.error("Unable to load attendance", error);
  }

  try {
    if (window.localStorage.getItem(DEMO_SEED_KEY) !== "1") {
      const existing = new Set(records.map((record) => record.date));
      records = [
        ...records,
        ...generateSamples(new Date()).filter((record) => !existing.has(record.date)),
      ];
      writeAttendanceWorkspace(records, corrections);
      window.localStorage.setItem(DEMO_SEED_KEY, "1");
    }
  } catch (error) {
    console.error("Unable to initialize attendance", error);
  }

  return { records, corrections };
}

export function writeAttendanceWorkspace(
  records: AttendanceRecord[],
  corrections: AttendanceCorrection[]
) {
  window.localStorage.setItem(
    ATTENDANCE_STORAGE_KEY,
    JSON.stringify({ records, corrections })
  );
}

export function readAttendance(): AttendanceRecord[] {
  return readAttendanceWorkspace().records;
}

export function saveAttendance(records: AttendanceRecord[]): void {
  const { corrections } = readAttendanceWorkspace();
  writeAttendanceWorkspace(records, corrections);
}

function csvCell(value: string | number): string {
  const text = String(value);
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text)
    .replace(/"/g, '""')}"`;
}

export function exportAttendanceCsv(
  records: AttendanceRecord[],
  fileName: string
): void {
  const rows = [
    [
      "Date", "Check In", "Check Out", "Worked Hours",
      "Status", "Work Mode", "Remarks", "Sessions",
    ],
    ...[...records]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((record) => [
        record.date,
        timeLabel(firstCheckIn(record)),
        timeLabel(lastCheckOut(record)),
        durationLabel(workedMinutes(record)),
        record.status,
        record.workMode,
        record.remarks,
        record.sessions
          .map((session) =>
            `${timeLabel(session.checkIn)} - ${timeLabel(session.checkOut)}`
          )
          .join("; "),
      ]),
  ];

  const csv = "\ufeff" + rows
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
