"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  decideLeaveRequest,
  getLeaveFormContext,
  getLeaveRequestById,
  getLeaveRequests,
  withdrawLeaveRequest,
  type LeaveApprovalStageItem,
  type LeaveRequestItem,
} from "@/lib/api/leave-management";

type View = "pending" | "decided" | "requested" | "all_requests";

const approverViews: Array<{ key: View; label: string }> = [
  { key: "pending", label: "Needs My Action" },
  { key: "decided", label: "My Decisions" },
  { key: "requested", label: "Raised by Me" },
  { key: "all_requests", label: "All Leave Requests" },
];

function displayDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function getStatusBadgeClasses(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "APPROVED" || s === "COMPLETED") {
    return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
  if (s === "SENT_BACK" || s === "RETURNED") {
    return "bg-amber-50 text-amber-800 border border-amber-200";
  }
  if (s === "REJECTED" || s === "CANCELLED" || s === "WITHDRAWN") {
    return "bg-rose-50 text-rose-700 border border-rose-200";
  }
  return "bg-blue-50 text-blue-700 border border-blue-200";
}

function StageProgressPipeline({
  stages,
}: {
  stages?: LeaveApprovalStageItem[];
}) {
  const list: LeaveApprovalStageItem[] =
    stages && stages.length > 0
      ? stages
      : [
          {
            stage: 1,
            stepKey: "SECTION_HEAD",
            roleLabel: "Section Head",
            approverName: "Khalid Al Hashimi",
            status: "PENDING",
          },
          {
            stage: 2,
            stepKey: "DEPT_HEAD",
            roleLabel: "Department Head",
            approverName: "Fatima Al Suwaidi",
            status: "NOT_STARTED",
          },
          {
            stage: 3,
            stepKey: "HR",
            roleLabel: "HR",
            approverName: "Mariam Al Zaabi",
            status: "NOT_STARTED",
          },
        ];

  return (
    <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        Approval Flow: Section Head → Department Head → HR
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {list.map((st) => {
          const isApproved = st.status === "APPROVED";
          const isPending = st.status === "PENDING";
          const isSentBack = st.status === "SENT_BACK";
          const isRejected = st.status === "REJECTED";

          return (
            <div
              key={st.stage}
              className={`flex flex-col justify-between rounded-lg border p-2.5 text-xs ${
                isApproved
                  ? "border-emerald-200 bg-emerald-50/60"
                  : isPending
                    ? "border-blue-300 bg-blue-50/70 ring-1 ring-blue-200"
                    : isSentBack
                      ? "border-amber-200 bg-amber-50/60"
                      : isRejected
                        ? "border-rose-200 bg-rose-50/60"
                        : "border-slate-200 bg-white opacity-75"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-bold text-slate-800">
                  {st.stage}. {st.roleLabel}
                </span>
                {isApproved ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    <CheckCircle2 className="size-3" />
                    Approved
                  </span>
                ) : isPending ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                    <Clock className="size-3" />
                    Pending
                  </span>
                ) : isSentBack ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    <RotateCcw className="size-3" />
                    Returned
                  </span>
                ) : isRejected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
                    <XCircle className="size-3" />
                    Rejected
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    Not Started
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                {st.approverName}
              </p>
              {st.remarks && (
                <p className="mt-1 line-clamp-2 text-[10px] italic text-slate-500">
                  &ldquo;{st.remarks}&rdquo;
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LeaveApprovalsWorkspace() {
  const [view, setView] = React.useState<View>("pending");
  const [allRequests, setAllRequests] = React.useState<LeaveRequestItem[]>([]);
  const [isApprover, setIsApprover] = React.useState<boolean>(false);
  const [viewerRoleLabel, setViewerRoleLabel] =
    React.useState<string>("Employee");
  const [viewerName, setViewerName] = React.useState<string>("");

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [revision, setRevision] = React.useState(0);

  // Selected Leave Request item for Details or Decision
  const [selectedRequest, setSelectedRequest] =
    React.useState<LeaveRequestItem | null>(null);
  const [decisionComment, setDecisionComment] = React.useState("");
  const [deciding, setDeciding] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");

    const loadData = async () => {
      try {
        const [ctxRes, reqList] = await Promise.all([
          getLeaveFormContext().catch(() => null),
          getLeaveRequests(),
        ]);

        if (!alive) return;

        const viewerFromCtx = ctxRes?.viewer;
        const firstReq = reqList[0];

        const resolvedIsApprover =
          viewerFromCtx?.isApprover ??
          firstReq?.viewerIsApprover ??
          false;
        const resolvedRoleLabel =
          viewerFromCtx?.roleLabel ??
          firstReq?.viewerRoleLabel ??
          "Employee";
        const resolvedName =
          ctxRes?.employee?.employeeName ??
          viewerFromCtx?.displayName ??
          "";

        setIsApprover(Boolean(resolvedIsApprover));
        setViewerRoleLabel(resolvedRoleLabel);
        setViewerName(resolvedName);
        setAllRequests(reqList);
      } catch (cause) {
        if (alive) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load leave records."
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    };

    void loadData();

    return () => {
      alive = false;
    };
  }, [revision]);

  // Filter requests based on whether logged-in user is an Employee vs. Approver
  const visibleRequests = React.useMemo(() => {
    if (!isApprover) {
      // Employee view: show only their own requested leave records
      return allRequests;
    }

    switch (view) {
      case "pending":
        return allRequests.filter((r) => Boolean(r.canCurrentUserDecide));
      case "decided":
        return allRequests.filter((r) => Boolean(r.hasCurrentUserDecided));
      case "requested":
        return allRequests.filter((r) => Boolean(r.isOwnRequest));
      case "all_requests":
      default:
        return allRequests;
    }
  }, [allRequests, isApprover, view]);

  async function openLeaveRequestDetail(item: LeaveRequestItem) {
    setDecisionComment("");
    try {
      const full = await getLeaveRequestById(item.leaveRequestId);
      setSelectedRequest(full);
    } catch {
      setSelectedRequest(item);
    }
  }

  async function handleStageDecision(
    action: "APPROVE" | "SEND_BACK" | "REJECT"
  ) {
    if (!selectedRequest) return;
    if (
      (action === "REJECT" || action === "SEND_BACK") &&
      decisionComment.trim().length < 3
    ) {
      toast.error(
        "Please provide a comment (min 3 characters) when returning or rejecting a leave request."
      );
      return;
    }

    const stg = selectedRequest.currentStage || 1;
    const stgLabel =
      selectedRequest.currentStageLabel ||
      (stg === 1 ? "Section Head" : stg === 2 ? "Department Head" : "HR");

    setDeciding(true);
    try {
      const updated = await decideLeaveRequest(
        selectedRequest.leaveRequestId,
        {
          action,
          comment: decisionComment.trim() || undefined,
        }
      );

      if (action === "APPROVE") {
        if (stg === 1) {
          toast.success(
            `Stage 1 (${stgLabel}) approved for ${updated.requestNumber}. Forwarded to Stage 2: Department Head.`
          );
        } else if (stg === 2) {
          toast.success(
            `Stage 2 (${stgLabel}) approved for ${updated.requestNumber}. Forwarded to Stage 3: HR.`
          );
        } else {
          toast.success(
            `Stage 3 (HR) final approval completed for ${updated.requestNumber}. Leave balance has been updated.`
          );
        }
      } else if (action === "SEND_BACK") {
        toast.success(
          `Leave request ${updated.requestNumber} returned to employee for revision (attachments retained).`
        );
      } else {
        toast.success(`Leave request ${updated.requestNumber} rejected.`);
      }

      setSelectedRequest(null);
      setRevision((n) => n + 1);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to apply decision."
      );
    } finally {
      setDeciding(false);
    }
  }

  async function handleEmployeeWithdraw(req: LeaveRequestItem) {
    setDeciding(true);
    try {
      const res = await withdrawLeaveRequest(
        req.leaveRequestId,
        "Withdrawn by employee"
      );
      toast.success(res.message);
      setSelectedRequest(null);
      setRevision((n) => n + 1);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to withdraw request."
      );
    } finally {
      setDeciding(false);
    }
  }

  const pendingActionCount = React.useMemo(
    () => allRequests.filter((r) => Boolean(r.canCurrentUserDecide)).length,
    [allRequests]
  );

  return (
    <div className="min-h-full bg-[#fafafa] pb-12">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Leave", href: "/app/leave" },
          {
            label: isApprover ? "Leave Approval" : "My Requested Leaves",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full space-y-6 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/app/leave"
              className="mb-2 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="size-4" />
              Back to Apply for Leave
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="flex items-center gap-3 text-2xl font-bold text-[#252d55]">
                <ClipboardCheck className="size-7" />
                {isApprover ? "Leave Approval" : "My Leave Requests"}
              </h1>
              {viewerName && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                  <ShieldCheck className="size-3.5" />
                  {viewerName} · {viewerRoleLabel}
                </span>
              )}
            </div>

            <p className="mt-2 text-sm text-slate-500">
              {isApprover
                ? "3-Stage Approval Workflow: Stage 1 (Section Head) → Stage 2 (Department Head) → Stage 3 (HR). Balance updates only on final HR approval."
                : "Track your submitted leave requests across the 3-stage approval route (Section Head → Department Head → HR)."}
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRevision((n) => n + 1)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
        </header>

        {/* ONLY SHOW APPROVER FILTER TABS WHEN USER IS AN APPROVER (Section Head, Dept Head, HR, or Admin) */}
        {isApprover && (
          <div className="flex flex-wrap gap-2 border-b pb-4">
            {approverViews.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  view === item.key
                    ? "bg-[#252d55] text-white"
                    : "border bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
                {item.key === "pending" && pendingActionCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      view === "pending"
                        ? "bg-amber-400 text-slate-950"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {pendingActionCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <h2 className="font-semibold text-[#252d55]">
                {isApprover
                  ? approverViews.find((item) => item.key === view)?.label
                  : "Requested Leave Records"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {isApprover
                  ? view === "pending"
                    ? `Leave requests currently awaiting your Stage (${viewerRoleLabel}) approval decision.`
                    : "Leave requests tracked through Section Head → Department Head → HR."
                  : "Your submitted leave requests and real-time approval progress."}
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium">
              {visibleRequests.length}{" "}
              {visibleRequests.length === 1 ? "record" : "records"}
            </span>
          </div>

          {loading && (
            <p role="status" className="py-10 text-sm text-slate-500">
              Loading leave records...
            </p>
          )}

          {!loading && error && (
            <p role="alert" className="py-8 text-sm text-red-600">
              {error}
            </p>
          )}

          {!loading && !error && visibleRequests.length === 0 && (
            <div className="py-14 text-center">
              <ClipboardCheck className="mx-auto size-10 text-slate-400" />
              <h3 className="mt-4 font-semibold text-slate-800">
                {isApprover && view === "pending"
                  ? `No leave requests waiting at your stage (${viewerRoleLabel})`
                  : "No leave requests found"}
              </h3>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">
                {isApprover && view === "pending"
                  ? "All leave requests at your approval stage have been processed, or they are currently at another stage in the Section Head → Department Head → HR flow."
                  : "Submit a new leave request from the Apply for Leave page to track it here."}
              </p>
            </div>
          )}

          {!loading && !error && visibleRequests.length > 0 && (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {visibleRequests.map((req) => {
                const canDecide = Boolean(req.canCurrentUserDecide);
                const isPendingStatus = [
                  "WITH_APPROVER",
                  "PENDING_APPROVAL",
                ].includes(req.requestStatus.toUpperCase());

                return (
                  <article
                    key={req.leaveRequestId}
                    className="flex flex-col justify-between rounded-xl border p-4 shadow-2xs transition hover:border-slate-300"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-[#252d55]">
                            {req.leaveTypeName || "Leave"} · {req.requestNumber}
                          </h4>
                          <p className="text-xs font-medium text-slate-600">
                            Employee:{" "}
                            <strong>
                              {req.employeeName ||
                                req.employeeCode ||
                                "Employee"}
                            </strong>
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClasses(
                            req.requestStatus
                          )}`}
                        >
                          {req.effectiveStatusLabel || req.requestStatus}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">Dates:</span>{" "}
                          <strong>
                            {req.startDate} to {req.endDate}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">
                            Working Duration:
                          </span>{" "}
                          <strong>
                            {req.requestedUnits}{" "}
                            {req.entitlementUnit.toLowerCase()}
                          </strong>
                        </div>
                      </div>

                      {req.reason && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                          <span className="font-medium text-slate-500">
                            Reason:
                          </span>{" "}
                          {req.reason}
                        </p>
                      )}

                      {req.returnFeedback?.comment && (
                        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
                          <strong>Returned Comment:</strong>{" "}
                          {req.returnFeedback.comment}
                        </div>
                      )}

                      {/* 3-STAGE PIPELINE TRACKER: Section Head -> Department Head -> HR */}
                      <StageProgressPipeline stages={req.approvalStages} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {canDecide ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void openLeaveRequestDetail(req)}
                          className="w-full cursor-pointer gap-1.5 bg-[#252d55] text-xs text-white hover:bg-[#1b2244]"
                        >
                          Review & Decide Stage {req.currentStage} (
                          {req.currentStageLabel})
                          <ArrowRight className="size-3.5" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void openLeaveRequestDetail(req)}
                          className="flex-1 cursor-pointer gap-1.5 text-xs"
                        >
                          <Eye className="size-3.5" />
                          View Details
                        </Button>
                      )}

                      {!isApprover &&
                        req.isOwnRequest &&
                        isPendingStatus && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={deciding}
                            onClick={() => void handleEmployeeWithdraw(req)}
                            className="cursor-pointer gap-1 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="size-3.5" />
                            Withdraw
                          </Button>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* LEAVE REQUEST DETAILS & STAGE DECISION DIALOG */}
      <Dialog
        open={selectedRequest !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRequest(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedRequest?.leaveTypeName || "Leave Request"} ·{" "}
              {selectedRequest?.requestNumber}
            </DialogTitle>
            <DialogDescription>
              {selectedRequest?.canCurrentUserDecide
                ? `Stage ${selectedRequest.currentStage} (${selectedRequest.currentStageLabel}) Decision Panel. Balance is deducted only when Stage 3 (HR) approves.`
                : "Leave request details and 3-stage approval progress (Section Head → Department Head → HR)."}
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border bg-slate-50/70 p-3.5">
                <div>
                  <span className="text-slate-500">Employee:</span>
                  <p className="font-bold text-slate-900">
                    {selectedRequest.employeeName ||
                      selectedRequest.employeeCode ||
                      "Employee"}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Effective Status:</span>
                  <p className="font-bold text-blue-700">
                    {selectedRequest.effectiveStatusLabel ||
                      selectedRequest.requestStatus}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Dates:</span>
                  <p className="font-semibold text-slate-900">
                    {selectedRequest.startDate} to {selectedRequest.endDate}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Working Duration:</span>
                  <p className="font-semibold text-slate-900">
                    {selectedRequest.requestedUnits}{" "}
                    {selectedRequest.entitlementUnit.toLowerCase()}
                  </p>
                </div>
              </div>

              {selectedRequest.reason && (
                <div className="rounded-xl border p-3">
                  <span className="font-semibold text-slate-700">Reason:</span>
                  <p className="mt-1 text-slate-600">
                    {selectedRequest.reason}
                  </p>
                </div>
              )}

              {selectedRequest.attachment && (
                <div className="flex items-center justify-between rounded-xl border bg-blue-50/50 p-3">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-blue-600" />
                    <div>
                      <p className="font-semibold text-slate-900">
                        {selectedRequest.attachment.originalName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {selectedRequest.attachment.sizeFormatted} · Stored in{" "}
                        {selectedRequest.attachment.relativePath}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/api/leave/documents/${encodeURIComponent(selectedRequest.employeeId)}/${encodeURIComponent(selectedRequest.attachment.fileName)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    View Document
                  </a>
                </div>
              )}

              {/* 3-STAGE PIPELINE */}
              <StageProgressPipeline stages={selectedRequest.approvalStages} />

              {/* APPROVAL HISTORY LOG */}
              {selectedRequest.approvalHistory &&
                selectedRequest.approvalHistory.length > 0 && (
                  <div className="rounded-xl border p-3">
                    <p className="mb-2 font-semibold text-slate-700">
                      Approval Audit Trail
                    </p>
                    <div className="space-y-1.5">
                      {selectedRequest.approvalHistory.map((h) => (
                        <div
                          key={h.approvalHistoryId}
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <div>
                            <span className="font-semibold text-slate-800">
                              {h.stepNumber > 0
                                ? `Stage ${h.stepNumber} (${h.approverRoleCode})`
                                : "Submitted"}
                            </span>{" "}
                            ·{" "}
                            <span className="text-slate-600">
                              {h.approverName || h.approverRoleCode}
                            </span>
                            {h.remarks && (
                              <span className="ml-1 italic text-slate-500">
                                — &ldquo;{h.remarks}&rdquo;
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {displayDate(h.actionDate)} · {h.actionCode}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* DECISION CONTROLS: ONLY SHOWN WHEN CURRENT USER IS THE AUTHORIZED APPROVER FOR THIS STAGE */}
              {selectedRequest.canCurrentUserDecide ? (
                <>
                  <div className="space-y-1.5 pt-2">
                    <label className="font-semibold text-slate-700">
                      Reviewer Comment (Required for Return or Reject — link to
                      date, attachment, or reason)
                    </label>
                    <Textarea
                      value={decisionComment}
                      onChange={(e) => setDecisionComment(e.target.value)}
                      placeholder="Enter approval note or return instructions (e.g. 'Please attach medical certificate' or 'Adjust dates')..."
                      rows={2}
                      className="text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deciding}
                      onClick={() => void handleStageDecision("SEND_BACK")}
                      className="cursor-pointer gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-50"
                    >
                      <RotateCcw className="size-3.5" />
                      Return for Revision
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deciding}
                      onClick={() => void handleStageDecision("REJECT")}
                      className="cursor-pointer gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50"
                    >
                      <X className="size-3.5" />
                      Reject
                    </Button>
                    <Button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleStageDecision("APPROVE")}
                      className="cursor-pointer gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Check className="size-3.5" />
                      {selectedRequest.currentStage === 3
                        ? "Final Approve (HR)"
                        : `Approve Stage ${selectedRequest.currentStage} (${selectedRequest.currentStageLabel})`}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-slate-600">
                  <span>
                    {selectedRequest.requestStatus === "WITH_APPROVER"
                      ? `Currently awaiting Stage ${selectedRequest.currentStage} (${selectedRequest.currentStageLabel}) approval.`
                      : `Status: ${selectedRequest.effectiveStatusLabel || selectedRequest.requestStatus}`}
                  </span>
                  {selectedRequest.isOwnRequest &&
                    ["WITH_APPROVER", "PENDING_APPROVAL"].includes(
                      selectedRequest.requestStatus.toUpperCase()
                    ) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={deciding}
                        onClick={() =>
                          void handleEmployeeWithdraw(selectedRequest)
                        }
                        className="cursor-pointer gap-1 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                        Withdraw Request
                      </Button>
                    )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
