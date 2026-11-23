
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  FileSpreadsheet,
  FileText,
  Filter,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import { WorkReportDrawer } from "@/components/work-reports/WorkReportDrawer";
import { WorkReportFiltersPanel } from "@/components/work-reports/WorkReportFilters";
import { WorkReportTabs } from "@/components/work-reports/WorkReportTabs";

import {
  DEFAULT_WORK_REPORT_FILTERS,
  exportWorkReportExcel,
  getPreviewReportRows,
  sameReportFilters,
  validReportFilters,
  type GeneratedWorkReport,
  type WorkReportFilters,
  type WorkReportReview,
  type WorkReportRow,
} from "@/lib/work-reports-preview";

const STORAGE_PREFIX = "oms-work-reports-preview-v1:";

type SavedWorkReports = {
  version: 1;
  filters: WorkReportFilters;
  reports: GeneratedWorkReport[];
  activeId: string;
  filtersOpen: boolean;
  reviews: Record<string, WorkReportReview>;
  nextReportNumber: number;
};

function initialFilters(): WorkReportFilters {
  return {
    ...DEFAULT_WORK_REPORT_FILTERS,
    employeeIds: [],
  };
}

function isSavedReport(
  value: unknown,
): value is GeneratedWorkReport {
  if (!value || typeof value !== "object") {
    return false;
  }

  const report = value as Partial<GeneratedWorkReport>;
  const filters = report.filters;

  return (
    typeof report.id === "string" &&
    typeof report.title === "string" &&
    Array.isArray(report.rows) &&
    !!filters &&
    typeof filters.fromDate === "string" &&
    typeof filters.toDate === "string" &&
    typeof filters.vendor === "string" &&
    Array.isArray(filters.employeeIds)
  );
}

function restoreWorkReports(
  key: string,
): SavedWorkReports | null {
  try {
    const text = window.localStorage.getItem(key);

    if (!text) return null;

    const saved: unknown = JSON.parse(text);

    if (!saved || typeof saved !== "object") {
      return null;
    }

    const data = saved as Partial<SavedWorkReports>;

    if (
      data.version !== 1 ||
      !Array.isArray(data.reports) ||
      !data.reports.every(isSavedReport)
    ) {
      return null;
    }

    const filters = data.filters;

    const savedFilters: WorkReportFilters =
      filters &&
      typeof filters.fromDate === "string" &&
      typeof filters.toDate === "string" &&
      typeof filters.vendor === "string" &&
      Array.isArray(filters.employeeIds)
        ? filters
        : initialFilters();

    const activeId =
      typeof data.activeId === "string" &&
      data.reports.some(
        (report) => report.id === data.activeId,
      )
        ? data.activeId
        : data.reports[data.reports.length - 1]?.id ?? "";

    const highestNumber = data.reports.reduce(
      (highest, report) => {
        const match = /^work-report-(\d+)$/.exec(
          report.id,
        );

        return match
          ? Math.max(highest, Number(match[1]))
          : highest;
      },
      0,
    );

    return {
      version: 1,
      filters: savedFilters,
      reports: data.reports,
      activeId,
      filtersOpen: false,
      reviews:
        data.reviews &&
        typeof data.reviews === "object" &&
        !Array.isArray(data.reviews)
          ? data.reviews
          : {},
      nextReportNumber: Math.max(
        highestNumber + 1,
        typeof data.nextReportNumber === "number" &&
          Number.isInteger(data.nextReportNumber)
          ? data.nextReportNumber
          : 1,
      ),
    };
  } catch {
    return null;
  }
}

export default function WorkReportsPage() {
  const { user, isLoading } = useAuth();

  const storageKey =
    user?.userId && user.loginSessionId
      ? `${STORAGE_PREFIX}${user.userId}:${user.loginSessionId}`
      : null;

  const [restoredKey, setRestoredKey] =
    useState<string | null>(null);

  const [filters, setFilters] =
    useState<WorkReportFilters>(initialFilters);

  const [reports, setReports] =
    useState<GeneratedWorkReport[]>([]);

  const [activeId, setActiveId] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [activeRow, setActiveRow] =
    useState<WorkReportRow | null>(null);

  const [reviews, setReviews] =
    useState<Record<string, WorkReportReview>>({});

  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const nextReportNumber = useRef(1);

  useEffect(() => {
    if (!storageKey) {
      setRestoredKey(null);
      return;
    }

    const saved = restoreWorkReports(storageKey);

    setFilters(saved?.filters ?? initialFilters());
    setReports(saved?.reports ?? []);
    setActiveId(saved?.activeId ?? "");
    setFiltersOpen(false);
    setReviews(saved?.reviews ?? {});

    nextReportNumber.current =
      saved?.nextReportNumber ?? 1;

    setActiveRow(null);
    setError("");
    setRestoredKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (
      !storageKey ||
      restoredKey !== storageKey
    ) {
      return;
    }

    try {
      if (reports.length === 0) {
        window.localStorage.removeItem(storageKey);
        return;
      }

      const saved: SavedWorkReports = {
        version: 1,
        filters,
        reports,
        activeId,
        filtersOpen: false,
        reviews,
        nextReportNumber: nextReportNumber.current,
      };

      window.localStorage.setItem(
        storageKey,
        JSON.stringify(saved),
      );
    } catch {
      setError(
        "The browser could not save report tabs. They may be lost when you leave this page.",
      );
    }
  }, [
    storageKey,
    restoredKey,
    filters,
    reports,
    activeId,
    reviews,
  ]);

  const latestReport = reports[reports.length - 1];

  const selectedReport = reports.find(
    (report) => report.id === activeId,
  );

  const filtersChanged =
    !latestReport ||
    !sameReportFilters(
      filters,
      latestReport.filters,
    );

  const canGenerate =
    validReportFilters(filters) && filtersChanged;

  const changeFilters = (
    next: WorkReportFilters,
  ) => {
    setFilters(next);
    setError("");
  };

  const generateReport = () => {
    if (!validReportFilters(filters)) {
      setError(
        "Choose a valid date range: From Date cannot be after To Date.",
      );
      return;
    }

    if (
      latestReport &&
      sameReportFilters(
        filters,
        latestReport.filters,
      )
    ) {
      return;
    }

    const number = nextReportNumber.current++;
    const id = `work-report-${number}`;

    const copy: WorkReportFilters = {
      ...filters,
      employeeIds: [...filters.employeeIds],
    };

    const report: GeneratedWorkReport = {
      id,
      title: `Report ${number}`,
      filters: copy,
      rows: getPreviewReportRows(copy),
    };

    setReports((existing) => [
      ...existing,
      report,
    ]);

    setActiveId(id);
    setFiltersOpen(false);
    setError("");
    setActiveRow(null);
  };

  const closeReport = (id: string) => {
    const remaining = reports.filter(
      (report) => report.id !== id,
    );

    setReports(remaining);

    if (activeId === id) {
      setActiveId(
        remaining[remaining.length - 1]?.id ?? "",
      );
    }

    if (remaining.length === 0) {
      setFiltersOpen(false);
      setReviews({});
      nextReportNumber.current = 1;
    }

    setActiveRow(null);
  };

  const renameReport = useCallback(
    (id: string, title: string) => {
      setReports((existing) =>
        existing.map((report) =>
          report.id === id
            ? { ...report, title }
            : report,
        ),
      );
    },
    [],
  );

  const openDetails = useCallback(
    (row: WorkReportRow) => {
      setActiveRow(row);
    },
    [],
  );

  const saveReview = useCallback(
    (
      key: string,
      review: WorkReportReview,
    ) => {
      setReviews((previous) => ({
        ...previous,
        [key]: review,
      }));
    },
    [],
  );

  const generateExcel = async () => {
    if (!selectedReport || exporting) {
      return;
    }

    setExporting(true);
    setError("");

    try {
      await exportWorkReportExcel(selectedReport);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to generate Excel.",
      );
    } finally {
      setExporting(false);
    }
  };

  const loadingSavedReports =
    isLoading ||
    (storageKey !== null &&
      restoredKey !== storageKey);

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Work Reports",
            isCurrent: true,
          },
        ]}
      />

      {loadingSavedReports ? (
        <div className="flex min-h-[calc(100vh-180px)] items-center justify-center text-sm text-slate-500">
          Loading your work reports...
        </div>
      ) : !storageKey ? (
        <div className="flex min-h-[calc(100vh-180px)] items-center justify-center text-sm text-slate-500">
          Sign in to view your work reports.
        </div>
      ) : reports.length === 0 ? (
        <div className="flex min-h-[calc(100vh-180px)] items-center justify-center px-4 py-8 sm:px-6">
          <WorkReportFiltersPanel
            layout="centered"
            value={filters}
            onChange={changeFilters}
            onGenerate={generateReport}
            error={error}
          />
        </div>
      ) : (
        <div className="w-full min-w-0 space-y-3 px-4 pb-5 pt-2 sm:px-6">
          <WorkReportTabs
            reports={reports}
            activeId={activeId}
            onActiveChange={(id) => {
              setActiveId(id);
              setActiveRow(null);
            }}
            onClose={closeReport}
            onRename={renameReport}
            onOpenDetails={openDetails}
            reviews={reviews}
            activeRowKey={activeRow?.key}
            actions={
              <>
                <Popover
                  open={filtersOpen}
                  onOpenChange={setFiltersOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant={
                        filtersOpen
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      className="h-10 shrink-0"
                      aria-expanded={filtersOpen}
                    >
                      <Filter className="size-4" />
                      Filter
                    </Button>
                  </PopoverTrigger>

                  <PopoverContent
                    align="end"
                    side="bottom"
                    sideOffset={8}
                    className="max-h-[calc(100vh-120px)] w-[min(620px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
                  >
                    <WorkReportFiltersPanel
                      layout="dropdown"
                      value={filters}
                      onChange={changeFilters}
                      error={error}
                    />
                  </PopoverContent>
                </Popover>

                <Button
                  type="button"
                  size="sm"
                  className="h-10 shrink-0 bg-blue-600 text-white hover:bg-blue-700"
                  disabled={!canGenerate}
                  onClick={generateReport}
                >
                  <FileText className="size-4" />
                  Generate Report
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 shrink-0 border-emerald-200 bg-emerald-50 font-semibold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
                  disabled={
                    !selectedReport ||
                    exporting ||
                    !selectedReport.rows.length
                  }
                  onClick={() =>
                    void generateExcel()
                  }
                >
                  <FileSpreadsheet className="size-4" />

                  {exporting
                    ? "Generating..."
                    : "Generate Excel"}
                </Button>
              </>
            }
          />

          {error && !filtersOpen && (
            <p
              role="alert"
              className="text-sm text-rose-600"
            >
              {error}
            </p>
          )}
        </div>
      )}

      <WorkReportDrawer
        row={activeRow}
        review={
          activeRow
            ? reviews[activeRow.key]
            : undefined
        }
        onClose={() =>
          setActiveRow(null)
        }
        onSave={saveReview}
      />
    </div>
  );
}
