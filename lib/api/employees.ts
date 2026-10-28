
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
  version?: string;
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
    throw new Error(
      errorMessage(
        result,
        response.status
      )
    );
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
  filters: EmployeeFilters
): Promise<EmployeeDirectoryResponse> {
  const response = await requestRaw(
    query({ ...filters })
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
// EMPLOYEE PROFILE
// ============================================

export function getEmployeeProfile(
  id: string
): Promise<EmployeeProfile> {
  return json<EmployeeProfile>(
    `/${encodeURIComponent(id)}`
  );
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
// UPDATE EMPLOYEE — EM4
// ============================================

export function updateOmsEmployee(
  id: string,
  body: {
    version: string;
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
  return json<{
    id: string;
    employeeId: string;
    version: string;
  }>(
    `/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(body),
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
