
import { isAxiosError } from "axios";

import api from "@/lib/api/axios";

export type WorkReviewStatus =
  | "pending"
  | "inquiry"
  | "accepted";

export type WorkEntry = {
  id: string;
  date: string;
  details: string;
  reviewStatus: WorkReviewStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  payrollDecision:
    | "no_deduction"
    | "recommend_deduction"
    | null;
  payrollReason: string | null;
  payrollDecidedAt: string | null;
  createdAt: string | null;
  submittedAt: string | null;
  updatedAt: string | null;
};

export type WorkEntryInput = Pick<
  WorkEntry,
  "date" | "details"
>;

type ApiWorkEntry = {
  id: string;
  employeeId: string;
  date: string;
  details: string;
  reviewStatus: string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  payrollDecision?: string | null;
  payrollReason?: string | null;
  payrollDecidedAt?: string | null;
  createdAt?: string | null;
  submittedAt?: string | null;
  updatedAt?: string | null;
};

type WorkListResponse = {
  employeeId: string;
  month: string | null;
  total: number;
  reports: ApiWorkEntry[];
};

type WorkSaveResponse = {
  success: boolean;
  message: string;
  report: ApiWorkEntry;
};

type WorkDeleteResponse = {
  success: boolean;
  message: string;
  date: string;
};

type ApiErrorBody = {
  message?: string | string[];
  error?:
    | string
    | {
        message?: string | string[];
      };
};

const API_ROOT = "/work-management";

function unwrapResponse<T>(value: unknown): T {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    const result = value as Record<
      string,
      unknown
    >;

    if (
      result.success === true &&
      "data" in result
    ) {
      return result.data as T;
    }
  }

  return value as T;
}

function errorText(
  value: string | string[] | undefined,
): string | null {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(String).join("; ");
  }

  return null;
}

export function workApiError(
  error: unknown,
): string {
  if (isAxiosError(error)) {
    const body = error.response
      ?.data as ApiErrorBody | undefined;

    const nestedError =
      body?.error &&
      typeof body.error === "object"
        ? body.error
        : null;

    const message =
      errorText(nestedError?.message) ??
      errorText(body?.message);

    if (message) {
      return message;
    }

    switch (error.response?.status) {
      case 400:
        return "Check the work details and try again.";

      case 401:
        return "Your OMS session has expired. Please sign in again.";

      case 403:
        return "Your account is not linked to an active employee.";

      case 404:
        return "The Work Management endpoint or report was not found.";

      case 409:
        return "This work report cannot be changed in its current status.";

      case 502:
        return "Cannot connect to the OMS backend. Check that the backend server is running.";

      default:
        return (
          error.message ||
          "Work Management request failed."
        );
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to complete the Work Management request.";
}

export function todayWorkDate(): string {
  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Asia/Dubai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    },
  ).formatToParts(new Date());

  const part = (name: string) =>
    parts.find(
      (item) => item.type === name,
    )?.value ?? "";

  return (
    `${part("year")}-` +
    `${part("month")}-` +
    `${part("day")}`
  );
}

export function validWorkDate(
  value: string,
): boolean {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const parsed = new Date(
    `${value}T00:00:00.000Z`,
  );

  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function formatWorkDate(
  value: string,
): string {
  if (!validWorkDate(value)) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "en-GB",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(
    new Date(`${value}T12:00:00.000Z`),
  );
}

function nullableText(
  value: unknown,
): string | null {
  return typeof value === "string" &&
    value.trim()
    ? value
    : null;
}

function normalizeEntry(
  value: ApiWorkEntry,
): WorkEntry {
  if (
    !value ||
    typeof value.id !== "string" ||
    !value.id ||
    typeof value.date !== "string" ||
    !validWorkDate(value.date) ||
    typeof value.details !== "string"
  ) {
    throw new Error(
      "The OMS API returned an invalid daily work report.",
    );
  }

  let status: WorkReviewStatus = "pending";

  if (value.reviewStatus === "accepted") {
    status = "accepted";
  } else if (
    value.reviewStatus === "inquiry" ||
    value.reviewStatus === "clarification"
  ) {
    status = "inquiry";
  }

  return {
    id: value.id,
    date: value.date,
    details: value.details,
    reviewStatus: status,

    reviewNote:
      nullableText(value.reviewNote),

    reviewedAt:
      nullableText(value.reviewedAt),

    payrollDecision:
      value.payrollDecision ===
        "no_deduction" ||
      value.payrollDecision ===
        "recommend_deduction"
        ? value.payrollDecision
        : null,

    payrollReason:
      nullableText(value.payrollReason),

    payrollDecidedAt:
      nullableText(value.payrollDecidedAt),

    createdAt:
      nullableText(value.createdAt),

    submittedAt:
      nullableText(value.submittedAt),

    updatedAt:
      nullableText(value.updatedAt),
  };
}

function validateInput(
  input: WorkEntryInput,
): WorkEntryInput {
  if (
    !validWorkDate(input.date) ||
    input.date > todayWorkDate()
  ) {
    throw new Error(
      "Choose a valid work date that is not in the future.",
    );
  }

  const details = input.details.trim();

  if (
    !details ||
    details.length > 12000
  ) {
    throw new Error(
      "Enter 1 to 12,000 characters describing your work.",
    );
  }

  return {
    date: input.date,
    details,
  };
}

export async function loadWorkEntries(
  month?: string,
): Promise<WorkEntry[]> {
  try {
    const params = month
      ? `?month=${encodeURIComponent(month)}`
      : "";

    const response = await api.get<unknown>(
      `${API_ROOT}/me${params}`,
    );

    const payload =
      unwrapResponse<WorkListResponse>(
        response.data,
      );

    if (
      !payload ||
      !Array.isArray(payload.reports)
    ) {
      throw new Error(
        "The Work Management API returned an unexpected response.",
      );
    }

    return payload.reports
      .map(normalizeEntry)
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date),
      );
  } catch (error) {
    throw new Error(workApiError(error));
  }
}

export async function saveWorkEntry(
  input: WorkEntryInput,
  original?: WorkEntry,
): Promise<WorkEntry> {
  const valid = validateInput(input);

  if (
    original?.reviewStatus === "accepted"
  ) {
    throw new Error(
      "This day's work has been accepted and cannot be edited.",
    );
  }

  if (
    original &&
    original.date !== valid.date
  ) {
    throw new Error(
      "You cannot change the date of an existing work report.",
    );
  }

  try {
    const response = original
      ? await api.patch<unknown>(
          `${API_ROOT}/me/${encodeURIComponent(
            original.date,
          )}`,
          {
            details: valid.details,
          },
        )
      : await api.post<unknown>(
          `${API_ROOT}/me`,
          valid,
        );

    const payload =
      unwrapResponse<WorkSaveResponse>(
        response.data,
      );

    if (!payload?.report) {
      throw new Error(
        "The backend did not return the saved work report.",
      );
    }

    return normalizeEntry(
      payload.report,
    );
  } catch (error) {
    throw new Error(workApiError(error));
  }
}

export async function deleteWorkEntry(
  date: string,
): Promise<void> {
  if (!validWorkDate(date)) {
    throw new Error(
      "The selected work date is invalid.",
    );
  }

  try {
    const response =
      await api.delete<unknown>(
        `${API_ROOT}/me/${encodeURIComponent(
          date,
        )}`,
      );

    const payload =
      unwrapResponse<WorkDeleteResponse>(
        response.data,
      );

    if (
      !payload ||
      payload.success !== true
    ) {
      throw new Error(
        "The backend did not confirm deletion.",
      );
    }
  } catch (error) {
    throw new Error(workApiError(error));
  }
}
