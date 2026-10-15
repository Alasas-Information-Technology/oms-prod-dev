"use client";

import React, { useState, useRef } from "react";
import { format } from "date-fns";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  FileText,
  Info,
  Lock,
  Plus,
  ShieldCheck,
  UserCheck,
  X,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DatePickerField } from "@/components/shared/DatePickerField";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import type { Request } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface Step1ValidationErrors {
  dateCreated?: string;
  justification?: string;
  title?: string;
  engagementStart?: string;
  engagementEnd?: string;
  engagementPeriod?: string;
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
  const [copied, setCopied] = useState(false);

  // Field element refs for scroll-to-focus
  const dateInputRef = useRef<HTMLDivElement>(null);
  const justificationTextareaRef = useRef<HTMLTextAreaElement>(null);

  const code = request.code || request.number || "";
  const dateCreated = request.dateCreated || format(new Date(), "yyyy-MM-dd");
  const justification = request.justification || "";
  const linesCount = request.lines?.length || 0;

  // Copy code handler
  const handleCopyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  // Date created handlers
  const dateObj = dateCreated ? new Date(dateCreated + "T00:00:00") : new Date();

  const handleDateChange = (date: Date | undefined) => {
    if (!date) return;
    const formatted = format(date, "yyyy-MM-dd");
    onUpdate({ dateCreated: formatted });
  };

  const handleDateBlur = () => {
    onBlurField?.("dateCreated");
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
      const len = capped.length;
      justificationTextareaRef.current.setSelectionRange(len, len);
    }
  };

  const handleClearJustification = () => {
    onUpdate({ justification: "" });
    if (justificationTextareaRef.current) {
      justificationTextareaRef.current.focus();
    }
  };

  // Live checklist states
  const justificationLen = justification.trim().length;
  const isJustificationComplete = justificationLen >= 30 && justificationLen <= 500;
  const isLinesReady = linesCount > 0;
  const progressPercent = Math.min(100, Math.round((justification.length / 500) * 100));

  const starterSentences = REQUISITION_SETTINGS.starterSentences || [];

  return (
    <div className="w-full">
      {/* Drafts banner (if other drafts exist and not resuming) */}
      {!isResuming && otherDrafts.length > 0 && (
        <div
          data-testid="drafts-banner"
          className="mb-6 flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 px-5 py-4 text-sm sm:text-base shadow-xs"
        >
          <div className="flex items-center gap-3 text-foreground">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText className="size-5" />
            </div>
            <span>
              You have <strong className="font-bold text-primary">{otherDrafts.length}</strong> previously saved draft{otherDrafts.length > 1 ? "s" : ""}.
            </span>
          </div>
          <Popover open={draftsPopoverOpen} onOpenChange={setDraftsPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3.5 text-xs sm:text-sm font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer shadow-2xs rounded-lg"
              >
                Resume draft
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-92 p-0 shadow-xl border-border/80 rounded-xl overflow-hidden" align="end">
              <div className="border-b border-border/60 px-4 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between bg-muted/20">
                <span>Saved Drafts</span>
                <span className="text-xs font-semibold text-foreground">{otherDrafts.length} total</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-border/40">
                {otherDrafts.map((d) => {
                  const firstRole = d.lines?.[0]?.designationName || d.lines?.[0]?.designationId || "No roles configured yet";
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDraftsPopoverOpen(false);
                        onResumeDraft?.(d);
                      }}
                      className="w-full text-left px-4 py-3.5 hover:bg-muted/40 transition-colors flex flex-col gap-1.5 focus:outline-none focus-visible:bg-muted/40 group cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {firstRole}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded border border-border/60 text-foreground">
                          {d.code || d.number}
                        </span>
                        <span>
                          {d.updatedAt ? new Date(d.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Main 2-column Layout (Full Page Breathing Room) */}
      <div className="flex flex-col xl:flex-row gap-10 items-start justify-between w-full">
        {/* Form Column (Full Width) */}
        <div className="w-full flex-1 flex flex-col gap-8">

          {/* CARD 1: Identification & Organization Placement */}
          <section className="rounded-2xl border border-border/70 bg-card p-8 sm:p-10 shadow-xs flex flex-col gap-8 transition-all hover:border-border">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-border/60">
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0 shadow-2xs">
                  <Building2 className="size-6" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-xl text-foreground tracking-tight">
                    Requisition Placement & Tracking
                  </h2>
                  <p className="text-sm sm:text-base text-muted-foreground mt-0.5">
                    Official reference identifier and organizational reporting unit
                  </p>
                </div>
              </div>

              {code && (
                <div className="hidden sm:flex items-center gap-2 bg-primary/10 border border-primary/25 px-4 py-1.5 rounded-xl">
                  <span className="text-sm font-bold text-primary tracking-wide">
                    {code}
                  </span>
                </div>
              )}
            </div>

            {/* Context Placement Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-5 rounded-xl bg-muted/20 border border-border/60">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="size-10 rounded-xl bg-card border border-border/70 flex items-center justify-center shrink-0 text-primary shadow-2xs">
                  <Building2 className="size-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs uppercase font-bold text-muted-foreground tracking-wider">
                    Organization Unit
                  </span>
                  <span className="text-base font-semibold text-foreground truncate" title={request.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)"}>
                    {request.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3.5 min-w-0">
                <div className="size-10 rounded-xl bg-card border border-border/70 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 shadow-2xs">
                  <Briefcase className="size-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs uppercase font-bold text-muted-foreground tracking-wider">
                    Assigned Department
                  </span>
                  <span className="text-base font-semibold text-foreground truncate" title={request.departmentName || "Digital Security"}>
                    {request.departmentName || "Digital Security"}
                  </span>
                </div>
              </div>
            </div>

            {/* Row: Requisition code & Date created */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start pt-1">
              {/* Requisition Code Field */}
              <div id="field-code" className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm sm:text-base font-bold text-foreground">
                    Requisition Code
                  </label>
                  <span className="text-xs sm:text-sm text-muted-foreground font-medium">Read-only</span>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="relative flex items-center group">
                        <div className="absolute left-4 text-muted-foreground pointer-events-none group-focus-within:text-primary transition-colors">
                          <Lock className="size-5" />
                        </div>
                        <Input
                          readOnly
                          value={code}
                          className="pl-12 pr-12 min-h-[50px] text-base font-semibold tracking-wide bg-muted/30 border-border/80 cursor-default select-all rounded-xl"
                          aria-label="Requisition code (read-only)"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={handleCopyCode}
                          className="absolute right-2 size-9 text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded-lg cursor-pointer"
                          aria-label="Copy requisition code"
                        >
                          {copied ? (
                            <Check className="size-4.5 text-emerald-600 stroke-[3]" />
                          ) : (
                            <Copy className="size-4.5" />
                          )}
                        </Button>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs font-medium">
                      {copied ? "Copied code to clipboard!" : "Assigned automatically. It cannot be changed."}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <span className="text-xs sm:text-sm text-muted-foreground">
                  Unique reference identifier for auditing & approvals
                </span>
              </div>

              {/* Date Created Field */}
              <div id="field-dateCreated" ref={dateInputRef} className="flex flex-col gap-2.5" onBlur={handleDateBlur}>
                <DatePickerField
                  label="Date Created"
                  value={dateObj}
                  onChange={handleDateChange}
                  dateFormat="dd MMM yyyy"
                  maxDate={new Date()}
                  error={errors.dateCreated}
                  className="w-full text-base min-h-[50px]"
                />
                {!errors.dateCreated && (
                  <span className="text-xs sm:text-sm text-muted-foreground">
                    Defaults to today (cannot be in the future)
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* CARD 2: Business Justification */}
          <section className="rounded-2xl border border-border/70 bg-card p-8 sm:p-10 shadow-xs flex flex-col gap-8 transition-all hover:border-border">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-border/60">
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0 shadow-2xs">
                  <FileText className="size-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading font-bold text-xl text-foreground tracking-tight">
                      Business Justification
                    </h2>
                    <span className="text-destructive font-bold text-lg">*</span>
                  </div>
                  <p className="text-sm sm:text-base text-muted-foreground mt-0.5">
                    Explain the business necessity, project scope, or critical skill requirement
                  </p>
                </div>
              </div>

              {/* Live Character Meter Badge */}
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "text-xs sm:text-sm font-bold px-3.5 py-1 rounded-full border transition-all",
                    justificationLen >= 30 && justificationLen <= 480
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                      : justificationLen > 480
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300"
                      : "bg-muted border-border text-muted-foreground"
                  )}
                >
                  {justificationLen} / 500
                </span>
                {justification.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearJustification}
                    className="h-8 px-2.5 text-xs sm:text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                    title="Clear justification text"
                  >
                    <X className="size-4 mr-1" />
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {/* Justification Textarea */}
            <div id="field-justification" className="flex flex-col gap-3">
              <div className="relative">
                <Textarea
                  id="requisition-justification-input"
                  ref={justificationTextareaRef}
                  value={justification}
                  onChange={handleJustificationChange}
                  onBlur={handleJustificationBlur}
                  placeholder="Why is this headcount needed? Describe the project context, critical deliverable, or skill shortage..."
                  className={cn(
                    "min-h-[180px] text-base resize-y leading-relaxed p-5 rounded-2xl border-border/80 focus-visible:ring-2 focus-visible:ring-primary shadow-2xs",
                    errors.justification && "border-destructive focus-visible:ring-destructive"
                  )}
                  aria-describedby={errors.justification ? "justification-error" : undefined}
                  aria-invalid={!!errors.justification}
                />
              </div>

              {/* Visual Progress Bar Meter */}
              <div className="flex items-center gap-4 pt-1">
                <div className="flex-1 h-2.5 rounded-full bg-muted/60 overflow-hidden">
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className={cn(
                      "h-full transition-all duration-300 rounded-full",
                      justificationLen >= 30 && justificationLen <= 480
                        ? "bg-emerald-500"
                        : justificationLen > 480
                        ? "bg-amber-500"
                        : "bg-primary/50"
                    )}
                  />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-muted-foreground whitespace-nowrap">
                  {justificationLen < 30 ? (
                    <span className="text-muted-foreground font-medium">Need at least 30 chars ({justificationLen}/30)</span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                      <Check className="size-3.5 stroke-[3]" /> Requirement met
                    </span>
                  )}
                </span>
              </div>

              {errors.justification && (
                <p id="justification-error" className="text-sm text-destructive flex items-center gap-1.5 mt-1 font-semibold">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errors.justification}</span>
                </p>
              )}

              {/* Starter Chips Bar */}
              <div className="flex flex-col gap-3 pt-5 border-t border-border/50 mt-2">
                <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
                  <span className="font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wide">
                    Suggested Starters
                  </span>
                  <span>Click to append to your statement</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {starterSentences.map((starter) => {
                    const isUsed = justification.toLowerCase().includes(starter.toLowerCase());
                    return (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => handleStarterClick(starter)}
                        className={cn(
                          "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm transition-all border select-none font-medium",
                          isUsed
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default font-semibold shadow-2xs"
                            : "border-border/80 bg-background hover:bg-muted hover:border-primary/50 text-foreground cursor-pointer shadow-2xs focus:outline-none focus:border-primary active:scale-98"
                        )}
                        title={isUsed ? "Already added to justification" : `Append "${starter}"`}
                      >
                        {isUsed ? (
                          <Check className="size-4 text-emerald-600 stroke-[3]" />
                        ) : (
                          <Plus className="size-4 text-muted-foreground" />
                        )}
                        <span>{starter}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Aside: Overview & Readiness Checklist */}
        <aside
          aria-label="Requisition guidance and overview"
          className="hidden xl:flex flex-col gap-6 w-96 shrink-0 self-start sticky top-8"
        >
          {/* 1. Requisition Status & Info Card */}
          <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-7 shadow-xs flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3.5 border-b border-border/60">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Requisition Status
              </span>
              <Badge variant="outline" className="text-xs sm:text-sm font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 px-3 py-1">
                Draft in progress
              </Badge>
            </div>

            <div className="flex flex-col gap-3 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Workflow Stage:</span>
                <span className="font-semibold text-foreground">1. Details & Justification</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Auto-save:</span>
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Check className="size-3.5 text-emerald-600 stroke-[3]" /> Continuous
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Retention:</span>
                <span className="font-semibold text-foreground">60 days</span>
              </div>
            </div>
          </div>

          {/* 2. Before You Continue Checklist */}
          <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-7 shadow-xs flex flex-col gap-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <ShieldCheck className="size-5 text-primary" />
              <h3 className="text-xs sm:text-sm font-bold text-foreground uppercase tracking-wider">
                Step 1 Requirements
              </h3>
            </div>

            <ul className="space-y-4 text-sm sm:text-base">
              <li className="flex items-start gap-3.5 text-foreground">
                {isJustificationComplete ? (
                  <CheckCircle2 className="size-5 text-emerald-600 shrink-0 stroke-[2.5] mt-0.5" />
                ) : (
                  <Circle className="size-5 text-muted-foreground/60 shrink-0 mt-0.5" />
                )}
                <div className="flex flex-col">
                  <span className={cn(isJustificationComplete ? "font-semibold text-foreground" : "text-muted-foreground font-normal")}>
                    Business Justification
                  </span>
                  <span className="text-xs sm:text-sm text-muted-foreground">
                    Minimum 30 characters required
                  </span>
                </div>
              </li>

              <li className="flex items-start gap-3.5 text-foreground">
                {isLinesReady ? (
                  <CheckCircle2 className="size-5 text-emerald-600 shrink-0 stroke-[2.5] mt-0.5" />
                ) : (
                  <Circle className="size-5 text-muted-foreground/60 shrink-0 mt-0.5" />
                )}
                <div className="flex flex-col">
                  <span className={cn(isLinesReady ? "font-semibold text-foreground" : "text-muted-foreground font-normal")}>
                    Line Configuration
                  </span>
                  <span className="text-xs sm:text-sm text-muted-foreground">
                    Roles and headcount added in Step 2
                  </span>
                </div>
              </li>
            </ul>

            <div className="pt-3.5 border-t border-border/60 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Clicking <strong>Continue</strong> will advance you to Step 2 to configure job categories, designations, resources, and salary brackets.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
