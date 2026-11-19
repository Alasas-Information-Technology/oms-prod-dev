
import type {
  AttendanceCorrection,
  AttendanceRecord,
  AttendanceSession,
  WorkMode,
} from "@/lib/attendance";

const ROOT = "/api/attendance";
const ZONE = "Asia/Dubai";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PunchCoordinates = {
  latitude: number;
  longitude: number;
};

type JsonObject = Record<string, unknown>;

type ApiSession = {
  id: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  workMode: WorkMode;
};

type ApiRecord = {
  id: string;
  date: string;
  status: AttendanceRecord["status"];
  workMode: WorkMode;
  remarks: string;
  updatedAt: string | null;
  sessions: ApiSession[];
};

type ApiCorrection = {
  id: string;
  recordId: string;
  sessionId: string;
  date: string;
  reason: AttendanceCorrection["reason"];
  remarks: string;
  status: AttendanceCorrection["status"];
  submittedAt: string;
  reviewedAt: string | null;
  reviewerRemarks: string | null;
  originalCheckInAt: string | null;
  originalCheckOutAt: string | null;
  requestedCheckInAt: string;
  requestedCheckOutAt: string;
};

export type AttendanceCorrectionDetails =
  AttendanceCorrection & {
    originalCheckInAt: string | null;
    originalCheckOutAt: string | null;
    requestedCheckInAt: string;
    requestedCheckOutAt: string;
  };

let refreshPromise: Promise<boolean> | null = null;
let lastSuccessfulRefresh = 0;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  if (
    Date.now() - lastSuccessfulRefresh < 5000
  ) {
    return true;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(
        "/api/auth/refresh",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        },
      );

      if (!response.ok) {
        return false;
      }

      const payload: unknown = await response
        .json()
        .catch(() => null);

      const result =
        payload &&
        typeof payload === "object"
          ? (payload as JsonObject)
          : null;

      if (result?.success !== true) {
        return false;
      }

      lastSuccessfulRefresh = Date.now();
      return true;
    } catch {
      return false;
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

function dubaiParts(
  input: Date,
): Record<string, string> {
  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    },
  ).formatToParts(input);

  return Object.fromEntries(
    parts.map(({ type, value }) => [
      type,
      value,
    ]),
  );
}

export function dubaiDate(
  input: Date = new Date(),
): string {
  const p = dubaiParts(input);

  return `${p.year}-${p.month}-${p.day}`;
}

export function dubaiTime(
  iso: string | null | undefined,
): string | null {
  if (!iso) {
    return null;
  }

  const date = new Date(iso);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  const p = dubaiParts(date);

  return `${p.hour}:${p.minute}`;
}

export function dubaiDateTimeInput(
  iso: string | null | undefined,
  fallbackDate: string,
  fallbackTime = "",
): string {
  if (!iso) {
    return fallbackTime
      ? `${fallbackDate}T${fallbackTime}`
      : "";
  }

  const date = new Date(iso);

  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  return `${dubaiDate(date)}T${dubaiTime(iso)}`;
}

export function dubaiTimestamp(
  value: string,
): string {
  if (
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(
      value,
    )
  ) {
    throw new Error(
      "Enter a valid date and time.",
    );
  }

  const timestamp = `${value}:00+04:00`;

  if (
    !Number.isFinite(
      new Date(timestamp).getTime(),
    )
  ) {
    throw new Error(
      "Enter a valid date and time.",
    );
  }

  return timestamp;
}

function messageFromPayload(
  payload: unknown,
  status: number,
): string {
  const object =
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload)
      ? (payload as JsonObject)
      : null;

  const errorObject =
    object?.error &&
    typeof object.error === "object" &&
    !Array.isArray(object.error)
      ? (object.error as JsonObject)
      : null;

  const message =
    errorObject?.message ??
    object?.message;

  if (Array.isArray(message)) {
    return message.map(String).join("; ");
  }

  if (typeof message === "string") {
    return message;
  }

  if (status === 401) {
    return "Your login session has expired. Please sign in again.";
  }

  if (status === 403) {
    return "You do not have permission to perform this attendance action.";
  }

  return `Attendance request failed (HTTP ${status}).`;
}

async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const send = async (): Promise<Response> =>
    fetch(`${ROOT}${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body
          ? {
              "Content-Type":
                "application/json",
            }
          : {}),
        ...init?.headers,
      },
    });

  let response: Response;

  try {
    response = await send();
  } catch {
    throw new Error(
      "Cannot reach the OMS application. Check your connection.",
    );
  }

  if (response.status === 401) {
    const refreshed =
      await refreshAccessToken();

    if (!refreshed) {
      throw new Error(
        "Your OMS login session is no longer valid. Please sign in again.",
      );
    }

    try {
      response = await send();
    } catch {
      throw new Error(
        "Unable to reconnect to the Attendance API after refreshing your session.",
      );
    }
  }

  const payload: unknown = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Your OMS session could not be authenticated. Please sign in again.",
      );
    }

    throw new Error(
      messageFromPayload(
        payload,
        response.status,
      ),
    );
  }

  const obj =
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload)
      ? (payload as JsonObject)
      : null;

  if (
    obj?.success === true &&
    "data" in obj
  ) {
    return obj.data as T;
  }

  return payload as T;
}

function sessionFromApi(
  item: ApiSession,
): AttendanceSession {
  return {
    id: item.id,
    checkInAt: item.checkInAt,
    checkOutAt: item.checkOutAt,
    checkIn:
      dubaiTime(item.checkInAt) ?? "",
    checkOut: dubaiTime(
      item.checkOutAt,
    ),
    workMode: item.workMode,
  };
}

export function recordFromApi(
  item: ApiRecord,
): AttendanceRecord {
  const sessions = (
    item.sessions ?? []
  ).map(sessionFromApi);

  const completed =
    sessions.length > 0 &&
    sessions.every(
      (session) => session.checkOut,
    );

  const last =
    sessions[sessions.length - 1];

  return {
    id: item.id,
    date: item.date,
    status: item.status,
    workMode: item.workMode,
    remarks: item.remarks ?? "",
    updatedAt:
      item.updatedAt ??
      new Date().toISOString(),
    sessions,
    checkIn:
      sessions[0]?.checkIn ?? null,
    checkOut:
      completed
        ? last?.checkOut ?? null
        : null,
    checkInAt:
      sessions[0]?.checkInAt ?? null,
    checkOutAt:
      completed
        ? last?.checkOutAt ?? null
        : null,
  };
}

export function correctionFromApi(
  item: ApiCorrection,
): AttendanceCorrectionDetails {
  return {
    id: item.id,
    recordId: item.recordId,
    sessionId: item.sessionId,
    date: item.date,
    reason: item.reason,
    remarks: item.remarks,
    status: item.status,
    submittedAt: item.submittedAt,
    reviewedAt: item.reviewedAt,
    reviewerRemarks:
      item.reviewerRemarks ?? "",
    originalCheckIn:
      dubaiTime(
        item.originalCheckInAt,
      ) ?? "",
    originalCheckOut:
      dubaiTime(
        item.originalCheckOutAt,
      ),
    requestedCheckIn:
      dubaiTime(
        item.requestedCheckInAt,
      ) ?? "",
    requestedCheckOut:
      dubaiTime(
        item.requestedCheckOutAt,
      ) ?? "",
    originalCheckInAt:
      item.originalCheckInAt,
    originalCheckOutAt:
      item.originalCheckOutAt,
    requestedCheckInAt:
      item.requestedCheckInAt,
    requestedCheckOutAt:
      item.requestedCheckOutAt,
  };
}

export async function getAttendanceMonth(
  month: string,
) {
  const data = await api<{
    records: ApiRecord[];
    corrections: ApiCorrection[];
  }>(
    `/me?month=${encodeURIComponent(month)}`,
  );

  return {
    records: (
      data.records ?? []
    ).map(recordFromApi),
    corrections: (
      data.corrections ?? []
    ).map(correctionFromApi),
  };
}

export async function getPendingAttendanceCorrections() {
  const data = await api<ApiCorrection[]>(
    "/corrections/pending",
  );

  return (data ?? []).map(
    correctionFromApi,
  );
}

export function attendanceClockIn(
  workMode: WorkMode,
  location: PunchCoordinates,
  attendanceDate?: string,
) {
  return api("/clock-in", {
    method: "POST",
    body: JSON.stringify({
      workMode,
      latitude: location.latitude,
      longitude: location.longitude,
      ...(attendanceDate
        ? { attendanceDate }
        : {}),
    }),
  });
}

export function attendanceClockOut(
  location: PunchCoordinates,
) {
  return api("/clock-out", {
    method: "POST",
    body: JSON.stringify({
      latitude: location.latitude,
      longitude: location.longitude,
    }),
  });
}

export function attendanceManual(
  input: {
    date: string;
    status: AttendanceRecord["status"];
    workMode: WorkMode;
    checkInAt?: string;
    checkOutAt?: string;
    remarks: string;
  },
) {
  return api("/manual", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function attendanceRequestCorrection(
  input: {
    recordId: string;
    sessionId: string;
    requestedCheckInAt: string;
    requestedCheckOutAt: string;
    reason: AttendanceCorrection["reason"];
    remarks: string;
  },
) {
  return api("/corrections", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function attendanceReviewCorrection(
  id: string,
  decision: "approved" | "rejected",
  remarks: string,
) {
  const normalizedId = id.trim();

  if (!UUID_PATTERN.test(normalizedId)) {
    throw new Error(
      "The selected attendance correction has an invalid ID. Refresh the approval page.",
    );
  }

  return api(
    "/corrections/decision",
    {
      method: "POST",
      body: JSON.stringify({
        correctionId: normalizedId,
        decision,
        remarks,
      }),
    },
  );
}
