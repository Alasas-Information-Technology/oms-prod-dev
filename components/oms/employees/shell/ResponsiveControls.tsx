"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  X,
  Check,
  CheckCircle2,
  CircleDot,
  MinusCircle,
  CircleDashed,
  Circle,
  Lock,
} from "lucide-react";
import type {
  FormStepDef,
  FormSectionDef,
  StepProgressResult,
  SectionState,
  EmployeeFormData,
} from "@/lib/employees/form/types";
import type {
  RequiredProgressResult,
  CompletenessResult,
} from "@/lib/employees/form/progress-engine";
import { SummaryPanel } from "./SummaryPanel";
import { SectionStateIcon } from "./VerticalRail";

// ============================================================================
// 1. HORIZONTAL SUMMARY BAR (1024px - 1279px)
// ============================================================================

export interface TabletSummaryBarProps {
  data: EmployeeFormData;
  requiredProgress: RequiredProgressResult;
  completenessResult: CompletenessResult;
  onOpenBlockersSheet: () => void;
}

export function TabletSummaryBar({
  data,
  requiredProgress,
  completenessResult,
  onOpenBlockersSheet,
}: TabletSummaryBarProps) {
  const { employee } = data;
  const displayName = employee.fullName?.trim() || "New Employee";
  const displayEmpId = employee.employeeId?.trim() || "EMP#";

  return (
    <div
      aria-label="Tablet Onboarding Summary Bar"
      className="sticky top-14 z-20 hidden lg:flex xl:hidden w-full items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-md px-6 py-2 shadow-2xs"
    >
      {/* Identity snippet */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-7 w-7 rounded-lg bg-[#252d55] text-white flex items-center justify-center font-bold text-xs shrink-0">
          {displayName.slice(0, 1).toUpperCase()}
        </div>
        <div className="truncate">
          <span className="text-xs font-bold text-[#252d55] truncate mr-2">
            {displayName}
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {displayEmpId}
          </span>
        </div>
      </div>

      {/* Metrics & Blocker Trigger */}
      <div className="flex items-center gap-4 shrink-0">
        {/* Ready to create pill */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Ready:</span>
          <span className="font-bold text-blue-700 font-mono bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
            {requiredProgress.completedRequired} / {requiredProgress.totalRequired}
          </span>
        </div>

        {/* Completeness pill */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Completeness:</span>
          <span className="font-bold text-emerald-700 font-mono bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            {completenessResult.percentage}%
          </span>
        </div>

        {/* View Blockers button */}
        <button
          type="button"
          onClick={onOpenBlockersSheet}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors focus:outline-none focus:ring-2 ${
            requiredProgress.missingList.length > 0
              ? "bg-amber-100/80 text-amber-900 border border-amber-300 hover:bg-amber-200"
              : "bg-emerald-100/80 text-emerald-900 border border-emerald-300"
          }`}
        >
          {requiredProgress.missingList.length > 0 ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
              <span>{requiredProgress.missingList.length} needed</span>
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" />
              <span>All ready</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 2. COLLAPSED RAIL CONTROL (< 1024px & 390px)
// ============================================================================

export interface MobileRailControlProps {
  steps: FormStepDef[];
  activeStep: number;
  activeStepDef: FormStepDef;
  activeProgress: StepProgressResult;
  requiredProgress: RequiredProgressResult;
  onSelectStep: (stepId: number) => void;
  onSelectSection: (sectionId: string) => void;
  stepProgress: Record<number, StepProgressResult>;
  sectionStates: Record<string, SectionState>;
  onOpenSummarySheet: () => void;
}

export function MobileRailControl({
  steps,
  activeStep,
  activeStepDef,
  activeProgress,
  requiredProgress,
  onSelectStep,
  onSelectSection,
  stepProgress,
  sectionStates,
  onOpenSummarySheet,
}: MobileRailControlProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div
        aria-label="Mobile Step Navigation Header"
        className="sticky top-14 z-20 lg:hidden w-full border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-2xs"
      >
        <div className="flex items-center justify-between gap-2">
          {/* Collapsed rail trigger */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="flex-1 flex items-center justify-between min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-expanded={isOpen}
            aria-label="Select step dropdown"
          >
            <div className="truncate pr-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 block">
                Step {activeStep} of {steps.length}
              </span>
              <span className="text-xs font-bold text-[#252d55] truncate block">
                {activeStepDef.title}
              </span>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
          </button>

          {/* Quick Summary Pill Button */}
          <button
            type="button"
            onClick={onOpenSummarySheet}
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors focus:outline-none focus:ring-2 ${
              requiredProgress.missingList.length === 0
                ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                : "bg-blue-50 text-blue-800 border-blue-200"
            }`}
            aria-label="Open summary details"
          >
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            <span>
              Ready {requiredProgress.completedRequired}/{requiredProgress.totalRequired}
            </span>
          </button>
        </div>

        {/* Step progress bar under control */}
        <div
          role="progressbar"
          aria-valuenow={activeProgress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2 h-1 w-full rounded-full bg-slate-100 overflow-hidden"
        >
          <div
            className="h-full bg-blue-600 transition-all duration-300 rounded-full"
            style={{ width: `${activeProgress.percent}%` }}
          />
        </div>
      </div>

      {/* Step Picker Dialog / Sheet */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-steps-heading"
          className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center bg-black/40 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in"
        >
          <div className="w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3
                id="mobile-steps-heading"
                className="text-base font-bold text-[#252d55]"
              >
                Select Onboarding Step
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center focus:outline-none"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Steps list */}
            <div className="mt-4 overflow-y-auto space-y-2 pr-1 flex-1">
              {steps.map((step) => {
                const isActive = step.id === activeStep;
                const prog = stepProgress[step.id] || {
                  stepId: step.id,
                  status: "not_started",
                  percent: 0,
                  completedSections: 0,
                  totalSections: step.sections.length,
                  missingRequiredCount: 0,
                  hasBlocker: false,
                };
                const isComplete = prog.status === "complete";

                return (
                  <div
                    key={step.id}
                    className={`rounded-xl border transition-all ${
                      isActive
                        ? "border-blue-300 bg-blue-50/50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStep(step.id);
                        setIsOpen(false);
                      }}
                      className="w-full min-h-[48px] p-3 text-left flex items-center justify-between gap-3 focus:outline-none"
                    >
                      <div className="flex items-center gap-3 truncate">
                        <div
                          className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            isComplete
                              ? "bg-emerald-100 text-emerald-800"
                              : prog.hasBlocker
                              ? "bg-amber-100 text-amber-800"
                              : isActive
                              ? "bg-blue-600 text-white"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {isComplete ? <Check className="h-4 w-4" /> : step.id}
                        </div>
                        <div className="truncate">
                          <span className="text-xs font-bold text-slate-900 block truncate">
                            {step.title}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            {prog.percent}% complete ({prog.completedSections}/{prog.totalSections})
                          </span>
                        </div>
                      </div>
                      {isActive && (
                        <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full shrink-0">
                          Active
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================================
// 3. MOBILE SUMMARY BOTTOM SHEET (< 1024px & 390px)
// ============================================================================

export interface MobileSummarySheetProps {
  isOpen: boolean;
  onClose: () => void;
  data: EmployeeFormData;
  requiredProgress: RequiredProgressResult;
  completenessResult: CompletenessResult;
  onJumpToField: (stepId: number, sectionId: string, fieldKey: string) => void;
}

export function MobileSummarySheet({
  isOpen,
  onClose,
  data,
  requiredProgress,
  completenessResult,
  onJumpToField,
}: MobileSummarySheetProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-sheet-heading"
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40 backdrop-blur-xs animate-in fade-in"
    >
      <div className="w-full max-h-[85vh] rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-200">
        {/* Sheet Top Grab Handle & Header */}
        <div className="w-12 h-1.5 rounded-full bg-slate-300 mx-auto mb-3" />

        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3
            id="summary-sheet-heading"
            className="text-base font-bold text-[#252d55]"
          >
            Onboarding Progress & Blockers
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center focus:outline-none"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sheet Body */}
        <div className="mt-4 overflow-y-auto space-y-4 pr-1 flex-1">
          <SummaryPanel
            data={data}
            requiredProgress={requiredProgress}
            completenessResult={completenessResult}
            onJumpToField={(stepId, sectionId, fieldKey) => {
              onClose();
              onJumpToField(stepId, sectionId, fieldKey);
            }}
            className="w-full max-h-none sticky-none"
          />
        </div>
      </div>
    </div>
  );
}
