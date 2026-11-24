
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

const STORAGE_PREFIX = "diez-oms-work-management-v1:";

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function todayWorkDate(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (name: string) =>
    parts.find((value) => value.type === name)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function validWorkDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T12:00:00.000Z`);

  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function formatWorkDate(value: string): string {
  if (!validWorkDate(value)) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value
    : null;
}

function normalizeEntry(value: unknown): WorkEntry | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;

  if (
    typeof record.date !== "string" ||
    !validWorkDate(record.date) ||
    typeof record.details !== "string"
  ) {
    return null;
  }

  const status: WorkReviewStatus =
    record.reviewStatus === "accepted"
      ? "accepted"
      : record.reviewStatus === "inquiry" ||
          record.reviewStatus === "clarification"
        ? "inquiry"
        : "pending";

  const now = new Date().toISOString();

  return {
    id:
      typeof record.id === "string" && record.id
        ? record.id
        : record.date,

    date: record.date,
    details: record.details,
    reviewStatus: status,

    reviewNote:
      nullableText(record.reviewNote) ??
      nullableText(record.managerRemarks),

    reviewedAt: nullableText(record.reviewedAt),

    payrollDecision:
      record.payrollDecision === "no_deduction" ||
      record.payrollDecision === "recommend_deduction"
        ? record.payrollDecision
        : null,

    payrollReason: nullableText(record.payrollReason),
    payrollDecidedAt: nullableText(record.payrollDecidedAt),

    createdAt: nullableText(record.createdAt) ?? now,
    submittedAt: nullableText(record.submittedAt) ?? now,
    updatedAt: nullableText(record.updatedAt) ?? now,
  };
}

export function loadWorkEntries(userId: string): WorkEntry[] {
  if (!userId || typeof window === "undefined") {
    return [];
  }

  let parsed: unknown;

  try {
    const saved = window.localStorage.getItem(
      storageKey(userId),
    );

    if (!saved) return [];

    parsed = JSON.parse(saved);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .map(normalizeEntry)
    .filter(
      (entry): entry is WorkEntry => entry !== null,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

function persistWorkEntries(
  userId: string,
  entries: WorkEntry[],
): void {
  if (!userId || typeof window === "undefined") {
    throw new Error(
      "Browser storage is not available.",
    );
  }

  window.localStorage.setItem(
    storageKey(userId),
    JSON.stringify(entries),
  );
}

export function saveWorkEntry(
  userId: string,
  input: WorkEntryInput,
  id?: string,
): WorkEntry {
  if (!userId) {
    throw new Error(
      "Please sign in to save your daily work.",
    );
  }

  if (
    !validWorkDate(input.date) ||
    input.date > todayWorkDate()
  ) {
    throw new Error(
      "Select a valid date that is not in the future.",
    );
  }

  const details = input.details.trim();

  if (!details || details.length > 12000) {
    throw new Error(
      "Enter 1 to 12,000 characters describing your work.",
    );
  }

  const entries = loadWorkEntries(userId);

  const original = id
    ? entries.find((entry) => entry.id === id)
    : entries.find((entry) => entry.date === input.date);

  if (id && !original) {
    throw new Error(
      "The selected work entry could not be found.",
    );
  }

  const onSelectedDate = entries.find(
    (entry) => entry.date === input.date,
  );

  if (
    original?.reviewStatus === "accepted" ||
    onSelectedDate?.reviewStatus === "accepted"
  ) {
    throw new Error(
      "This day's work has been accepted and cannot be edited.",
    );
  }

  if (
    original &&
    onSelectedDate &&
    original.id !== onSelectedDate.id
  ) {
    throw new Error(
      "A work entry already exists for this date.",
    );
  }

  const now = new Date().toISOString();

  const saved: WorkEntry = {
    id: original?.id ?? input.date,
    date: input.date,
    details,
    reviewStatus: "pending",

    reviewNote: original?.reviewNote ?? null,
    reviewedAt: null,

    payrollDecision: null,
    payrollReason: null,
    payrollDecidedAt: null,

    createdAt: original?.createdAt ?? now,
    submittedAt: now,
    updatedAt: now,
  };

  const next = [
    saved,
    ...entries.filter((entry) => entry.id !== saved.id),
  ].sort((a, b) => b.date.localeCompare(a.date));

  persistWorkEntries(userId, next);

  return saved;
}

export function deleteWorkEntry(
  userId: string,
  id: string,
): void {
  if (!userId) {
    throw new Error(
      "Please sign in to delete daily work.",
    );
  }

  const entries = loadWorkEntries(userId);
  const entry = entries.find((item) => item.id === id);

  if (!entry) {
    throw new Error(
      "Daily work entry not found.",
    );
  }

  if (entry.reviewStatus === "accepted") {
    throw new Error(
      "Accepted daily work cannot be deleted.",
    );
  }

  persistWorkEntries(
    userId,
    entries.filter((item) => item.id !== id),
  );
}
