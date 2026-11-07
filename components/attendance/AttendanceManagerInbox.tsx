
"use client";

import Link from "next/link";
import { ClipboardCheck, ArrowLeft } from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { useAttendance } from "@/hooks/use-attendance";
import { AttendanceApprovalCard } from "./AttendanceApprovalCard";

export function AttendanceManagerInbox() {
  const attendance = useAttendance();

  const pending = attendance.corrections.filter(
    (request) => request.status === "pending"
  );

  return (
    <div className="min-h-full w-full bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[{ label: "Attendance Approvals", isCurrent: true }]}
      />

      <div className="space-y-5 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-[#252d55]">
              <ClipboardCheck className="size-6 text-blue-600" />
              Attendance Approvals
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Review submitted attendance corrections.
            </p>
          </div>

          <Link
            href="/app/attendance"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-blue-700"
          >
            <ArrowLeft className="size-4" />
            Attendance
          </Link>
        </div>

        {!attendance.ready ? (
          <div className="rounded-xl border bg-white p-10 text-center text-sm text-slate-500">
            Loading requests...
          </div>
        ) : pending.length ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {pending.map((request) => (
              <AttendanceApprovalCard
                key={request.id}
                request={request}
                onReview={attendance.reviewCorrection}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No requests awaiting approval.
          </div>
        )}
      </div>
    </div>
  );
}
