"use client";

import React from "react";
import { ArrowLeft, ArrowRight, UserCheck, Check } from "lucide-react";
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
      className="sticky bottom-0 z-30 w-full border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5 shadow-lg"
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
        {/* Left: Back Button */}
        <div>
          <button
            type="button"
            onClick={onBack}
            disabled={isFirstStep}
            className={`min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 transition-colors flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
              isFirstStep
                ? "opacity-40 cursor-not-allowed bg-slate-50"
                : "bg-white hover:bg-slate-50 active:bg-slate-100 shadow-xs"
            }`}
            aria-label="Previous step"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
        </div>

        {/* Middle: Skip for now shortcut */}
        <div className="hidden md:flex items-center">
          {!isLastStep && isStepOptionalOrSatisfied && (
            <button
              type="button"
              onClick={onSkipForNow}
              className="min-h-[44px] px-3 text-xs font-semibold text-slate-500 hover:text-[#344e96] underline underline-offset-4 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-300 rounded-lg"
            >
              Skip for now (optional step)
            </button>
          )}
        </div>

        {/* Right: Continue and Primary Submit */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {!isLastStep && (
            <button
              type="button"
              onClick={onContinue}
              data-testid="continue-btn"
              className="min-h-[44px] px-3 sm:px-5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-[#252d55] shadow-xs hover:bg-slate-50 transition-colors flex items-center gap-1.5 sm:gap-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <span className="truncate max-w-[80px] sm:max-w-[200px]">
                {nextStepTitle ? `Continue to ${nextStepTitle}` : "Continue"}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          )}

          {mode !== "view" && (
            <button
              type="button"
              onClick={onCreate}
              data-testid="create-btn"
              className="min-h-[44px] px-3.5 sm:px-6 rounded-xl bg-[#252d55] text-white text-xs sm:text-sm font-semibold shadow-sm hover:bg-[#1a1e38] active:bg-[#131628] transition-colors flex items-center gap-1.5 sm:gap-2 focus:outline-none focus:ring-2 focus:ring-blue-400 shrink-0"
              title={
                isReadyToCreate
                  ? "All required fields complete"
                  : "Click to review required blockers"
              }
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{createButtonText}</span>
              <span className="sm:hidden">{mode === "create" ? "Create" : "Save"}</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
