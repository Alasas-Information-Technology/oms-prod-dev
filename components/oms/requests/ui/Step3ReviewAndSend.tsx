"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/budget/Amount";
import { formatAmount } from "@/lib/money";
import {
  lineCost,
  lineStatus,
  requestReadiness,
  requestSummary,
} from "@/lib/requisition/services";
import { submitRequisition } from "@/lib/requisition/adapters";
import { buildRoute } from "@/lib/requisition/mock-service";
import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Request, BudgetLineOption } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return dateStr;
  const dayStr = String(parts[2]).padStart(2, "0");
  const monthStr = MONTH_NAMES[parts[1] - 1] || "";
  const yearStr = String(parts[0]);
  return `${dayStr} ${monthStr} ${yearStr}`;
}

const SEGMENT_COLORS = [
  { bg: "bg-primary", dot: "bg-primary", text: "text-primary" },
  { bg: "bg-emerald-500", dot: "bg-emerald-500", text: "text-emerald-500" },
  { bg: "bg-amber-500", dot: "bg-amber-500", text: "text-amber-500" },
  { bg: "bg-sky-500", dot: "bg-sky-500", text: "text-sky-500" },
  { bg: "bg-violet-500", dot: "bg-violet-500", text: "text-violet-500" },
  { bg: "bg-muted-foreground/60", dot: "bg-muted-foreground/60", text: "text-muted-foreground" },
];

export interface Step3ReviewAndSendProps {
  request: Request;
  onJumpToStep: (step: number, lineIndex?: number) => void;
  budgetLines?: BudgetLineOption[];
  onConfirmSent?: (result: { id: string; number: string }) => void;
  confirmModalOpen?: boolean;
  onOpenConfirmModalChange?: (open: boolean) => void;
}

export function Step3ReviewAndSend({
  request,
  onJumpToStep,
  onConfirmSent,
  confirmModalOpen,
  onOpenConfirmModalChange,
}: Step3ReviewAndSendProps) {
  const router = useRouter();

  // Internal confirmation modal state (if not controlled externally)
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const isModalOpen = confirmModalOpen !== undefined ? confirmModalOpen : internalModalOpen;
  const setModalOpen = onOpenConfirmModalChange || setInternalModalOpen;

  // Submitting state for double-click prevention
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Idempotency key created ONCE when confirmation modal opens
  const idempotencyKeyRef = useRef<string>("");

  // Justification truncate toggle
  const [showAllJustification, setShowAllJustification] = useState(false);

  // Readiness evaluation from pure service
  const readiness = useMemo(() => {
    return requestReadiness(request);
  }, [request]);

  // Request summary from pure service (zero math in component)
  const summary = useMemo(() => {
    return requestSummary(request);
  }, [request]);

  // Approval route for the whole request from the service
  const overallRoute = useMemo(() => {
    return buildRoute({
      fundingRoute: "BUDGETED",
      requestorOrgUnitIsSection: false,
    });
  }, []);

  // Generate idempotency key ONCE when modal opens
  useEffect(() => {
    if (isModalOpen && !idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
    if (!isModalOpen) {
      idempotencyKeyRef.current = "";
    }
  }, [isModalOpen]);

  // Submission handler (Task 3)
  const handleConfirmSend = async () => {
    // Double-click guard
    if (isSubmittingRef.current || isSubmitting) return;

    if (!readiness.isReady) {
      toast.error("Please fix all issues before sending.");
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await submitRequisition(request, idempotencyKeyRef.current);
      setModalOpen(false);
      toast.success("Sent for approval. You can track it here.");

      if (onConfirmSent) {
        onConfirmSent(result);
      } else {
        router.push(`/app/requests/${result.id}`);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to submit requisition. Please retry.";
      toast.error(errMsg);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const reqCode = request.code || request.number || "REQ-2026-0001";
  const reqDate = request.dateCreated || (request as { createdAt?: string }).createdAt || new Date().toISOString().slice(0, 10);
  const formattedDate = formatDisplayDate(reqDate);
  const orgName = request.orgUnitName || "Dubai Airport Free Zone Authority";

  return (
    <div className="flex flex-col gap-6 w-full" data-testid="step3-review-and-send">
      {/* 1. Review Header & Readiness Status (TASK 2) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Review
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Check the request details, line requirements, and estimated budget before sending for approval.
          </p>
        </div>

        {/* Readiness Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {readiness.isReady ? (
            <div
              data-testid="readiness-ready-badge"
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
            >
              <CheckCircle2 className="size-4" />
              <span>Everything is ready ✓</span>
            </div>
          ) : (
            <div
              data-testid="readiness-issues-badge"
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 border border-destructive/30 text-destructive text-xs font-semibold"
            >
              <AlertCircle className="size-4" />
              <span>
                {readiness.issues.length} {readiness.issues.length === 1 ? "thing" : "things"} to fix
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Readiness Check List */}
      <div
        data-testid="readiness-checklist"
        className="p-3.5 rounded-lg border border-border/70 bg-surface-2/40 text-xs flex flex-col gap-2"
      >
        <span className="font-semibold text-foreground">Readiness checklist:</span>
        <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
          {readiness.readyItems.map((item, idx) => (
            <span key={idx} className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <Check className="size-3.5" />
              {item}
            </span>
          ))}
          {readiness.issues.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-destructive">
              {readiness.issues.map((issue, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onJumpToStep(issue.step, issue.lineIndex)}
                  className="hover:underline font-medium text-left cursor-pointer flex items-center gap-1"
                >
                  <AlertCircle className="size-3 shrink-0" />
                  <span>{issue.message}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. CARD 1: REQUEST (Section 6) */}
      <section
        data-testid="review-card-request"
        className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
      >
        <div className="flex items-center justify-between p-4 bg-surface-2/30 border-b border-border/60">
          <h3 className="font-heading font-semibold text-sm text-foreground">
            Request
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(1)}
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10 cursor-pointer"
            aria-label="Edit request details"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="p-4 flex flex-col gap-3 text-xs">
          {/* Code · Date · Organization */}
          <div className="flex flex-wrap items-center gap-2 text-foreground font-medium">
            <span className="font-mono font-bold text-foreground">
              {reqCode}
            </span>
            <span className="text-muted-foreground select-none">·</span>
            <span>Created {formattedDate || reqDate}</span>
            <span className="text-muted-foreground select-none">·</span>
            <span className="text-muted-foreground">{orgName}</span>
          </div>

          {/* Justification with Show all / Show less */}
          <div className="pt-2 border-t border-border/40">
            <span className="text-muted-foreground font-medium block mb-1">
              Justification:
            </span>
            <p
              className={cn(
                "text-muted-foreground leading-relaxed",
                !showAllJustification && "line-clamp-2"
              )}
            >
              {request.justification || "No justification entered."}
            </p>
            {request.justification && request.justification.length > 120 && (
              <button
                type="button"
                onClick={() => setShowAllJustification((v) => !v)}
                className="text-primary hover:underline font-medium mt-1 text-[11px] cursor-pointer"
              >
                {showAllJustification ? "Show less" : "Show all"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. CARD 2: LINES (read-only table with same columns as Step 2) */}
      <section
        data-testid="review-card-lines"
        className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
      >
        <div className="flex items-center justify-between p-4 bg-surface-2/30 border-b border-border/60">
          <h3 className="font-heading font-semibold text-sm text-foreground">
            {`Lines (${request.lines.length})`}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10 cursor-pointer"
            aria-label="Edit lines"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        {/* Read-only Table of Lines */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-2/20 text-muted-foreground font-medium border-b border-border/60">
              <tr>
                <th className="py-2.5 px-4 font-medium w-12">#</th>
                <th className="py-2.5 px-4 font-medium">Role & Category</th>
                <th className="py-2.5 px-4 font-medium">Model</th>
                <th className="py-2.5 px-4 font-medium">Resources</th>
                <th className="py-2.5 px-4 font-medium">Salary range</th>
                <th className="py-2.5 px-4 font-medium">Months</th>
                <th className="py-2.5 px-4 font-medium text-right">Line cost</th>
                <th className="py-2.5 px-4 font-medium text-right w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {request.lines.map((line, index) => {
                const costRes = lineCost(line);
                const status = lineStatus(line);
                const roleName = line.designationName || "Role not chosen";
                const catName = line.categoryName || "Category not chosen";
                const modelName = line.deploymentName || (line.deploymentId ? "Configured" : "—");
                const resCount = line.resources || 1;
                const monthsCount = line.months || "—";
                const gradeDisplay = line.gradeCode
                  ? line.gradeCode
                  : Array.isArray(line.gradeIds) && line.gradeIds.length > 0
                  ? `${line.gradeIds.length} grade${line.gradeIds.length > 1 ? "s" : ""}`
                  : "—";

                return (
                  <tr key={line.id || index} className="hover:bg-surface-2/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-muted-foreground font-medium">
                      #{line.lineNo || index + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">
                        {roleName}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {catName}
                      </div>
                      {!status.isComplete && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                          Needs details: {status.missingItems.join(", ")}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-foreground">
                      {modelName}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-foreground">
                      {`${resCount} ${resCount === 1 ? "resource" : "resources"}`}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-foreground">
                        {gradeDisplay}
                      </div>
                      {costRes.working.maxSalary > 0 && (
                        <div className="text-[11px] text-muted-foreground">
                          up to {formatAmount(costRes.working.maxSalary)} / mo
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-foreground">
                      {`${monthsCount} ${typeof monthsCount === "number" ? (monthsCount === 1 ? "month" : "months") : ""}`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-foreground">
                      {costRes.cost > 0 ? (
                        <TooltipProvider delayDuration={150}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-help underline decoration-dotted underline-offset-2">
                                <Amount value={costRes.cost} />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs">
                              {costRes.working.resources} resources × {formatAmount(costRes.working.maxSalary)} × {costRes.working.months} months
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onJumpToStep(2, index)}
                        className="h-6 px-2 text-[11px] text-primary hover:bg-primary/10 cursor-pointer"
                        aria-label={`Edit line ${line.lineNo || index + 1}`}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. CARD 3: BUDGET FOR APPROVAL (Section 6) */}
      <section
        data-testid="review-card-budget-for-approval"
        className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
      >
        <div className="flex items-center justify-between p-4 bg-surface-2/30 border-b border-border/60">
          <h3 className="font-heading font-semibold text-sm text-foreground">
            Budget for approval
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10 cursor-pointer"
            aria-label="Edit budget"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="p-4 flex flex-col gap-4 text-xs">
          {/* Key Figures: Estimated cost, Resources, Lines */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg border border-border/60 bg-surface-2/40">
            <div>
              <span className="block text-muted-foreground font-medium text-[11px] uppercase tracking-wider">
                Estimated cost
              </span>
              <span className="text-base sm:text-lg font-bold font-mono text-foreground mt-0.5 block">
                <Amount value={summary.total} />
              </span>
            </div>

            <div>
              <span className="block text-muted-foreground font-medium text-[11px] uppercase tracking-wider">
                Resources
              </span>
              <span className="text-base sm:text-lg font-bold tabular-nums text-foreground mt-0.5 block">
                {summary.resources}
              </span>
            </div>

            <div>
              <span className="block text-muted-foreground font-medium text-[11px] uppercase tracking-wider">
                Lines
              </span>
              <span className="text-base sm:text-lg font-bold tabular-nums text-foreground mt-0.5 block">
                {summary.linesCosted} of {request.lines.length}
              </span>
            </div>
          </div>

          {/* Stacked Cost by Line Bar & Legend */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground block">
              Cost by line:
            </span>

            {summary.sharePerLine.length > 0 ? (
              <>
                {/* Horizontal Stacked Bar */}
                <div
                  className="w-full h-3 rounded-full bg-border/40 overflow-hidden flex"
                  role="progressbar"
                  aria-label="Cost share by line"
                >
                  {summary.sharePerLine.map((item, idx) => {
                    const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                    return (
                      <div
                        key={item.lineId || idx}
                        style={{ width: `${item.sharePercentage}%` }}
                        className={cn("h-full transition-all", color.bg)}
                        title={`${item.designationName}: ${item.sharePercentage}% (${formatAmount(item.cost)})`}
                      />
                    );
                  })}
                </div>

                {/* Text Legend (at most 5 entries plus Others) */}
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-[11.5px] text-muted-foreground">
                  {summary.sharePerLine.map((item, idx) => {
                    const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                    return (
                      <div key={item.lineId || idx} className="flex items-center gap-1.5">
                        <span className={cn("size-2 rounded-full shrink-0", color.dot)} />
                        <span className="font-medium text-foreground">{item.designationName}</span>
                        <span className="tabular-nums">
                          {item.sharePercentage}% · <Amount value={item.cost} />
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-muted-foreground italic">
                No complete lines available to chart.
              </p>
            )}

            {/* Incomplete lines exclusion note */}
            {summary.linesExcluded > 0 && (
              <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                Needs details: {summary.linesExcluded} line{summary.linesExcluded > 1 ? "s" : ""} without a complete cost {summary.linesExcluded > 1 ? "are" : "is"} excluded from the estimated cost.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 5. CARD 4: WHO APPROVES (Section 6) */}
      <section
        data-testid="review-card-who-approves"
        className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
      >
        <div className="flex items-center justify-between p-4 bg-surface-2/30 border-b border-border/60">
          <h3 className="font-heading font-semibold text-sm text-foreground">
            Who approves
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10 cursor-pointer"
            aria-label="Edit approver route"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="p-4 flex flex-col gap-4 text-xs">
          {/* Reapproval Route */}
          <ReapprovalRoute
            route={overallRoute}
            variant="after-submit"
            title="Approval Progression"
          />

          {/* Declining Consequence Sentence */}
          <p className="text-muted-foreground leading-relaxed pt-2 border-t border-border/40">
            Declining at any stage closes the request. Next step: Procurement.
          </p>
        </div>
      </section>

      {/* 6. SEND CONFIRMATION MODAL (Section 6 Four Points) */}
      <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Send requisition for approval?</DialogTitle>
            <DialogDescription>
              Please review the following confirmation details before submitting:
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3.5 py-2 text-xs">
            {/* 1. What is sent */}
            <div className="p-3 rounded-md bg-surface-2/60 border border-border/60 flex flex-col gap-1">
              <span className="font-semibold text-foreground">
                1. What is sent:
              </span>
              <span className="text-muted-foreground">
                <strong className="text-foreground">{reqCode}</strong> · {`${request.lines.length} ${request.lines.length === 1 ? "line" : "lines"}`} · Total{" "}
                <span className="font-mono font-bold text-foreground">
                  <Amount value={summary.total} />
                </span>
              </span>
            </div>

            {/* 2. Budget requested for approval */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">2.</span>
              <span className="text-muted-foreground">
                <strong className="text-foreground">The budget is requested for approval</strong> and will be reserved across designated fiscal periods.
              </span>
            </div>

            {/* 3. Who it goes to first */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">3.</span>
              <span className="text-muted-foreground">
                Routes first to <strong className="text-foreground">Line Manager</strong> for initial organizational review.
              </span>
            </div>

            {/* 4. Non-editable after HR approval */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">4.</span>
              <span className="text-muted-foreground">
                A requisition <strong className="text-foreground">cannot be edited once HR has approved it</strong>.
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={isSubmitting}
              onClick={handleConfirmSend}
              className="min-h-[44px] bg-primary text-primary-foreground font-semibold cursor-pointer"
            >
              {isSubmitting ? "Sending…" : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
