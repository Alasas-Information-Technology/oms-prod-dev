
export type EmployeeStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "ON_LEAVE";

export type EmploymentType =
  | "PERMANENT"
  | "FIXED_TERM"
  | "TEMPORARY"
  | "PART_TIME"
  | "INTERN";

export type WorkArrangement =
  | "ONSITE"
  | "HYBRID"
  | "REMOTE";

export interface EmployeeRecord {
  id: string;
  employeeId: string;
  fullName: string;
  position: string;
  department: string;
  shift: string;
  location: string;
  businessUnit: string;
  plantManager: string;
  plantAdmin: string;
  branchHead: string;
  dateOfJoin: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  vehicleNumber: string;
  status: EmployeeStatus;
  outsourced: boolean;
  otEligible: boolean;

  companyName?: string;
  section?: string;
  reportingManager?: string;
  siteCode?: string;
  costCenter?: string;
  gradeNumber?: string;
  gradeName?: string;
  employmentType?: EmploymentType;
  workArrangement?: WorkArrangement;
  contractEndDate?: string;
  outsourceVendor?: string;
  attendanceRequired?: boolean;
  systemAccessEnabled?: boolean;
}

const STORAGE_KEY = "diez-oms-employees-demo-v1";

// All records below are fictional test records.
const examples: Array<[
  string, string, string, string, string,
  string, string, string, EmployeeStatus
]> = [
  ["200101", "Aisha Rahman", "HR Specialist", "Human Resources", "General 9 AM - 6 PM", "Dubai", "Corporate Services", "Fatima Saleh", "ACTIVE"],
  ["200102", "Daniel Thomas", "Procurement Officer", "Procurement", "General 9 AM - 6 PM", "Dubai", "Operations", "Omar Mahmoud", "ACTIVE"],
  ["200103", "Priya Nair", "Finance Analyst", "Finance", "General 9 AM - 6 PM", "Dubai", "Corporate Services", "Fatima Saleh", "ACTIVE"],
  ["200104", "Ahmed Faris", "Warehouse Supervisor", "Supply Chain", "Morning 7 AM - 3 PM", "Jebel Ali", "Logistics", "Khalid Nasser", "ACTIVE"],
  ["200105", "Sarah Williams", "Business Analyst", "IT", "General 9 AM - 6 PM", "Dubai", "Digital Services", "Mariam Hassan", "ACTIVE"],
  ["200106", "Omar Saeed", "Delivery Coordinator", "Supply Chain", "Evening 3 PM - 11 PM", "Sharjah", "Logistics", "Khalid Nasser", "ON_LEAVE"],
  ["200107", "Hana Yusuf", "Payroll Executive", "Human Resources", "General 9 AM - 6 PM", "Dubai", "Corporate Services", "Fatima Saleh", "ACTIVE"],
  ["200108", "Arjun Mehta", "Systems Engineer", "IT", "General 9 AM - 6 PM", "Dubai", "Digital Services", "Mariam Hassan", "ACTIVE"],
  ["200109", "Noor Ibrahim", "Customer Support Lead", "Customer Service", "Morning 7 AM - 3 PM", "Sharjah", "Operations", "Omar Mahmoud", "ACTIVE"],
  ["200110", "James Wilson", "Transport Planner", "Supply Chain", "General 9 AM - 6 PM", "Jebel Ali", "Logistics", "Khalid Nasser", "INACTIVE"],
  ["200111", "Layla Kareem", "Compliance Coordinator", "Compliance", "General 9 AM - 6 PM", "Dubai", "Corporate Services", "Fatima Saleh", "ACTIVE"],
  ["200112", "Mohammed Yusuf", "Storekeeper", "Supply Chain", "Night 11 PM - 7 AM", "Jebel Ali", "Logistics", "Khalid Nasser", "ACTIVE"],
];

export const DEMO_EMPLOYEES: EmployeeRecord[] =
  examples.map((item, index) => ({
    id: `demo-emp-${item[0]}`,
    employeeId: item[0],
    fullName: item[1],
    position: item[2],
    department: item[3],
    shift: item[4],
    location: item[5],
    businessUnit: item[6],
    plantManager: item[7],
    plantAdmin: "",
    branchHead: "",
    dateOfJoin: `202${2 + (index % 4)}-${String(
      (index % 12) + 1
    ).padStart(2, "0")}-15`,
    dateOfBirth: "",
    phone: "",
    email: "",
    vehicleNumber: "",
    status: item[8],
    outsourced: index % 4 === 0,
    otEligible: index % 3 === 0,
    companyName: "Demo Operations Company",
    section: "",
    reportingManager: item[7],
    siteCode: "",
    costCenter: "",
    gradeNumber: "",
    gradeName: "",
    employmentType: "PERMANENT",
    workArrangement: "ONSITE",
    contractEndDate: "",
    outsourceVendor:
      index % 4 === 0
        ? "Example Staffing Vendor"
        : "",
    attendanceRequired: true,
    systemAccessEnabled: false,
  }));

function isEmployeeRecord(
  value: unknown
): value is EmployeeRecord {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Partial<EmployeeRecord>;

  return (
    typeof record.id === "string" &&
    typeof record.employeeId === "string" &&
    typeof record.fullName === "string" &&
    (
      record.status === "ACTIVE" ||
      record.status === "INACTIVE" ||
      record.status === "ON_LEAVE"
    )
  );
}

export function readEmployees(): EmployeeRecord[] {
  if (typeof window === "undefined") {
    return [...DEMO_EMPLOYEES];
  }

  try {
    const raw = window.localStorage.getItem(
      STORAGE_KEY
    );

    if (!raw) return [...DEMO_EMPLOYEES];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [...DEMO_EMPLOYEES];
    }

    const merged = new Map(
      DEMO_EMPLOYEES.map((record) => [
        record.id,
        record,
      ])
    );

    parsed
      .filter(isEmployeeRecord)
      .forEach((record) => {
        const original = merged.get(record.id);

        merged.set(
          record.id,
          original
            ? { ...original, ...record }
            : record
        );
      });

    return [...merged.values()];
  } catch {
    return [...DEMO_EMPLOYEES];
  }
}

export function createEmployee(
  employee: EmployeeRecord
): void {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const all = readEmployees();

  if (
    all.some(
      (record) =>
        record.employeeId.toLowerCase() ===
        employee.employeeId.toLowerCase()
    )
  ) {
    throw new Error(
      "An employee with this Employee ID already exists."
    );
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([...all, employee])
  );
}

export function updateEmployee(
  employee: EmployeeRecord
): void {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const all = readEmployees();

  if (!all.some((record) => record.id === employee.id)) {
    throw new Error("Employee record not found.");
  }

  if (
    all.some(
      (record) =>
        record.id !== employee.id &&
        record.employeeId.toLowerCase() ===
          employee.employeeId.toLowerCase()
    )
  ) {
    throw new Error(
      "An employee with this Employee ID already exists."
    );
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(
      all.map((record) =>
        record.id === employee.id
          ? employee
          : record
      )
    )
  );
}
