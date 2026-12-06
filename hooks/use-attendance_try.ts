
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
  isValidDateKey,
  getMonthlyRecords,
  getAttendanceStats,
  getOpenSession,
  getDisplayStatus,
  exportAttendanceCsv,
} from "@/lib/attendance";

import {
  attendanceClockIn,
  attendanceClockOut,
  attendanceManual,
  attendanceRequestCorrection,
  attendanceReviewCorrection,
  dubaiDate,
  dubaiTimestamp,
  getAttendanceMonth,
  getPendingAttendanceCorrections,
  type AttendanceCorrectionDetails,
  type PunchCoordinates,
} from "@/lib/api/attendance";

type ManualInput = AttendanceInput & {
  checkOutDate?: string;
};

type RegularizationInput = CorrectionInput & {
  requestedCheckInAt: string;
  requestedCheckOutAt: string;
};

const ACTIVE_LIMIT_MS = 18 * 60 * 60 * 1000;

function getPunchLocation(): Promise<PunchCoordinates> {
  if (
    typeof window === "undefined" ||
    !window.isSecureContext
  ) {
    return Promise.reject(
      new Error(
        "Location requires HTTPS or localhost. Clock-in/out was not saved.",
      ),
    );
  }

  if (!navigator.geolocation) {
    return Promise.reject(
      new Error(
        "This browser does not support location. Clock-in/out was not saved.",
      ),
    );
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const {
          latitude,
          longitude,
        } = position.coords;

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          reject(
            new Error(
              "Invalid location received. Clock-in/out was not saved.",
            ),
          );
          return;
        }

        resolve({
          latitude: Number(latitude.toFixed(6)),
          longitude: Number(longitude.toFixed(6)),
        });
      },
      (error) => {
        const message =
          error.code === 1
            ? "Location permission is required to clock in or out. Allow location access in your browser."
            : error.code === 2
              ? "Unable to determine your location. Enable device location and try again."
              : error.code === 3
                ? "Location request timed out. Move to a place with a better signal and retry."
                : "Unable to obtain location. Clock-in/out was not saved.";

        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  });
}

function previousDay(date: string): string {
  const value = new Date(
    `${date}T00:00:00Z`,
  );

  value.setUTCDate(
    value.getUTCDate() - 1,
  );

  return value
    .toISOString()
    .slice(0, 10);
}

export function useAttendance() {
  const [ready, setReady] =
    React.useState(false);

  const [busy, setBusy] =
    React.useState(false);

  const [records, setRecords] =
    React.useState<AttendanceRecord[]>([]);

  const [corrections, setCorrections] =
    React.useState<AttendanceCorrection[]>([]);

  const [
    managerCorrections,
    setManagerCorrections,
  ] = React.useState<
    AttendanceCorrectionDetails[]
  >([]);

  const [loadError, setLoadError] =
    React.useState<string | null>(null);

  const [managerError, setManagerError] =
    React.useState<string | null>(null);

  const [now, setNow] =
    React.useState(() => new Date());

  const [month, setMonth] =
    React.useState(() =>
      dubaiDate().slice(0, 7),
    );

  const [selectedDate, setSelectedDate] =
    React.useState<string | null>(null);

  const [tab, setTab] =
    React.useState<AttendanceTab>("mine");

  const [statusFilter, setStatusFilter] =
    React.useState<AttendanceFilter>("all");

  const [query, setQuery] =
    React.useState("");

  const [workMode, setWorkMode] =
    React.useState<WorkMode>("office");

  const [
    usePreviousWorkDate,
    setUsePreviousWorkDate,
  ] = React.useState(false);

  const [dialogOpen, setDialogOpen] =
    React.useState(false);

  const [
    correctionRecord,
    setCorrectionRecord,
  ] = React.useState<AttendanceRecord | null>(
    null,
  );

  const loadNumber = React.useRef(0);

  const reload = React.useCallback(async () => {
    const run = ++loadNumber.current;
    const today = dubaiDate();

    const months = [
      ...new Set([
        month,
        today.slice(0, 7),
        previousDay(today).slice(0, 7),
      ]),
    ];

    setReady(false);

    const [mine, pending] =
      await Promise.allSettled([
        Promise.all(
          months.map(getAttendanceMonth),
        ),
        getPendingAttendanceCorrections(),
      ]);

    if (loadNumber.current !== run) {
      return;
    }

    if (mine.status === "fulfilled") {
      const deduplicated =
        new Map<string, AttendanceRecord>();

      for (const result of mine.value) {
        for (const record of result.records) {
          deduplicated.set(
            record.id,
            record,
          );
        }
      }

      setRecords([
        ...deduplicated.values(),
      ]);

      setCorrections(
        mine.value[0]?.corrections ?? [],
      );

      setLoadError(null);
    } else {
      setRecords([]);
      setCorrections([]);

      setLoadError(
        mine.reason instanceof Error
          ? mine.reason.message
          : "Unable to load attendance.",
      );
    }

    if (pending.status === "fulfilled") {
      setManagerCorrections(
        pending.value,
      );

      setManagerError(null);
    } else {
      setManagerCorrections([]);

      setManagerError(
        pending.reason instanceof Error
          ? pending.reason.message
          : "Unable to load manager approvals.",
      );
    }

    setReady(true);
  }, [month]);

  React.useEffect(() => {
    void reload();

    return () => {
      loadNumber.current += 1;
    };
  }, [reload]);

  React.useEffect(() => {
    const timer = window.setInterval(
      () => setNow(new Date()),
      1000,
    );

    return () =>
      window.clearInterval(timer);
  }, []);

  const today = dubaiDate(now);
  const previous = previousDay(today);

  const previousRecord = records.find(
    (record) => record.date === previous,
  );

  const previousLast =
    previousRecord?.sessions[
      previousRecord.sessions.length - 1
    ];

  const canContinuePrevious = Boolean(
    previousLast?.checkOutAt &&
      dubaiDate(
        new Date(previousLast.checkOutAt),
      ) === today &&
      now.getTime() -
        Date.parse(
          previousLast.checkOutAt,
        ) <
        ACTIVE_LIMIT_MS &&
      !records.some(
        (record) => record.date === today,
      ),
  );

  const activeRecord =
    records.find((record) => {
      const open = getOpenSession(record);

      if (!open?.checkInAt) {
        return false;
      }

      const age =
        now.getTime() -
        Date.parse(open.checkInAt);

      return (
        age >= 0 &&
        age <= ACTIVE_LIMIT_MS
      );
    }) ?? null;

  const activeSession = activeRecord
    ? getOpenSession(activeRecord)
    : null;

  const todayRecord =
    activeRecord ??
    records.find(
      (record) => record.date === today,
    ) ??
    null;

  const monthlyRecords = React.useMemo(
    () => getMonthlyRecords(records, month),
    [records, month],
  );

  const stats = React.useMemo(
    () => getAttendanceStats(monthlyRecords),
    [monthlyRecords],
  );

  const filteredRecords = React.useMemo(
    () =>
      monthlyRecords
        .filter((record) => {
          if (
            selectedDate &&
            record.date !== selectedDate
          ) {
            return false;
          }

          const display = getDisplayStatus(
            record,
            corrections,
            activeRecord?.date ?? today,
          );

          if (
            statusFilter !== "all" &&
            statusFilter !== display
          ) {
            return false;
          }

          return `${record.date} ${record.status} ${display} ${record.remarks} ${record.workMode}`
            .toLowerCase()
            .includes(
              query.trim().toLowerCase(),
            );
        })
        .sort((a, b) =>
          b.date.localeCompare(a.date),
        ),
    [
      monthlyRecords,
      selectedDate,
      corrections,
      activeRecord,
      today,
      statusFilter,
      query,
    ],
  );

  function changeMonth(value: string) {
    if (
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(
        value,
      )
    ) {
      return;
    }

    setMonth(value);
    setSelectedDate(null);
  }

  function chooseDay(value: string) {
    if (!isValidDateKey(value)) {
      return;
    }

    if (
      value.slice(0, 7) !== month
    ) {
      setMonth(
        value.slice(0, 7),
      );
    }

    setSelectedDate(
      (old) =>
        old === value ? null : value,
    );
  }

  async function mutate(
    operation: () => Promise<unknown>,
    success: string,
  ): Promise<boolean> {
    if (busy) {
      return false;
    }

    setBusy(true);

    try {
      await operation();

      toast.success(success);

      await reload();

      return true;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save attendance.",
      );

      return false;
    } finally {
      setBusy(false);
    }
  }

  async function clockIn() {
    if (activeSession) {
      toast.error(
        "Clock out of the active session first.",
      );
      return;
    }

    const date =
      usePreviousWorkDate &&
      canContinuePrevious
        ? previous
        : undefined;

    const ok = await mutate(
      async () =>
        attendanceClockIn(
          workMode,
          await getPunchLocation(),
          date,
        ),
      "Checked in successfully.",
    );

    if (ok) {
      setUsePreviousWorkDate(false);

      setMonth(
        (date ?? today).slice(0, 7),
      );

      setSelectedDate(null);
    }
  }

  async function clockOut() {
    if (!activeSession) {
      toast.error(
        "No active clock-in found.",
      );
      return;
    }

    await mutate(
      async () =>
        attendanceClockOut(
          await getPunchLocation(),
        ),
      "Checked out successfully.",
    );
  }

  function openCreate() {
    setDialogOpen(true);
  }

  async function saveEntry(
    input: ManualInput,
  ): Promise<boolean> {
    if (
      !isValidDateKey(input.date) ||
      input.date > today
    ) {
      toast.error(
        "Select a valid attendance date.",
      );

      return false;
    }

    const timed =
      input.status === "present" ||
      input.status === "late";

    let checkInAt: string | undefined;
    let checkOutAt: string | undefined;

    try {
      if (timed) {
        if (!input.checkIn) {
          throw new Error(
            "Check-in time is required.",
          );
        }

        checkInAt = dubaiTimestamp(
          `${input.date}T${input.checkIn}`,
        );

        if (input.checkOut) {
          checkOutAt = dubaiTimestamp(
            `${input.checkOutDate ?? input.date}T${input.checkOut}`,
          );

          if (
            Date.parse(checkOutAt) <=
            Date.parse(checkInAt)
          ) {
            throw new Error(
              "Check-out must be after check-in, including the date.",
            );
          }
        }
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Invalid attendance times.",
      );

      return false;
    }

    const ok = await mutate(
      () =>
        attendanceManual({
          date: input.date,
          status: input.status,
          workMode: input.workMode,
          checkInAt,
          checkOutAt,
          remarks: input.remarks.trim(),
        }),
      "Attendance recorded.",
    );

    if (ok) {
      setDialogOpen(false);

      setMonth(
        input.date.slice(0, 7),
      );

      setSelectedDate(null);
    }

    return ok;
  }

  function openCorrection(
    record: AttendanceRecord,
  ) {
    setCorrectionRecord(record);
  }

  async function submitCorrection(
    input: RegularizationInput,
  ): Promise<boolean> {
    const record = records.find(
      (item) =>
        item.id === input.recordId,
    );

    const session =
      record?.sessions.find(
        (item) =>
          item.id === input.sessionId,
      );

    if (!record || !session) {
      toast.error(
        "Attendance session not found.",
      );

      return false;
    }

    if (
      corrections.some(
        (item) =>
          item.sessionId ===
            input.sessionId &&
          item.status === "pending",
      )
    ) {
      toast.error(
        "A correction is already awaiting approval.",
      );

      return false;
    }

    const ok = await mutate(
      () =>
        attendanceRequestCorrection({
          recordId: input.recordId,
          sessionId: input.sessionId,
          requestedCheckInAt:
            input.requestedCheckInAt,
          requestedCheckOutAt:
            input.requestedCheckOutAt,
          reason: input.reason,
          remarks: input.remarks.trim(),
        }),
      "Correction sent to your line manager.",
    );

    if (ok) {
      setCorrectionRecord(null);
    }

    return ok;
  }

  async function reviewCorrection(
    id: string,
    decision: "approved" | "rejected",
    remarks: string,
  ): Promise<boolean> {
    if (
      decision === "rejected" &&
      !remarks.trim()
    ) {
      toast.error(
        "A rejection reason is required.",
      );

      return false;
    }

    return mutate(
      () =>
        attendanceReviewCorrection(
          id,
          decision,
          remarks.trim(),
        ),
      decision === "approved"
        ? "Correction approved."
        : "Correction rejected.",
    );
  }

  function exportMonth() {
    exportAttendanceCsv(
      monthlyRecords,
      `Attendance_${month}.csv`,
    );
  }

  function exportFiltered() {
    exportAttendanceCsv(
      filteredRecords,
      `My_Attendance_${month}.csv`,
    );
  }

  const elapsedSeconds =
    activeSession?.checkInAt
      ? Math.max(
          0,
          Math.floor(
            (now.getTime() -
              Date.parse(
                activeSession.checkInAt,
              )) /
              1000,
          ),
        )
      : 0;

  return {
    ready,
    busy,
    loadError,
    managerError,
    records,
    corrections,
    managerCorrections,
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
    canContinuePrevious,
    usePreviousWorkDate,
    setUsePreviousWorkDate,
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
