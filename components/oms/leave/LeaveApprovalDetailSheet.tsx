"use client";

import * as React from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Paperclip,
  RotateCcw,
  Trash2,
  User,
  X,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  LeaveApprovalStageItem,
  LeaveRequestItem,
} from "@/lib/api/leave-management";

export function displayLeaveDate(value?: string | null) {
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

export function getLeaveStatusBadgeClasses(status: string) {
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

export function getLeaveStatusDotClass(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "APPROVED" || s === "COMPLETED") return "bg-emerald-500";
  if (s === "SENT_BACK" || s === "RETURNED") return "bg-amber-500";
  if (s === "REJECTED" || s === "CANCELLED" || s === "WITHDRAWN") {
    return "bg-rose-500";
  }
  return "bg-blue-500";
}

export function resolveApprovalStages(
  stages?: LeaveApprovalStageItem[]
): LeaveApprovalStageItem[] {
  if (stages && stages.length > 0) return stages;
  return [
    {
      stage: 1,
      stepKey: "SECTION_HEAD",
      roleLabel: "Section Head",
      approverName: "Section Head",
      status: "PENDING",
    },
    {
      stage: 2,
      stepKey: "DEPT_HEAD",
      roleLabel: "Department Head",
      approverName: "Department Head",
      status: "NOT_STARTED",
    },
    {
      stage: 3,
      stepKey: "HR",
      roleLabel: "HR",
      approverName: "HR",
      status: "NOT_STARTED",
    },
  ];
}

export function StageProgressPipeline({
  stages,
}: {
  stages?: LeaveApprovalStageItem[];
}) {
  const list = resolveApprovalStages(stages);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Approval Flow: Section Head → Department Head → HR
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {list.map((st) => {
          const isApproved = st.status === "APPROVED";
          const isPending = st.status === "PENDING";
          const isSentBack = st.status === "SENT_BACK";
          const isRejected = st.status === "REJECTED";

          return (
            <div
              key={st.stage}
              className={`flex flex-col justify-between rounded-lg border p-3 text-xs transition-colors ${
                isApproved
                  ? "border-emerald-200 bg-emerald-50/70"
                  : isPending
                    ? "border-blue-300 bg-blue-50/80 ring-1 ring-blue-200"
                    : isSentBack
                      ? "border-amber-200 bg-amber-50/70"
                      : isRejected
                        ? "border-rose-200 bg-rose-50/70"
                        : "border-slate-200 bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-bold text-slate-900">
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
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      Not Started
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-700">
                  {st.approverName}
                </p>
              </div>

              {(st.remarks || st.decidedAt) && (
                <div className="mt-2 border-t border-slate-200/70 pt-1.5">
                  {st.remarks && (
                    <p className="line-clamp-2 text-[11px] italic text-slate-600">
                      &ldquo;{st.remarks}&rdquo;
                    </p>
                  )}
                  {st.decidedAt && (
                    <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                      {displayLeaveDate(st.decidedAt)}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface LeaveApprovalDetailSheetProps {
  request: LeaveRequestItem | null;
  detailLoading?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  decisionComment: string;
  onDecisionCommentChange: (value: string) => void;
  deciding: boolean;
  onDecision: (action: "APPROVE" | "SEND_BACK" | "REJECT") => void;
  onWithdraw: (req: LeaveRequestItem) => void;
}

export function LeaveApprovalDetailSheet({
  request,
  detailLoading = false,
  open,
  onOpenChange,
  decisionComment,
  onDecisionCommentChange,
  deciding,
  onDecision,
  onWithdraw,
}: LeaveApprovalDetailSheetProps) {
  const isPendingOwnRequest =
    Boolean(request?.isOwnRequest) &&
    ["WITH_APPROVER", "PENDING_APPROVAL"].includes(
      (request?.requestStatus || "").toUpperCase()
    );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 bg-white p-0 sm:max-w-xl lg:max-w-2xl"
      >
        <SheetHeader className="border-b border-slate-200 bg-slate-50/80 px-6 py-5 pr-14">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#252d55]">
              {request?.requestNumber || "—"}
            </span>
            {request && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${getLeaveStatusBadgeClasses(
                  request.requestStatus
                )}`}
              >
                <span
                  className={`size-1.5 rounded-full ${getLeaveStatusDotClass(
                    request.requestStatus
                  )}`}
                />
                {request.effectiveStatusLabel || request.requestStatus}
              </span>
            )}
          </div>
          <SheetTitle className="mt-1.5 text-lg font-bold text-[#252d55]">
            {request?.leaveTypeName || "Leave Request"}
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed text-slate-600">
            {request?.canCurrentUserDecide
              ? `Stage ${request.currentStage} (${request.currentStageLabel}) Decision Panel. Balance updates only on final HR approval.`
              : "Complete leave request details and 3-stage approval progress (Section Head → Department Head → HR)."}
          </SheetDescription>
        </SheetHeader>

        {request && (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
              {detailLoading && (
                <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-blue-700">
                  <Clock className="size-3.5 animate-spin" />
                  Loading latest approval history and day breakdown...
                </div>
              )}

              {/* KEY SUMMARY METRICS */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <User className="size-3.5" />
                    Employee
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {request.employeeName ||
                      request.employeeCode ||
                      "Employee"}
                  </p>
                  {request.employeeCode && request.employeeName && (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {request.employeeCode}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <Calendar className="size-3.5" />
                    Leave Period
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {displayLeaveDate(request.startDate)}
                  </p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    to {displayLeaveDate(request.endDate)}
                    {request.startTime && request.endTime
                      ? ` (${request.startTime}–${request.endTime})`
                      : ""}
                  </p>
                </div>

                <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:col-span-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <Clock className="size-3.5" />
                    Working Duration
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#252d55] tabular-nums">
                    {request.requestedUnits}{" "}
                    {request.entitlementUnit.toLowerCase()}
                  </p>
                  {request.submittedDate && (
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Submitted {displayLeaveDate(request.submittedDate)}
                    </p>
                  )}
                </div>
              </div>

              {/* LEAVE BALANCE SNAPSHOT (IF AVAILABLE) */}
              {(request.availableBalance !== undefined ||
                request.remainingBalance !== undefined ||
                request.usedBalance !== undefined) && (
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
                  <div>
                    <span className="text-[11px] text-slate-500">
                      Available Balance
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {request.availableBalance ?? "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">
                      Used Balance
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {request.usedBalance ?? "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">
                      Remaining
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
                      {request.remainingBalance ?? "—"}
                    </p>
                  </div>
                </div>
              )}

              {/* REASON */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Reason for Leave
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {request.reason || "No reason provided."}
                </p>
              </div>

              {/* RETURN FEEDBACK */}
              {request.returnFeedback?.comment && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Returned for Revision
                  </p>
                  <p className="mt-1 text-sm leading-relaxed">
                    {request.returnFeedback.comment}
                  </p>
                  {(request.returnFeedback.returnedBy ||
                    request.returnFeedback.returnedAt) && (
                    <p className="mt-1.5 text-[11px] text-amber-700">
                      {request.returnFeedback.returnedBy
                        ? `By ${request.returnFeedback.returnedBy}`
                        : ""}
                      {request.returnFeedback.returnedAt
                        ? ` · ${displayLeaveDate(request.returnFeedback.returnedAt)}`
                        : ""}
                    </p>
                  )}
                </div>
              )}

              {/* ATTACHMENT */}
              {request.attachment && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                      <Paperclip className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {request.attachment.originalName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {request.attachment.sizeFormatted}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/api/leave/documents/${encodeURIComponent(request.employeeId)}/${encodeURIComponent(request.attachment.fileName)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    <FileText className="size-3.5" />
                    View Document
                  </a>
                </div>
              )}

              {/* 3-STAGE PIPELINE */}
              <StageProgressPipeline stages={request.approvalStages} />

              {/* DAY-BY-DAY BREAKDOWN */}
              {request.days && request.days.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Day-by-Day Breakdown ({request.days.length}{" "}
                    {request.days.length === 1 ? "day" : "days"})
                  </p>
                  <div className="divide-y divide-slate-100">
                    {request.days.map((d) => (
                      <div
                        key={d.leaveRequestDayId}
                        className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800 tabular-nums">
                            {displayLeaveDate(d.leaveDate)}
                          </span>
                          {d.isPublicHoliday ? (
                            <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-medium text-purple-700">
                              Public Holiday
                            </span>
                          ) : d.isWorkingDay ? (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                              Working Day
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                              Non-Working
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-slate-700 tabular-nums">
                          {d.chargeableUnits}{" "}
                          {request.entitlementUnit.toLowerCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* APPROVAL HISTORY LOG */}
              {request.approvalHistory && request.approvalHistory.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Approval Audit Trail
                  </p>
                  <div className="space-y-3">
                    {request.approvalHistory.map((h) => (
                      <div
                        key={h.approvalHistoryId}
                        className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900">
                              {h.stepNumber > 0
                                ? `Stage ${h.stepNumber} (${h.approverRoleCode})`
                                : "Submitted"}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-700">
                              {h.approverName || h.approverRoleCode}
                            </span>
                          </div>
                          {h.remarks && (
                            <p className="mt-1 text-xs italic text-slate-600">
                              &ldquo;{h.remarks}&rdquo;
                            </p>
                          )}
                        </div>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 tabular-nums">
                          {displayLeaveDate(h.actionDate)} · {h.actionCode}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* STICKY FOOTER FOR DECISION CONTROLS OR STATUS ACTIONS */}
            <SheetFooter className="border-t border-slate-200 bg-slate-50/90 px-6 py-4">
              {request.canCurrentUserDecide ? (
                <div className="w-full space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="leave-decision-comment"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Reviewer Comment{" "}
                      <span className="font-normal text-slate-500">
                        (Required for Return or Reject, min 3 characters)
                      </span>
                    </label>
                    <Textarea
                      id="leave-decision-comment"
                      value={decisionComment}
                      onChange={(e) => onDecisionCommentChange(e.target.value)}
                      placeholder="Enter approval note or return instructions (e.g. 'Please attach medical certificate' or 'Adjust dates')..."
                      rows={2}
                      className="bg-white text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deciding}
                      onClick={() => onDecision("SEND_BACK")}
                      className="cursor-pointer gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-50"
                    >
                      <RotateCcw className="size-3.5" />
                      Return for Revision
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deciding}
                      onClick={() => onDecision("REJECT")}
                      className="cursor-pointer gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50"
                    >
                      <X className="size-3.5" />
                      Reject
                    </Button>
                    <Button
                      type="button"
                      disabled={deciding}
                      onClick={() => onDecision("APPROVE")}
                      className="cursor-pointer gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Check className="size-3.5" />
                      {request.currentStage === 3
                        ? "Final Approve (HR)"
                        : `Approve Stage ${request.currentStage} (${request.currentStageLabel})`}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex w-full flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-600">
                    {request.requestStatus === "WITH_APPROVER"
                      ? `Currently awaiting Stage ${request.currentStage} (${request.currentStageLabel}) approval.`
                      : `Status: ${request.effectiveStatusLabel || request.requestStatus}`}
                  </span>
                  <div className="flex items-center gap-2">
                    {isPendingOwnRequest && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={deciding}
                        onClick={() => onWithdraw(request)}
                        className="cursor-pointer gap-1 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                        Withdraw Request
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      className="cursor-pointer text-xs"
                    >
                      Close
                    </Button>
                  </div>
                </div>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
