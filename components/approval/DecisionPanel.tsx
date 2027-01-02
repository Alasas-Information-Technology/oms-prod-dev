"use client";

import { ProfileChanges } from "@/components/request-flow/ProfilePreset";
import { RequestVendorNames } from "@/components/request-flow/RequestVendors";
import type { RequestVendorSummary } from "@/lib/request-flow/vendors";
import { FlexisAdviceSection } from "@/components/request-flow/FlexisAdviceSection";
import { ScoringWeights } from "@/components/request-flow/ScoringWeights";
import React, { useState, useEffect } from "react";
import { CheckCircle2, XCircle, Undo2, MessageSquare, AlertTriangle, Loader2, Search, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MyTaskInfo, DecisionAction, ApprovalSummary } from "@/lib/approval/types";
import { submitDecision, submitBulkDecision, TaskConflictError } from "@/lib/approval/api";
import { emitFestivalApproveBurst } from "@/lib/festival/types";
import { getFinanceOptions, getRequestPage, readApiError, submitFinanceApproval } from "@/lib/request-flow/api";
import { formatFilsToAed, parseAedToFils } from "@/lib/request-flow/budget-cost";
import type { FinanceOptionsResult, FinanceRequesterLine, JobProfileSummary, LineScoring, RequestAdviceMix, RequestPage } from "@/lib/request-flow/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface MultiLineApprovalItem {
  taskId: string;
  lineId?: string;
  title: string;
  subtitle?: string;
  amountMinor?: number;
}

type ApprovalBudgetLine = FinanceRequesterLine & {
  ownerUserId?: string | null;
  ownerName?: string | null;
  reservedMinor?: number | null;
  availableMinor?: number | null;
  state?: string | null;
};

interface DecisionAttributes {
  vendors?: RequestVendorSummary;
  requisitionId?: string;
  roleText?: string;
  scoring?: LineScoring;
  jobProfile?: JobProfileSummary;
  briefText?: string;
  needText?: string;
  jdAdditionalText?: string;
  jdAdditionalTextLabel?: string;
  adviceMix?: RequestAdviceMix | null;
  additionalBudgetReason?: string;
  fundingType?: string;
  requestedAmountMinor?: number;
  budgetShortfallMinor?: number;
  diffFunding?: boolean;
  requesterLines?: FinanceRequesterLine[];
  budgetLines?: ApprovalBudgetLine[];
  grades?: { code: string; name: string; resources: number; salaryMinMinor: number; salaryMaxMinor: number }[];
  route?: { code: string; name: string; fundingClass?: string; costModel?: string; startsIn?: string; commitment?: string };
  advice?: { recommendedRoute?: string; recommendedFit?: number; chosenRoute?: string; chosenFit?: number; isOverruled?: boolean; managerNote?: string };
}

interface DecisionPanelProps {
  requisitionId?: string;
  instanceId?: string;
  myTask: MyTaskInfo;
  multiLines?: MultiLineApprovalItem[];
  summary?: ApprovalSummary & { parent?: { id: string } | null };
  attributes?: Record<string, unknown>;
  currentStepKey?: string;
  stepName?: string;
  decisionSubject?: string;
  currentUserId?: string;
  autoFocusComment?: boolean;
  onDecisionComplete?: () => void;
  onConflictReload?: () => void;
  className?: string;
  variant?: "inline" | "sticky" | "card";
  compact?: boolean;
  financeWorkspace?: boolean;
}

function formatFils(minor?: number | null, currency = "AED"): string {
  if (minor === null || minor === undefined) return "—";
  const whole = Math.floor(minor / 100);
  const remainder = Math.abs(minor % 100);
  return `${currency} ${whole.toLocaleString("en-US")}.${remainder.toString().padStart(2, "0")}`;
}

export function DecisionPanel({
  requisitionId,
  myTask,
  multiLines,
  summary,
  attributes,
  currentStepKey,
  stepName,
  decisionSubject,
  currentUserId,
  autoFocusComment = false,
  onDecisionComplete,
  onConflictReload,
  className,
  variant = "inline",
  compact = false,
  financeWorkspace = false,
}: DecisionPanelProps) {
  const [comment, setComment] = useState("");
  const [selectedAction, setSelectedAction] = useState<DecisionAction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>(() => {
    if (multiLines && multiLines.length > 0) {
      return multiLines.map((m) => m.taskId);
    }
    return [myTask.taskId];
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setSelectedTaskIds(multiLines?.length ? multiLines.map((line) => line.taskId) : [myTask.taskId]), 0);
    return () => window.clearTimeout(timer);
  }, [multiLines, myTask.taskId]);

  const attrs = (attributes || summary?.attributes) as DecisionAttributes | undefined;
  const isBudgetOwnerRole =
    currentStepKey === "BUDGET_OWNER" ||
    Boolean(stepName && stepName.toLowerCase().includes("budget owner"));
  const isFinanceRole =
    currentStepKey === "FINANCE" ||
    Boolean(stepName && stepName.toLowerCase().includes("finance"));

  const targetRequisitionId =
    requisitionId ||
    attrs?.requisitionId ||
    summary?.parent?.id ||
    (typeof window !== "undefined"
      ? window.location.pathname.match(/\/requests\/([^/]+)/)?.[1]
      : undefined);

  const [requestDetails, setRequestDetails] = useState<RequestPage | null>(null);
  const hasRequestContext = Boolean(attrs?.scoring);
  const hasLineText = attrs?.jdAdditionalText !== undefined;
  useEffect(() => {
    if (!hasRequestContext || hasLineText || !targetRequisitionId) return;
    let active = true;
    void getRequestPage(targetRequisitionId).then((page) => {
      if (active) setRequestDetails(page);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [hasRequestContext, hasLineText, targetRequisitionId]);
  const requestContext = requestDetails?.id === targetRequisitionId ? requestDetails : null;
  const mergedText = attrs?.jdAdditionalText ?? requestContext?.jdAdditionalText ?? requestContext?.jd?.additionalText ?? attrs?.needText;
  const mergedTextLabel = attrs?.jdAdditionalTextLabel ?? requestContext?.jdAdditionalTextLabel ??
    requestContext?.jd?.additionalTextLabel ?? "The need and additions to the job description";
  const adviceMix = attrs?.adviceMix ?? requestContext?.adviceMix;

  // Finance Panel state
  const [financeOptions, setFinanceOptions] = useState<FinanceOptionsResult | null>(null);
  const [financeLoading, setFinanceLoading] = useState(false);
  const [financeError, setFinanceError] = useState<string | null>(null);
  const [assignedLineAmounts, setAssignedLineAmounts] = useState<Record<string, number>>({});
  const [lineSearch, setLineSearch] = useState("");

  useEffect(() => {
    if (!isFinanceRole || !targetRequisitionId) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setFinanceLoading(true);
      setFinanceError(null);
      void getFinanceOptions(targetRequisitionId)
        .then((result) => { if (active) setFinanceOptions(result); })
        .catch((error: unknown) => {
          if (active) setFinanceError(readApiError(error).message ?? "Failed to load finance options");
        })
        .finally(() => { if (active) setFinanceLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [isFinanceRole, targetRequisitionId]);

  const shortfallMinor =
    financeOptions?.shortfallMinor ?? attrs?.budgetShortfallMinor ?? 0;
  const requesterReason =
    financeOptions?.reason || attrs?.additionalBudgetReason || "";
  const requesterLines =
    financeOptions?.requesterLines || attrs?.requesterLines || attrs?.budgetLines || [];
  const offeredLines = financeOptions?.lines;

  const filteredOfferedLines = React.useMemo(() => {
    if (!offeredLines || !lineSearch.trim()) return offeredLines ?? [];
    const q = lineSearch.toLowerCase();
    return offeredLines.filter(
      (l) => l.code.toLowerCase().includes(q) || l.name.toLowerCase().includes(q),
    );
  }, [offeredLines, lineSearch]);

  const totalAssignedFils = React.useMemo(() => {
    return Object.values(assignedLineAmounts).reduce((a, b) => a + b, 0);
  }, [assignedLineAmounts]);

  const allocationPercent = shortfallMinor > 0 ? Math.max(0, Math.min(100, totalAssignedFils / shortfallMinor * 100)) : 0;
  const canFinanceApprove = React.useMemo(() => {
    if (totalAssignedFils !== shortfallMinor || shortfallMinor <= 0) return false;
    const entries = Object.entries(assignedLineAmounts).filter(([, amt]) => amt > 0);
    if (entries.length === 0) return false;
    return entries.every(([id, amt]) => {
      const line = offeredLines?.find((l) => l.budgetLineId === id);
      return line && amt > 0 && amt <= line.availableMinor;
    });
  }, [totalAssignedFils, shortfallMinor, assignedLineAmounts, offeredLines]);

  const allowedActions = myTask.allowedActions || ["APPROVE", "REJECT", "SEND_BACK"];
  const commentRequiredActions = myTask.commentRequired || ["REJECT", "SEND_BACK"];

  const handleFinanceApprove = async () => {
    if (isSubmitting || !allowedActions.includes("APPROVE")) return;
    if (commentRequiredActions.includes("APPROVE") && !comment.trim()) {
      setCommentError("Add a comment before approving.");
      return;
    }
    setCommentError(null);
    if (!targetRequisitionId) {
      toast.error("Requisition ID not found for finance approval.");
      return;
    }
    if (!canFinanceApprove) {
      toast.error(
        "Assigned line amounts must add up exactly to the shortfall and none may exceed its available budget.",
      );
      return;
    }
    setIsSubmitting(true);
    const toastId = toast.loading("Saving finance allocation…");
    try {
      const lines = Object.entries(assignedLineAmounts)
        .filter(([, amt]) => amt > 0)
        .map(([budgetLineId, amountMinor]) => ({ budgetLineId, amountMinor }));

      await submitFinanceApproval(targetRequisitionId, {
        taskId: myTask?.taskId || "",
        lines,
        comment: comment.trim() || undefined,
      });

      toast.success("Finance allocation approved.", { id: toastId });
      emitFestivalApproveBurst();
      onDecisionComplete?.();
    } catch (error) {
      const details = readApiError(error);
      toast.error(details.message ?? "Failed to submit finance approval.", { id: toastId });
      if (details.status === 409) onConflictReload?.();
    } finally {
      setIsSubmitting(false);
    }
  };

  const isProcurementOrTechOrPeople =
    ["PEOPLE_TEAM", "PROCUREMENT", "TECHNOLOGY"].includes(currentStepKey || "") ||
    Boolean(
      stepName &&
      ["people", "hr", "procurement", "technology"].some((s) =>
        stepName.toLowerCase().includes(s),
      ),
    );

  const sortedBudgetLines = (() => {
    if (!attrs?.budgetLines || !Array.isArray(attrs.budgetLines)) return [];
    if (!isBudgetOwnerRole || !currentUserId) return attrs.budgetLines;
    return [...attrs.budgetLines].sort((a, b) => {
      if (a.ownerUserId === currentUserId) return -1;
      if (b.ownerUserId === currentUserId) return 1;
      return 0;
    });
  })();

  useEffect(() => {
    if (autoFocusComment) {
      const el = document.getElementById("approval-comment-textarea");
      if (el) {
        (el as HTMLElement).focus();
      }
    }
  }, [autoFocusComment]);

  const handleActionClick = (action: DecisionAction) => {
    setCommentError(null);
    setSelectedAction(action);

    if (action === "REJECT") {
      setRejectConfirmOpen(true);
      return;
    }

    // If comment is required and empty, highlight comment box
    if (commentRequiredActions.includes(action) && !comment.trim()) {
      setCommentError(`A comment is required when choosing "${action}".`);
      return;
    }

    executeDecision(action);
  };

  const executeDecision = async (action: DecisionAction) => {
    if (isSubmitting || !allowedActions.includes(action)) return;
    if (commentRequiredActions.includes(action) && !comment.trim()) {
      setCommentError(`A justification comment is required for this action.`);
      return;
    }

    setIsSubmitting(true);
    setCommentError(null);
    const progress = {
      APPROVE: "Saving approval…",
      REJECT: "Saving decline…",
      SEND_BACK: "Sending back for revision…",
    } as const;
    const toastId = toast.loading(
      action in progress ? progress[action as keyof typeof progress] : "Saving action…",
    );

    try {
      if (action === "APPROVE" && (selectedTaskIds.length > 1 || selectedTaskIds[0] !== myTask.taskId)) {
        const res = await submitBulkDecision({
          taskIds: selectedTaskIds,
          action: "APPROVE",
          comment: comment.trim() || undefined,
        });

        const succeeded = res.results.filter((result) => result.status === "OK").length;
        const outcome = `${succeeded} of ${selectedTaskIds.length} approvals saved.`;
        if (succeeded !== selectedTaskIds.length) {
          toast.error(outcome, { id: toastId });
        } else {
          toast.success(outcome, { id: toastId });
          emitFestivalApproveBurst();
        }
      } else {
        await submitDecision(myTask.taskId, {
          action,
          comment: comment.trim() || null,
          expectedVersion: myTask.version,
        });

        toast.success(
          action === "APPROVE"
            ? "Successfully approved!"
            : action === "REJECT"
              ? "Request declined."
              : action === "SEND_BACK"
                ? "Sent back for revision."
                : action === "COMMENT" ? "Comment saved." : "Decision saved.",
          { id: toastId },
        );
        if (action === "APPROVE") emitFestivalApproveBurst();
      }

      setComment("");
      setSelectedAction(null);
      setRejectConfirmOpen(false);
      onDecisionComplete?.();
    } catch (error) {
      const details = readApiError(error);
      if (error instanceof TaskConflictError || details.status === 409) {
        toast.error("Task changed: another approver or event updated this task. Reloading the request…", { id: toastId });
        onConflictReload?.();
      } else {
        const errorMsg = details.message ?? (error instanceof Error ? error.message : "Failed to submit decision.");
        toast.error(errorMsg, { id: toastId });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isMultiLine = multiLines && multiLines.length > 1;

  return (
    <>
      <div
        className={cn(
          "bg-card text-card-foreground border border-border rounded-lg p-4 sm:p-5 shadow-sm space-y-4",
          variant === "sticky" &&
          "sticky bottom-4 z-20 shadow-xl border-primary/20 bg-background/95 backdrop-blur-md",
          className,
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h2 className="text-base font-semibold text-foreground tracking-tight">
              {financeWorkspace ? "Finance budget allocation" : compact ? "Your decision" : "Reviewer Decision Panel"}
            </h2>
            {decisionSubject && <p className="mt-1 break-words text-sm font-medium text-foreground">{decisionSubject}</p>}
            {!compact && <p className="text-xs text-muted-foreground">
              Please review the requisition details and submit your formal mandate decision.
            </p>}
          </div>

          {!compact && <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground w-fit">
            Task Version {myTask.version}
          </span>}
        </div>

        <RequestVendorNames vendors={summary?.vendors ?? attrs?.vendors} />

        {/* Multi-line selection when multiple lines require decision */}
        {isMultiLine && (
          <div className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Multiple lines require your decision ({multiLines.length} lines)
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedTaskIds.length === multiLines.length) {
                    setSelectedTaskIds([myTask.taskId]);
                  } else {
                    setSelectedTaskIds(multiLines.map((m) => m.taskId));
                  }
                }}
                className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
              >
                {selectedTaskIds.length === multiLines.length ? "Deselect other lines" : "Select all lines"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              {multiLines.map((l) => {
                const isChecked = selectedTaskIds.includes(l.taskId);
                return (
                  <label
                    key={l.taskId}
                    className={cn(
                      "flex items-center gap-2.5 p-2 rounded-md border text-xs cursor-pointer transition-all",
                      isChecked
                        ? "bg-primary/5 border-primary/40 text-foreground font-medium"
                        : "bg-card dark:bg-background border-border/60 text-muted-foreground hover:border-border",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        if (isChecked) {
                          if (selectedTaskIds.length > 1) {
                            setSelectedTaskIds(selectedTaskIds.filter((id) => id !== l.taskId));
                          }
                        } else {
                          setSelectedTaskIds([...selectedTaskIds, l.taskId]);
                        }
                      }}
                      className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                    />
                    <span className="truncate flex-1 font-medium">{l.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {mergedText && (
          <div className="space-y-1 text-sm">
            <h3 className="font-medium">{mergedTextLabel}</h3>
            <p className="whitespace-pre-wrap break-words">{mergedText}</p>
          </div>
        )}
        {/* {adviceMix && <FlexisAdviceSection mix={adviceMix} defaultOpen />} */}
        {attrs?.scoring && (
          <div className="min-w-0 space-y-2">
            {attrs.roleText && <p className="text-sm font-medium">{attrs.roleText}</p>}
            <ProfileChanges profile={attrs.jobProfile} />
            <ScoringWeights scoring={attrs.scoring} />
          </div>
        )}

        {/* Approver Context & Detail Section (FR10 Spec §4, §10, §15.6) */}
        {attrs && (!compact || isFinanceRole) && (
          <div className={cn("space-y-4 text-xs", !financeWorkspace && "rounded-lg border border-border/80 bg-muted/15 p-4")}>
            {/* 1. Request Brief & Need Text */}
            {!compact && <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Request Brief</span>
                {attrs.fundingType && (
                  <span
                    data-testid="decision-funding-details"
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-muted font-medium text-foreground capitalize"
                  >
                    <span>Funding: {String(attrs.fundingType).toLowerCase().replace(/_/g, " ")}</span>
                    <span>·</span>
                    <span>{formatFils(attrs.requestedAmountMinor)}</span>
                  </span>
                )}
              </div>
              <p
                data-testid="decision-brief-text"
                className="text-foreground leading-relaxed bg-background/80 p-3 rounded-md border border-border/60"
              >
                {attrs.briefText || "No brief text provided."}
              </p>
            </div>}

            {/* FINANCE PANEL: rendered only for the FINANCE task of this flow (Spec 16.4) */}
            {isFinanceRole && (
              <div data-testid="finance-panel" className={cn("min-w-0 space-y-4 text-sm", !financeWorkspace && "rounded-xl border border-primary/20 bg-primary/[0.02] p-4")}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                  {!financeWorkspace && (
                    <div className="flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-primary" aria-hidden="true" />
                      <h4 className="font-bold text-sm text-foreground">Finance Budget Allocation</h4>
                    </div>
                  )}
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-sm text-muted-foreground">Shortfall to allocate</span>
                    <span
                      data-testid="finance-shortfall-amount"
                      className="text-lg font-semibold tabular-nums tracking-tight text-foreground"
                    >
                      {formatFilsToAed(shortfallMinor)}
                    </span>
                  </div>
                </div>

                {/* Requester's reason */}
                <div className="space-y-1.5">
                  <span className="font-semibold text-foreground">Requester&apos;s Justification</span>
                  <div
                    data-testid="finance-requester-reason"
                    className="bg-background p-3 rounded-lg border border-border text-foreground leading-relaxed text-xs"
                  >
                    {requesterReason || "No additional justification recorded."}
                  </div>
                </div>

                {/* Requester's lines (read-only) */}
                <div data-testid="finance-requester-lines" className="space-y-2">
                  <span className="font-semibold text-foreground">Requester&apos;s Budget Lines (Read-only)</span>
                  {requesterLines.length === 0 ? (
                    <p className="text-muted-foreground italic text-xs">No lines were allocated by requester (Unbudgeted request).</p>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-border bg-background">
                      <table className="w-full min-w-[38rem] text-left text-xs [overflow-wrap:normal]">
                        <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                          <tr>
                            <th className="py-2 px-3 font-semibold">Line Code</th>
                            <th className="py-2 px-3 font-semibold">Name</th>
                            <th className="py-2 px-3 font-semibold">Type</th>
                            <th className="py-2 px-3 font-semibold text-right">Allocated Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {requesterLines.map((l) => (
                            <tr key={l.budgetLineId} className="hover:bg-muted/20">
                              <td className="py-2 px-3 font-mono font-medium text-foreground">{l.code}</td>
                              <td className="py-2 px-3 text-muted-foreground">{l.name}</td>
                              <td className="py-2 px-3 text-muted-foreground">{l.expenseType}</td>
                              <td className="py-2 px-3 text-right font-mono font-semibold text-foreground">
                                {formatFilsToAed(l.allocatedMinor)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Offered lines picker */}
                <div className="space-y-2.5 pt-2 border-t border-border/60">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">Choose budget lines</span>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                      <Input
                        data-testid="finance-line-search"
                        aria-label="Search finance budget lines"
                        placeholder="Search by code or name..."
                        value={lineSearch}
                        onChange={(e) => setLineSearch(e.target.value)}
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                  </div>

                  {financeLoading && !financeOptions ? (
                    <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Loading eligible finance lines...</div>
                  ) : financeError ? (
                    <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-xs">{financeError}</div>
                  ) : filteredOfferedLines.length === 0 ? (
                    <div className="p-4 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                      No eligible budget lines match the search criteria.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-border bg-background">
                      <table className="w-full min-w-[38rem] text-left text-xs [overflow-wrap:normal]">
                        <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                          <tr>
                            <th className="py-2 px-3 w-10 text-center">Pick</th>
                            <th className="py-2 px-3 font-semibold">Line Code & Name</th>
                            <th className="py-2 px-3 font-semibold">Type</th>
                            <th className="py-2 px-3 font-semibold">Owner</th>
                            <th className="py-2 px-3 font-semibold text-right">Available Budget</th>
                            <th className="py-2 px-3 font-semibold text-right w-44">Allocated (AED)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {filteredOfferedLines.map((line) => {
                            const isPicked = assignedLineAmounts[line.budgetLineId] !== undefined;
                            const currentAmtFils = assignedLineAmounts[line.budgetLineId] ?? 0;
                            const isOverAvailable = currentAmtFils > line.availableMinor;

                            return (
                              <tr
                                key={line.budgetLineId}
                                data-testid={`finance-offered-line-${line.code}`}
                                className={cn("motion-safe:transition-colors hover:bg-muted/30 focus-within:bg-primary/10", isPicked && "bg-primary/[0.07]")}
                              >
                                <td className="py-2 px-3 text-center">
                                  <Checkbox
                                    data-testid={`finance-pick-line-${line.code}`}
                                    aria-label={`Select ${line.code}`}
                                    checked={isPicked}
                                    onCheckedChange={(checked) => {
                                      if (checked) {
                                        const currentAssigned = Object.values(assignedLineAmounts).reduce((a, b) => a + b, 0);
                                        const needed = Math.max(0, shortfallMinor - currentAssigned);
                                        const fillAmt = needed > 0 ? Math.min(needed, line.availableMinor) : line.availableMinor;
                                        setAssignedLineAmounts((prev) => ({ ...prev, [line.budgetLineId]: fillAmt }));
                                      } else {
                                        setAssignedLineAmounts((prev) => {
                                          const next = { ...prev };
                                          delete next[line.budgetLineId];
                                          return next;
                                        });
                                      }
                                    }}
                                  />
                                </td>
                                <td className="py-2 px-3">
                                  <span className="font-mono font-medium text-foreground block">{line.code}</span>
                                  <span className="text-muted-foreground block truncate max-w-[140px]">{line.name}</span>
                                </td>
                                <td className="py-2 px-3 text-muted-foreground">{line.expenseType}</td>
                                <td className="py-2 px-3 text-muted-foreground">{line.ownerName || "Finance"}</td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums text-foreground">
                                  {formatFilsToAed(line.availableMinor)}
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {isPicked ? (
                                    <div className="space-y-1">
                                      <Input
                                        data-testid={`finance-line-amount-${line.code}`}
                                        aria-label={`Allocation for ${line.code} in AED`}
                                        aria-invalid={isOverAvailable}
                                        inputMode="decimal"
                                        type="text"
                                        placeholder="0.00"
                                        defaultValue={currentAmtFils ? (currentAmtFils / 100).toFixed(2) : ""}
                                        onChange={(e) => {
                                          const fils = parseAedToFils(e.target.value);
                                          setAssignedLineAmounts((prev) => ({ ...prev, [line.budgetLineId]: fils }));
                                        }}
                                        className={cn(
                                          "h-7 w-32 text-right tabular-nums text-xs ml-auto",
                                          isOverAvailable && "border-destructive ring-1 ring-destructive",
                                        )}
                                      />
                                      {isOverAvailable && (
                                        <span className="text-[10px] text-destructive block">
                                          Exceeds available
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-muted-foreground italic">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="h-1.5 overflow-hidden rounded-full bg-border" aria-hidden="true">
                    <div
                      className={cn("h-full rounded-full bg-primary motion-safe:transition-[width,background-color] motion-safe:duration-200",
                        totalAssignedFils > shortfallMinor && "bg-destructive")}
                      style={{ width: `${allocationPercent}%` }}
                    />
                  </div>
                  {/* Counter "Assigned x of y" */}
                  <div
                    data-testid="finance-assigned-counter"
                    role="status"
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border font-semibold text-xs mt-2",
                      totalAssignedFils === shortfallMinor && shortfallMinor > 0
                        ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                        : "bg-muted/40 border-border text-foreground",
                    )}
                  >
                    <span>
                      Assigned {formatFilsToAed(totalAssignedFils)} of {formatFilsToAed(shortfallMinor)}
                    </span>
                    {totalAssignedFils === shortfallMinor && shortfallMinor > 0 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Fully allocated
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        {totalAssignedFils < shortfallMinor
                          ? `${formatFilsToAed(shortfallMinor - totalAssignedFils)} remaining`
                          : `${formatFilsToAed(totalAssignedFils - shortfallMinor)} overallocated`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!isFinanceRole && (
              <>
                {/* 2. Route Facts & Commitment */}
                {attrs.route && (
                  <div data-testid="decision-route-facts" className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">Route:</span>
                      <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-bold bg-primary/10 text-primary border border-primary/20">
                        Route {attrs.route.code} · {attrs.route.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                        {attrs.route.fundingClass || "OPEX"}
                      </span>
                      {attrs.route.costModel && (
                        <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          Cost model: {attrs.route.costModel}
                        </span>
                      )}
                      {attrs.diffFunding && (
                        <span
                          data-testid="decision-diff-funding-mark"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                        >
                          Budget type differs from the route
                        </span>
                      )}
                    </div>

                    {/* Additional route facts for People, Procurement, Technology */}
                    {(isProcurementOrTechOrPeople || attrs.route.startsIn || attrs.route.commitment) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {attrs.route.startsIn && (
                          <div className="bg-background/60 p-2 rounded border border-border/50">
                            <span className="text-[11px] text-muted-foreground block font-medium">Start text:</span>
                            <span className="font-medium text-foreground">{attrs.route.startsIn}</span>
                          </div>
                        )}
                        {attrs.route.commitment && (
                          <div className="bg-background/60 p-2 rounded border border-border/50">
                            <span className="text-[11px] text-muted-foreground block font-medium">Commitment:</span>
                            <span className="font-medium text-foreground">{attrs.route.commitment}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Advice Comparison */}
                {attrs.advice && (
                  <div data-testid="decision-advice-details" className="space-y-1.5 pt-2 border-t border-border/60">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">Route Advice:</span>
                      <span className="text-muted-foreground">
                        Recommended: <strong className="text-foreground">Route {attrs.advice.recommendedRoute}</strong> ({attrs.advice.recommendedFit}% fit)
                      </span>
                      <span>·</span>
                      <span className="text-muted-foreground">
                        Chosen: <strong className="text-foreground">Route {attrs.advice.chosenRoute}</strong> ({attrs.advice.chosenFit}% fit)
                      </span>
                      {attrs.advice.isOverruled && (
                        <span
                          data-testid="decision-advice-overruled"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                        >
                          Advice overruled
                        </span>
                      )}
                    </div>
                    {attrs.advice.managerNote && (
                      <div
                        data-testid="decision-manager-note"
                        className="text-xs bg-background/60 p-2 rounded border border-border/50 text-muted-foreground"
                      >
                        <strong className="text-foreground font-semibold">Manager note: </strong>
                        {attrs.advice.managerNote}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Unbudgeted Justification (Finance Role or Unbudgeted Request) */}
                {(isFinanceRole || attrs.fundingType === "UNBUDGETED") && attrs.additionalBudgetReason && (
                  <div
                    data-testid="decision-unbudgeted-reason"
                    className="space-y-1 pt-2 border-t border-border/60 rounded-md bg-amber-500/5 p-2.5 border border-amber-500/20"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-800 dark:text-amber-300">
                        Unbudgeted Funding Justification
                      </span>
                      <span className="font-semibold text-foreground">
                        Requested: {formatFils(attrs.requestedAmountMinor)}
                      </span>
                    </div>
                    <p className="text-foreground leading-relaxed">
                      {attrs.additionalBudgetReason}
                    </p>
                  </div>
                )}

                {/* 5. Grades & People */}
                {attrs.grades && attrs.grades.length > 0 && (
                  <div data-testid="decision-grades-table" className="space-y-1.5 pt-2 border-t border-border/60">
                    <span className="font-semibold text-foreground block">
                      Designated Grades & Headcount ({attrs.grades.reduce((sum, g) => sum + (g.resources || 1), 0)} people)
                    </span>
                    <div className="overflow-x-auto rounded border border-border bg-background">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                          <tr>
                            <th className="py-1.5 px-3 font-semibold">Grade</th>
                            <th className="py-1.5 px-3 font-semibold">Title</th>
                            <th className="py-1.5 px-3 font-semibold text-center">Headcount</th>
                            <th className="py-1.5 px-3 font-semibold text-right">Salary Band</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {attrs.grades.map((g, idx) => (
                            <tr key={idx} className="hover:bg-muted/20">
                              <td className="py-1.5 px-3 font-mono font-medium text-foreground">{g.code}</td>
                              <td className="py-1.5 px-3 text-foreground">{g.name}</td>
                              <td className="py-1.5 px-3 text-center font-semibold text-foreground tabular-nums">{g.resources}</td>
                              <td className="py-1.5 px-3 text-right tabular-nums text-muted-foreground">
                                {formatFils(g.salaryMinMinor)} - {formatFils(g.salaryMaxMinor)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 6. Budget Lines & Reservation States */}
                {attrs.budgetLines && attrs.budgetLines.length > 0 && (
                  <div data-testid="decision-budget-lines-table" className="space-y-1.5 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">
                        Budget Lines & Reservation ({attrs.budgetLines.length} lines)
                      </span>
                      {isBudgetOwnerRole && (
                        <span className="text-[11px] font-medium text-primary">
                          Reviewing as Budget Owner (read-only)
                        </span>
                      )}
                    </div>
                    <div className="overflow-x-auto rounded border border-border bg-background">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                          <tr>
                            <th className="py-1.5 px-3 font-semibold">Line Code</th>
                            <th className="py-1.5 px-3 font-semibold">Name</th>
                            <th className="py-1.5 px-3 font-semibold">Owner</th>
                            <th className="py-1.5 px-3 font-semibold text-right">Allocated</th>
                            <th className="py-1.5 px-3 font-semibold text-right">Reserved</th>
                            <th className="py-1.5 px-3 font-semibold text-right">Available after reservation</th>
                            <th className="py-1.5 px-3 font-semibold text-center">State</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {sortedBudgetLines.map((b, idx) => {
                            const isMyLine =
                              (currentUserId && b.ownerUserId === currentUserId) ||
                              (isBudgetOwnerRole && idx === 0);
                            return (
                              <tr
                                key={idx}
                                className={cn(
                                  "hover:bg-muted/20",
                                  isMyLine && "bg-primary/[0.04] font-medium",
                                )}
                              >
                                <td className="py-1.5 px-3 font-mono font-medium text-foreground">
                                  {b.code}
                                  {isMyLine && (
                                    <span className="ml-1 text-[9px] px-1 py-0.2 rounded bg-primary/10 text-primary font-bold">
                                      Your line
                                    </span>
                                  )}
                                </td>
                                <td className="py-1.5 px-3 text-foreground truncate max-w-[120px]">{b.name}</td>
                                <td className="py-1.5 px-3 text-muted-foreground">{b.ownerName}</td>
                                <td className="py-1.5 px-3 text-right tabular-nums text-foreground">
                                  {formatFils(b.allocatedMinor)}
                                </td>
                                <td className="py-1.5 px-3 text-right tabular-nums text-foreground">
                                  {formatFils(b.reservedMinor)}
                                </td>
                                <td
                                  data-testid="budget-owner-available"
                                  className="py-1.5 px-3 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400"
                                >
                                  {formatFils(b.availableMinor)}
                                </td>
                                <td className="py-1.5 px-3 text-center">
                                  <span
                                    className={cn(
                                      "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                                      b.state === "RESERVED" && "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                                      b.state === "LOCKED" && "bg-blue-500/10 text-blue-700 dark:text-blue-300",
                                      b.state === "RELEASED" && "bg-slate-500/10 text-slate-700 dark:text-slate-300",
                                    )}
                                  >
                                    {b.state}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Comment Input */}
        <div className="space-y-1.5">
          <label
            htmlFor="approval-comment-textarea"
            className="text-xs font-semibold text-foreground flex flex-wrap items-center justify-between gap-x-2"
          >
            <span>{compact ? "Decision comment" : "Decision Comments / Notes"}</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              {commentRequiredActions.some((a) => allowedActions.includes(a))
                ? "(Required for Send Back or Decline)"
                : "(Optional)"}
            </span>
          </label>
          <Textarea
            id="approval-comment-textarea"
            aria-invalid={Boolean(commentError)}
            aria-describedby={commentError ? "approval-comment-error" : undefined}
            data-testid="approval-comment-textarea"
            placeholder={compact ? "Add a note about your decision" : "Provide context, justification, or directives for this approval decision..."}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (commentError) setCommentError(null);
            }}
            className={cn(
              "text-xs min-h-[80px] resize-y rounded-md placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary",
              commentError && "border-destructive ring-1 ring-destructive",
            )}
            disabled={isSubmitting}
          />
          {commentError && (
            <p id="approval-comment-error" role="alert" className="text-xs text-destructive font-medium flex items-center gap-1 mt-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              {commentError}
            </p>
          )}
        </div>

        {/* Action Buttons (at least 44px for accessibility / touch targets) */}
        <div className={cn("flex flex-wrap items-center gap-2.5 pt-1", compact && "[&>button]:flex-1 max-sm:[&>button]:basis-full")}>
          {isFinanceRole && allowedActions.includes("APPROVE") ? (
            <Button
              type="button"
              variant="default"
              data-testid="finance-approve-button"
              onClick={handleFinanceApprove}
              disabled={isSubmitting || !canFinanceApprove}
              className="min-h-[44px] min-w-[120px] px-5 py-2.5 font-semibold text-xs rounded-md bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>Approve</span>
            </Button>
          ) : (
            allowedActions.includes("APPROVE") && (
              <Button
                type="button"
                variant="default"
                onClick={() => handleActionClick("APPROVE")}
                disabled={isSubmitting || selectedTaskIds.length === 0}
                className="min-h-[44px] min-w-[120px] px-5 py-2.5 font-semibold text-xs rounded-md bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                {isSubmitting && selectedAction === "APPROVE" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>
                  {selectedTaskIds.length > 1
                    ? `Approve selected (${selectedTaskIds.length})`
                    : "Approve"}
                </span>
              </Button>
            )
          )}

          {allowedActions.includes("SEND_BACK") && (
            <Button
              type="button"
              variant="outline"
              onClick={() => handleActionClick("SEND_BACK")}
              disabled={isSubmitting}
              className="min-h-[44px] min-w-[120px] px-4 py-2.5 font-semibold text-xs rounded-md border-amber-500/40 hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting && selectedAction === "SEND_BACK" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Undo2 className="h-4 w-4" />
              )}
              <span>Send Back</span>
            </Button>
          )}

          {allowedActions.includes("REJECT") && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => handleActionClick("REJECT")}
              disabled={isSubmitting}
              className="min-h-[44px] min-w-[110px] px-4 py-2.5 font-semibold text-xs rounded-md flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <XCircle className="h-4 w-4" />
              <span>Decline</span>
            </Button>
          )}

          {allowedActions.includes("COMMENT") && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleActionClick("COMMENT")}
              disabled={isSubmitting || !comment.trim()}
              className="min-h-[44px] px-4 py-2.5 font-semibold text-xs rounded-md flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Post Comment</span>
            </Button>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for Reject / Decline */}
      <Dialog open={rejectConfirmOpen} onOpenChange={setRejectConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirm Requisition Decline
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1.5">
              Declining this requisition will immediately terminate the approval process, mark the requisition line as <strong>DECLINED</strong>, and unallocate any provisionally reserved budget. This action cannot be reversed.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <label className="text-xs font-semibold text-foreground block mb-1.5">
              Decline Reason / Justification <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder="State the formal rationale for declining this request..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="text-xs min-h-[90px]"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectConfirmOpen(false)}
              disabled={isSubmitting}
              className="min-h-[44px] px-4 text-xs font-medium cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => executeDecision("REJECT")}
              disabled={isSubmitting || !comment.trim()}
              className="min-h-[44px] px-4 text-xs font-semibold cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : null}
              Confirm Decline
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
