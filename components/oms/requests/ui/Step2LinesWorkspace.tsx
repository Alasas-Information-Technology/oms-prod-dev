"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Copy,
  Edit2,
  Flag,
  Layers,
  MoreVertical,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Amount } from "@/components/budget/Amount";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { LineEditorModalShell } from "./LineEditorModalShell";
import { LineEditorProgressiveForm } from "./LineEditorProgressiveForm";
import { linesWorkspaceSummary, lineStatus } from "@/lib/requisition/services";
import type { Line, BudgetLineOption, FundingRouteType } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface Step2LinesWorkspaceProps {
  lines: Line[];
  onUpdateLines: (lines: Line[]) => void;
  durationMonths?: number;
  budgetLines?: BudgetLineOption[];
  sameFundingRoute?: boolean;
  onToggleSameFundingRoute?: (checked: boolean) => void;
  onSaveLine?: (line: Line) => void;
  initialEditIndex?: number | null;
  onClearInitialEditIndex?: () => void;
}

export function Step2LinesWorkspace({
  lines,
  onUpdateLines,
  durationMonths = 12,
  budgetLines = [],
  sameFundingRoute = false,
  onToggleSameFundingRoute,
  onSaveLine,
  initialEditIndex,
  onClearInitialEditIndex,
}: Step2LinesWorkspaceProps) {
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLine, setEditingLine] = useState<Line | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Auto-open editing line if initialEditIndex is provided (e.g. from Step 3 review jump)
  useEffect(() => {
    if (initialEditIndex !== undefined && initialEditIndex !== null && lines[initialEditIndex]) {
      setEditingLine(lines[initialEditIndex]);
      setEditingIndex(initialEditIndex);
      setModalOpen(true);
      onClearInitialEditIndex?.();
    }
  }, [initialEditIndex, lines, onClearInitialEditIndex]);

  // Duplicate popover state per row
  const [duplicatePopoverOpenForLineId, setDuplicatePopoverOpenForLineId] = useState<
    string | null
  >(null);
  const [duplicateCount, setDuplicateCount] = useState<number>(1);

  // Highlighted line (e.g. from summary band click)
  const [highlightedLineId, setHighlightedLineId] = useState<string | null>(null);

  // Summary figures from the service (never added in the component)
  const summary = useMemo(() => {
    return linesWorkspaceSummary(lines, {}, budgetLines);
  }, [lines, budgetLines]);

  // Handle Switch: Same route for all lines
  const handleSwitchChange = (checked: boolean) => {
    onToggleSameFundingRoute?.(checked);

    if (checked && lines.length > 0) {
      // Apply first line's route to every line
      const firstRoute: FundingRouteType = lines[0].fundingRoute || "BUDGETED";
      const updated = lines.map((l) => ({
        ...l,
        fundingRoute: firstRoute,
      }));
      onUpdateLines(updated);
    }
    // Turning it off changes nothing already set
  };

  // Open Modal for Add Line
  const handleOpenAddLine = (e?: React.MouseEvent<HTMLElement>) => {
    if (e) triggerRef.current = e.currentTarget;
    const nextLineNo = lines.length + 1;
    const defaultRoute: FundingRouteType =
      sameFundingRoute && lines.length > 0 ? lines[0].fundingRoute : "BUDGETED";

    const newLine: Line = {
      id: `line-${Date.now()}`,
      lineNo: nextLineNo,
      deploymentId: "",
      categoryId: "",
      designationId: "",
      gradeId: "",
      candidateRoute: "UNKNOWN",
      fundingRoute: defaultRoute,
      allocations: [],
      status: "NEEDS_DETAILS",
    };

    setEditingLine(newLine);
    setEditingIndex(null);
    setModalOpen(true);
  };

  // Open Modal for Edit Line
  const handleOpenEditLine = (line: Line, index: number, e?: React.SyntheticEvent<HTMLElement>) => {
    if (e) triggerRef.current = e.currentTarget;
    setEditingLine({ ...line });
    setEditingIndex(index);
    setModalOpen(true);
  };

  // Save Line from Modal
  const handleSaveModalLine = (savedLine: Line, addAnother: boolean) => {
    let updated: Line[];
    if (editingIndex !== null) {
      // Edit existing
      updated = [...lines];
      updated[editingIndex] = savedLine;
    } else {
      // Add new
      updated = [...lines, { ...savedLine, lineNo: lines.length + 1 }];
    }

    onUpdateLines(updated);
    onSaveLine?.(savedLine);

    if (addAnother) {
      // Prepare new empty line
      const defaultRoute: FundingRouteType =
        sameFundingRoute && updated.length > 0 ? updated[0].fundingRoute : "BUDGETED";
      setEditingLine({
        id: `line-${Date.now()}`,
        lineNo: updated.length + 1,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeId: "",
        candidateRoute: "UNKNOWN",
        fundingRoute: defaultRoute,
        allocations: [],
        status: "NEEDS_DETAILS",
      });
      setEditingIndex(null);
    } else {
      setModalOpen(false);
    }
  };

  // Duplicate Line
  const handleDuplicate = (sourceLine: Line, count: number) => {
    const validCount = Math.max(1, Math.min(20, Math.trunc(count || 1)));
    const newCopies: Line[] = [];

    for (let i = 0; i < validCount; i++) {
      newCopies.push({
        ...sourceLine,
        id: `line-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        lineNo: lines.length + i + 1,
        // Deep copy allocations
        allocations: (sourceLine.allocations || []).map((a) => ({ ...a })),
      });
    }

    const updated = [...lines, ...newCopies];
    onUpdateLines(updated);
    setDuplicatePopoverOpenForLineId(null);
    setDuplicateCount(1);

    const firstCopyIndex = lines.length;
    toast.success(
      `${validCount} ${validCount > 1 ? "copies" : "copy"} added.`,
      {
        action: {
          label: "Edit",
          onClick: () => {
            handleOpenEditLine(newCopies[0], firstCopyIndex);
          },
        },
      }
    );
  };

  // Remove Line with 8-second Undo
  const handleRemove = (index: number) => {
    const removedLine = lines[index];
    const removedIndex = index;
    const removedNo = removedLine.lineNo;

    // Filter and re-index remaining lines
    const remaining = lines.filter((_, i) => i !== index).map((l, idx) => ({
      ...l,
      lineNo: idx + 1,
    }));

    onUpdateLines(remaining);

    // 8-second Undo toast
    toast(`Line ${removedNo} removed.`, {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () => {
          // Restore at original index
          const restored = [...remaining];
          restored.splice(removedIndex, 0, removedLine);
          const renumbered = restored.map((l, idx) => ({ ...l, lineNo: idx + 1 }));
          onUpdateLines(renumbered);
          toast.success(`Line ${removedNo} restored.`);
        },
      },
    });
  };

  // Summary Band: click "n need details" to scroll to and highlight first incomplete line
  const handleScrollToFirstNeedsDetails = () => {
    if (summary.firstNeedsDetailsLineIndex !== null) {
      const line = lines[summary.firstNeedsDetailsLineIndex];
      if (line) {
        setHighlightedLineId(line.id);
        const el = document.getElementById(`line-row-${line.id}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
      }
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 1. Header Bar: Title and Add Line */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
            Lines
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            One line per position. Add the roles you need and duplicate where required.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenAddLine}
          className="min-h-[44px] px-5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="size-4" />
          <span>Add line</span>
        </Button>
      </div>

      {/* 2. Switch: Same Funding Route for All Lines */}
      <div className="flex items-center justify-between rounded-lg border border-border/70 bg-surface-2/40 px-4 py-2.5">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground">
            Same funding route for all lines
          </span>
          <span className="text-xs text-muted-foreground">
            Applies the funding route from the first line across all lines.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">
            {sameFundingRoute ? "(● on)" : "(○ off)"}
          </span>
          <Switch
            checked={sameFundingRoute}
            onCheckedChange={handleSwitchChange}
            aria-label="Same funding route for all lines"
          />
        </div>
      </div>

      {/* 3. Summary Band (when lines exist) */}
      {lines.length > 0 && (
        <div
          data-testid="lines-summary-band"
          className="rounded-lg border border-border/80 bg-surface-2/70 px-4 py-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-foreground font-medium"
        >
          <span>
            {summary.lineCount} line{summary.lineCount > 1 ? "s" : ""}
          </span>
          <span className="text-muted-foreground">·</span>
          <span>
            <Amount value={summary.totalEstimate} /> estimated
          </span>

          {summary.overBudgetCount > 0 && (
            <>
              <span className="text-muted-foreground">·</span>
              <span className="inline-flex items-center gap-1 text-destructive font-semibold">
                <Flag className="size-3 text-destructive shrink-0" />
                <span>
                  {summary.overBudgetCount} over budget
                </span>
                <span>⚠</span>
              </span>
            </>
          )}

          {summary.needsDetailsCount > 0 && (
            <>
              <span className="text-muted-foreground">·</span>
              <button
                type="button"
                onClick={handleScrollToFirstNeedsDetails}
                className="text-amber-600 dark:text-amber-400 font-semibold hover:underline cursor-pointer"
              >
                {summary.needsDetailsCount} need details
              </button>
            </>
          )}
        </div>
      )}

      {/* 4. Empty State Graphic & CTA */}
      {lines.length === 0 ? (
        <div
          data-testid="lines-empty-state"
          className="flex flex-col items-center justify-center p-12 text-center rounded-lg border border-dashed border-border/80 bg-surface min-h-[380px]"
        >
          {/* Token-built Stacked Line Cards Graphic */}
          <div className="relative size-20 mb-6 flex items-center justify-center">
            <div className="absolute inset-0 rounded-lg border-2 border-border/50 bg-surface-2 rotate-6 transform" />
            <div className="absolute inset-0 rounded-lg border-2 border-border/70 bg-surface -rotate-3 transform" />
            <div className="relative size-full rounded-lg border-2 border-primary/60 bg-card shadow-sm flex items-center justify-center">
              <Layers className="size-8 text-primary" />
            </div>
          </div>

          <h3 className="font-heading text-base font-semibold text-foreground">
            Add the roles you need, one line per person
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            Need three engineers? Add one and duplicate it.
          </p>

          <Button
            type="button"
            onClick={handleOpenAddLine}
            className="mt-6 min-h-[44px] px-6 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Add your first line
          </Button>
        </div>
      ) : (
        /* 5. Table (Desktop) / Cards (Mobile) */
        <div className="w-full">
          {/* Desktop Table View (>= 768px) */}
          <div className="hidden md:block rounded-lg border border-border/80 bg-card overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border/80 bg-surface-2/60 text-muted-foreground font-semibold">
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">Working model</th>
                  <th className="py-3 px-4">Grade</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Funding</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 w-12 text-center">⋯</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {lines.map((line, idx) => {
                  const status = lineStatus(line);
                  const isHighlighted = highlightedLineId === line.id;
                  const isOver = false; // Evaluated via budget preview or flag

                  return (
                    <tr
                      id={`line-row-${line.id}`}
                      key={line.id}
                      tabIndex={0}
                      onClick={(e) => handleOpenEditLine(line, idx, e)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleOpenEditLine(line, idx, e);
                        }
                      }}
                      className={cn(
                        "hover:bg-surface-2/60 cursor-pointer transition-colors focus:outline-none focus-visible:bg-surface-2/80",
                        isHighlighted && "bg-primary/5 ring-2 ring-primary/40 ring-inset",
                        !status.isComplete && "bg-amber-500/[0.03]"
                      )}
                    >
                      {/* # Number */}
                      <td className="py-3 px-4 text-center font-mono text-muted-foreground">
                        {line.lineNo}
                      </td>

                      {/* Designation & Category */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground text-sm">
                            {line.designationName || "Designation not chosen"}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {line.categoryName || "Category not chosen"}
                          </span>

                          {/* No longer available alert */}
                          {line.isNoLongerAvailable && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                              <AlertTriangle className="size-3 shrink-0" />
                              <span>No longer available, choose again</span>
                            </span>
                          )}

                          {/* Needs details caption */}
                          {!line.isNoLongerAvailable && !status.isComplete && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                              <AlertCircle className="size-3 shrink-0" />
                              <span>Needs details: {status.missingItems.join(", ")}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Working Model */}
                      <td className="py-3 px-4 text-muted-foreground">
                        {line.deploymentName || "—"}
                      </td>

                      {/* Grade */}
                      <td className="py-3 px-4">
                        {line.gradeCode ? (
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {line.gradeCode}
                            {line.gradeBandLabel ? ` · ${line.gradeBandLabel}` : ""}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Candidate */}
                      <td className="py-3 px-4 text-muted-foreground">
                        {line.candidateRoute === "KNOWN" ? "Known" : "Unknown"}
                      </td>

                      {/* Funding Route */}
                      <td className="py-3 px-4">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "text-[11px]",
                            line.fundingRoute === "BUDGETED" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                            line.fundingRoute === "UNALLOCATED" && "bg-sky-500/10 text-sky-700 dark:text-sky-400",
                            line.fundingRoute === "UNBUDGETED" && "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                          )}
                        >
                          {line.fundingRoute}
                        </Badge>
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 text-right font-medium text-foreground">
                        <div className="flex items-center justify-end gap-1.5">
                          {isOver && (
                            <span title="Over budget">
                              <Flag className="size-3.5 text-destructive shrink-0" />
                            </span>
                          )}
                          <Amount value={line.amountOverride || 0} />
                        </div>
                      </td>

                      {/* Row Actions Menu */}
                      <td
                        className="py-3 px-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-md text-muted-foreground hover:text-foreground"
                              aria-label={`Actions for line ${line.lineNo}`}
                            >
                              <MoreVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem
                              onClick={() => handleOpenEditLine(line, idx)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Edit2 className="size-3.5" />
                              <span>Edit</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onSelect={(e) => {
                                e.preventDefault();
                                setDuplicatePopoverOpenForLineId(line.id);
                                setDuplicateCount(1);
                              }}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Copy className="size-3.5" />
                              <span>Duplicate…</span>
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onClick={() => handleRemove(idx)}
                              className="text-destructive focus:text-destructive flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                              <span>Remove</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Duplicate Popover (attached per row) */}
                        <Popover
                          open={duplicatePopoverOpenForLineId === line.id}
                          onOpenChange={(open) => {
                            if (!open) setDuplicatePopoverOpenForLineId(null);
                          }}
                        >
                          <PopoverTrigger asChild>
                            <span className="sr-only">Open duplicate options</span>
                          </PopoverTrigger>
                          <PopoverContent className="w-56 p-3 shadow-lg" align="end">
                            <div className="flex flex-col gap-2.5">
                              <span className="text-xs font-semibold text-foreground">
                                How many copies?
                              </span>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={duplicateCount}
                                  onChange={(e) =>
                                    setDuplicateCount(
                                      Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1))
                                    )
                                  }
                                  className="w-16 rounded border border-border bg-surface px-2 py-1 text-xs text-center font-mono outline-none focus:border-primary"
                                />
                                <Button
                                  size="sm"
                                  onClick={() => handleDuplicate(line, duplicateCount)}
                                  className="flex-1 text-xs h-7"
                                >
                                  Duplicate
                                </Button>
                              </div>
                              <span className="text-[10px] text-muted-foreground">
                                1 to 20 copies carrying all values
                              </span>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View (< 768px) */}
          <div className="md:hidden flex flex-col gap-3">
            {lines.map((line, idx) => {
              const status = lineStatus(line);
              return (
                <div
                  key={line.id}
                  onClick={(e) => handleOpenEditLine(line, idx, e)}
                  className="rounded-lg border border-border/80 bg-card p-4 flex flex-col gap-2.5 hover:bg-surface-2/40 cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-muted-foreground">
                        #{line.lineNo}
                      </span>
                      <span className="font-semibold text-sm text-foreground">
                        {line.designationName || "Designation not chosen"}
                      </span>
                    </div>

                    <div onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded text-muted-foreground"
                          >
                            <MoreVertical className="size-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenEditLine(line, idx)}>
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDuplicate(line, 1)}>
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleRemove(idx)}
                            className="text-destructive"
                          >
                            Remove
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <span className="text-xs text-muted-foreground">
                    {line.categoryName || "Category not chosen"} · {line.deploymentName || "—"}
                  </span>

                  {!status.isComplete && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <span>Needs details: {status.missingItems.join(", ")}</span>
                    </span>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                    <Badge variant="secondary" className="text-[11px]">
                      {line.fundingRoute}
                    </Badge>
                    <Amount value={line.amountOverride || 0} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Shell */}
      <LineEditorModalShell
        open={modalOpen}
        line={editingLine}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveModalLine}
        triggerRef={triggerRef}
      >
        {editingLine && (
          <LineEditorProgressiveForm
            line={editingLine}
            durationMonths={durationMonths}
            budgetLines={budgetLines}
            onUpdateLine={(updated) => setEditingLine(updated)}
          />
        )}
      </LineEditorModalShell>
    </div>
  );
}
