/**
 * Leave Setup API client.
 * Leave Main and Leave Approval intentionally do not use these endpoints.
 */

export interface LeaveType {
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  leaveTypeDescription: string | null;
  description?: string | null;
  pastDay: boolean;
  currentDay: boolean;
  futureDay: boolean;
  sameDate: boolean;
  hoursEntry: boolean;
  displayOrder: number;
  requiresDocument: boolean;
  isActive: boolean;
  isDeleted?: boolean;
  createdBy?: string;
  createdDate?: string | null;
  modifiedBy?: string | null;
  modifiedDate?: string | null;
}

export type LeaveTypeInput = {
  leaveTypeCode: string;
  leaveTypeName: string;
  leaveTypeDescription?: string | null;
  pastDay?: boolean;
  currentDay?: boolean;
  futureDay?: boolean;
  sameDate?: boolean;
  hoursEntry?: boolean;
  displayOrder?: number;
  requiresDocument?: boolean;
  isActive?: boolean;
};

export type LeaveTypeFilterOptions = {
  search?: string;
  isActive?: boolean;
  hoursEntry?: boolean;
  requiresDocument?: boolean;
  includeInactive?: boolean;
};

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

function normalizeLeaveType(raw: Record<string, unknown>): LeaveType {
  const desc =
    typeof raw.leaveTypeDescription === "string"
      ? raw.leaveTypeDescription
      : typeof raw.description === "string"
        ? raw.description
        : null;

  return {
    leaveTypeId: String(raw.leaveTypeId ?? ""),
    leaveTypeCode: String(raw.leaveTypeCode ?? ""),
    leaveTypeName: String(raw.leaveTypeName ?? ""),
    leaveTypeDescription: desc,
    description: desc,
    pastDay: Boolean(raw.pastDay ?? false),
    currentDay: raw.currentDay === undefined ? true : Boolean(raw.currentDay),
    futureDay: raw.futureDay === undefined ? true : Boolean(raw.futureDay),
    sameDate: raw.sameDate === undefined ? true : Boolean(raw.sameDate),
    hoursEntry: Boolean(raw.hoursEntry ?? false),
    displayOrder: Number(raw.displayOrder ?? 0),
    requiresDocument: Boolean(raw.requiresDocument ?? false),
    isActive: raw.isActive === undefined ? true : Boolean(raw.isActive),
    isDeleted: Boolean(raw.isDeleted ?? false),
    createdBy: typeof raw.createdBy === "string" ? raw.createdBy : undefined,
    createdDate:
      typeof raw.createdDate === "string" ? raw.createdDate : null,
    modifiedBy:
      typeof raw.modifiedBy === "string" ? raw.modifiedBy : null,
    modifiedDate:
      typeof raw.modifiedDate === "string" ? raw.modifiedDate : null,
  };
}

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

  const meta =
    object?.meta && typeof object.meta === "object"
      ? (object.meta as Record<string, unknown>)
      : null;

  const correlationId =
    typeof meta?.correlationId === "string"
      ? meta.correlationId
      : undefined;

  const nestedError =
    object?.error && typeof object.error === "object"
      ? (object.error as Record<string, unknown>)
      : null;

  if (!response.ok) {
    if (correlationId) {
      console.error(
        `[Leave API Error] status=${response.status} path=/api/leave/${path} correlationId=${correlationId}`
      );
    }

    const rawDetails = nestedError?.details;
    const rawMessage =
      nestedError?.message ?? object?.message;

    let message = Array.isArray(rawMessage)
      ? rawMessage.map(String).join("; ")
      : typeof rawMessage === "string"
        ? rawMessage
        : `Request failed (${response.status})`;

    if (
      Array.isArray(rawDetails) &&
      rawDetails.length > 0 &&
      message === "Validation failed"
    ) {
      message = rawDetails.map(String).join("; ");
    }

    const err = new Error(message) as Error & {
      code?: string;
      status?: number;
      correlationId?: string;
    };
    if (typeof nestedError?.code === "string") {
      err.code = nestedError.code;
    }
    err.status = response.status;
    err.correlationId = correlationId;

    throw err;
  }

  return (
    object?.success === true && "data" in object
      ? object.data
      : body
  ) as T;
}

export async function getLeaveTypes(
  filters?: LeaveTypeFilterOptions
): Promise<LeaveType[]> {
  const params = new URLSearchParams();

  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters?.isActive !== undefined) {
    params.set("isActive", String(filters.isActive));
  }
  if (filters?.hoursEntry !== undefined) {
    params.set("hoursEntry", String(filters.hoursEntry));
  }
  if (filters?.requiresDocument !== undefined) {
    params.set(
      "requiresDocument",
      String(filters.requiresDocument)
    );
  }
  if (filters?.includeInactive !== undefined) {
    params.set(
      "includeInactive",
      String(filters.includeInactive)
    );
  }

  const query = params.toString();
  const path = query ? `types?${query}` : "types";

  const value = await request<unknown>(path);

  if (!Array.isArray(value)) {
    throw new Error("Unexpected Leave Types API response.");
  }

  return value.map((item) =>
    normalizeLeaveType(
      (item ?? {}) as Record<string, unknown>
    )
  );
}

export async function getLeaveTypeById(
  id: string
): Promise<LeaveType> {
  const value = await request<Record<string, unknown>>(
    `types/${encodeURIComponent(id)}`
  );
  return normalizeLeaveType(value ?? {});
}

export async function createLeaveType(
  payload: LeaveTypeInput
): Promise<LeaveType> {
  const value = await request<Record<string, unknown>>(
    "types",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return normalizeLeaveType(value ?? {});
}

export async function updateLeaveType(
  id: string,
  payload: Partial<LeaveTypeInput>
): Promise<LeaveType> {
  const value = await request<Record<string, unknown>>(
    `types/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return normalizeLeaveType(value ?? {});
}

export function deleteLeaveType(id: string) {
  return request<{
    success: boolean;
    message: string;
  }>(`types/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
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
