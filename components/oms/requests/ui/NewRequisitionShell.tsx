"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { localDraftRepository } from "@/lib/requisition/repository";
import type { Request } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ChevronUp,
  Clock,
  Copy,
  FileStack,
  Folder,
  FolderOpen,
  Loader2,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";

export type AutosaveStatus = "idle" | "saving" | "saved" | "error";

export interface StepperStep {
  num: number;
  label: string;
  description: string;
}

export const SHELL_STEPS: StepperStep[] = [
  { num: 1, label: "Role Details", description: "Define what you need" },
  { num: 2, label: "Lines & Budget", description: "Working model & commercials" },
  { num: 3, label: "Approval", description: "Review & submit" },
];

export interface NewRequisitionShellProps {
  currentStep: number;
  visitedSteps: Set<number>;
  onStepChange: (step: number) => void;
  stepHasErrors?: (step: number) => boolean;

  code?: string;
  draftNumber?: string;
  autosaveStatus: AutosaveStatus;
  lastSavedTime?: string;
  onRetryAutosave?: () => void;
  onDiscardDraft?: () => void;

  hasConflict?: boolean;
  onReloadConflict?: () => void;

  validationIssues?: Array<{ message: string; fieldId?: string; step?: number; lineIndex?: number }>;
  onFixIssue?: (issue: { message: string; fieldId?: string; step?: number; lineIndex?: number }) => void;

  onCancel: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onContinue: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  continueDisabledReason?: string;
  isSavingDraft?: boolean;

  otherDrafts?: Request[];
  onResumeDraft?: (draft: Request) => void;
  onOpenDraftManagement?: () => void;
  linesCount?: number;

  children: React.ReactNode;
}

export function NewRequisitionShell({
  currentStep,
  visitedSteps,
  onStepChange,
  stepHasErrors,
  code,
  draftNumber,
  autosaveStatus,
  lastSavedTime,
  onRetryAutosave,
  onDiscardDraft,
  hasConflict = false,
  onReloadConflict,
  validationIssues = [],
  onFixIssue,
  onCancel,
  onSaveDraft,
  onBack,
  onContinue,
  continueLabel,
  continueDisabled = false,
  continueDisabledReason,
  isSavingDraft = false,
  otherDrafts = [],
  onResumeDraft,
  onOpenDraftManagement,
  linesCount,
  children,
}: NewRequisitionShellProps) {
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [draftsPopoverOpen, setDraftsPopoverOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmDiscardActive, setConfirmDiscardActive] = useState(false);
  const [deletedDraftIds, setDeletedDraftIds] = useState<string[]>([]);

  const visibleOtherDrafts = otherDrafts.filter((d) => !deletedDraftIds.includes(d.id));

  const displayCode = code || draftNumber;

  const handleCopyCode = async () => {
    if (!displayCode) return;
    try {
      await navigator.clipboard.writeText(displayCode);
      setCopiedCode(true);
      toast.success("Draft code copied to clipboard");
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleConfirmDiscard = () => {
    setDiscardModalOpen(false);
    onDiscardDraft?.();
  };

  const handleDeleteOtherDraft = async (d: Request, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const uId = d.requestorId || "usr-omar";
      await localDraftRepository.discard(d.id, uId);
      setDeletedDraftIds((prev) => [...prev, d.id]);
      toast.success(`Discarded draft ${d.code || d.number}`);
    } catch {
      toast.error("Failed to discard draft");
    }
  };

  const handleDiscardActiveDraft = async () => {
    setConfirmDiscardActive(false);
    setDraftsPopoverOpen(false);
    await onDiscardDraft?.();
  };

  return (
    <div className="flex flex-col min-h-screen bg-card dark:bg-background text-foreground">

      {/* Version Conflict Banner */}
      {hasConflict && (
        <div
          data-testid="version-conflict-banner"
          className="bg-amber-500/10 border-b border-amber-500/30 px-4 sm:px-6 lg:px-8 py-2.5"
        >
          <div className="w-full max-w-[1680px] mx-auto flex items-center justify-between text-xs text-foreground">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-500 shrink-0" />
              <span className="font-medium">
                This draft was changed elsewhere. Reload to avoid losing recent modifications.
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={onReloadConflict}
              data-testid="load-latest-btn"
              className="h-7 text-xs border-amber-500/40 hover:bg-amber-500/20"
            >
              <RotateCcw className="size-3 mr-1" />
              Load latest
            </Button>
          </div>
        </div>
      )}

      {/* 2. Arrow Stepper Ribbon (Seamless Interlocking Chevron Ribbon) */}
      <div className="w-full border-b border-border/70 bg-card/60 backdrop-blur-xs">
        <nav aria-label="Requisition progress" className="w-full">
          <ol className="flex items-stretch w-full bg-card shadow-xs overflow-hidden">
            {SHELL_STEPS.map((s, idx) => {
              const isActive = s.num === currentStep;
              const isVisited = visitedSteps.has(s.num);
              const isPast = s.num < currentStep;
              const hasErr = stepHasErrors?.(s.num) ?? false;
              const isComplete = isPast && !hasErr;
              const isFirst = idx === 0;
              const isLast = idx === SHELL_STEPS.length - 1;

              return (
                <li
                  key={s.num}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "flex-1 relative flex items-stretch min-w-[200px] sm:min-w-0",
                    isFirst ? "z-30" : idx === 1 ? "z-20" : "z-10"
                  )}
                >
                  <button
                    type="button"
                    disabled={!isVisited && !isActive}
                    onClick={() => isVisited && onStepChange(s.num)}
                    className={cn(
                      "w-full h-full min-h-[56px] flex items-center gap-3.5 text-left transition-all select-none relative group",
                      isFirst
                        ? "pl-5 sm:pl-6 pr-8 sm:pr-9"
                        : isLast
                          ? "pl-8 sm:pl-9 pr-5 sm:pr-6"
                          : "pl-8 sm:pl-9 pr-8 sm:pr-9",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs cursor-default"
                        : isComplete
                          ? "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                          : isVisited || isPast
                            ? "bg-card hover:bg-muted/60 text-foreground cursor-pointer"
                            : "bg-card text-foreground cursor-not-allowed opacity-85 hover:opacity-100"
                    )}
                  >
                    {/* Circle Badge */}
                    <div
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-all",
                        isActive
                          ? "bg-white text-primary dark:bg-background dark:text-primary shadow-xs ring-2 ring-white/30 dark:ring-primary/40"
                          : hasErr
                            ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40"
                            : isComplete
                              ? "bg-white/20 text-white border border-white/40 shadow-2xs"
                              : isVisited
                                ? "bg-muted text-foreground border border-border"
                                : "bg-muted/80 text-foreground/80 border border-border/80"
                      )}
                    >
                      {hasErr ? (
                        <AlertTriangle className="size-4 text-amber-500" />
                      ) : isComplete ? (
                        <Check className="size-4 stroke-[3] text-white" />
                      ) : (
                        <span>{s.num}</span>
                      )}
                    </div>

                    {/* Step Titles */}
                    <div className="flex flex-col min-w-0 flex-1 py-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-[14px] sm:text-[15px] font-bold tracking-tight truncate",
                            isActive
                              ? "text-primary-foreground"
                              : isComplete
                                ? "text-white"
                                : "text-foreground group-hover:text-primary transition-colors"
                          )}
                        >
                          {s.label}
                        </span>
                        {hasErr && (
                          <span
                            className={cn(
                              "text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide",
                              isActive
                                ? "bg-amber-400 text-amber-950"
                                : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                            )}
                          >
                            Needs Fix
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          "text-xs truncate",
                          isActive
                            ? "text-primary-foreground/85 font-normal"
                            : isComplete
                              ? "text-emerald-100/90 font-normal"
                              : "text-muted-foreground group-hover:text-foreground/80 transition-colors"
                        )}
                      >
                        {s.description}
                      </span>
                    </div>

                    {/* Chevron Arrow Point (connects cleanly into next step) */}
                    {!isLast && (
                      <div
                        className={cn(
                          "absolute top-0 -right-5 h-full w-5 pointer-events-none z-10",
                          isActive && "filter drop-shadow-[2px_0_4px_rgba(26,31,61,0.22)]"
                        )}
                        aria-hidden="true"
                      >
                        <svg
                          viewBox="0 0 20 56"
                          fill="none"
                          preserveAspectRatio="none"
                          className="h-full w-full"
                        >
                          <path
                            d="M-1 0 L20 28 L-1 56 Z"
                            className={cn(
                              "transition-colors",
                              isActive
                                ? "fill-primary"
                                : isComplete
                                  ? "fill-emerald-600 group-hover:fill-emerald-700"
                                  : "fill-card group-hover:fill-muted/60"
                            )}
                          />
                          <path
                            d="M-0.5 0 L19.5 28 L-0.5 56"
                            fill="none"
                            strokeWidth="1.5"
                            className={cn(
                              "transition-colors",
                              isActive
                                ? "stroke-primary/40 dark:stroke-white/20"
                                : isComplete
                                  ? "stroke-emerald-700/50"
                                  : "stroke-border/80"
                            )}
                          />
                        </svg>
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Validation Issues Banner ("n things to fix") */}
      {validationIssues.length > 0 && (
        <div
          data-testid="validation-issues-banner"
          className="w-full px-4 sm:px-6 lg:px-8 pt-6"
        >
          <div className="w-full max-w-[1680px] mx-auto">
            <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>
                  {validationIssues.length} thing{validationIssues.length > 1 ? "s" : ""} to fix
                </span>
              </div>
              <ul className="list-disc pl-5 text-xs text-foreground/90 space-y-1">
                {validationIssues.map((issue, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => onFixIssue?.(issue)}
                      className="text-left text-primary hover:underline font-medium cursor-pointer"
                    >
                      {issue.message}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Step Content Area (Full Page Breathing Room) */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8 pb-36">
        <div className="w-full max-w-[1680px] mx-auto">
          {children}
        </div>
      </main>

      {/* 4. Floating Footer Toolbar Dock */}
      <footer className="sticky bottom-4 sm:bottom-6 z-30 w-full px-4 sm:px-6 lg:px-8 pointer-events-none">

        <div className="max-w-[1680px] mx-auto pointer-events-auto relative rounded-[8px] bg-[#121422] text-white border border-white/15 shadow-2xl backdrop-blur-xl overflow-hidden px-3 sm:px-3.5 py-3 sm:py-3.5">

          <div className="flex flex-wrap items-center justify-between gap-3.5">

            {/* Group 1: Drafts & Autosave Controls (Left) */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
              {/* Autosave Status Live Chip */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    aria-live="polite"
                    aria-atomic="true"
                    data-testid="autosave-indicator"
                    className={cn(
                      "flex items-center gap-2 h-9 px-3 rounded-xl text-xs font-semibold border select-none transition-all shadow-none",
                      autosaveStatus === "error"
                        ? "bg-rose-500/15 border-rose-500/30 text-rose-300 cursor-pointer hover:bg-rose-500/25"
                        : autosaveStatus === "saved"
                          ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                          : autosaveStatus === "saving"
                            ? "bg-secondary/15 border-secondary/30 text-cyan-300"
                            : "bg-white/5 border-white/15 text-zinc-300"
                    )}
                  >
                    {autosaveStatus === "saving" && (
                      <>
                        <Loader2 className="size-3.5 animate-spin text-cyan-300" />
                        <span>Saving…</span>
                      </>
                    )}
                    {autosaveStatus === "saved" && (
                      <>
                        <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Saved {lastSavedTime}</span>
                      </>
                    )}
                    {autosaveStatus === "error" && (
                      <button
                        type="button"
                        onClick={onRetryAutosave}
                        className="flex items-center gap-1.5 hover:underline font-semibold cursor-pointer"
                      >
                        <AlertTriangle className="size-3.5 text-rose-300" />
                        <span>Couldn't save. Retrying</span>
                      </button>
                    )}
                    {autosaveStatus === "idle" && (
                      <>
                        <span className="size-2 rounded-full bg-secondary" />
                        <span>Auto-saved</span>
                      </>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" align="start" className="text-xs max-w-xs">
                  Drafts are continuously auto-saved locally and retained for 60 days.
                </TooltipContent>
              </Tooltip>

              {/* Quick Save Draft Button */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingDraft || autosaveStatus === "saving"}
                onClick={onSaveDraft}
                className="h-9 px-3.5 rounded-xl text-xs font-semibold border-secondary/40 bg-secondary/15 text-secondary-light hover:bg-secondary hover:text-slate-950 cursor-pointer shadow-none transition-all flex items-center gap-1.5 disabled:opacity-40"
              >
                {isSavingDraft ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5 text-secondary-light group-hover:text-slate-950" />
                )}
                <span>{isSavingDraft ? "Saving…" : "Save draft"}</span>
              </Button>

              {/* Dedicated Manage Drafts Button */}
              {onOpenDraftManagement && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenDraftManagement}
                  className="h-9 px-3.5 rounded-xl text-xs font-semibold border-accent/40 bg-accent/20 text-accent-light hover:bg-accent hover:text-white cursor-pointer shadow-none transition-all flex items-center gap-1.5"
                >
                  <FileStack className="size-3.5 text-accent-light" />
                  <span>Drafts</span>
                  {visibleOtherDrafts.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-accent/40 text-white font-mono text-[10px] font-bold">
                      {visibleOtherDrafts.length}
                    </span>
                  )}
                </Button>
              )}

              {/* Draft Quick Options Popover (Enlarged with Working Discard) */}
              <Popover open={draftsPopoverOpen} onOpenChange={setDraftsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "h-9 px-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer flex items-center gap-1.5",
                      draftsPopoverOpen && "bg-white/15 text-white"
                    )}
                    title="Quick switch & draft options"
                  >
                    {
                      draftsPopoverOpen ?
                        <FolderOpen className="size-3.5 text-secondary-light" />
                        :
                        <Folder className="size-3.5 text-secondary-light" />

                    }
                    <span className="hidden lg:inline text-xs">Quick switch</span>
                    <ChevronUp className={cn("size-3.5 transition-transform duration-200", draftsPopoverOpen && "rotate-180")} />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  align="start"
                  className="w-[360px] sm:w-[500px] md:w-[540px] p-0 shadow-2xl border border-border rounded-2xl overflow-hidden bg-card text-foreground"
                >
                  {/* Active Draft Details */}
                  <div className="p-4 bg-muted/40 border-b border-border/60">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">
                        Currently Editing
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="size-3.5 text-emerald-500" />
                            <span>Copied code!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            <span>Copy code</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-base font-bold font-mono text-foreground px-2.5 py-1 bg-card dark:bg-background border border-border/80 rounded-lg shadow-2xs">
                        {displayCode || "Unassigned"}
                      </span>
                      <span className="text-xs text-muted-foreground font-medium">
                        {lastSavedTime ? `Last saved at ${lastSavedTime}` : "Auto-saved locally"}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="size-3.5 text-muted-foreground/70 shrink-0" />
                      <span>Drafts are preserved locally for 60 days before auto-cleanup.</span>
                    </div>
                  </div>

                  {/* Other Saved Drafts List */}
                  {visibleOtherDrafts.length > 0 ? (
                    <div className="p-3.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground mb-2.5 px-1">
                        <span>Switch to another saved draft</span>
                        <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-foreground font-mono font-bold">
                          {visibleOtherDrafts.length}
                        </span>
                      </div>
                      <div className="max-h-60 overflow-y-auto divide-y divide-border/40 rounded-xl border border-border/60 bg-background/50">
                        {visibleOtherDrafts.map((d) => {
                          const firstRole =
                            d.lines?.[0]?.designationName ||
                            d.lines?.[0]?.designationId ||
                            d.title ||
                            "Untitled requisition";
                          const lineCount = d.lines?.length || 0;
                          return (
                            <div
                              key={d.id}
                              className="p-3 hover:bg-muted/50 transition-colors flex items-center justify-between gap-3 group"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                  {firstRole}
                                </p>
                                <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                                  <span className="font-mono font-medium text-foreground">{d.code || d.number}</span>
                                  <span>&bull;</span>
                                  <span>{lineCount} role{lineCount === 1 ? "" : "s"}</span>
                                  {d.updatedAt && (
                                    <>
                                      <span>&bull;</span>
                                      <span>{new Date(d.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                    </>
                                  )}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setDraftsPopoverOpen(false);
                                    onResumeDraft?.(d);
                                    toast.info(`Resumed draft ${d.code || d.number}`);
                                  }}
                                  className="h-8 px-3 text-xs font-semibold text-primary border-primary/30 hover:bg-primary hover:text-white shrink-0 cursor-pointer"
                                >
                                  Resume
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={(e) => handleDeleteOtherDraft(d, e)}
                                  className="size-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                                  title={`Delete draft ${d.code || d.number}`}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-muted-foreground">
                      No other saved drafts in your local workspace.
                    </div>
                  )}

                  {/* Open Full Draft Management Module */}
                  {onOpenDraftManagement && (
                    <div className="p-3 bg-muted/20 border-t border-border/60">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDraftsPopoverOpen(false);
                          onOpenDraftManagement();
                        }}
                        className="w-full h-9 text-xs font-semibold text-primary border-primary/30 hover:bg-primary hover:text-white cursor-pointer flex items-center justify-center gap-2 shadow-2xs rounded-xl"
                      >
                        <FileStack className="size-4" />
                        <span>Open Full Draft Manager</span>
                      </Button>
                    </div>
                  )}

                  {/* Discard Active Draft Action with Working Inline Confirmation */}
                  {onDiscardDraft && (
                    confirmDiscardActive ? (
                      <div className="p-3.5 bg-destructive/10 border-t border-destructive/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
                          <AlertTriangle className="size-4 shrink-0" />
                          <span>Permanently delete active draft?</span>
                        </div>
                        <div className="flex items-center gap-2 justify-end shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDiscardActive(false)}
                            className="h-8 px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer rounded-lg"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={handleDiscardActiveDraft}
                            className="h-8 px-3.5 text-xs font-bold cursor-pointer rounded-lg shadow-sm"
                          >
                            Yes, discard
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-muted/10 border-t border-border/60 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          Permanently delete active draft:
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDiscardActive(true)}
                          className="h-8 px-3 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive font-semibold cursor-pointer flex items-center gap-1.5 rounded-lg"
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                          <span>Discard draft</span>
                        </Button>
                      </div>
                    )
                  )}
                </PopoverContent>
              </Popover>
            </div>

            {/* Group 2: Step Context & Scope (Center, hidden on narrow mobile) */}
            <div className="hidden md:flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs text-white shadow-none">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={cn(
                      "size-2 rounded-full transition-all",
                      s === currentStep
                        ? "bg-secondary scale-125"
                        : s < currentStep
                          ? "bg-white"
                          : "bg-white/30"
                    )}
                  />
                ))}
              </div>
              <span className="font-bold text-white">
                Step {currentStep} of 3
              </span>
              <span className="text-zinc-400">&bull;</span>
              <span className="text-zinc-300 font-medium">
                {SHELL_STEPS[currentStep - 1]?.label}
              </span>
              {linesCount !== undefined && linesCount > 0 && currentStep > 1 && (
                <>
                  <span className="text-zinc-400">&bull;</span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary/25 text-cyan-200 text-[11px] font-bold">
                    {linesCount} role{linesCount === 1 ? "" : "s"}
                  </span>
                </>
              )}
            </div>

            {/* Group 3: Navigation & Primary Actions (Right) */}
            <div className="flex items-center gap-2.5 ml-auto">
              <Button
                type="button"
                variant="destructive"
                size="md"
                onClick={onCancel}
                icon={Ban}
                iconPlacement="left"
                effect="expandIcon"
              // className="h-9 sm:h-10 px-3 sm:px-4 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Cancel
              </Button>

              <div className="h-5 w-px bg-white/20 hidden sm:block" />

              <Button
                type="button"
                variant="outline"
                disabled={currentStep === 1}
                onClick={onBack}
                icon={ArrowLeft}
                iconPlacement="left"
                effect="expandIcon"
                className=" border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white cursor-pointer disabled:opacity-30"
              >
                <span>Back</span>
              </Button>

              <Button
                type="button"
                onClick={onContinue}
                disabled={continueDisabled}
                title={continueDisabled ? continueDisabledReason : undefined}
                data-testid={currentStep === 3 ? "submit-requisition-btn" : "continue-btn"}
                iconPlacement="right"
                effect={currentStep === 3 ? "shineHover" : "expandIcon"}
                icon={currentStep === 3 ? (
                  Send
                ) : (
                  ArrowRight
                )}

                className={cn(
                  "font-bold shadow-none transition-all",
                  continueDisabled ? "opacity-40 cursor-not-allowed bg-muted text-muted-foreground" : "cursor-pointer",
                  currentStep === 3 && !continueDisabled
                    ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                    : !continueDisabled
                    ? "bg-primary text-white hover:bg-primary-light"
                    : ""
                )}
              >
                <span>{continueLabel || (currentStep === 3 ? "Send for approval" : "Continue")}</span>
              </Button>
            </div>

          </div>

        </div>
      </footer>

      {/* Discard Confirmation Dialog */}
      <Dialog open={discardModalOpen} onOpenChange={setDiscardModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogDescription>
              All changes in this requisition draft will be permanently deleted. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDiscardModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDiscard}
              className="min-h-[44px]"
            >
              Discard draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
