
import type {
  EmployeeRecord,
  EmployeeStatus,
} from "@/components/oms/employees/employee-store";

const API = "/api/workforce/employees";

export type EmployeeFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: EmployeeStatus;
  jobTitle?: string;
  department?: string;
  orgUnitId?: string;
  sortBy?: "employeeId" | "fullName" | "joiningDate";
  sortOrder?: "ASC" | "DESC";
};

export type EmployeeDirectoryItem = {
  id: string;
  employeeId: string;
  fullName: string;
  firstName: string;
  lastName: string;
  dateOfJoin: string | null;
  employmentType: string | null;
  status: EmployeeStatus;
  companyName: string | null;
  designation: string | null;
  department: string | null;
  businessUnit: string | null;
  section: string | null;
  orgUnitId: string | null;
  location: string | null;
  siteCode: string | null;
  shift: string | null;
  outsourced: boolean;
  email: string | null;
  phone: string | null;
};

export type EmployeeDirectoryResponse = {
  items: EmployeeDirectoryItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type EmployeeKpis = {
  ALL: number;
  ACTIVE: number;
  ON_LEAVE: number;
  INACTIVE: number;
};

export type EmployeeFilterOptions = {
  jobTitles: string[];
  departments: string[];
};

export type LookupOption = {
  id: string;
  code: string;
  name: string;
};

export type EmployeeLookups = {
  orgUnits: Array<
    LookupOption & {
      path: string;
      parentId: string | null;
    }
  >;
  designations: LookupOption[];
  grades: LookupOption[];
  gradeCategories: LookupOption[];
  deploymentModels: LookupOption[];
  vendors: LookupOption[];
  reportingManagers: Array<{
    id: string;
    employeeId: string;
    fullName: string;
    orgUnitId: string | null;
  }>;
};

export type EmployeeProfile = {
  employee: Record<
    string,
    string | number | boolean | null | undefined
  >;
  extras: {
    fields: Record<string, unknown>;
    lists: Record<
      string,
      Array<Record<string, unknown>>
    >;
    reviewed: string[];
  };
  sections: Array<{
    id: string;
    complete: boolean;
    status: string;
    missing: string[];
    restricted?: boolean;
  }>;
  documents: Array<{
    id: string;
    documentType: string;
    documentNumber?: string;
    restricted?: boolean;
  }>;
  version?: string | number;
  archivedOn?: string | null;
  scheduledChanges?: Array<{
    section: string;
    itemKey?: string;
    effectiveFrom: string;
    data: Record<string, unknown>;
  }>;
};

export type EmployeeVersionItem = {
  version: number;
  changeType: string;
  reason: string | null;
  effectiveFrom: string;
  recordedAt: string;
  actor: {
    userId: string;
    email?: string;
    fullName?: string;
  };
  stateHash: string;
  changeCount: number;
};

export type EmployeeVersionsResponse = {
  version?: number;
  items: EmployeeVersionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages?: number;
};

export type EmployeeVersionDiffItem = {
  section: string;
  field?: string;
  itemKey?: string;
  type: "added" | "changed" | "removed";
  old?: unknown;
  new?: unknown;
};

export type EmployeeVersionDiffResponse = {
  version: number;
  againstVersion: number;
  changes: EmployeeVersionDiffItem[];
};

export type EmployeeVerifyResponse = {
  version: number;
  valid: boolean;
  stateHash: string;
  calculatedHash: string;
  error?: string;
};

export type EmployeeSectionTimelineEntry = {
  version: number;
  effectiveFrom: string;
  recordedAt: string;
  changeType: string;
  reason: string | null;
  actor: {
    userId: string;
    email?: string;
    fullName?: string;
  };
  snapshot: unknown;
};

export type EmployeeSectionHistoryResponse = {
  section: string;
  timeline: EmployeeSectionTimelineEntry[];
};

export type EmployeeRollbackPreviewResponse = {
  targetVersion: number;
  currentVersion: number;
  diff: EmployeeVersionDiffItem[];
  nonUndoneEffects: string[];
};

// ============================================
// QUERY STRING
// ============================================

function query(
  filters: Record<
    string,
    string | number | undefined
  >
): string {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(
    ([key, value]) => {
      if (
        value !== undefined &&
        value !== ""
      ) {
        params.set(key, String(value));
      }
    }
  );

  const text = params.toString();

  return text ? `?${text}` : "";
}

// ============================================
// RESPONSE HELPERS
// ============================================

function asRecord(
  value: unknown
): Record<string, unknown> | null {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  return value as Record<string, unknown>;
}

function errorMessage(
  response: unknown,
  status: number
): string {
  const root = asRecord(response);

  if (!root) {
    return `Employee API returned ${status}`;
  }

  const error = asRecord(root.error);

  const message =
    root.message ??
    error?.message ??
    root.error;

  if (Array.isArray(message)) {
    return message.join("; ");
  }

  if (typeof message === "string") {
    return message;
  }

  return `Employee API returned ${status}`;
}

async function requestRaw(
  path: string,
  init?: RequestInit
): Promise<unknown> {
  const response = await fetch(
    `${API}${path}`,
    {
      credentials: "same-origin",
      cache: "no-store",
      ...init,
      headers: {
        ...(init?.body
          ? {
              "Content-Type":
                "application/json",
            }
          : {}),
        ...init?.headers,
      },
    }
  );

  const result: unknown = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    const root = asRecord(result);
    const err = new Error(
      errorMessage(
        result,
        response.status
      )
    ) as Error & { status?: number; code?: string; data?: unknown };
    err.status = response.status;
    err.code = (root?.code || (root?.error as Record<string, unknown> | undefined)?.code) as string | undefined;
    err.data = result;
    throw err;
  }

  return result;
}

function unwrap<T>(
  response: unknown
): T {
  const root = asRecord(response);

  if (
    root?.success === true &&
    Object.prototype.hasOwnProperty.call(
      root,
      "data"
    )
  ) {
    return root.data as T;
  }

  return response as T;
}

async function json<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await requestRaw(
    path,
    init
  );

  return unwrap<T>(response);
}

// ============================================
// DIRECTORY
// ============================================

export async function getEmployees(
  filters: EmployeeFilters,
  signal?: AbortSignal
): Promise<EmployeeDirectoryResponse> {
  const response = await requestRaw(
    query({ ...filters }),
    { signal }
  );

  const root = asRecord(response);

  // NestJS TransformInterceptor returns:
  //
  // {
  //   success: true,
  //   data: [employee1, employee2],
  //   meta: {
  //     pagination: {
  //       page, pageSize, total, totalPages
  //     }
  //   }
  // }
  //
  // The old frontend incorrectly expected
  // data.items, which caused:
  // Cannot read properties of undefined
  // (reading 'map').

  const data = unwrap<unknown>(response);
  const dataObject = asRecord(data);

  const items = Array.isArray(data)
    ? data
    : dataObject?.items;

  const meta = asRecord(root?.meta);

  const paginationRaw = asRecord(
    meta?.pagination ??
      dataObject?.pagination
  );

  if (!Array.isArray(items)) {
    throw new Error(
      "Invalid Employee directory response: employee list is missing."
    );
  }

  if (
    !paginationRaw ||
    !Number.isInteger(paginationRaw.page) ||
    !Number.isInteger(paginationRaw.pageSize) ||
    !Number.isInteger(paginationRaw.total) ||
    !Number.isInteger(paginationRaw.totalPages)
  ) {
    throw new Error(
      "Invalid Employee directory response: pagination metadata is missing."
    );
  }

  return {
    items:
      items as EmployeeDirectoryItem[],

    pagination: {
      page: paginationRaw.page as number,
      pageSize:
        paginationRaw.pageSize as number,
      total:
        paginationRaw.total as number,
      totalPages:
        paginationRaw.totalPages as number,
    },
  };
}

// ============================================
// KPI COUNTS
// ============================================

export function getEmployeeKpis(
  filters: Pick<
    EmployeeFilters,
    | "search"
    | "jobTitle"
    | "department"
    | "orgUnitId"
  > = {}
): Promise<EmployeeKpis> {
  return json<EmployeeKpis>(
    `/kpis${query(filters)}`
  );
}

// ============================================
// FILTER OPTIONS
// ============================================

export async function getEmployeeFilterOptions():
  Promise<EmployeeFilterOptions> {
  const data =
    await json<EmployeeFilterOptions>(
      "/filter-options"
    );

  if (
    !data ||
    !Array.isArray(data.jobTitles) ||
    !Array.isArray(data.departments)
  ) {
    throw new Error(
      "Invalid Employee filter options response."
    );
  }

  return data;
}

// ============================================
// MASTER LOOKUPS
// ============================================

export async function getEmployeeLookups():
  Promise<EmployeeLookups> {
  const data =
    await json<EmployeeLookups>(
      "/lookups"
    );

  if (
    !data ||
    !Array.isArray(data.orgUnits) ||
    !Array.isArray(data.designations) ||
    !Array.isArray(data.grades)
  ) {
    throw new Error(
      "Invalid Employee lookups response."
    );
  }

  return data;
}

// ============================================
// EMPLOYEE PROFILE & OVERVIEW
// ============================================

export function getEmployeeProfile(
  id: string,
  asOfVersion?: number | string | null,
): Promise<EmployeeProfile> {
  const query =
    asOfVersion !== undefined && asOfVersion !== null && asOfVersion !== ""
      ? `?asOfVersion=${encodeURIComponent(asOfVersion)}`
      : "";
  return json<EmployeeProfile>(
    `/${encodeURIComponent(id)}${query}`
  );
}

import type { Person, EmployeeOverviewResponse } from "@/components/oms/employees/detail/types";

export type OrgChartNode = Person & {
  parentId: string | null;
};

export function getEmployeeOverview(
  id: string,
  asOfVersion?: number | string | null,
): Promise<EmployeeOverviewResponse> {
  const query =
    asOfVersion !== undefined && asOfVersion !== null && asOfVersion !== ""
      ? `?asOfVersion=${encodeURIComponent(asOfVersion)}`
      : "";
  return json<EmployeeOverviewResponse>(
    `/${encodeURIComponent(id)}/overview${query}`
  );
}

export function getEmployeeOrgChart(
  id: string,
  options?: { up?: number; down?: number; limit?: number }
): Promise<OrgChartNode[]> {
  const params = new URLSearchParams();
  if (options?.up !== undefined) params.set("up", String(options.up));
  if (options?.down !== undefined) params.set("down", String(options.down));
  if (options?.limit !== undefined) params.set("limit", String(options.limit));

  const qs = params.toString() ? `?${params.toString()}` : "?up=3&down=2&limit=40";
  return json<OrgChartNode[]>(`/${encodeURIComponent(id)}/org-chart${qs}`);
}

// ============================================
// CREATE EMPLOYEE — EM4
// ============================================

export function createOmsEmployee(
  body: Record<string, unknown>
) {
  return json<{
    id: string;
    employeeId: string;
    version: string;
  }>(
    "",
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}

// ============================================
// UPDATE EMPLOYEE — EM4 & HV10
// ============================================

export function updateOmsEmployee(
  id: string,
  body: {
    version?: string | number;
    expectedVersion?: number;
    effectiveDate?: string;
    effectiveFrom?: string;
    reason?: string;
    employee?: Record<
      string,
      unknown
    >;
    extras?: {
      fields?: Record<
        string,
        unknown
      >;
      lists?: Record<
        string,
        unknown[]
      >;
    };
  }
) {
  const numericVersion = typeof body.version === "number" ||
    (typeof body.version === "string" && /^\d+$/.test(body.version))
    ? Number(body.version)
    : undefined;
  const payload = { ...body, expectedVersion: body.expectedVersion ?? numericVersion };

  // The backend accepts either `version` (Base64 row_version) or
  // `expectedVersion` (integer). Remove `version` when expectedVersion
  // is set to avoid the Base64 validation error on numeric values.
  if (payload.expectedVersion !== undefined) {
    delete payload.version;
  }
  // Also strip aliased field names the backend doesn't accept
  delete (payload as Record<string, unknown>).effectiveFrom;

  return json<{
    id: string;
    employeeId: string;
    version: number | string;
  }>(
    `/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

// ============================================
// HISTORY & VERSIONING — HV10
// ============================================

export async function getEmployeeVersions(
  id: string,
  page = 1,
  pageSize = 20
): Promise<EmployeeVersionsResponse> {
  const res = await json<Record<string, unknown>>(
    `/${encodeURIComponent(id)}/versions?page=${page}&pageSize=${pageSize}`
  );

  const rawItems = Array.isArray(res.items) ? (res.items as Record<string, unknown>[]) : [];
  const normalizedItems: EmployeeVersionItem[] = rawItems.map((item) => {
    const vNum = Number(item.version ?? item.versionNo ?? 1);
    const actorObj =
      item.actor && typeof item.actor === "object"
        ? (item.actor as Record<string, unknown>)
        : null;

    return {
      version: vNum,
      changeType: String(item.changeType || "CHANGE"),
      reason: item.reason ? String(item.reason) : null,
      effectiveFrom: String(item.effectiveFrom ?? item.effectiveDate ?? ""),
      recordedAt: String(item.recordedAt ?? item.changedAt ?? ""),
      actor: {
        userId: String(actorObj?.userId ?? item.changedBy ?? "system"),
        email: actorObj?.email ? String(actorObj.email) : undefined,
        fullName: String(actorObj?.fullName ?? item.changedBy ?? "System"),
      },
      stateHash: String(item.stateHash || ""),
      changeCount: Number(
        item.changeCount ??
          (Array.isArray(item.changedSections) ? item.changedSections.length : 1)
      ),
    };
  });

  return {
    version: res.version !== undefined ? Number(res.version) : undefined,
    items: normalizedItems,
    total: Number(res.total ?? normalizedItems.length),
    page: Number(res.page ?? page),
    pageSize: Number(res.pageSize ?? pageSize),
    totalPages: res.totalPages !== undefined ? Number(res.totalPages) : undefined,
  };
}

export function getEmployeeVersionProfile(
  id: string,
  version: number
): Promise<EmployeeProfile> {
  return json<EmployeeProfile>(
    `/${encodeURIComponent(id)}/versions/${version}`
  );
}

export async function getEmployeeVersionDiff(
  id: string,
  version: number,
  against?: number
): Promise<EmployeeVersionDiffResponse> {
  const query = against !== undefined ? `?against=${against}` : "";
  const res = await json<Record<string, unknown>>(
    `/${encodeURIComponent(id)}/versions/${version}/diff${query}`
  );

  const rawChanges = Array.isArray(res.changes)
    ? (res.changes as Record<string, unknown>[])
    : Array.isArray(res.diffs)
      ? (res.diffs as Record<string, unknown>[])
      : [];

  const changes: EmployeeVersionDiffItem[] = rawChanges.map((d) => {
    const rawType = String(d.type || d.changeType || "changed").toLowerCase();
    const normalizedType: "added" | "changed" | "removed" =
      rawType === "added" ? "added" : rawType === "removed" ? "removed" : "changed";

    return {
      section: String(d.section || ""),
      field: String(d.field || d.itemKey || ""),
      itemKey: d.itemKey ? String(d.itemKey) : undefined,
      type: normalizedType,
      old: d.old !== undefined ? d.old : d.oldValue,
      new: d.new !== undefined ? d.new : d.newValue,
    };
  });

  return {
    version: Number(res.version ?? version),
    againstVersion: Number(
      res.againstVersion ?? (against !== undefined ? against : Math.max(0, version - 1))
    ),
    changes,
  };
}

export async function verifyEmployeeVersion(
  id: string,
  version: number
): Promise<EmployeeVerifyResponse> {
  const res = await json<Record<string, unknown>>(
    `/${encodeURIComponent(id)}/versions/${version}/verify`
  );

  const valid =
    res.valid !== undefined
      ? Boolean(res.valid)
      : res.verified !== undefined
        ? Boolean(res.verified)
        : res.matches !== undefined
          ? Boolean(res.matches)
          : false;

  return {
    version: Number(res.version ?? version),
    valid,
    stateHash: String(res.stateHash || ""),
    calculatedHash: String(res.calculatedHash || res.computedHash || ""),
    error: res.error ? String(res.error) : undefined,
  };
}

export async function getEmployeeSectionHistory(
  id: string,
  section: string
): Promise<EmployeeSectionHistoryResponse> {
  const res = await json<Record<string, unknown>>(
    `/${encodeURIComponent(id)}/history/${encodeURIComponent(section)}`
  );

  let timeline: EmployeeSectionTimelineEntry[] = [];
  if (Array.isArray(res.timeline)) {
    timeline = res.timeline as EmployeeSectionTimelineEntry[];
  } else if (Array.isArray(res.rows)) {
    timeline = (res.rows as Record<string, unknown>[]).map((r) => ({
      version: Number(r.created_version ?? r.version ?? 1),
      effectiveFrom: String(r.effective_from ?? r.effectiveDate ?? ""),
      recordedAt: String(r.created_at ?? r.changedAt ?? ""),
      changeType: String(r.operation_type ?? r.changeType ?? "CHANGE"),
      reason: r.change_reason ? String(r.change_reason) : r.reason ? String(r.reason) : null,
      actor: {
        userId: String(r.created_by ?? r.changedBy ?? "system"),
        fullName: String(r.created_by ?? r.changedBy ?? "System"),
      },
      snapshot: r,
    }));
  }

  return {
    section: String(res.section || section),
    timeline,
  };
}

export async function previewEmployeeRollback(
  id: string,
  body: { targetVersion: number }
): Promise<EmployeeRollbackPreviewResponse> {
  const res = await json<Record<string, unknown>>(
    `/${encodeURIComponent(id)}/rollback/preview`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );

  const rawDiff = Array.isArray(res.diff) ? (res.diff as Record<string, unknown>[]) : [];
  const diff: EmployeeVersionDiffItem[] = rawDiff.map((d) => {
    const rawType = String(d.type || d.changeType || "changed").toLowerCase();
    const normalizedType: "added" | "changed" | "removed" =
      rawType === "added" ? "added" : rawType === "removed" ? "removed" : "changed";

    return {
      section: String(d.section || ""),
      field: String(d.field || d.itemKey || ""),
      itemKey: d.itemKey ? String(d.itemKey) : undefined,
      type: normalizedType,
      old: d.old !== undefined ? d.old : d.oldValue,
      new: d.new !== undefined ? d.new : d.newValue,
    };
  });

  return {
    targetVersion: Number(res.targetVersion ?? body.targetVersion),
    currentVersion: Number(res.currentVersion ?? 1),
    diff,
    nonUndoneEffects: Array.isArray(res.effects)
      ? (res.effects as string[])
      : Array.isArray(res.nonUndoneEffects)
        ? (res.nonUndoneEffects as string[])
        : [],
  };
}

export function rollbackEmployee(
  id: string,
  body: {
    targetVersion: number;
    reason: string;
    expectedVersion: number;
  }
): Promise<{ success: boolean; version: number }> {
  return json<{ success: boolean; version: number }>(
    `/${encodeURIComponent(id)}/rollback`,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}

export function reinstateEmployee(
  id: string,
  body?: {
    reason?: string;
    expectedVersion?: number;
  }
): Promise<{ success: boolean; version: number }> {
  return json<{ success: boolean; version: number }>(
    `/${encodeURIComponent(id)}/reinstate`,
    {
      method: "POST",
      body: JSON.stringify(body || {}),
    }
  );
}

export function archiveEmployee(
  id: string,
  expectedVersion: number,
  reason?: string
): Promise<{ success: boolean }> {
  return json<{ success: boolean }>(
    `/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      body: JSON.stringify({ expectedVersion, reason }),
    }
  );
}

export function cancelScheduledChange(
  id: string,
  sectionOrCollection: string,
  itemKey?: string,
  expectedVersion?: number
): Promise<{ success: boolean }> {
  const subPath = itemKey
    ? `/${encodeURIComponent(sectionOrCollection)}/${encodeURIComponent(itemKey)}/scheduled`
    : `/sections/${encodeURIComponent(sectionOrCollection)}/scheduled`;

  return json<{ success: boolean }>(
    `/${encodeURIComponent(id)}${subPath}`,
    {
      method: "DELETE",
      body: JSON.stringify({ expectedVersion }),
    }
  );
}

// ============================================
// COMPLETE EMPLOYEE SECTION
// ============================================

export function completeEmployeeSection(
  id: string,
  section: string,
  version: string
) {
  return json<{
    version: string;
  }>(
    `/${encodeURIComponent(id)}/sections/${encodeURIComponent(section)}/complete`,
    {
      method: "PUT",
      body: JSON.stringify({
        version,
      }),
    }
  );
}

// ============================================
// DIRECTORY ITEM -> UI RECORD
// ============================================

export function asEmployeeRecord(
  row: EmployeeDirectoryItem
): EmployeeRecord {
  return {
    id: row.id,
    employeeId: row.employeeId,
    fullName: row.fullName,
    position:
      row.designation ?? "",
    department:
      row.department ?? "",
    shift:
      row.shift ?? "",
    location:
      row.location ?? "",
    businessUnit:
      row.businessUnit ?? "",

    plantManager: "",
    plantAdmin: "",
    branchHead: "",

    dateOfJoin:
      row.dateOfJoin ?? "",
    dateOfBirth: "",

    phone:
      row.phone ?? "",
    email:
      row.email ?? "",

    vehicleNumber: "",
    status: row.status,
    outsourced: row.outsourced,
    otEligible: false,

    companyName:
      row.companyName ?? "",
    section:
      row.section ?? "",
    siteCode:
      row.siteCode ?? "",
  };
}

// ============================================
// EXPORT TO EXCEL — EM6
// ============================================

export async function downloadEmployeeExcel(
  filters: EmployeeFilters
): Promise<void> {
  const response = await fetch(
    `${API}/export${query({
      ...filters,
    })}`,
    {
      credentials: "same-origin",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const result: unknown =
      await response
        .json()
        .catch(() => null);

    throw new Error(
      errorMessage(
        result,
        response.status
      )
    );
  }

  const blob =
    await response.blob();

  const objectUrl =
    URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = objectUrl;

  anchor.download =
    `DIEZ_Employees_${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

  document.body.appendChild(
    anchor
  );

  anchor.click();
  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(
      objectUrl
    );
  }, 1000);
}

export type PortalAccess = {
  employeeId: string;
  employeeCode: string;
  hasLogin: boolean;
  userId?: string | null;
  username?: string | null;
  workEmail?: string | null;
  status: string;
  invitationExpiresAt: string | null;
  invitationExpired: boolean;
  lastSignInAt: string | null;
  disabledReason: string | null;
  deliveryPending: boolean;
};
export function getPortalAccess(id: string) {
  return json<PortalAccess>(`/${encodeURIComponent(id)}/portal-access`);
}
export function sendPortalInvitation(
  id: string,
  resend = false,
  requestId = crypto.randomUUID(),
) {
  return json<{ result: string; portalAccess: PortalAccess }>(
    `/${encodeURIComponent(id)}/portal-access/invitation`,
    { method: 'POST', body: JSON.stringify({ requestId, resend }) },
  );
}
export function disablePortalAccess(id: string, reason: string) {
  return json<{ success: boolean; portalAccess: PortalAccess }>(
    `/${encodeURIComponent(id)}/portal-access/disable`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  );
}
export function enablePortalAccess(id: string, reason?: string) {
  return json<{ success: boolean; portalAccess: PortalAccess }>(
    `/${encodeURIComponent(id)}/portal-access/enable`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  );
}
export function changeWorkEmail(id: string, newEmail: string, reason: string) {
  return json<{ success: boolean; message: string; portalAccess: PortalAccess }>(
    `/${encodeURIComponent(id)}/portal-access/change-email`,
    { method: 'POST', body: JSON.stringify({ newEmail, reason }) },
  );
}
export function correctEmployeeCode(
  id: string,
  employeeCode: string,
  reason: string,
) {
  return json<{ success: boolean; message: string; portalAccess: PortalAccess }>(
    `/${encodeURIComponent(id)}/portal-access/correct-code`,
    { method: 'POST', body: JSON.stringify({ employeeCode, reason }) },
  );
}
export function checkWorkEmail(email: string) {
  return json<{ available: boolean; reason?: string }>(
    `/check-work-email?email=${encodeURIComponent(email)}`,
  );
}
export type PortalBulkResult = {
  dryRun: boolean;
  batchId: string | null;
  rows: { employeeId: string; employeeCode: string; result: string }[];
  counts: Record<string, number>;
  nextCursor: string | null;
};
export function portalAccessBulk(body: {
  action: 'PROVISION' | 'INVITE';
  apply?: boolean;
  batchId?: string;
  cursor?: string;
  employeeIds?: string[];
}) {
  return json<PortalBulkResult>('/portal-access/bulk', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
