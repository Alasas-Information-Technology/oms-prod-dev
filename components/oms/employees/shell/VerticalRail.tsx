"use client";

import React from "react";
import {
  Check,
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
  CircleDot,
  CircleDashed,
  Lock,
  Circle,
  ChevronDown,
} from "lucide-react";
import type {
  FormStepDef,
  FormSectionDef,
  StepProgressResult,
  SectionState,
} from "@/lib/employees/form/types";

export interface VerticalRailProps {
  steps: FormStepDef[];
  activeStep: number;
  onSelectStep: (stepId: number) => void;
  onSelectSection: (sectionId: string) => void;
  stepProgress: Record<number, StepProgressResult>;
  sectionStates: Record<string, SectionState>;
  activeSectionId?: string;
  className?: string;
}

/**
 * Returns icon corresponding to SectionState (never color alone)
 */
export function SectionStateIcon({ state }: { state: SectionState }) {
  switch (state) {
    case "complete":
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-label="Complete" />;
    case "not_applicable":
      return <MinusCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-label="Not applicable" />;
    case "needs_attention":
      return <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-label="Needs attention" />;
    case "in_progress":
      return <CircleDot className="h-3.5 w-3.5 text-blue-600 shrink-0" aria-label="In progress" />;
    case "optional":
      return <CircleDashed className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-label="Optional" />;
    case "locked":
      return <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-label="Locked" />;
    case "not_started":
    default:
      return <Circle className="h-3.5 w-3.5 text-slate-300 shrink-0" aria-label="Not started" />;
  }
}

/**
 * SVG Circular progress ring with step number, checkmark, or warning inside
 */
function StepRing({
  stepNumber,
  percent,
  isComplete,
  hasBlocker,
  isActive,
}: {
  stepNumber: number;
  percent: number;
  isComplete: boolean;
  hasBlocker: boolean;
  isActive: boolean;
}) {
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative h-8 w-8 shrink-0 flex items-center justify-center">
      <svg className="h-8 w-8 -rotate-90 transform" viewBox="0 0 32 32">
        {/* Background track */}
        <circle
          cx="16"
          cy="16"
          r={radius}
          className="stroke-slate-200 fill-white"
          strokeWidth="2.5"
        />
        {/* Progress fill */}
        <circle
          cx="16"
          cy="16"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className={`transition-all duration-300 fill-transparent ${
            isComplete
              ? "stroke-emerald-500"
              : hasBlocker
              ? "stroke-amber-500"
              : isActive
              ? "stroke-[#344e96]"
              : "stroke-slate-400"
          }`}
          strokeWidth="2.5"
        />
      </svg>

      {/* Center symbol */}
      <span className="absolute inset-0 flex items-center justify-center">
        {isComplete ? (
          <Check className="h-4 w-4 text-emerald-600 stroke-[2.5]" />
        ) : hasBlocker ? (
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 stroke-[2.5]" />
        ) : (
          <span
            className={`text-xs font-bold ${
              isActive ? "text-[#252d55]" : "text-slate-600"
            }`}
          >
            {stepNumber}
          </span>
        )}
      </span>
    </div>
  );
}

export function VerticalRail({
  steps,
  activeStep,
  onSelectStep,
  onSelectSection,
  stepProgress,
  sectionStates,
  activeSectionId,
  className = "",
}: VerticalRailProps) {
  return (
    <nav
      aria-label="Form Steps Navigation"
      className={`w-[280px] shrink-0 sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto pr-3 pb-8 ${className}`}
    >
      <div className="mb-3 px-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Onboarding Steps
        </h2>
      </div>

      <ol className="relative space-y-1">
        {steps.map((step, index) => {
          const isActive = step.id === activeStep;
          const progress = stepProgress[step.id] || {
            stepId: step.id,
            status: "not_started",
            percent: 0,
            completedSections: 0,
            totalSections: step.sections.length,
            missingRequiredCount: 0,
            hasBlocker: false,
          };

          const isComplete = progress.status === "complete";
          const hasBlocker = progress.hasBlocker;
          const isLast = index === steps.length - 1;

          // Status label text
          let statusText = "Not started";
          if (isComplete) {
            statusText = "Complete";
          } else if (hasBlocker) {
            statusText = `${progress.missingRequiredCount} required missing`;
          } else if (progress.percent > 0) {
            statusText = `${progress.completedSections} of ${progress.totalSections} done (${progress.percent}%)`;
          } else {
            statusText = `${progress.totalSections} sections`;
          }

          return (
            <li
              key={step.id}
              className="relative"
              aria-current={isActive ? "step" : undefined}
            >
              {/* Vertical connector line */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={`absolute left-4 top-8 w-0.5 -ml-[1px] transition-all z-0 ${
                    isActive ? "h-[calc(100%-8px)]" : "h-full"
                  } ${
                    isComplete
                      ? "bg-emerald-500"
                      : "border-l-2 border-dashed border-slate-200"
                  }`}
                  style={{
                    bottom: isActive ? undefined : "-8px",
                  }}
                />
              )}

              {/* Step Button */}
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`relative z-10 w-full min-h-[52px] rounded-xl px-2.5 py-2 text-left transition-all flex items-start gap-3 group focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                  isActive
                    ? "bg-blue-50/70 border border-blue-200/80 shadow-xs"
                    : "hover:bg-slate-50 border border-transparent"
                }`}
              >
                <StepRing
                  stepNumber={step.id}
                  percent={progress.percent}
                  isComplete={isComplete}
                  hasBlocker={hasBlocker}
                  isActive={isActive}
                />

                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold truncate ${
                        isActive
                          ? "text-[#252d55]"
                          : "text-slate-800 group-hover:text-slate-900"
                      }`}
                    >
                      {step.title}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded-full ml-1 shrink-0">
                        Active
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-[11px] font-medium truncate mt-0.5 ${
                      hasBlocker
                        ? "text-amber-700 font-semibold"
                        : isComplete
                        ? "text-emerald-700 font-semibold"
                        : "text-slate-500"
                    }`}
                  >
                    {statusText}
                  </p>
                </div>
              </button>

              {/* Active Step: Expanded Section Links */}
              {isActive && (
                <ul
                  className="relative z-10 mt-1 mb-2 ml-7 pl-3 border-l-2 border-blue-200 space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-150"
                  aria-label={`${step.title} sections`}
                >
                  {step.sections.map((section: FormSectionDef) => {
                    const secState = sectionStates[section.id] || "not_started";
                    const isSecActive = activeSectionId === section.id;

                    return (
                      <li key={section.id}>
                        <button
                          type="button"
                          onClick={() => onSelectSection(section.id)}
                          className={`w-full min-h-[36px] py-1 px-2 rounded-lg text-left text-xs transition-colors flex items-center justify-between gap-2 group/sec focus:outline-none focus:ring-2 focus:ring-blue-300 ${
                            isSecActive
                              ? "bg-white text-blue-900 font-bold shadow-xs border border-blue-200"
                              : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <SectionStateIcon state={secState} />
                            <span className="truncate">{section.title}</span>
                          </span>

                          {section.hasNoneOption && secState === "not_applicable" && (
                            <span className="text-[10px] text-slate-400 shrink-0">
                              None
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
