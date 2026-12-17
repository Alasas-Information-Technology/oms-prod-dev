
"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";

import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock3,
  RefreshCw,
  Users,
  X,
} from "lucide-react";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";



import {
  attendanceReviewCorrection,
} from "@/lib/api/attendance";

import {
  getManagerAttendanceApprovals,
  type AttendanceApprovalRequest,
} from "@/lib/api/attendance-approvals";

type ApprovalFilter = "pending" | "past" | "all";

type Decision = "approved" | "rejected";

type ReviewTarget = {
  request: AttendanceApprovalRequest;
  decision: Decision;
};

function formatWorkDate(value: string): string {
  const date = new Date(`${value}T12:00:00Z`);

  if (!Number.isFinite(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatPunch(
  value: string | null,
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function formatSubmitted(
  value: string | null,
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function reasonLabel(value: string): string {
  const labels: Record<string, string> = {
    forgot: "Forgot to Clock Out",
    device: "Device / System Issue",
    incorrect: "Incorrect Punch",
    other: "Other",
  };

  return labels[value] ?? value;
}

export function AttendanceManagerInbox({ taskId }: { taskId?: string | null }) {
  const [requests, setRequests] = React.useState<
    AttendanceApprovalRequest[]
  >([]);

  const [filter, setFilter] =
    React.useState<ApprovalFilter>("pending");

  const [loading, setLoading] =
    React.useState(true);

  const [error, setError] =
    React.useState<string | null>(null);

  const [expandedRemarksId, setExpandedRemarksId] =
    React.useState<string | null>(null);

  const [reviewTarget, setReviewTarget] =
    React.useState<ReviewTarget | null>(null);

  const [reviewerRemarks, setReviewerRemarks] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  const loadRequests = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result =
        await getManagerAttendanceApprovals();

      setRequests(result);
      if (taskId && new URLSearchParams(window.location.search).get("task") === taskId) {
        const assigned = result.find(item => item.id === taskId && item.status === "pending");
        if (assigned) setReviewTarget({ request: assigned, decision: "approved" });
        else setError("This correction is no longer assigned to you.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load attendance approvals.",
      );
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  React.useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void loadRequests(); });
    return () => { active = false; };
  }, [loadRequests]);

  const pendingCount = requests.filter(
    (request) => request.status === "pending",
  ).length;

  const pastCount = requests.filter(
    (request) =>
      request.status === "approved" ||
      request.status === "rejected",
  ).length;

  const allCount = requests.length;

  const filteredRequests = requests.filter((request) => {
    if (filter === "pending") {
      return request.status === "pending";
    }

    if (filter === "past") {
      return (
        request.status === "approved" ||
        request.status === "rejected"
      );
    }

    return true;
  });

  function toggleRemarks(id: string) {
    setExpandedRemarksId((current) =>
      current === id ? null : id,
    );
  }

  function openReview(
    request: AttendanceApprovalRequest,
    decision: Decision,
  ) {
    setReviewerRemarks("");
    setReviewTarget({
      request,
      decision,
    });
  }

  function closeReview() {
    if (saving) {
      return;
    }

    if (taskId) window.history.replaceState(null, "", "/app/approvals?type=attendance");
    setReviewTarget(null);
    setReviewerRemarks("");
  }

  async function submitReview(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!reviewTarget || saving) {
      return;
    }

    if (
      reviewTarget.decision === "rejected" &&
      !reviewerRemarks.trim()
    ) {
      toast.error(
        "Please enter a reason for rejecting the request.",
      );
      return;
    }

    setSaving(true);

    try {
      const assigned = await getManagerAttendanceApprovals();
      if (!assigned.some(item => item.id === reviewTarget.request.id && item.status === "pending")) {
        setRequests(assigned);
        setReviewTarget(null);
        setError("This correction is no longer assigned to you.");
        return;
      }
      await attendanceReviewCorrection(
        reviewTarget.request.id,
        reviewTarget.decision,
        reviewerRemarks.trim(),
      );

      toast.success(
        reviewTarget.decision === "approved"
          ? "Attendance correction approved."
          : "Attendance correction rejected.",
      );

      setReviewTarget(null);
      setReviewerRemarks("");

      if (taskId) window.history.replaceState(null, "", "/app/approvals?type=attendance");
      else await loadRequests();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to review attendance request.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
      <div className="space-y-5 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="mt-1 text-sm text-slate-500">
              Review employee attendance correction requests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={loading || saving}
              onClick={() => void loadRequests()}
              className="gap-2"
            >
              <RefreshCw
                className={`size-4 ${
                  loading ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>

            <Button
              variant="outline"
              size="sm"
              asChild
            >
              <Link href="/app/me/attendance">
                <ArrowLeft className="mr-2 size-4" />
                Attendance
              </Link>
            </Button>
          </div>
        </div>

        <section
          className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3"
          aria-label="Attendance approval summary"
        >
          <SimpleKpiCard
            title="Pending Approval"
            value={pendingCount}
            description="Requests awaiting your decision"
            icon={Clock3}
            color="#f59e0b"
            iconColor="text-amber-600"
            iconBg="bg-amber-50"
            isLoading={loading}
            isActive={filter === "pending"}
            onClick={() => setFilter("pending")}
            zeroMeaning="GOOD"
            zeroLabel="Nothing waiting on you"
          />

          <SimpleKpiCard
            title="Past Approvals"
            value={pastCount}
            description="Approved and rejected requests"
            icon={CheckCheck}
            color="#16a34a"
            iconColor="text-emerald-600"
            iconBg="bg-emerald-50"
            isLoading={loading}
            isActive={filter === "past"}
            onClick={() => setFilter("past")}
            zeroMeaning="NO_DATA"
            zeroLabel="No reviewed requests"
          />

          <SimpleKpiCard
            title="All Requests"
            value={allCount}
            description="Total submitted requests"
            icon={Users}
            color="#2563eb"
            iconColor="text-blue-600"
            iconBg="bg-blue-50"
            isLoading={loading}
            isActive={filter === "all"}
            onClick={() => setFilter("all")}
            zeroMeaning="NO_DATA"
            zeroLabel="No requests received"
          />
        </section>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#17254a]">
                {filter === "pending"
                  ? "Pending Attendance Approvals"
                  : filter === "past"
                    ? "Past Attendance Approvals"
                    : "All Attendance Requests"}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Double-click an employee&apos;s remarks to expand or collapse them.
              </p>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {filteredRequests.length} requests
            </span>
          </div>

          {loading ? (
            <div className="px-6 py-16 text-center text-sm text-slate-500">
              Loading attendance approvals...
            </div>
          ) : error ? (
            <div
              role="alert"
              className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              {error}

              <button
                type="button"
                onClick={() => void loadRequests()}
                className="ml-3 font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <CheckCheck className="mx-auto size-9 text-slate-300" />

              <p className="mt-3 text-sm font-semibold text-slate-700">
                No attendance requests found
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {filter === "pending"
                  ? "There are currently no requests waiting for your approval."
                  : "No requests are available for this filter."}
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table
                className="w-full table-fixed border-collapse text-left"
                style={{
                  minWidth: expandedRemarksId
                    ? 1500
                    : 1300,
                }}
              >
                <colgroup>
                  <col style={{ width: 165 }} />
                  <col style={{ width: 115 }} />
                  <col style={{ width: 125 }} />
                  <col style={{ width: 165 }} />
                  <col style={{ width: 165 }} />
                  <col style={{ width: 140 }} />
                  <col
                    style={{
                      width: expandedRemarksId
                        ? 420
                        : 225,
                    }}
                  />
                  <col style={{ width: 175 }} />
                </colgroup>

                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    {[
                      "Employee Name",
                      "Emp ID",
                      "Date",
                      "In Time",
                      "Out Time",
                      "Reason",
                      "Remarks",
                      "Approve / Reject",
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-4 py-3 text-xs font-bold text-slate-600"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredRequests.map((request) => {
                    const expanded =
                      expandedRemarksId === request.id;

                    return (
                      <tr
                        key={request.id}
                        className="border-b border-slate-100 transition-colors hover:bg-slate-50/70 last:border-b-0"
                      >
                        <td className="px-4 py-4 align-top">
                          <p className="break-words text-sm font-semibold text-[#17254a]">
                            {request.employeeName}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="break-all text-xs font-medium text-slate-600">
                            {request.employeeCode ?? "—"}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="text-xs font-semibold text-slate-700">
                            {formatWorkDate(request.date)}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            Submitted:
                          </p>

                          <p className="text-[11px] text-slate-400">
                            {formatSubmitted(request.submittedAt)}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="text-xs font-semibold text-slate-700">
                            {formatPunch(
                              request.originalCheckInAt,
                            )}
                          </p>

                          <div className="mt-2 border-l-2 border-blue-400 pl-2">
                            <p className="text-[10px] font-medium text-blue-600">
                              Requested
                            </p>

                            <p className="mt-0.5 text-xs font-semibold text-blue-700">
                              {formatPunch(
                                request.requestedCheckInAt,
                              )}
                            </p>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="text-xs font-semibold text-slate-700">
                            {formatPunch(
                              request.originalCheckOutAt,
                            )}
                          </p>

                          <div className="mt-2 border-l-2 border-blue-400 pl-2">
                            <p className="text-[10px] font-medium text-blue-600">
                              Requested
                            </p>

                            <p className="mt-0.5 text-xs font-semibold text-blue-700">
                              {formatPunch(
                                request.requestedCheckOutAt,
                              )}
                            </p>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="break-words text-xs font-medium text-slate-700">
                            {reasonLabel(request.reason)}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <button
                            type="button"
                            title={
                              expanded
                                ? "Double-click to collapse remarks"
                                : "Double-click to expand remarks"
                            }
                            aria-expanded={expanded}
                            aria-label={`Remarks from ${request.employeeName}. ${
                              expanded ? "Collapse" : "Expand"
                            }`}
                            onDoubleClick={() =>
                              toggleRemarks(request.id)
                            }
                            onKeyDown={(event) => {
                              if (
                                event.key === "Enter" ||
                                event.key === " "
                              ) {
                                event.preventDefault();
                                toggleRemarks(request.id);
                              }
                            }}
                            className={[
                              "block w-full rounded-lg border p-2.5 text-left text-xs leading-relaxed",
                              "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                              expanded
                                ? "border-blue-200 bg-blue-50 text-slate-800"
                                : "border-transparent bg-slate-50 text-slate-600 hover:border-blue-200",
                            ].join(" ")}
                          >
                            <span
                              className={
                                expanded
                                  ? "block whitespace-normal break-words"
                                  : "line-clamp-2 break-words"
                              }
                            >
                              {request.remarks || "—"}
                            </span>

                            <span className="mt-2 block text-[10px] font-medium text-blue-600">
                              {expanded
                                ? "Double-click to collapse"
                                : "Double-click to read full remarks"}
                            </span>
                          </button>
                        </td>

                        <td className="px-4 py-4 align-top">
                          {request.status === "pending" ? (
                            <div className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openReview(
                                    request,
                                    "approved",
                                  )
                                }
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="size-4" />
                                Approve
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  openReview(
                                    request,
                                    "rejected",
                                  )
                                }
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <X className="size-4" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <span
                                className={[
                                  "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                                  request.status === "approved"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700",
                                ].join(" ")}
                              >
                                {request.status === "approved"
                                  ? "Approved"
                                  : "Rejected"}
                              </span>

                              <p className="text-[11px] text-slate-400">
                                {formatSubmitted(request.reviewedAt)}
                              </p>

                              {request.reviewerRemarks && (
                                <p
                                  title={request.reviewerRemarks}
                                  className="line-clamp-2 break-words text-[11px] text-slate-500"
                                >
                                  {request.reviewerRemarks}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open) closeReview();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#17254a]">
              {reviewTarget?.decision === "approved"
                ? "Approve Attendance Correction"
                : "Reject Attendance Correction"}
            </DialogTitle>

            <DialogDescription>
              {reviewTarget?.request.employeeName}
              {" — "}
              {reviewTarget?.request.employeeCode ?? "—"}
            </DialogDescription>
          </DialogHeader>

          {reviewTarget && (
            <form
              onSubmit={submitReview}
              className="space-y-4"
            >
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-700">
                  {formatWorkDate(
                    reviewTarget.request.date,
                  )}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">
                      Requested In
                    </p>

                    <p className="mt-1 font-semibold text-slate-800">
                      {formatPunch(
                        reviewTarget.request.requestedCheckInAt,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">
                      Requested Out
                    </p>

                    <p className="mt-1 font-semibold text-slate-800">
                      {formatPunch(
                        reviewTarget.request.requestedCheckOutAt,
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="attendance-review-remarks"
                  className="text-sm font-semibold text-slate-700"
                >
                  Manager Remarks
                  {reviewTarget.decision === "rejected" && (
                    <span className="ml-1 text-rose-600">
                      *
                    </span>
                  )}
                </label>

                <Textarea
                  id="attendance-review-remarks"
                  rows={4}
                  maxLength={1000}
                  value={reviewerRemarks}
                  onChange={(event) =>
                    setReviewerRemarks(event.target.value)
                  }
                  disabled={saving}
                  required={
                    reviewTarget.decision === "rejected"
                  }
                  placeholder={
                    reviewTarget.decision === "rejected"
                      ? "Explain why this correction is being rejected"
                      : "Add optional approval remarks"
                  }
                />
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={closeReview}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={
                    saving ||
                    (
                      reviewTarget.decision === "rejected" &&
                      !reviewerRemarks.trim()
                    )
                  }
                  className={
                    reviewTarget.decision === "approved"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }
                >
                  {saving
                    ? "Saving..."
                    : reviewTarget.decision === "approved"
                      ? "Confirm Approval"
                      : "Confirm Rejection"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
