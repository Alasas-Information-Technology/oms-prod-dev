"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  GitFork,
  HelpCircle,
  Lock,
  Pencil,
  Send,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Amount } from "@/components/budget/Amount";
import { formatAmount } from "@/lib/money";
import {
  months,
  requestReadiness,
  reviewSummaryTotals,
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
  budgetLines = [],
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

  // Review Summary Totals from pure service (zero math in component)
  const totals = useMemo(() => {
    return reviewSummaryTotals(request, budgetLines);
  }, [request, budgetLines]);

  // Calculated engagement duration
  const duration = useMemo(() => {
    return months(request.engagementStart, request.engagementEnd);
  }, [request.engagementStart, request.engagementEnd]);

  // Approval route for the whole request
  const overallRoute = useMemo(() => {
    return buildRoute({
      fundingRoute: totals.hasUnbudgeted ? "UNBUDGETED" : "BUDGETED",
      requestorOrgUnitIsSection: false,
    });
  }, [totals.hasUnbudgeted]);

  // Group lines by funding route
  const linesByRoute = useMemo(() => {
    const budgeted = request.lines.filter((l) => l.fundingRoute === "BUDGETED");
    const unallocated = request.lines.filter((l) => l.fundingRoute === "UNALLOCATED");
    const unbudgeted = request.lines.filter((l) => l.fundingRoute === "UNBUDGETED");
    return { budgeted, unallocated, unbudgeted };
  }, [request.lines]);

  // Generate idempotency key when modal opens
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
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit requisition. Please retry.");
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full" data-testid="step3-review-and-send">
      {/* 1. Review Header & Readiness Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Review
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Review requisition details, commercial estimates, and approval route before sending.
          </p>
        </div>

        {/* Readiness Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {readiness.isReady ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="size-4" />
              <span>Everything is ready ✓</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 border border-destructive/30 text-destructive text-xs font-semibold">
              <AlertCircle className="size-4" />
              <span>
                {readiness.issues.length} thing{readiness.issues.length > 1 ? "s" : ""} to fix
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Readiness Check List */}
      <div className="p-3.5 rounded-lg border border-border/70 bg-surface-2/40 text-xs flex flex-col gap-2">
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

      {/* 2. CARD 1: REQUEST */}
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
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="p-4 flex flex-col gap-3 text-xs">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-heading font-bold text-sm text-foreground">
              {request.title || "Untitled request"}
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="font-medium text-foreground">
              {formatDisplayDate(request.engagementStart)} – {formatDisplayDate(request.engagementEnd)}
            </span>
            <span className="text-muted-foreground">·</span>
            <Badge variant="outline" className="text-[11px] font-normal">
              {duration.formatted}
            </Badge>
          </div>

          {/* Justification with Show All / Show Less */}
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

      {/* 3. CARD 2: LINES (Grouped by route with Totals) */}
      <section
        data-testid="review-card-lines"
        className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
      >
        <div className="flex items-center justify-between p-4 bg-surface-2/30 border-b border-border/60">
          <div className="flex items-center gap-2">
            <h3 className="font-heading font-semibold text-sm text-foreground">
              Lines ({request.lines.length})
            </h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        {/* Totals Summary Band from pure service */}
        <div className="px-4 py-2.5 bg-surface-2/60 border-b border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Totals:</span>
            <span className="font-mono font-bold text-foreground">
              <Amount value={totals.totalEstimate} />
            </span>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground">
            <span>Budgeted: {totals.countBudgeted}</span>
            <span>·</span>
            <span>Unallocated: {totals.countUnallocated}</span>
            <span>·</span>
            <span>Unbudgeted: {totals.countUnbudgeted}</span>
          </div>
        </div>

        {/* Table of Lines */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-2/20 text-muted-foreground font-medium border-b border-border/60">
              <tr>
                <th className="py-2.5 px-4 font-medium w-12">#</th>
                <th className="py-2.5 px-4 font-medium">Role & Category</th>
                <th className="py-2.5 px-4 font-medium">Model</th>
                <th className="py-2.5 px-4 font-medium">Grade</th>
                <th className="py-2.5 px-4 font-medium">Candidate</th>
                <th className="py-2.5 px-4 font-medium">Funding</th>
                <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                <th className="py-2.5 px-4 font-medium text-right w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {request.lines.map((line, index) => {
                const lineAmount = Number(line.amountOverride) || 0;
                return (
                  <tr key={line.id || index} className="hover:bg-surface-2/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-muted-foreground font-medium">
                      #{line.lineNo || index + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">
                        {line.designationName || "Role not chosen"}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {line.categoryName || "Category not chosen"}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-foreground">
                      {line.deploymentName || "—"}
                    </td>
                    <td className="py-3 px-4">
                      {line.gradeCode ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-foreground">{line.gradeCode}</span>
                          {line.gradeBandLabel && (
                            <span className="text-[11px] text-muted-foreground">({line.gradeBandLabel})</span>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 px-4 text-foreground">
                      {line.candidateRoute === "KNOWN" ? "Known" : "Unknown"}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px]",
                          line.fundingRoute === "UNBUDGETED"
                            ? "bg-secondary/15 text-secondary border-secondary/30"
                            : line.fundingRoute === "UNALLOCATED"
                            ? "bg-accent/15 text-accent border-accent/30"
                            : "bg-surface-2 text-foreground border-border"
                        )}
                      >
                        {line.fundingRoute === "UNBUDGETED"
                          ? "Unbudgeted"
                          : line.fundingRoute === "UNALLOCATED"
                          ? "Unallocated"
                          : "Budgeted"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-foreground">
                      <Amount value={lineAmount} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onJumpToStep(2, index)}
                        className="h-6 px-2 text-[11px] text-primary hover:bg-primary/10"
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

      {/* 4. CARD 3: BUDGET IMPACT */}
      <section
        data-testid="review-card-budget-impact"
        className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
      >
        <div className="flex items-center justify-between p-4 bg-surface-2/30 border-b border-border/60">
          <h3 className="font-heading font-semibold text-sm text-foreground">
            Budget impact
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10"
          >
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        </div>

        <div className="p-4 flex flex-col gap-4 text-xs">
          {totals.budgetImpact.length === 0 ? (
            <div className="py-4 text-center text-muted-foreground">
              {totals.hasUnbudgeted && totals.countBudgeted === 0 && totals.countUnallocated === 0
                ? "No budget lines allocated. All lines are Unbudgeted and will be funded through HR → Finance review."
                : "No budget lines allocated yet."}
            </div>
          ) : (
            totals.budgetImpact.map((impact) => (
              <div
                key={impact.budgetLineId}
                className="p-3.5 rounded-lg border border-border/60 bg-surface flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {impact.name} FY{impact.fiscalYear}
                  </span>
                  <div className="font-mono text-muted-foreground">
                    Reserves <span className="font-semibold text-foreground"><Amount value={impact.reservedByThisRequest} /></span> of{" "}
                    <Amount value={impact.available} /> available
                  </div>
                </div>

                {/* Meter Bar */}
                <div className="w-full h-2.5 rounded-full bg-border/40 relative overflow-hidden flex">
                  {impact.committedPercent > 0 && (
                    <div
                      className="h-full bg-muted-foreground/40"
                      style={{ width: `${impact.committedPercent}%` }}
                      title={`Committed: ${formatAmount(impact.committed)}`}
                    />
                  )}
                  {impact.thisRequestPercent > 0 && (
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${impact.thisRequestPercent}%` }}
                      title={`This request: ${formatAmount(impact.reservedByThisRequest)}`}
                    />
                  )}
                  {impact.stillAvailablePercent > 0 && (
                    <div
                      className="h-full bg-emerald-500/30"
                      style={{ width: `${impact.stillAvailablePercent}%` }}
                      title={`Still available: ${formatAmount(impact.stillAvailable)}`}
                    />
                  )}
                  {impact.over && impact.overrunPercent > 0 && (
                    <div
                      className="h-full border-l border-destructive"
                      style={{
                        width: `${impact.overrunPercent}%`,
                        backgroundImage:
                          "repeating-linear-gradient(45deg, var(--destructive) 0, var(--destructive) 6px, var(--muted) 6px, var(--muted) 12px)",
                      }}
                      title={`Over budget by ${formatAmount(impact.overBy)}`}
                    />
                  )}
                </div>
              </div>
            ))
          )}

          {/* Over-budget flag sentence (NON-BLOCKING) */}
          {totals.overBudgetLinesCount > 0 && (
            <div
              data-testid="over-budget-review-banner"
              className="p-3 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center gap-2"
            >
              <AlertTriangle className="size-4 shrink-0 text-amber-500" />
              <span>
                ⚠ {totals.overBudgetLinesCount} line{totals.overBudgetLinesCount > 1 ? "s are" : " is"} over budget. It will be flagged, not blocked.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 5. CARD 4: WHO APPROVES */}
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
            className="h-7 text-xs text-primary font-medium hover:bg-primary/10"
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

          {/* Rejection Consequence Sentence */}
          <p className="text-muted-foreground leading-relaxed pt-2 border-t border-border/40">
            Declining at any stage closes the line and releases reserved funds. Sending back returns it to you for changes.
          </p>
        </div>
      </section>

      {/* 6. SEND CONFIRMATION MODAL (Section 7 Five Points) */}
      <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Send requisition for approval?</DialogTitle>
            <DialogDescription>
              Please confirm the following details before submitting:
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2 text-xs">
            {/* 1. What is sent */}
            <div className="p-3 rounded-md bg-surface-2/60 border border-border/60 flex flex-col gap-1">
              <span className="font-semibold text-foreground">
                1. What is sent:
              </span>
              <span className="text-muted-foreground">
                &ldquo;{request.title}&rdquo; · {request.lines.length} position{request.lines.length > 1 ? "s" : ""} · Total{" "}
                <span className="font-mono font-bold text-foreground">
                  <Amount value={totals.totalEstimate} />
                </span>
              </span>
            </div>

            {/* 2. Budget reserved on send */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">2.</span>
              <span className="text-muted-foreground">
                <strong className="text-foreground">Budget is reserved on send</strong> and released if declined or withdrawn.
              </span>
            </div>

            {/* 3. The route in one sentence */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">3.</span>
              <span className="text-muted-foreground">
                Routes to Line Manager, Head of Department, HR
                {totals.hasUnbudgeted ? ", and Finance" : ""} for approval.
              </span>
            </div>

            {/* 4. Non-editable after HR approval */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">4.</span>
              <span className="text-muted-foreground">
                Requests <strong className="text-foreground">cannot be edited after HR approval</strong>.
              </span>
            </div>

            {/* 5. Rejection releases funds */}
            <div className="flex items-start gap-2">
              <span className="font-bold text-primary shrink-0">5.</span>
              <span className="text-muted-foreground">
                Declining at any stage closes the line and releases reserved funds.
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={isSubmitting}
              onClick={handleConfirmSend}
              className="min-h-[44px] bg-primary text-primary-foreground font-semibold"
            >
              {isSubmitting ? "Sending…" : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
