
export type AttendanceApprovalStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface AttendanceApprovalRequest {
  id: string;
  recordId: string;
  sessionId: string;

  employeeId: string;
  employeeCode: string | null;
  employeeName: string;

  date: string;

  originalCheckInAt: string | null;
  originalCheckOutAt: string | null;

  requestedCheckInAt: string | null;
  requestedCheckOutAt: string | null;

  reason: string;
  remarks: string;

  status: AttendanceApprovalStatus;

  submittedAt: string | null;
  reviewedAt: string | null;
  reviewerRemarks: string;
}

type ApiEnvelope = {
  success?: boolean;
  data?: unknown;
  message?: string | string[];
  error?: {
    message?: string | string[];
  };
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeCorrectionId(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error(
      "The server returned a correction without a valid ID.",
    );
  }

  const normalized = value
    .trim()
    .replace(/^\{|\}$/g, "");

  if (!UUID_PATTERN.test(normalized)) {
    throw new Error(
      "The server returned an invalid correction ID. Refresh the approval screen.",
    );
  }

  return normalized;
}

function normalizeRequest(
  value: unknown,
): AttendanceApprovalRequest {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(
      "Invalid attendance approval record received.",
    );
  }

  const row = value as AttendanceApprovalRequest;

  return {
    ...row,
    id: normalizeCorrectionId(row.id),
    employeeName:
      row.employeeName || "Unnamed Employee",
    employeeCode: row.employeeCode ?? null,
    remarks: row.remarks ?? "",
    reviewerRemarks: row.reviewerRemarks ?? "",
  };
}

export async function getManagerAttendanceApprovals(): Promise<
  AttendanceApprovalRequest[]
> {
  let response: Response;

  try {
    response = await fetch(
      "/api/attendance/corrections/assigned",
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      },
    );
  } catch {
    throw new Error(
      "Unable to connect to the OMS attendance server.",
    );
  }

  const payload: unknown = await response
    .json()
    .catch(() => null);

  const envelope =
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload)
      ? (payload as ApiEnvelope)
      : null;

  if (!response.ok) {
    const message =
      envelope?.error?.message ??
      envelope?.message;

    throw new Error(
      Array.isArray(message)
        ? message.join("; ")
        : typeof message === "string"
          ? message
          : response.status === 401
            ? "Your session has expired. Please log in again."
            : `Unable to load attendance approvals (HTTP ${response.status}).`,
    );
  }

  const data =
    envelope && "data" in envelope
      ? envelope.data
      : payload;

  if (!Array.isArray(data)) {
    throw new Error(
      "Unexpected response from the Attendance Approvals API.",
    );
  }

  return data.map(normalizeRequest);
}
