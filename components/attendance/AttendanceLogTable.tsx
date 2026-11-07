
"use client";

import * as React from "react";
import { Eye, FilePenLine } from "lucide-react";
import { toast } from "sonner";

import {
  DataTable,
  type ColumnDef,
  type RowAction,
} from "@/components/shared/DataTable";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  type AttendanceRecord,
  type AttendanceCorrection,
  getDisplayStatus,
  firstCheckIn,
  lastCheckOut,
  dateLabel,
  durationLabel,
  workedMinutes,
  timeLabel,
} from "@/lib/attendance";

import { AttendanceStatusBadge } from "./AttendanceStatusBadge";
import { AttendanceSessions } from "./AttendanceSessions";

type Props = {
  records: AttendanceRecord[];
  corrections: AttendanceCorrection[];
  today: string;
  onRequestCorrection: (
    record: AttendanceRecord
  ) => void;
};

export function AttendanceLogTable({
  records,
  corrections,
  today,
  onRequestCorrection,
}: Props) {
  const [viewing, setViewing] =
    React.useState<AttendanceRecord | null>(null);

  const correctionCallbackRef =
    React.useRef(onRequestCorrection);

  React.useEffect(() => {
    correctionCallbackRef.current =
      onRequestCorrection;
  }, [onRequestCorrection]);

  const handleViewSessions = React.useCallback(
    (record: AttendanceRecord) => {
      window.setTimeout(() => {
        setViewing(record);
      }, 100);
    },
    []
  );

  const handleRequestCorrection = React.useCallback(
    (record: AttendanceRecord) => {
      window.setTimeout(() => {
        if (
          !record.sessions ||
          record.sessions.length === 0
        ) {
          toast.error(
            "No clock-in sessions were recorded for this day."
          );
          return;
        }

        correctionCallbackRef.current(record);
      }, 100);
    },
    []
  );

  const columns = React.useMemo<
    ColumnDef<AttendanceRecord>[]
  >(
    () => [
      {
        key: "date",
        header: "Date",
        sortable: true,
        render: (_value, row) => (
          <span className="whitespace-nowrap font-semibold text-[#252d55]">
            {dateLabel(row.date)}
          </span>
        ),
      },
      {
        key: "checkIn",
        header: "Check In",
        render: (_value, row) =>
          timeLabel(firstCheckIn(row)),
      },
      {
        key: "checkOut",
        header: "Check Out",
        render: (_value, row) =>
          timeLabel(lastCheckOut(row)),
      },
      {
        key: "id",
        header: "Work Hours",
        render: (_value, row) =>
          row.sessions.some(
            (session) => session.checkOut
          )
            ? durationLabel(workedMinutes(row))
            : "—",
      },
      {
        key: "status",
        header: "Status",
        render: (_value, row) => (
          <AttendanceStatusBadge
            status={getDisplayStatus(
              row,
              corrections,
              today
            )}
            compact
          />
        ),
      },
      {
        key: "remarks",
        header: "Remarks",
        render: (_value, row) => (
          <span
            className="block max-w-48 truncate text-slate-600"
            title={row.remarks}
          >
            {row.remarks || "—"}
          </span>
        ),
      },
    ],
    [corrections, today]
  );

  const rowActions = React.useMemo<
    RowAction<AttendanceRecord>[]
  >(
    () => [
      {
        label: "View Sessions",
        icon: <Eye className="size-4" />,
        onClick: handleViewSessions,
      },
      {
        label: "Request Correction",
        icon: (
          <FilePenLine className="size-4" />
        ),
        onClick: handleRequestCorrection,
      },
    ],
    [
      handleViewSessions,
      handleRequestCorrection,
    ]
  );

  return (
    <>
      <DataTable<AttendanceRecord>
        columns={columns}
        data={records}
        keyField="id"
        rowActions={rowActions}
        pageSize={6}
        pageSizeOptions={[
          6,
          10,
          20,
          50,
        ]}
        emptyMessage="No attendance entries found."
      />

      <Dialog
        open={Boolean(viewing)}
        onOpenChange={(open) => {
          if (!open) {
            setViewing(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#252d55]">
              Attendance Sessions
            </DialogTitle>
          </DialogHeader>

          {viewing && (
            <AttendanceSessions
              record={viewing}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
