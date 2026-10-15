"use client";

import React, { useState, useRef } from "react";
import { format } from "date-fns";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  FileText,
  Lock,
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
    // Spec: "Starter chips append an editable sentence (cursor at the end, text selected so the user can overtype); a used chip shows as used."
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
  const isJustificationComplete = justification.trim().length >= 30 && justification.trim().length <= 500;
  const isLinesReady = linesCount > 0;

  const starterSentences = REQUISITION_SETTINGS.starterSentences || [];

  return (
    <div className="w-full">
      {/* Drafts banner (if other drafts exist and not resuming) */}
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
                {otherDrafts.map((d) => {
                  const firstRole = d.lines?.[0]?.designationName || d.lines?.[0]?.designationId || "No roles added";
                  return (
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
                        {firstRole}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-mono">{d.code || d.number}</span>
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

      {/* Main 2-column Layout */}
      <div className="flex flex-col xl:flex-row gap-8 items-start justify-between">
        {/* Form Column (max-w-[720px]) */}
        <div className="w-full max-w-[720px] flex-1 flex flex-col gap-6">
          {/* Read-only Context Chips under Title */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground font-medium mr-1">Context:</span>
            <Badge variant="outline" className="bg-surface-2/70 text-foreground font-normal border-border/80">
              Department: {request.departmentName || "Digital Security"}
            </Badge>
            <Badge variant="outline" className="bg-surface-2/70 text-foreground font-normal border-border/80">
              Organization: {request.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)"}
            </Badge>
          </div>

          {/* Row: Requisition code & Date created */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            {/* Requisition Code */}
            <div id="field-code" className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foreground">
                Requisition code
              </label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 text-muted-foreground pointer-events-none">
                        <Lock className="size-4" />
                      </div>
                      <Input
                        readOnly
                        value={code}
                        className="pl-9 pr-10 min-h-[44px] font-mono font-medium text-sm bg-muted/40 cursor-default select-all"
                        aria-label="Requisition code (read-only)"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleCopyCode}
                        className="absolute right-1 size-8 text-muted-foreground hover:text-foreground"
                        aria-label="Copy requisition code"
                      >
                        {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                      </Button>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {copied ? "Copied!" : "Assigned automatically. It can't be changed."}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <span className="text-xs text-muted-foreground">
                Assigned automatically
              </span>
            </div>

            {/* Date Created */}
            <div id="field-dateCreated" ref={dateInputRef} className="flex flex-col gap-1.5" onBlur={handleDateBlur}>
              <DatePickerField
                label="Date created"
                value={dateObj}
                onChange={handleDateChange}
                dateFormat="dd MMM yyyy"
                maxDate={new Date()}
                error={errors.dateCreated}
                className="w-full"
              />
              {!errors.dateCreated && (
                <span className="text-xs text-muted-foreground">
                  Defaults to today
                </span>
              )}
            </div>
          </div>

          {/* Business Justification */}
          <div id="field-justification" className="flex flex-col gap-2 pt-2">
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
                  justification.length > 480
                    ? "text-amber-500 font-semibold"
                    : "text-muted-foreground"
                )}
              >
                {justification.length} / 500
              </span>
            </div>

            <div className="relative">
              <Textarea
                id="requisition-justification-input"
                ref={justificationTextareaRef}
                value={justification}
                onChange={handleJustificationChange}
                onBlur={handleJustificationBlur}
                placeholder="Why is this needed?"
                className={cn(
                  "min-h-[140px] text-sm resize-y leading-relaxed",
                  errors.justification && "border-destructive focus-visible:ring-destructive"
                )}
                aria-describedby={errors.justification ? "justification-error" : undefined}
                aria-invalid={!!errors.justification}
              />
            </div>

            {errors.justification && (
              <p id="justification-error" className="text-xs text-destructive flex items-center gap-1 mt-1 font-medium">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{errors.justification}</span>
              </p>
            )}

            {/* Starter Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-muted-foreground font-medium">Starters:</span>
              {starterSentences.map((starter) => {
                const isUsed = justification.toLowerCase().includes(starter.toLowerCase());
                return (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => handleStarterClick(starter)}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors border",
                      isUsed
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default"
                        : "border-border/80 bg-surface-2 hover:bg-surface hover:border-primary/50 text-foreground cursor-pointer focus:outline-none focus:border-primary"
                    )}
                    title={isUsed ? "Sentence already included in justification" : `Append "${starter}"`}
                  >
                    {isUsed ? (
                      <Check className="size-3 text-emerald-600" />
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

        {/* Aside: "Before you continue" (1280px and up) */}
        <aside
          aria-label="Before you continue"
          className="hidden xl:block w-72 shrink-0 rounded-lg border border-border/70 bg-surface p-5 shadow-2xs self-start"
        >
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
            Before you continue
          </h2>

          <ul className="space-y-3 text-xs mb-5">
            <li className="flex items-center gap-2 text-foreground">
              {isJustificationComplete ? (
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="size-4 text-muted-foreground/60 shrink-0" />
              )}
              <span className={cn(isJustificationComplete ? "font-medium text-foreground" : "text-muted-foreground")}>
                Justification written
              </span>
            </li>

            <li className="flex items-center gap-2 text-foreground">
              {isLinesReady ? (
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="size-4 text-muted-foreground/60 shrink-0" />
              )}
              <span className={cn(isLinesReady ? "font-medium text-foreground" : "text-muted-foreground")}>
                At least one line comes next
              </span>
            </li>
          </ul>

          <div className="pt-3 border-t border-border/50 text-xs text-muted-foreground leading-relaxed">
            Next you add the roles you need. The total cost is calculated for you.
          </div>
        </aside>
      </div>
    </div>
  );
}
