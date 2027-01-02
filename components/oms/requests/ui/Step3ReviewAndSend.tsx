"use client";

import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { Amount } from "@/components/budget/Amount";
import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useQueryClient } from "@tanstack/react-query";
import { formatAmount } from "@/lib/money";
import { submitRequisition } from "@/lib/requisition/adapters";
import { requestsApi } from "@/lib/requisition/requests-api";
import { buildRoute } from "@/lib/requisition/mock-service";
import {
  lineCost,
  lineStatus,
  requestReadiness,
  requestSummary,
} from "@/lib/requisition/services";
import type { BudgetLineOption, Request } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";
import NumberFlow from "@number-flow/react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  Loader2,
  Lock,
  Pencil,
  Send,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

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
  { bg: "bg-secondary", dot: "bg-secondary", text: "text-secondary" },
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
  const queryClient = useQueryClient();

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

  // Copy feedback state
  const [copiedCode, setCopiedCode] = useState(false);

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

  const [liveRoute, setLiveRoute] = useState<any[] | null>(null);
  const [liveRouteLoading, setLiveRouteLoading] = useState(true);
  const [estimateChangedModalOpen, setEstimateChangedModalOpen] = useState(false);
  const [estimateChangedData, setEstimateChangedData] = useState<{
    oldTotal: number;
    newTotal: number;
    preview: any;
  } | null>(null);

  // Live approval route preview from backend
  useEffect(() => {
    let cancelled = false;
    setLiveRouteLoading(true);
    const fetchRoute = async () => {
      try {
        const payload = {
          lines: (request.lines || []).map((l, idx) => ({
            id: (l.id && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(l.id))
              ? l.id
              : (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `00000000-0000-0000-0000-${String(idx + 1).padStart(12, "0")}`),
            deploymentId: l.deploymentId,
            resources: l.resources || 1,
            categoryId: l.categoryId,
            designationId: l.designationId,
            gradeIds: l.gradeIds || (l.gradeId ? [l.gradeId] : []),
            months: l.months || 12,
          })),
        };
        const res = await requestsApi.preview(payload);
        if (!cancelled && res?.route) {
          const mapped = res.route.map((s: any, idx: number) => ({
            role: s.type.replace(/_/g, " "),
            label: s.type.replace(/_/g, " "),
            stage: s.type,
            user: s.approver ? { name: s.approver.name, id: s.approver.id } : null,
            state:
              s.state === "PENDING"
                ? "CURRENT"
                : s.state === "NOT_REQUIRED"
                  ? "NOT_REQUIRED"
                  : s.state === "SKIPPED"
                    ? "SKIPPED"
                    : s.state === "UPCOMING"
                      ? "UPCOMING"
                      : "QUEUED",
            informational: s.state === "UPCOMING" || s.type === "PROCUREMENT",
            skippedReason: s.skippedReason,
          }));
          setLiveRoute(mapped);
        }
      } catch (e) {
        // Fall back to overallRoute
      } finally {
        if (!cancelled) setLiveRouteLoading(false);
      }
    };
    fetchRoute();
    return () => {
      cancelled = true;
    };
  }, [request.lines]);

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
      queryClient.invalidateQueries({ queryKey: ["requisition-list-api"] });
      queryClient.invalidateQueries({ queryKey: ["requisition-summary-api"] });
      setModalOpen(false);
      toast.success("Sent for approval. You can track it here.");

      if (onConfirmSent) {
        onConfirmSent(result);
      } else {
        router.push(`/app/requests`);
      }
    } catch (err: any) {
      const errData = err?.response?.data || err?.data;
      if (errData?.code === "ESTIMATE_CHANGED" || errData?.error?.code === "ESTIMATE_CHANGED") {
        const previewObj = errData.preview || errData.error?.preview;
        const oldTot = (request as any).summary?.total || summary.total || 0;
        const newTot = previewObj?.summary?.total || 0;
        setEstimateChangedData({
          oldTotal: oldTot,
          newTotal: newTot,
          preview: previewObj,
        });
        setModalOpen(false);
        setEstimateChangedModalOpen(true);
        return;
      }
      const errMsg =
        errData?.message ||
        errData?.error?.message ||
        (err instanceof Error ? err.message : "Failed to submit requisition. Please retry.");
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

  const handleCopyCode = async () => {
    if (!reqCode) return;
    try {
      await navigator.clipboard.writeText(reqCode);
      setCopiedCode(true);
      toast.success(`Copied ${reqCode} to clipboard`);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full  mx-auto pb-12" data-testid="step3-review-and-send">
      {/* 1. Review Header & Readiness Hero Banner */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-secondary uppercase tracking-widest px-2 py-0.5 rounded-full bg-secondary/15 border border-secondary/30 inline-flex items-center gap-1.5">
                <Sparkles className="size-3 text-secondary animate-pulse" />
                Step 3 of 3 • Final Verification
              </span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              Review
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Check the request details, line requirements, and estimated budget before sending for approval.
            </p>
          </div>

          {/* Readiness Badge */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {readiness.isReady ? (
              <div
                data-testid="readiness-ready-badge"
                className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold shadow-2xs backdrop-blur-md"
              >
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                <span>Everything is ready ✓</span>
              </div>
            ) : (
              <div
                data-testid="readiness-issues-badge"
                className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-semibold shadow-2xs backdrop-blur-md"
              >
                <AlertCircle className="size-4 text-amber-500 shrink-0" />
                <span>
                  {readiness.issues.length} {readiness.issues.length === 1 ? "thing" : "things"} to fix
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Readiness Checklist Card */}
        <div
          data-testid="readiness-checklist"
          className={cn(
            "p-4 sm:p-5 rounded-2xl border transition-all text-xs flex flex-col gap-3 backdrop-blur-md",
            readiness.isReady
              ? "bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-500/30 shadow-xs"
              : "bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-amber-500/30 shadow-xs"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="font-heading font-bold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
              {readiness.isReady ? (
                <CheckCircle2 className="size-4 text-emerald-500" />
              ) : (
                <AlertCircle className="size-4 text-amber-500" />
              )}
              Readiness checklist:
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground">
              {readiness.isReady ? "Ready for submission" : "Action required"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-muted-foreground">
            {readiness.readyItems.map((item, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-medium text-xs shadow-2xs"
              >
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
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
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-destructive/10 border border-destructive/25 text-destructive font-medium text-xs hover:bg-destructive/20 hover:underline transition-all cursor-pointer shadow-2xs group"
                  >
                    <AlertCircle className="size-3.5 shrink-0" />
                    <span>{issue.message}</span>
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. CARD 1: REQUEST (Section 6) */}
      <section
        data-testid="review-card-request"
        className="rounded-2xl border border-border/70 bg-card/95 overflow-hidden shadow-sm backdrop-blur-md transition-all hover:border-secondary/40"
      >
        <div className="flex items-center justify-between p-4 sm:p-6 bg-muted/20 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <h5 className="font-heading text-lg uppercase font-semibold text-foreground">
                Request
              </h5>
              <span className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Organizational parameters & justification
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onJumpToStep(1)}
            className="h-9 px-3.5 text-xs sm:text-sm text-primary font-semibold border-primary/30 hover:bg-primary/10 cursor-pointer rounded-lg shadow-2xs gap-1.5"
            aria-label="Edit request details"
          >
            <Pencil className="size-3.5" />
            <span>Edit</span>
          </Button>
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-5 text-sm">
          {/* Code · Date · Organization Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-border/60 bg-muted/20 flex flex-col gap-1.5">
              <span className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">
                Requisition Code
              </span>
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-foreground text-sm sm:text-base">
                  {reqCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                  title="Copy Code"
                >
                  {copiedCode ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border/60 bg-muted/20 flex flex-col gap-1.5">
              <span className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">
                Date Created
              </span>
              <span className="font-semibold text-foreground text-sm sm:text-base flex items-center gap-2 mt-0.5">
                <Calendar className="size-4 text-secondary shrink-0" />
                <span>Created {formattedDate || reqDate}</span>
              </span>
            </div>

            <div className="p-4 rounded-xl border border-border/60 bg-muted/20 flex flex-col gap-1.5">
              <span className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">
                Organization Unit
              </span>
              <span className="font-semibold text-foreground text-sm sm:text-base flex items-center gap-2 mt-0.5 truncate" title={orgName}>
                <Building2 className="size-4 text-primary shrink-0" />
                <span className="truncate">{orgName}</span>
              </span>
            </div>
          </div>

          {/* Justification with Show all / Show less */}
          <div className="pt-4 border-t border-border/60 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-foreground font-semibold text-sm flex items-center gap-2">
                <FileCheck2 className="size-4 text-secondary" />
                Justification:
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {request.justification?.length || 0} / 500 characters
              </span>
            </div>
            <div className="p-4 rounded-xl border border-border/50 bg-muted/30">
              <p
                className={cn(
                  "text-foreground text-sm leading-relaxed",
                  !showAllJustification && "line-clamp-2"
                )}
              >
                {request.justification || "No justification entered."}
              </p>
              {request.justification && request.justification.length > 120 && (
                <button
                  type="button"
                  onClick={() => setShowAllJustification((v) => !v)}
                  className="text-primary hover:underline font-semibold mt-2.5 text-xs cursor-pointer inline-flex items-center gap-1"
                >
                  {showAllJustification ? "Show less" : "Show all"}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. CARD 2: LINES (read-only table with same columns as Step 2) */}
      <section
        data-testid="review-card-lines"
        className="rounded-2xl border border-border/70 bg-card/95 overflow-hidden shadow-sm backdrop-blur-md transition-all hover:border-secondary/40"
      >
        <div className="flex items-center justify-between p-4 sm:p-6 bg-muted/20 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <h5 className="font-heading text-lg uppercase font-semibold text-foreground">
                {`Lines (${request.lines.length})`}
              </h5>
              <span className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Configured headcount, working models, and compensation bands
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-9 px-3.5 text-xs sm:text-sm text-primary font-semibold border-primary/30 hover:bg-primary/10 cursor-pointer rounded-lg shadow-2xs gap-1.5"
            aria-label="Edit lines"
          >
            <Pencil className="size-3.5" />
            <span>Edit</span>
          </Button>
        </div>

        {/* Read-only Table of Lines */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-muted/30 text-muted-foreground font-bold text-xs uppercase tracking-wider border-b border-border/60">
              <tr>
                <th className="py-4 px-4 font-bold w-12 text-center">#</th>
                <th className="py-4 px-5 font-bold">Role & Category</th>
                <th className="py-4 px-4 font-bold">Model</th>
                <th className="py-4 px-4 font-bold text-center">Resources</th>
                <th className="py-4 px-5 font-bold">Salary range</th>
                <th className="py-4 px-4 font-bold text-center">Months</th>
                <th className="py-4 px-5 font-bold text-right">Line cost</th>
                <th className="py-4 px-4 font-bold text-right w-16">Action</th>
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
                  <tr key={line.id || index} className="hover:bg-muted/30 transition-colors">
                    <td className="py-4.5 px-4 font-mono text-muted-foreground font-bold text-center">
                      #{line.lineNo || index + 1}
                    </td>
                    <td className="py-4.5 px-5">
                      <div className="font-bold text-foreground text-sm sm:text-[15px]">
                        {roleName}
                      </div>
                      <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 mt-0.5">
                        <Briefcase className="size-3.5 text-secondary shrink-0" />
                        <span>{catName}</span>
                      </div>
                      {!status.isComplete && (
                        <div className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1 flex items-center gap-1">
                          <AlertCircle className="size-3.5 shrink-0" />
                          <span>Needs details: {status.missingItems.join(", ")}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-4.5 px-4">
                      <Badge variant="outline" className="text-xs font-semibold px-2.5 py-1 bg-muted/60 text-foreground border-border/80">
                        {modelName}
                      </Badge>
                    </td>
                    <td className="py-4.5 px-4 tabular-nums text-foreground font-semibold text-center">
                      <span className="inline-flex items-center gap-1 text-sm">
                        <Users className="size-3.5 text-muted-foreground shrink-0" />
                        <span>{`${resCount} ${resCount === 1 ? "resource" : "resources"}`}</span>
                      </span>
                    </td>
                    <td className="py-4.5 px-5">
                      <div className="font-bold text-foreground text-sm">
                        {gradeDisplay}
                      </div>
                      {costRes.working.maxSalary > 0 && (
                        <div className="text-xs text-muted-foreground mt-0.5">
                          up to {formatAmount(costRes.working.maxSalary)} / mo
                        </div>
                      )}
                    </td>
                    <td className="py-4.5 px-4 tabular-nums text-foreground font-semibold text-center">
                      <span className="inline-flex items-center gap-1 text-sm">
                        <Clock className="size-3.5 text-muted-foreground shrink-0" />
                        <span>{`${monthsCount} ${typeof monthsCount === "number" ? (monthsCount === 1 ? "month" : "months") : ""}`}</span>
                      </span>
                    </td>
                    <td className="py-4.5 px-5 text-right font-mono font-bold text-foreground text-sm sm:text-base">
                      {costRes.cost > 0 ? (
                        <TooltipProvider delayDuration={150}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-help underline decoration-dotted underline-offset-4 decoration-secondary/50 hover:text-secondary transition-colors">
                                <Amount value={costRes.cost} />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs p-2.5 rounded-xl shadow-lg border border-border/80">
                              <span className="font-semibold">{costRes.working.resources} resources</span> × {formatAmount(costRes.working.maxSalary)} × <span className="font-semibold">{costRes.working.months} months</span>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-4.5 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onJumpToStep(2, index)}
                        className="h-8 px-3 text-xs text-primary hover:bg-primary/10 cursor-pointer font-semibold rounded-lg"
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
        className="rounded-2xl border border-border/70 bg-card/95 overflow-hidden shadow-sm backdrop-blur-md transition-all hover:border-secondary/40"
      >
        <div className="flex items-center justify-between p-4 sm:p-6 bg-muted/20 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <h5 className="font-heading text-lg uppercase font-semibold text-foreground">
                Budget for approval
              </h5>
              <span className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Total fiscal commitment & line share allocation
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-9 px-3.5 text-xs sm:text-sm text-primary font-semibold border-primary/30 hover:bg-primary/10 cursor-pointer rounded-lg shadow-2xs gap-1.5"
            aria-label="Edit budget"
          >
            <Pencil className="size-3.5" />
            <span>Edit</span>
          </Button>
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-6 text-sm">
          {/* Key Figures Hero Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Hero Estimated Cost */}
            <div className="p-5 rounded-xl border border-secondary/30 bg-gradient-to-br from-secondary/15 via-secondary/10 to-transparent flex flex-col gap-2 shadow-2xs relative overflow-hidden group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-secondary animate-pulse" />
                  Estimated cost
                </span>
                <span className="text-[11px] font-semibold text-secondary px-2.5 py-0.5 rounded-md bg-secondary/15 border border-secondary/25">
                  AED
                </span>
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold font-heading text-foreground tracking-tight group-hover:scale-[1.01] transition-transform">
                <Amount value={summary.total} />
              </div>
              <span className="text-xs sm:text-sm text-muted-foreground">
                Total approved ceiling requested
              </span>
            </div>

            {/* Resources KPI */}
            <div className="p-5 rounded-xl border border-border/60 bg-muted/20 flex flex-col gap-2">
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Users className="size-3.5 text-secondary" />
                Resources
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold font-heading text-foreground tabular-nums">
                <NumberFlow value={summary.resources} />
              </div>
              <span className="text-xs sm:text-sm text-muted-foreground">
                Total headcount across all lines
              </span>
            </div>

            {/* Lines Costed KPI */}
            <div className="p-5 rounded-xl border border-border/60 bg-muted/20 flex flex-col gap-2">
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                Lines
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold font-heading text-foreground tabular-nums">
                <NumberFlow value={summary.linesCosted} /> of {request.lines.length}
              </div>
              <span className="text-xs sm:text-sm text-muted-foreground">
                {summary.linesCosted === request.lines.length ? "All lines costed" : `${summary.linesExcluded} pending configuration`}
              </span>
            </div>
          </div>

          {/* Stacked Cost by Line Bar & Legend */}
          <div className="space-y-3.5 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <TrendingUp className="size-4 text-secondary" />
                Cost by line:
              </span>
              {summary.sharePerLine.length > 0 && (
                <span className="text-xs sm:text-sm text-muted-foreground">
                  {summary.sharePerLine.length} role {summary.sharePerLine.length === 1 ? "share" : "shares"}
                </span>
              )}
            </div>

            {summary.sharePerLine.length > 0 ? (
              <>
                {/* Horizontal Stacked Bar */}
                <div
                  className="w-full h-4 rounded-full bg-muted/50 overflow-hidden flex p-0.5 border border-border/60 shadow-inner"
                  role="progressbar"
                  aria-label="Cost share by line"
                >
                  {summary.sharePerLine.map((item, idx) => {
                    const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                    return (
                      <div
                        key={item.lineId || idx}
                        style={{ width: `${item.sharePercentage}%` }}
                        className={cn("h-full transition-all first:rounded-l-full last:rounded-r-full", color.bg)}
                        title={`${item.designationName}: ${item.sharePercentage}% (${formatAmount(item.cost)})`}
                      />
                    );
                  })}
                </div>

                {/* Legend Grid Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                  {summary.sharePerLine.map((item, idx) => {
                    const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                    return (
                      <div
                        key={item.lineId || idx}
                        className="flex items-center justify-between p-3 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={cn("size-3 rounded-full shrink-0", color.dot)} />
                          <span className="font-semibold text-foreground truncate text-xs sm:text-sm">
                            {item.designationName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-muted border border-border/60 tabular-nums">
                            {item.sharePercentage}%
                          </span>
                          <span className="font-mono font-medium text-muted-foreground text-xs sm:text-sm">
                            · <Amount value={item.cost} />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-muted-foreground italic p-4 rounded-xl border border-border/40 bg-muted/20 text-center text-sm">
                No complete lines available to chart.
              </p>
            )}

            {/* Incomplete lines exclusion note */}
            {summary.linesExcluded > 0 && (
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-xs sm:text-sm text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" />
                <span>Needs details: {summary.linesExcluded} line{summary.linesExcluded > 1 ? "s" : ""} without a complete cost {summary.linesExcluded > 1 ? "are" : "is"} excluded from the estimated cost.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. CARD 4: WHO APPROVES (Section 6) */}
      <section
        data-testid="review-card-who-approves"
        className="rounded-2xl border border-border/70 bg-card/95 overflow-hidden shadow-sm backdrop-blur-md transition-all hover:border-secondary/40"
      >
        <div className="flex items-center justify-between p-4 sm:p-6 bg-muted/20 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <h5 className="font-heading text-lg uppercase font-semibold text-foreground">
                Who approves
              </h5>
              <span className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Governance routing & approval sequence
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onJumpToStep(2)}
            className="h-9 px-3.5 text-xs sm:text-sm text-primary font-semibold border-primary/30 hover:bg-primary/10 cursor-pointer rounded-lg shadow-2xs gap-1.5"
            aria-label="Edit approver route"
          >
            <Pencil className="size-3.5" />
            <span>Edit</span>
          </Button>
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-5 text-sm">
          {/* Reapproval Route */}
          <div className="p-5 rounded-xl border border-border/60 bg-muted/20">
            {liveRouteLoading && !liveRoute ? (
              <div className="flex flex-col gap-3 py-2" aria-label="Loading approval route">
                <div className="flex items-center gap-2 mb-1">
                  <Loader2 className="size-3.5 text-secondary animate-spin shrink-0" />
                  <span className="text-xs text-muted-foreground font-medium">Loading approval route…</span>
                </div>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="size-8 rounded-full bg-muted/60 animate-pulse shrink-0" />
                    <div className="flex-1 flex flex-col gap-1.5">
                      <div className="h-3 bg-muted/60 animate-pulse rounded-full w-1/3" />
                      <div className="h-2.5 bg-muted/40 animate-pulse rounded-full w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ReapprovalRoute
                route={liveRoute || overallRoute}
                variant="after-submit"
                title="Approval Progression"
              />
            )}
          </div>

          {/* Declining Consequence Sentence */}
          <div className="p-4 rounded-xl border border-border/60 bg-muted/30 flex items-center justify-between gap-4">
            <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
              Declining at any stage closes the request. Next step: Procurement.
            </p>
            <span className="text-xs font-semibold text-secondary px-3 py-1 rounded-md bg-secondary/10 border border-secondary/20 shrink-0 inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-secondary" />
              SLA: 3–5 days
            </span>
          </div>
        </div>
      </section>

      {/* 6. SEND CONFIRMATION MODAL (Section 6 Four Points) */}
      <AlertDialog open={isModalOpen} onOpenChange={setModalOpen}>
        <AlertDialogContent className="sm:max-w-lg p-0 overflow-y-auto rounded-2xl border-border/80 shadow-2xl">
          {/* Brand trim line */}
          <div className="h-1.5 bg-gradient-to-r from-secondary via-accent to-primary" />

          <div className="p-6 pb-2">
            <AlertDialogHeader>
              <div className="size-11 rounded-xl bg-secondary/15 border border-secondary/30 flex items-center justify-center text-secondary mb-3 shadow-2xs">
                <Send className="size-5" />
              </div>
              <AlertDialogTitle className="font-heading text-lg sm:text-xl font-bold text-foreground">
                Send requisition for approval?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs text-muted-foreground mt-1">
                Please review the following confirmation details before submitting:
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="flex flex-col gap-3 pt-4 text-xs">
              {/* 1. What is sent */}
              <div className="p-3.5 rounded-xl bg-secondary/10 border border-secondary/25 flex flex-col gap-1.5">
                <span className="font-bold text-secondary text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <FileCheck2 className="size-3.5 text-secondary" />
                  1. What is sent:
                </span>
                <span className="text-muted-foreground text-xs">
                  <strong className="text-foreground">{reqCode}</strong> · {`${request.lines.length} ${request.lines.length === 1 ? "line" : "lines"}`} · Total{" "}
                  <span className="font-mono font-bold text-foreground">
                    <Amount value={summary.total} />
                  </span>
                </span>
              </div>

              {/* 2. Budget requested for approval */}
              <div className="p-3 rounded-xl border border-border/60 bg-muted/20 flex items-start gap-2.5">
                <span className="font-bold text-primary shrink-0 text-sm">2.</span>
                <span className="text-muted-foreground text-xs leading-relaxed">
                  <strong className="text-foreground font-semibold">The budget is requested for approval</strong> and will be reserved across designated fiscal periods.
                </span>
              </div>

              {/* 3. Who it goes to first */}
              <div className="p-3 rounded-xl border border-border/60 bg-muted/20 flex items-start gap-2.5">
                <span className="font-bold text-primary shrink-0 text-sm">3.</span>
                <span className="text-muted-foreground text-xs leading-relaxed">
                  Routes first to <strong className="text-foreground font-semibold">Line Manager</strong> for initial organizational review.
                </span>
              </div>

              {/* 4. Non-editable after HR approval */}
              <div className="p-3 rounded-xl border border-border/60 bg-muted/20 flex items-start gap-2.5">
                <span className="font-bold text-primary shrink-0 text-sm flex items-center gap-1">
                  <Lock className="size-3.5 text-primary" />
                  4.
                </span>
                <span className="text-muted-foreground text-xs leading-relaxed">
                  A requisition <strong className="text-foreground font-semibold">cannot be edited once HR has approved it</strong>.
                </span>
              </div>
            </div>
          </div>

          <AlertDialogFooter className="gap-2 sm:gap-0 p-6 pt-4 border-t border-border/60 bg-muted/10">
            <Button data-confirm-cancel=""
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] px-5 text-xs font-semibold cursor-pointer rounded-lg border-border/80"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={isSubmitting}
              onClick={handleConfirmSend}
              className="min-h-[42px] px-6 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground font-bold text-xs cursor-pointer rounded-lg shadow-sm gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              <span>{isSubmitting ? "Sending…" : "Send request"}</span>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 7. ESTIMATE CHANGED MODAL (Scenario S4) */}
      <AlertDialog open={estimateChangedModalOpen} onOpenChange={setEstimateChangedModalOpen}>
        <AlertDialogContent
          data-testid="estimate-changed-modal"
          className="sm:max-w-lg p-0 overflow-y-auto rounded-2xl border-border/80 shadow-2xl"
        >
          <div className="h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />
          <div className="p-6">
            <AlertDialogHeader>
              <div className="size-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 mb-3 shadow-2xs">
                <AlertCircle className="size-5" />
              </div>
              <AlertDialogTitle className="font-heading text-lg sm:text-xl font-bold text-foreground">
                Estimate Changed
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs text-muted-foreground mt-1">
                Salary bands were updated while drafting. Review the updated total before confirming submission.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {estimateChangedData && (
              <div className="flex flex-col gap-3 pt-4 text-xs">
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col gap-2">
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Previous Total:</span>
                    <span className="font-mono font-semibold line-through text-muted-foreground">
                      {formatAmount(estimateChangedData.oldTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-foreground font-bold text-sm">
                    <span>New Total:</span>
                    <span className="font-mono text-amber-500 text-base">
                      {formatAmount(estimateChangedData.newTotal)}
                    </span>
                  </div>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  No changes were saved. Would you like to confirm and submit with the updated estimate of {formatAmount(estimateChangedData.newTotal)}?
                </p>
              </div>
            )}
          </div>

          <AlertDialogFooter className="gap-2 sm:gap-0 p-6 pt-4 border-t border-border/60 bg-muted/10">
            <Button data-confirm-cancel=""
              type="button"
              variant="outline"
              onClick={() => {
                setEstimateChangedModalOpen(false);
                onJumpToStep(2);
              }}
              className="min-h-[42px] px-5 text-xs font-semibold cursor-pointer rounded-lg border-border/80"
            >
              Review Lines
            </Button>
            <Button
              type="button"
              variant="default"
              data-testid="confirm-estimate-changed-submit"
              disabled={isSubmitting}
              onClick={async () => {
                if (!estimateChangedData) return;
                setIsSubmitting(true);
                try {
                  const result = await submitRequisition(
                    request,
                    idempotencyKeyRef.current || `idemp-${Date.now()}`,
                    estimateChangedData.newTotal,
                  );
                  queryClient.invalidateQueries({ queryKey: ["requisition-list-api"] });
                  queryClient.invalidateQueries({ queryKey: ["requisition-summary-api"] });
                  setEstimateChangedModalOpen(false);
                  toast.success("Sent for approval with updated estimate.");
                  if (onConfirmSent) {
                    onConfirmSent(result);
                  } else {
                    router.push("/app/requests");
                  }
                } catch (e: any) {
                  toast.error(e?.message || "Failed to submit with updated estimate.");
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className="min-h-[42px] px-6 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold text-xs cursor-pointer rounded-lg shadow-sm gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>{isSubmitting ? "Submitting…" : "Confirm & Submit"}</span>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

