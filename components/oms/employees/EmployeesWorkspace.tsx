
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowUpDown,
  BriefcaseBusiness,
  Building2,
CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  UserRoundX,
  UsersRound,
  X,
} from "lucide-react";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  readEmployees,
  type EmployeeRecord,
  type EmployeeStatus,
} from "./employee-store";

type ViewMode = "cards" | "table";
type KpiFilter = "ALL" | EmployeeStatus;

const PAGE_SIZE = 16;

// ----------------------------------------
// KPI CONFIGURATION
// ----------------------------------------

const KPI_CONFIG = [
  {
    key: "ALL" as KpiFilter,
    title: "Total Employees",
    Icon: UsersRound,
    color: "#2b7fff",
    iconColor: "text-blue-500 dark:text-blue-400",
    iconBg: "bg-blue-500/20",
  },
  {
    key: "ACTIVE" as KpiFilter,
    title: "Active Employees",
    Icon: CheckCircle2,
    color: "#00d492",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500/20",
  },
  {
    key: "ON_LEAVE" as KpiFilter,
    title: "On Leave",
    Icon: Clock3,
    color: "#ffb900",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBg: "bg-amber-500/20",
  },
  {
    key: "INACTIVE" as KpiFilter,
    title: "Inactive Employees",
    Icon: UserRoundX,
    color: "#f43f5e",
    iconColor: "text-rose-600 dark:text-rose-400",
    iconBg: "bg-rose-500/20",
  },
];

// ----------------------------------------
// HELPER FUNCTIONS
// ----------------------------------------

function statusLabel(value: EmployeeStatus) {
  if (value === "ACTIVE") return "Active";
  if (value === "ON_LEAVE") return "On Leave";
  return "Inactive";
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function safe(value?: string) {
  const text = value?.trim() || "";

  return /^[=+\-@\t\r]/.test(text)
    ? `'${text}`
    : text;
}

function getStatusStyle(status: EmployeeStatus) {
  if (status === "ACTIVE") {
    return {
      dot: "bg-emerald-500",
      pill: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    };
  }

  if (status === "ON_LEAVE") {
    return {
      dot: "bg-amber-500",
      pill: "bg-amber-50 text-amber-700 ring-amber-200",
    };
  }

  return {
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 ring-rose-200",
  };
}

// ----------------------------------------
// STATUS BADGE
// ----------------------------------------

function StatusBadge({
  status,
}: {
  status: EmployeeStatus;
}) {
  const styles = getStatusStyle(status);

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-2.5 py-1 text-[11px] font-semibold
        ring-1 ring-inset
        ${styles.pill}
      `}
    >
      <span
        className={`size-1.5 rounded-full ${styles.dot}`}
      />

      {statusLabel(status)}
    </span>
  );
}

// ----------------------------------------
// EMPLOYEE CARD
// ----------------------------------------

function EmployeeCard({
  employee,
  onOpen,
}: {
  employee: EmployeeRecord;
  onOpen: () => void;
}) {
  const styles = getStatusStyle(employee.status);

  const details = [
    {
      label: "Reports To",
      value:
        employee.reportingManager ||
        employee.plantManager ||
        "Not assigned",
    },
    {
      label: "Team",
      value: employee.department || "Not assigned",
    },
    {
      label: "Phone",
      value: employee.phone || "Not provided",
    },
    {
      label: "Email",
      value: employee.email || "Not provided",
    },
  ];

  return (
    <article
      tabIndex={0}
      aria-label={`Employee card for ${employee.fullName}`}
      title="Double-click or press Enter to open employee profile"
      onDoubleClick={onOpen}
      onKeyDown={(event) => {
        if (
          event.key === "Enter" &&
          event.target === event.currentTarget
        ) {
          onOpen();
        }
      }}
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-slate-200 bg-white
        shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.08)]
        transition-all duration-300 ease-out
        hover:-translate-y-1
        hover:shadow-[0_6px_0_rgba(30,41,75,.04),0_16px_30px_rgba(30,41,75,.12)]
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-blue-300
        motion-reduce:transform-none
      "
    >
      {/* BLUE HEADER */}

      <div
        className="
          relative overflow-hidden
          bg-gradient-to-br
          from-[#dfe8ff] via-[#eef3ff] to-[#d8e3ff]
          px-4 pb-4 pt-4
        "
      >
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.55),transparent_35%)]
          "
        />

        <div className="relative flex items-start justify-between gap-3">
          {/* INITIALS AVATAR */}

          <div className="relative">
            <div
              className="
                flex size-14 items-center justify-center
                rounded-full border-[3px] border-white
                bg-gradient-to-br from-white to-[#d5e1ff]
                text-base font-bold text-[#2b3d73]
                shadow-[0_3px_10px_rgba(22,34,74,.12)]
                transition-transform duration-300
                group-hover:scale-105
              "
            >
              {initials(employee.fullName)}
            </div>

            <span
              className={`
                absolute bottom-1 right-1 size-4
                rounded-full border-2 border-white
                ${styles.dot}
              `}
            />
          </div>

          {/* EMPLOYEE ID */}

          <span
            className="
              rounded-lg bg-white/75 px-2 py-1
              text-[11px] font-semibold
              text-[#34416f] shadow-sm
            "
          >
            #{employee.employeeId}
          </span>
        </div>

        {/* EMPLOYEE NAME */}

        <div className="relative mt-3 min-w-0">
          <h3
            className="
              truncate text-base font-semibold
              text-[#252d55]
            "
            title={employee.fullName}
          >
            {employee.fullName}
          </h3>

          <p
            className="
              mt-1 truncate text-sm font-medium
              text-slate-600
            "
            title={employee.position}
          >
            {employee.position || "Position not provided"}
          </p>

          <p
            className="
              mt-1 flex items-center gap-1 truncate
              text-[11px] text-slate-500
            "
          >
            <MapPin className="size-3.5 shrink-0" />

            {employee.location || "Location not provided"}
          </p>
        </div>
      </div>

      {/* WHITE CARD CONTENT */}

      <div className="flex flex-1 flex-col p-4">
        {/* STATUS BADGES */}

        <div className="mb-4 flex flex-wrap gap-1.5">
          <StatusBadge status={employee.status} />

          <span
            className="
              inline-flex items-center gap-1
              rounded-full bg-blue-50 px-2.5 py-1
              text-[11px] font-semibold text-blue-700
              ring-1 ring-inset ring-blue-200
            "
          >
            <ShieldCheck className="size-3.5" />

            {employee.outsourced
              ? "Outsourced"
              : "Internal"}
          </span>
        </div>

        {/* EMPLOYEE DETAILS */}

        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          {details.map((detail) => (
            <div
              key={detail.label}
              className="min-w-0"
            >
              <p
                className="
                  text-[10px] font-medium uppercase
                  tracking-wide text-slate-400
                "
              >
                {detail.label}
              </p>

              <p
                className="
                  mt-1 truncate text-xs
                  font-semibold text-[#252d55]
                "
                title={detail.value}
              >
                {detail.value}
              </p>
            </div>
          ))}
        </div>

        {/* FOOTER */}

        <div
          className="
            mt-auto flex items-center justify-between gap-2
            border-t border-slate-100 pt-3
            [margin-top:18px]
          "
        >
          <div
            className="
              flex min-w-0 items-center gap-2
              text-xs text-slate-500
            "
          >
            <Building2 className="size-3.5 shrink-0" />

            <span
              className="truncate"
              title={employee.businessUnit}
            >
              {employee.businessUnit || "No business unit"}
            </span>
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onOpen();
            }}
            className="
              inline-flex shrink-0 items-center
              rounded-lg border border-slate-200
              bg-white px-2.5 py-1.5
              text-[11px] font-semibold
              text-[#252d55] shadow-sm
              transition-colors
              hover:bg-blue-50
              hover:border-blue-200
            "
          >
            View Profile
          </button>
        </div>
      </div>
    </article>
  );
}

// ----------------------------------------
// EMPLOYEE TABLE
// ----------------------------------------

function EmployeeTable({
  employees,
  onOpen,
  sortAscending,
  onSortToggle,
}: {
  employees: EmployeeRecord[];
  onOpen: (employee: EmployeeRecord) => void;
  sortAscending: boolean;
  onSortToggle: () => void;
}) {
  const tableHeader =
    "whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500";

  const tableCell =
    "max-w-[220px] truncate px-4 py-3 text-xs text-slate-600";

  return (
    <div
      className="
        min-w-0 overflow-hidden rounded-2xl
        border border-slate-200 bg-white
        shadow-[0_4px_0_rgba(30,41,75,.035),0_12px_24px_rgba(30,41,75,.06)]
      "
    >
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[1300px] border-collapse text-left">
          <thead className="bg-[#e9effb]">
            <tr>
              <th className={tableHeader}>
                <button
                  type="button"
                  onClick={onSortToggle}
                  className="inline-flex items-center gap-1.5 hover:text-[#252d55]"
                >
                  Employee ID

                  <ArrowUpDown className="size-3.5" />

                  <span className="sr-only">
                    Sort{" "}
                    {sortAscending
                      ? "descending"
                      : "ascending"}
                  </span>
                </button>
              </th>

              <th className={tableHeader}>
                Employee Name
              </th>

              <th className={tableHeader}>Shift</th>

              <th className={tableHeader}>Position</th>

              <th className={tableHeader}>
                Department
              </th>

              <th className={tableHeader}>
                Location
              </th>

              <th className={tableHeader}>
                Business Unit
              </th>

              <th className={tableHeader}>
                Plant Manager
              </th>

              <th className={tableHeader}>Status</th>

              <th className={tableHeader}>Action</th>
            </tr>
          </thead>

          <tbody>
            {employees.map((employee) => (
              <tr
                key={employee.id}
                tabIndex={0}
                title="Double-click to open employee profile"
                onDoubleClick={() => onOpen(employee)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    event.target === event.currentTarget
                  ) {
                    onOpen(employee);
                  }
                }}
                className="
                  cursor-pointer border-b
                  border-slate-100
                  transition-colors
                  hover:bg-blue-50/75
                  even:bg-slate-50/45
                  focus-visible:bg-blue-50
                  focus-visible:outline-blue-400
                "
              >
                <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#252d55]">
                  {employee.employeeId}
                </td>

                <td className="px-4 py-3">
                  <div className="flex min-w-[165px] items-center gap-2">
                    <span
                      className="
                        flex size-8 shrink-0 items-center
                        justify-center rounded-full
                        bg-[#e5ecff] text-[11px]
                        font-bold text-[#38518b]
                      "
                    >
                      {initials(employee.fullName)}
                    </span>

                    <span
                      className="
                        max-w-[200px] truncate
                        text-xs font-semibold
                        text-[#252d55]
                      "
                      title={employee.fullName}
                    >
                      {employee.fullName}
                    </span>
                  </div>
                </td>

                <td
                  className={tableCell}
                  title={employee.shift}
                >
                  {employee.shift || "—"}
                </td>

                <td
                  className={tableCell}
                  title={employee.position}
                >
                  {employee.position || "—"}
                </td>

                <td
                  className={tableCell}
                  title={employee.department}
                >
                  {employee.department || "—"}
                </td>

                <td className={tableCell}>
                  {employee.location || "—"}
                </td>

                <td
                  className={tableCell}
                  title={employee.businessUnit}
                >
                  {employee.businessUnit || "—"}
                </td>

                <td
                  className={tableCell}
                  title={employee.plantManager}
                >
                  {employee.plantManager || "—"}
                </td>

                <td className="px-4 py-3">
                  <StatusBadge status={employee.status} />
                </td>

                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onOpen(employee)}
                    className="
                      whitespace-nowrap rounded-lg
                      border border-slate-200
                      bg-white px-3 py-1.5
                      text-[11px] font-semibold
                      text-[#34416f]
                      hover:border-blue-200
                      hover:bg-blue-50
                    "
                  >
                    View Profile
                  </button>
                </td>
              </tr>
            ))}

            {employees.length === 0 && (
              <tr>
                <td
                  colSpan={10}
                  className="py-14 text-center text-sm text-slate-500"
                >
                  No employees found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ----------------------------------------
// MAIN EMPLOYEES WORKSPACE
// ----------------------------------------

export function EmployeesWorkspace() {
  const router = useRouter();

  const [employees, setEmployees] =
    React.useState<EmployeeRecord[]>([]);

  const [viewMode, setViewMode] =
    React.useState<ViewMode>("cards");

  const [kpiFilter, setKpiFilter] =
    React.useState<KpiFilter>("ALL");

  const [search, setSearch] =
    React.useState("");

  const [showFilters, setShowFilters] =
    React.useState(false);

  const [jobTitle, setJobTitle] =
    React.useState("ALL");

  const [department, setDepartment] =
    React.useState("ALL");

  const [sortAscending, setSortAscending] =
    React.useState(true);

  const [page, setPage] =
    React.useState(1);

  const [exportError, setExportError] =
    React.useState("");

  const [exporting, setExporting] =
    React.useState(false);

  // LOAD EMPLOYEES

  React.useEffect(() => {
    setEmployees(readEmployees());
  }, []);

  // ----------------------------------------
  // KPI COUNTS
  // ----------------------------------------

  const kpiCounts = React.useMemo(
    () => ({
      ALL: employees.length,
      ACTIVE: employees.filter(
        (e) => e.status === "ACTIVE"
      ).length,
      ON_LEAVE: employees.filter(
        (e) => e.status === "ON_LEAVE"
      ).length,
      INACTIVE: employees.filter(
        (e) => e.status === "INACTIVE"
      ).length,
    }),
    [employees]
  );

  // JOB TITLES

  const jobTitles = React.useMemo(
    () =>
      [
        ...new Set(
          employees
            .map((employee) => employee.position)
            .filter(Boolean)
        ),
      ].sort(),
    [employees]
  );

  // DEPARTMENTS

  const departments = React.useMemo(
    () =>
      [
        ...new Set(
          employees
            .map((employee) => employee.department)
            .filter(Boolean)
        ),
      ].sort(),
    [employees]
  );

  // ----------------------------------------
  // FILTER AND SORT
  // ----------------------------------------

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();

    const result = employees.filter((employee) => {
      // KPI filter
      if (
        kpiFilter !== "ALL" &&
        employee.status !== kpiFilter
      ) {
        return false;
      }

      // Job title filter
      if (
        jobTitle !== "ALL" &&
        employee.position !== jobTitle
      ) {
        return false;
      }

      // Department filter
      if (
        department !== "ALL" &&
        employee.department !== department
      ) {
        return false;
      }

      // Search
      if (!term) return true;

      return [
        employee.employeeId,
        employee.fullName,
        employee.position,
        employee.department,
        employee.location,
        employee.businessUnit,
        employee.companyName,
        employee.reportingManager,
        employee.plantManager,
        employee.email,
        employee.phone,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });

    return result.sort((a, b) => {
      const comparison = a.employeeId.localeCompare(
        b.employeeId,
        undefined,
        { numeric: true }
      );

      return sortAscending
        ? comparison
        : -comparison;
    });
  }, [
    employees,
    search,
    kpiFilter,
    jobTitle,
    department,
    sortAscending,
  ]);

  // ----------------------------------------
  // PAGINATION
  // ----------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const start = filtered.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0;

  const end = Math.min(
    currentPage * PAGE_SIZE,
    filtered.length
  );

  // ----------------------------------------
  // KPI CLICK FILTER
  // ----------------------------------------

  function selectKpi(next: KpiFilter) {
    setKpiFilter((current) =>
      next !== "ALL" && current === next
        ? "ALL"
        : next
    );

    setPage(1);
  }

  // ----------------------------------------
  // OPEN EMPLOYEE PROFILE
  // ----------------------------------------

  function openEmployee(employee: EmployeeRecord) {
    router.push(
      `/app/employees/${encodeURIComponent(employee.id)}`
    );
  }

  // ----------------------------------------
  // EXPORT ALL EMPLOYEES
  // ----------------------------------------

  async function exportExcel() {
    if (exporting) return;

    setExportError("");
    setExporting(true);

    try {
      const XLSX = await import("xlsx");

      // Export all records, regardless of
      // KPI filter, search or pagination.

      const rows = employees.map((employee) => ({
        "Employee ID": safe(employee.employeeId),
        "Legal Full Name": safe(employee.fullName),
        "Date of Birth": employee.dateOfBirth,
        "Work Email": safe(employee.email),
        "Mobile / Contact": safe(employee.phone),
        "Company": safe(employee.companyName),
        "Business Unit": safe(employee.businessUnit),
        "Department": safe(employee.department),
        "Section": safe(employee.section),
        "Position / Designation": safe(employee.position),
        "Work Location": safe(employee.location),
        "Site / Plant Code": safe(employee.siteCode),
        "Cost Center": safe(employee.costCenter),
        "Reporting Manager": safe(employee.reportingManager),
        "Plant Admin": safe(employee.plantAdmin),
        "Plant Manager": safe(employee.plantManager),
        "Branch Head": safe(employee.branchHead),
        "Grade Number": safe(employee.gradeNumber),
        "Grade Name": safe(employee.gradeName),
        "Date of Joining": employee.dateOfJoin,
        "Employment Type": safe(employee.employmentType),
        "Contract End Date": employee.contractEndDate || "",
        "Work Arrangement": safe(employee.workArrangement),
        "Shift": safe(employee.shift),
        "Vehicle Number": safe(employee.vehicleNumber),
        "Employment Status": statusLabel(employee.status),
        "Outsourced": employee.outsourced
          ? "Yes"
          : "No",
        "Outsourcing Vendor": safe(employee.outsourceVendor),
        "OT Eligible": employee.otEligible
          ? "Yes"
          : "No",
        "Attendance Tracking":
          employee.attendanceRequired === false
            ? "No"
            : "Yes",
        "Portal Access Requested":
          employee.systemAccessEnabled
            ? "Yes"
            : "No",
      }));

      const worksheet =
        XLSX.utils.json_to_sheet(rows);

      worksheet["!cols"] = Object.keys(
        rows[0] ?? {}
      ).map((key) => ({
        wch: Math.min(
          38,
          Math.max(18, key.length + 5)
        ),
      }));

      worksheet["!autofilter"] = {
        ref: worksheet["!ref"] || "A1:AE1",
      };

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Employees"
      );

      // SUMMARY

      const overview = XLSX.utils.aoa_to_sheet([
        ["DIEZ OMS | EMPLOYEE DIRECTORY"],
        [
          "Exported",
          new Date().toLocaleString("en-GB"),
        ],
        ["Total Employees", kpiCounts.ALL],
        ["Active Employees", kpiCounts.ACTIVE],
        ["On Leave", kpiCounts.ON_LEAVE],
        ["Inactive Employees", kpiCounts.INACTIVE],
        [
          "Data Source",
          "Browser-only demo; not connected to HRMS or OMS database",
        ],
      ]);

      overview["!cols"] = [
        { wch: 28 },
        { wch: 70 },
      ];

      XLSX.utils.book_append_sheet(
        workbook,
        overview,
        "Overview"
      );

      XLSX.writeFile(
        workbook,
        `DIEZ_Employees_${new Date()
          .toISOString()
          .slice(0, 10)}.xlsx`
      );
    } catch (error) {
      console.error(error);

      setExportError(
        "Unable to export employee data. Please try again."
      );
    } finally {
      setExporting(false);
    }
  }

  // ----------------------------------------
  // RENDER
  // ----------------------------------------

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">

      {/* BREADCRUMB */}

      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Employees",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 space-y-5 px-4 py-6 sm:px-6">

        {/* PAGE HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[#252d55]">
              Employee Directory
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Browse employee profiles, teams, contacts
              and work assignments.
            </p>
          </div>

          <Link
            href="/app/employees/new"
            className="
              inline-flex h-10 items-center gap-2
              rounded-xl bg-[#252d55] px-4
              text-sm font-semibold text-white
              shadow-[0_3px_0_#171d39,0_9px_18px_rgba(25,34,70,.15)]
              transition-transform hover:-translate-y-0.5
            "
          >
            <Plus className="size-4" />
            Add New Employee
          </Link>
        </div>

        {/* ---------------------------------- */}
        {/* SIMPLE KPI CARDS                  */}
        {/* ---------------------------------- */}

        <section
          aria-label="Employee Key Performance Indicators"
          className="w-full min-w-0 [container-type:inline-size]"
        >
          <div
            className="
              grid grid-cols-2 gap-4
              @[900px]:grid-cols-4
            "
          >
            {KPI_CONFIG.map((kpi) => (
              <SimpleKpiCard
                key={kpi.key}
                title={kpi.title}
                value={kpiCounts[kpi.key]}
                icon={kpi.Icon}
                color={kpi.color}
                iconColor={kpi.iconColor}
                iconBg={kpi.iconBg}
                isActive={kpiFilter === kpi.key}
                onClick={() => selectKpi(kpi.key)}
              />
            ))}
          </div>
        </section>

        {/* ---------------------------------- */}
        {/* SEARCH AND FILTER BAR              */}
        {/* ---------------------------------- */}

        <section
          className="
            rounded-2xl border border-slate-200
            bg-white p-4
            shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.06)]
          "
        >
          <div className="flex flex-wrap items-center justify-between gap-3">

            {/* SEARCH */}

            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search
                className="
                  absolute left-3 top-1/2 size-4
                  -translate-y-1/2 text-slate-400
                "
              />

              <input
                aria-label="Search Employees"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search employees..."
                className="
                  h-10 w-full rounded-xl
                  border border-slate-200
                  bg-slate-50 pl-9 pr-9 text-sm
                  outline-none
                  focus:border-blue-400
                  focus:bg-white
                  focus:ring-2 focus:ring-blue-100
                "
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* FILTERS AND EXPORT */}

            <div className="flex flex-wrap items-center gap-2">

              {/* JOB TITLE */}

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <BriefcaseBusiness className="size-4 text-slate-400" />

                <select
                  aria-label="Filter by job title"
                  value={jobTitle}
                  onChange={(event) => {
                    setJobTitle(event.target.value);
                    setPage(1);
                  }}
                  className="max-w-[160px] bg-transparent text-xs font-medium text-[#252d55] outline-none"
                >
                  <option value="ALL">
                    All Job Titles
                  </option>

                  {jobTitles.map((title) => (
                    <option
                      key={title}
                      value={title}
                    >
                      {title}
                    </option>
                  ))}
                </select>
              </div>

              {/* ADVANCED FILTERS */}

              <button
                type="button"
                aria-expanded={showFilters}
                onClick={() =>
                  setShowFilters((current) => !current)
                }
                className="
                  inline-flex h-10 items-center gap-2
                  rounded-xl border border-slate-200
                  bg-white px-3 text-xs font-semibold
                  text-[#252d55] hover:bg-slate-50
                "
              >
                <Filter className="size-4" />
                Filters
              </button>

              {/* EXPORT */}

              <button
                type="button"
                disabled={exporting}
                onClick={exportExcel}
                className="
                  inline-flex h-10 items-center gap-2
                  rounded-xl border border-emerald-200
                  bg-emerald-50 px-3 text-xs
                  font-semibold text-emerald-700
                  hover:bg-emerald-100
                  disabled:opacity-60
                "
              >
                <Download className="size-4" />

                {exporting
                  ? "Exporting..."
                  : "Export to Excel"}
              </button>
            </div>
          </div>

          {/* ADVANCED FILTERS */}

          {showFilters && (
            <div
              className="
                mt-4 grid gap-3 border-t
                border-slate-100 pt-4
                sm:grid-cols-2 lg:grid-cols-3
              "
            >
              <label className="space-y-1 text-xs font-semibold text-slate-600">
                Department

                <select
                  value={department}
                  onChange={(event) => {
                    setDepartment(event.target.value);
                    setPage(1);
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"
                >
                  <option value="ALL">
                    All Departments
                  </option>

                  {departments.map((item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {exportError && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {exportError}
            </p>
          )}
        </section>

        {/* ---------------------------------- */}
        {/* CARD / TABLE VIEW TABS             */}
        {/* ---------------------------------- */}

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div
            role="tablist"
            aria-label="Employee directory display mode"
            className="
              inline-flex items-center gap-1
              rounded-xl border border-slate-200
              bg-slate-100 p-1
            "
          >
            {/* CARD VIEW */}

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
              className={`
                inline-flex h-9 items-center gap-2
                rounded-lg px-4 text-xs font-semibold
                transition-all duration-200
                ${
                  viewMode === "cards"
                    ? "bg-white text-[#252d55] shadow-sm"
                    : "text-slate-500 hover:text-[#252d55]"
                }
              `}
            >
              <LayoutGrid className="size-4" />
              Card View
            </button>

            {/* TABLE VIEW */}

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`
                inline-flex h-9 items-center gap-2
                rounded-lg px-4 text-xs font-semibold
                transition-all duration-200
                ${
                  viewMode === "table"
                    ? "bg-white text-[#252d55] shadow-sm"
                    : "text-slate-500 hover:text-[#252d55]"
                }
              `}
            >
              <List className="size-4" />
              Table View
            </button>
          </div>

          <p className="text-xs font-medium text-slate-500">
            {filtered.length} employees found
          </p>
        </div>

        {/* ---------------------------------- */}
        {/* CARD VIEW - FOUR CARDS PER ROW     */}
        {/* ---------------------------------- */}

        {viewMode === "cards" && (
          <>
            {visible.length > 0 ? (
              <section className="w-full min-w-0 [container-type:inline-size]">
                <div
                  className="
                    grid grid-cols-1 items-stretch gap-4
                    @[580px]:grid-cols-2
                    @[790px]:grid-cols-3
                    @[1030px]:grid-cols-4
                  "
                >
                  {visible.map((employee) => (
                    <EmployeeCard
                      key={employee.id}
                      employee={employee}
                      onOpen={() =>
                        openEmployee(employee)
                      }
                    />
                  ))}
                </div>
              </section>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-14 text-center">
                <UsersRound className="mx-auto mb-3 size-8 text-slate-400" />

                <h3 className="text-sm font-semibold text-[#252d55]">
                  No employees found
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Try another search or change the filters.
                </p>
              </div>
            )}
          </>
        )}

        {/* ---------------------------------- */}
        {/* TABLE VIEW                         */}
        {/* ---------------------------------- */}

        {viewMode === "table" && (
          <EmployeeTable
            employees={visible}
            onOpen={openEmployee}
            sortAscending={sortAscending}
            onSortToggle={() => {
              setSortAscending((current) => !current);
              setPage(1);
            }}
          />
        )}

        {/* ---------------------------------- */}
        {/* PAGINATION                         */}
        {/* ---------------------------------- */}

        {filtered.length > 0 && (
          <div
            className="
              flex flex-wrap items-center justify-between
              gap-3 rounded-2xl border border-slate-200
              bg-white px-4 py-3 shadow-sm
            "
          >
            <span className="text-xs text-slate-500">
              Showing {start}–{end} of{" "}
              {filtered.length} employees
            </span>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage(currentPage - 1)
                }
                className="
                  rounded-lg border border-slate-200
                  p-2 transition-colors
                  hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <ChevronLeft className="size-4" />
              </button>

              Page {currentPage} of {totalPages}

              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage(currentPage + 1)
                }
                className="
                  rounded-lg border border-slate-200
                  p-2 transition-colors
                  hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* DEMO NOTE */}

        <p className="text-xs text-slate-400">
          UI demonstration only. Employee records are
          stored in this browser and are not connected
          to HRMS or the OMS database.
        </p>
      </div>
    </div>
  );
}
