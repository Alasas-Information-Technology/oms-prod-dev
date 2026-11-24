
import type { UserSession } from "@/lib/types/auth.types";

import type {
  WorkReportReview,
  WorkReportRow,
} from "@/lib/work-reports-preview";

export type OutsourcedEmployee = {
  id: string;
  name: string;
  title: string;
  department: string;
  vendor: string;
  email: string | null;
  assignedSince: string;
  contractEnds: string;
  daysWorked: number;
  workingDays: number;
  annualLeave: number;
  sickLeave: number;
  leaveRequestsWaiting: number;
  reportsSubmitted: number;
  hourOffsetMinutes: number;
  ratingOffset: number;
};

export type MonthlyRating = {
  rating: number;
  comment: string;
};

export type MonthlyRatings = Record<
  string,
  MonthlyRating
>;

export const OUTSOURCED_EMPLOYEES: OutsourcedEmployee[] = [
  {
    id: "EMP-2041",
    name: "Rahul Menon",
    title: "Site Engineer",
    department: "Engineering",
    vendor: "Gulf Manpower Services",
    email: null,
    assignedSince: "2025-03-01",
    contractEnds: "2027-02-28",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 1,
    leaveRequestsWaiting: 0,
    reportsSubmitted: 15,
    hourOffsetMinutes: 0,
    ratingOffset: 0,
  },
  {
    id: "EMP-2042",
    name: "Anika Sharma",
    title: "Systems Analyst",
    department: "Technology",
    vendor: "Gulf Manpower Services",
    email: "anika@example.com",
    assignedSince: "2025-05-12",
    contractEnds: "2027-05-11",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 1,
    sickLeave: 0,
    leaveRequestsWaiting: 1,
    reportsSubmitted: 15,
    hourOffsetMinutes: -12,
    ratingOffset: -0.5,
  },
  {
    id: "EMP-2043",
    name: "Omar Rahman",
    title: "Operations Coordinator",
    department: "Operations",
    vendor: "Emirates Workforce Solutions",
    email: "omar@example.com",
    assignedSince: "2025-01-15",
    contractEnds: "2027-01-14",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 0,
    leaveRequestsWaiting: 0,
    reportsSubmitted: 15,
    hourOffsetMinutes: 18,
    ratingOffset: 0,
  },
  {
    id: "EMP-2044",
    name: "Priya Nair",
    title: "HR Coordinator",
    department: "Human Resources",
    vendor: "Emirates Workforce Solutions",
    email: "priya@example.com",
    assignedSince: "2025-07-01",
    contractEnds: "2027-06-30",
    daysWorked: 14,
    workingDays: 16,
    annualLeave: 1,
    sickLeave: 1,
    leaveRequestsWaiting: 1,
    reportsSubmitted: 14,
    hourOffsetMinutes: -24,
    ratingOffset: -0.5,
  },
  {
    id: "EMP-2045",
    name: "Sara Patel",
    title: "Document Controller",
    department: "Administration",
    vendor: "Al Noor Staffing",
    email: "sara@example.com",
    assignedSince: "2025-09-01",
    contractEnds: "2027-08-31",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 0,
    leaveRequestsWaiting: 0,
    reportsSubmitted: 14,
    hourOffsetMinutes: 6,
    ratingOffset: -1,
  },
  {
    id: "EMP-2046",
    name: "Ahmed Ali",
    title: "Technical Support Specialist",
    department: "Technology",
    vendor: "Al Noor Staffing",
    email: "ahmed@example.com",
    assignedSince: "2025-04-21",
    contractEnds: "2027-04-20",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 1,
    leaveRequestsWaiting: 0,
    reportsSubmitted: 15,
    hourOffsetMinutes: 12,
    ratingOffset: -0.5,
  },
  {
    id: "EMP-2047",
    name: "Ethan D'Souza",
    title: "Maintenance Engineer",
    department: "Engineering",
    vendor: "Gulf Manpower Services",
    email: "ethan@example.com",
    assignedSince: "2025-02-10",
    contractEnds: "2027-02-09",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 0,
    leaveRequestsWaiting: 0,
    reportsSubmitted: 15,
    hourOffsetMinutes: -6,
    ratingOffset: -0.5,
  },
  {
    id: "EMP-2048",
    name: "Fatima Khan",
    title: "Service Coordinator",
    department: "Operations",
    vendor: "Emirates Workforce Solutions",
    email: "fatima@example.com",
    assignedSince: "2025-06-16",
    contractEnds: "2027-06-15",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 1,
    sickLeave: 0,
    leaveRequestsWaiting: 0,
    reportsSubmitted: 15,
    hourOffsetMinutes: 9,
    ratingOffset: 0,
  },
];

export const RATING_MONTHS = [
  { value: "2026-06", label: "Jun 2026" },
  { value: "2026-07", label: "Jul 2026" },
  { value: "2026-08", label: "Aug 2026" },
  { value: "2026-09", label: "Sep 2026" },
  { value: "2026-10", label: "Oct 2026" },
  { value: "2026-11", label: "Nov 2026" },
];

export const PREVIEW_REPORT_MONTH = "2026-11";

const REPORT_DATES = [
  "2026-11-02",
  "2026-11-04",
  "2026-11-05",
  "2026-11-06",
  "2026-11-09",
  "2026-11-10",
  "2026-11-11",
  "2026-11-12",
  "2026-11-13",
  "2026-11-16",
  "2026-11-17",
  "2026-11-18",
  "2026-11-19",
  "2026-11-20",
  "2026-11-23",
];

const DAILY_MINUTES = [
  450, 516, 534, 504, 534,
  444, 534, 468, 510, 534,
  516, 546, 438, 504, 510,
];

const DAILY_TASKS = [
  "Attended the planning meeting and updated the task tracker with the agreed actions.",
  "Reviewed pending team requests and completed the assigned follow-ups.",
  "Finished assigned maintenance tasks and updated the job cards.",
  "Updated employee records and checked pending requests with the line manager.",
  "Tested the contract expiry process and documented the results.",
  "Completed configuration tasks and the deployment checklist.",
  "Updated employee records and checked outstanding department requests.",
  "Reviewed attendance validation changes and documented the issues found.",
  "Completed the assigned document work and filed the approved copies.",
  "Updated the project tracker and completed assigned tasks.",
  "Handled user queries on leave balances and attendance.",
  "Reviewed attendance validation changes and shared the findings.",
  "Supported site activities, recorded inspections and closed open observations.",
  "Finished maintenance tasks and updated the job cards.",
  "Checked daily reports, corrected missing entries and shared the summary.",
];

const HISTORICAL_HOURS = [
  153.7,
  170.4,
  172.1,
  155.9,
  187.9,
];

const HISTORICAL_RATINGS = [
  4,
  4.5,
  4,
  4.5,
  5,
];

function formatClock(totalMinutes: number): string {
  const minutes = ((totalMinutes % 1440) + 1440) % 1440;

  const hour24 = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const hour12 = hour24 % 12 || 12;

  return `${String(hour12).padStart(2, "0")}:${String(
    minute,
  ).padStart(2, "0")} ${hour24 >= 12 ? "PM" : "AM"}`;
}

function parseClock(value: string): number | null {
  const match = value.match(
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i,
  );

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours < 1 || hours > 12) return null;

  return (
    (hours % 12) * 60 +
    minutes +
    (match[3].toUpperCase() === "PM" ? 720 : 0)
  );
}

export function getWorkedMinutes(
  row: WorkReportRow,
): number | null {
  const start = parseClock(row.clockIn);
  const end = parseClock(row.clockOut);

  if (start === null || end === null) return null;

  const elapsed = (end - start + 1440) % 1440;

  return elapsed > 0 ? elapsed : null;
}

export function isShortDay(row: WorkReportRow): boolean {
  const minutes = getWorkedMinutes(row);

  return minutes !== null && minutes < 480;
}

export function getDailyReports(
  employee: OutsourcedEmployee,
): WorkReportRow[] {
  return REPORT_DATES.slice(
    0,
    employee.reportsSubmitted,
  ).map((date, index) => {
    const clockIn = 8 * 60 + 50 + ((index * 7) % 20);

    const duration = Math.max(
      60,
      DAILY_MINUTES[index] + employee.hourOffsetMinutes,
    );

    return {
      key: `${employee.id}:${date}`,
      id: employee.id,
      name: employee.name,
      vendor: employee.vendor,
      date,
      clockIn: formatClock(clockIn),
      clockOut: formatClock(clockIn + duration),
      summary: DAILY_TASKS[index],
    };
  });
}

export function getEmployeeTotalHours(
  employee: OutsourcedEmployee,
): number {
  const minutes = getDailyReports(employee).reduce(
    (total, row) => total + (getWorkedMinutes(row) ?? 0),
    0,
  );

  return minutes / 60;
}

export function getMonthRating(
  employee: OutsourcedEmployee,
  month: string,
  ratings: MonthlyRatings,
): number | null {
  const saved = ratings[`${employee.id}:${month}`];

  if (saved) return saved.rating;

  const index = RATING_MONTHS.findIndex(
    (item) => item.value === month,
  );

  if (
    index < 0 ||
    index >= HISTORICAL_RATINGS.length
  ) {
    return null;
  }

  return Math.min(
    5,
    Math.max(
      1,
      HISTORICAL_RATINGS[index] + employee.ratingOffset,
    ),
  );
}

export function getAverageRating(
  employee: OutsourcedEmployee,
  ratings: MonthlyRatings,
): number {
  const scores = RATING_MONTHS.map((month) =>
    getMonthRating(employee, month.value, ratings),
  ).filter((score): score is number => score !== null);

  return scores.length
    ? scores.reduce((sum, score) => sum + score, 0) /
        scores.length
    : 0;
}

export function getMonthlyHistory(
  employee: OutsourcedEmployee,
  ratings: MonthlyRatings,
) {
  return RATING_MONTHS.map((month, index) => ({
    month: month.value,
    label: month.label.split(" ")[0],
    hours:
      index < HISTORICAL_HOURS.length
        ? HISTORICAL_HOURS[index] +
          employee.hourOffsetMinutes / 4
        : getEmployeeTotalHours(employee),
    rating: getMonthRating(
      employee,
      month.value,
      ratings,
    ),
  }));
}

export function getEmployeeSummary(
  employee: OutsourcedEmployee,
  reviews: Record<string, WorkReportReview>,
  ratings: MonthlyRatings,
) {
  const reports = getDailyReports(employee);

  return {
    reports,
    hours: getEmployeeTotalHours(employee),
    leavesTaken: employee.annualLeave + employee.sickLeave,
    shortDays: reports.filter(isShortDay).length,
    submitted: reports.length,
    pending: reports.filter(
      (row) => !reviews[row.key],
    ).length,
    accepted: reports.filter(
      (row) => reviews[row.key]?.status === "accepted",
    ).length,
    inquiries: reports.filter(
      (row) => reviews[row.key]?.status === "inquiry",
    ).length,
    averageRating: getAverageRating(employee, ratings),
  };
}

export function currentDubaiMonth(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const part = (name: string) =>
    parts.find((item) => item.type === name)?.value ?? "";

  return `${part("year")}-${part("month")}`;
}

export function canViewOutsourcedTeam(
  user: UserSession | null,
): boolean {
  if (!user) return false;

  if (
    user.isSuperAdmin ||
    user.roles?.includes("SUPER_ADMIN") ||
    user.permissions?.includes("*")
  ) {
    return true;
  }

  return (
    (user.roles ?? []).some((role) =>
      /MANAGER|SUPERVISOR|TEAM_LEAD|TEAM-LEAD/i.test(role),
    ) ||
    (user.permissions ?? []).some((permission) =>
      /OUTSOURCED_TEAM|WORK_REPORT.*VIEW/i.test(
        permission,
      ),
    )
  );
}
