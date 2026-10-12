"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Flag,
  Check,
  ArrowRight,
  Building2,
  Users,
  Coins,
  ShieldCheck,
  Layers,
  Copy,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Clock,
  MapPin,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Amount } from "@/components/budget/Amount";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { requestSummary, getRequisitionHref } from "@/lib/requisition/mock-service";
import { cn } from "@/lib/utils";

export interface RequisitionSummaryPaneProps {
  request: RequisitionDetail | null;
  personaRole?: string;
  personaId?: string;
  onClose?: () => void;
  className?: string;
}

export function RequisitionSummaryPane({
  request,
  personaRole,
  personaId,
  onClose,
  className,
}: RequisitionSummaryPaneProps) {
  const router = useRouter();

  // ── Interactivity State ──
  const [copied, setCopied] = useState(false);
  const [selectedBudgetMetric, setSelectedBudgetMetric] = useState<
    "budget" | "consumed" | "available" | "inApproval" | null
  >(null);
  const [expandedDesignationIdx, setExpandedDesignationIdx] = useState<number | null>(null);
  const [inspectedStepIdx, setInspectedStepIdx] = useState<number | null>(null);
  const [isOverBudgetExpanded, setIsOverBudgetExpanded] = useState(false);

  if (!request) {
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

  const summary = requestSummary(request, undefined, personaRole, personaId);

  // Status styling mapped to theme tokens
  const statusTab = summary.status.code || "inProcess";
  const statusStyles = {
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
  }[statusTab] || {
    dot: "bg-blue-600",
    badge: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30",
  };

  // Budget calculations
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

  // Handlers
  const handleCopyRequestNo = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary.requestNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReviewApprove = () => {
    router.push(getRequisitionHref(request));
  };

  const handleOpenFull = () => {
    router.push(getRequisitionHref(request));
  };

  const deptName =
    request.role?.orgUnit?.name ||
    request.lines?.[0]?.assignment?.departmentOrgUnitId ||
    "Digital Security";

  let formattedDate: string | null = null;
  if (request.createdAt) {
    try {
      const d = new Date(request.createdAt);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        });
      }
    } catch {
      // fallback
    }
  }

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        aria-label={`Action summary for ${summary.requestNo}`}
        className={cn(
          "rounded-xl border border-border/80 bg-card shadow-xs flex flex-col overflow-hidden text-foreground text-sm",
          className
        )}
      >
        {/* ── 1. HEADER: Action summary, Title, Request No, Status, Level ── */}
        <div className="p-5 pb-4.5 bg-gradient-to-b from-card via-card/95 to-muted/20 border-b border-border/75 shrink-0">
          {/* Top Bar: Classy Eyebrow + Utility Action Cluster */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary ring-4 ring-primary/15 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground/90">
                Action Summary
              </span>
            </div>

            {/* Quick Action Tools */}
            <div className="flex items-center gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleCopyRequestNo}
                    className={cn(
                      "group inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border text-xs font-medium transition-all duration-150 shadow-2xs cursor-pointer",
                      copied
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold"
                        : "border-border/70 bg-card/80 hover:bg-muted text-muted-foreground hover:text-foreground"
                    )}
                    aria-label="Copy request number"
                  >
                    {copied ? (
                      <>
                        <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3 opacity-60 group-hover:opacity-100 transition-opacity" />
                        <span className="tabular-nums font-semibold">{summary.requestNo}</span>
                      </>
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
                    className="inline-flex items-center justify-center size-7 rounded-md border border-border/70 bg-card/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shadow-2xs cursor-pointer"
                    aria-label="Open full request detail"
                  >
                    <ExternalLink className="size-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  Open full request
                </TooltipContent>
              </Tooltip>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center size-7 rounded-md text-muted-foreground/70 hover:text-foreground hover:bg-muted transition-colors cursor-pointer ml-0.5"
                  aria-label="Close summary pane"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>

          {/* Requisition Title & Metadata Strip */}
          <div className="mt-3.5 space-y-1.5">
            <h2 className="text-[17px] font-bold text-foreground tracking-tight leading-snug">
              {summary.title}
            </h2>
            <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Building2 className="size-3.5 text-muted-foreground/70 shrink-0" />
                <span className="truncate max-w-[200px]">{deptName}</span>
              </span>

              {request.requestorName && (
                <>
                  <span className="text-muted-foreground/40 select-none">·</span>
                  <span className="font-medium text-muted-foreground/85 truncate max-w-[150px]">
                    {request.requestorName}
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
                "inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-2xs tracking-tight transition-all",
                statusStyles.badge
              )}
            >
              <span className="relative flex size-2 shrink-0 items-center justify-center">
                <span className={cn("size-1.5 rounded-full", statusStyles.dot)} />
              </span>
              <span>{summary.status.label}</span>
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-card border border-border/75 text-xs shadow-2xs cursor-default">
                  <span className="text-[10.5px] font-bold text-muted-foreground uppercase tracking-wider">
                    Stage
                  </span>
                  <div className="flex items-center gap-1" aria-hidden="true">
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
                              ? "h-1.5 w-3.5 rounded-full bg-primary"
                              : isCompleted
                              ? "h-1.5 w-1.5 rounded-full bg-primary/45"
                              : "h-1.5 w-1.5 rounded-full bg-muted-foreground/20"
                          )}
                        />
                      );
                    })}
                  </div>
                  <span className="font-semibold text-foreground tabular-nums text-xs">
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
          {/* ── 2. BUDGET SECTION (Interactive 4 Figures + Three-part Bar) ── */}
          <section aria-labelledby="section-budget" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Coins className="size-3.5 text-muted-foreground/80" />
                <span id="section-budget">Budget Overview</span>
              </div>

              {summary.budget.over && (
                <button
                  type="button"
                  onClick={() => setIsOverBudgetExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-warning bg-warning/10 hover:bg-warning/20 border border-warning/25 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                >
                  <Flag className="size-3 text-warning shrink-0" />
                  <span>Over budget</span>
                  {isOverBudgetExpanded ? (
                    <ChevronUp className="size-3" />
                  ) : (
                    <ChevronDown className="size-3" />
                  )}
                </button>
              )}
            </div>

            {/* Interactive Over Budget Warning Details */}
            {summary.budget.over && isOverBudgetExpanded && (
              <div className="rounded-lg bg-warning/10 border border-warning/30 p-3 text-xs text-warning-foreground space-y-1.5 animate-in fade-in duration-200">
                <div className="font-semibold text-warning flex items-center gap-1.5">
                  <Flag className="size-3.5" />
                  <span>Budget Variance Alert</span>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  This requisition exceeds the department&apos;s allocated budget line. It will require an Unbudgeted HR and Finance approval route before positions can be provisioned.
                </p>
              </div>
            )}

            {summary.budget.isUnbudgeted ? (
              <div className="p-3 rounded-lg border border-border/60 bg-muted/20 text-xs text-muted-foreground italic">
                No budget line assigned (Unbudgeted request)
              </div>
            ) : (
              <>
                {/* Interactive 4 Figures: 2x2 Grid with Click-to-Inspect */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Total Budget */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBudgetMetric(selectedBudgetMetric === "budget" ? null : "budget")
                    }
                    className={cn(
                      "rounded-lg border p-2.5 space-y-1 text-left transition-all cursor-pointer",
                      selectedBudgetMetric === "budget"
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs"
                        : "border-border/60 bg-muted/25 hover:bg-muted/40 hover:border-border"
                    )}
                  >
                    <span className="block text-[11px] font-medium text-muted-foreground">
                      Total Budget
                    </span>
                    <Amount
                      value={summary.budget.budget}
                      className="text-sm sm:text-base font-bold text-foreground tabular-nums block"
                    />
                  </button>

                  {/* Consumed */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBudgetMetric(selectedBudgetMetric === "consumed" ? null : "consumed")
                    }
                    className={cn(
                      "rounded-lg border p-2.5 space-y-1 text-left transition-all cursor-pointer",
                      selectedBudgetMetric === "consumed"
                        ? "border-primary bg-primary/10 ring-2 ring-primary/20 shadow-xs"
                        : "border-border/60 bg-muted/25 hover:bg-muted/40 hover:border-border"
                    )}
                  >
                    <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-primary" />
                      Consumed
                    </span>
                    <Amount
                      value={summary.budget.consumed}
                      className="text-sm sm:text-base font-bold text-foreground tabular-nums block"
                    />
                  </button>

                  {/* Available */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBudgetMetric(selectedBudgetMetric === "available" ? null : "available")
                    }
                    className={cn(
                      "rounded-lg border p-2.5 space-y-1 text-left transition-all cursor-pointer",
                      selectedBudgetMetric === "available"
                        ? "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20 shadow-xs"
                        : "border-border/60 bg-muted/25 hover:bg-muted/40 hover:border-border"
                    )}
                  >
                    <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Available
                    </span>
                    <Amount
                      value={summary.budget.available}
                      className="text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums block"
                    />
                  </button>

                  {/* In Approval */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBudgetMetric(selectedBudgetMetric === "inApproval" ? null : "inApproval")
                    }
                    className={cn(
                      "rounded-lg border p-2.5 space-y-1 text-left transition-all cursor-pointer",
                      selectedBudgetMetric === "inApproval"
                        ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20 shadow-xs"
                        : "border-border/60 bg-muted/25 hover:bg-muted/40 hover:border-border"
                    )}
                  >
                    <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-amber-500" />
                      In Approval
                    </span>
                    <Amount
                      value={summary.budget.inApproval}
                      className="text-sm sm:text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums block"
                    />
                  </button>
                </div>

                {/* Contextual Metric Explanation on Click */}
                {selectedBudgetMetric && (
                  <div className="rounded-md bg-muted/50 border border-border/70 p-2.5 text-xs text-muted-foreground flex items-center justify-between gap-2 animate-in fade-in duration-150">
                    <div>
                      {selectedBudgetMetric === "budget" && (
                        <span>
                          <strong className="text-foreground">Total Budget:</strong> Allocated line funds approved for the department.
                        </span>
                      )}
                      {selectedBudgetMetric === "consumed" && (
                        <span>
                          <strong className="text-foreground">Consumed:</strong> {consumedPct}% of budget already locked and drawn.
                        </span>
                      )}
                      {selectedBudgetMetric === "available" && (
                        <span>
                          <strong className="text-foreground">Available:</strong> {availablePct}% unencumbered balance remaining.
                        </span>
                      )}
                      {selectedBudgetMetric === "inApproval" && (
                        <span>
                          <strong className="text-foreground">In Approval:</strong> {inApprovalPct}% currently earmarked across pending requisitions.
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedBudgetMetric(null)}
                      className="text-[11px] text-primary hover:underline shrink-0"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {/* Interactive Three-Part Progress Bar */}
                <div className="space-y-1.5 pt-1">
                  <div
                    className="h-3 w-full rounded-full bg-muted/60 overflow-hidden flex gap-0.5 p-0.5 border border-border/50 shadow-2xs select-none"
                    role="progressbar"
                    aria-valuenow={consumedPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div
                          style={{ width: `${consumedPct}%` }}
                          onClick={() => setSelectedBudgetMetric("consumed")}
                          className={cn(
                            "bg-primary h-full rounded-full transition-all cursor-pointer hover:brightness-110",
                            selectedBudgetMetric === "consumed" && "ring-2 ring-primary ring-offset-1"
                          )}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        Consumed: AED {(summary.budget.consumed / 100).toLocaleString()} ({consumedPct}%)
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div
                          style={{ width: `${inApprovalPct}%` }}
                          onClick={() => setSelectedBudgetMetric("inApproval")}
                          className={cn(
                            "bg-amber-500 h-full rounded-full transition-all cursor-pointer hover:brightness-110",
                            selectedBudgetMetric === "inApproval" && "ring-2 ring-amber-500 ring-offset-1"
                          )}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        In approval: AED {(summary.budget.inApproval / 100).toLocaleString()} ({inApprovalPct}%)
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div
                          style={{ width: `${availablePct}%` }}
                          onClick={() => setSelectedBudgetMetric("available")}
                          className={cn(
                            "bg-emerald-500/70 h-full rounded-full transition-all cursor-pointer hover:brightness-110",
                            selectedBudgetMetric === "available" && "ring-2 ring-emerald-500 ring-offset-1"
                          )}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        Available: AED {(summary.budget.available / 100).toLocaleString()} ({availablePct}%)
                      </TooltipContent>
                    </Tooltip>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground px-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedBudgetMetric("consumed")}
                      className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                    >
                      <span className="size-2 rounded-full bg-primary" />
                      Consumed ({consumedPct}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedBudgetMetric("inApproval")}
                      className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                    >
                      <span className="size-2 rounded-full bg-amber-500" />
                      In approval ({inApprovalPct}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedBudgetMetric("available")}
                      className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                    >
                      <span className="size-2 rounded-full bg-emerald-500/80" />
                      Available ({availablePct}%)
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          <div className="h-px w-full bg-border/60" />

          {/* ── 3. RESOURCES & DESIGNATIONS (Expandable Cards) ── */}
          <section aria-labelledby="section-resources" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Users className="size-3.5 text-muted-foreground/80" />
                <span id="section-resources">Resources</span>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-muted/60 border border-border/60 text-xs font-bold text-foreground tabular-nums cursor-default">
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
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Designations
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Click to inspect details
                </span>
              </div>

              <div className="space-y-2">
                {summary.designations.map((d, idx) => {
                  const isExpanded = expandedDesignationIdx === idx;
                  const matchingLine = request.lines?.[idx] || request.lines?.[0];
                  const deploymentName =
                    matchingLine?.deployment?.name ||
                    (matchingLine?.assignment?.isRemoteOrHybrid ? "Hybrid" : "On-site");
                  const gradeCode = matchingLine?.grade?.code || "G6";
                  const duration = matchingLine?.assignment?.durationMonths || 12;

                  return (
                    <div
                      key={`${d.code}-${idx}`}
                      className="rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/35 transition-colors overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDesignationIdx(isExpanded ? null : idx)
                        }
                        className="w-full p-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                        aria-expanded={isExpanded}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-bold text-muted-foreground border border-border/60">
                              {d.code}
                            </span>
                            <span className="font-semibold text-foreground truncate text-xs">
                              {d.name}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1 tabular-nums">
                            <span>
                              AED {(d.salaryMin / 100).toLocaleString()} – {(d.salaryMax / 100).toLocaleString()}
                            </span>
                            <span className="text-muted-foreground/60">/ mo</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-card border border-border/80 font-bold text-foreground text-xs shadow-2xs">
                            ×{d.positions}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="size-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="size-4 text-muted-foreground" />
                          )}
                        </div>
                      </button>

                      {/* Expanded Line Metadata */}
                      {isExpanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-border/40 bg-card/40 space-y-2 text-xs animate-in fade-in duration-150">
                          <div className="grid grid-cols-3 gap-2 text-[11px]">
                            <div className="p-1.5 rounded bg-muted/40 border border-border/40">
                              <span className="block text-muted-foreground text-[10px] uppercase font-medium">
                                Deployment
                              </span>
                              <span className="font-semibold text-foreground">
                                {deploymentName}
                              </span>
                            </div>

                            <div className="p-1.5 rounded bg-muted/40 border border-border/40">
                              <span className="block text-muted-foreground text-[10px] uppercase font-medium">
                                Target Grade
                              </span>
                              <span className="font-semibold text-foreground">
                                {gradeCode}
                              </span>
                            </div>

                            <div className="p-1.5 rounded bg-muted/40 border border-border/40">
                              <span className="block text-muted-foreground text-[10px] uppercase font-medium">
                                Period
                              </span>
                              <span className="font-semibold text-foreground">
                                {duration} months
                              </span>
                            </div>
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

          {/* ── 4. TOTAL BUDGET: Primary-tint band ── */}
          <section aria-labelledby="section-total-budget" className="space-y-2">
            <span
              id="section-total-budget"
              className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Total Budget
            </span>

            <div className="rounded-xl bg-primary/10 border border-primary/25 p-3.5 space-y-2.5 shadow-2xs hover:bg-primary/12 transition-colors">
              <div className="flex items-center justify-between text-xs text-primary font-semibold">
                <span className="uppercase tracking-wide">Monthly Salary Band</span>
                <span>per month</span>
              </div>

              <div className="text-base sm:text-lg font-bold text-foreground tabular-nums">
                AED {(summary.totalBudget.min / 100).toLocaleString()} –{" "}
                {(summary.totalBudget.max / 100).toLocaleString()}
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-primary/20">
                <span className="font-medium">Engagement estimate:</span>
                <Amount value={summary.estimate} className="font-bold text-foreground tabular-nums" />
              </div>
            </div>
          </section>

          <div className="h-px w-full bg-border/60" />

          {/* ── 5. APPROVAL ROUTE: Interactive Workflow Journey ── */}
          <section aria-labelledby="section-route" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <ShieldCheck className="size-3.5 text-muted-foreground/80" />
                <span id="section-route">Approval Route</span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Click step to inspect
              </span>
            </div>

            <div className="relative pl-3 space-y-3.5 before:absolute before:top-3 before:bottom-3 before:left-[23px] before:w-0.5 before:bg-border/70">
              {summary.route.map((step, idx) => {
                const isDone = step.state === "DONE";
                const isCurrent = step.state === "CURRENT";
                const isNotReq = step.state === "NOT_REQUIRED";
                const isInspected = inspectedStepIdx === idx;
                const stepName = step.user?.name || (isNotReq ? "Not required" : "Pending resolution");
                const stepRole =
                  step.label || step.role || step.stage?.replace(/_/g, " ") || `Step ${idx + 1}`;

                return (
                  <div
                    key={`${step.stage || idx}-${idx}`}
                    className={cn(
                      "relative text-xs py-0.5 transition-all rounded-lg",
                      isNotReq && "opacity-40"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedStepIdx(isInspected ? null : idx)}
                      className="w-full flex items-center gap-3 text-left p-1 rounded-md hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      {/* Timeline Node Badge with ring to clear connector spine */}
                      <div
                        className={cn(
                          "size-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 border z-10 ring-4 ring-card transition-transform",
                          isInspected && "scale-110",
                          isDone
                            ? "bg-emerald-500 text-white border-emerald-500 shadow-2xs"
                            : isCurrent
                            ? "bg-primary text-primary-foreground border-primary shadow-xs ring-4 ring-primary/20"
                            : isNotReq
                            ? "bg-muted text-muted-foreground border-border/60"
                            : "bg-card text-muted-foreground border-border/80"
                        )}
                      >
                        {isDone ? <Check className="size-3.5 stroke-[3]" /> : isNotReq ? "—" : idx + 1}
                      </div>

                      {/* Step Information */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={cn(
                              "font-semibold truncate",
                              isCurrent ? "text-primary font-bold" : "text-foreground"
                            )}
                          >
                            {stepRole}
                          </p>

                          {isCurrent && (
                            <span className="text-[10px] uppercase font-bold text-primary tracking-wide px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20">
                              Current
                            </span>
                          )}
                          {isDone && (
                            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Approved
                            </span>
                          )}
                          {isNotReq && (
                            <span className="text-[10px] uppercase font-medium text-muted-foreground">
                              Skipped
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {stepName}
                        </p>
                      </div>
                    </button>

                    {/* Interactive Step Inspection Details */}
                    {isInspected && (
                      <div className="ml-9 mt-2 p-2.5 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1.5 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground text-[11px]">
                            {stepRole} Details
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold uppercase",
                              isDone ? "text-emerald-600" : isCurrent ? "text-primary" : "text-muted-foreground"
                            )}
                          >
                            {isDone ? "Approved" : isCurrent ? "Awaiting Decision" : isNotReq ? "Not Required" : "Upcoming"}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Assignee: <strong className="text-foreground">{stepName}</strong>
                        </p>
                        {step.rejectionConsequence && (
                          <p className="text-[10.5px] text-amber-700 dark:text-amber-300">
                            Rejection rule: {step.rejectionConsequence}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* ── 6. ACTION FOOTER: Review and approve / Open full request ── */}
        <div className="p-4 border-t border-border/80 bg-card/95 backdrop-blur-sm space-y-2 mt-auto shrink-0">
          {summary.primaryAction?.code === "REVIEW_AND_APPROVE" && (
            <Button
              type="button"
              onClick={handleReviewApprove}
              className="w-full h-10 text-sm font-semibold flex items-center justify-center gap-2 shadow-xs cursor-pointer hover:shadow-sm transition-all"
            >
              Review and approve
              <ArrowRight className="size-4" />
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleOpenFull}
            className="w-full h-10 text-sm font-medium border-border/80 hover:bg-muted/60 text-foreground cursor-pointer transition-colors"
          >
            Open full request
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}
