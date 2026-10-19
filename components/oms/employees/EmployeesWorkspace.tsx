
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Plus,
  Search,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  readEmployees,
  type EmployeeRecord,
  type EmployeeStatus,
} from "./employee-store";

const PAGE_SIZE = 15;

function statusLabel(status: EmployeeStatus) {
  return status === "ACTIVE"
    ? "Active"
    : status === "ON_LEAVE"
      ? "On Leave"
      : "Inactive";
}

function StatusBadge({
  status,
}: {
  status: EmployeeStatus;
}) {
  const colors = {
    ACTIVE:
      "bg-emerald-50 text-emerald-700 ring-emerald-200",
    ON_LEAVE:
      "bg-amber-50 text-amber-700 ring-amber-200",
    INACTIVE:
      "bg-slate-100 text-slate-600 ring-slate-200",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${colors[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function EmployeesWorkspace() {
  const router = useRouter();

  const [employees, setEmployees] =
    React.useState<EmployeeRecord[]>([]);

  const [search, setSearch] = React.useState("");
  const [showFilters, setShowFilters] =
    React.useState(false);

  const [status, setStatus] =
    React.useState<"ALL" | EmployeeStatus>("ALL");

  const [department, setDepartment] =
    React.useState("ALL");

  const [location, setLocation] =
    React.useState("ALL");

  const [sortAsc, setSortAsc] =
    React.useState(true);

  const [page, setPage] = React.useState(1);

  const [selected, setSelected] =
    React.useState<string | null>(null);

  const [exportError, setExportError] =
    React.useState("");

  React.useEffect(() => {
    setEmployees(readEmployees());
  }, []);

  const departments = React.useMemo(
    () =>
      [
        ...new Set(
          employees.map((e) => e.department).filter(Boolean)
        ),
      ].sort(),
    [employees]
  );

  const locations = React.useMemo(
    () =>
      [
        ...new Set(
          employees.map((e) => e.location).filter(Boolean)
        ),
      ].sort(),
    [employees]
  );

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();

    return employees
      .filter((e) => {
        if (status !== "ALL" && e.status !== status) {
          return false;
        }

        if (
          department !== "ALL" &&
          e.department !== department
        ) {
          return false;
        }

        if (
          location !== "ALL" &&
          e.location !== location
        ) {
          return false;
        }

        return (
          !term ||
          [
            e.employeeId,
            e.fullName,
            e.position,
            e.shift,
            e.department,
            e.location,
            e.businessUnit,
            e.plantManager,
          ].some((v) =>
            v.toLowerCase().includes(term)
          )
        );
      })
      .sort(
        (a, b) =>
          (sortAsc ? 1 : -1) *
          a.employeeId.localeCompare(
            b.employeeId,
            undefined,
            { numeric: true }
          )
      );
  }, [
    employees,
    search,
    status,
    department,
    location,
    sortAsc,
  ]);

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const activePage = Math.min(page, pages);

  const shown = filtered.slice(
    (activePage - 1) * PAGE_SIZE,
    activePage * PAGE_SIZE
  );

  const first = filtered.length
    ? (activePage - 1) * PAGE_SIZE + 1
    : 0;

  const last = Math.min(
    activePage * PAGE_SIZE,
    filtered.length
  );

  function resetPage() {
    setPage(1);
    setSelected(null);
  }

  async function exportExcel() {
    setExportError("");

    try {
      // Already included in the uploaded frontend package.
      const XLSX = await import("xlsx");

      // Treat editable values as text, not formulas.
      const safe = (value: string) =>
        /^[=+\-@\t\r]/.test(value)
          ? `'${value}`
          : value;

      // Export ALL records, not only the current page.
      const all = employees.map((e) => ({
        "Employee ID": safe(e.employeeId),
        "Employee Name": safe(e.fullName),
        Shift: safe(e.shift),
        Position: safe(e.position),
        Department: safe(e.department),
        Location: safe(e.location),
        "Business Unit": safe(e.businessUnit),
        "Plant Manager": safe(e.plantManager),
        "Plant Admin": safe(e.plantAdmin),
        "Branch Head": safe(e.branchHead),
        "Date of Join": e.dateOfJoin,
        "Date of Birth": e.dateOfBirth,
        "Phone Number": safe(e.phone),
        "Email Address": safe(e.email),
        "Vehicle Number": safe(e.vehicleNumber),
        "Employment Status": statusLabel(e.status),
        Outsourced: e.outsourced ? "Yes" : "No",
        "OT Eligible": e.otEligible ? "Yes" : "No",
      }));

      const sheet = XLSX.utils.json_to_sheet(all);

      sheet["!cols"] = Object.keys(all[0] ?? {}).map(
        (key) => ({
          wch: Math.min(
            36,
            Math.max(16, key.length + 4)
          ),
        })
      );

      sheet["!autofilter"] = {
        ref: sheet["!ref"] ?? "A1:R1",
      };

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        sheet,
        "Employee Register"
      );

      const overview = XLSX.utils.aoa_to_sheet([
        ["DIEZ OMS | EMPLOYEE REGISTER"],
        [
          "Exported",
          new Date().toLocaleString("en-GB"),
        ],
        ["Total Employees", employees.length],
        [
          "Active",
          employees.filter(
            (e) => e.status === "ACTIVE"
          ).length,
        ],
        [
          "On Leave",
          employees.filter(
            (e) => e.status === "ON_LEAVE"
          ).length,
        ],
        [
          "Inactive",
          employees.filter(
            (e) => e.status === "INACTIVE"
          ).length,
        ],
        [
          "Data Source",
          "Browser-only demonstration data; not the HRMS database",
        ],
      ]);

      overview["!cols"] = [
        { wch: 28 },
        { wch: 74 },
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
        "Unable to export employees. Please try again."
      );
    }
  }

  const tableHeader =
    "whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500";

  const tableCell =
    "max-w-[230px] truncate px-4 py-3 text-xs text-slate-600";

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Employees",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 space-y-5 px-4 py-6 sm:px-6">

        {/* HEADING */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#252d55]">
              Employees
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Browse employee records, departments and assignments.
            </p>
          </div>

          <Link
            href="/app/employees/new"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#252d55] px-4 text-sm font-semibold text-white shadow-[0_3px_0_#171d39,0_9px_18px_rgba(25,34,70,.15)] transition-transform hover:-translate-y-0.5"
          >
            <Plus className="size-4" />
            New Employee
          </Link>
        </div>

        {/* COUNTS */}

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5">
            <UsersRound className="size-3.5" />
            {employees.length} total
          </span>

          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">
            {
              employees.filter(
                (e) => e.status === "ACTIVE"
              ).length
            }{" "}
            active
          </span>

          <span>
            Double-click an employee to view their profile
          </span>
        </div>

        {/* TABLE SECTION */}

        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_0_rgba(30,41,75,.035),0_14px_28px_rgba(30,41,75,.065)]">

          {/* SEARCH AND ACTIONS */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  resetPage();
                }}
                placeholder="Search employees..."
                aria-label="Search employees"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    resetPage();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <X className="size-4 text-slate-400" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportExcel}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <Download className="size-4" />
                Export to Excel
              </button>

              <button
                type="button"
                aria-expanded={showFilters}
                onClick={() =>
                  setShowFilters(!showFilters)
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                <Filter className="size-4" />
                Advanced Filters
              </button>
            </div>
          </div>

          {/* ADVANCED FILTERS */}

          {showFilters && (
            <div className="grid gap-3 border-b border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-semibold text-slate-600">
                Employment Status

                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(
                      e.target.value as typeof status
                    );
                    resetPage();
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
                >
                  <option value="ALL">
                    All statuses
                  </option>
                  <option value="ACTIVE">
                    Active
                  </option>
                  <option value="ON_LEAVE">
                    On Leave
                  </option>
                  <option value="INACTIVE">
                    Inactive
                  </option>
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-slate-600">
                Department

                <select
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    resetPage();
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
                >
                  <option value="ALL">
                    All departments
                  </option>

                  {departments.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-slate-600">
                Location

                <select
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    resetPage();
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal"
                >
                  <option value="ALL">
                    All locations
                  </option>

                  {locations.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {exportError && (
            <p
              role="alert"
              className="px-4 py-2 text-sm text-red-600"
            >
              {exportError}
            </p>
          )}

          {/* EMPLOYEE TABLE */}

          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-[#eef2fb]">
                <tr>
                  <th className={tableHeader}>
                    <button
                      type="button"
                      onClick={() =>
                        setSortAsc(!sortAsc)
                      }
                      className="inline-flex items-center gap-1"
                    >
                      Employee ID
                      <ArrowUpDown className="size-3" />
                    </button>
                  </th>

                  <th className={tableHeader}>
                    Employee Name
                  </th>

                  <th className={tableHeader}>
                    Shift
                  </th>

                  <th className={tableHeader}>
                    Position
                  </th>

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

                  <th className={tableHeader}>
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {shown.map((employee) => (
                  <tr
                    key={employee.id}
                    tabIndex={0}
                    aria-label={`Open profile for ${employee.fullName}`}
                    onClick={() =>
                      setSelected(employee.id)
                    }
                    onDoubleClick={() =>
                      router.push(
                        `/app/employees/${encodeURIComponent(
                          employee.id
                        )}`
                      )
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        router.push(
                          `/app/employees/${encodeURIComponent(
                            employee.id
                          )}`
                        );
                      }
                    }}
                    className={`cursor-pointer border-b border-slate-100 transition-colors hover:bg-blue-50/70 focus:bg-blue-50 focus:outline-blue-400 ${
                      selected === employee.id
                        ? "bg-blue-50"
                        : "even:bg-slate-50/45"
                    }`}
                    title="Double-click to view employee details"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#252d55]">
                      {employee.employeeId}
                    </td>

                    <td className="max-w-[230px] px-4 py-3">
                      <span className="flex min-w-[155px] items-center gap-2">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                          <UserRound className="size-4" />
                        </span>

                        <span className="truncate text-xs font-semibold text-[#252d55]">
                          {employee.fullName}
                        </span>
                      </span>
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

                    <td className={tableCell}>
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

                    <td className={tableCell}>
                      {employee.plantManager || "—"}
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge
                        status={employee.status}
                      />
                    </td>
                  </tr>
                ))}

                {shown.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-16 text-center text-sm text-slate-500"
                    >
                      No employees match your search
                      or filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
            <span className="text-xs text-slate-500">
              Showing {first}–{last} of{" "}
              {filtered.length} employees
            </span>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() =>
                  setPage(activePage - 1)
                }
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>

              Page {activePage} of {pages}

              <button
                type="button"
                disabled={activePage >= pages}
                onClick={() =>
                  setPage(activePage + 1)
                }
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </section>

        <p className="text-xs text-slate-400">
          UI demo: employee records live in this browser
          only. They are not connected to HRMS or your
          OMS database.
        </p>
      </div>
    </div>
  );
}
