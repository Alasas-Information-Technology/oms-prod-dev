
import type { UserSession } from "@/lib/types/auth.types";

export type Employee = {
  id: string;
  name: string;
  title: string;
  vendor: string;
  department: string;
  email: string;
  assignedSince: string;
  contractEnds: string;
  daysWorked: number;
  workingDays: number;
  annualLeave: number;
  sickLeave: number;
  ratingOffset: number;
};

export type PunchSession = {
  in: string;
  out: string | null;
};

export type DailyReport = {
  id: string;
  employeeId: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  summary: string;
  sessions: PunchSession[];
};

export type AttendanceCorrection = {
  id: string;
  reportId: string;
  field: "clockIn" | "clockOut";
  original: string | null;
  requested: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  managerRemark: string;
};

export type WorkDecision = {
  status: "accepted" | "inquiry";
  amendment: "yes" | "no";
  amendmentRemark: string;
  salaryDecision: "none" | "recommend";
  managerRemark: string;
};

export type LeaveRequest = {
  id: string;
  employeeId: string;
  type: string;
  dates: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  managerRemark: string;
};

export type MonthRating = {
  score: number;
  comment: string;
};

export type PreviewState = {
  corrections: AttendanceCorrection[];
  leaves: LeaveRequest[];
  decisions: Record<string, WorkDecision>;
  ratings: Record<string, MonthRating>;
};

export const EMPLOYEES: Employee[] = [
  {
    id: "EMP-2041",
    name: "Rahul Menon",
    title: "Site Engineer",
    vendor: "Gulf Manpower Services",
    department: "Engineering",
    email: "rahul@example.com",
    assignedSince: "2025-03-01",
    contractEnds: "2027-02-28",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 1,
    ratingOffset: 0,
  },
  {
    id: "EMP-2042",
    name: "Anika Sharma",
    title: "Systems Analyst",
    vendor: "Gulf Manpower Services",
    department: "Technology",
    email: "anika@example.com",
    assignedSince: "2025-05-12",
    contractEnds: "2027-05-11",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 1,
    sickLeave: 0,
    ratingOffset: -0.5,
  },
  {
    id: "EMP-2043",
    name: "Omar Rahman",
    title: "Operations Coordinator",
    vendor: "Emirates Workforce Solutions",
    department: "Operations",
    email: "omar@example.com",
    assignedSince: "2025-01-15",
    contractEnds: "2027-01-14",
    daysWorked: 15,
    workingDays: 16,
    annualLeave: 0,
    sickLeave: 0,
    ratingOffset: 0.1,
  },
  {
    id: "EMP-2044",
    name: "Priya Nair",
    title: "HR Coordinator",
    vendor: "Emirates Workforce Solutions",
    department: "Human Resources",
    email: "priya@example.com",
    assignedSince: "2025-07-01",
    contractEnds: "2027-06-30",
    daysWorked: 14,
    workingDays: 16,
    annualLeave: 1,
    sickLeave: 1,
    ratingOffset: -0.4,
  },
];

export const MONTHS = [
  { value: "2026-06", label: "Jun 2026", short: "Jun" },
  { value: "2026-07", label: "Jul 2026", short: "Jul" },
  { value: "2026-08", label: "Aug 2026", short: "Aug" },
  { value: "2026-09", label: "Sep 2026", short: "Sep" },
  { value: "2026-10", label: "Oct 2026", short: "Oct" },
  { value: "2026-11", label: "Nov 2026", short: "Nov" },
];

const DATES = [
  "02",
  "04",
  "05",
  "06",
  "09",
  "10",
  "11",
  "12",
  "13",
  "16",
  "17",
  "18",
  "19",
  "20",
  "23",
];

const MINUTES = [
  480,
  520,
  505,
  460,
  495,
  530,
  510,
  468,
  500,
  510,
  490,
  545,
  440,
  503,
  515,
];

const TASKS = [
  "Attended the project planning meeting and updated the task tracker with agreed actions.",
  "Reviewed pending team requests and completed the assigned follow-up work.",
  "Finished assigned maintenance tasks and updated the daily job cards.",
  "Updated employee records and verified outstanding department requests.",
  "Tested the contract expiry process and documented the results.",
  "Completed configuration changes and the deployment checklist.",
  "Checked the site inspection register and resolved open observations.",
  "Reviewed attendance records and completed the evening handover.",
  "Completed document verification and filed the approved copies.",
  "Updated the project tracker and closed pending action items.",
  "Handled employee queries about attendance and leave balances.",
  "Verified daily timesheet records and shared the findings.",
  "Supported site activities, recorded inspections, and closed outstanding observations.",
  "Finished assigned maintenance tasks, updated job cards, and completed the handover.",
  "Checked daily reports and corrected missing entries before submission.",
];

export function clock(minutes: number): string {
  const n = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(n / 60);

  return `${String(hour % 12 || 12).padStart(2, "0")}:${String(
    n % 60,
  ).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function parseClock(
  value: string | null,
): number | null {
  if (!value) return null;

  const match = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(
    value,
  );

  if (
    !match ||
    Number(match[1]) < 1 ||
    Number(match[1]) > 12
  ) {
    return null;
  }

  return (
    (Number(match[1]) % 12) * 60 +
    Number(match[2]) +
    (match[3].toUpperCase() === "PM" ? 720 : 0)
  );
}

export const DAILY_REPORTS: DailyReport[] = EMPLOYEES.flatMap(
  (employee, employeeIndex) =>
    DATES.slice(0, employee.daysWorked).map(
      (day, index) => {
        const start =
          535 + ((index * 7 + employeeIndex * 5) % 23);

        const firstIn = clock(start);
        const lastOut = clock(
          start + MINUTES[index] + employeeIndex * 2,
        );

        const date = `2026-11-${day}`;

        const special =
          employee.id === "EMP-2041" && day === "10";

        return {
          id: `${employee.id}:${date}`,
          employeeId: employee.id,
          date,
          clockIn: firstIn,
          clockOut: lastOut,
          summary: TASKS[index],
          sessions: special
            ? [
                {
                  in: firstIn,
                  out: clock(start + 210),
                },
                {
                  in: clock(start + 250),
                  out: lastOut,
                },
              ]
            : [{ in: firstIn, out: lastOut }],
        };
      },
    ),
).map((day) => {
  if (day.id === "EMP-2041:2026-11-12") {
    return {
      ...day,
      clockIn: "09:08 AM",
      clockOut: "04:56 PM",
      sessions: [
        { in: "09:08 AM", out: "04:56 PM" },
      ],
    };
  }

  if (day.id === "EMP-2041:2026-11-19") {
    return {
      ...day,
      clockIn: "09:06 AM",
      clockOut: "04:26 PM",
      sessions: [
        { in: "09:06 AM", out: "04:26 PM" },
      ],
    };
  }

  if (day.id === "EMP-2041:2026-11-20") {
    return {
      ...day,
      clockIn: "08:58 AM",
      clockOut: "05:21 PM",
      sessions: [
        { in: "08:58 AM", out: "05:21 PM" },
      ],
    };
  }

  if (day.id === "EMP-2042:2026-11-18") {
    return {
      ...day,
      clockIn: "09:45 AM",
      clockOut: "06:10 PM",
      sessions: [
        { in: "09:45 AM", out: "06:10 PM" },
      ],
    };
  }

  if (day.id === "EMP-2043:2026-11-18") {
    return {
      ...day,
      clockIn: "09:00 AM",
      clockOut: "05:00 PM",
      sessions: [
        { in: "09:00 AM", out: "05:00 PM" },
      ],
    };
  }

  if (day.id === "EMP-2044:2026-11-11") {
    return {
      ...day,
      clockOut: null,
      sessions: [
        { in: day.clockIn!, out: null },
      ],
    };
  }

  return day;
});

export function initialPreviewState(): PreviewState {
  return {
    corrections: [
      {
        id: "COR-001",
        reportId: "EMP-2041:2026-11-12",
        field: "clockOut",
        original: "04:56 PM",
        requested: "05:30 PM",
        reason:
          "I forgot to clock out after completing the evening handover.",
        status: "pending",
        managerRemark: "",
      },
      {
        id: "COR-002",
        reportId: "EMP-2042:2026-11-18",
        field: "clockIn",
        original: "09:45 AM",
        requested: "09:00 AM",
        reason:
          "My GPS took time to register the first clock-in.",
        status: "pending",
        managerRemark: "",
      },
      {
        id: "COR-003",
        reportId: "EMP-2043:2026-11-18",
        field: "clockOut",
        original: "05:00 PM",
        requested: "06:00 PM",
        reason:
          "I stayed late to finish a client escalation.",
        status: "pending",
        managerRemark: "",
      },
      {
        id: "COR-004",
        reportId: "EMP-2044:2026-11-11",
        field: "clockOut",
        original: null,
        requested: "05:15 PM",
        reason:
          "I forgot to clock out and submitted the missing punch.",
        status: "pending",
        managerRemark: "",
      },
    ],
    leaves: [
      {
        id: "LEAVE-001",
        employeeId: "EMP-2042",
        type: "Annual Leave",
        dates: "26–27 Nov 2026",
        reason: "Family commitment",
        status: "pending",
        managerRemark: "",
      },
      {
        id: "LEAVE-002",
        employeeId: "EMP-2044",
        type: "Sick Leave",
        dates: "24 Nov 2026",
        reason: "Medical appointment",
        status: "pending",
        managerRemark: "",
      },
    ],
    decisions: {},
    ratings: {},
  };
}

export type ReportView = DailyReport & {
  clockIn: string | null;
  clockOut: string | null;
  minutes: number | null;
  isShort: boolean;
  corrections: AttendanceCorrection[];
  hasPendingCorrection: boolean;
  decision?: WorkDecision;
};

export function getReportView(
  report: DailyReport,
  state: PreviewState,
): ReportView {
  const corrections = state.corrections.filter(
    (correction) => correction.reportId === report.id,
  );

  const latestApproved = (
    field: AttendanceCorrection["field"],
  ) =>
    corrections
      .filter(
        (correction) =>
          correction.field === field &&
          correction.status === "approved",
      )
      .at(-1);

  const first =
    latestApproved("clockIn")?.requested ?? report.clockIn;

  const last =
    latestApproved("clockOut")?.requested ?? report.clockOut;

  const a = parseClock(first);
  const b = parseClock(last);

  const minutes =
    a === null || b === null
      ? null
      : ((b - a + 1440) % 1440 || null);

  return {
    ...report,
    clockIn: first,
    clockOut: last,
    minutes,
    isShort: minutes !== null && minutes < 480,
    corrections,
    hasPendingCorrection: corrections.some(
      (correction) => correction.status === "pending",
    ),
    decision: state.decisions[report.id],
  };
}

export const fullDate = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
};

export const shortSummary = (summary: string) =>
  summary.trim().split(/\s+/).slice(0, 4).join(" ") + "…";

export const hoursLabel = (minutes: number | null) =>
  minutes === null
    ? "—"
    : (minutes / 60).toFixed(1);

export function monthRating(
  employee: Employee,
  month: string,
  state: PreviewState,
): number | null {
  const existing =
    state.ratings[`${employee.id}:${month}`];

  if (existing) return existing.score;

  const index = MONTHS.findIndex(
    (item) => item.value === month,
  );

  if (index < 0 || index >= 5) return null;

  return Math.max(
    1,
    Math.min(
      5,
      [4, 4.5, 4, 4.5, 5][index] +
        employee.ratingOffset,
    ),
  );
}

export function averageRating(
  employee: Employee,
  state: PreviewState,
): number {
  const values = MONTHS.map((month) =>
    monthRating(employee, month.value, state),
  ).filter(
    (value): value is number => value !== null,
  );

  return values.length
    ? values.reduce((sum, value) => sum + value, 0) /
        values.length
    : 0;
}

export function currentDubaiMonth(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const value = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}`;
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

  const managerRoles = new Set([
    "MANAGER",
    "LINE_MANAGER",
    "TEAM_MANAGER",
    "OUTSOURCED_MANAGER",
    "SUPERVISOR",
    "TEAM_LEAD",
    "SECTION_HEAD",
    "HEAD_OF_DEPARTMENT",
    "HOD",
  ]);

  return (
    (user.roles ?? []).some((role) =>
      managerRoles.has(
        role.toUpperCase().replace(/[\s-]/g, "_"),
      ),
    ) ||
    (user.permissions ?? []).some((permission) =>
      [
        "OUTSOURCED_TEAM_VIEW",
        "WORK_REPORT_VIEW_MANAGER",
      ].includes(permission.toUpperCase()),
    )
  );
}
