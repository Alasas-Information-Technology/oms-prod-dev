const ROOT = "/api/outsourced-team";

export type Balance = {
  enrollmentId: string;
  code: string;
  name: string;
  unit: string;
  entitled: number;
  used: number;
  pending: number;
  available: number;
  asOfDate: string;
};

export type Rating = {
  month: string;
  score: number;
  comment: string | null;
};

export type Correction = {
  id: string;
  date: string;
  status: string;
  employeeId?: string;
  employeeName?: string;
  employeeCode?: string | null;
  originalClockIn: string | null;
  originalClockOut: string | null;
  requestedClockIn: string | null;
  requestedClockOut: string | null;
  originalCheckInAt: string | null;
  originalCheckOutAt: string | null;
  requestedCheckInAt: string | null;
  requestedCheckOutAt: string | null;
  reason: string | null;
  remarks: string | null;
  reviewerRemarks: string | null;
  canDecide?: boolean;
};

export type Leave = {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveTypeName: string | null;
  startDate: string;
  endDate: string;
  requestedUnits: number;
  monthUnits: number;
  entitlementUnit: string;
  reason: string | null;
  status: "APPROVED";
  finalDecisionDate: string | null;
};

export type Member = {
  employeeId: string;
  employeeCode: string | null;
  name: string;
  title: string | null;
  department: string | null;
  vendorName: string | null;
  contractEnd: string | null;
  daysWorked: number;
  scheduledDays: number | null;
  totalHours: number;
  workReportsSubmitted: number;
  averageRating: number | null;
  leavesTaken: {
    unit: string;
    units: number;
  }[];
};

export type Overview = {
  month: string;
  employees: Member[];
  kpis: {
    attendancePercentage: number | null;
    hoursClocked: number;
    hoursPerDay: number;
    shortHourDays: number;
    dailyReportsSubmitted: number;
    averageRatingToDate: number | null;
  };
};

export type ApprovedLeaveDay = {
  id: string;
  date: string;
  name: string;
  units: number;
  unit: string;
};

export type Day = {
  date: string;
  leaves: ApprovedLeaveDay[];
  leaveWithoutPunches: boolean;

  attendance: {
    status: string | null;
    clockIn: string | null;
    clockOut: string | null;
    workedMinutes: number | null;
    isShortDay: boolean;
    hasOpenSession: boolean;

    sessions: {
      id: string;
      checkIn: string | null;
      checkOut: string | null;
      checkInAt: string | null;
      checkOutAt: string | null;
    }[];

    corrections: Correction[];
  };

  work: {
    id: string;
    details: string;
    reviewStatus: string;
    reviewNote: string | null;
    payrollDecision: string | null;
    payrollReason: string | null;

    amendment: {
      required: boolean;
      remarks: string | null;
    } | null;
  } | null;
};

export type Details = {
  month: string;

  employee: {
    id: string;
    code: string | null;
    name: string;
    title: string | null;
    department: string | null;
    vendorName: string | null;
    contractEnd: string | null;
    joiningDate: string | null;
    assignedSince: string | null;
    email: string | null;
  };

  days: Day[];
  leaveBalances: Balance[];

  hoursHistory: {
    month: string;
    hours: number;
  }[];

  ratings: Rating[];

  kpis: {
    daysWorked: number;
    hoursClocked: number;
    dailyReports: number;
    flaggedDays: number;
    averageRatingToDate: number | null;
  };
};

export type WorkInput = {
  amendmentRequired: boolean;
  amendmentRemarks?: string;

  decision:
    | "approve"
    | "no_deduction"
    | "recommend_deduction"
    | "inquiry";

  managerRemarks?: string;
};

let refresh: Promise<boolean> | null = null;

async function refreshSession() {
  if (!refresh) {
    refresh = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(
        async r =>
          r.ok &&
          (await r.json()).success === true,
      )
      .catch(() => false)
      .finally(() => {
        refresh = null;
      });
  }

  return refresh;
}

async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const send = () =>
    fetch(ROOT + path, {
      method,
      credentials: "same-origin",
      cache: "no-store",

      headers: {
        Accept: "application/json",
        ...(body === undefined
          ? {}
          : {
              "Content-Type": "application/json",
            }),
      },

      ...(body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
          }),
    });

  let res = await send();

  if (res.status === 401 && await refreshSession()) {
    res = await send();
  }

  const value = await res.json().catch(() => null);

  if (!res.ok) {
    const msg =
      value?.error?.message ??
      value?.message;

    throw new Error(
      Array.isArray(msg)
        ? msg.join("; ")
        : typeof msg === "string"
          ? msg
          : `OMS request failed (${res.status})`,
    );
  }

  if (value === null) {
    throw new Error("Empty or invalid OMS response.");
  }

  return value.success === true && "data" in value
    ? value.data
    : value;
}

const e = encodeURIComponent;

export const getOutsourcedOverview = (
  month: string,
) =>
  api<Overview>(
    `/overview?month=${e(month)}`,
  );

export const getOutsourcedEmployee = (
  id: string,
  month: string,
) =>
  api<Details>(
    `/employees/${e(id)}?month=${e(month)}`,
  );

export const getOutsourcedRatings = (
  id: string,
) =>
  api<{
    employeeId: string;
    ratings: Rating[];
  }>(
    `/employees/${e(id)}/ratings`,
  );

export const getOutsourcedCorrections = (
  status: "all" | "pending" = "all",
) =>
  api<Correction[]>(
    `/corrections?status=${status}`,
  );

export const getOutsourcedLeaves = (
  month: string,
) =>
  api<Leave[]>(
    `/leaves?month=${e(month)}`,
  );

export const decideOutsourcedWork = (
  id: string,
  date: string,
  input: WorkInput,
) =>
  api<unknown>(
    `/employees/${e(id)}/work/${e(date)}/decision`,
    "PUT",
    input,
  );

export const saveOutsourcedRating = (
  id: string,
  month: string,
  score: number,
  comment: string,
) =>
  api<unknown>(
    `/employees/${e(id)}/ratings/${e(month)}`,
    "PUT",
    { score, comment },
  );

export const decideOutsourcedCorrection = (
  id: string,
  decision: "approved" | "rejected",
  remarks: string,
) =>
  api<unknown>(
    `/corrections/${e(id)}/decision`,
    "PATCH",
    { decision, remarks },
  );