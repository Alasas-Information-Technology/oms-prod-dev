
"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";

import {
  formatReportDate,
  type WorkReportReview,
  type WorkReportRow,
} from "@/lib/work-reports-preview";

type Props = {
  rows: WorkReportRow[];
  reviews: Record<string, WorkReportReview>;
  onOpen: (row: WorkReportRow) => void;
  activeRowKey?: string | null;
};

const EIGHT_HOURS_IN_MINUTES = 8 * 60;

function parseTimeInMinutes(value: string): number | null {
  const match = value
    .trim()
    .match(/^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i);

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours < 1 || hours > 12) return null;

  const isPm = match[3].toUpperCase() === "PM";

  return (
    (hours % 12) * 60 +
    minutes +
    (isPm ? 12 * 60 : 0)
  );
}

function workedLessThanEightHours(
  row: WorkReportRow,
): boolean {
  const clockIn = parseTimeInMinutes(row.clockIn);
  const clockOut = parseTimeInMinutes(row.clockOut);

  if (clockIn === null || clockOut === null) {
    return false;
  }

  // Handles overnight shifts crossing midnight.
  // A zero duration cannot be classified from clock times alone.
  const duration =
    (clockOut - clockIn + 24 * 60) % (24 * 60);

  return (
    duration > 0 &&
    duration < EIGHT_HOURS_IN_MINUTES
  );
}

export function WorkReportTable({
  rows,
  reviews,
  onOpen,
  activeRowKey,
}: Props) {
  const columns = useMemo<ColumnDef<WorkReportRow>[]>(
    () => [
      {
        key: "vendor",
        header: "Vendor",
        sortable: true,
        width: "14%",
        render: (_, row) => (
          <span
            data-short-shift={
              workedLessThanEightHours(row)
                ? "true"
                : undefined
            }
            className="text-sm text-slate-700"
          >
            {row.vendor}
          </span>
        ),
      },
      {
        key: "id",
        header: "ID",
        sortable: true,
        width: "11%",
        render: (_, row) => (
          <span className="font-semibold text-[#252d55]">
            {row.id}
          </span>
        ),
      },
      {
        key: "name",
        header: "Name",
        sortable: true,
        width: "17%",
        render: (_, row) => (
          <span className="font-semibold text-[#252d55]">
            {row.name}
          </span>
        ),
      },
      {
        key: "date",
        header: "Date",
        sortable: true,
        width: "13%",
        render: (_, row) => (
          <span className="whitespace-nowrap text-sm text-slate-700">
            {formatReportDate(row.date)}
          </span>
        ),
      },
      {
        key: "clockIn",
        header: "Clock In",
        width: "11%",
        render: (_, row) => (
          <span className="whitespace-nowrap text-sm text-slate-700">
            {row.clockIn}
          </span>
        ),
      },
      {
        key: "clockOut",
        header: "Clock Out",
        width: "11%",
        render: (_, row) => (
          <span className="whitespace-nowrap text-sm text-slate-700">
            {row.clockOut}
          </span>
        ),
      },
      {
        key: "summary",
        header: "Work Done",
        width: "23%",
        render: (_, row) => (
          <div className="space-y-1.5">
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 font-semibold text-blue-600 hover:text-blue-700"
              onClick={(event) => {
                event.stopPropagation();
                onOpen(row);
              }}
            >
              Show more details
            </Button>

            <p className="max-w-[250px] truncate text-xs text-slate-500">
              {row.summary
                .trim()
                .split(/\s+/)
                .slice(0, 3)
                .join(" ")}
              …
            </p>

            {reviews[row.key]?.status === "accepted" && (
              <p className="text-[11px] font-semibold text-emerald-700">
                Accepted
              </p>
            )}

            {reviews[row.key]?.status === "inquiry" && (
              <p className="text-[11px] font-semibold text-amber-700">
                More inquiry requested
              </p>
            )}
          </div>
        ),
      },
    ],
    [onOpen, reviews],
  );

  return (
    <>
      <DataTable<WorkReportRow>
        className="work-reports-table"
        columns={columns}
        data={rows}
        keyField="key"
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
        enableSearch
        searchPlaceholder="Search this report..."
        globalFilterFields={[
          "vendor",
          "id",
          "name",
          "date",
          "clockIn",
          "clockOut",
          "summary",
        ]}
        emptyMessage="No records match this report's filters."
        onRowClick={onOpen}
        selectedRowKey={activeRowKey}
      />

      <style jsx global>{`
        .work-reports-table tbody tr:has([data-short-shift="true"]) {
          background-color: #fff9e6 !important;
        }

        .work-reports-table tbody tr:has([data-short-shift="true"]):hover,
        .work-reports-table tbody tr:has([data-short-shift="true"]):focus-visible {
          background-color: #fff3d0 !important;
        }
      `}</style>
    </>
  );
}
