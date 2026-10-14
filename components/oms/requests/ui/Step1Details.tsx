"use client";

import React, { useState, useRef, useEffect } from "react";
import { format } from "date-fns";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Info,
  Sparkles,
  ChevronRight,
  Plus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DatePickerField } from "@/components/shared/DatePickerField";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import {
  months,
  computeQuickSetEndDate,
  getFirstOfNextMonth,
  isDateBeforeToday,
} from "@/lib/requisition/services";
import type { Request } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface Step1ValidationErrors {
  title?: string;
  engagementStart?: string;
  engagementEnd?: string;
  engagementPeriod?: string;
  justification?: string;
}

export interface Step1DetailsProps {
  request: Request;
  onUpdate: (patch: Partial<Request>) => void;
  onBlurField?: (fieldName: string) => void;
  errors?: Step1ValidationErrors;
  otherDrafts?: Request[];
  onResumeDraft?: (draft: Request) => void;
  isResuming?: boolean;
}

export function Step1Details({
  request,
  onUpdate,
  onBlurField,
  errors = {},
  otherDrafts = [],
  onResumeDraft,
  isResuming = false,
}: Step1DetailsProps) {
  const [draftsPopoverOpen, setDraftsPopoverOpen] = useState(false);

  // Field element refs for scroll-to-focus
  const titleInputRef = useRef<HTMLInputElement>(null);
  const justificationTextareaRef = useRef<HTMLTextAreaElement>(null);
  const periodSectionRef = useRef<HTMLDivElement>(null);

  const title = request.title || "";
  const justification = request.justification || "";
  const start = request.engagementStart || "";
  const end = request.engagementEnd || "";

  // Duration calculation
  const duration = months(start, end);

  // Fiscal years calculation
  const startYear = start ? start.slice(0, 4) : "";
  const endYear = end ? end.slice(0, 4) : "";
  const spansFiscalYears = !!(startYear && endYear && startYear !== endYear);
  const fyLabel = startYear
    ? spansFiscalYears
      ? `FY${startYear}–FY${endYear}`
      : `FY${startYear}`
    : "";

  // Title handlers
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, 120);
    onUpdate({ title: val });
  };

  const handleTitleBlur = () => {
    const trimmed = title.trim();
    if (trimmed !== title) {
      onUpdate({ title: trimmed });
    }
    onBlurField?.("title");
  };

  const handleSuggestionClick = (suggestionText: string) => {
    // Spec: "Suggestion chips insert the text if the field is empty, otherwise do nothing (no overwrite)."
    if (!title.trim()) {
      onUpdate({ title: suggestionText });
      titleInputRef.current?.focus();
    }
  };

  // Period handlers
  const startDateObj = start ? new Date(start + "T00:00:00") : undefined;
  const endDateObj = end ? new Date(end + "T00:00:00") : undefined;

  const handleStartDateChange = (date: Date | undefined) => {
    if (!date) {
      onUpdate({ engagementStart: "" });
    } else {
      const formatted = format(date, "yyyy-MM-dd");
      onUpdate({ engagementStart: formatted });
    }
  };

  const handleEndDateChange = (date: Date | undefined) => {
    if (!date) {
      onUpdate({ engagementEnd: "" });
    } else {
      const formatted = format(date, "yyyy-MM-dd");
      onUpdate({ engagementEnd: formatted });
    }
  };

  const handleQuickSet = (monthsCount: number) => {
    let effectiveStart = start;
    if (!effectiveStart) {
      effectiveStart = getFirstOfNextMonth();
    }
    const computedEnd = computeQuickSetEndDate(effectiveStart, monthsCount);
    onUpdate({
      engagementStart: effectiveStart,
      engagementEnd: computedEnd,
    });
  };

  // Justification handlers
  const handleJustificationChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value.slice(0, 500);
    onUpdate({ justification: val });
  };

  const handleJustificationBlur = () => {
    onBlurField?.("justification");
  };

  const handleStarterClick = (starterText: string) => {
    // Spec: "Starter chips append an editable sentence. A chip already used is shown as used."
    let nextVal = justification.trim();
    if (!nextVal) {
      nextVal = starterText;
    } else {
      nextVal = `${nextVal} ${starterText}`;
    }
    const capped = nextVal.slice(0, 500);
    onUpdate({ justification: capped });

    if (justificationTextareaRef.current) {
      justificationTextareaRef.current.focus();
      // Set cursor to end
      const len = capped.length;
      justificationTextareaRef.current.setSelectionRange(len, len);
    }
  };

  // Live checklist states
  const isTitleComplete = title.trim().length >= 3 && title.trim().length <= 120;
  const isPeriodComplete =
    !!start &&
    !!end &&
    !isDateBeforeToday(start) &&
    duration.totalMonths > 0 &&
    duration.totalMonths <= REQUISITION_SETTINGS.maxEngagementMonths;
  const isJustificationComplete =
    justification.trim().length >= 30 && justification.trim().length <= 500;

  return (
    <div className="w-full">
      {/* Drafts banner (if drafts exist and not resuming) */}
      {!isResuming && otherDrafts.length > 0 && (
        <div
          data-testid="drafts-banner"
          className="mb-6 flex items-center justify-between rounded-lg border border-border/70 bg-surface-2 px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2 text-foreground">
            <FileText className="size-4 text-primary shrink-0" />
            <span>
              You have {otherDrafts.length} draft{otherDrafts.length > 1 ? "s" : ""}.
            </span>
          </div>
          <Popover open={draftsPopoverOpen} onOpenChange={setDraftsPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-primary font-medium hover:underline"
              >
                Resume one
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 shadow-lg" align="end">
              <div className="border-b border-border/60 px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Saved Drafts
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-border/40">
                {otherDrafts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDraftsPopoverOpen(false);
                      onResumeDraft?.(d);
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-surface-2 transition-colors flex flex-col gap-1 focus:outline-none focus-visible:bg-surface-2"
                  >
                    <div className="text-sm font-medium text-foreground truncate">
                      {d.title || "Untitled requisition"}
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{d.number}</span>
                      <span>
                        {d.updatedAt ? new Date(d.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Main 2-column Layout */}
      <div className="flex flex-col xl:flex-row gap-8 items-start">
        {/* Form Column (max-w-[720px]) */}
        <div className="w-full max-w-[720px] flex-1 flex flex-col gap-8">
          {/* Read-only Context Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground font-medium mr-1">Context:</span>
            <Badge variant="outline" className="bg-surface-2/70 text-foreground font-normal border-border/80">
              Department: {request.departmentName || "Digital Security"}
            </Badge>
            <Badge variant="outline" className="bg-surface-2/70 text-foreground font-normal border-border/80">
              Organization: {request.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)"}
            </Badge>
            <Badge variant="outline" className="bg-surface-2/70 text-foreground font-normal border-border/80">
              Fiscal Year: {request.fiscalYear || `FY${new Date().getFullYear()}`}
            </Badge>
          </div>

          {/* Field 1: Title */}
          <div id="field-title" className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="requisition-title-input"
                className="text-sm font-semibold text-foreground flex items-center gap-1"
              >
                <span>Requisition title</span>
                <span className="text-destructive">*</span>
              </label>
              <span
                className={cn(
                  "text-xs font-mono tabular-nums",
                  title.length > 110 ? "text-amber-500 font-semibold" : "text-muted-foreground"
                )}
              >
                {title.length} / 120
              </span>
            </div>

            <div className="relative">
              <Input
                id="requisition-title-input"
                ref={titleInputRef}
                value={title}
                onChange={handleTitleChange}
                onBlur={handleTitleBlur}
                placeholder="e.g. Senior security team expansion"
                error={errors.title}
                className="min-h-[44px] text-sm"
                aria-describedby={errors.title ? "title-error" : undefined}
                aria-invalid={!!errors.title}
              />
            </div>

            {/* Suggestions Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-muted-foreground" />
                Suggestions:
              </span>
              {REQUISITION_SETTINGS.suggestionStarters.title.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSuggestionClick(suggestion)}
                  disabled={title.trim().length > 0}
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors border",
                    title.trim().length > 0
                      ? "opacity-50 cursor-not-allowed border-border/50 bg-surface-2/40 text-muted-foreground"
                      : "border-border/80 bg-surface-2 hover:bg-surface hover:border-primary/50 text-foreground cursor-pointer focus:outline-none focus:border-primary"
                  )}
                  title={title.trim().length > 0 ? "Title is already entered (no overwrite)" : `Use "${suggestion}"`}
                >
                  <Plus className="size-3 text-muted-foreground" />
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Field 2: Engagement Period */}
          <div id="field-period" ref={periodSectionRef} className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-foreground flex items-center gap-1">
                <span>Engagement period</span>
                <span className="text-destructive">*</span>
              </label>
              {duration.totalMonths > 0 && (
                <span className="text-xs font-medium text-foreground bg-surface-2 px-2.5 py-1 rounded-md border border-border/60 flex items-center gap-1.5">
                  <Clock className="size-3.5 text-primary" />
                  <span>⏱ {duration.formatted} (calculated)</span>
                </span>
              )}
            </div>

            {/* Start and End Date Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div id="field-engagementStart">
                <DatePickerField
                  label="Start date *"
                  value={startDateObj}
                  onChange={handleStartDateChange}
                  dateFormat="dd MMM yyyy"
                  placeholder="01 Sep 2026"
                  error={errors.engagementStart}
                  className="w-full"
                />
              </div>

              <div id="field-engagementEnd">
                <DatePickerField
                  label="End date *"
                  value={endDateObj}
                  onChange={handleEndDateChange}
                  dateFormat="dd MMM yyyy"
                  placeholder="31 Aug 2027"
                  error={errors.engagementEnd}
                  className="w-full"
                />
              </div>
            </div>

            {errors.engagementPeriod && (
              <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                <AlertCircle className="size-3.5" />
                <span>{errors.engagementPeriod}</span>
              </p>
            )}

            {/* Quick-set Chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">Quick set:</span>
              {[6, 12, 24].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleQuickSet(m)}
                  className="px-3 py-1.5 rounded-full border border-border/80 bg-surface-2 hover:bg-surface hover:border-primary/60 text-foreground transition-colors font-medium focus:outline-none focus:border-primary"
                >
                  {m} months
                </button>
              ))}
            </div>

            {/* Timeline Strip */}
            {start && end && duration.totalMonths > 0 && (
              <div className="mt-2 p-3.5 rounded-lg border border-border/70 bg-surface-2/60 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs text-foreground font-medium">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-primary" />
                    <span>
                      {startDateObj ? format(startDateObj, "MMM yyyy") : start} → {endDateObj ? format(endDateObj, "MMM yyyy") : end}
                    </span>
                  </div>
                  {fyLabel && (
                    <Badge variant="secondary" className="text-[11px] font-mono">
                      {fyLabel}
                    </Badge>
                  )}
                </div>

                {/* Visual Progress Line */}
                <div className="relative w-full h-2 rounded-full bg-border/60 overflow-hidden">
                  <div className="absolute inset-y-0 left-0 w-full bg-primary/80 rounded-full" />
                </div>
              </div>
            )}

            {/* Spanning Fiscal Years Note */}
            {spansFiscalYears && (
              <div
                data-testid="fy-span-note"
                className="flex items-start gap-2 p-3 rounded-lg border border-border/80 bg-surface-2 text-xs text-muted-foreground"
              >
                <Info className="size-4 text-primary shrink-0 mt-0.5" />
                <span>
                  This period spans two fiscal years. Budget is checked against the start year.
                </span>
              </div>
            )}
          </div>

          {/* Field 3: Justification */}
          <div id="field-justification" className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="requisition-justification-input"
                className="text-sm font-semibold text-foreground flex items-center gap-1"
              >
                <span>Business justification</span>
                <span className="text-destructive">*</span>
              </label>
              <span
                className={cn(
                  "text-xs font-mono tabular-nums",
                  justification.length < 30
                    ? "text-muted-foreground"
                    : justification.length > 480
                    ? "text-amber-500 font-semibold"
                    : "text-muted-foreground"
                )}
              >
                {justification.length} / 500
              </span>
            </div>

            <Textarea
              id="requisition-justification-input"
              ref={justificationTextareaRef}
              value={justification}
              onChange={handleJustificationChange}
              onBlur={handleJustificationBlur}
              placeholder="Why is this needed? (min. 30 characters)"
              rows={4}
              className={cn(
                "min-h-[110px] text-sm",
                errors.justification && "border-destructive focus:border-destructive"
              )}
              aria-describedby={errors.justification ? "justification-error" : undefined}
              aria-invalid={!!errors.justification}
            />

            {errors.justification && (
              <p id="justification-error" className="text-xs text-destructive flex items-center gap-1 mt-0.5">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.justification}</span>
              </p>
            )}

            {/* Starter Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-muted-foreground">Starters:</span>
              {REQUISITION_SETTINGS.suggestionStarters.justification.map((starter) => {
                const isUsed = justification.toLowerCase().includes(starter.toLowerCase());
                return (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => handleStarterClick(starter)}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors border",
                      isUsed
                        ? "border-primary/40 bg-primary/10 text-primary font-medium"
                        : "border-border/80 bg-surface-2 hover:bg-surface hover:border-primary/60 text-foreground focus:outline-none focus:border-primary"
                    )}
                  >
                    {isUsed ? (
                      <Check className="size-3 text-primary" />
                    ) : (
                      <Plus className="size-3 text-muted-foreground" />
                    )}
                    <span>{starter}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Aside Column: "Before you continue" (320px on xl:) */}
        <aside
          className="w-full xl:w-[320px] shrink-0 rounded-lg border border-border/80 bg-surface-2/40 p-5 flex flex-col gap-4 text-sm"
          aria-label="Before you continue checklist"
        >
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="font-heading font-semibold text-foreground text-sm">
              Before you continue
            </h3>
            <span className="text-xs text-muted-foreground">Checklist</span>
          </div>

          <div className="flex flex-col gap-3">
            {/* Item 1: Title */}
            <div className="flex items-center gap-2.5 text-xs">
              {isTitleComplete ? (
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
              ) : (
                <Circle className="size-4 text-muted-foreground shrink-0" />
              )}
              <span className={cn(isTitleComplete ? "text-foreground font-medium" : "text-muted-foreground")}>
                Title (3–120 characters)
              </span>
            </div>

            {/* Item 2: Period */}
            <div className="flex items-center gap-2.5 text-xs">
              {isPeriodComplete ? (
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
              ) : (
                <Circle className="size-4 text-muted-foreground shrink-0" />
              )}
              <span className={cn(isPeriodComplete ? "text-foreground font-medium" : "text-muted-foreground")}>
                Engagement period (up to 36 months)
              </span>
            </div>

            {/* Item 3: Justification */}
            <div className="flex items-center gap-2.5 text-xs">
              {isJustificationComplete ? (
                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
              ) : (
                <Circle className="size-4 text-muted-foreground shrink-0" />
              )}
              <span className={cn(isJustificationComplete ? "text-foreground font-medium" : "text-muted-foreground")}>
                Business justification (30–500 characters)
              </span>
            </div>
          </div>

          <div className="mt-2 pt-3 border-t border-border/60 text-xs text-muted-foreground flex items-center gap-1.5">
            <ChevronRight className="size-3.5 text-primary shrink-0" />
            <span>Next: add your lines.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
