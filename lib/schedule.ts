
export type ScheduleCategory = "shift" | "meeting" | "training" | "company";
export type ScheduleView = "day" | "week" | "month";

export type ScheduleEventInput = {
  title: string;
  category: ScheduleCategory;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  attendees: string;
  notes: string;
};

export type ScheduleEvent = ScheduleEventInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export const SCHEDULE_STORAGE_KEY = "diez-oms-schedule-v1";
export const FIRST_HOUR = 6;
export const LAST_HOUR = 22;
export const HOUR_HEIGHT = 64;

export const SCHEDULE_CATEGORIES = [
  { value: "shift", label: "My Shifts", shortLabel: "Shift", dot: "bg-blue-500", background: "bg-blue-50", border: "border-blue-200", text: "text-blue-800" },
  { value: "meeting", label: "Meetings", shortLabel: "Meeting", dot: "bg-violet-500", background: "bg-violet-50", border: "border-violet-200", text: "text-violet-800" },
  { value: "training", label: "Training", shortLabel: "Training", dot: "bg-emerald-500", background: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-800" },
  { value: "company", label: "Company Events", shortLabel: "Company Event", dot: "bg-amber-500", background: "bg-amber-50", border: "border-amber-200", text: "text-amber-800" },
] as const;

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function fromDateKey(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return addDays(result, -((result.getDay() + 6) % 7));
}

export function monthGridDates(date: Date): Date[] {
  const first = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

export function minutesOfTime(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function timeFromMinutes(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function timeLabel(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
}

export function formatDay(date: Date): string {
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export function scheduleHeading(view: ScheduleView, date: Date): string {
  if (view === "month") return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  if (view === "day") return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const first = startOfWeek(date);
  const last = addDays(first, 6);
  const start = first.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const end = last.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${start} – ${end}`;
}

export function isScheduleCategory(value: unknown): value is ScheduleCategory {
  return SCHEDULE_CATEGORIES.some((item) => item.value === value);
}

export function readScheduleEvents(): ScheduleEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((event): event is ScheduleEvent =>
      event !== null &&
      typeof event === "object" &&
      typeof event.id === "string" &&
      typeof event.title === "string" &&
      isScheduleCategory(event.category) &&
      typeof event.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(event.date) &&
      typeof event.startTime === "string" &&
      /^\d{2}:\d{2}$/.test(event.startTime) &&
      typeof event.endTime === "string" &&
      /^\d{2}:\d{2}$/.test(event.endTime) &&
      typeof event.location === "string" &&
      typeof event.attendees === "string" &&
      typeof event.notes === "string" &&
      typeof event.createdAt === "string" &&
      typeof event.updatedAt === "string"
    );
  } catch (error) {
    console.error("Unable to read schedule events", error);
    return [];
  }
}

export function writeScheduleEvents(events: ScheduleEvent[]): void {
  window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(events));
}
