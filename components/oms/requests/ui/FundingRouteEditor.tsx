"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Building2,
  Wallet,
  Clock,
  Check,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/budget/Amount";
import { formatAmount } from "@/lib/money";
import { getBudgetLines } from "@/lib/requisition/adapters";
import {
  allocationSummary,
  budgetPreview,
  getSuggestedBudgetLine,
} from "@/lib/requisition/services";
import { MaskedMoneyInput } from "./MaskedMoneyInput";
import type {
  Line,
  FundingRouteType,
  BudgetLineOption,
  BudgetPreviewResult,
  LineAllocation,
} from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface FundingRouteEditorProps {
  line: Line;
  lineEstimate: number; // in fils
  onUpdateLine: (line: Line) => void;
  orgUnitId?: string;
  departmentName?: string;
  fiscalYear?: number | string;
  initialBudgetLines?: BudgetLineOption[];
}

export function FundingRouteEditor({
  line,
  lineEstimate,
  onUpdateLine,
  orgUnitId = "dept-digital-security",
  departmentName = "Digital Security",
  fiscalYear = 2026,
  initialBudgetLines,
}: FundingRouteEditorProps) {
  // Budget lines list
  const [budgetLines, setBudgetLines] = useState<BudgetLineOption[]>(
    initialBudgetLines || []
  );
  const [loadingLines, setLoadingLines] = useState(!initialBudgetLines);

  // Undo history for route changes
  const prevRouteStateRef = useRef<{
    fundingRoute: FundingRouteType;
    allocations: LineAllocation[];
  } | null>(null);

  // Debounced 500ms preview state
  const [preview, setPreview] = useState<BudgetPreviewResult>(() =>
    budgetPreview(line, initialBudgetLines || [])
  );

  // Load budget lines if not provided initially
  useEffect(() => {
    let active = true;
    if (!initialBudgetLines || initialBudgetLines.length === 0) {
      setLoadingLines(true);
      getBudgetLines(orgUnitId, fiscalYear)
        .then((data) => {
          if (active) {
            setBudgetLines(data);
            setLoadingLines(false);
          }
        })
        .catch(() => {
          if (active) {
            setLoadingLines(false);
          }
        });
    } else {
      setBudgetLines(initialBudgetLines);
    }
    return () => {
      active = false;
    };
  }, [orgUnitId, fiscalYear, initialBudgetLines]);

  // Debounce budget preview by 500ms
  useEffect(() => {
    const timer = setTimeout(() => {
      const result = budgetPreview(line, budgetLines);
      setPreview(result);
    }, 500);

    return () => clearTimeout(timer);
  }, [line, budgetLines]);

  // Allocation summary from pure service (zero math in component)
  const summary = useMemo(() => {
    return allocationSummary(line, lineEstimate);
  }, [line, lineEstimate]);

  // Suggested budget line from service
  const suggestedLine = useMemo(() => {
    return getSuggestedBudgetLine(budgetLines);
  }, [budgetLines]);

  // Route cards definition per docs/NEW-REQUISITION-UI.md Section 6 & TASK 1
  const routeOptions: Array<{
    id: FundingRouteType;
    title: string;
    consequence: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "BUDGETED",
      title: "Budgeted",
      consequence: "Charged to your department's open budget lines.",
      icon: Building2,
    },
    {
      id: "UNALLOCATED",
      title: "Unallocated",
      consequence: "Charged to funds not yet assigned to a line.",
      icon: Wallet, // Plain wallet icon per Task 1 (not a lock)
    },
    {
      id: "UNBUDGETED",
      title: "Unbudgeted",
      consequence: "No budget yet. HR reviews first, then Finance sets the funding.",
      icon: Clock,
    },
  ];

  // Route switching handler with Undo toast per Task 1 & Task 6
  const handleSelectRoute = (newRoute: FundingRouteType) => {
    if (newRoute === line.fundingRoute) return;

    const previousRoute = line.fundingRoute;
    const previousAllocations = [...(line.allocations || [])];

    prevRouteStateRef.current = {
      fundingRoute: previousRoute || "BUDGETED",
      allocations: previousAllocations,
    };

    // Switching route clears other route's allocations
    const updatedLine: Line = {
      ...line,
      fundingRoute: newRoute,
      allocations: [], // Clears previous route allocations
    };

    onUpdateLine(updatedLine);

    toast("Funding route changed. Previous allocations cleared.", {
      action: {
        label: "Undo",
        onClick: () => {
          if (prevRouteStateRef.current) {
            onUpdateLine({
              ...line,
              fundingRoute: prevRouteStateRef.current.fundingRoute,
              allocations: prevRouteStateRef.current.allocations,
            });
          }
        },
      },
      duration: 8000,
    });
  };

  // Helper: check if a budget line has an allocation
  const getAllocationAmount = (budgetLineId: string): number => {
    const alloc = (line.allocations || []).find((a) => a.budgetLineId === budgetLineId);
    return alloc ? alloc.amount : 0;
  };

  // Handle direct masked allocate input change
  const handleUpdateAllocation = (budgetLineId: string, filsAmount: number) => {
    const existing = [...(line.allocations || [])];
    const index = existing.findIndex((a) => a.budgetLineId === budgetLineId);

    if (filsAmount > 0) {
      if (index >= 0) {
        existing[index] = { budgetLineId, amount: filsAmount };
      } else {
        existing.push({ budgetLineId, amount: filsAmount });
      }
    } else {
      // Amount is 0: remove from allocations
      if (index >= 0) {
        existing.splice(index, 1);
      }
    }

    onUpdateLine({
      ...line,
      allocations: existing,
    });
  };

  // Selecting a line fills Allocate with the line's estimate or remaining
  const handleSelectBudgetLine = (budgetLineId: string) => {
    const currentAlloc = getAllocationAmount(budgetLineId);
    if (currentAlloc > 0) return; // already allocated

    // If there's an unallocated remaining amount, fill that; otherwise fill full line estimate
    const fillAmount = summary.remaining > 0 ? summary.remaining : lineEstimate;
    handleUpdateAllocation(budgetLineId, fillAmount);
  };

  // Click on suggested line chip
  const handleApplySuggestedLine = () => {
    if (!suggestedLine) return;
    const fillAmount = summary.remaining > 0 ? summary.remaining : lineEstimate;
    handleUpdateAllocation(suggestedLine.id, fillAmount);
  };

  return (
    <div className="flex flex-col gap-5 pt-3" data-testid="funding-route-editor">
      {/* TASK 1: Route cards with consequence sentences */}
      <div
        role="radiogroup"
        aria-label="Funding route"
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        {routeOptions.map((opt) => {
          const isSelected = line.fundingRoute === opt.id;
          const Icon = opt.icon;

          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelectRoute(opt.id)}
              className={cn(
                "flex flex-col text-left p-4 rounded-lg border transition-all cursor-pointer relative",
                isSelected
                  ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/40"
                  : "border-border/80 bg-surface hover:border-primary/50 hover:bg-surface-2"
              )}
            >
              <div className="flex items-center justify-between w-full mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md border",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-surface-2 text-muted-foreground border-border"
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="font-heading font-semibold text-sm text-foreground">
                    {opt.title}
                  </span>
                </div>
                {isSelected && <Check className="size-4 text-primary" />}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {opt.consequence}
              </p>
            </button>
          );
        })}
      </div>

      {/* TASK 4: Unbudgeted View */}
      {line.fundingRoute === "UNBUDGETED" && (
        <div
          data-testid="unbudgeted-container"
          className="p-4 rounded-lg border border-border/80 bg-surface-2/40 flex flex-col gap-3"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-7 items-center justify-center rounded-md bg-secondary/10 text-secondary border border-secondary/20 shrink-0 mt-0.5">
              <Clock className="size-4" />
            </span>
            <div className="flex flex-col gap-1">
              <h4 className="text-xs font-semibold text-foreground">
                Extended Approval Chain
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                HR reviews this first. If they approve, Finance selects or creates the
                funding line. Only then does this continue.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TASK 2 & TASK 3: Budgeted and Unallocated View */}
      {line.fundingRoute !== "UNBUDGETED" && (
        <div className="flex flex-col gap-4">
          {/* Header count & Suggested line chip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <span className="text-xs font-medium text-muted-foreground">
              {budgetLines.length} open line{budgetLines.length === 1 ? "" : "s"} for{" "}
              {departmentName}
            </span>

            {suggestedLine && (
              <button
                type="button"
                onClick={handleApplySuggestedLine}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 transition-colors cursor-pointer"
              >
                <Sparkles className="size-3" />
                <span>
                  Suggested: {suggestedLine.name} (<Amount value={suggestedLine.available} /> available)
                </span>
              </button>
            )}
          </div>

          {/* Budget Lines List */}
          {loadingLines ? (
            <div className="py-6 text-center text-xs text-muted-foreground animate-pulse">
              Loading open budget lines…
            </div>
          ) : budgetLines.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              No open budget lines found for {departmentName}.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {budgetLines.map((bgt) => {
                const allocated = getAllocationAmount(bgt.id);
                const isAllocated = allocated > 0;

                return (
                  <div
                    key={bgt.id}
                    onClick={() => {
                      if (!isAllocated) handleSelectBudgetLine(bgt.id);
                    }}
                    className={cn(
                      "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border transition-all",
                      isAllocated
                        ? "border-primary/60 bg-primary/5"
                        : "border-border/80 bg-surface hover:border-primary/30"
                    )}
                  >
                    {/* Line Information */}
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-semibold text-xs text-foreground truncate">
                          {bgt.name}
                        </span>
                        <Badge variant="outline" className="text-[10px] shrink-0 font-normal">
                          FY{bgt.fiscalYear} · {bgt.isOpen ? "Open" : "Closed"}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Available:</span>
                        <span className="font-mono font-medium text-foreground">
                          <Amount value={bgt.available} />
                        </span>
                      </div>
                    </div>

                    {/* Allocate Input */}
                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-xs text-muted-foreground font-medium">
                        Allocate:
                      </span>
                      <MaskedMoneyInput
                        id={`allocate-${bgt.id}`}
                        name={`allocate-${bgt.id}`}
                        value={allocated}
                        onChange={(fils) => handleUpdateAllocation(bgt.id, fils)}
                        max={bgt.available}
                        placeholder="0.00"
                        ariaLabel={`Allocate amount for ${bgt.name}`}
                        className="w-[150px]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Allocation summary with Balanced check */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border border-border/80 bg-surface-2/50 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-muted-foreground">Line amount: </span>
                <span className="font-mono font-semibold text-foreground">
                  <Amount value={summary.lineAmount} />
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Allocated: </span>
                <span className="font-mono font-semibold text-foreground">
                  <Amount value={summary.allocated} />
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Remaining: </span>
                <span className="font-mono font-semibold text-foreground">
                  <Amount value={summary.remaining} />
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {summary.isBalanced ? (
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 text-emerald-600 bg-emerald-500/10 text-xs font-medium"
                >
                  <CheckCircle2 className="size-3 mr-1 text-emerald-500" /> Balanced
                </Badge>
              ) : (
                <span className="text-amber-600 dark:text-amber-400 font-medium text-xs flex items-center gap-1">
                  <AlertTriangle className="size-3.5" />
                  Allocation doesn&apos;t match
                </span>
              )}
            </div>
          </div>

          {/* TASK 3: Budget Meter */}
          {(line.allocations || []).length > 0 && (
            <div
              data-testid="budget-meter-container"
              className="flex flex-col gap-2.5 p-4 rounded-lg border border-border/80 bg-card"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-heading font-semibold text-foreground">
                  Budget Impact Preview
                </span>
                <span className="text-muted-foreground">
                  Available before this line: <Amount value={preview.available} />
                </span>
              </div>

              {/* 3-Part Horizontal Bar */}
              <div className="w-full h-3 rounded-full bg-border/40 relative overflow-hidden flex">
                {/* 1. Already Committed */}
                {preview.committedPercent !== undefined && preview.committedPercent > 0 && (
                  <div
                    aria-label="Already committed"
                    className="h-full bg-muted-foreground/40 transition-all duration-300"
                    style={{ width: `${preview.committedPercent}%` }}
                    title={`Already committed: ${formatAmount(preview.committed)}`}
                  />
                )}

                {/* 2. This line (within available) */}
                {preview.thisLinePercent !== undefined && preview.thisLinePercent > 0 && (
                  <div
                    aria-label="This line"
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${preview.thisLinePercent}%` }}
                    title={`This line: ${formatAmount(preview.thisLine)}`}
                  />
                )}

                {/* 3. Still available (only if not over budget) */}
                {preview.stillAvailablePercent !== undefined &&
                  preview.stillAvailablePercent > 0 && (
                    <div
                      aria-label="Still available"
                      className="h-full bg-emerald-500/30 transition-all duration-300"
                      style={{ width: `${preview.stillAvailablePercent}%` }}
                      title={`Still available: ${formatAmount(preview.stillAvailable || 0)}`}
                    />
                  )}

                {/* Overrun segment with hatched pattern using existing tokens */}
                {preview.over && preview.overrunPercent !== undefined && (
                  <div
                    aria-label="Over budget overrun"
                    className="h-full transition-all duration-300 border-l border-destructive"
                    style={{
                      width: `${preview.overrunPercent}%`,
                      backgroundImage:
                        "repeating-linear-gradient(45deg, var(--destructive) 0, var(--destructive) 6px, var(--muted) 6px, var(--muted) 12px)",
                    }}
                    title={`Overrun: ${formatAmount(preview.overBy)}`}
                  />
                )}
              </div>

              {/* Legend & Details */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-muted-foreground/40" />
                    <span>Committed: <Amount value={preview.committed} /></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-primary" />
                    <span>This line: <Amount value={preview.thisLine} /></span>
                  </div>
                  {!preview.over && (
                    <div className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-emerald-500/50" />
                      <span>Still available: <Amount value={preview.stillAvailable || 0} /></span>
                    </div>
                  )}
                </div>
              </div>

              {/* Over-budget consequence sentence with flag (NEVER BLOCKS) */}
              {preview.over && (
                <div
                  data-testid="over-budget-flag-sentence"
                  className="mt-1 p-2.5 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2"
                >
                  <Flag className="size-4 shrink-0 mt-0.5 text-destructive" />
                  <span>
                    {`Over the available budget by AED ${formatAmount(preview.overBy)}. You can still send this. It will be flagged for review.`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
