
"use client";

import { usePermission } from "@/hooks/usePermission";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ArrowRight, ArrowUpDown, BriefcaseBusiness, Building2, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Download, Filter, Mail, MapPin, Plus, Search, UserRoundX, UsersRound, X } from "lucide-react";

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

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  AvatarBadge,
} from "@/components/ui/avatar";

import { photoUrl } from "@/lib/employee-documents/photo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Icon } from "@iconify/react";
import { cn } from "@/lib/utils";

type ViewMode = "cards" | "table";

type KpiFilter = "ALL" | EmployeeStatus;

const PAGE_SIZE = 12;

const KPI_CONFIG = [
  { key: "ALL", title: "Outsourced Workforce", Icon: UsersRound },
  { key: "ACTIVE", title: "On Duty", Icon: CheckCircle2 },
  { key: "ON_LEAVE", title: "On Leave", Icon: Clock3 },
  { key: "INACTIVE", title: "Inactive", Icon: UserRoundX },
] as const satisfies ReadonlyArray<{ key: KpiFilter; title: string; Icon: typeof UsersRound }>;

function statusLabel(status: EmployeeStatus): string {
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

function getStatusStyle(status: EmployeeStatus) {
  if (status === "ACTIVE") {
    return {
      dot: "bg-emerald-500",
      pill: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800",
    };
  }

  if (status === "ON_LEAVE") {
    return {
      dot: "bg-amber-500",
      pill: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800",
    };
  }

  return {
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800",
  };
}

function EmployeeKpiCard({
  title,
  value,
  Icon,
  isActive,
  onClick,
}: {
  title: string;
  value: number;
  Icon: typeof UsersRound;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <Card
      padding="none"
      className={cn(
        "h-full min-w-0 rounded-none border-0 border-b border-border shadow-none odd:border-r @[48rem]:border-b-0 @[48rem]:border-r @[48rem]:last:border-r-0",
        isActive ? "bg-primary/15" : "bg-transparent",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        aria-pressed={isActive}
        aria-label={`Filter employees by ${title}`}
        onClick={onClick}
        className="flex h-full w-full items-center justify-between gap-3 rounded-none! border-none! px-4 py-3 text-left whitespace-normal shadow-none!"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground">
            <Icon aria-hidden="true" className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-medium leading-snug text-muted-foreground sm:text-[13px]">
              {title}
            </span>
            <span className="text-[10px] text-muted-foreground">
              Employees
            </span>
          </div>
        </div>
        <span className="shrink-0 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
          {value.toLocaleString()}
        </span>
      </Button>
    </Card>
  );
}

function EmployeeKpiCardSkeleton() {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 odd:border-r @[48rem]:border-b-0 @[48rem]:border-r @[48rem]:last:border-r-0">
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-8 shrink-0 rounded-lg" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-2.5 w-14" />
        </div>
      </div>
      <Skeleton className="h-7 w-10" />
    </div>
  );
}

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
      <span className={`size-1.5 rounded-full ${styles.dot}`} />
      {statusLabel(status)}
    </span>
  );
}

type EmployeeCardProps = {
  employee: EmployeeRecord;
  onOpen: () => void;
};

function EmployeeCard({
  employee,
  onOpen,
}: EmployeeCardProps) {
  const styles = getStatusStyle(employee.status);
  const unitAndDepartment =
    [employee.businessUnit, employee.department]
      .filter(Boolean)
      .join(" · ") || "No business unit";

  return (
    <article
      tabIndex={0}
      aria-label={`Employee card for ${employee.fullName}`}
      title="Double-click or press Enter to open employee profile"
      onDoubleClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target === event.currentTarget) {
          onOpen();
        }
      }}
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-border bg-card
        shadow-2xs transition-all duration-200 ease-out
        hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary
        motion-reduce:transform-none
      "
    >
      {/* Top Header Section */}
      <div className="border-b border-border/70 bg-accent/10 dark:bg-secondary/25 px-4 pb-4 pt-3.5 sm:px-5">
        {/* Top Badges Row */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-border/80 bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            #{employee.employeeId} · {employee.outsourced ? "Outsourced" : "Internal"}
          </span>

          <StatusBadge status={employee.status} />
        </div>

        {/* Avatar & Name Row */}
        <div className="mt-3.5 flex items-center gap-3.5">
          <div className="relative shrink-0">
            <Avatar className="size-12 text-sm font-semibold bg-secondary text-white transition-transform duration-200 group-hover:scale-105">
              <AvatarImage
                src={photoUrl(employee, 256)}
                alt={employee.fullName}
                className="size-full object-cover"
              />
              <AvatarFallback className="bg-secondary text-white">
                {initials(employee.fullName)}
              </AvatarFallback>
              <AvatarBadge className={`${styles.dot} ring-2 ring-card`} />
            </Avatar>
          </div>

          <div className="min-w-0 flex-1">
            <h3
              className="truncate text-[16px] sm:text-[17px] font-semibold leading-tight text-foreground"
              title={employee.fullName}
            >
              {employee.fullName}
            </h3>
            <p
              className="mt-0.5 truncate text-[11px] sm:text-xs font-medium uppercase tracking-wide text-accent dark:text-accent/90"
              title={employee.position}
            >
              {employee.position || "Position not provided"}
            </p>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-2.5 text-xs sm:text-[13px] text-muted-foreground">
          {/* Business Unit & Department */}
          <div className="flex min-w-0 items-start gap-2.5">
            <Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
            <span
              className="leading-snug [overflow-wrap:anywhere]"
              title={unitAndDepartment}
            >
              {unitAndDepartment}
            </span>
          </div>

          {/* Location */}
          <div className="flex min-w-0 items-center gap-2.5">
            <MapPin className="size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
            <span className="truncate" title={employee.location}>
              {employee.location || "Location not provided"}
            </span>
          </div>

          {/* Email */}
          <div className="flex min-w-0 items-center gap-2.5">
            <Mail className="size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
            <span
              className="truncate"
              title={employee.email || "No email provided"}
            >
              {employee.email || "No email provided"}
            </span>
          </div>
        </div>

        {/* Footer Action */}
        <div onDoubleClick={(event) => event.stopPropagation()}>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full justify-center gap-2 rounded-xl border-border bg-background/70 text-sm font-medium text-foreground hover:bg-muted"
            onClick={(event) => {
              event.stopPropagation();
              onOpen();
            }}
          >
            View Profile
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </article>
  );
}

function EmployeeCardSkeleton() {
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
      {/* Top Header Section */}
      <div className="border-b border-border/70 bg-accent/10 px-4 pb-4 pt-3.5 sm:px-5">
        {/* Top Badges Row */}
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-32 rounded-md" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>

        {/* Avatar & Name Row */}
        <div className="mt-3.5 flex items-center gap-3.5">
          <Skeleton className="size-12 shrink-0 rounded-full" />

          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-48" />
          </div>
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-24" />
          </div>

          <div className="flex items-center gap-2.5">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-32" />
          </div>
        </div>

        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </article>
  );
}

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
                    {sortAscending ? "descending" : "ascending"}
                  </span>
                </button>
              </th>

              {columns.map((column) => (
                <th key={column} className={tableHeader}>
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
                <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#252d55]">
                  {employee.employeeId}
                </td>

                <td className="px-4 py-3">
                  <div className="flex min-w-[165px] items-center gap-2">
                    <Avatar className="size-9 shrink-0 items-center justify-center rounded-full bg-[#e5ecff] text-[11px] font-bold text-[#38518b]">
                      <AvatarImage
                        src={photoUrl(employee, 64)}
                        alt={employee.fullName}
                        className="size-full object-cover"
                      />

                      <AvatarFallback>
                        {initials(employee.fullName)}
                      </AvatarFallback>
                    </Avatar>

                    <span
                      className="max-w-[200px] truncate text-sm font-semibold text-[#252d55]"
                      title={employee.fullName}
                    >
                      {employee.fullName}
                    </span>
                  </div>
                </td>

                <td className={tableCell} title={employee.shift}>
                  {employee.shift || "—"}
                </td>

                <td className={tableCell} title={employee.position}>
                  {employee.position || "—"}
                </td>

                <td className={tableCell} title={employee.department}>
                  {employee.department || "—"}
                </td>

                <td className={tableCell} title={employee.location}>
                  {employee.location || "—"}
                </td>

                <td className={tableCell} title={employee.businessUnit}>
                  {employee.businessUnit || "—"}
                </td>

                <td className={tableCell} title={employee.plantManager}>
                  {employee.plantManager || "—"}
                </td>

                <td className="px-4 py-3">
                  <StatusBadge status={employee.status} />
                </td>

                <td className="px-4 py-3">
                  <div
                    className="flex items-center gap-2 whitespace-nowrap"
                    onDoubleClick={(event) => event.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-[11px] font-semibold"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpen(employee);
                      }}
                    >
                      View Profile
                    </Button>
                  </div>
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

function getPaginationItems(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    items.push("ellipsis");
  }

  for (let pageNumber = windowStart; pageNumber <= windowEnd; pageNumber += 1) {
    items.push(pageNumber);
  }

  if (windowEnd < totalPages - 1) {
    items.push("ellipsis");
  }

  items.push(totalPages);
  return items;
}

function EmployeePagination({
  loading,
  start,
  end,
  total,
  currentPage,
  totalPages,
  onPageChange,
}: {
  loading: boolean;
  start: number;
  end: number;
  total: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-4 w-52 rounded-md" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-8 w-16 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-16 rounded-lg" />
        </div>
      </div>
    );
  }

  if (total <= 0) {
    return null;
  }

  const pageItems = getPaginationItems(currentPage, totalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between bg-redr-600">
      <p className="text-xs font-medium tabular-nums text-muted-foreground">
        Showing {start}–{end} of {total} outsourced personnel
      </p>

      <nav
        aria-label="Outsourced personnel pagination"
        className="flex flex-wrap items-center justify-between gap-2 sm:justify-end"
      >
        <span className="text-xs font-medium tabular-nums text-muted-foreground sm:hidden">
          Page {currentPage} of {totalPages}
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 gap-1 rounded-lg border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
          >
            <ChevronLeft className="size-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </Button>

          <div className="hidden items-center gap-1 sm:flex">
            {pageItems.map((item, index) => {
              if (item === "ellipsis") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden="true"
                    className="px-1.5 text-xs text-muted-foreground"
                  >
                    …
                  </span>
                );
              }

              const isActive = item === currentPage;

              return (
                <Button
                  key={item}
                  type="button"
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  aria-label={`Page ${item}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onPageChange(item)}
                  className={cn(
                    "h-8 min-w-8 rounded-lg px-2.5 text-xs font-semibold tabular-nums",
                    isActive
                      ? "border-primary bg-primary text-secondary hover:bg-primary/90"
                      : "border-border bg-background text-foreground hover:bg-muted",
                  )}
                >
                  {item}
                </Button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Next page"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 gap-1 rounded-lg border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </nav>
    </div>
  );
}

export function EmployeesWorkspace() {
  const { can } = usePermission();
  const router = useRouter();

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

  const [loadedFilters, setLoadedFilters] = React.useState<EmployeeFilters | null>(null);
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

  const requestFilters = React.useMemo<EmployeeFilters>(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
      status:
        kpiFilter === "ALL" ? undefined : kpiFilter,
      jobTitle:
        jobTitle === "ALL" ? undefined : jobTitle,
      department:
        department === "ALL" ? undefined : department,
      sortBy: "employeeId",
      sortOrder: sortAscending ? "ASC" : "DESC",
    }),
    [
      page,
      debouncedSearch,
      kpiFilter,
      jobTitle,
      department,
      sortAscending,
    ],
  );

  React.useEffect(() => {
    let alive = true;

    const { search, jobTitle, department } = requestFilters;
    const kpiFilters = { search, jobTitle, department };

    Promise.all([
      getEmployees(requestFilters),
      getEmployeeKpis(kpiFilters),
    ])
      .then(([directory, kpis]) => {
        if (!alive) return;

        setLoadError("");
        setEmployees(
          directory.items.map(asEmployeeRecord),
        );

        setTotal(directory.pagination.total);

        setTotalPages(
          Math.max(1, directory.pagination.totalPages),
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
            : "Cannot load employees.",
        );
      })
      .finally(() => {
        if (alive) setLoadedFilters(requestFilters);
      });

    return () => {
      alive = false;
    };
  }, [requestFilters]);

  const loading = loadedFilters !== requestFilters;
  const visible = employees;

  const currentPage = page;

  const start = total
    ? (page - 1) * PAGE_SIZE + 1
    : 0;

  const end = Math.min(page * PAGE_SIZE, total);

  const visibleDepartments = Array.from(
    new Set(visible.map((employee) => employee.department).filter(Boolean)),
  );
  const departmentSummary =
    department !== "ALL"
      ? department
      : visibleDepartments.length === 1
        ? visibleDepartments[0]
        : departments.length === 1
          ? departments[0]
          : "All Departments";

  function selectKpi(next: KpiFilter) {
    setKpiFilter((current) =>
      next !== "ALL" && current === next
        ? "ALL"
        : next,
    );

    setPage(1);
  }

  function openEmployee(employee: EmployeeRecord) {
    router.push(
      `/app/employees/${encodeURIComponent(employee.id)}`,
    );
  }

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
          : "Could not export employees.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Outsourced Workforce",
            isCurrent: true,
          },
        ]}
      />

      <div className="mx-auto w-full  min-w-0 space-y-5 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        {!loading && loadError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </p>
        )}

        {/* PAGE HEADER */}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Outsourced Workforce Directory
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Browse outsource workforce profiles, teams, contacts
              and work assignments.
            </p>
          </div>

          {can("EMPLOYEE_CREATE") && <Button
            onClick={() =>
              router.push("/app/employees/new")
            }
            icon={Plus}
            iconPlacement="left"
            effect="expandIcon"
            className="cursor-pointer"
          >
            Add New Workforce
          </Button>}
        </div>

        <section
          aria-label="Employee Key Performance Indicators"
          aria-busy={loading}
          className="@container w-full min-w-0"
        >
          <div
            className="
              grid grid-cols-2
              @[48rem]:grid-cols-4 border border-border bg-card rounded-xl
            "
          >
            {loading
              ? KPI_CONFIG.map((kpi) => (
                <EmployeeKpiCardSkeleton
                  key={`skeleton-${kpi.key}`}
                />
              ))
              : KPI_CONFIG.map((kpi) => (
                <EmployeeKpiCard
                  key={kpi.key}
                  title={kpi.title}
                  value={kpiCounts[kpi.key]}
                  Icon={kpi.Icon}
                  isActive={kpiFilter === kpi.key}
                  onClick={() => selectKpi(kpi.key)}
                />
              ))}
          </div>
        </section>

        <section
          aria-labelledby="outsourced-personnel-heading"
          className="flex w-full min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-5 lg:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <h2
                id="outsourced-personnel-heading"
                className="text-base sm:text-lg font-semibold tracking-tight text-foreground"
              >
                Outsourced Personnel
              </h2>
              {loading ? (
                <Skeleton className="h-6 w-48 rounded-full" />
              ) : (
                <span className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-foreground dark:bg-primary/20">
                  Showing {visible.length} of {total} outsourced personnel
                </span>
              )}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              Department: <span className="text-foreground">{departmentSummary}</span>
            </span>
          </div>

          <section aria-label="Employee directory filters" className="@container w-full min-w-0 space-y-3">
            <div className="flex w-full flex-col gap-2.5 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                {loading ? (
                  <Skeleton className="h-10 w-full rounded-xl" />
                ) : (
                  <Input
                    type="search"
                    aria-label="Search Employees"
                    value={search}
                    inputSize="sm"
                    startIcon={<Search aria-hidden="true" />}
                    endIcon={
                      search && (
                        <Button
                          variant="ghost"
                          type="button"
                          aria-label="Clear search"
                          className="size-8 p-0"
                          onClick={() => {
                            setSearch("");
                            setPage(1);
                          }}
                        >
                          <X aria-hidden="true" className="size-4" />
                        </Button>
                      )
                    }
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by name, ID, role or team..."
                    className="h-10 w-full rounded-xl bg-background [&::-webkit-search-cancel-button]:hidden"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {loading ? (
                  <>
                    <Skeleton className="h-10 w-40 rounded-xl" />
                    <Skeleton className="h-10 w-24 rounded-xl" />
                    <Skeleton className="h-10 w-32 rounded-xl" />
                    <Skeleton className="h-10 w-20 rounded-xl" />
                  </>
                ) : (
                  <>
                    <Select
                      value={jobTitle}
                      onValueChange={(value) => {
                        setJobTitle(value);
                        setPage(1);
                      }}
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label="Filter by job title"
                        className="h-10 w-auto min-w-40 flex-1 rounded-xl bg-background sm:flex-none"
                      >
                        <BriefcaseBusiness aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Job Titles</SelectItem>
                        {jobTitles.map((title) => (
                          <SelectItem key={title} value={title}>
                            {title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      type="button"
                      variant={department === "ALL" ? "outline" : "secondary"}
                      size="sm"
                      className="h-10 rounded-xl gap-1.5 px-3.5"
                      aria-expanded={showFilters}
                      aria-controls={showFilters ? "directory-advanced-filters" : undefined}
                      onClick={() => setShowFilters((current) => !current)}
                    >
                      <Filter aria-hidden="true" className="size-4" />
                      Filters{department !== "ALL" ? " (1)" : ""}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-10 rounded-xl gap-1.5 px-3.5"
                      aria-label={exporting ? "Exporting to Excel" : "Export to Excel"}
                      title="Export to Excel"
                      disabled={exporting}
                      onClick={exportExcel}
                    >
                      <Download aria-hidden="true" className="size-4" />
                      <span>{exporting ? "Exporting…" : "Export to Excel"}</span>
                    </Button>

                    <ToggleGroup
                      className="shrink-0 rounded-xl border border-border bg-background p-1"
                      type="single"
                      value={viewMode}
                      onValueChange={(value) => {
                        if (value === "cards" || value === "table") setViewMode(value);
                      }}
                      aria-label="Employee directory display mode"
                      size="sm"
                    >
                      <ToggleGroupItem
                        value="cards"
                        aria-label="Card View"
                        title="Card View"
                        className="h-8 w-8 rounded-lg data-[state=on]:bg-primary data-[state=on]:text-secondary"
                      >
                        <Icon icon="solar:grid-3x3-bold-duotone" aria-hidden="true" className="size-4" />
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="table"
                        aria-label="Table View"
                        title="Table View"
                        className="h-8 w-8 rounded-lg data-[state=on]:bg-primary data-[state=on]:text-secondary"
                      >
                        <Icon icon="solar:layout-list-bold-duotone" aria-hidden="true" className="size-4" />
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </>
                )}
              </div>
            </div>

            {showFilters && !loading && (
              <div
                id="directory-advanced-filters"
                className="grid gap-1.5 rounded-xl border border-border bg-muted/20 p-3 sm:p-4"
              >
                <label htmlFor="employee-department-filter" className="text-xs font-medium text-foreground">
                  Department
                </label>
                <Select
                  value={department}
                  onValueChange={(value) => {
                    setDepartment(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger size="md" id="employee-department-filter" className="h-10 w-full min-w-0 bg-card sm:max-w-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Departments</SelectItem>
                    {departments.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {exportError && (
              <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {exportError}
              </p>
            )}
          </section>

          {/* ==================================
            CARD VIEW
            ================================== */}

          {viewMode === "cards" && (
            <>
              {loading ? (
                <div className="grid w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[...Array(6)].map((_, i) => (
                    <EmployeeCardSkeleton
                      key={`card-skeleton-${i}`}
                    />
                  ))}
                </div>
              ) : visible.length > 0 ? (
                <div className="grid w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
              ) : (
                <div className="w-full rounded-2xl border border-dashed border-border bg-background/50 px-4 py-14 text-center">
                  <UsersRound className="mx-auto mb-3 size-8 text-muted-foreground" />

                  <h3 className="text-sm font-semibold text-foreground">
                    No employees found
                  </h3>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Try another search or change the filters.
                  </p>
                </div>
              )}
            </>
          )}

          {viewMode === "table" && (
            <div className="w-full min-w-0">
              {loading ? (
                <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                  <div className="w-full min-w-0 overflow-x-auto">
                    <table className="w-full min-w-[1300px] border-collapse text-left">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="whitespace-nowrap px-4 py-3">
                            <Skeleton className="h-3 w-24" />
                          </th>

                          {[...Array(9)].map((_, i) => (
                            <th
                              key={i}
                              className="whitespace-nowrap px-4 py-3"
                            >
                              <Skeleton className="h-3 w-20" />
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {[...Array(6)].map((_, i) => (
                          <tr
                            key={i}
                            className="border-b border-border/60"
                          >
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
                              <td
                                key={j}
                                className="px-4 py-3"
                              >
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
            </div>
          )}

          <EmployeePagination
            loading={loading}
            start={start}
            end={end}
            total={total}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </section>

        <p className="text-xs text-muted-foreground">
          Employee records are loaded from DIEZ OMS
          according to your authorized access.
        </p>
      </div>
    </div>
  );
}
