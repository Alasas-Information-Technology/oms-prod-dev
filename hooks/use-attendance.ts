
"use client";

import * as React from "react";
import { toast } from "sonner";

import {
  type AttendanceRecord,
  type AttendanceInput,
  type AttendanceFilter,
  type AttendanceTab,
  type AttendanceCorrection,
  type CorrectionInput,
  type WorkMode,
  type AttendanceSession,
  clockTime,
  dateKey,
  monthKey,
  minutesFromTime,
  isValidDateKey,
  readAttendanceWorkspace,
  writeAttendanceWorkspace,
  getMonthlyRecords,
  getAttendanceStats,
  getOpenSession,
  getDisplayStatus,
  firstCheckIn,
  lastCheckOut,
  exportAttendanceCsv,
} from "@/lib/attendance";

function rollup(record: AttendanceRecord): AttendanceRecord {
  return {
    ...record,
    checkIn: firstCheckIn(record),
    checkOut: lastCheckOut(record),
    checkInAt: record.sessions[0]?.checkInAt ?? null,
    checkOutAt:
      record.sessions.length &&
      record.sessions.every((session) => session.checkOut)
        ? record.sessions[record.sessions.length - 1].checkOutAt
        : null,
  };
}

export function useAttendance() {
  const [ready, setReady] = React.useState(false);
  const [records, setRecords] = React.useState<AttendanceRecord[]>([]);
  const [corrections, setCorrections] = React.useState<AttendanceCorrection[]>([]);
  const [now, setNow] = React.useState(() => new Date());
  const [month, setMonth] = React.useState(() => monthKey(new Date()));
  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<AttendanceTab>("mine");
  const [statusFilter, setStatusFilter] = React.useState<AttendanceFilter>("all");
  const [query, setQuery] = React.useState("");
  const [workMode, setWorkMode] = React.useState<WorkMode>("office");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [correctionRecord, setCorrectionRecord] =
    React.useState<AttendanceRecord | null>(null);

  React.useEffect(() => {
    const load = () => {
      const saved = readAttendanceWorkspace();
      setRecords(saved.records);
      setCorrections(saved.corrections);
      setReady(true);
    };

    load();

    const timer = window.setInterval(() => setNow(new Date()), 1000);

    const storageListener = (event: StorageEvent) => {
      if (event.key === "diez-oms-attendance-v1") load();
    };

    window.addEventListener("storage", storageListener);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", storageListener);
    };
  }, []);

  const today = dateKey(now);
  const todayRecord =
    records.find((record) => record.date === today) ?? null;

  const activeSession = todayRecord ? getOpenSession(todayRecord) : null;
  const activeRecord = activeSession ? todayRecord : null;

  const monthlyRecords = React.useMemo(
    () => getMonthlyRecords(records, month),
    [records, month]
  );

  const stats = React.useMemo(
    () => getAttendanceStats(monthlyRecords),
    [monthlyRecords]
  );

  const filteredRecords = React.useMemo(
    () =>
      monthlyRecords
        .filter((record) => {
          if (selectedDate && record.date !== selectedDate) return false;

          const display = getDisplayStatus(record, corrections, today);

          if (statusFilter !== "all" && statusFilter !== display) {
            return false;
          }

          return `${record.date} ${record.status} ${display} ${record.remarks} ${record.workMode}`
            .toLowerCase()
            .includes(query.trim().toLowerCase());
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [monthlyRecords, selectedDate, corrections, today, statusFilter, query]
  );

  function persist(
    nextRecords: AttendanceRecord[],
    nextCorrections = corrections
  ): boolean {
    try {
      writeAttendanceWorkspace(nextRecords, nextCorrections);
      setRecords(nextRecords);
      setCorrections(nextCorrections);
      return true;
    } catch (error) {
      console.error("Unable to save attendance", error);
      toast.error("Unable to save your changes.");
      return false;
    }
  }

  function changeMonth(value: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return;
    setMonth(value);
    setSelectedDate(null);
  }

  function chooseDay(value: string) {
    if (!isValidDateKey(value)) return;
    if (value.slice(0, 7) !== month) setMonth(value.slice(0, 7));
    setSelectedDate((old) => old === value ? null : value);
  }

  function clockIn() {
    const current = new Date();
    const key = dateKey(current);
    const previous = records.find((record) => record.date === key);

    if (previous && getOpenSession(previous)) {
      toast.error("You are already clocked in.");
      return;
    }

    const session: AttendanceSession = {
      id: crypto.randomUUID(),
      checkIn: clockTime(current),
      checkOut: null,
      checkInAt: current.toISOString(),
      checkOutAt: null,
      workMode,
    };

    const next = previous
      ? records.map((record) =>
          record.id === previous.id
            ? rollup({
                ...record,
                status: record.status === "late" ? "late" : "present",
                sessions: [...record.sessions, session],
                updatedAt: current.toISOString(),
              })
            : record
        )
      : [
          ...records,
          rollup({
            id: crypto.randomUUID(),
            date: key,
            status: "present",
            checkIn: null,
            checkOut: null,
            checkInAt: null,
            checkOutAt: null,
            sessions: [session],
            workMode,
            remarks: "",
            updatedAt: current.toISOString(),
          }),
        ];

    if (persist(next)) {
      setMonth(key.slice(0, 7));
      setSelectedDate(null);
      toast.success("Checked in successfully.");
    }
  }

  function clockOut() {
    const current = new Date();
    const key = dateKey(current);
    const record = records.find((item) => item.date === key);
    const open = record ? getOpenSession(record) : null;

    if (!record || !open) {
      toast.error("No active check-in for today.");
      return;
    }

    const next = records.map((item) =>
      item.id !== record.id
        ? item
        : rollup({
            ...item,
            updatedAt: current.toISOString(),
            sessions: item.sessions.map((session) =>
              session.id === open.id
                ? {
                    ...session,
                    checkOut: clockTime(current),
                    checkOutAt: current.toISOString(),
                  }
                : session
            ),
          })
    );

    if (persist(next)) {
      toast.success("Checked out. You can clock in again whenever needed.");
    }
  }

  function openCreate() {
    setDialogOpen(true);
  }

  function saveEntry(input: AttendanceInput): boolean {
    if (
      !isValidDateKey(input.date) ||
      input.date > today ||
      !["present", "late", "absent", "leave"].includes(input.status)
    ) {
      toast.error("Enter a valid date and status.");
      return false;
    }

    if (records.some((item) => item.date === input.date)) {
      toast.error("An entry already exists for this day. Request a correction instead.");
      return false;
    }

    const requiresTime =
      input.status === "present" || input.status === "late";

    const start = minutesFromTime(input.checkIn);
    const end = minutesFromTime(input.checkOut);

    if (
      requiresTime &&
      (!Number.isFinite(start) ||
        (input.checkOut && (!Number.isFinite(end) || end <= start)))
    ) {
      toast.error("Enter valid check-in and check-out times.");
      return false;
    }

    const sessions: AttendanceSession[] = requiresTime
      ? [{
          id: crypto.randomUUID(),
          checkIn: input.checkIn,
          checkOut: input.checkOut || null,
          checkInAt: null,
          checkOutAt: null,
          workMode: input.workMode,
        }]
      : [];

    const record: AttendanceRecord = rollup({
      id: crypto.randomUUID(),
      date: input.date,
      status: input.status,
      sessions,
      checkIn: null,
      checkOut: null,
      checkInAt: null,
      checkOutAt: null,
      workMode: input.workMode,
      remarks: input.remarks.trim(),
      updatedAt: new Date().toISOString(),
    });

    if (!persist([...records, record])) return false;

    setMonth(input.date.slice(0, 7));
    setSelectedDate(null);
    setDialogOpen(false);
    toast.success("Attendance recorded.");
    return true;
  }

  function openCorrection(record: AttendanceRecord) {
    setCorrectionRecord(record);
  }

  function submitCorrection(input: CorrectionInput): boolean {
    const record = records.find((item) => item.id === input.recordId);
    const session = record?.sessions.find(
      (item) => item.id === input.sessionId
    );

    if (!record || !session) {
      toast.error("Attendance session not found.");
      return false;
    }

    if (record.date === today && !session.checkOut) {
      toast.error("Clock out of the active session before requesting a correction.");
      return false;
    }

    if (
      corrections.some(
        (item) =>
          item.sessionId === session.id &&
          item.status === "pending"
      )
    ) {
      toast.error("A correction for this session is already awaiting approval.");
      return false;
    }

    const start = minutesFromTime(input.requestedCheckIn);
    const end = minutesFromTime(input.requestedCheckOut);

    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      toast.error("The corrected clock-out must be after clock-in.");
      return false;
    }

    if (!input.remarks.trim()) {
      toast.error("Enter a reason in the remarks field.");
      return false;
    }

    const correction: AttendanceCorrection = {
      ...input,
      remarks: input.remarks.trim(),
      id: crypto.randomUUID(),
      date: record.date,
      originalCheckIn: session.checkIn,
      originalCheckOut: session.checkOut,
      status: "pending",
      submittedAt: new Date().toISOString(),
      reviewedAt: null,
      reviewerRemarks: "",
    };

    if (!persist(records, [correction, ...corrections])) return false;

    setCorrectionRecord(null);
    toast.success("Correction submitted for line manager approval.");
    return true;
  }

  function reviewCorrection(
    id: string,
    decision: "approved" | "rejected",
    remarks: string
  ): boolean {
    const request = corrections.find((item) => item.id === id);

    if (!request || request.status !== "pending") return false;

    if (decision === "rejected" && !remarks.trim()) {
      toast.error("Enter a rejection reason.");
      return false;
    }

    const record = records.find(
      (item) => item.id === request.recordId
    );

    const session = record?.sessions.find(
      (item) => item.id === request.sessionId
    );

    if (!record || !session) {
      toast.error("Original attendance record was not found.");
      return false;
    }

    const nextRecords =
      decision === "approved"
        ? records.map((item) =>
            item.id !== record.id
              ? item
              : rollup({
                  ...item,
                  sessions: item.sessions.map((segment) =>
                    segment.id !== session.id
                      ? segment
                      : {
                          ...segment,
                          checkIn: request.requestedCheckIn,
                          checkOut: request.requestedCheckOut,
                          checkInAt: null,
                          checkOutAt: null,
                        }
                  ),
                  updatedAt: new Date().toISOString(),
                })
          )
        : records;

    const nextRequests = corrections.map((item) =>
      item.id !== id
        ? item
        : {
            ...item,
            status: decision,
            reviewedAt: new Date().toISOString(),
            reviewerRemarks: remarks.trim(),
          }
    );

    if (!persist(nextRecords, nextRequests)) return false;

    toast.success(
      decision === "approved" ? "Correction approved." : "Correction rejected."
    );

    return true;
  }

  function exportMonth() {
    exportAttendanceCsv(monthlyRecords, `Attendance_${month}.csv`);
  }

  function exportFiltered() {
    exportAttendanceCsv(filteredRecords, `My_Attendance_${month}.csv`);
  }

  const elapsedSeconds = activeSession?.checkInAt
    ? Math.max(
        0,
        Math.floor(
          (now.getTime() - Date.parse(activeSession.checkInAt)) / 1000
        )
      )
    : 0;

  return {
    ready,
    records,
    corrections,
    now,
    today,
    month,
    selectedDate,
    tab,
    statusFilter,
    query,
    workMode,
    dialogOpen,
    correctionRecord,
    todayRecord,
    activeRecord,
    activeSession,
    monthlyRecords,
    filteredRecords,
    stats,
    elapsedSeconds,
    changeMonth,
    chooseDay,
    setSelectedDate,
    setTab,
    setStatusFilter,
    setQuery,
    setWorkMode,
    setDialogOpen,
    setCorrectionRecord,
    clockIn,
    clockOut,
    openCreate,
    saveEntry,
    openCorrection,
    submitCorrection,
    reviewCorrection,
    exportMonth,
    exportFiltered,
  };
}
