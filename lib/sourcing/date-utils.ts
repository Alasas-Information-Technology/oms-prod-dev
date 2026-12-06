/**
 * Sourcing Module - Date & Time Formatting
 *
 * Rule 8: Words in sentence case, no all-caps labels.
 * Dates formatted as "Thu 27 Nov" and times as "23:59 Dubai time".
 */

export function formatSourcingDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "—";
  const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  if (isNaN(date.getTime())) return "—";

  const formatter = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Dubai",
  });
  return formatter.format(date);
}

export function formatSourcingTime(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "—";
  const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  if (isNaN(date.getTime())) return "—";

  const formatter = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Dubai",
  });
  return `${formatter.format(date)} Dubai time`;
}

export function formatSourcingDateTime(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "—";
  return `${formatSourcingDate(dateStr)}, ${formatSourcingTime(dateStr)}`;
}
