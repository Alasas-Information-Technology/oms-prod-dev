"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  RotateCcw,
  Trash2,
  AlertCircle,
} from "lucide-react";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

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
  isSavingDraft?: boolean;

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
  isSavingDraft = false,
  children,
}: NewRequisitionShellProps) {
  const [discardModalOpen, setDiscardModalOpen] = useState(false);

  const handleConfirmDiscard = () => {
    setDiscardModalOpen(false);
    onDiscardDraft?.();
  };

  const displayCode = code || draftNumber;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">

      {/* Version Conflict Banner */}
      {hasConflict && (
        <div
          data-testid="version-conflict-banner"
          className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-2.5 flex items-center justify-between text-xs text-foreground"
        >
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
            className="h-7 text-xs border-amber-500/40 hover:bg-amber-500/20"
          >
            <RotateCcw className="size-3 mr-1" />
            Reload
          </Button>
        </div>
      )}

      {/* 2. Arrow Stepper Ribbon (Full Width, Tight Gap, Green Complete) */}
      <div className="w-full border-b border-border/70 bg-card/60 backdrop-blur-xs px-4 sm:px-6 py-2.5">
        <nav aria-label="Requisition progress" className="w-full">
          <ol className="flex items-stretch w-full gap-0.5 p-0.5 bg-muted/20 border border-border/60 rounded-lg overflow-x-auto">
            {SHELL_STEPS.map((s, idx) => {
              const isActive = s.num === currentStep;
              const isVisited = visitedSteps.has(s.num);
              const isPast = s.num < currentStep;
              const hasErr = stepHasErrors?.(s.num) ?? false;
              const isComplete = isPast && !hasErr;
              const isFirst = idx === 0;
              const isLast = idx === SHELL_STEPS.length - 1;
              const arrowWidth = 14;

              const arrowClipPath = isFirst
                ? `polygon(0% 0%, calc(100% - ${arrowWidth}px) 0%, 100% 50%, calc(100% - ${arrowWidth}px) 100%, 0% 100%)`
                : isLast
                ? `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, ${arrowWidth}px 50%)`
                : `polygon(0% 0%, calc(100% - ${arrowWidth}px) 0%, 100% 50%, calc(100% - ${arrowWidth}px) 100%, 0% 100%, ${arrowWidth}px 50%)`;

              return (
                <li key={s.num} aria-current={isActive ? "step" : undefined} className="flex-1 min-w-[200px]">
                  <button
                    type="button"
                    disabled={!isVisited && !isActive}
                    onClick={() => isVisited && onStepChange(s.num)}
                    style={{ clipPath: arrowClipPath }}
                    className={cn(
                      "w-full h-full min-h-[50px] flex items-center gap-3 text-left transition-all select-none relative",
                      isFirst ? "pl-4 pr-7" : isLast ? "pl-7 pr-4" : "pl-7 pr-7",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : isComplete
                        ? "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xs cursor-pointer group"
                        : isVisited || isPast
                        ? "bg-card hover:bg-muted/70 text-foreground cursor-pointer group"
                        : "bg-muted/40 text-muted-foreground opacity-60 cursor-not-allowed"
                    )}
                  >
                    {/* Circle Badge */}
                    <div
                      className={cn(
                        "size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors",
                        isActive
                          ? "bg-white text-primary dark:bg-background dark:text-primary shadow-xs"
                          : hasErr
                          ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40"
                          : isComplete
                          ? "bg-white/20 text-white border border-white/40 shadow-2xs"
                          : isVisited
                          ? "bg-muted text-foreground border border-border"
                          : "bg-muted/60 text-muted-foreground border border-border/50"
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
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "text-[15px] font-bold tracking-tight truncate",
                            isActive
                              ? "text-primary-foreground"
                              : isComplete
                              ? "text-white"
                              : "text-foreground group-hover:text-primary"
                          )}
                        >
                          {s.label}
                        </span>
                        {hasErr && (
                          <span
                            className={cn(
                              "text-[11px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide",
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
                          "text-xs sm:text-[13px] truncate",
                          isActive
                            ? "text-primary-foreground/90 font-normal"
                            : isComplete
                            ? "text-emerald-100 font-normal"
                            : "text-muted-foreground"
                        )}
                      >
                        {s.description}
                      </span>
                    </div>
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
          className="w-full px-6 sm:px-10 lg:px-12 pt-6"
        >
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
      )}

      {/* 3. Main Step Content Area (Full Page Breathing Room) */}
      <main className="flex-1 w-full px-6 sm:px-10 lg:px-12 py-10 pb-36">
        {children}
      </main>

      {/* 4. Sticky Footer */}
      <footer className="sticky bottom-0 z-20 flex items-center justify-between border-t border-border/80 bg-background/95 backdrop-blur px-6 py-3.5">
        <div className="flex items-center gap-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                aria-live="polite"
                aria-atomic="true"
                data-testid="autosave-indicator"
                className="flex items-center gap-1.5 text-xs font-medium cursor-help select-none"
              >
                {autosaveStatus === "saving" && (
                  <span className="flex items-center gap-1.5 text-muted-foreground animate-pulse">
                    <Clock className="size-3.5 animate-spin" />
                    <span>Saving…</span>
                  </span>
                )}
                {autosaveStatus === "saved" && (
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <Check className="size-3.5" />
                    <span>Saved {lastSavedTime}</span>
                  </span>
                )}
                {autosaveStatus === "error" && (
                  <button
                    type="button"
                    onClick={onRetryAutosave}
                    className="flex items-center gap-1 text-destructive hover:underline font-semibold cursor-pointer"
                  >
                    <AlertTriangle className="size-3.5 text-destructive" />
                    <span>Couldn&apos;t save. Retry</span>
                  </button>
                )}
                {autosaveStatus === "idle" && lastSavedTime && (
                  <span className="text-muted-foreground">Saved {lastSavedTime}</span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="top" align="start" className="text-xs">
              Drafts are kept for 60 days, then deleted.
            </TooltipContent>
          </Tooltip>

          <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
            &bull; Drafts kept 60 days
          </span>

          {onDiscardDraft && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDiscardModalOpen(true)}
              className="text-xs text-muted-foreground hover:text-destructive h-7 px-2"
            >
              <Trash2 className="size-3 mr-1" />
              Discard draft
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="min-h-[44px] px-4 text-xs font-medium"
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="secondary"
            disabled={isSavingDraft}
            onClick={onSaveDraft}
            className="min-h-[44px] px-4 text-xs font-medium"
          >
            {isSavingDraft ? "Saving…" : "Save draft"}
          </Button>

          <Button
            type="button"
            variant="ghost"
            disabled={currentStep === 1}
            onClick={onBack}
            className="min-h-[44px] px-4 text-xs font-medium"
          >
            Back
          </Button>

          <Button
            type="button"
            onClick={onContinue}
            className="min-h-[44px] px-6 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {continueLabel || "Continue"}
          </Button>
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
