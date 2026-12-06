/**
 * Leave Management & Setup API client.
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

export type LeavePlanFilterOptions = {
  search?: string;
  fiscalYearId?: string;
  leaveTypeId?: string;
  planType?: string;
  entitlementUnit?: "DAYS" | "HOURS";
  includeInactive?: boolean;
};

export interface LeavePlanEligibility {
  eligibilityId: string;
  leavePlanId: string;
  planCode?: string | null;
  leaveTypeName?: string | null;
  orgUnitId: string | null;
  orgUnitName?: string | null;
  gradeId: string | null;
  gradeCode?: string | null;
  vendorId: string | null;
  employmentType: string | null;
  minServiceDays: number;
  maxServiceDays: number | null;
  includesChildOrgUnits: boolean;
  priority: number;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  isActive: boolean;
}

export interface HolidayDayRecord {
  holidayDayId: string;
  holidayCalendarId: string;
  calendarCode?: string;
  calendarName?: string;
  holidayDate: string;
  holidayName: string;
  holidayFraction: number;
  remarks?: string | null;
  isActive: boolean;
}

export interface LeaveAttachmentMeta {
  fileId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sizeFormatted: string;
  employeeId: string;
  relativePath: string;
  uploadedAt: string;
}

export interface LeaveBalanceItem {
  enrollmentId: string;
  leavePlanId: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  planName: string;
  entitled: number;
  used: number;
  pending: number;
  available: number;
  unit: "days" | "hours";
  asOfDate: string;
}

export interface TeamAvailabilityMember {
  employeeId: string;
  name: string;
  initials: string;
  designation: string | null;
  isManager: boolean;
  status: "AVAILABLE" | "ON_LEAVE" | "PENDING_LEAVE";
  statusText: string;
  leaveDates?: string | null;
}

export interface TeamAvailabilityResponse {
  members: TeamAvailabilityMember[];
  onLeaveCount: number;
  managerAvailable: boolean;
  summaryMessage: string;
}

export interface ApprovalRouteStep {
  stepKey: string;
  stage: number;
  role: string;
  name: string;
  approverUserId: string | null;
  status: string;
  slaHours: number;
  skippedReason?: string | null;
}

export interface LeaveApprovalStageItem {
  stage: number;
  stepKey: "SECTION_HEAD" | "DEPT_HEAD" | "HR";
  roleLabel: string;
  approverName: string;
  approverUserId?: string | null;
  status: "PENDING" | "APPROVED" | "SENT_BACK" | "REJECTED" | "NOT_STARTED";
  decidedAt?: string | null;
  remarks?: string | null;
}

export interface LeaveRequestItem {
  leaveRequestId: string;
  requestNumber: string;
  employeeId: string;
  employeeCode?: string | null;
  employeeName?: string | null;
  enrollmentId: string;
  leavePlanId: string;
  planCode?: string | null;
  leaveTypeId?: string | null;
  leaveTypeCode?: string | null;
  leaveTypeName?: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  requestedUnits: number;
  entitlementUnit: string;
  reason: string | null;
  requestStatus: string;
  effectiveStatusLabel?: string;
  currentStage?: number | null;
  currentStageRole?: "SECTION_HEAD" | "DEPT_HEAD" | "HR" | null;
  currentStageLabel?: string | null;
  canCurrentUserDecide?: boolean;
  hasCurrentUserDecided?: boolean;
  isOwnRequest?: boolean;
  viewerIsApprover?: boolean;
  viewerRoleLabel?: string;
  approvalStages?: LeaveApprovalStageItem[];
  approvalVersion: number;
  approvalInstanceId: string | null;
  submittedDate: string | null;
  finalDecisionDate: string | null;
  cancellationReason: string | null;
  attachment?: LeaveAttachmentMeta | null;
  returnFeedback?: {
    comment: string | null;
    linkedField?: "DATE" | "ATTACHMENT" | "REASON" | "GENERAL";
    returnedBy?: string | null;
    returnedAt?: string | null;
  } | null;
  usedBalance?: number;
  remainingBalance?: number;
  pendingBalance?: number;
  availableBalance?: number;
  days?: Array<{
    leaveRequestDayId: string;
    leaveDate: string;
    chargeableUnits: number;
    isWorkingDay: boolean;
    isPublicHoliday: boolean;
    calculationNote: string | null;
  }>;
  approvalHistory?: Array<{
    approvalHistoryId: string;
    approvalVersion: number;
    stepNumber: number;
    approverName?: string | null;
    approverRoleCode: string | null;
    actionCode: string;
    actionDate: string;
    remarks: string | null;
  }>;
  nextAction?: {
    code: string;
    label: string;
    href: string;
    tone: string;
  };
  secondaryActions?: Array<{
    code: "WITHDRAW" | "CANCEL";
    label: string;
    danger?: boolean;
  }>;
  createdDate: string | null;
}

export interface LeaveFormContextResponse {
  asOfDate: string;
  employee: {
    employeeId: string;
    employeeCode: string;
    employeeName: string;
    userId: string | null;
    orgUnitId: string | null;
    reportingManagerName: string | null;
  };
  viewer?: {
    userId: string;
    employeeId: string | null;
    displayName: string;
    roles: string[];
    isApprover: boolean;
    isAdmin: boolean;
    approverStages: number[];
    roleLabel: string;
  };
  leaveTypes: Array<{
    leaveTypeId: string;
    leaveTypeCode: string;
    leaveTypeName: string;
    leaveTypeDescription: string | null;
    leavePlanId: string;
    planCode: string;
    enrollmentId: string;
    entitlementUnit: "DAYS" | "HOURS";
    pastDay: boolean;
    currentDay: boolean;
    futureDay: boolean;
    sameDate: boolean;
    hoursEntry: boolean;
    allowHalfDay: boolean;
    allowNegativeBalance: boolean;
    excludeNonWorkingDays: boolean;
    excludePublicHolidays: boolean;
    requiresDocument: boolean;
    reasonRequired: boolean;
    hrApprovalRequired: boolean;
    advanceNoticeDays: number;
    minRequestUnits: number | null;
    maxRequestUnits: number | null;
    carryforwardLimit: number | null;
    payrollTreatment: string;
    displayOrder: number;
    entitled: number;
    used: number;
    pending: number;
    available: number;
  }>;
  balances: LeaveBalanceItem[];
  holidays: Array<{
    holidayDate: string;
    holidayName: string;
    isHalfDay?: boolean;
  }>;
  teamAvailability: TeamAvailabilityResponse;
  defaultRoute: ApprovalRouteStep[];
  requests: LeaveRequestItem[];
}

export interface LeavePreviewResponse {
  isValid: boolean;
  duration: {
    startDate: string;
    endDate: string;
    entitlementUnit: "DAYS" | "HOURS";
    calendarDays: number;
    workingDays: number;
    weekendDays: number;
    holidayDays: number;
    requestedDays: number;
    requestedUnits: number;
    holidaysInPeriod: Array<{ date: string; name: string }>;
    days: Array<{
      date: string;
      dayName: string;
      isWorkingDay: boolean;
      isHoliday: boolean;
      holidayName?: string | null;
      appliedUnits: number;
      dayType: string;
    }>;
  };
  balanceImpact: {
    enrollmentId: string;
    entitled: number;
    used: number;
    pending: number;
    balanceBefore: number;
    requestedUnits: number;
    balanceAfter: number;
    exceedsBalance: boolean;
    allowNegativeBalance: boolean;
    unit: string;
  };
  conflicts: Array<{
    code: string;
    field?: string;
    message: string;
    details?: Record<string, unknown>;
  }>;
  violations: Array<{
    code: string;
    field?: string;
    message: string;
    details?: Record<string, unknown>;
  }>;
  warnings: string[];
  route: ApprovalRouteStep[];
  teamAvailability: TeamAvailabilityResponse;
}

function normalizeNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function normalizeLeavePlan(raw: Record<string, unknown>): LeavePlan {
  const unit = String(raw.entitlementUnit ?? "DAYS").toUpperCase();
  return {
    leavePlanId: String(raw.leavePlanId ?? ""),
    fiscalYearId:
      typeof raw.fiscalYearId === "string" && raw.fiscalYearId.trim()
        ? raw.fiscalYearId
        : null,
    leaveTypeId: String(raw.leaveTypeId ?? ""),
    planType: String(raw.planType ?? ""),
    entitlementUnit: unit === "HOURS" ? "HOURS" : "DAYS",
    annualEntitlement: normalizeNullableNumber(raw.annualEntitlement),
    accrualFrequency:
      typeof raw.accrualFrequency === "string" && raw.accrualFrequency.trim()
        ? raw.accrualFrequency
        : null,
    accrualRate: normalizeNullableNumber(raw.accrualRate),
    carryforwardLimit: normalizeNullableNumber(raw.carryforwardLimit),
    carryforwardExpiryMonths: normalizeNullableNumber(
      raw.carryforwardExpiryMonths
    ),
    waitingPeriodDays: Number(raw.waitingPeriodDays ?? 0),
    minRequestUnits: normalizeNullableNumber(raw.minRequestUnits),
    maxRequestUnits: normalizeNullableNumber(raw.maxRequestUnits),
    advanceNoticeDays: Number(raw.advanceNoticeDays ?? 0),
    allowHalfDay:
      raw.allowHalfDay === undefined ? true : Boolean(raw.allowHalfDay),
    excludeNonWorkingDays:
      raw.excludeNonWorkingDays === undefined
        ? true
        : Boolean(raw.excludeNonWorkingDays),
    excludePublicHolidays:
      raw.excludePublicHolidays === undefined
        ? true
        : Boolean(raw.excludePublicHolidays),
    requiresDocument: Boolean(raw.requiresDocument ?? false),
  };
}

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
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;

  const personaHeaders: Record<string, string> = {};
  if (typeof window !== "undefined") {
    try {
      const rawPersona = localStorage.getItem("diez_active_persona");
      if (rawPersona) {
        const p = JSON.parse(rawPersona);
        if (p?.userId) personaHeaders["x-user-id"] = String(p.userId);
        if (p?.email) personaHeaders["x-email"] = String(p.email);
      }
    } catch {
      // ignore
    }
  }

  const doFetch = () =>
    fetch(`/api/leave/${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body && !isFormData
          ? { "Content-Type": "application/json" }
          : {}),
        ...personaHeaders,
        ...init?.headers,
      },
    });

  let response = await doFetch();

  if (response.status === 401 && typeof window !== "undefined") {
    try {
      const refreshResp = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "same-origin",
      });
      if (refreshResp.ok) {
        response = await doFetch();
      }
    } catch {
      // ignore refresh error
    }
  }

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
    } else if (typeof object?.code === "string") {
      err.code = object.code;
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

// =====================================================
// 1. LEAVE TYPES & PLANS (SETUP)
// =====================================================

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

export async function getLeavePlans(
  filters?: LeavePlanFilterOptions
): Promise<LeavePlan[]> {
  const params = new URLSearchParams();

  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters?.fiscalYearId?.trim()) {
    params.set("fiscalYearId", filters.fiscalYearId.trim());
  }
  if (filters?.leaveTypeId?.trim()) {
    params.set("leaveTypeId", filters.leaveTypeId.trim());
  }
  if (filters?.planType?.trim()) {
    params.set("planType", filters.planType.trim());
  }
  if (filters?.entitlementUnit) {
    params.set("entitlementUnit", filters.entitlementUnit);
  }
  if (filters?.includeInactive !== undefined) {
    params.set("includeInactive", String(filters.includeInactive));
  }

  const query = params.toString();
  const path = query ? `plans?${query}` : "plans";

  const value = await request<unknown>(path);

  if (!Array.isArray(value)) {
    throw new Error("Unexpected Leave Plans API response.");
  }

  return value.map((item) =>
    normalizeLeavePlan((item ?? {}) as Record<string, unknown>)
  );
}

export async function getLeavePlanById(
  id: string
): Promise<LeavePlan> {
  const value = await request<Record<string, unknown>>(
    `plans/${encodeURIComponent(id)}`
  );
  return normalizeLeavePlan(value ?? {});
}

export async function createLeavePlan(
  payload: LeavePlanInput
): Promise<LeavePlan> {
  const value = await request<Record<string, unknown>>(
    "plans",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return normalizeLeavePlan(value ?? {});
}

export async function updateLeavePlan(
  id: string,
  payload: Partial<LeavePlanInput>
): Promise<LeavePlan> {
  const value = await request<Record<string, unknown>>(
    `plans/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return normalizeLeavePlan(value ?? {});
}

export function deleteLeavePlan(id: string) {
  return request<{
    success?: boolean;
    message: string;
  }>(
    `plans/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}

// =====================================================
// 2. PLAN ELIGIBILITY & HOLIDAY CALENDARS (SETUP)
// =====================================================

export async function getLeavePlanEligibility(
  leavePlanId?: string
): Promise<LeavePlanEligibility[]> {
  const query = leavePlanId
    ? `?leavePlanId=${encodeURIComponent(leavePlanId)}`
    : "";
  return request<LeavePlanEligibility[]>(`eligibility${query}`);
}

export async function createLeavePlanEligibility(
  payload: Partial<LeavePlanEligibility>
): Promise<LeavePlanEligibility> {
  return request<LeavePlanEligibility>("eligibility", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteLeavePlanEligibility(id: string) {
  return request<{ success: boolean; message: string }>(
    `eligibility/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function getHolidayCalendars(): Promise<{
  calendars: unknown[];
  days: HolidayDayRecord[];
}> {
  return request<{ calendars: unknown[]; days: HolidayDayRecord[] }>(
    "holidays"
  );
}

export async function createHolidayDay(payload: {
  holidayDate: string;
  holidayName: string;
  holidayFraction?: number;
  remarks?: string;
}): Promise<HolidayDayRecord> {
  return request<HolidayDayRecord>("holidays", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteHolidayDay(id: string) {
  return request<{ success: boolean; message: string }>(
    `holidays/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

// =====================================================
// 3. APPLY FOR LEAVE, PREVIEW, REQUESTS & DOCUMENTS
// =====================================================

export async function getLeaveFormContext(params?: {
  employeeId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<LeaveFormContextResponse> {
  const sp = new URLSearchParams();
  if (params?.employeeId) sp.set("employeeId", params.employeeId);
  if (params?.startDate) sp.set("startDate", params.startDate);
  if (params?.endDate) sp.set("endDate", params.endDate);
  const q = sp.toString();
  return request<LeaveFormContextResponse>(
    q ? `form-context?${q}` : "form-context"
  );
}

export async function previewLeaveRequest(payload: {
  leaveRequestId?: string;
  employeeId?: string;
  leaveTypeId?: string;
  leavePlanId?: string;
  enrollmentId?: string;
  startDate: string;
  endDate: string;
  isHalfDay?: boolean;
  halfDayType?: "FIRST_HALF" | "SECOND_HALF";
  startTime?: string | null;
  endTime?: string | null;
  reason?: string | null;
  hasAttachment?: boolean;
}): Promise<LeavePreviewResponse> {
  return request<LeavePreviewResponse>("preview", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function uploadLeaveDocument(
  file: File,
  employeeId?: string
): Promise<LeaveAttachmentMeta> {
  const formData = new FormData();
  formData.append("file", file);
  if (employeeId) {
    formData.append("employeeId", employeeId);
  }
  return request<LeaveAttachmentMeta>("documents/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getLeaveRequests(filters?: {
  employeeId?: string;
  requestStatus?: string;
  scope?: "mine" | "team" | "all";
  search?: string;
}): Promise<LeaveRequestItem[]> {
  const sp = new URLSearchParams();
  if (filters?.employeeId) sp.set("employeeId", filters.employeeId);
  if (filters?.requestStatus) sp.set("requestStatus", filters.requestStatus);
  if (filters?.scope) sp.set("scope", filters.scope);
  if (filters?.search) sp.set("search", filters.search);
  const q = sp.toString();
  return request<LeaveRequestItem[]>(q ? `requests?${q}` : "requests");
}

export async function getLeaveRequestById(
  id: string
): Promise<LeaveRequestItem> {
  return request<LeaveRequestItem>(`requests/${encodeURIComponent(id)}`);
}

export async function createLeaveRequest(
  payload: {
    employeeId?: string;
    leaveTypeId?: string;
    leavePlanId?: string;
    enrollmentId?: string;
    startDate: string;
    endDate: string;
    isHalfDay?: boolean;
    halfDayType?: "FIRST_HALF" | "SECOND_HALF";
    startTime?: string | null;
    endTime?: string | null;
    requestedUnits?: number;
    entitlementUnit?: "DAYS" | "HOURS";
    reason?: string | null;
    attachment?: LeaveAttachmentMeta | null;
    submit?: boolean;
  },
  idempotencyKey?: string
): Promise<LeaveRequestItem> {
  return request<LeaveRequestItem>("requests", {
    method: "POST",
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    body: JSON.stringify(payload),
  });
}

export async function updateLeaveRequest(
  id: string,
  payload: {
    leaveTypeId?: string;
    leavePlanId?: string;
    enrollmentId?: string;
    startDate?: string;
    endDate?: string;
    isHalfDay?: boolean;
    startTime?: string | null;
    endTime?: string | null;
    requestedUnits?: number;
    reason?: string | null;
    attachment?: LeaveAttachmentMeta | null;
  }
): Promise<LeaveRequestItem> {
  return request<LeaveRequestItem>(`requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function decideLeaveRequest(
  id: string,
  payload: {
    action: "APPROVE" | "SEND_BACK" | "REJECT";
    comment?: string;
  }
): Promise<LeaveRequestItem> {
  return request<LeaveRequestItem>(
    `requests/${encodeURIComponent(id)}/decide`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function submitDraftLeaveRequest(
  id: string
): Promise<LeaveRequestItem> {
  return request<LeaveRequestItem>(
    `requests/${encodeURIComponent(id)}/submit`,
    { method: "POST" }
  );
}

export async function resubmitLeaveRequest(
  id: string,
  payload?: {
    startDate?: string;
    endDate?: string;
    isHalfDay?: boolean;
    startTime?: string | null;
    endTime?: string | null;
    reason?: string | null;
    attachment?: LeaveAttachmentMeta | null;
  }
): Promise<LeaveRequestItem> {
  return request<LeaveRequestItem>(
    `requests/${encodeURIComponent(id)}/resubmit`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }
  );
}

export async function withdrawLeaveRequest(
  id: string,
  reason?: string
): Promise<{
  success: boolean;
  message: string;
  leaveRequest: LeaveRequestItem;
}> {
  return request<{
    success: boolean;
    message: string;
    leaveRequest: LeaveRequestItem;
  }>(`requests/${encodeURIComponent(id)}/withdraw`, {
    method: "POST",
    body: JSON.stringify({ cancellationReason: reason || "Withdrawn by user" }),
  });
}

export async function cancelLeaveRequest(
  id: string,
  reason?: string
): Promise<{
  success: boolean;
  message: string;
  leaveRequest: LeaveRequestItem;
}> {
  return request<{
    success: boolean;
    message: string;
    leaveRequest: LeaveRequestItem;
  }>(`requests/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ cancellationReason: reason || "Cancelled by user" }),
  });
}

export async function getLeaveBalancesAndLedger(employeeId?: string): Promise<{
  asOfDate: string;
  balances: LeaveBalanceItem[];
  ledger: Array<{
    leaveLedgerId: string;
    requestNumber: string | null;
    leaveTypeName: string;
    transactionType: string;
    quantityDelta: number;
    effectiveDate: string;
    postedAt: string;
    remarks: string | null;
  }>;
}> {
  const q = employeeId
    ? `?employeeId=${encodeURIComponent(employeeId)}`
    : "";
  return request(`balances${q}`);
}
