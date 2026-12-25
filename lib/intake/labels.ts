export type IntakeBadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface IntakeLabelSpec {
  hrLabel: string;
  vendorLabel: string;
  tone: IntakeBadgeTone;
  solid?: boolean;
}

export const ENTRY_STATUS_LABELS: Record<string, IntakeLabelSpec> = {
  DRAFT: { hrLabel: "Draft", vendorLabel: "Draft", tone: "neutral" },
  READY: { hrLabel: "Draft", vendorLabel: "Ready to submit", tone: "success" },
  SUBMITTED: { hrLabel: "Submitted", vendorLabel: "Submitted", tone: "info" },
  IN_REVIEW: { hrLabel: "In review", vendorLabel: "With DIEZ", tone: "info" },
  APPROVED: { hrLabel: "Approved", vendorLabel: "Accepted", tone: "success" },
  SENT_BACK: { hrLabel: "Sent back", vendorLabel: "Sent back", tone: "warning" },
  REJECTED: { hrLabel: "Rejected", vendorLabel: "Not accepted", tone: "danger" },
  IMPORTED: { hrLabel: "Imported", vendorLabel: "Accepted", tone: "success", solid: true },
  LINKED: { hrLabel: "Linked to employee", vendorLabel: "Accepted", tone: "success", solid: true },
};

export const ROUND_STATUS_LABELS: Record<string, IntakeLabelSpec> = {
  DRAFT: { hrLabel: "Draft", vendorLabel: "Draft", tone: "neutral" },
  OPEN: { hrLabel: "Open", vendorLabel: "Open", tone: "success" },
  CLOSED: { hrLabel: "Closed", vendorLabel: "Closed", tone: "neutral" },
};

export const LINK_STATE_LABELS: Record<string, IntakeLabelSpec> = {
  NOT_SENT: { hrLabel: "Not sent", vendorLabel: "Not sent", tone: "neutral" },
  SENT: { hrLabel: "Sent", vendorLabel: "Sent", tone: "info" },
  OPENED: { hrLabel: "Opened", vendorLabel: "Opened", tone: "success" },
  LOCKED: { hrLabel: "Locked", vendorLabel: "Locked", tone: "warning" },
  REVOKED: { hrLabel: "Revoked", vendorLabel: "Revoked", tone: "danger" },
};

export const MATCH_RESULT_LABELS: Record<string, IntakeLabelSpec> = {
  NONE: { hrLabel: "No match", vendorLabel: "", tone: "neutral" },
  EXISTING_EMPLOYEE: { hrLabel: "Already in OMS", vendorLabel: "", tone: "warning" },
  SAME_VENDOR_TWICE: { hrLabel: "Entered twice", vendorLabel: "", tone: "warning" },
  OTHER_VENDOR: { hrLabel: "Also sent by another vendor", vendorLabel: "", tone: "warning" },
  NOT_CHECKED: { hrLabel: "Not checked yet", vendorLabel: "", tone: "neutral" },
};

export const LOCATION_TYPE_LABELS: Record<string, IntakeLabelSpec> = {
  ONSHORE: { hrLabel: "Onshore", vendorLabel: "Onshore", tone: "info" },
  OFFSHORE: { hrLabel: "Offshore", vendorLabel: "Offshore", tone: "neutral" },
};

export function getLocationTypeLabel(code?: string | null): IntakeLabelSpec {
  const key = String(code || "ONSHORE").toUpperCase();
  return LOCATION_TYPE_LABELS[key] ?? LOCATION_TYPE_LABELS.ONSHORE;
}

export const INTAKE_TERMS = {
  menuTitle: "Employee data collection",
  batch: "batch",
  batches: "batches",
  Batch: "Batch",
  Batches: "Batches",
  importDisabledMessage: "Import opens once the approval step is ready.",
} as const;

export function getAppDisplayName(): string {
  return (process.env.NEXT_PUBLIC_APP_DISPLAY_NAME || "DIEZ OMS").trim() || "DIEZ OMS";
}

export function formatPassportMask(value?: string | null): string {
  if (!value) return "Not given";
  const clean = String(value).replace(/\s+/g, "");
  if (!clean) return "Not given";
  if (clean.length <= 3) return "•••••";
  return `•••••${clean.slice(-3)}`;
}

export function titleCaseName(value: string): string {
  const cap = (seg: string): string => {
    if (!seg) return seg;
    const lower = seg.toLowerCase();
    if (/^mc[a-z]{2,}$/.test(lower)) return "Mc" + lower[2].toUpperCase() + lower.slice(3);
    if (/^mac[bcdfghjklmnpqrstvwxyz][a-z]{2,}$/.test(lower)) return "Mac" + lower[3].toUpperCase() + lower.slice(4);
    return lower[0].toUpperCase() + lower.slice(1);
  };
  return value
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => w.split("-").map((p) => p.split("'").map(cap).join("'")).join("-"))
    .join(" ");
}

export function getEntryStatusLabel(code?: string | null, isReady?: boolean): IntakeLabelSpec {
  const key = String(code || "DRAFT").toUpperCase();
  if (key === "DRAFT" && isReady) return ENTRY_STATUS_LABELS.READY;
  return ENTRY_STATUS_LABELS[key] ?? { hrLabel: "Unknown", vendorLabel: "Unknown", tone: "neutral" };
}

export function getRoundStatusLabel(code?: string | null): IntakeLabelSpec {
  const key = String(code || "DRAFT").toUpperCase();
  return ROUND_STATUS_LABELS[key] ?? { hrLabel: "Unknown", vendorLabel: "Unknown", tone: "neutral" };
}

export function getLinkStateLabel(code?: string | null, lockedUntilLabel?: string | null): IntakeLabelSpec {
  const key = String(code || "NOT_SENT").toUpperCase();
  const base = LINK_STATE_LABELS[key] ?? { hrLabel: "Unknown", vendorLabel: "Unknown", tone: "neutral" };
  if (key === "LOCKED" && lockedUntilLabel) {
    return { ...base, hrLabel: `Locked until ${lockedUntilLabel}` };
  }
  return base;
}

export function getMatchResultLabel(code?: string | null): IntakeLabelSpec {
  const key = String(code || "NONE").toUpperCase();
  return MATCH_RESULT_LABELS[key] ?? { hrLabel: "Not checked yet", vendorLabel: "", tone: "neutral" };
}

/**
 * Formats an Emirates ID mask per design principle 1: `784-••••-•••••••-3` (last digit only).
 * Returns "Not given" when missing.
 */
export function formatEmiratesIdMask(value?: string | null): string {
  if (!value) return "Not given";
  const digits = String(value).replace(/\D/g, "");
  if (digits.length > 0) {
    return `784-••••-•••••••-${digits[digits.length - 1]}`;
  }
  const trimmed = String(value).trim();
  if (!trimmed || /^x+$/i.test(trimmed)) return "Not given";
  const last = trimmed[trimmed.length - 1];
  return `784-••••-•••••••-${last}`;
}

export function displayOrNotGiven(value?: string | null): string {
  const s = value == null ? "" : String(value).trim();
  if (!s || /^x+$/i.test(s)) return "Not given";
  return s;
}

const DUBAI_TZ = "Asia/Dubai";

/**
 * Formats a date in Dubai time as "29 Dec 2026".
 */
export function formatIntakeDateDubai(value?: string | Date | null): string {
  if (!value) return "Not given";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not given";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: DUBAI_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((p) => p.type === "day")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const year = parts.find((p) => p.type === "year")?.value;
  return day && month && year ? `${day} ${month} ${year}` : "Not given";
}

function dubaiDayStartMs(date: Date): number {
  const s = new Intl.DateTimeFormat("en-CA", {
    timeZone: DUBAI_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Formats relative days in Dubai time: "in 7 days", "2 days ago", "today", "in 1 day", "1 day ago".
 */
export function formatRelativeDaysDubai(
  value?: string | Date | null,
  now: Date = new Date(),
): string {
  if (!value) return "";
  const target = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(target.getTime())) return "";
  const diffDays = Math.round((dubaiDayStartMs(target) - dubaiDayStartMs(now)) / 86_400_000);
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "in 1 day";
  if (diffDays > 1) return `in ${diffDays} days`;
  if (diffDays === -1) return "1 day ago";
  return `${Math.abs(diffDays)} days ago`;
}
