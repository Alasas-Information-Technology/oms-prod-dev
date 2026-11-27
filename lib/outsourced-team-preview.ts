import type { UserSession } from
  "@/lib/types/auth.types";

import type {
  Balance,
  Correction,
  Day,
  Details,
  Leave,
  Member,
} from "@/lib/api/outsourced-team";

export type Employee = {
  id: string;
  code: string;
  name: string;
  title: string;
  vendor: string;
  department: string;
  email: string;
  assignedSince: string;
  contractEnds: string;
  daysWorked: number;
  workingDays: number | null;
  annualLeave: string;
  sickLeave: string;
  leavesTaken: string;
  totalHours: number;
  workReportsSubmitted: number;
  averageRating: number | null;
  balances: Balance[];
};

export type AttendanceCorrection = {
  id: string;
  reportId: string;
  employeeName: string;
  field: "punches";
  original: string;
  requested: string;
  reason: string;
  status: string;
  managerRemark: string;
  canDecide: boolean;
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
  employeeName: string;
  type: string;
  dates: string;
  reason: string;
  status: string;
  monthUnits: string;
  approvedOn: string;
};

export type MonthRating = {
  score: number;
  comment: string;
};

export type PreviewState = {
  corrections: AttendanceCorrection[];
  leaves: LeaveRequest[];
  ratings: Record<string, MonthRating>;
};

export type ReportView = {
  id: string;
  employeeId: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  summary: string;

  sessions: {
    in: string | null;
    out: string | null;
  }[];

  minutes: number | null;
  isShort: boolean;
  corrections: AttendanceCorrection[];
  hasPendingCorrection: boolean;
  hasWork: boolean;
  canReviewWork: boolean;
  decision?: WorkDecision;
};

export function currentDubaiMonth(): string {
  const parts = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: "Asia/Dubai",
      year: "numeric",
      month: "2-digit",
    },
  ).formatToParts(new Date());

  return `${
    parts.find(x => x.type === "year")?.value
  }-${
    parts.find(x => x.type === "month")?.value
  }`;
}

export function monthsEnding(month: string) {
  const date = new Date(`${month}-01T00:00:00Z`);

  return Array.from(
    { length: 6 },
    (_, i) => {
      const d = new Date(date);

      d.setUTCMonth(d.getUTCMonth() - 5 + i);

      return {
        value: d.toISOString().slice(0, 7),

        label: new Intl.DateTimeFormat(
          "en-GB",
          {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          },
        ).format(d),

        short: new Intl.DateTimeFormat(
          "en-GB",
          {
            month: "short",
            timeZone: "UTC",
          },
        ).format(d),
      };
    },
  );
}

export const MONTHS =
  monthsEnding(currentDubaiMonth());

export const fullDate = (date: string) => {
  const d = new Date(
    `${date.slice(0, 10)}T00:00:00Z`,
  );

  return Number.isNaN(d.getTime())
    ? "—"
    : new Intl.DateTimeFormat(
        "en-GB",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        },
      ).format(d);
};

export const shortSummary = (summary: string) =>
  summary.trim().split(/\s+/).length > 4
    ? summary
        .trim()
        .split(/\s+/)
        .slice(0, 4)
        .join(" ") + "…"
    : summary;

export const hoursLabel = (minutes: number | null) =>
  minutes === null
    ? "—"
    : (minutes / 60).toFixed(1);

export const monthRating = (
  employee: Employee,
  month: string,
  state: PreviewState,
) =>
  state.ratings[
    `${employee.id}:${month}`
  ]?.score ?? null;

export const averageRating = (employee: Employee) =>
  employee.averageRating;

function balanceLabel(
  balances: Balance[],
  kind: string,
) {
  const matches = balances.filter(
    b =>
      new RegExp(`\\b${kind}\\b`, "i").test(
        `${b.code.replace(/_/g, " ")} ${b.name}`,
      ),
  );

  return matches.length
    ? matches
        .map(b => `${b.available} ${b.unit}`)
        .join(" / ")
    : "—";
}

export function mapMember(m: Member): Employee {
  return {
    id: m.employeeId,
    code: m.employeeCode ?? "—",
    name: m.name,
    title: m.title ?? "—",
    vendor: m.vendorName ?? "—",
    department: m.department ?? "—",
    email: "—",
    assignedSince: "",
    contractEnds: m.contractEnd ?? "",

    daysWorked: m.daysWorked,
    workingDays: m.scheduledDays,

    annualLeave: "—",
    sickLeave: "—",

    leavesTaken: m.leavesTaken.length
      ? m.leavesTaken
          .map(x => `${x.units} ${x.unit}`)
          .join(" / ")
      : "0",

    totalHours: m.totalHours,
    workReportsSubmitted: m.workReportsSubmitted,
    averageRating: m.averageRating,
    balances: [],
  };
}

export function mapDetails(d: Details): Employee {
  const a = d.employee;

  return {
    id: a.id,
    code: a.code ?? "—",
    name: a.name,
    title: a.title ?? "—",
    vendor: a.vendorName ?? "—",
    department: a.department ?? "—",
    email: a.email ?? "—",
    assignedSince: a.assignedSince ?? "",
    contractEnds: a.contractEnd ?? "",

    daysWorked: d.kpis.daysWorked,
    workingDays: null,

    annualLeave: balanceLabel(
      d.leaveBalances,
      "annual",
    ),

    sickLeave: balanceLabel(
      d.leaveBalances,
      "sick",
    ),

    leavesTaken: "—",
    totalHours: d.kpis.hoursClocked,
    workReportsSubmitted: d.kpis.dailyReports,
    averageRating: d.kpis.averageRatingToDate,
    balances: d.leaveBalances,
  };
}

export function mapCorrection(
  c: Correction,
  employeeId: string,
  employeeName: string,
): AttendanceCorrection {
  const stamp = (
    at: string | null,
    clock: string | null,
  ) =>
    at
      ? new Intl.DateTimeFormat(
          "en-GB",
          {
            timeZone: "Asia/Dubai",
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          },
        ).format(new Date(at))
      : clock ?? "Missing";

  return {
    id: c.id,
    reportId: `${employeeId}:${c.date}`,
    employeeName,
    field: "punches",

    original:
      `In: ${stamp(
        c.originalCheckInAt,
        c.originalClockIn,
      )} | Out: ${stamp(
        c.originalCheckOutAt,
        c.originalClockOut,
      )}`,

    requested:
      `In: ${stamp(
        c.requestedCheckInAt,
        c.requestedClockIn,
      )} | Out: ${stamp(
        c.requestedCheckOutAt,
        c.requestedClockOut,
      )}`,

    reason: [
      c.reason,
      c.remarks,
    ]
      .filter(Boolean)
      .join(" — "),

    status: c.status,

    managerRemark:
      c.reviewerRemarks ?? "",

    canDecide:
      c.canDecide ??
      c.status === "pending",
  };
}

export function mapLeave(l: Leave): LeaveRequest {
  return {
    id: l.id,
    employeeId: l.employeeId,
    employeeName: l.employeeName,
    type: l.leaveTypeName ?? "—",

    dates:
      `${fullDate(l.startDate)} – ${fullDate(l.endDate)}`,

    reason: l.reason ?? "—",
    status: "Approved",

    monthUnits:
      `${l.monthUnits} ${l.entitlementUnit.toLowerCase()}`,

    approvedOn: l.finalDecisionDate
      ? fullDate(l.finalDecisionDate)
      : "—",
  };
}

export function mapDay(
  d: Day,
  employee: Employee,
): ReportView {
  const a = d.attendance;
  const w = d.work;

  const corrections = a.corrections.map(
    c =>
      mapCorrection(
        c,
        employee.id,
        employee.name,
      ),
  );

  const decision: WorkDecision | undefined =
    w &&
    ["accepted", "inquiry"].includes(w.reviewStatus)
      ? {
          status:
            w.reviewStatus as WorkDecision["status"],

          amendment:
            w.amendment?.required ? "yes" : "no",

          amendmentRemark:
            w.amendment?.remarks ?? "",

          salaryDecision:
            w.payrollDecision === "recommend_deduction"
              ? "recommend"
              : "none",

          managerRemark:
            w.reviewNote ??
            w.payrollReason ??
            "",
        }
      : undefined;

  return {
    id: `${employee.id}:${d.date}`,
    employeeId: employee.id,
    date: d.date,

    clockIn: a.clockIn,
    clockOut: a.clockOut,

    summary:
      w?.details ??
      "No work report submitted",

    sessions: a.sessions.map(s => ({
      in: s.checkIn,
      out: s.checkOut,
    })),

    minutes: a.workedMinutes,
    isShort: a.isShortDay,
    corrections,

    hasPendingCorrection:
      corrections.some(c => c.status === "pending"),

    hasWork: !!w,
    canReviewWork: w?.reviewStatus === "pending",
    decision,
  };
}

export function canViewOutsourcedTeam(
  user: UserSession | null,
): boolean {
  if (!user) return false;

  if (
    user.isSuperAdmin ||
    user.roles?.some(
      role =>
        ["SYSTEM_ADMIN", "SUPERADMIN"].includes(
          role.toUpperCase(),
        ),
    ) ||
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
    "DEPT_HEAD",
    "DEPARTMENT_HEAD",
    "HOD",
  ]);

  return (
    (user.roles ?? []).some(
      role =>
        managerRoles.has(
          role
            .toUpperCase()
            .replace(/[\s-]/g, "_"),
        ),
    ) ||
    (user.permissions ?? []).some(
      permission =>
        [
          "OUTSOURCED_TEAM_VIEW",
          "WORK_REPORT_VIEW_MANAGER",
        ].includes(permission.toUpperCase()),
    )
  );
}