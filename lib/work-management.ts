
export type WorkReviewStatus =
  | "pending"
  | "inquiry"
  | "accepted";

export type WorkEntry = {
  id: string;
  date: string;
  details: string;
  createdAt: string;
  updatedAt: string;
  reviewStatus: WorkReviewStatus;
  reviewNote: string | null;
};

export type WorkEntryInput = Pick<
  WorkEntry,
  "date" | "details"
>;

const KEY_PREFIX = "diez-oms-work-management-v1:";

function storageKey(userId: string) {
  return `${KEY_PREFIX}${userId}`;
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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const parsed = new Date(`${value}T12:00:00.000Z`);

  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function formatWorkDate(value: string): string {
  if (!validWorkDate(value)) return value;

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function normalizeReviewStatus(
  value: unknown,
): WorkReviewStatus {
  if (value === "accepted") return "accepted";

  if (
    value === "inquiry" ||
    value === "clarification"
  ) {
    return "inquiry";
  }

  return "pending";
}

function normalizeEntry(value: unknown): WorkEntry | null {
  if (!value || typeof value !== "object") return null;

  const item = value as Record<string, unknown>;

  if (
    typeof item.date !== "string" ||
    !validWorkDate(item.date)
  ) {
    return null;
  }

  if (typeof item.details !== "string") return null;

  const now = new Date().toISOString();

  return {
    id:
      typeof item.id === "string" && item.id
        ? item.id
        : item.date,

    date: item.date,
    details: item.details,

    createdAt:
      typeof item.createdAt === "string"
        ? item.createdAt
        : now,

    updatedAt:
      typeof item.updatedAt === "string"
        ? item.updatedAt
        : now,

    reviewStatus: normalizeReviewStatus(
      item.reviewStatus,
    ),

    reviewNote:
      typeof item.reviewNote === "string"
        ? item.reviewNote
        : typeof item.managerRemarks === "string"
          ? item.managerRemarks
          : null,
  };
}

export function loadWorkEntries(
  userId: string,
): WorkEntry[] {
  if (!userId || typeof window === "undefined") {
    return [];
  }

  const text = window.localStorage.getItem(
    storageKey(userId),
  );

  if (!text) return [];

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  return parsed
    .map(normalizeEntry)
    .filter(
      (entry): entry is WorkEntry =>
        entry !== null,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

function persist(
  userId: string,
  entries: WorkEntry[],
) {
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
      "Please sign in to save your work.",
    );
  }

  if (
    !validWorkDate(input.date) ||
    input.date > todayWorkDate()
  ) {
    throw new Error(
      "Choose a valid work date that is not in the future.",
    );
  }

  const details = input.details.trim();

  if (!details || details.length > 12000) {
    throw new Error(
      "Enter 1 to 12,000 characters describing your work.",
    );
  }

  const all = loadWorkEntries(userId);

  const existing = id
    ? all.find((entry) => entry.id === id)
    : all.find(
        (entry) => entry.date === input.date,
      );

  const sameDate = all.find(
    (entry) => entry.date === input.date,
  );

  if (
    existing?.reviewStatus === "accepted" ||
    sameDate?.reviewStatus === "accepted"
  ) {
    throw new Error(
      "This day's work has been accepted and cannot be edited.",
    );
  }

  if (
    existing &&
    sameDate &&
    existing.id !== sameDate.id
  ) {
    throw new Error(
      "An entry already exists for the selected date.",
    );
  }

  const now = new Date().toISOString();

  const updated: WorkEntry = {
    id: existing?.id ?? input.date,
    date: input.date,
    details,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    reviewStatus: "pending",
    reviewNote: existing?.reviewNote ?? null,
  };

  persist(
    userId,
    [
      updated,
      ...all.filter(
        (entry) => entry.id !== updated.id,
      ),
    ].sort((a, b) =>
      b.date.localeCompare(a.date),
    ),
  );

  return updated;
}

export function deleteWorkEntry(
  userId: string,
  id: string,
): void {
  if (!userId) {
    throw new Error(
      "Please sign in to delete your work.",
    );
  }

  const all = loadWorkEntries(userId);

  const entry = all.find(
    (item) => item.id === id,
  );

  if (!entry) {
    throw new Error(
      "Daily work entry not found.",
    );
  }

  if (entry.reviewStatus === "accepted") {
    throw new Error(
      "This day's work has been accepted and cannot be deleted.",
    );
  }

  persist(
    userId,
    all.filter((item) => item.id !== id),
  );
}
