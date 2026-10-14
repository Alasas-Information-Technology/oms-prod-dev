"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  MoreVertical,
  RotateCcw,
  Trash2,
  X,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
}

export const SHELL_STEPS: StepperStep[] = [
  { num: 1, label: "Details" },
  { num: 2, label: "Lines" },
  { num: 3, label: "Review" },
];

export interface NewRequisitionShellProps {
  currentStep: number;
  visitedSteps: Set<number>;
  onStepChange: (step: number) => void;
  stepHasErrors?: (step: number) => boolean;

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
  const router = useRouter();
  const [discardModalOpen, setDiscardModalOpen] = useState(false);

  const handleConfirmDiscard = () => {
    setDiscardModalOpen(false);
    onDiscardDraft?.();
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* 1. Header (Sticky) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/80 bg-background/95 backdrop-blur px-6 py-3.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground font-medium">
            Requests / New requisition
          </span>
          <div className="flex items-center gap-3">
            <h1 className="font-heading text-lg md:text-xl font-bold tracking-tight text-foreground">
              New requisition
            </h1>
            {draftNumber && (
              <span className="hidden sm:inline-flex items-center text-xs text-muted-foreground font-mono bg-surface-2 px-2 py-0.5 rounded border border-border/70">
                Draft {draftNumber}
              </span>
            )}
          </div>
        </div>

        {/* Autosave Indicator & Actions Menu */}
        <div className="flex items-center gap-4">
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
                    <span>Couldn't save. Retry</span>
                  </button>
                )}
                {autosaveStatus === "idle" && lastSavedTime && (
                  <span className="text-muted-foreground">Saved {lastSavedTime}</span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end" className="text-xs">
              Drafts are kept for 60 days, then deleted.
            </TooltipContent>
          </Tooltip>

          {/* ⋯ Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-md text-muted-foreground hover:text-foreground"
                aria-label="Draft options"
              >
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                onClick={() => setDiscardModalOpen(true)}
                className="text-destructive focus:text-destructive flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="size-4" />
                <span>Discard draft</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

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

      {/* 2. Stepper Bar */}
      <div className="border-b border-border/60 bg-surface px-6 py-4">
        <nav aria-label="Requisition progress" className="max-w-3xl mx-auto">
          <ol className="flex items-center justify-between relative">
            {/* Connecting Track */}
            <div className="absolute top-4 left-6 right-6 h-0.5 bg-border/80 -z-0" />

            {SHELL_STEPS.map((s, idx) => {
              const isActive = s.num === currentStep;
              const isVisited = visitedSteps.has(s.num);
              const isPast = s.num < currentStep;
              const hasErr = stepHasErrors?.(s.num) ?? false;

              return (
                <li
                  key={s.num}
                  className="relative z-10 flex flex-col items-center gap-1.5"
                  aria-current={isActive ? "step" : undefined}
                >
                  <button
                    type="button"
                    disabled={!isVisited && !isActive}
                    onClick={() => isVisited && onStepChange(s.num)}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-all border",
                      isActive
                        ? "bg-primary text-primary-foreground border-primary shadow-sm ring-4 ring-primary/10"
                        : isVisited || isPast
                        ? "bg-surface-2 text-foreground border-border hover:border-primary/60 cursor-pointer"
                        : "bg-surface-2 text-muted-foreground border-border/50 opacity-60 cursor-not-allowed"
                    )}
                  >
                    {hasErr ? (
                      <AlertTriangle className="size-3.5 text-amber-500" />
                    ) : isPast ? (
                      <Check className="size-4 text-primary" />
                    ) : (
                      <span>{s.num}</span>
                    )}
                  </button>

                  <span
                    className={cn(
                      "text-xs font-medium select-none",
                      isActive
                        ? "text-foreground font-semibold"
                        : isVisited
                        ? "text-foreground/80"
                        : "text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </span>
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
          className="max-w-4xl mx-auto w-full px-6 pt-6"
        >
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 flex flex-col gap-2">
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

      {/* 3. Main Step Content Area */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8 pb-32">
        {children}
      </main>

      {/* 4. Sticky Footer */}
      <footer className="sticky bottom-0 z-20 flex items-center justify-between border-t border-border/80 bg-background/95 backdrop-blur px-6 py-3.5">
        <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
          Drafts are kept for 60 days
        </span>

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
