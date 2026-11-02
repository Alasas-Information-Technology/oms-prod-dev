
/**
 * Leave Setup API client.
 * Leave Main and Leave Approval intentionally do not use these endpoints.
 */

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
  fiscalYearId?: string | null;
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

async function request<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(`/api/leave/${path}`, {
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
  });

  const body: unknown =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  const object =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;

  const nestedError =
    object?.error && typeof object.error === "object"
      ? (object.error as Record<string, unknown>)
      : null;

  if (!response.ok) {
    const rawMessage =
      nestedError?.message ?? object?.message;

    const message = Array.isArray(rawMessage)
      ? rawMessage.map(String).join("; ")
      : typeof rawMessage === "string"
        ? rawMessage
        : `Request failed (${response.status})`;

    throw new Error(message);
  }

  return (
    object?.success === true && "data" in object
      ? object.data
      : body
  ) as T;
}

export async function getLeaveTypes(): Promise<LeaveType[]> {
  const value = await request<unknown>("types");

  if (!Array.isArray(value)) {
    throw new Error("Unexpected Leave Types API response.");
  }

  return value as LeaveType[];
}

export async function getLeavePlans(): Promise<LeavePlan[]> {
  const value = await request<unknown>("plans");

  if (!Array.isArray(value)) {
    throw new Error("Unexpected Leave Plans API response.");
  }

  return value as LeavePlan[];
}

export function createLeavePlan(payload: LeavePlanInput) {
  return request<LeavePlan>("plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateLeavePlan(
  id: string,
  payload: Partial<LeavePlanInput>
) {
  return request<LeavePlan>(
    `plans/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export function deleteLeavePlan(id: string) {
  return request<{
    success: boolean;
    message: string;
  }>(
    `plans/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}
