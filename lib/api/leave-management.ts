
export interface LeaveType {
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  description: string | null;
  isActive: boolean | null;
}

export interface LeavePlan {
  leavePlanId: string;
  fiscalYearId: string | null;
  leaveTypeId: string;
  planType: string;
  entitlementUnit: "DAYS" | "HOURS";
  annualEntitlement: number | null;
  accrualFrequency: string | null;
  accrualRate: number | null;
  carryforwardLimit: number | null;
  carryforwardExpiryMonths: number | null;
  waitingPeriodDays: number;
  minRequestUnits: number | null;
  maxRequestUnits: number | null;
  advanceNoticeDays: number;
  allowHalfDay: boolean;
  excludeNonWorkingDays: boolean;
  excludePublicHolidays: boolean;
  requiresDocument: boolean;
}

export type LeavePlanInput = {
  leaveTypeId: string;
  planType: string;
  entitlementUnit: "DAYS" | "HOURS";
  annualEntitlement?: number | null;
  accrualFrequency?: string | null;
  accrualRate?: number | null;
  carryforwardLimit?: number | null;
  carryforwardExpiryMonths?: number | null;
  waitingPeriodDays?: number;
  minRequestUnits?: number | null;
  maxRequestUnits?: number | null;
  advanceNoticeDays?: number;
  allowHalfDay?: boolean;
  excludeNonWorkingDays?: boolean;
  excludePublicHolidays?: boolean;
  requiresDocument?: boolean;
};

async function api<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(
    `/api/leave/${path}`,
    {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...init?.headers,
      },
    }
  );

  const body: unknown =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  const object =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;

  if (!response.ok) {
    const error =
      object?.error &&
      typeof object.error === "object"
        ? object.error as Record<string, unknown>
        : null;

    throw new Error(
      String(
        error?.message ??
        object?.message ??
        `Leave API returned ${response.status}`
      )
    );
  }

  // Support the standard OMS {success,data,meta}
  // envelope and already-unwrapped data.
  return (
    object?.success === true &&
    "data" in object
      ? object.data
      : body
  ) as T;
}

export function getLeaveTypes() {
  return api<LeaveType[]>("types");
}

export function getLeavePlans() {
  return api<LeavePlan[]>("plans");
}

export function createLeavePlan(input: LeavePlanInput) {
  return api<LeavePlan>("plans", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateLeavePlan(
  id: string,
  input: Partial<LeavePlanInput>
) {
  return api<LeavePlan>(
    `plans/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
}

export function deleteLeavePlan(id: string) {
  return api<{
    success: boolean;
    message: string;
  }>(
    `plans/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}
