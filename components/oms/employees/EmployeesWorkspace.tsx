
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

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
  UserRoundX,
  UsersRound,
  X
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import type {
  EmployeeRecord,
  EmployeeStatus,
} from "./employee-store";

import {
  asEmployeeRecord,
  downloadEmployeeExcel,
  getEmployees,
  getEmployeeKpis,
  getEmployeeFilterOptions,
  type EmployeeKpis,
  type EmployeeFilters,
} from "@/lib/api/employees";
import { Avatar, AvatarFallback, AvatarImage, AvatarBadge } from "@/components/ui/avatar";
import { photoUrl } from "@/lib/employee-documents/photo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type ViewMode = "cards" | "table";

type KpiFilter = "ALL" | EmployeeStatus;

const PAGE_SIZE = 16;

const KPI_CONFIG = [

  {
    key: "ALL" as KpiFilter,
    title: "Active Employees",
    Icon: UsersRound,
    color: "#2b7fff",
    subtitle: "All employee records",
  },


  {
    key: "ACTIVE" as KpiFilter,
    title: "Employees on Duty",
    Icon: CheckCircle2,
    color: "#00b98b",
    subtitle: "Currently active",
  },

  {
    key: "ON_LEAVE" as KpiFilter,
    title: "On Leave",
    Icon: Clock3,
    color: "#e6a500",
    subtitle: "Employees on leave",
  },



  {
    key: "INACTIVE" as KpiFilter,
    title: "Inactive Employees",
    Icon: UserRoundX,
    color: "#f43f5e",
    subtitle: "Inactive records",
  },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function statusLabel(
  status: EmployeeStatus
): string {
  switch (status) {
    case "ACTIVE":
      return "Active";

    case "ON_LEAVE":
      return "On Leave";

    case "INACTIVE":
      return "Inactive";

    default:
      return "Unknown";
  }
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function getStatusStyle(
  status: EmployeeStatus
) {
  if (status === "ACTIVE") {
    return {
      dot: "bg-emerald-500",
      pill:
        "bg-emerald-50 text-emerald-700 ring-emerald-200",
    };
  }

  if (status === "ON_LEAVE") {
    return {
      dot: "bg-amber-500",
      pill:
        "bg-amber-50 text-amber-700 ring-amber-200",
    };
  }

  return {
    dot: "bg-rose-500",
    pill:
      "bg-rose-50 text-rose-700 ring-rose-200",
  };
}

// ============================================
// EMPLOYEE KPI CARD
//
// This is local to EmployeesWorkspace.
// No dependency on SimpleKpiCard.
// ============================================

type EmployeeKpiCardProps = {
  title: string;
  value: number;
  Icon: typeof UsersRound;
  color: string;
  subtitle: string;
  isActive: boolean;
  onClick: () => void;
};

function EmployeeKpiCard({
  title,
  value,
  Icon,
  color,
  subtitle,
  isActive,
  onClick,
}: EmployeeKpiCardProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      aria-label={`Filter employees by ${title}`}
      onClick={onClick}
      className={`
        group relative flex min-h-[142px]
        w-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border bg-white p-4 text-left
        shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_25px_rgba(30,41,75,.07)]
        transition-all duration-300
        hover:-translate-y-1
        hover:shadow-[0_10px_30px_rgba(30,41,75,.13)]
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-blue-400
        motion-reduce:transform-none
        ${isActive
          ? "border-slate-300 ring-2 ring-blue-100"
          : "border-slate-200"
        }
      `}
      style={{
        borderTopColor: color,
        borderTopWidth: 3,
      }}
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -right-8 -top-8 size-32
          rounded-full opacity-40
          blur-2xl transition-opacity
          group-hover:opacity-70
        "
        style={{
          backgroundColor: color,
          opacity: 0.08,
        }}
      />

      <div className="relative flex w-full items-start justify-between gap-3">
        <span
          className="
            flex size-11 shrink-0
            items-center justify-center
            rounded-xl
          "
          style={{
            backgroundColor: `${color}18`,
            color,
          }}
        >
          <Icon className="size-5" />
        </span>

        {isActive && (
          <CheckCircle2
            className="size-4"
            style={{ color }}
          />
        )}
      </div>

      <div className="relative mt-3">
        <p className="text-xs font-semibold text-slate-500">
          {title}
        </p>

        <p
          className="mt-1 text-3xl font-bold tracking-tight"
          style={{ color }}
        >
          {value.toLocaleString()}
        </p>

        <p className="mt-1 text-[11px] text-slate-400">
          {subtitle}
        </p>
      </div>
    </button>
  );
}

function EmployeeKpiCardSkeleton() {
  return (
    <div
      className="
        group relative flex min-h-[142px]
        w-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-slate-200 bg-white p-4 text-left
        shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_25px_rgba(30,41,75,.07)]
      "
    >
      <div className="relative flex w-full items-start justify-between gap-3">
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>

      <div className="relative mt-3 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-2.5 w-32" />
      </div>
    </div>
  );
}

// ============================================
// STATUS BADGE
// ============================================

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
        px-2.5 py-1 text-[11px]
        font-semibold ring-1 ring-inset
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

// ============================================
// EMPLOYEE CARD
// ============================================

type EmployeeCardProps = {
  employee: EmployeeRecord;
  onOpen: () => void;
};

function EmployeeCard({
  employee,
  onOpen,
}: EmployeeCardProps) {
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
      value:
        employee.department ||
        "Not assigned",
    },
    {
      label: "Phone",
      value:
        employee.phone ||
        "Not provided",
    },
    {
      label: "Email",
      value:
        employee.email ||
        "Not provided",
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
      {/* BLUE CARD HEADER */}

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

            <Avatar className="size-15 text-base font-bold text-[#2b3d73]
                shadow-[0_3px_10px_rgba(22,34,74,.12)]
                transition-transform duration-300
                group-hover:scale-105">
              <AvatarImage
                src={photoUrl(employee, 256)}
                alt={employee.fullName}
                className="size-full object-cover"
              />
              <AvatarFallback>{initials(employee.fullName)}</AvatarFallback>
              <AvatarBadge className={`${styles.dot}`} />
            </Avatar>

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

        {/* NAME AND POSITION */}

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
              mt-1 truncate text-sm
              font-medium text-slate-600
            "
            title={employee.position}
          >
            {employee.position || "Position not provided"}
          </p>

          <p
            className="
              mt-1 flex items-center gap-1
              truncate text-[11px]
              text-slate-500
            "
          >
            <MapPin className="size-3.5 shrink-0" />

            {employee.location || "Location not provided"}
          </p>
        </div>
      </div>

      {/* CARD CONTENT */}

      <div className="flex flex-1 flex-col p-4">
        {/* STATUS BADGES */}

        <div className="mb-4 flex flex-wrap gap-1.5">
          <StatusBadge status={employee.status} />

          <span
            className="
              inline-flex items-center gap-1
              rounded-full bg-blue-50
              px-2.5 py-1 text-[11px]
              font-semibold text-blue-700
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
                  text-[10px] font-medium
                  uppercase tracking-wide
                  text-slate-400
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
            mt-auto flex items-center
            justify-between gap-2
            border-t border-slate-100
            pt-3 [margin-top:18px]
          "
        >
          <div
            className="
              flex min-w-0 items-center
              gap-2 text-xs text-slate-500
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
              hover:border-blue-200
              hover:bg-blue-50
            "
          >
            View Profile
          </button>
        </div>
      </div>
    </article>
  );
}

function EmployeeCardSkeleton() {
  return (
    <article
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-slate-200 bg-white
        shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.08)]
      "
    >
      {/* BLUE CARD HEADER */}
      <div
        className="
          relative overflow-hidden
          bg-gradient-to-br
          from-[#dfe8ff] via-[#eef3ff] to-[#d8e3ff]
          px-4 pb-4 pt-4
        "
      >
        <div className="relative flex items-start justify-between gap-3">
          <Skeleton className="size-15 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-lg" />
        </div>

        <div className="relative mt-3 min-w-0 space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>

      {/* CARD CONTENT */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-4 flex flex-wrap gap-1.5">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="min-w-0 space-y-1.5">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>

        <div
          className="
            mt-auto flex items-center
            justify-between gap-2
            border-t border-slate-100
            pt-3 [margin-top:18px]
          "
        >
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-3.5 rounded" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
      </div>
    </article>
  );
}

// ============================================
// EMPLOYEE TABLE
// ============================================

type EmployeeTableProps = {
  employees: EmployeeRecord[];
  onOpen: (employee: EmployeeRecord) => void;
  sortAscending: boolean;
  onSortToggle: () => void;
};

function EmployeeTable({
  employees,
  onOpen,
  sortAscending,
  onSortToggle,
}: EmployeeTableProps) {
  const tableHeader =
    "whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500";

  const tableCell =
    "max-w-[220px] truncate px-4 py-3 text-xs text-slate-600";

  const columns = [
    "Employee Name",
    "Shift",
    "Position",
    "Department",
    "Location",
    "Business Unit",
    "Plant Manager",
    "Status",
    "Action",
  ];

  return (
    <div
      className="
        min-w-0 overflow-hidden
        rounded-2xl border
        border-slate-200 bg-white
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

              {columns.map((column) => (
                <th
                  key={column}
                  className={tableHeader}
                >
                  {column}
                </th>
              ))}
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
                  cursor-pointer
                  border-b border-slate-100
                  transition-colors
                  hover:bg-blue-50/75
                  even:bg-slate-50/45
                  focus-visible:bg-blue-50
                  focus-visible:outline-blue-400
                "
              >
                <td
                  className="
                    whitespace-nowrap px-4 py-3
                    text-xs font-semibold
                    text-[#252d55]
                  "
                >
                  {employee.employeeId}
                </td>

                <td className="px-4 py-3">
                  <div className="flex min-w-[165px] items-center gap-2">

                    <Avatar className="size-9 shrink-0 items-center
                        justify-center rounded-full
                        bg-[#e5ecff] text-[11px]
                        font-bold text-[#38518b]">
                      <AvatarImage
                        src={photoUrl(employee, 64)}
                        alt={employee.fullName}
                        className="size-full object-cover"
                      />
                      <AvatarFallback>{initials(employee.fullName)}</AvatarFallback>
                    </Avatar>

                    <span
                      className="
                        max-w-[200px] truncate
                        text-sm font-semibold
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

                <td
                  className={tableCell}
                  title={employee.location}
                >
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
                      whitespace-nowrap
                      rounded-lg border
                      border-slate-200 bg-white
                      px-3 py-1.5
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

// ============================================
// MAIN EMPLOYEES WORKSPACE
// ============================================

export function EmployeesWorkspace() {
  const router = useRouter();

  // EM9_LIVE_DIRECTORY
  const [employees, setEmployees] =
    React.useState<EmployeeRecord[]>([]);

  const [viewMode, setViewMode] =
    React.useState<ViewMode>("cards");

  const [kpiFilter, setKpiFilter] =
    React.useState<KpiFilter>("ALL");

  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] =
    React.useState("");

  const [showFilters, setShowFilters] =
    React.useState(false);

  const [jobTitle, setJobTitle] =
    React.useState("ALL");

  const [department, setDepartment] =
    React.useState("ALL");

  const [sortAscending, setSortAscending] =
    React.useState(true);

  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [kpiCounts, setKpiCounts] =
    React.useState<EmployeeKpis>({
      ALL: 0,
      ACTIVE: 0,
      ON_LEAVE: 0,
      INACTIVE: 0,
    });

  const [jobTitles, setJobTitles] =
    React.useState<string[]>([]);

  const [departments, setDepartments] =
    React.useState<string[]>([]);

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");

  const [exportError, setExportError] =
    React.useState("");

  const [exporting, setExporting] =
    React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    let alive = true;

    getEmployeeFilterOptions()
      .then((options) => {
        if (!alive) return;

        setJobTitles(options.jobTitles);
        setDepartments(options.departments);
      })
      .catch(() => { });

    return () => {
      alive = false;
    };
  }, []);

  const requestFilters =
    React.useMemo<EmployeeFilters>(
      () => ({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status:
          kpiFilter === "ALL"
            ? undefined
            : kpiFilter,
        jobTitle:
          jobTitle === "ALL"
            ? undefined
            : jobTitle,
        department:
          department === "ALL"
            ? undefined
            : department,
        sortBy: "employeeId",
        sortOrder:
          sortAscending ? "ASC" : "DESC",
      }),
      [
        page,
        debouncedSearch,
        kpiFilter,
        jobTitle,
        department,
        sortAscending,
      ]
    );

  React.useEffect(() => {
    let alive = true;

    setLoading(true);
    setLoadError("");

    const {
      status: _status,
      page: _page,
      pageSize: _pageSize,
      sortBy: _sortBy,
      sortOrder: _sortOrder,
      ...kpiFilters
    } = requestFilters;

    Promise.all([
      getEmployees(requestFilters),
      getEmployeeKpis(kpiFilters),
    ])
      .then(([directory, kpis]) => {
        if (!alive) return;

        setEmployees(
          directory.items.map(asEmployeeRecord)
        );

        setTotal(directory.pagination.total);

        setTotalPages(
          Math.max(
            1,
            directory.pagination.totalPages
          )
        );

        setKpiCounts(kpis);
      })
      .catch((error: unknown) => {
        if (!alive) return;

        setEmployees([]);
        setTotal(0);
        setTotalPages(1);

        setKpiCounts({
          ALL: 0,
          ACTIVE: 0,
          ON_LEAVE: 0,
          INACTIVE: 0,
        });

        setLoadError(
          error instanceof Error
            ? error.message
            : "Cannot load employees."
        );
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [requestFilters]);

  const filtered = employees;
  const visible = employees;

  const currentPage = page;

  const start = total
    ? (page - 1) * PAGE_SIZE + 1
    : 0;

  const end = Math.min(
    page * PAGE_SIZE,
    total
  );

  // ==========================================
  // KPI FILTER
  // ==========================================

  function selectKpi(next: KpiFilter) {
    setKpiFilter((current) =>
      next !== "ALL" && current === next
        ? "ALL"
        : next
    );

    setPage(1);
  }

  // ==========================================
  // OPEN PROFILE
  // ==========================================

  function openEmployee(employee: EmployeeRecord) {
    router.push(
      `/app/employees/${encodeURIComponent(employee.id)}`
    );
  }

  // ==========================================
  // EXPORT EMPLOYEES TO EXCEL
  // ==========================================

  async function exportExcel() {
    if (exporting) return;

    setExporting(true);
    setExportError("");

    try {
      await downloadEmployeeExcel({
        ...requestFilters,
        page: undefined,
        pageSize: undefined,
      });
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "Could not export employees."
      );
    } finally {
      setExporting(false);
    }
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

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
        {loadError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </p>
        )}

        {/* PAGE HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[#252d55]">
              Workforce Directory
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Browse employee profiles, teams, contacts
              and work assignments.
            </p>
          </div>

          <Button
            onClick={() => router.push("/app/employees/new")}
            icon={Plus}
            iconPlacement="left"
            effect="expandIcon"
            className="cursor-pointer"
          >
            Add New Employee
          </Button>
        </div>

        {/* ==================================
            KPI CARDS
            ================================== */}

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
            {loading
              ? KPI_CONFIG.map((kpi) => (
                <EmployeeKpiCardSkeleton key={`skeleton-${kpi.key}`} />
              ))
              : KPI_CONFIG.map((kpi) => (
                <EmployeeKpiCard
                  key={kpi.key}
                  title={kpi.title}
                  value={kpiCounts[kpi.key]}
                  Icon={kpi.Icon}
                  color={kpi.color}
                  subtitle={kpi.subtitle}
                  isActive={kpiFilter === kpi.key}
                  onClick={() => selectKpi(kpi.key)}
                />
              ))}
          </div>
        </section>

        {/* ==================================
            SEARCH / FILTER / EXPORT
            ================================== */}

        <section
          className="
            rounded-2xl border border-slate-200
            bg-white p-4
            shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.06)]
          "
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* SEARCH INPUT */}

            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              {loading ? (
                <Skeleton className="h-10 w-full rounded-xl" />
              ) : (
                <>
                  <Search
                    className="
                      absolute left-3 top-1/2
                      size-4 -translate-y-1/2
                      text-slate-400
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
                      outline-none focus:border-blue-400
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
                      className="
                        absolute right-3 top-1/2
                        -translate-y-1/2
                        text-slate-400
                      "
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </>
              )}
            </div>

            {/* FILTERS AND EXPORT */}

            <div className="flex flex-wrap items-center gap-2">
              {loading ? (
                <>
                  <Skeleton className="h-10 w-36 rounded-xl" />
                  <Skeleton className="h-10 w-24 rounded-xl" />
                  <Skeleton className="h-10 w-32 rounded-xl" />
                </>
              ) : (
                <>
                  {/* JOB TITLE FILTER */}

                  <div
                    className="
                      flex items-center gap-2
                      rounded-xl border border-slate-200
                      bg-white px-3 py-2
                    "
                  >
                    <BriefcaseBusiness className="size-4 text-slate-400" />

                    <select
                      aria-label="Filter by job title"
                      value={jobTitle}
                      onChange={(event) => {
                        setJobTitle(event.target.value);
                        setPage(1);
                      }}
                      className="
                        max-w-[160px] bg-transparent
                        text-xs font-medium text-[#252d55]
                        outline-none
                      "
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

                  {/* ADVANCED FILTER BUTTON */}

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

                  {/* EXPORT TO EXCEL */}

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
                </>
              )}
            </div>
          </div>

          {/* ADVANCED FILTER CONTENT */}

          {showFilters && !loading && (
            <div
              className="
                mt-4 grid gap-3
                border-t border-slate-100 pt-4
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
                  className="
                    mt-1 h-10 w-full
                    rounded-xl border border-slate-200
                    bg-white px-3 font-normal
                  "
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

          {/* EXPORT ERROR */}

          {exportError && (
            <p
              role="alert"
              className="
                mt-4 rounded-xl border
                border-red-200 bg-red-50
                px-4 py-3 text-sm text-red-700
              "
            >
              {exportError}
            </p>
          )}
        </section>

        {/* ==================================
            CARD / TABLE TOGGLE
            ================================== */}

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
                ${viewMode === "cards"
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
                ${viewMode === "table"
                  ? "bg-white text-[#252d55] shadow-sm"
                  : "text-slate-500 hover:text-[#252d55]"
                }
              `}
            >
              <List className="size-4" />

              Table View
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-4 w-28" />
          ) : (
            <p className="text-xs font-medium text-slate-500">
              {total} employees found
            </p>
          )}
        </div>

        {/* ==================================
            CARD VIEW
            ================================== */}

        {viewMode === "cards" && (
          <>
            {loading ? (
              <section className="w-full min-w-0 [container-type:inline-size]">
                <div
                  className="
                    grid grid-cols-1
                    items-stretch gap-4
                    @[580px]:grid-cols-2
                    @[790px]:grid-cols-3
                    @[1030px]:grid-cols-4
                  "
                >
                  {[...Array(8)].map((_, i) => (
                    <EmployeeCardSkeleton key={`card-skeleton-${i}`} />
                  ))}
                </div>
              </section>
            ) : visible.length > 0 ? (
              <section className="w-full min-w-0 [container-type:inline-size]">
                <div
                  className="
                    grid grid-cols-1
                    items-stretch gap-4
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
              <div
                className="
                  rounded-2xl border
                  border-dashed border-slate-300
                  bg-white px-4 py-14 text-center
                "
              >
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

        {/* ==================================
            TABLE VIEW
            ================================== */}

        {viewMode === "table" && (
          <>
            {loading ? (
              <div
                className="
                  min-w-0 overflow-hidden
                  rounded-2xl border
                  border-slate-200 bg-white
                  shadow-[0_4px_0_rgba(30,41,75,.035),0_12px_24px_rgba(30,41,75,.06)]
                "
              >
                <div className="w-full min-w-0 overflow-x-auto">
                  <table className="w-full min-w-[1300px] border-collapse text-left">
                    <thead className="bg-[#e9effb]">
                      <tr>
                        <th className="whitespace-nowrap px-4 py-3">
                          <Skeleton className="h-3 w-24" />
                        </th>
                        {[...Array(9)].map((_, i) => (
                          <th key={i} className="whitespace-nowrap px-4 py-3">
                            <Skeleton className="h-3 w-20" />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...Array(8)].map((_, i) => (
                        <tr key={i} className="border-b border-slate-100">
                          <td className="whitespace-nowrap px-4 py-3">
                            <Skeleton className="h-4 w-16" />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Skeleton className="size-9 rounded-full" />
                              <Skeleton className="h-4 w-32" />
                            </div>
                          </td>
                          {[...Array(7)].map((_, j) => (
                            <td key={j} className="px-4 py-3">
                              <Skeleton className="h-3 w-20" />
                            </td>
                          ))}
                          <td className="px-4 py-3">
                            <Skeleton className="h-6 w-16 rounded-full" />
                          </td>
                          <td className="px-4 py-3">
                            <Skeleton className="h-7 w-20 rounded-lg" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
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
          </>
        )}

        {/* ==================================
            PAGINATION
            ================================== */}

        {loading ? (
          <div
            className="
              flex flex-wrap items-center
              justify-between gap-3
              rounded-2xl border border-slate-200
              bg-white px-4 py-3 shadow-sm
            "
          >
            <Skeleton className="h-3 w-32" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>
        ) : total > 0 ? (
          <div
            className="
              flex flex-wrap items-center
              justify-between gap-3
              rounded-2xl border border-slate-200
              bg-white px-4 py-3 shadow-sm
            "
          >
            <span className="text-xs text-slate-500">
              Showing {start}–{end} of{" "}
              {total} employees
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

              <span>
                Page {currentPage} of {totalPages}
              </span>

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
        ) : null}

        {/* DEMO NOTE */}

        <p className="text-xs text-slate-400">
          Employee records are loaded from DIEZ OMS
          according to your authorized access.
        </p>
      </div>
    </div>
  );
}
