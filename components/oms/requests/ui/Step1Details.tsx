"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import type { Request } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  FileStack,
  FileText,
  Info,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { DraftManagementModal } from "./DraftManagementModal";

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
  onOpenDraftManagement?: () => void;
  onDraftsChange?: () => void;
  isResuming?: boolean;
}

export function Step1Details({
  request,
  onUpdate,
  onBlurField,
  errors = {},
  otherDrafts = [],
  onResumeDraft,
  onOpenDraftManagement,
  onDraftsChange,
  isResuming = false,
}: Step1DetailsProps) {
  const [draftsPopoverOpen, setDraftsPopoverOpen] = useState(false);
  const [draftManagementOpen, setDraftManagementOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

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
    setDatePickerOpen(false);
    onBlurField?.("dateCreated");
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
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (onOpenDraftManagement) {
                  onOpenDraftManagement();
                } else {
                  setDraftManagementOpen(true);
                }
              }}
              className="h-9 px-3.5 text-xs sm:text-sm font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer shadow-2xs rounded-lg flex items-center gap-1.5"
            >
              <FileStack className="size-4" />
              <span>Manage drafts</span>
            </Button>

            <Popover open={draftsPopoverOpen} onOpenChange={setDraftsPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-3.5 text-xs sm:text-sm font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer shadow-2xs rounded-lg"
                >
                  Quick resume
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
                <div className="p-2 border-t border-border/60 bg-muted/20">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDraftsPopoverOpen(false);
                      if (onOpenDraftManagement) {
                        onOpenDraftManagement();
                      } else {
                        setDraftManagementOpen(true);
                      }
                    }}
                    className="w-full text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <FileStack className="size-3.5" />
                    <span>Open Draft Manager</span>
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      )}

      {/* Embedded Draft Management Modal */}
      <DraftManagementModal
        open={draftManagementOpen}
        onOpenChange={setDraftManagementOpen}
        userId={request.requestorId || "usr-omar"}
        currentDraftId={request.id}
        onResumeDraft={(d) => {
          onResumeDraft?.(d);
          setDraftManagementOpen(false);
        }}
        onDraftsChange={onDraftsChange}
      />

      {/* Main 2-column Layout (Full Page Breathing Room) */}
      <div className="flex flex-col xl:flex-row gap-10 items-start justify-between w-full">
        {/* Form Column (Full Width) */}
        <div className="w-full flex-1 flex flex-col gap-8">

          {/* CARD 1: Identification & Organization Placement */}
          <section className="relative overflow-hidden rounded-2xl border border-border/50 bg-card shadow-lg flex flex-col transition-all hover:border-secondary/40">

            <div className="p-3 sm:p-7 sm:pt-6 flex flex-col gap-7">


              <h5 className="font-heading text-lg uppercase font-semibold text-foreground">
                Requisition Info
              </h5>


              {/* Context Placement Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-1 gap-4">
                {/* Organization Unit: Accent (Indigo) palette */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-accent/20 bg-accent/[0.04] transition-colors hover:bg-accent/[0.07]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="size-10 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center shrink-0 text-accent shadow-2xs">
                      <Building2 className="size-5 text-accent" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] uppercase font-bold text-accent-dark dark:text-accent-light tracking-wider">
                        Organization Unit
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-foreground truncate" title={request.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)"}>
                        {request.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)"}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono uppercase tracking-wider border-accent/30 text-accent-dark dark:text-accent-light bg-accent/10 shrink-0 hidden md:inline-flex">
                    Entity
                  </Badge>
                </div>

                {/* Assigned Department: Secondary (Cyan) palette */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-secondary/25 bg-secondary/[0.04] transition-colors hover:bg-secondary/[0.07]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="size-10 rounded-xl bg-secondary/15 border border-secondary/25 flex items-center justify-center shrink-0 text-secondary-dark dark:text-secondary-light shadow-2xs">
                      <Briefcase className="size-5 text-secondary-dark dark:text-secondary-light" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] uppercase font-bold text-secondary-dark dark:text-secondary-light tracking-wider">
                        Assigned Department
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-foreground truncate" title={request.departmentName || "Digital Security"}>
                        {request.departmentName || "Digital Security"}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono uppercase tracking-wider border-secondary/30 text-secondary-dark dark:text-secondary-light bg-secondary/10 shrink-0 hidden md:inline-flex">
                    Cost Center
                  </Badge>
                </div>
              </div>

              {/* Row: Requisition code & Date created */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Requisition Code Field */}
                <div id="field-code" className="flex flex-col gap-2">
                  <div className="h-6 flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5">
                      Requisition Code
                    </label>
                    <Badge variant="outline" className="text-[11px] font-medium border-secondary/30 text-secondary-dark dark:text-secondary-light bg-secondary/10 px-2 py-0.5 rounded-full">
                      Auto-generated
                    </Badge>
                  </div>

                  <div className="relative flex items-center h-12 w-full rounded-xl border border-secondary/30 bg-secondary/[0.03] transition-all hover:border-secondary/50 focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/20">
                    <div className="absolute left-3.5 flex items-center text-secondary-dark dark:text-secondary-light pointer-events-none">
                      <Lock className="size-4" />
                    </div>
                    <Input
                      readOnly
                      value={code}
                      className="h-full w-full pl-10 pr-12 bg-transparent border-0 text-sm font-semibold font-mono tracking-wide text-foreground focus-visible:ring-0 focus-visible:ring-offset-0 cursor-default select-all rounded-xl shadow-none"
                      aria-label="Requisition code (read-only)"
                    />
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleCopyCode}
                            className="absolute right-1.5 size-9 text-muted-foreground hover:text-secondary-dark dark:hover:text-secondary-light hover:bg-secondary/15 rounded-lg cursor-pointer transition-colors"
                            aria-label="Copy requisition code"
                          >
                            {copied ? (
                              <Check className="size-4 text-emerald-600 stroke-[2.5]" />
                            ) : (
                              <Copy className="size-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs font-medium">
                          {copied ? "Copied code!" : "Copy code"}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-h-[20px]">
                    <Info className="size-3.5 text-secondary-dark dark:text-secondary-light shrink-0" />
                    <span>Unique reference code for auditing and approvals</span>
                  </div>
                </div>

                {/* Date Created Field */}
                <div id="field-dateCreated" ref={dateInputRef} className="flex flex-col gap-2">
                  <div className="h-6 flex items-center justify-between">
                    <label className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1">
                      Date Created
                      <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <Badge variant="outline" className="text-[11px] font-medium border-accent/30 text-accent-dark dark:text-accent-light bg-accent/10 px-2 py-0.5 rounded-full">
                      System Date
                    </Badge>
                  </div>

                  <Popover open={datePickerOpen} onOpenChange={(open) => { setDatePickerOpen(open); if (!open) handleDateBlur(); }}>
                    <PopoverTrigger asChild>
                      <Button
                        id="date-created-trigger"
                        type="button"
                        variant="outline"
                        className={cn(
                          "relative flex items-center justify-between w-full h-12 px-3.5 rounded-xl border transition-all text-left font-normal bg-card hover:bg-accent/[0.03] shadow-none",
                          errors.dateCreated
                            ? "border-destructive ring-1 ring-destructive/30"
                            : "border-border/80 hover:border-accent/40 focus:border-accent focus:ring-2 focus:ring-accent/20"
                        )}
                        aria-label="Select date created"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CalendarIcon className="size-4 text-accent shrink-0" />
                          <span className="text-sm font-medium text-foreground truncate">
                            {dateObj ? format(dateObj, "dd MMM yyyy") : "Select date"}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground bg-muted/70 px-2 py-0.5 rounded-md shrink-0">
                          Change
                        </span>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 rounded-2xl shadow-lg border border-border" align="start">
                      <Calendar
                        mode="single"
                        selected={dateObj}
                        onSelect={handleDateChange}
                        disabled={(date) => date > new Date()}
                        autoFocus
                      />
                    </PopoverContent>
                  </Popover>

                  <div className="flex items-center gap-1.5 text-xs min-h-[20px]">
                    {errors.dateCreated ? (
                      <>
                        <AlertCircle className="size-3.5 text-destructive shrink-0" />
                        <span className="text-destructive font-medium">{errors.dateCreated}</span>
                      </>
                    ) : (
                      <>
                        <Clock className="size-3.5 text-accent shrink-0" />
                        <span className="text-muted-foreground">Defaults to current date (cannot be in the future)</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* CARD 2: Business Justification */}
          <section className="relative overflow-hidden rounded-2xl border border-border/50 bg-card shadow-lg flex flex-col transition-all hover:border-secondary/40">

            <div className="p-3 sm:p-7 sm:pt-6 flex flex-col gap-7">
              <h5 className="font-heading text-lg font-semibold text-foreground uppercase">
                Business Justification
              </h5>



              {/* Guidelines List */}
              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground -mt-2">
                <li className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-accent shrink-0" />
                  <span>Minimum 30 characters required for executive review</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-secondary shrink-0" />
                  <span>Evaluated directly by Department Head & Finance</span>
                </li>
              </ul>

              {/* Justification Textarea Field */}
              <div id="field-justification" className="flex flex-col gap-3">
                {/* Symmetrical Label & Status row */}
                <div className="h-6 flex items-center justify-between">
                  <label htmlFor="requisition-justification-input" className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1">
                    Statement of Need
                    <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <Badge variant="outline" className="text-[11px] font-medium border-accent/30 text-accent-dark dark:text-accent-light bg-accent/10 px-2 py-0.5 rounded-full">
                    Max 500 characters
                  </Badge>
                </div>

                <div className="relative group">
                  <Textarea
                    id="requisition-justification-input"
                    ref={justificationTextareaRef}
                    value={justification}
                    onChange={handleJustificationChange}
                    onBlur={handleJustificationBlur}
                    placeholder="Why is this headcount needed? Describe the project context, critical deliverable, or skill shortage..."
                    className={cn(
                      "min-h-[160px] text-sm sm:text-base resize-y leading-relaxed p-4 sm:p-5 rounded-xl border border-border/80 bg-background/50 transition-all shadow-none",
                      "hover:border-accent/40 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20 focus-visible:ring-offset-0",
                      errors.justification && "border-destructive ring-1 ring-destructive/30 focus-visible:ring-destructive"
                    )}
                    aria-describedby={errors.justification ? "justification-error" : undefined}
                    aria-invalid={!!errors.justification}
                  />
                </div>

                {/* Visual Progress Bar & Feedback Row */}
                <div className="flex flex-col gap-2 pt-1">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-2 rounded-full bg-muted/70 overflow-hidden">
                      <div
                        style={{ width: `${progressPercent}%` }}
                        className={cn(
                          "h-full transition-all duration-300 rounded-full",
                          justificationLen >= 30 && justificationLen <= 480
                            ? "bg-secondary"
                            : justificationLen > 480
                              ? "bg-amber-500"
                              : "bg-accent/60"
                        )}
                      />
                    </div>
                    <span className="text-xs font-semibold whitespace-nowrap">
                      {justificationLen < 30 ? (
                        <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                          <Info className="size-3.5 text-accent shrink-0" />
                          Need at least 30 chars ({justificationLen}/30)
                        </span>
                      ) : (
                        <span className="text-secondary-dark dark:text-secondary-light font-semibold flex items-center gap-1.5">
                          <Check className="size-3.5 text-secondary stroke-[3]" />
                          Requirement met
                        </span>
                      )}
                    </span>
                  </div>

                  {errors.justification && (
                    <p id="justification-error" className="text-xs sm:text-sm text-destructive flex items-center gap-1.5 mt-0.5 font-semibold">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <span>{errors.justification}</span>
                    </p>
                  )}
                </div>

                {/* Suggested Starters Bar */}
                <div className="flex flex-col gap-3 pt-5 border-t border-border/50 mt-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-foreground flex items-center gap-2">
                      <Sparkles className="size-4 text-accent" />
                      Suggested Starters
                    </span>
                    <span className="text-xs text-muted-foreground">Click to append to statement</span>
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
                            "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm transition-all border select-none font-medium shadow-2xs",
                            isUsed
                              ? "border-secondary/40 bg-secondary/15 text-secondary-dark dark:text-secondary-light cursor-default font-semibold"
                              : "border-border/80 bg-background/80 hover:bg-secondary/[0.04] hover:border-secondary/50 hover:text-secondary-dark dark:hover:text-secondary-light text-foreground cursor-pointer focus:outline-none focus:border-secondary active:scale-[0.98]"
                          )}
                          title={isUsed ? "Already added to justification" : `Append "${starter}"`}
                        >
                          {isUsed ? (
                            <Check className="size-3.5 text-secondary stroke-[3]" />
                          ) : (
                            <Plus className="size-3.5 text-muted-foreground" />
                          )}
                          <span>{starter}</span>
                        </button>
                      );
                    })}
                  </div>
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
