"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit2,
  Layers,
  MoreVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LineEditorModalShell } from "./LineEditorModalShell";
import { LineEditorProgressiveForm } from "./LineEditorProgressiveForm";
import { BudgetSummary } from "./BudgetSummary";
import { linesSummary, lineCost, lineStatus } from "@/lib/requisition/services";
import { formatAmount } from "@/lib/money";
import type { Line, BudgetLineOption } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

function generateLineId(prefix = "line"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface Step2LinesWorkspaceProps {
  lines: Line[];
  onUpdateLines: (lines: Line[]) => void;
  onSaveLine?: (line: Line) => void;
  initialEditIndex?: number | null;
  onClearInitialEditIndex?: () => void;
  durationMonths?: number;
  budgetLines?: BudgetLineOption[];
  sameFundingRoute?: boolean;
  onToggleSameFundingRoute?: (checked: boolean) => void;
}

export function Step2LinesWorkspace({
  lines,
  onUpdateLines,
  onSaveLine,
  initialEditIndex,
  onClearInitialEditIndex,
}: Step2LinesWorkspaceProps) {
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLine, setEditingLine] = useState<Line | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isLineDirty, setIsLineDirty] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Mobile / Tablet summary bar expansion (< 1280px)
  const [mobileSummaryExpanded, setMobileSummaryExpanded] = useState(false);

  // Duplicate popover state per row
  const [duplicatePopoverOpenForLineId, setDuplicatePopoverOpenForLineId] = useState<
    string | null
  >(null);
  const [duplicateCount, setDuplicateCount] = useState<number>(1);

  // Highlighted line (e.g. when clicking needs details in summary)
  const [highlightedLineId, setHighlightedLineId] = useState<string | null>(null);

  // Auto-open editing line if initialEditIndex is provided (e.g. jump from Step 3 review)
  useEffect(() => {
    if (initialEditIndex !== undefined && initialEditIndex !== null && lines[initialEditIndex]) {
      const targetLine = lines[initialEditIndex];
      const targetIdx = initialEditIndex;
      const timer = setTimeout(() => {
        setEditingLine(targetLine);
        setEditingIndex(targetIdx);
        setModalOpen(true);
        onClearInitialEditIndex?.();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [initialEditIndex, lines, onClearInitialEditIndex]);

  // All figures from requestSummary / linesSummary. Components perform zero arithmetic.
  const summary = useMemo(() => {
    return linesSummary(lines);
  }, [lines]);

  // Open Modal for Add Line
  const handleOpenAddLine = (e?: React.MouseEvent<HTMLElement>) => {
    if (e) triggerRef.current = e.currentTarget;
    const nextLineNo = lines.length + 1;

    const newLine: Line = {
      id: generateLineId("line"),
      lineNo: nextLineNo,
      deploymentId: "",
      categoryId: "",
      designationId: "",
      gradeIds: [],
      resources: 1,
      status: "NEEDS_DETAILS",
    };

    setEditingLine(newLine);
    setEditingIndex(null);
    setIsLineDirty(false);
    setModalOpen(true);
  };

  // Open Modal for Edit Line
  const handleOpenEditLine = (
    line: Line,
    index: number,
    e?: React.SyntheticEvent<HTMLElement>
  ) => {
    if (e) {
      e.stopPropagation();
      triggerRef.current = e.currentTarget;
    }
    setEditingLine({ ...line });
    setEditingIndex(index);
    setIsLineDirty(false);
    setModalOpen(true);
  };

  // Save Line from Modal
  const handleSaveModalLine = (savedLine: Line, addAnother: boolean) => {
    let updated: Line[];
    if (editingIndex !== null) {
      updated = [...lines];
      updated[editingIndex] = savedLine;
    } else {
      updated = [...lines, { ...savedLine, lineNo: lines.length + 1 }];
    }

    onUpdateLines(updated);
    onSaveLine?.(savedLine);

    if (addAnother) {
      setEditingLine({
        id: generateLineId("line"),
        lineNo: updated.length + 1,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeIds: [],
        resources: 1,
        status: "NEEDS_DETAILS",
      });
      setEditingIndex(null);
    } else {
      setModalOpen(false);
    }
  };

  // Duplicate Line (1 to 20 copies with toast action)
  const handleDuplicate = (sourceLine: Line, count: number) => {
    const validCount = Math.max(1, Math.min(20, Math.trunc(count || 1)));
    const newCopies: Line[] = [];

    for (let i = 0; i < validCount; i++) {
      newCopies.push({
        ...sourceLine,
        id: generateLineId(`line-copy-${i + 1}`),
        lineNo: lines.length + i + 1,
      });
    }

    const updated = [...lines, ...newCopies];
    onUpdateLines(updated);
    setDuplicatePopoverOpenForLineId(null);
    setDuplicateCount(1);

    const firstCopyIndex = lines.length;
    toast.success(`${validCount} ${validCount > 1 ? "copies" : "copy"} added.`, {
      action: {
        label: "Edit",
        onClick: () => {
          handleOpenEditLine(newCopies[0], firstCopyIndex);
        },
      },
    });
  };

  // Remove Line with 8-second Undo
  const handleRemove = (index: number) => {
    const removedLine = lines[index];
    const removedIndex = index;
    const removedNo = removedLine.lineNo;

    const remaining = lines.filter((_, i) => i !== index).map((l, idx) => ({
      ...l,
      lineNo: idx + 1,
    }));

    onUpdateLines(remaining);

    toast(`Line ${removedNo} removed.`, {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () => {
          const restored = [...remaining];
          restored.splice(removedIndex, 0, removedLine);
          const renumbered = restored.map((l, idx) => ({ ...l, lineNo: idx + 1 }));
          onUpdateLines(renumbered);
          toast.success(`Line ${removedNo} restored.`);
        },
      },
    });
  };

  // Scroll to and highlight the first line that needs details
  const handleScrollToFirstNeedsDetails = () => {
    const targetIndex =
      summary.firstNeedsDetailsLineIndex !== undefined && summary.firstNeedsDetailsLineIndex !== null
        ? summary.firstNeedsDetailsLineIndex
        : lines.findIndex((l) => !lineStatus(l).isComplete);

    if (targetIndex >= 0 && lines[targetIndex]) {
      const line = lines[targetIndex];
      setHighlightedLineId(line.id);
      const el = document.getElementById(`line-row-${line.id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
      }
    }
  };

  return (
    <div className="w-full flex flex-col xl:flex-row gap-6 items-start pb-24 xl:pb-0">
      {/* Left Area: Lines Table & Empty State */}
      <div className="flex-1 w-full min-w-0 flex flex-col gap-6">
        {/* Header Bar: Title and Add Line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
              Lines
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              One line per role. Add the roles you need and duplicate where required.
            </p>
          </div>

          <Button
            type="button"
            onClick={handleOpenAddLine}
            className="min-h-[44px] px-5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Add line</span>
          </Button>
        </div>

        {/* 1. Empty State Graphic & CTA */}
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
              Add the roles you need, one line per role
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Need three engineers? Add one and duplicate it.
            </p>

            <Button
              type="button"
              onClick={handleOpenAddLine}
              className="mt-6 min-h-[44px] px-6 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              Add your first line
            </Button>
          </div>
        ) : (
          /* 2. Table (Desktop >= 768px) / Cards (Mobile < 768px) */
          <div className="w-full">
            {/* Desktop Table View (>= 768px) */}
            <div className="hidden md:block rounded-lg border border-border/80 bg-card overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border/80 bg-surface-2/60 text-muted-foreground font-semibold">
                    <th className="py-3 px-3 w-10 text-center">#</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-3">Working model</th>
                    <th className="py-3 px-3 text-center">Res.</th>
                    <th className="py-3 px-4">Salary range</th>
                    <th className="py-3 px-3 text-center">Months</th>
                    <th className="py-3 px-4 text-right">Cost</th>
                    <th className="py-3 px-2 w-12 text-center">⋯</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {lines.map((line, idx) => {
                    const status = lineStatus(line);
                    const { cost, working } = lineCost(line);
                    const isHighlighted = highlightedLineId === line.id;
                    const maxSalFormatted = formatAmount(working.maxSalary);
                    const costWorkingText = `${working.resources} × AED ${maxSalFormatted} × ${working.months} months`;
                    const hasSalaryRange = working.maxSalary > 0;

                    const gradeDisplay =
                      line.gradeCode ||
                      (line.gradeCodes && line.gradeCodes.length > 0
                        ? line.gradeCodes.join("–")
                        : line.gradeId || "—");

                    return (
                      <tr
                        key={line.id}
                        id={`line-row-${line.id}`}
                        tabIndex={0}
                        onClick={(e) => handleOpenEditLine(line, idx, e)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleOpenEditLine(line, idx, e);
                          }
                        }}
                        className={cn(
                          "cursor-pointer hover:bg-muted/40 transition-colors focus:outline-none focus:bg-muted/40",
                          isHighlighted && "bg-amber-500/10 dark:bg-amber-500/20 ring-1 ring-amber-500/40"
                        )}
                      >
                        {/* Number */}
                        <td className="py-3.5 px-3 text-center font-mono text-muted-foreground">
                          {line.lineNo}
                        </td>

                        {/* Designation & Category */}
                        <td className="py-3.5 px-4 min-w-[200px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium text-foreground text-sm">
                              {line.designationName || "Designation not chosen"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {line.categoryName || "Category not chosen"}
                            </span>

                            {/* Line Status Captions */}
                            {line.isNoLongerAvailable ? (
                              <span className="text-[11px] text-destructive font-semibold flex items-center gap-1 mt-1">
                                <AlertTriangle className="size-3.5 shrink-0" />
                                <span>No longer available, choose again</span>
                              </span>
                            ) : !status.isComplete ? (
                              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1 mt-1">
                                <AlertCircle className="size-3.5 shrink-0 text-amber-500" />
                                <span>Needs details: {status.missingItems.join(", ")}</span>
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Working Model */}
                        <td className="py-3.5 px-3 text-foreground whitespace-nowrap">
                          {line.deploymentName || line.deploymentId || "—"}
                        </td>

                        {/* Resources */}
                        <td className="py-3.5 px-3 text-center font-medium text-foreground">
                          {line.resources !== undefined && line.resources > 0
                            ? line.resources
                            : "—"}
                        </td>

                        {/* Salary Range */}
                        <td className="py-3.5 px-4 min-w-[160px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium text-foreground font-mono">
                              {gradeDisplay}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {hasSalaryRange ? `up to AED ${maxSalFormatted} / month` : "—"}
                            </span>
                          </div>
                        </td>

                        {/* Months */}
                        <td className="py-3.5 px-3 text-center text-foreground font-mono">
                          {line.months !== undefined && line.months > 0 ? line.months : "—"}
                        </td>

                        {/* Line Cost with Working on Hover & Focus */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <TooltipProvider delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div
                                  tabIndex={0}
                                  role="note"
                                  aria-label={`Cost: ${costWorkingText}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-block cursor-help font-semibold text-foreground hover:text-primary outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-xs px-1"
                                >
                                  <Amount value={cost} />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs font-mono">
                                {working.maxSalary > 0 && working.resources > 0 && working.months > 0 ? (
                                  costWorkingText
                                ) : (
                                  <span>Complete line details to calculate working</span>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </td>

                        {/* Row Actions Menu */}
                        <td
                          className="py-3.5 px-2 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative inline-block">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 rounded-md text-muted-foreground hover:text-foreground"
                                  aria-label={`Line ${line.lineNo} actions`}
                                >
                                  <MoreVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-36">
                                <DropdownMenuItem
                                  onClick={() => handleOpenEditLine(line, idx)}
                                >
                                  <Edit2 className="size-3.5 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setDuplicateCount(1);
                                    setDuplicatePopoverOpenForLineId(line.id);
                                  }}
                                >
                                  <Copy className="size-3.5 mr-2" />
                                  Duplicate
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleRemove(idx)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="size-3.5 mr-2" />
                                  Remove
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Duplicate Popover */}
                            <Popover
                              open={duplicatePopoverOpenForLineId === line.id}
                              onOpenChange={(open) => {
                                if (!open) {
                                  setDuplicatePopoverOpenForLineId(null);
                                  setDuplicateCount(1);
                                }
                              }}
                            >
                              <PopoverTrigger asChild>
                                <span className="sr-only">Duplicate</span>
                              </PopoverTrigger>
                              <PopoverContent
                                align="end"
                                className="w-56 p-3 shadow-lg"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex flex-col gap-2.5">
                                  <span className="text-xs font-semibold text-foreground">
                                    How many copies?
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="size-8 shrink-0"
                                      onClick={() =>
                                        setDuplicateCount((c) => Math.max(1, c - 1))
                                      }
                                      disabled={duplicateCount <= 1}
                                      aria-label="Decrease copy count"
                                    >
                                      -
                                    </Button>
                                    <input
                                      type="number"
                                      min={1}
                                      max={20}
                                      value={duplicateCount}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value, 10);
                                        if (!isNaN(val)) {
                                          setDuplicateCount(Math.max(1, Math.min(20, val)));
                                        }
                                      }}
                                      className="h-8 w-full rounded-md border border-input bg-background px-2 text-center text-xs font-medium text-foreground outline-none focus:border-primary"
                                      aria-label="Number of copies"
                                    />
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="size-8 shrink-0"
                                      onClick={() =>
                                        setDuplicateCount((c) => Math.min(20, c + 1))
                                      }
                                      disabled={duplicateCount >= 20}
                                      aria-label="Increase copy count"
                                    >
                                      +
                                    </Button>
                                  </div>
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => handleDuplicate(line, duplicateCount)}
                                    className="w-full text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 mt-1 cursor-pointer"
                                  >
                                    Duplicate
                                  </Button>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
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
                const { cost, working } = lineCost(line);
                const isHighlighted = highlightedLineId === line.id;
                const maxSalFormatted = formatAmount(working.maxSalary);
                const costWorkingText = `${working.resources} × AED ${maxSalFormatted} × ${working.months} months`;
                const hasSalaryRange = working.maxSalary > 0;

                const gradeDisplay =
                  line.gradeCode ||
                  (line.gradeCodes && line.gradeCodes.length > 0
                    ? line.gradeCodes.join("–")
                    : line.gradeId || "—");

                return (
                  <div
                    key={line.id}
                    id={`line-card-${line.id}`}
                    tabIndex={0}
                    onClick={(e) => handleOpenEditLine(line, idx, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleOpenEditLine(line, idx, e);
                    }}
                    className={cn(
                      "rounded-lg border border-border/80 bg-card p-4 flex flex-col gap-3 shadow-xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary",
                      isHighlighted && "bg-amber-500/10 dark:bg-amber-500/20 ring-1 ring-amber-500/40"
                    )}
                  >
                    {/* Card Header: #, Designation, Menu */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-semibold text-muted-foreground mt-0.5">
                          #{line.lineNo}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-medium text-foreground text-sm truncate">
                            {line.designationName || "Designation not chosen"}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {line.categoryName || "Category not chosen"}
                          </span>
                        </div>
                      </div>

                      <div onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-md text-muted-foreground hover:text-foreground"
                              aria-label={`Line ${line.lineNo} actions`}
                            >
                              <MoreVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-36">
                            <DropdownMenuItem onClick={() => handleOpenEditLine(line, idx)}>
                              <Edit2 className="size-3.5 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setDuplicateCount(1);
                                setDuplicatePopoverOpenForLineId(line.id);
                              }}
                            >
                              <Copy className="size-3.5 mr-2" />
                              Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleRemove(idx)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="size-3.5 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Mobile Duplicate Popover */}
                        <Popover
                          open={duplicatePopoverOpenForLineId === line.id}
                          onOpenChange={(open) => {
                            if (!open) {
                              setDuplicatePopoverOpenForLineId(null);
                              setDuplicateCount(1);
                            }
                          }}
                        >
                          <PopoverTrigger asChild>
                            <span className="sr-only">Duplicate</span>
                          </PopoverTrigger>
                          <PopoverContent
                            align="end"
                            className="w-56 p-3 shadow-lg"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex flex-col gap-2.5">
                              <span className="text-xs font-semibold text-foreground">
                                How many copies?
                              </span>
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="size-8"
                                  onClick={() =>
                                    setDuplicateCount((c) => Math.max(1, c - 1))
                                  }
                                  disabled={duplicateCount <= 1}
                                >
                                  -
                                </Button>
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={duplicateCount}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!isNaN(val)) {
                                      setDuplicateCount(Math.max(1, Math.min(20, val)));
                                    }
                                  }}
                                  className="h-8 w-full rounded-md border border-input bg-background px-2 text-center text-xs font-medium text-foreground outline-none focus:border-primary"
                                />
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="size-8"
                                  onClick={() =>
                                    setDuplicateCount((c) => Math.min(20, c + 1))
                                  }
                                  disabled={duplicateCount >= 20}
                                >
                                  +
                                </Button>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleDuplicate(line, duplicateCount)}
                                className="w-full text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 mt-1"
                              >
                                Duplicate
                              </Button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    {/* Captions */}
                    {line.isNoLongerAvailable ? (
                      <span className="text-xs text-destructive font-semibold flex items-center gap-1">
                        <AlertTriangle className="size-3.5 shrink-0" />
                        <span>No longer available, choose again</span>
                      </span>
                    ) : !status.isComplete ? (
                      <span className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                        <AlertCircle className="size-3.5 shrink-0 text-amber-500" />
                        <span>Needs details: {status.missingItems.join(", ")}</span>
                      </span>
                    ) : null}

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-3 gap-2 text-xs border-y border-border/60 py-2">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground">Model</span>
                        <span className="font-medium text-foreground truncate">
                          {line.deploymentName || line.deploymentId || "—"}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground">Resources</span>
                        <span className="font-medium text-foreground">
                          {line.resources !== undefined && line.resources > 0
                            ? line.resources
                            : "—"}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground">Months</span>
                        <span className="font-medium text-foreground">
                          {line.months !== undefined && line.months > 0 ? line.months : "—"}
                        </span>
                      </div>
                    </div>

                    {/* Footer: Salary Range & Line Cost */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex flex-col">
                        <span className="font-mono font-medium text-foreground">
                          {gradeDisplay}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {hasSalaryRange ? `up to AED ${maxSalFormatted} / mo` : "Range not set"}
                        </span>
                      </div>

                      <div
                        tabIndex={0}
                        role="note"
                        aria-label={`Cost: ${costWorkingText}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-right"
                      >
                        <Amount value={cost} className="font-semibold text-foreground text-sm" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Sticky Aside (at >= 1280px / xl) */}
      {lines.length > 0 && (
        <aside className="hidden xl:block w-[340px] shrink-0 sticky top-24 self-start">
          <BudgetSummary
            summary={summary}
            onScrollToFirstNeedsDetails={handleScrollToFirstNeedsDetails}
          />
        </aside>
      )}

      {/* 4. Sticky / Fixed Summary Bar above footer below 1280px (< xl) */}
      {lines.length > 0 && (
        <div
          data-testid="mobile-budget-bar"
          className="xl:hidden fixed bottom-[65px] left-0 right-0 z-30 border-t border-border/80 bg-card/95 backdrop-blur-md px-4 py-2.5 shadow-lg transition-all"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Estimated cost
                </span>
                <div className="flex items-baseline gap-1.5 truncate">
                  <Amount value={summary.total} className="font-bold text-foreground text-sm" />
                  <span className="text-[10px] text-muted-foreground truncate">
                    ({summary.linesCosted} {summary.linesCosted === 1 ? "line" : "lines"})
                  </span>
                </div>
              </div>

              <div className="hidden sm:flex flex-col border-l border-border/60 pl-3">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Resources
                </span>
                <span className="font-bold text-foreground text-sm">{summary.resources}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {summary.linesExcluded > 0 && (
                <button
                  type="button"
                  onClick={handleScrollToFirstNeedsDetails}
                  className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{summary.linesExcluded} need details</span>
                </button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileSummaryExpanded((prev) => !prev)}
                className="h-7 px-2.5 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
              >
                <span>{mobileSummaryExpanded ? "Hide" : "Summary"}</span>
                {mobileSummaryExpanded ? (
                  <ChevronDown className="size-3.5" />
                ) : (
                  <ChevronUp className="size-3.5" />
                )}
              </Button>
            </div>
          </div>

          {/* Expanded Drawer Upward */}
          {mobileSummaryExpanded && (
            <div className="mt-3 pt-3 border-t border-border/60 max-h-[60vh] overflow-y-auto">
              <BudgetSummary
                summary={summary}
                onScrollToFirstNeedsDetails={() => {
                  setMobileSummaryExpanded(false);
                  handleScrollToFirstNeedsDetails();
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* 5. Modal Shell with Progressive Line Editor Form */}
      <LineEditorModalShell
        open={modalOpen}
        line={editingLine}
        hasUnsavedChanges={isLineDirty}
        onClose={() => {
          setModalOpen(false);
          setIsLineDirty(false);
        }}
        onSave={(savedLine, addAnother) => {
          handleSaveModalLine(savedLine, addAnother);
          setIsLineDirty(false);
        }}
        triggerRef={triggerRef}
      >
        {editingLine && (
          <LineEditorProgressiveForm
            line={editingLine}
            allLines={lines}
            editingIndex={editingIndex}
            onUpdateLine={(updated) => {
              setEditingLine(updated);
              setIsLineDirty(true);
            }}
          />
        )}
      </LineEditorModalShell>
    </div>
  );
}
