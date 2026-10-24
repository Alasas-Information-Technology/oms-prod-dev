"use client";

import React, { useMemo, useEffect, useRef, useState } from "react";
import {
  Check,
  AlertCircle,
  RefreshCw,
  BarChart2,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import NumberFlow from "@number-flow/react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatAmount } from "@/lib/money";
import type { GradeOption } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface SalaryRangeSelectorProps {
  grades: GradeOption[];
  selectedGradeIds: string[];
  onChange: (gradeIds: string[]) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  disabled?: boolean;
}

function isBandSet(grade: GradeOption): boolean {
  const min = grade.minSalary ?? grade.band?.min ?? 0;
  const max = grade.maxSalary ?? grade.band?.max ?? 0;
  return min > 0 || max > 0;
}

function getGradeMin(grade: GradeOption): number {
  return grade.minSalary ?? grade.band?.min ?? 0;
}

function getGradeMax(grade: GradeOption): number {
  return grade.maxSalary ?? grade.band?.max ?? 0;
}

export function SalaryRangeSelector({
  grades,
  selectedGradeIds,
  onChange,
  isLoading = false,
  error = null,
  onRetry,
  disabled = false,
}: SalaryRangeSelectorProps) {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // View mode: 'chart' (horizontal column chart with scale) vs 'grid' (responsive compact tiles)
  const [viewMode, setViewMode] = useState<"chart" | "grid">("chart");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);

  // Horizontal scroll tracking for Chart View
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [grades.length, viewMode]);

  const handleScroll = (dir: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const amount = dir === "left" ? -320 : 320;
    el.scrollBy({ left: amount, behavior: "smooth" });
    setTimeout(checkScroll, 350);
  };

  // 1. Filter selectable grades vs band-not-set
  const selectableGrades = useMemo(() => {
    return grades.filter((g) => isBandSet(g));
  }, [grades]);

  // 2. Pre-select if only one grade exists
  useEffect(() => {
    if (selectableGrades.length === 1 && selectedGradeIds.length === 0 && !disabled) {
      onChange([selectableGrades[0].id]);
    }
  }, [selectableGrades, selectedGradeIds.length, onChange, disabled]);

  // 3. Compute scale bounds (in fils) across ALL selectable grades
  const scale = useMemo(() => {
    if (selectableGrades.length === 0) {
      return { min: 1_000_000, max: 4_000_000, ticks: [1_000_000, 2_000_000, 3_000_000, 4_000_000] };
    }

    const allMins = selectableGrades.map((g) => getGradeMin(g)).filter((v) => v > 0);
    const allMaxs = selectableGrades.map((g) => getGradeMax(g)).filter((v) => v > 0);

    const rawMin = allMins.length > 0 ? Math.min(...allMins) : 1_000_000;
    const rawMax = allMaxs.length > 0 ? Math.max(...allMaxs) : 4_000_000;

    // Round min down to nearest 4,000 AED (400,000 fils) and max up
    const step = 400_000; // 4,000 AED ticks
    const min = Math.max(0, Math.floor(rawMin / step) * step);
    const max = Math.ceil(rawMax / step) * step;

    const ticks: number[] = [];
    for (let t = max; t >= min; t -= step) {
      ticks.push(t);
    }
    if (ticks.length < 2) {
      ticks.push(min);
    }

    return { min, max: Math.max(max, min + step), ticks };
  }, [selectableGrades]);

  // 4. Highest maximum among selected grades
  const { highestMax, highestGradeId } = useMemo(() => {
    let highest = 0;
    let highestId = "";

    for (const gid of selectedGradeIds) {
      const g = grades.find((gr) => gr.id === gid);
      if (g && isBandSet(g)) {
        const gMax = getGradeMax(g);
        if (gMax > highest) {
          highest = gMax;
          highestId = g.id;
        }
      }
    }

    return { highestMax: highest, highestGradeId: highestId };
  }, [grades, selectedGradeIds]);

  // 5. Filtered grades list (based on search and selected-only filter)
  const filteredGrades = useMemo(() => {
    let list = grades;

    if (showSelectedOnly) {
      list = list.filter((g) => selectedGradeIds.includes(g.id));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((g) => {
        const codeMatch = g.code.toLowerCase().includes(q);
        const detailsMatch = g.details ? g.details.toLowerCase().includes(q) : false;
        const minVal = Math.round(getGradeMin(g) / 100_000);
        const maxVal = Math.round(getGradeMax(g) / 100_000);
        const salaryMatch = `${minVal}k`.includes(q) || `${maxVal}k`.includes(q) || `${minVal}`.includes(q) || `${maxVal}`.includes(q);
        return codeMatch || detailsMatch || salaryMatch;
      });
    }

    return list;
  }, [grades, showSelectedOnly, selectedGradeIds, searchQuery]);

  // 6. Select / Deselect handlers
  const handleToggle = (grade: GradeOption) => {
    if (disabled || !isBandSet(grade)) return;
    const isSelected = selectedGradeIds.includes(grade.id);
    if (isSelected) {
      onChange(selectedGradeIds.filter((id) => id !== grade.id));
    } else {
      onChange([...selectedGradeIds, grade.id]);
    }
  };

  const handleSelectAll = (e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    const allIds = selectableGrades.map((g) => g.id);
    onChange(allIds);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    onChange([]);
  };

  // Keyboard navigation between cards
  const handleKeyDown = (e: React.KeyboardEvent, index: number, grade: GradeOption) => {
    if (disabled) return;

    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      handleToggle(grade);
      return;
    }

    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = (index + 1) % filteredGrades.length;
      cardRefs.current[nextIndex]?.focus();
      return;
    }

    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prevIndex = (index - 1 + filteredGrades.length) % filteredGrades.length;
      cardRefs.current[prevIndex]?.focus();
      return;
    }
  };

  // Loading skeleton state
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 py-6" data-testid="salary-range-loading">
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 bg-muted/60 animate-pulse rounded" />
          <div className="h-4 w-20 bg-muted/60 animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 h-56 items-end">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-full bg-muted/40 animate-pulse rounded-md border border-border/40 flex flex-col justify-end p-2 gap-2"
            >
              <div className="h-24 bg-muted/70 rounded w-full" />
              <div className="h-3 bg-muted/70 rounded w-12 mx-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div
        className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-3 text-xs text-destructive"
        data-testid="salary-range-error"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
        {onRetry && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onRetry}
            className="h-7 px-3 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="size-3" />
            <span>Retry</span>
          </Button>
        )}
      </div>
    );
  }

  // Empty state
  if (grades.length === 0) {
    return (
      <div
        className="rounded-lg border border-dashed border-border/80 bg-surface p-6 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-1"
        data-testid="salary-range-empty"
      >
        <span className="font-medium text-foreground">No grades configured</span>
        <span>No grades found for this working model, category, and designation combination.</span>
      </div>
    );
  }

  // Scale height percentage calculator
  const totalSpan = Math.max(1, scale.max - scale.min);
  const getTopPercent = (val: number) => {
    const clamped = Math.max(scale.min, Math.min(scale.max, val));
    return ((scale.max - clamped) / totalSpan) * 100;
  };
  const getBottomPercent = (val: number) => {
    const clamped = Math.max(scale.min, Math.min(scale.max, val));
    return ((clamped - scale.min) / totalSpan) * 100;
  };

  const highestTopPercent = highestMax > 0 ? getTopPercent(highestMax) : null;
  const isSingleGrade = selectableGrades.length === 1;
  const hasMultipleGrades = selectableGrades.length > 1;

  return (
    <div className="w-full flex flex-col gap-4" data-testid="salary-range-selector">
      {/* ── Top Action & Filter Toolbar ───────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Selection count & quick filter buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-foreground text-sm sm:text-base tracking-tight">
            {selectedGradeIds.length} of {selectableGrades.length} selected
          </span>

          {isSingleGrade && (
            <span className="text-xs text-muted-foreground italic">
              (Only one grade is configured for this combination)
            </span>
          )}

          {/* Quick toggle to show selected only when multiple grades exist */}
          {selectedGradeIds.length > 0 && !isSingleGrade && (
            <button
              type="button"
              onClick={() => setShowSelectedOnly((prev) => !prev)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border shadow-2xs",
                showSelectedOnly
                  ? "bg-secondary text-secondary-foreground border-secondary"
                  : "bg-muted/70 text-muted-foreground border-border/80 hover:bg-muted hover:text-foreground"
              )}
            >
              {showSelectedOnly ? "Showing selected only" : `Review selected (${selectedGradeIds.length})`}
            </button>
          )}

          {/* Select all / Clear actions */}
          {!disabled && selectableGrades.length > 1 && (
            <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm text-secondary pl-1">
              <button
                type="button"
                onClick={handleSelectAll}
                className="hover:underline cursor-pointer focus:outline-none transition-colors"
              >
                Select all
              </button>
              <span className="text-muted-foreground/40">·</span>
              <button
                type="button"
                onClick={handleClear}
                className="hover:underline cursor-pointer text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Right: Search Box, View Mode Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box when there are multiple grades */}
          {hasMultipleGrades && (
            <div className="relative flex items-center w-full sm:w-64">
              <Search className="size-4 text-muted-foreground absolute left-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search grade or salary (e.g. G1, 20k)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full pl-9 pr-8 text-sm bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/50 focus:border-secondary transition-all placeholder:text-muted-foreground/70"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          {/* View Mode Toggle (Chart vs Grid) on screens >= 640px */}
          <div className="hidden sm:flex items-center rounded-xl border border-border/80 p-1 bg-muted/30">
            <button
              type="button"
              onClick={() => setViewMode("chart")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                viewMode === "chart"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Column Chart View (Shared Scale)"
            >
              <BarChart2 className="size-4" />
              <span>Chart</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                viewMode === "grid"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Tile Grid View (Cards)"
            >
              <LayoutGrid className="size-4" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filtered Empty State */}
      {filteredGrades.length === 0 && (
        <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-8 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
          <span>No grades match your search or filter criteria.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setShowSelectedOnly(false);
            }}
            className="h-7 text-xs mt-1"
          >
            Reset filter
          </Button>
        </div>
      )}

      {/* Graphical Chart & Grid Containers */}
      {filteredGrades.length > 0 && (
        <TooltipProvider delayDuration={150}>
          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* VIEW MODE 1: CHART VIEW (Columns on Shared Vertical Scale)         */}
          {/* ─────────────────────────────────────────────────────────────────── */}
          {viewMode === "chart" && (
            <div
              role="group"
              aria-label="Salary range grades chart"
              className="hidden sm:flex flex-col relative rounded-2xl border border-border/80 bg-card p-4 pb-6 overflow-hidden select-none shadow-2xs"
            >
              {/* Header row on chart: scale title, highest selected, & horizontal scroll buttons */}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">Monthly salary (AED)</span>
                  {filteredGrades.length > 6 && (
                    <span className="text-[10px] text-muted-foreground/80 font-normal">
                      · Scroll horizontally or use arrows to view all {filteredGrades.length} grades
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {highestMax > 0 && (
                    <span className="font-semibold text-secondary flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-secondary animate-pulse" />
                      <span>Highest selected: </span>
                      <NumberFlow
                        value={highestMax / 100}
                        format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
                        locales="en-AE"
                      />
                    </span>
                  )}

                  {/* Horizontal Scroll Arrows when grades exceed comfortable width */}
                  {filteredGrades.length > 5 && (
                    <div className="flex items-center gap-1 border-l border-border/60 pl-2">
                      <button
                        type="button"
                        onClick={() => handleScroll("left")}
                        disabled={!canScrollLeft}
                        className={cn(
                          "size-6 rounded-md border border-border/80 flex items-center justify-center transition-colors",
                          canScrollLeft
                            ? "hover:bg-muted text-foreground cursor-pointer"
                            : "opacity-40 text-muted-foreground cursor-not-allowed"
                        )}
                        aria-label="Scroll grades left"
                      >
                        <ChevronLeft className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleScroll("right")}
                        disabled={!canScrollRight}
                        className={cn(
                          "size-6 rounded-md border border-border/80 flex items-center justify-center transition-colors",
                          canScrollRight
                            ? "hover:bg-muted text-foreground cursor-pointer"
                            : "opacity-40 text-muted-foreground cursor-not-allowed"
                        )}
                        aria-label="Scroll grades right"
                      >
                        <ChevronRight className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Main Chart Area with STICKY Left Y-Axis & Horizontally Scrollable Cards */}
              <div
                ref={scrollContainerRef}
                onScroll={checkScroll}
                className="relative w-full h-80 sm:h-88 overflow-x-auto overflow-y-hidden scrollbar-thin scrollbar-thumb-border/80 scrollbar-track-transparent flex"
              >
                {/* STICKY Left Y-Axis: scale ticks stay anchored while scrolling horizontally */}
                <div className="sticky left-0 z-30 w-20 shrink-0 h-full bg-card border-r border-border/70 pr-2.5 pointer-events-none shadow-[4px_0_12px_rgba(0,0,0,0.06)]">
                  {scale.ticks.map((tickVal) => {
                    const topPct = getTopPercent(tickVal);
                    return (
                      <div
                        key={`tick-${tickVal}`}
                        style={{ top: `${topPct}%` }}
                        className="absolute right-2.5 -translate-y-1/2 text-xs sm:text-sm font-bold tabular-nums text-muted-foreground flex items-center gap-1.5"
                      >
                        <span>{Math.round(tickVal / 100_000)}k</span>
                        <span className="text-border">┤</span>
                      </div>
                    );
                  })}
                </div>

                {/* Scrollable Track containing background lines and column cards */}
                <div
                  className={cn(
                    "relative flex pl-4 h-full z-10",
                    filteredGrades.length <= 5 ? "flex-1" : "min-w-max"
                  )}
                >
                  {/* Background Horizontal Gridlines extending across full width */}
                  <div className="absolute inset-y-0 left-0 right-0 pointer-events-none">
                    {scale.ticks.map((tickVal) => {
                      const topPct = getTopPercent(tickVal);
                      return (
                        <div
                          key={`grid-${tickVal}`}
                          style={{ top: `${topPct}%` }}
                          className="absolute inset-x-0 border-b border-border/30 border-dashed"
                        />
                      );
                    })}

                    {/* Dashed line marking highest maximum among selected grades */}
                    {highestTopPercent !== null && (
                      <div
                        style={{ top: `${highestTopPercent}%` }}
                        className="absolute inset-x-0 border-t-2 border-dashed border-secondary z-20 flex items-center justify-end pr-2 transition-all duration-300 pointer-events-none"
                      >
                        <span className="bg-card/95 border border-secondary/40 px-2.5 py-1 rounded-md text-xs sm:text-sm font-extrabold tabular-nums text-secondary shadow-xs -translate-y-1/2">
                          <NumberFlow
                            value={highestMax / 100}
                            format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
                            locales="en-AE"
                          />
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Grade Column Cards: larger widths guarantee readable labels and spacing */}
                  <div
                    className={cn(
                      "flex items-stretch gap-3.5 h-full relative z-10",
                      filteredGrades.length <= 5 ? "w-full" : "min-w-max"
                    )}
                  >
                    {filteredGrades.map((grade, idx) => {
                      const isSelected = selectedGradeIds.includes(grade.id);
                      const hasBand = isBandSet(grade);
                      const minVal = getGradeMin(grade);
                      const maxVal = getGradeMax(grade);
                      const isHighest = hasBand && grade.id === highestGradeId && isSelected;

                      const bottomPct = hasBand ? getBottomPercent(minVal) : 0;
                      const topPct = hasBand ? getTopPercent(maxVal) : 100;
                      const barHeightPct = Math.max(4, 100 - topPct - bottomPct);

                      const bandText = hasBand
                        ? `AED ${formatAmount(minVal)} to ${formatAmount(maxVal)}`
                        : "Band not set";

                      const screenReaderText = `Grade ${grade.code}, ${bandText}, ${
                        !hasBand ? "disabled" : isSelected ? "selected" : "not selected"
                      }`;

                      return (
                        <Tooltip key={grade.id}>
                          <TooltipTrigger asChild>
                            <div
                              ref={(el) => {
                                cardRefs.current[idx] = el;
                              }}
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={screenReaderText}
                              tabIndex={hasBand && !disabled ? 0 : -1}
                              onClick={() => handleToggle(grade)}
                              onKeyDown={(e) => handleKeyDown(e, idx, grade)}
                              className={cn(
                                "relative h-full flex flex-col justify-between rounded-2xl border p-3 sm:p-3.5 transition-all duration-150 text-center group",
                                filteredGrades.length <= 5
                                  ? "flex-1 min-w-[130px] sm:min-w-[145px] max-w-[210px]"
                                  : "w-[130px] sm:w-[145px] min-w-[130px] sm:min-w-[145px] shrink-0",
                                "focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-1 hover:-translate-y-1 hover:shadow-md active:scale-[0.98]",
                                !hasBand
                                  ? "bg-muted/20 border-border/50 opacity-60 cursor-not-allowed"
                                  : isSelected
                                  ? "border-secondary bg-secondary/10 shadow-xs cursor-pointer ring-2 ring-secondary/30"
                                  : "border-border/80 bg-card dark:bg-background hover:border-secondary/40 cursor-pointer"
                              )}
                            >
                              {/* Top: Checkbox and Grade Code */}
                              <div className="flex items-center justify-between gap-2 w-full shrink-0">
                                <div
                                  className={cn(
                                    "size-5 rounded-md border flex items-center justify-center transition-colors shrink-0 shadow-2xs",
                                    !hasBand
                                      ? "border-muted bg-muted/40"
                                      : isSelected
                                      ? "border-secondary bg-secondary text-secondary-foreground"
                                      : "border-input bg-card dark:bg-background group-hover:border-secondary/50"
                                  )}
                                >
                                  {isSelected && <Check className="size-3.5 stroke-[3]" />}
                                </div>

                                <span
                                  className={cn(
                                    "font-extrabold text-sm sm:text-base truncate max-w-[90px] transition-colors",
                                    isSelected
                                      ? "text-secondary font-black"
                                      : "text-foreground group-hover:text-foreground"
                                  )}
                                  title={`Grade ${grade.code}`}
                                >
                                  {grade.code}
                                </span>
                              </div>

                              {/* Middle: Floating Bar or Hatched Area */}
                              <div className="relative flex-1 w-full my-2.5">
                                {!hasBand ? (
                                  <div className="absolute inset-0 rounded-xl flex items-center justify-center border border-dashed border-border/60 bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,rgba(150,150,150,0.1)_6px,rgba(150,150,150,0.1)_12px)]">
                                    <span className="text-xs text-muted-foreground font-semibold rotate-[-45deg] whitespace-nowrap">
                                      Band not set
                                    </span>
                                  </div>
                                ) : (
                                  <div
                                    style={{
                                      bottom: `${bottomPct}%`,
                                      height: `${barHeightPct}%`,
                                    }}
                                    className={cn(
                                      "absolute inset-x-1 sm:inset-x-1.5 rounded-xl transition-all duration-200 flex flex-col justify-between items-center py-1.5 px-1 shadow-xs",
                                      isSelected
                                        ? "bg-secondary text-secondary-foreground shadow-sm ring-1 ring-secondary/40"
                                        : "bg-muted-foreground/20 text-muted-foreground group-hover:bg-muted-foreground/30"
                                    )}
                                  >
                                    <span className="text-xs sm:text-[13px] font-extrabold tabular-nums leading-none">
                                      {Math.round(maxVal / 100_000)}k
                                    </span>
                                    <span className="text-xs sm:text-[13px] font-extrabold tabular-nums leading-none">
                                      {Math.round(minVal / 100_000)}k
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Bottom: Band figures & "Used for cost" tag */}
                              <div className="shrink-0 flex flex-col items-center gap-1.5 w-full pt-2 border-t border-border/50">
                                {isHighest && (
                                  <span className="bg-secondary/15 text-secondary border border-secondary/30 text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-md leading-none animate-in fade-in-0 duration-150 truncate max-w-full">
                                    Used for cost
                                  </span>
                                )}
                                <span className="text-xs sm:text-sm text-foreground/80 font-bold tabular-nums truncate w-full">
                                  {hasBand
                                    ? `${Math.round(minVal / 100_000)}k – ${Math.round(maxVal / 100_000)}k`
                                    : "—"}
                                </span>
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-xs font-medium">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-semibold text-foreground">
                                Grade {grade.code} {grade.details ? `· ${grade.details}` : ""}
                              </span>
                              <span>{bandText}</span>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* VIEW MODE 2: GRID VIEW (Multi-Column Tile Grid)                    */}
          {/* ─────────────────────────────────────────────────────────────────── */}
          {viewMode === "grid" && (
            <div
              role="group"
              aria-label="Salary range grades grid"
              className="hidden sm:grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5"
            >
              {filteredGrades.map((grade, idx) => {
                const isSelected = selectedGradeIds.includes(grade.id);
                const hasBand = isBandSet(grade);
                const minVal = getGradeMin(grade);
                const maxVal = getGradeMax(grade);
                const isHighest = hasBand && grade.id === highestGradeId && isSelected;

                const leftPct = hasBand ? getBottomPercent(minVal) : 0;
                const rightPct = hasBand ? 100 - getTopPercent(maxVal) : 0;
                const barWidthPct = Math.max(8, rightPct - leftPct);

                return (
                  <div
                    key={`grid-card-${grade.id}`}
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => handleToggle(grade)}
                    className={cn(
                      "rounded-2xl border p-4 sm:p-4.5 flex flex-col justify-between gap-3.5 transition-all duration-150 cursor-pointer select-none",
                      "focus:outline-none focus:ring-2 focus:ring-secondary hover:-translate-y-1 hover:shadow-md active:scale-[0.99]",
                      !hasBand
                        ? "bg-muted/20 border-border/50 opacity-60 cursor-not-allowed"
                        : isSelected
                        ? "border-secondary bg-secondary/10 ring-2 ring-secondary/30 shadow-xs"
                        : "border-border/80 bg-card hover:border-secondary/40"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "size-5 rounded-md border flex items-center justify-center transition-colors shrink-0 shadow-2xs",
                            !hasBand
                              ? "border-muted bg-muted/40"
                              : isSelected
                              ? "border-secondary bg-secondary text-secondary-foreground"
                              : "border-input bg-background"
                          )}
                        >
                          {isSelected && <Check className="size-3.5 stroke-[3]" />}
                        </div>
                        <span
                          className={cn(
                            "font-bold text-base sm:text-lg truncate",
                            isSelected ? "text-secondary font-black" : "text-foreground"
                          )}
                        >
                          Grade {grade.code}
                        </span>
                      </div>

                      {isHighest && (
                        <span className="bg-secondary/15 text-secondary border border-secondary/30 text-xs font-bold px-2 py-0.5 rounded-md leading-none shrink-0">
                          Used for cost
                        </span>
                      )}
                    </div>

                    {/* Mini Range Bar */}
                    {hasBand ? (
                      <div className="flex flex-col gap-2">
                        <div className="relative h-3 w-full bg-muted/50 rounded-full overflow-hidden">
                          <div
                            style={{
                              left: `${leftPct}%`,
                              width: `${barWidthPct}%`,
                            }}
                            className={cn(
                              "absolute top-0 bottom-0 rounded-full transition-all duration-200",
                              isSelected ? "bg-secondary" : "bg-muted-foreground/30"
                            )}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs sm:text-sm font-bold tabular-nums text-foreground/80">
                          <span>AED {formatAmount(minVal)}</span>
                          <span>AED {formatAmount(maxVal)}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs sm:text-sm text-muted-foreground italic">Band not set</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────────── */}
          {/* MOBILE VIEW: Stacked Row Cards (< 640px)                           */}
          {/* ─────────────────────────────────────────────────────────────────── */}
          <div
            role="group"
            aria-label="Salary range grades"
            className="sm:hidden flex flex-col gap-3"
          >
            {filteredGrades.map((grade, idx) => {
              const isSelected = selectedGradeIds.includes(grade.id);
              const hasBand = isBandSet(grade);
              const minVal = getGradeMin(grade);
              const maxVal = getGradeMax(grade);
              const isHighest = hasBand && grade.id === highestGradeId && isSelected;

              const leftPct = hasBand ? getBottomPercent(minVal) : 0;
              const rightPct = hasBand ? 100 - getTopPercent(maxVal) : 0;
              const barWidthPct = Math.max(5, rightPct - leftPct);

              return (
                <div
                  key={`mobile-${grade.id}`}
                  role="checkbox"
                  aria-checked={isSelected}
                  tabIndex={hasBand && !disabled ? 0 : -1}
                  onClick={() => handleToggle(grade)}
                  onKeyDown={(e) => handleKeyDown(e, idx, grade)}
                  className={cn(
                    "rounded-2xl border p-4 flex flex-col gap-2.5 transition-all duration-150",
                    "focus:outline-none focus:ring-2 focus:ring-secondary hover:-translate-y-0.5 active:scale-[0.99]",
                    !hasBand
                      ? "bg-muted/20 border-border/50 opacity-60 cursor-not-allowed"
                      : isSelected
                      ? "border-secondary bg-secondary/10 shadow-xs ring-2 ring-secondary/30 cursor-pointer"
                      : "border-border/80 bg-card hover:border-secondary/40 cursor-pointer"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "size-5 rounded-md border flex items-center justify-center transition-colors shadow-2xs",
                          !hasBand
                            ? "border-muted bg-muted/40"
                            : isSelected
                            ? "border-secondary bg-secondary text-secondary-foreground"
                            : "border-input bg-background"
                        )}
                      >
                        {isSelected && <Check className="size-3.5 stroke-[3]" />}
                      </div>
                      <span
                        className={cn(
                          "font-bold text-base",
                          isSelected ? "text-secondary font-black" : "text-foreground"
                        )}
                      >
                        Grade {grade.code}
                      </span>
                      {grade.details && (
                        <span className="text-xs text-muted-foreground truncate">
                          {grade.details}
                        </span>
                      )}
                    </div>

                    {isHighest && (
                      <span className="bg-secondary/15 text-secondary border border-secondary/30 text-xs font-bold px-2 py-0.5 rounded-md">
                        Used for cost
                      </span>
                    )}
                  </div>

                  {/* Horizontal Range Bar on Shared Scale */}
                  {hasBand ? (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="relative h-4 w-full bg-muted/40 rounded-full overflow-hidden">
                        <div
                          style={{
                            left: `${leftPct}%`,
                            width: `${barWidthPct}%`,
                          }}
                          className={cn(
                            "absolute top-0 bottom-0 rounded-full transition-all duration-200",
                            isSelected ? "bg-secondary" : "bg-muted-foreground/30"
                          )}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs sm:text-sm font-bold tabular-nums text-foreground/80">
                        <span>AED {formatAmount(minVal)}</span>
                        <span>AED {formatAmount(maxVal)}</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground italic">
                      Band not set
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}
