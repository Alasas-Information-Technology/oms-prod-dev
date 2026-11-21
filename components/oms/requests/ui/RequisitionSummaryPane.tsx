"use client";

import { Amount } from "@/components/budget/Amount";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getRequisitionHref, requestSummary } from "@/lib/requisition/mock-service";
import { cn } from "@/lib/utils";
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  ExternalLink,
  Flag,
  Layers,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { RequisitionSummaryResponseDto } from "@/lib/requisition/requests-api";
import { useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";
import { ApprovalRoute, NextActionButton } from "@/components/approval";
import { InstanceRouteStep, RouteStepTask, StepState } from "@/lib/approval/types";

export interface RequisitionSummaryPaneProps {
  request?: RequisitionDetail | null;
  summaryData?: RequisitionSummaryResponseDto | null;
  isLoading?: boolean;
  personaRole?: string;
  personaId?: string;
  onClose?: () => void;
  className?: string;
}

export interface SummaryDesignationItem {
  code: string;
  name: string;
  salaryMin: number;
  salaryMax: number;
  positions: number;
  months?: number;
  estimatedCost?: number;
  grades?: { code: string; min?: number; max?: number }[];
  maxSalary?: number;
  deployment?: string;
  status?: string;
  closed?: boolean;
}

type BudgetMetricKey = "budget" | "consumed" | "available" | "inApproval";

const BUDGET_METRIC_CONFIG: Record<
  BudgetMetricKey,
  {
    label: string;
    dotColor?: string;
    activeRing: string;
    textClass?: string;
    getValue: (b: { budget: number; consumed: number; available: number; inApproval: number }) => number;
    explanation: (pcts: { consumed: number; available: number; inApproval: number }) => React.ReactNode;
  }
> = {
  budget: {
    label: "Total Budget",
    activeRing: "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs",
    getValue: (b) => b.budget,
    explanation: () => (
      <span>
        <strong className="text-foreground">Total Budget:</strong> Allocated line funds approved for the department.
      </span>
    ),
  },
  consumed: {
    label: "Consumed",
    dotColor: "bg-primary",
    activeRing: "border-primary bg-primary/10 ring-2 ring-primary/20 shadow-xs",
    getValue: (b) => b.consumed,
    explanation: ({ consumed }) => (
      <span>
        <strong className="text-foreground">Consumed:</strong> {consumed}% of budget already locked and drawn.
      </span>
    ),
  },
  available: {
    label: "Available",
    dotColor: "bg-emerald-500",
    activeRing: "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20 shadow-xs",
    textClass: "text-emerald-600 dark:text-emerald-400",
    getValue: (b) => b.available,
    explanation: ({ available }) => (
      <span>
        <strong className="text-foreground">Available:</strong> {available}% unencumbered balance remaining.
      </span>
    ),
  },
  inApproval: {
    label: "In Approval",
    dotColor: "bg-amber-500",
    activeRing: "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20 shadow-xs",
    textClass: "text-amber-600 dark:text-amber-400",
    getValue: (b) => b.inApproval,
    explanation: ({ inApproval }) => (
      <span>
        <strong className="text-foreground">In Approval:</strong> {inApproval}% currently earmarked across pending requisitions.
      </span>
    ),
  },
};

function SalaryRange({ min = 0, max = 0, fallback = 0 }: { min?: number; max?: number; fallback?: number }) {
  if (min > 0 && max > 0 && min !== max) {
    return (
      <>
        <Amount value={min} decimals={0} /> – <Amount value={max} decimals={0} />
      </>
    );
  }
  return <Amount value={max || min || fallback} decimals={0} />;
}

export function RequisitionSummaryPane({
  request,
  summaryData,
  isLoading = false,
  personaRole,
  personaId,
  onClose,
  className,
}: RequisitionSummaryPaneProps) {
  const router = useRouter();

  const [copied, setCopied] = useState(false);
  const [selectedBudgetMetric, setSelectedBudgetMetric] = useState<BudgetMetricKey | null>(null);
  const [expandedDesignationIdx, setExpandedDesignationIdx] = useState<number | null>(null);
  const [isOverBudgetExpanded, setIsOverBudgetExpanded] = useState(false);

  const summary = useMemo(() => {
    if (summaryData) {
      const tabLower = summaryData.status.tab.toLowerCase();
      const code =
        tabLower === "approved"
          ? "approved"
          : tabLower === "rejected"
            ? "rejected"
            : tabLower === "require_action" || tabLower === "requireaction"
              ? "requireAction"
              : "inProcess";

      const totalReq = summaryData.budget.requested;
      const consumed = summaryData.budget.consumed;
      const inApproval = summaryData.budget.held;
      const available = summaryData.budget.unallocated;

      const lines = summaryData.lines.map((l) => {
        const gradeMin =
          l.grades && l.grades.length > 0
            ? Math.min(...l.grades.map((g) => g.min))
            : l.maxSalary || 0;
        const gradeMax =
          l.maxSalary ||
          (l.grades && l.grades.length > 0
            ? Math.max(...l.grades.map((g) => g.max))
            : 0);

        return {
          code: l.designation?.code || `DSG-${l.lineNo}`,
          name: l.designation?.name || "Role",
          salaryMin: gradeMin,
          salaryMax: gradeMax,
          positions: l.resources,
          months: l.months || 12,
          estimatedCost: l.cost,
          grades: l.grades,
          maxSalary: l.maxSalary,
          deployment: l.deployment?.name,
          status: l.status.label,
          closed: l.closed,
        };
      });

      const activeLines = lines.filter((l) => !l.closed);
      const monthlyMinTotal = activeLines.reduce(
        (acc, l) => acc + l.salaryMin * l.positions,
        0
      );
      const monthlyMaxTotal = activeLines.reduce(
        (acc, l) => acc + l.salaryMax * l.positions,
        0
      );

      return {
        id: summaryData.id,
        requestNo: summaryData.requestNo,
        title: summaryData.title,
        status: {
          code,
          label: summaryData.status.label,
        },
        level: summaryData.level
          ? {
            current: summaryData.level.current,
            of: summaryData.level.of,
          }
          : { current: 1, of: 1 },
        budget: {
          budget: totalReq,
          consumed,
          inApproval,
          available,
          isUnbudgeted: !summaryData.budget.budgetLine && !totalReq,
          over: false,
          overAmount: 0,
          budgetLine: summaryData.budget.budgetLine,
          stages: summaryData.budget.stages,
        },
        resources: summaryData.resources.requested,
        resourcesFilled: summaryData.resources.filled,
        designations: lines,
        monthlyCompensation: {
          min: monthlyMinTotal,
          max: monthlyMaxTotal,
        },
        totalBudget: {
          min: monthlyMinTotal,
          max: monthlyMaxTotal,
        },
        estimate: summaryData.estimate,
        route: summaryData.route.map((r) => ({
          step: r.step,
          stage: r.type,
          label: r.type.replace(/_/g, " "),
          role: r.type,
          state: r.state === "PENDING"
            ? "CURRENT"
            : r.state === "DONE"
              ? "DONE"
              : r.state === "SKIPPED"
                ? "NOT_REQUIRED"
                : "UPCOMING",
          user: r.approver ? { name: r.approver.name } : undefined,
          consequence: undefined,
        })),
        primaryAction: summaryData.primaryAction,
      };
    }
    if (request) {
      const fallback = requestSummary(request, undefined, personaRole, personaId);
      if (!fallback) return null;
      return {
        ...fallback,
        designations: fallback.designations as SummaryDesignationItem[],
      };
    }
    return null;
  }, [summaryData, request, personaRole, personaId]);

  const approvalRouteSteps: InstanceRouteStep[] = useMemo(() => {
    return (summary?.route || []).map((step, idx) => {
      const isDone = step.state === "DONE";
      const isCurrent = step.state === "CURRENT";
      const isNotReq = step.state === "NOT_REQUIRED";
      const isSkipped = step.state === "SKIPPED";

      let state: StepState = "QUEUED";
      if (isDone) state = "DONE";
      else if (isCurrent) state = "PENDING";
      else if (isNotReq) state = "NOT_REQUIRED";
      else if (isSkipped) state = "SKIPPED";

      const stepName =
        step.label || step.role || step.stage?.replace(/_/g, " ") || `Step ${idx + 1}`;

      const tasks: RouteStepTask[] = step.user
        ? [
          {
            assignee: {
              id: (step.user as { id?: string })?.id || String(idx),
              name: step.user.name || "Reviewer",
            },
            status: isDone ? "APPROVED" : isCurrent ? "PENDING" : "WAITING",
            decidedAt: (step as { decidedAt?: string | null }).decidedAt || null,
            comment: (step as { comments?: string | null }).comments || null,
          },
        ]
        : [];

      return {
        stage: idx + 1,
        stepKey: `step-${idx + 1}`,
        name: stepName,
        kind: "APPROVAL",
        state,
        tasks,
      };
    });
  }, [summary?.route]);

  if (isLoading && !summary) {
    return (
      <aside
        aria-label="Loading requisition summary"
        className={cn(
          "h-full w-full rounded-xl border border-border/80 bg-card p-8 flex flex-col items-center justify-center text-center text-muted-foreground min-h-[400px] shadow-xs",
          className
        )}
      >
        <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin mb-3" />
        <h3 className="text-sm font-semibold text-foreground">Loading summary...</h3>
      </aside>
    );
  }

  if (!summary) {
    return (
      <aside
        aria-label="Requisition summary"
        className={cn(
          "h-full w-full rounded-xl border border-border/80 bg-card p-8 flex flex-col items-center justify-center text-center text-muted-foreground min-h-[400px] shadow-xs",
          className
        )}
      >
        <div className="size-12 rounded-full bg-muted/80 border border-border/60 flex items-center justify-center text-muted-foreground/70 mb-3 shadow-2xs">
          <Layers className="size-6" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">No requisition selected</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-[220px]">
          Select any requisition from the list to review its action summary, budget, and approval route.
        </p>
      </aside>
    );
  }

  const statusTab = summary.status.code || "inProcess";
  const statusStyles: Record<string, { dot: string; badge: string }> = {
    approved: {
      dot: "bg-emerald-500",
      badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    },
    rejected: {
      dot: "bg-red-500",
      badge: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30",
    },
    requireAction: {
      dot: "bg-amber-500",
      badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
    },
    inProcess: {
      dot: "bg-blue-600",
      badge: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30",
    },
  };
  const activeStatusStyle = statusStyles[statusTab] || statusStyles.inProcess;

  const totalBudget =
    summary.budget.budget ||
    summary.budget.consumed + summary.budget.inApproval + summary.budget.available;
  const consumedPct =
    totalBudget > 0 ? Math.min(100, Math.round((summary.budget.consumed / totalBudget) * 100)) : 0;
  const inApprovalPct =
    totalBudget > 0
      ? Math.min(100 - consumedPct, Math.round((summary.budget.inApproval / totalBudget) * 100))
      : 0;
  const availablePct = Math.max(0, 100 - consumedPct - inApprovalPct);

  const handleCopyRequestNo = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary.requestNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenFull = () => {
    const targetId = summaryData?.id || request?.id;
    if (!targetId) return;
    if ((request as { isLocalDraft?: boolean })?.isLocalDraft || summaryData?.primaryAction?.code === "EDIT_DRAFT") {
      router.push(`/app/requests/${encodeURIComponent(targetId)}/edit`);
      return;
    }
    if (request) {
      router.push(getRequisitionHref(request));
      return;
    }
    router.push(`/app/requests/${targetId}`);
  };

  const deptName =
    summaryData?.department?.name ||
    request?.role?.orgUnit?.name ||
    request?.lines?.[0]?.assignment?.departmentOrgUnitId ||
    "Digital Security";

  let formattedDate: string | null = null;
  const rawDate = summaryData?.submittedAt || summaryData?.dateCreated || request?.createdAt;
  if (rawDate) {
    try {
      const d = new Date(rawDate);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        });
      }
    } catch { }
  }

  const progressSegments = [
    { key: "consumed" as const, pct: consumedPct, bg: "bg-primary", ring: "ring-primary", dot: "bg-primary", value: summary.budget.consumed, label: "Consumed" },
    { key: "inApproval" as const, pct: inApprovalPct, bg: "bg-amber-500", ring: "ring-amber-500", dot: "bg-amber-500", value: summary.budget.inApproval, label: "In approval" },
    { key: "available" as const, pct: availablePct, bg: "bg-emerald-500/70", ring: "ring-emerald-500", dot: "bg-emerald-500/80", value: summary.budget.available, label: "Available" },
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        aria-label={`Action summary for ${summary.requestNo}`}
        className={cn(
          "bg-card shadow-xs flex flex-col overflow-hidden text-foreground text-sm",
          className
        )}
      >
        {/* ── 1. HEADER ── */}
        <div className="shadow-lg p-5 pb-4.5 bg-gradient-to-b from-card via-card/95 to-muted/20 border-b border-border/75 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary ring-4 ring-primary/15 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground/90">
                Action Summary
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleCopyRequestNo}
                    className={cn(
                      "group inline-flex items-center justify-center size-6 rounded-full border text-xs font-semibold transition-all duration-150 shadow-xs cursor-pointer hover:scale-105 active:scale-95",
                      copied
                        ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shadow-emerald-500/30"
                        : "border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 hover:border-emerald-500/60 shadow-emerald-500/10"
                    )}
                    aria-label="Copy request number"
                  >
                    {copied ? (
                      <Check className="size-3.5 text-emerald-600 dark:text-emerald-300 stroke-[2.5] drop-shadow-[0_0_6px_rgba(16,185,129,0.7)] animate-in zoom-in-75 duration-150" />
                    ) : (
                      <Copy className="size-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.2] drop-shadow-[0_0_4px_rgba(16,185,129,0.5)] group-hover:drop-shadow-[0_0_6px_rgba(16,185,129,0.85)] transition-all duration-150" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {copied ? "Copied to clipboard!" : `Click to copy ${summary.requestNo}`}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleOpenFull}
                    className="group inline-flex items-center justify-center size-6 rounded-full border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 hover:border-amber-500/60 text-amber-600 dark:text-amber-400 transition-all duration-150 shadow-xs shadow-amber-500/10 hover:shadow-amber-500/25 hover:scale-105 active:scale-95 cursor-pointer"
                    aria-label="Open full request detail"
                  >
                    <ExternalLink className="size-3.5 text-amber-600 dark:text-amber-400 stroke-[2.2] drop-shadow-[0_0_4px_rgba(245,158,11,0.5)] group-hover:drop-shadow-[0_0_6px_rgba(245,158,11,0.85)] transition-all duration-150" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  Open full request
                </TooltipContent>
              </Tooltip>

              {onClose && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={onClose}
                      className="group inline-flex items-center justify-center size-6 rounded-full border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 hover:border-rose-500/60 text-rose-600 dark:text-rose-400 transition-all duration-150 shadow-xs shadow-rose-500/10 hover:shadow-rose-500/25 hover:scale-105 active:scale-95 cursor-pointer"
                      aria-label="Close summary pane"
                    >
                      <X className="size-3.5 text-rose-600 dark:text-rose-400 stroke-[2.2] drop-shadow-[0_0_4px_rgba(244,63,94,0.5)] group-hover:drop-shadow-[0_0_6px_rgba(244,63,94,0.85)] transition-all duration-150" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    Close summary
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>

          {/* Requisition Title & Metadata Strip */}
          <div className="mt-3.5 space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold text-foreground tracking-tight leading-snug">
              {summary.title}
            </h2>
            <div className="flex items-center gap-2 text-xs sm:text-[13px] text-muted-foreground flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Building2 className="size-4 text-muted-foreground/70 shrink-0" />
                <span className="truncate max-w-[200px]">{deptName}</span>
              </span>

              {(summaryData?.requestor?.name || request?.requestorName) && (
                <>
                  <span className="text-muted-foreground/40 select-none">·</span>
                  <span className="font-medium text-muted-foreground/85 truncate max-w-[150px]">
                    {summaryData?.requestor?.name || request?.requestorName}
                  </span>
                </>
              )}

              {formattedDate && (
                <>
                  <span className="text-muted-foreground/40 select-none">·</span>
                  <span className="text-muted-foreground/75 tabular-nums">
                    {formattedDate}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Status and Stepped Approval Stage Row */}
          <div className="mt-4 flex items-center justify-between gap-3 pt-3.5 border-t border-border/60">
            <div
              className={cn(
                "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold border shadow-2xs tracking-tight transition-all",
                activeStatusStyle.badge
              )}
            >
              <span className="relative flex size-2 shrink-0 items-center justify-center">
                <span className={cn("size-2 rounded-full", activeStatusStyle.dot)} />
              </span>
              <span>{summary.status.label}</span>
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border/75 text-xs sm:text-[13px] shadow-2xs cursor-default">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Stage
                  </span>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {Array.from({ length: summary.level.of }).map((_, i) => {
                      const stepNum = i + 1;
                      const isCompleted = stepNum < summary.level.current;
                      const isCurrent = stepNum === summary.level.current;
                      return (
                        <span
                          key={stepNum}
                          className={cn(
                            "transition-all duration-200",
                            isCurrent
                              ? "h-2 w-4 rounded-full bg-secondary"
                              : isCompleted
                                ? "h-2 w-2 rounded-full bg-secondary/50"
                                : "h-2 w-2 rounded-full bg-muted-foreground/20"
                          )}
                        />
                      );
                    })}
                  </div>
                  <span className="font-bold text-foreground tabular-nums text-xs sm:text-[13px]">
                    {summary.level.current} of {summary.level.of}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                Approval stage {summary.level.current} of {summary.level.of}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* ── SCROLLABLE BODY ── */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* ── 2. BUDGET SECTION ── */}
          <section aria-labelledby="section-budget" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
                <Coins className="size-4 text-muted-foreground/80" />
                <span id="section-budget">Budget Overview</span>
              </div>

              {summary.budget.over && (
                <button
                  type="button"
                  onClick={() => setIsOverBudgetExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-warning bg-warning/10 hover:bg-warning/20 border border-warning/25 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                >
                  <Flag className="size-3.5 text-warning shrink-0" />
                  <span>Over budget</span>
                  {isOverBudgetExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                </button>
              )}
            </div>

            {summary.budget.over && isOverBudgetExpanded && (
              <div className="rounded-lg bg-warning/10 border border-warning/30 p-3.5 text-xs sm:text-[13px] text-warning-foreground space-y-1.5 animate-in fade-in duration-200">
                <div className="font-semibold text-warning flex items-center gap-1.5 text-sm">
                  <Flag className="size-4" />
                  <span>Budget Variance Alert</span>
                </div>
                <p className="text-muted-foreground text-xs sm:text-[13px] leading-relaxed">
                  This requisition exceeds the department&apos;s allocated budget line. It will require an Unbudgeted HR and Finance approval route before positions can be provisioned.
                </p>
              </div>
            )}

            {summary.budget.isUnbudgeted ? (
              <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20 text-xs sm:text-[13px] text-muted-foreground italic">
                Budget not assigned yet
              </div>
            ) : (
              <>
                {/* 4 Figures Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  {(["budget", "consumed", "available", "inApproval"] as const).map((key) => {
                    const cfg = BUDGET_METRIC_CONFIG[key];
                    const isSelected = selectedBudgetMetric === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedBudgetMetric(isSelected ? null : key)}
                        className={cn(
                          "rounded-lg border p-3 space-y-1.5 text-left transition-all cursor-pointer",
                          isSelected ? cfg.activeRing : "border-border/60 bg-muted/25 hover:bg-muted/40 hover:border-border"
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                          {cfg.dotColor && <span className={cn("size-2 rounded-full", cfg.dotColor)} />}
                          {cfg.label}
                        </span>
                        <Amount
                          value={cfg.getValue(summary.budget)}
                          className={cn("text-base sm:text-lg font-bold tabular-nums block", cfg.textClass || "text-foreground")}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Explanation on Click */}
                {selectedBudgetMetric && (
                  <div className="rounded-md bg-muted/50 border border-border/70 p-3 text-xs sm:text-[13px] text-muted-foreground flex items-center justify-between gap-2 animate-in fade-in duration-150">
                    <div>{BUDGET_METRIC_CONFIG[selectedBudgetMetric].explanation({ consumed: consumedPct, available: availablePct, inApproval: inApprovalPct })}</div>
                    <button
                      type="button"
                      onClick={() => setSelectedBudgetMetric(null)}
                      className="text-xs text-primary hover:underline font-semibold shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {/* Three-Part Progress Bar */}
                <div className="space-y-2 pt-1">
                  <div
                    className="h-3.5 w-full rounded-full bg-muted/60 overflow-hidden flex gap-0.5 p-0.5 border border-border/50 shadow-2xs select-none"
                    role="progressbar"
                    aria-valuenow={consumedPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    {progressSegments.map(({ key, pct, bg, ring, value, label }) => (
                      <Tooltip key={key}>
                        <TooltipTrigger asChild>
                          <div
                            style={{ width: `${pct}%` }}
                            onClick={() => setSelectedBudgetMetric(key)}
                            className={cn(
                              bg,
                              "h-full rounded-full transition-all cursor-pointer hover:brightness-110",
                              selectedBudgetMetric === key && `ring-2 ${ring} ring-offset-1`
                            )}
                          />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          {label}: AED {(value / 100).toLocaleString()} ({pct}%)
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground px-0.5">
                    {progressSegments.map(({ key, pct, dot, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedBudgetMetric(key)}
                        className="flex items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer"
                      >
                        <span className={cn("size-2 rounded-full", dot)} />
                        {label} ({pct}%)
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          <div className="h-px w-full bg-border/60" />

          {/* ── 3. RESOURCES & DESIGNATIONS ── */}
          <section aria-labelledby="section-resources" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
                <Users className="size-4 text-muted-foreground/80" />
                <span id="section-resources">Resources</span>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center px-3 py-1 rounded-md bg-muted/60 border border-border/60 text-xs sm:text-[13px] font-bold text-foreground tabular-nums cursor-default">
                    {summary.resources} positions ({summary.resourcesFilled || 0} filled)
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {summary.resources} requested positions · {summary.resourcesFilled || 0} currently active/filled
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Designations
                </span>
                <span className="text-xs text-muted-foreground">Click to inspect details</span>
              </div>

              <div className="space-y-2.5">
                {summary.designations.map((d, idx) => {
                  const isExpanded = expandedDesignationIdx === idx;
                  const matchingLine = request?.lines?.[idx] || request?.lines?.[0];
                  const summaryLine = summaryData?.lines?.[idx] || summaryData?.lines?.[0];
                  const deploymentName =
                    summaryLine?.deployment?.name ||
                    matchingLine?.deployment?.name ||
                    (matchingLine?.assignment?.isRemoteOrHybrid ? "Hybrid" : "On-site");
                  const workSettings =
                    matchingLine?.deployment?.workSettings ||
                    (matchingLine?.assignment?.isRemoteOrHybrid
                      ? "3 days on-site / 2 days remote"
                      : "Full-time on-premises");
                  const gradeCode = summaryLine?.grades?.[0]?.code || matchingLine?.grade?.code || "G6";
                  const duration = summaryLine?.months || matchingLine?.assignment?.durationMonths || 12;
                  const location = matchingLine?.assignment?.location || "DIEZ Headquarters, Dubai";
                  const fundingRouteLabel =
                    matchingLine?.fundingRoute?.label ||
                    (matchingLine?.fundingRoute?.code === "UNBUDGETED" ? "Unbudgeted Reserve" : "Budgeted Pool");
                  const candidateRouteLabel = matchingLine?.candidateRoute?.label || "Open sourcing";
                  const justification =
                    summaryData?.justification ||
                    matchingLine?.lineJustification ||
                    matchingLine?.justification ||
                    request?.role?.justification;
                  const skills = request?.roleDetails?.keySkills || [];
                  const lineEstimate =
                    summaryLine?.cost ||
                    matchingLine?.budget?.estimate ||
                    ((d.salaryMax || 3000000) * duration * d.positions);

                  return (
                    <div
                      key={`${d.code}-${idx}`}
                      className={cn(
                        "rounded-xl border transition-all duration-200 overflow-hidden",
                        isExpanded
                          ? "border-primary/40 bg-card shadow-sm ring-1 ring-primary/20"
                          : "border-border/80 bg-card/90 hover:bg-card hover:border-primary/30 hover:shadow-xs"
                      )}
                    >
                      {/* Compact Button */}
                      <button
                        type="button"
                        onClick={() => setExpandedDesignationIdx(isExpanded ? null : idx)}
                        className="w-full p-3.5 sm:p-4 text-left cursor-pointer group hover:bg-muted/20 transition-colors"
                        aria-expanded={isExpanded}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-foreground text-sm sm:text-[15px] leading-tight">
                                {d.name}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-muted text-[11px] font-semibold text-muted-foreground border border-border/50 shrink-0">
                                Grade {gradeCode}
                              </span>
                            </div>

                            <div className="text-xs sm:text-[13px] text-muted-foreground flex items-center gap-2 tabular-nums flex-wrap">
                              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                                <span className="text-[11px] font-medium text-muted-foreground">Monthly:</span>
                                <SalaryRange min={d.salaryMin} max={d.salaryMax} />
                                <span className="text-muted-foreground/70 font-normal">/ mo</span>
                              </span>
                              <span className="text-muted-foreground/30">·</span>
                              <span>{deploymentName}</span>
                              <span className="text-muted-foreground/30">·</span>
                              <span>{duration} mos</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 font-bold text-primary text-xs whitespace-nowrap">
                              ×{d.positions} {d.positions === 1 ? "position" : "positions"}
                            </span>
                            <div className="size-6 flex items-center justify-center text-muted-foreground group-hover:text-foreground transition-colors">
                              {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                            </div>
                          </div>
                        </div>
                      </button>

                      {/* Expanded Specification Details */}
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-border/60 bg-muted/15 space-y-3 text-xs sm:text-[13px] animate-in fade-in duration-200">
                          <div className="rounded-lg border border-border/70 bg-card divide-y divide-border/50 overflow-hidden shadow-2xs">
                            <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                              <span className="text-muted-foreground font-medium text-xs shrink-0">Monthly Range</span>
                              <div className="text-right">
                                <span className="font-bold text-foreground tabular-nums text-xs sm:text-[13px]">
                                  <SalaryRange min={d.salaryMin} max={d.salaryMax} />
                                </span>
                                <span className="text-muted-foreground/70 text-[11px] ml-1">/ mo per pos</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                              <div>
                                <span className="text-muted-foreground font-medium text-xs block">Line Total</span>
                                <span className="text-[11px] text-muted-foreground/80">
                                  ×{d.positions} {d.positions === 1 ? "position" : "positions"} · {duration} mos
                                </span>
                              </div>
                              <Amount value={lineEstimate} className="font-bold text-foreground tabular-nums text-xs sm:text-[13px]" />
                            </div>

                            <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                              <span className="text-muted-foreground font-medium text-xs shrink-0">Workplace Model</span>
                              <div className="text-right">
                                <span className="font-semibold text-foreground text-xs sm:text-[13px]">{deploymentName}</span>
                                {workSettings && workSettings !== deploymentName && (
                                  <span className="text-[11px] text-muted-foreground block">{workSettings}</span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                              <span className="text-muted-foreground font-medium text-xs shrink-0">Tenure & Location</span>
                              <div className="text-right">
                                <span className="font-semibold text-foreground text-xs sm:text-[13px]">{duration} Months</span>
                                <span className="text-[11px] text-muted-foreground block">{location}</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                              <span className="text-muted-foreground font-medium text-xs shrink-0">Funding & Sourcing</span>
                              <div className="text-right text-xs">
                                <span className="font-semibold text-foreground">{fundingRouteLabel}</span>
                                <span className="text-muted-foreground/40 mx-1">·</span>
                                <span className="text-muted-foreground">{candidateRouteLabel}</span>
                                {matchingLine?.budget?.lineName && (
                                  <span className="text-[11px] text-muted-foreground/80 block mt-0.5">
                                    {matchingLine.budget.lineName}
                                  </span>
                                )}
                              </div>
                            </div>

                            {justification && (
                              <div className="px-3.5 py-2.5 space-y-1.5">
                                <span className="text-muted-foreground font-medium text-xs block">Justification</span>
                                <p className="text-xs text-foreground/90 leading-relaxed italic bg-muted/30 p-2.5 rounded border border-border/40">
                                  &ldquo;{justification}&rdquo;
                                </p>
                              </div>
                            )}

                            {skills.length > 0 && (
                              <div className="px-3.5 py-2.5 space-y-1.5">
                                <span className="text-muted-foreground font-medium text-xs block">Required Skills</span>
                                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                  {skills.map((skill, sIdx) => (
                                    <span
                                      key={sIdx}
                                      className="px-2 py-0.5 rounded bg-muted/60 border border-border/60 text-[11px] font-medium text-foreground"
                                    >
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <div className="h-px w-full bg-border/60" />

          {/* ── 4. TOTAL BUDGET & COMPENSATION BREAKUP ── */}
          <section aria-labelledby="section-total-budget" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
                <Coins className="size-4 text-muted-foreground/80" />
                <span id="section-total-budget">Total Budget & Compensation</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {summary.resources} {summary.resources === 1 ? "position" : "positions"}
              </span>
            </div>

            {/* Total Compensation Card */}
            <div className="rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-muted/30 border border-primary/25 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-bold tracking-wider text-primary">Total Compensation</span>
                <span className="text-[11px] font-medium text-muted-foreground">Full Engagement</span>
              </div>

              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <Amount
                  value={summary.estimate || summary.budget.budget || 0}
                  className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums"
                />
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/20">
                  Engagement Total
                </span>
              </div>

              <div className="pt-2.5 border-t border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                <span className="font-medium text-muted-foreground">Monthly Compensation Band:</span>
                <div className="flex items-center gap-1.5 font-bold text-foreground tabular-nums text-sm">
                  <SalaryRange min={summary.totalBudget.min} max={summary.totalBudget.max} fallback={summary.estimate} />
                  <span className="text-xs font-normal text-muted-foreground">/ mo</span>
                </div>
              </div>
            </div>

            {/* Total Budget Breakup by Position */}
            <div className="rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs">
              <div className="px-3.5 py-2.5 bg-muted/40 border-b border-border/70 flex items-center justify-between text-xs">
                <span className="font-bold text-foreground uppercase tracking-wide">Budget Breakup</span>
                <span className="text-muted-foreground text-[11px]">By Position</span>
              </div>

              <div className="divide-y divide-border/60">
                {summary.designations.map((line: SummaryDesignationItem, lIdx: number) => {
                  const lineCost =
                    line.estimatedCost ||
                    ((line.salaryMax || 0) * (line.months || 12) * (line.positions || 1));
                  const totalEst = summary.estimate || summary.budget.budget || 1;
                  const sharePct = totalEst > 0 ? Math.min(100, Math.round((lineCost / totalEst) * 100)) : 0;
                  const gradeCode = line.grades?.[0]?.code || "G";

                  return (
                    <div key={lIdx} className="p-3.5 space-y-2 hover:bg-muted/15 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-foreground text-xs sm:text-sm">{line.name}</span>
                            <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-semibold text-muted-foreground border border-border/60">
                              Grade {gradeCode}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                            <span>×{line.positions} {line.positions === 1 ? "position" : "positions"}</span>
                            <span>·</span>
                            <span>{line.months || 12} mos</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <Amount value={lineCost} className="font-bold text-foreground text-xs sm:text-sm tabular-nums block" />
                          <span className="text-[10px] text-muted-foreground/80">{sharePct}% of total</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1 border-t border-border/40">
                        <span className="text-muted-foreground text-[11px]">Monthly Range:</span>
                        <div className="font-semibold text-foreground text-[11px] sm:text-xs tabular-nums flex items-center gap-1">
                          <SalaryRange min={line.salaryMin} max={line.salaryMax} />
                          <span className="text-[10px] text-muted-foreground/70">/ mo</span>
                        </div>
                      </div>

                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary/70 rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(4, sharePct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Lifecycle Stage Breakup if available */}
              {"stages" in summary.budget && Boolean(summary.budget.stages) && (
                <div className="px-3.5 py-2.5 bg-muted/25 border-t border-border/70 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">
                    <span>Allocation Stages</span>
                    <span>Status</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded bg-card border border-border/60">
                      <span className="text-[10px] text-muted-foreground uppercase font-medium block">Held / In Approval</span>
                      <Amount value={summary.budget.inApproval} className="font-bold text-foreground text-xs tabular-nums" />
                    </div>
                    <div className="p-2 rounded bg-card border border-border/60">
                      <span className="text-[10px] text-muted-foreground uppercase font-medium block">Consumed</span>
                      <Amount value={summary.budget.consumed} className="font-bold text-foreground text-xs tabular-nums" />
                    </div>
                    <div className="p-2 rounded bg-card border border-border/60">
                      <span className="text-[10px] text-muted-foreground uppercase font-medium block">Available</span>
                      <Amount value={summary.budget.available} className="font-bold text-emerald-600 dark:text-emerald-400 text-xs tabular-nums" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <div className="h-px w-full bg-border/60" />

          {/* ── 5. APPROVAL ROUTE ── */}
          <section aria-labelledby="section-route" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold uppercase tracking-wider text-muted-foreground">
                <ShieldCheck className="size-4 text-secondary shrink-0" />
                <span id="section-route">Approval Route</span>
              </div>
              <span className="text-xs text-muted-foreground">Approval Engine Stepper</span>
            </div>

            <div className="rounded-xl border border-border/80 bg-card p-4">
              <ApprovalRoute route={approvalRouteSteps} compact />
            </div>
          </section>
        </div>

        {/* ── 6. ACTION FOOTER ── */}
        <div className="p-4 border-t border-border/80 bg-card/95 backdrop-blur-sm space-y-2 mt-auto shrink-0">
          {(summaryData?.nextAction || (request as { nextAction?: React.ComponentProps<typeof NextActionButton>["action"] })?.nextAction) ? (
            <div className="flex flex-col gap-2">
              <NextActionButton
                action={(summaryData?.nextAction || (request as { nextAction?: React.ComponentProps<typeof NextActionButton>["action"] })?.nextAction)!}
                className="w-full"
                showHint
              />
              {summaryData?.secondaryActions?.map((sec) => (
                <Button
                  key={sec.code}
                  variant={sec.danger ? "destructive" : "outline"}
                  onClick={() => {
                    if (sec.code === "WITHDRAW") {
                      router.push(`/app/requests/${summaryData?.id || request?.id || ""}?withdraw=1`);
                    }
                  }}
                  className="w-full h-11 text-sm font-medium"
                >
                  {sec.label}
                </Button>
              ))}
              <Button
                type="button"
                variant="ghost"
                onClick={handleOpenFull}
                className="w-full h-10 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Open full request
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={handleOpenFull}
              className="w-full h-11 text-sm sm:text-base font-medium border-border/80 hover:bg-muted/60 text-foreground cursor-pointer transition-colors"
            >
              {((request as { isLocalDraft?: boolean })?.isLocalDraft || summaryData?.primaryAction?.code === "EDIT_DRAFT")
                ? "Edit draft"
                : summaryData?.primaryAction?.label || "Open full request"}
            </Button>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
