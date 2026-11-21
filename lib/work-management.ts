
export type WorkEntry = {
  id: string;
  date: string;
  details: string;
  createdAt: string;
  updatedAt: string;
};

export type WorkEntryInput = Pick<WorkEntry, "date" | "details">;

const PREFIX = "diez-oms-work-management-v1";

function storageKey(userId: string): string {
  return `${PREFIX}:${userId}`;
}

export function todayWorkDate(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (name: string) =>
    parts.find((item) => item.type === name)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function validWorkDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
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

function normalizedEntry(value: unknown): WorkEntry | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const item = value as Record<string, unknown>;

  if (
    typeof item.id !== "string" ||
    item.id.startsWith("demo-") ||
    typeof item.date !== "string" ||
    !validWorkDate(item.date)
  ) {
    return null;
  }

  const oldTitle =
    typeof item.title === "string" ? item.title.trim() : "";
  const description =
    typeof item.details === "string" ? item.details.trim() : "";

  const details = [oldTitle, description]
    .filter(Boolean)
    .join("\n");

  if (!details) return null;

  const createdAt =
    typeof item.createdAt === "string"
      ? item.createdAt
      : `${item.date}T00:00:00.000Z`;

  const updatedAt =
    typeof item.updatedAt === "string"
      ? item.updatedAt
      : createdAt;

  return {
    id: item.date,
    date: item.date,
    details,
    createdAt,
    updatedAt,
  };
}

export function loadWorkEntries(userId: string): WorkEntry[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(storageKey(userId));
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    const oldEntries = Array.isArray(parsed) ? parsed : [];

    const converted = oldEntries
      .map(normalizedEntry)
      .filter((item): item is WorkEntry => item !== null)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const grouped = new Map<string, WorkEntry>();

    for (const entry of converted) {
      const existing = grouped.get(entry.date);

      grouped.set(
        entry.date,
        existing
          ? {
              ...existing,
              details: `${existing.details}\n\n${entry.details}`,
              updatedAt:
                existing.updatedAt > entry.updatedAt
                  ? existing.updatedAt
                  : entry.updatedAt,
            }
          : entry,
      );
    }

    const entries = [...grouped.values()].sort((a, b) =>
      b.date.localeCompare(a.date),
    );

    const cleaned = JSON.stringify(entries);

    if (stored !== cleaned) {
      window.localStorage.setItem(storageKey(userId), cleaned);
    }

    window.localStorage.removeItem(
      `${PREFIX}:sample-week-v1:${userId}`,
    );

    return entries;
  } catch {
    return [];
  }
}

function writeWorkEntries(
  userId: string,
  entries: WorkEntry[],
): void {
  window.localStorage.setItem(
    storageKey(userId),
    JSON.stringify(entries),
  );

  window.dispatchEvent(
    new CustomEvent("diez-work-management-changed"),
  );
}

export function saveWorkEntry(
  userId: string,
  input: WorkEntryInput,
  id?: string,
): WorkEntry {
  const date = input.date.trim();
  const details = input.details.trim();

  if (!validWorkDate(date) || date > todayWorkDate()) {
    throw new Error(
      "Select a valid date that is not in the future.",
    );
  }

  if (id && id !== date) {
    throw new Error("The selected work date has changed.");
  }

  if (!details || details.length > 12000) {
    throw new Error(
      "Enter a work description of up to 12,000 characters.",
    );
  }

  const entries = loadWorkEntries(userId);
  const existing = entries.find((entry) => entry.date === date);
  const now = new Date().toISOString();

  const entry: WorkEntry = {
    id: date,
    date,
    details,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  writeWorkEntries(
    userId,
    [...entries.filter((item) => item.date !== date), entry].sort(
      (a, b) => b.date.localeCompare(a.date),
    ),
  );

  return entry;
}

export function deleteWorkEntry(
  userId: string,
  id: string,
): void {
  const entries = loadWorkEntries(userId);

  writeWorkEntries(
    userId,
    entries.filter((entry) => entry.id !== id),
  );
}
