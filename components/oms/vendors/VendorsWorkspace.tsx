
"use client";

import * as React from "react";
import Link from "next/link";

import {
  Building2,
  CheckCircle2,
  Clock3,
  PauseCircle,
  Plus,
  Search,
  ArrowUpRight,
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  X,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  readVendorRecords,
  type VendorRecord,
} from "./vendor-ui-store";

import { exportVendorsToExcel } from "./vendor-export";

type VendorFilter = "ALL" | "ACTIVE" | "PENDING" | "INACTIVE";

const PAGE_SIZE = 21;

const KPI_CONFIG = [
  {
    key: "ALL" as VendorFilter,
    title: "Total Vendors",
    Icon: Building2,
    color: "#2b7fff",
    iconColor: "text-blue-500 dark:text-blue-400",
    iconBg: "bg-blue-500/20",
  },
  {
    key: "ACTIVE" as VendorFilter,
    title: "Active Vendors",
    Icon: CheckCircle2,
    color: "#fb64b6",
    iconColor: "text-pink-600 dark:text-pink-400",
    iconBg: "bg-pink-500/20",
  },
  {
    key: "PENDING" as VendorFilter,
    title: "Pending Accreditation",
    Icon: Clock3,
    color: "#ffb900",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBg: "bg-amber-500/20",
  },
  {
    key: "INACTIVE" as VendorFilter,
    title: "Inactive Vendors",
    Icon: PauseCircle,
    color: "#00d492",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500/20",
  },
];

function AccreditationBadge({
  status,
}: {
  status: VendorRecord["accreditationStatus"];
}) {
  if (status === "ACCREDITED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
        <ShieldCheck className="size-3" />
        Accredited
      </span>
    );
  }

  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
        <Clock3 className="size-3" />
        Pending
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-700">
      Not Accredited
    </span>
  );
}

function VendorCard({
  vendor,
}: {
  vendor: VendorRecord;
}) {
  return (
    <article
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-slate-200
        bg-gradient-to-br from-white via-white to-slate-50 dark:bg-card dark:bg-none dark:border-border/60 dark:shadow-none
        p-4
        shadow-[0_4px_0_rgba(30,41,75,0.04),0_10px_18px_rgba(30,41,75,0.075)]
        transition-all duration-300 ease-out
        hover:-translate-y-1
        hover:shadow-[0_7px_0_rgba(30,41,75,0.055),0_18px_28px_rgba(30,41,75,0.13)] dark:hover:shadow-none dark:hover:border-border
        motion-reduce:transform-none
        motion-reduce:transition-none
      "
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className="
            flex size-10 shrink-0 items-center justify-center
            rounded-xl border border-white
            bg-gradient-to-br from-blue-50 to-indigo-100 dark:bg-primary/10 dark:bg-none dark:border-transparent dark:shadow-none
            shadow-[0_3px_0_#d3dff4,0_6px_10px_rgba(30,50,95,0.10)]
            transition-transform duration-300
            group-hover:-translate-y-0.5
          "
        >
          <Building2 className="size-5 text-[#34416f] dark:text-foreground" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 min-h-[36px] break-words text-sm font-semibold leading-snug text-[#252d55] dark:text-foreground">
            {vendor.name}
          </h2>

          <span className="mt-1 inline-block max-w-full truncate rounded-md border border-slate-200 bg-white dark:border-border dark:bg-card px-2 py-0.5 text-[10px] text-slate-500">
            {vendor.code}
          </span>
        </div>

        <Link
          href={`/app/vendors/${encodeURIComponent(vendor.id)}`}
          aria-label={`View details for ${vendor.name}`}
          className="
            flex size-8 shrink-0 items-center justify-center
            rounded-lg border border-slate-200 bg-white dark:border-border dark:bg-card
            text-[#34416f] dark:text-foreground shadow-sm
            transition-all hover:-translate-y-0.5 hover:bg-blue-50 dark:hover:bg-muted
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400
          "
        >
          <ArrowUpRight className="size-4" />
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
            vendor.isActive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              vendor.isActive
                ? "bg-emerald-500"
                : "bg-slate-400"
            }`}
          />
          {vendor.isActive ? "Active" : "Inactive"}
        </span>

        <AccreditationBadge
          status={vendor.accreditationStatus}
        />
      </div>

      <div className="mt-auto pt-4">
        <div className="space-y-2 border-t border-slate-100 dark:border-border pt-3">
          <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-500">
            <UserRound className="size-3.5 shrink-0 text-[#6a7ca9] dark:text-muted-foreground" />
            <span className="truncate">
              {vendor.coordinator || "Unassigned coordinator"}
            </span>
          </div>

          <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-500">
            <Mail className="size-3.5 shrink-0 text-[#6a7ca9] dark:text-muted-foreground" />
            <span className="truncate">
              {vendor.contactEmail || "Email not provided"}
            </span>
          </div>

          {vendor.contactPhone && (
            <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-500">
              <Phone className="size-3.5 shrink-0 text-[#6a7ca9] dark:text-muted-foreground" />
              <span className="truncate">
                {vendor.contactPhone}
              </span>
            </div>
          )}
        </div>
      </div>

      <Link
        href={`/app/vendors/${encodeURIComponent(vendor.id)}`}
        className="
          mt-4 inline-flex items-center justify-between
          rounded-lg border border-slate-200 bg-white dark:border-border dark:bg-card
          px-3 py-2 text-[11px] font-semibold text-[#34416f] dark:text-foreground
          transition-colors hover:bg-slate-50 dark:hover:bg-muted
        "
      >
        View Details
        <ArrowUpRight className="size-3.5" />
      </Link>
    </article>
  );
}

export function VendorsWorkspace() {
  const [vendors, setVendors] =
    React.useState<VendorRecord[]>([]);

  const [filter, setFilter] =
    React.useState<VendorFilter>("ALL");

  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState("");

  React.useEffect(() => {
    setVendors(readVendorRecords());
  }, []);

  const counts = React.useMemo(
    () => ({
      ALL: vendors.length,
      ACTIVE: vendors.filter((v) => v.isActive).length,
      PENDING: vendors.filter(
        (v) => v.accreditationStatus === "PENDING"
      ).length,
      INACTIVE: vendors.filter((v) => !v.isActive).length,
    }),
    [vendors]
  );

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();

    return vendors.filter((v) => {
      if (filter === "ACTIVE" && !v.isActive) {
        return false;
      }

      if (filter === "INACTIVE" && v.isActive) {
        return false;
      }

      if (
        filter === "PENDING" &&
        v.accreditationStatus !== "PENDING"
      ) {
        return false;
      }

      if (!term) return true;

      return [
        v.name,
        v.code,
        v.coordinator,
        v.contactEmail,
        v.contactPhone,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [vendors, filter, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const start =
    filtered.length === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1;

  const end = Math.min(
    currentPage * PAGE_SIZE,
    filtered.length
  );

  function selectFilter(next: VendorFilter) {
    setFilter((current) =>
      current === next ? "ALL" : next
    );
    setPage(1);
  }

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  async function handleExport() {
    if (exporting) return;

    setExportError("");
    setExporting(true);

    try {
      await exportVendorsToExcel(vendors);
    } catch (error) {
      console.error("Vendor Excel export failed:", error);

      setExportError(
        "Unable to export the vendor register. Please try again."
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
            label: "Procurement & Vendors",
            href: "/app/vendors",
          },
          {
            label: "Vendors",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 max-w-full px-4 pt-5 sm:px-5 lg:px-6">
        <div className="w-full min-w-0 space-y-5">

          {/* PAGE HEADER */}

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-[#252d55] dark:text-foreground">
                Vendors
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Manage outsourcing partners, supplier information
                and accreditation.
              </p>
            </div>

            <Link
              href="/app/vendors/new"
              className="
                inline-flex h-10 items-center gap-2 rounded-xl
                bg-[#252d55] px-4 text-sm font-semibold text-white
                shadow-[0_3px_0_#171d39,0_8px_15px_rgba(25,34,70,0.15)]
                transition-all hover:-translate-y-0.5
                hover:bg-[#343e70] dark:bg-primary dark:text-primary-foreground dark:shadow-none dark:hover:bg-primary/85
              "
            >
              <Plus className="size-4" />
              Add Vendor
            </Link>
          </div>

          {/* SHARED SIMPLE KPI CARDS */}

          <section aria-label="Vendor Key Performance Indicators">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {KPI_CONFIG.map((kpi) => (
                <SimpleKpiCard
                  key={kpi.key}
                  title={kpi.title}
                  value={counts[kpi.key]}
                  icon={kpi.Icon}
                  color={kpi.color}
                  iconColor={kpi.iconColor}
                  iconBg={kpi.iconBg}
                  isActive={filter === kpi.key}
                  onClick={() => selectFilter(kpi.key)}
                />
              ))}
            </div>
          </section>

          {/* SEARCH AND EXPORT */}

          <div
            className="
              flex flex-wrap items-center justify-between gap-3
              rounded-xl border border-slate-200 bg-white dark:border-border dark:bg-card p-3
              shadow-[0_3px_0_rgba(30,41,75,0.025),0_7px_14px_rgba(30,41,75,0.045)]
            "
          >
            <div className="relative w-full min-w-0 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

              <input
                value={search}
                onChange={(e) =>
                  updateSearch(e.target.value)
                }
                placeholder="Search vendors, codes or contacts..."
                className="
                  h-10 w-full rounded-lg border border-slate-200
                  bg-white pl-9 pr-9 text-sm outline-none dark:bg-surface-2 dark:border-[color:var(--field-border)] dark:placeholder:text-muted-foreground
                  transition-colors focus:border-blue-400
                  focus:ring-2 focus:ring-blue-100 dark:focus:border-ring dark:focus:ring-ring/60
                "
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => updateSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-slate-500">
                {filtered.length} vendors found
              </span>

              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="
                  inline-flex h-10 items-center gap-2
                  rounded-lg border border-emerald-200
                  bg-emerald-50 px-4 dark:bg-success/15 dark:border-transparent dark:shadow-none
                  text-xs font-semibold text-emerald-800 dark:text-success
                  shadow-[0_2px_0_rgba(21,128,61,0.12)]
                  transition-all
                  hover:-translate-y-0.5
                  hover:bg-emerald-100 dark:hover:bg-success/20
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {exporting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-4" />
                )}

                {exporting
                  ? "Exporting..."
                  : "Export to Excel"}
              </button>
            </div>
          </div>

          {exportError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700"
            >
              {exportError}
            </p>
          )}

          {/* VENDOR CARDS */}

          <div className="w-full min-w-0 [container-type:inline-size]">
            <div
              className="
                grid grid-cols-1 items-stretch gap-4
                @[650px]:grid-cols-2
                @[1080px]:grid-cols-3
              "
            >
              {visible.map((vendor) => (
                <VendorCard
                  key={vendor.id}
                  vendor={vendor}
                />
              ))}
            </div>
          </div>

          {/* EMPTY STATE */}

          {filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:bg-card dark:border-border px-4 py-12 text-center">
              <Building2 className="mx-auto mb-3 size-8 text-slate-400" />

              <h3 className="text-sm font-semibold text-[#252d55] dark:text-foreground">
                No vendors found
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Try another search or KPI filter.
              </p>

              <button
                type="button"
                onClick={() => {
                  setFilter("ALL");
                  setSearch("");
                  setPage(1);
                }}
                className="mt-4 text-sm font-medium text-blue-600 hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}

          {/* PAGINATION */}

          {filtered.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white dark:border-border dark:bg-card px-4 py-3 shadow-sm">
              <p className="text-xs text-slate-500">
                Showing {start}–{end} of {filtered.length} vendors
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-[#252d55] dark:text-foreground hover:bg-slate-50 dark:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </button>

                <span className="px-2 text-xs text-slate-500">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-[#252d55] dark:text-foreground hover:bg-slate-50 dark:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-400">
            UI demonstration only. Vendor records are stored
            in this browser and are not synchronized with SQL Server.
          </p>
        </div>
      </div>
    </div>
  );
}
