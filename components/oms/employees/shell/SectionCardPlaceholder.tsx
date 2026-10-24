"use client";

import React from "react";
import {
  CheckCircle2,
  MinusCircle,
  AlertTriangle,
  CircleDot,
  CircleDashed,
  Lock,
  Circle,
  Plus,
  Ban,
  Check,
  Sparkles,
} from "lucide-react";
import type { FormSectionDef, SectionState } from "@/lib/employees/form/types";

export interface SectionCardPlaceholderProps {
  section: FormSectionDef;
  state: SectionState;
  isNone: boolean;
  onToggleNone: (sectionId: string) => void;
  onSimulateAdd?: (sectionId: string) => void;
}

export function SectionBadge({ state }: { state: SectionState }) {
  switch (state) {
    case "complete":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Complete</span>
        </span>
      );
    case "not_applicable":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 border border-slate-200">
          <MinusCircle className="h-3.5 w-3.5" />
          <span>Not applicable</span>
        </span>
      );
    case "needs_attention":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-300 animate-pulse">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
          <span>Required field missing</span>
        </span>
      );
    case "in_progress":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
          <CircleDot className="h-3.5 w-3.5" />
          <span>In progress</span>
        </span>
      );
    case "optional":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-500 border border-slate-200">
          <CircleDashed className="h-3.5 w-3.5" />
          <span>Optional</span>
        </span>
      );
    case "locked":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-400 border border-slate-200">
          <Lock className="h-3.5 w-3.5" />
          <span>Restricted</span>
        </span>
      );
    case "not_started":
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-500 border border-slate-200">
          <Circle className="h-3.5 w-3.5 text-slate-300" />
          <span>Not started</span>
        </span>
      );
  }
}

export function SectionCardPlaceholder({
  section,
  state,
  isNone,
  onToggleNone,
  onSimulateAdd,
}: SectionCardPlaceholderProps) {
  return (
    <section
      id={`sec-${section.id}`}
      tabIndex={-1}
      aria-labelledby={`heading-sec-${section.id}`}
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3
            id={`heading-sec-${section.id}`}
            className="text-base sm:text-lg font-bold text-[#252d55]"
          >
            {section.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {section.description}
          </p>
        </div>

        <div className="shrink-0">
          <SectionBadge state={state} />
        </div>
      </div>

      {/* Card Body Placeholder */}
      <div className="mt-5 space-y-4">
        {/* Placeholder banner */}
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center">
          <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
            Card controls and input fields for <span className="font-semibold text-slate-800">{section.title}</span> will render here in upcoming UX sprints (UX3-UX6).
          </p>

          {section.requiredToCreate.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
              <span className="text-slate-600 font-medium">Required for create:</span>
              {section.requiredToCreate.map((key) => (
                <span
                  key={key}
                  className="rounded-md bg-white px-2 py-0.5 font-mono font-semibold text-slate-700 border border-slate-200 shadow-2xs"
                >
                  {key}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Action affordances (Interactive testing for live progress engine) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            {onSimulateAdd && (
              <button
                type="button"
                onClick={() => onSimulateAdd(section.id)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#252d55] shadow-xs hover:bg-slate-50 hover:border-slate-300 transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>+ Add / Quick configure</span>
              </button>
            )}
          </div>

          {/* "None" toggle button */}
          {section.hasNoneOption && (
            <button
              type="button"
              onClick={() => onToggleNone(section.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 ${
                isNone
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
              }`}
              title="Toggle not applicable state"
            >
              {isNone ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Marked: {section.noneOptionLabel || "None"}</span>
                </>
              ) : (
                <>
                  <Ban className="h-3.5 w-3.5 text-slate-500" />
                  <span>Mark as &ldquo;{section.noneOptionLabel || "None"}&rdquo;</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
