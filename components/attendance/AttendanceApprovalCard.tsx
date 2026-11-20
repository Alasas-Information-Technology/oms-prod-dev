
"use client";

import * as React from "react";
import { Check, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

import {
  type AttendanceCorrection,
  dateLabel,
  timeLabel,
} from "@/lib/attendance";

import {
  dubaiDateTimeInput,
  type AttendanceCorrectionDetails,
} from "@/lib/api/attendance";

type Props = {
  request: AttendanceCorrection;
  onReview: (
    id: string,
    decision: "approved" | "rejected",
    remarks: string
  ) => Promise<boolean>;
};

function display(
  iso: string | null | undefined,
  time: string | null
): string {
  if (iso) {
    return dubaiDateTimeInput(
      iso,
      ""
    ).replace("T", " ");
  }

  return timeLabel(time);
}

export function AttendanceApprovalCard({
  request,
  onReview,
}: Props) {
  const [remarks, setRemarks] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  const detail =
    request as AttendanceCorrectionDetails;

  async function review(
    decision: "approved" | "rejected"
  ) {
    if (saving) return;

    setSaving(true);

    try {
      await onReview(
        request.id,
        decision,
        remarks
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#252d55]">
            {dateLabel(request.date)}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Submitted{" "}
            {new Date(
              request.submittedAt
            ).toLocaleString("en-GB", {
              timeZone: "Asia/Dubai",
            })}
          </p>
        </div>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
          Pending Approval
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-slate-500">
            Original Punch (UAE)
          </p>

          <p className="mt-1 font-semibold text-slate-800">
            {display(
              detail.originalCheckInAt,
              request.originalCheckIn
            )}
            {" – "}
            {display(
              detail.originalCheckOutAt,
              request.originalCheckOut
            )}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3">
          <p className="text-blue-600">
            Requested Punch (UAE)
          </p>

          <p className="mt-1 font-semibold text-blue-800">
            {display(
              detail.requestedCheckInAt,
              request.requestedCheckIn
            )}
            {" – "}
            {display(
              detail.requestedCheckOutAt,
              request.requestedCheckOut
            )}
          </p>
        </div>
      </div>

      <div className="text-xs text-slate-600">
        <p className="font-semibold capitalize text-slate-800">
          {request.reason === "forgot"
            ? "Forgot to clock out"
            : request.reason === "device"
              ? "Device or system issue"
              : request.reason === "incorrect"
                ? "Incorrect punch time"
                : "Other"}
        </p>

        <p className="mt-1">
          {request.remarks}
        </p>
      </div>

      <Textarea
        rows={2}
        value={remarks}
        onChange={(event) =>
          setRemarks(event.target.value)
        }
        placeholder="Manager remarks (required for rejection)"
        disabled={saving}
      />

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            void review("rejected")
          }
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
        >
          <X className="size-4" />
          Reject
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() =>
            void review("approved")
          }
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Check className="size-4" />

          {saving
            ? "Saving..."
            : "Approve"}
        </button>
      </div>
    </article>
  );
}
