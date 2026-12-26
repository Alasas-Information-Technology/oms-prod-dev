"use client";

import { ArrowLeft, ArrowRight, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FormMode } from "@/lib/employees/form/types";

export interface StickyFooterProps {
  mode: FormMode;
  activeStep: number;
  totalSteps: number;
  nextStepTitle?: string;
  isStepOptionalOrSatisfied: boolean;
  isReadyToCreate: boolean;
  onBack: () => void;
  onContinue: () => void;
  onSkipForNow: () => void;
  onCreate: () => void;
}

export function StickyFooter({
  mode,
  activeStep,
  totalSteps,
  nextStepTitle,
  isStepOptionalOrSatisfied,
  isReadyToCreate,
  onBack,
  onContinue,
  onSkipForNow,
  onCreate,
}: StickyFooterProps) {
  const isFirstStep = activeStep === 1;
  const isLastStep = activeStep === totalSteps;

  const createButtonText =
    mode === "create"
      ? "Create Employee"
      : mode === "edit"
        ? "Save Changes"
        : "Done Viewing";

  return (
    <footer
      aria-label="Form Action Footer"
      className="sticky bottom-0 z-30 w-full border-t border-border bg-card/95 backdrop-blur-md px-4 py-3 shadow-xs sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isFirstStep}
          aria-label="Previous step"
          className="h-10 gap-2 rounded-xl border-border bg-background px-4 text-xs font-semibold text-foreground sm:text-sm"
        >
          <ArrowLeft className="size-4" />
          <span>Back</span>
        </Button>

        <div className="hidden md:flex items-center">
          {!isLastStep && isStepOptionalOrSatisfied && (
            <button
              type="button"
              onClick={onSkipForNow}
              className="px-3 text-xs font-semibold text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
            >
              Skip for now (optional step)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {!isLastStep && (
            <Button
              type="button"
              disabled={!isStepOptionalOrSatisfied}
              onClick={onContinue}
              data-testid="continue-btn"
              className="h-10 gap-2 rounded-xl bg-primary px-3.5 text-xs font-semibold text-secondary hover:bg-primary/90 sm:px-5 sm:text-sm disabled:opacity-50"
            >
              <span className="max-w-[140px] truncate sm:max-w-[240px]">
                {nextStepTitle ? `Continue to ${nextStepTitle}` : "Continue"}
              </span>
              <ArrowRight className="size-4 shrink-0" />
            </Button>
          )}

          {mode !== "view" && (
            <Button
              type="button"
              onClick={onCreate}
              data-testid="create-btn"
              title={
                isReadyToCreate
                  ? "All required fields complete"
                  : "Click to review required blockers"
              }
              className="h-10 shrink-0 gap-2 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark sm:px-5 sm:text-sm"
            >
              <UserPlus className="size-4 shrink-0" />
              <span className="hidden sm:inline">{createButtonText}</span>
              <span className="sm:hidden">{mode === "create" ? "Create" : "Save"}</span>
            </Button>
          )}
        </div>
      </div>
    </footer>
  );
}
