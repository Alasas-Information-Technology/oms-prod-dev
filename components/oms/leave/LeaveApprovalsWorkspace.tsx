"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  PanelRightOpen,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  decideLeaveRequest,
  getLeaveFormContext,
  getLeaveRequestById,
  getLeaveRequests,
  withdrawLeaveRequest,
  type LeaveApprovalStageItem,
  type LeaveRequestItem,
} from "@/lib/api/leave-management";

import {
  displayLeaveDate,
  getLeaveStatusBadgeClasses,
  getLeaveStatusDotClass,
  LeaveApprovalDetailSheet,
  resolveApprovalStages,
} from "./LeaveApprovalDetailSheet";

type View = "pending" | "decided" | "requested" | "all_requests";
type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "RETURNED" | "REJECTED";

const approverViews: Array<{ key: View; label: string }> = [
  { key: "pending", label: "Needs My Action" },
  { key: "decided", label: "My Decisions" },
  { key: "requested", label: "Raised by Me" },
  { key: "all_requests", label: "All Leave Requests" },
];

const statusFilters: Array<{ key: StatusFilter; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "RETURNED", label: "Returned" },
  { key: "REJECTED", label: "Rejected / Withdrawn" },
];

function matchesStatusFilter(status: string, filter: StatusFilter): boolean {
  if (filter === "ALL") return true;
  const s = (status || "").toUpperCase();
  if (filter === "APPROVED") return s === "APPROVED" || s === "COMPLETED";
  if (filter === "RETURNED") return s === "SENT_BACK" || s === "RETURNED";
  if (filter === "REJECTED") {
    return s === "REJECTED" || s === "CANCELLED" || s === "WITHDRAWN";
  }
  return (
    s === "WITH_APPROVER" ||
    s === "PENDING_APPROVAL" ||
    s === "PENDING" ||
    s === "SUBMITTED"
  );
}

function getInitials(name?: string | null): string {
  if (!name) return "EM";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function CompactStageTracker({
  stages,
}: {
  stages?: LeaveApprovalStageItem[];
}) {
  const list = resolveApprovalStages(stages);
  const shortLabels = ["SH", "DH", "HR"];

  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label="3-stage approval progress"
    >
      {list.map((st, idx) => {
        const isApproved = st.status === "APPROVED";
        const isPending = st.status === "PENDING";
        const isSentBack = st.status === "SENT_BACK";
        const isRejected = st.status === "REJECTED";
        const short = shortLabels[idx] ?? `S${st.stage}`;

        const pillClass = isApproved
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : isPending
            ? "border-blue-300 bg-blue-50 text-blue-700 ring-1 ring-blue-200/70"
            : isSentBack
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : isRejected
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-slate-200 bg-slate-50 text-slate-400";

        return (
          <React.Fragment key={st.stage}>
            <span
              title={`${st.stage}. ${st.roleLabel} (${st.approverName}): ${st.status}`}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${pillClass}`}
            >
              {isApproved ? (
                <CheckCircle2 className="size-3" />
              ) : isPending ? (
                <Clock className="size-3" />
              ) : isSentBack ? (
                <RotateCcw className="size-3" />
              ) : isRejected ? (
                <XCircle className="size-3" />
              ) : (
                <span className="size-1.5 rounded-full bg-slate-300" />
              )}
              {short}
            </span>
            {idx < list.length - 1 && (
              <span className="text-[10px] text-slate-300" aria-hidden="true">
                →
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export function LeaveApprovalsWorkspace({ mine = false }: { mine?: boolean }) {
  const [view, setView] = React.useState<View>("pending");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");

  const [allRequests, setAllRequests] = React.useState<LeaveRequestItem[]>([]);
  const [isApprover, setIsApprover] = React.useState<boolean>(false);
  const [viewerRoleLabel, setViewerRoleLabel] =
    React.useState<string>("Employee");

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [revision, setRevision] = React.useState(0);

  // Selected Leave Request item for Right-Side Detail & Decision Slider
  const [selectedRequest, setSelectedRequest] =
    React.useState<LeaveRequestItem | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [decisionComment, setDecisionComment] = React.useState("");
  const [deciding, setDeciding] = React.useState(false);

  React.useEffect(() => {
    let alive = true;


    const loadData = async () => {
      try {
        const [ctxRes, reqList] = await Promise.all([
          getLeaveFormContext().catch(() => null),
          getLeaveRequests(mine ? { scope: "mine" } : undefined),
        ]);

        if (!alive) return;

        const viewerFromCtx = ctxRes?.viewer;
        const firstReq = reqList[0];

        const resolvedIsApprover =
          viewerFromCtx?.isApprover ?? firstReq?.viewerIsApprover ?? false;
        const resolvedRoleLabel =
          viewerFromCtx?.roleLabel ?? firstReq?.viewerRoleLabel ?? "Employee";
        setIsApprover(!mine && Boolean(resolvedIsApprover));
        setViewerRoleLabel(resolvedRoleLabel);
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
  }, [revision, mine]);

  const roleFilteredRequests = React.useMemo(() => {
    if (!isApprover) {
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

  const visibleRequests = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleFilteredRequests.filter((req) => {
      if (!matchesStatusFilter(req.requestStatus, statusFilter)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        req.requestNumber,
        req.employeeName,
        req.employeeCode,
        req.leaveTypeName,
        req.reason,
        req.effectiveStatusLabel,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [roleFilteredRequests, searchQuery, statusFilter]);

  async function openLeaveRequestDetail(item: LeaveRequestItem) {
    setDecisionComment("");
    setSelectedRequest(item);
    setDetailLoading(true);
    try {
      const full = await getLeaveRequestById(item.leaveRequestId);
      setSelectedRequest(full);
    } catch {
      // Keep summary item if full detail fetch fails
    } finally {
      setDetailLoading(false);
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
      setLoading(true);
      setError("");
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
      setLoading(true);
      setError("");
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
      {!mine && <PageBarBreadcrumbs
        crumbs={[
          { label: "Leave", href: "/app/me/leave" },
          {
            label: isApprover ? "Leave Approval" : "My Requested Leaves",
            isCurrent: true,
          },
        ]}
      />}

      <div className="w-full space-y-6 px-4 py-6 sm:px-6">
        <header className="space-y-2">
          {!mine && <Link
            href="/app/me/leave"
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="size-4" />
            Back to Apply for Leave
          </Link>}

          <div
            className={`flex flex-wrap items-center justify-between gap-4 ${
              isApprover ? "border-b border-[#e2e5ea]" : ""
            }`}
          >
            {mine ? <h2 className="text-xl font-semibold">My requests</h2> : <h1 className="flex items-center gap-3 pb-2 text-2xl font-bold text-[#252d55]">
              <ClipboardCheck className="size-7" />
              {isApprover ? "Leave Approval" : "My Leave Requests"}
            </h1>}

            {isApprover && (
              <Tabs
                value={view}
                onValueChange={(value) => setView(value as View)}
                className="min-w-0 max-w-full gap-0"
              >
                <TabsList
                  aria-label="Leave approval views"
                  className="h-auto min-w-0 max-w-full justify-start gap-4 overflow-x-auto border-0 bg-transparent p-0 shadow-none sm:gap-6"
                >
                  {approverViews.map((item) => (
                    <TabsTrigger
                      key={item.key}
                      value={item.key}
                      className="min-h-11 shrink-0 cursor-pointer gap-2 rounded-none border-0 bg-transparent px-1.5 py-2.5 text-sm font-medium text-[#526071] shadow-none hover:text-[#25364b] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#25364b] data-[state=active]:shadow-none data-[state=active]:after:bg-[#78afbf]"
                    >
                      {item.label}
                      {item.key === "pending" && pendingActionCount > 0 && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 tabular-nums">
                          {pendingActionCount}
                        </span>
                      )}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            )}
          </div>
        </header>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* TABLE TOOLBAR */}
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5">
            {isApprover && (
              <div>
                <h2 className="text-base font-semibold text-[#252d55]">
                  {approverViews.find((item) => item.key === view)?.label}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {view === "pending"
                    ? `Leave requests currently awaiting your Stage (${viewerRoleLabel}) approval decision.`
                    : "Leave requests tracked through Section Head → Department Head → HR."}
                </p>
              </div>
            )}

            {/* SEARCH & STATUS FILTER BAR */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by ID, employee, leave type..."
                  aria-label="Search leave requests"
                  className="h-9 bg-white pl-9 pr-8 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {statusFilters.map((sf) => (
                  <button
                    key={sf.key}
                    type="button"
                    onClick={() => setStatusFilter(sf.key)}
                    className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      statusFilter === sf.key
                        ? "bg-[#252d55] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500"
            >
              <RefreshCw className="size-4 animate-spin" />
              Loading leave records...
            </div>
          )}

          {!loading && error && (
            <div role="alert" className="p-6 text-sm text-rose-600">
              {error}
            </div>
          )}

          {!loading && !error && visibleRequests.length === 0 && (
            <div className="px-6 py-14 text-center">
              <ClipboardCheck className="mx-auto size-10 text-slate-400" />
              <h3 className="mt-4 font-semibold text-slate-800">
                {searchQuery || statusFilter !== "ALL"
                  ? "No matching leave requests"
                  : isApprover && view === "pending"
                    ? `No leave requests waiting at your stage (${viewerRoleLabel})`
                    : "No leave requests found"}
              </h3>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">
                {searchQuery || statusFilter !== "ALL"
                  ? "Try clearing your search or status filter to view more records."
                  : isApprover && view === "pending"
                    ? "All leave requests at your approval stage have been processed, or they are currently at another stage in the Section Head → Department Head → HR flow."
                    : "Submit a new leave request from the Apply for Leave page to track it here."}
              </p>
            </div>
          )}

          {!loading && !error && visibleRequests.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                  <TableHead>Request #</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Leave Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Approval Flow</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRequests.map((req) => {
                  const canDecide = !mine && Boolean(req.canCurrentUserDecide);
                  const isPendingStatus = [
                    "WITH_APPROVER",
                    "PENDING_APPROVAL",
                  ].includes(req.requestStatus.toUpperCase());
                  const employeeLabel =
                    req.employeeName || req.employeeCode || "Employee";
                  const isSelected =
                    selectedRequest?.leaveRequestId === req.leaveRequestId;

                  return (
                    <TableRow
                      key={req.leaveRequestId}
                      data-state={isSelected ? "selected" : undefined}
                      onClick={() => void openLeaveRequestDetail(req)}
                      className="cursor-pointer transition-colors duration-150 hover:bg-slate-50/90"
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-mono text-xs font-bold text-[#252d55]">
                            {req.requestNumber}
                          </span>
                          {req.submittedDate && (
                            <span className="text-[11px] text-slate-500 tabular-nums">
                              {displayLeaveDate(req.submittedDate)}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-bold text-[#252d55] ring-1 ring-indigo-200/70">
                            {getInitials(employeeLabel)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {employeeLabel}
                            </p>
                            {req.employeeCode && req.employeeName && (
                              <p className="font-mono text-[11px] text-slate-500">
                                {req.employeeCode}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-800">
                            {req.leaveTypeName || "Leave"}
                          </span>
                          {req.attachment && (
                            <span
                              title={`Attachment: ${req.attachment.originalName}`}
                              className="inline-flex items-center text-blue-600"
                            >
                              <Paperclip className="size-3.5" />
                            </span>
                          )}
                        </div>
                        {req.reason && (
                          <p className="max-w-[200px] truncate text-[11px] text-slate-500">
                            {req.reason}
                          </p>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="text-xs font-medium text-slate-800 tabular-nums">
                          {displayLeaveDate(req.startDate)}
                          {req.endDate && req.endDate !== req.startDate
                            ? ` → ${displayLeaveDate(req.endDate)}`
                            : ""}
                        </div>
                        {req.startTime && req.endTime && (
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {req.startTime} – {req.endTime}
                          </p>
                        )}
                      </TableCell>

                      <TableCell>
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800 tabular-nums">
                          {req.requestedUnits}{" "}
                          {req.entitlementUnit.toLowerCase()}
                        </span>
                      </TableCell>

                      <TableCell>
                        <CompactStageTracker stages={req.approvalStages} />
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${getLeaveStatusBadgeClasses(
                            req.requestStatus
                          )}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${getLeaveStatusDotClass(
                              req.requestStatus
                            )}`}
                          />
                          {req.effectiveStatusLabel || req.requestStatus}
                        </span>
                      </TableCell>

                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-2">
                          {!isApprover &&
                            req.isOwnRequest &&
                            isPendingStatus && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={deciding}
                                onClick={() =>
                                  void handleEmployeeWithdraw(req)
                                }
                                className="cursor-pointer gap-1 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                              >
                                <Trash2 className="size-3.5" />
                                Withdraw
                              </Button>
                            )}

                          {canDecide ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void openLeaveRequestDetail(req)}
                              className="cursor-pointer gap-1.5 bg-[#252d55] text-xs text-white hover:bg-[#1b2244]"
                            >
                              Review & Decide
                              <ArrowRight className="size-3.5" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void openLeaveRequestDetail(req)}
                              className="cursor-pointer gap-1.5 border-slate-200 text-xs text-slate-700 hover:bg-slate-100"
                            >
                              <PanelRightOpen className="size-3.5" />
                              View Details
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </section>
      </div>

      {/* RIGHT-SIDE SLIDER POP-UP FOR LEAVE REQUEST DETAILS & STAGE DECISION */}
      <LeaveApprovalDetailSheet
        request={selectedRequest}
        detailLoading={detailLoading}
        open={selectedRequest !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRequest(null);
        }}
        decisionComment={decisionComment}
        onDecisionCommentChange={setDecisionComment}
        deciding={deciding}
        onDecision={(action) => void handleStageDecision(action)}
        onWithdraw={(req) => void handleEmployeeWithdraw(req)}
      />
    </div>
  );
}
