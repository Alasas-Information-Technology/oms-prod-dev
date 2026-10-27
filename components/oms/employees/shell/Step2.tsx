"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { CheckCircle2, AlertTriangle, CircleDot, MinusCircle, Lock, CircleDashed, Circle } from "lucide-react";
import { useEmployeeFormState, type SectionState } from "@/lib/employees/form/use-employee-form-state";
import { sectionStatus, stepStatus, getRequiredProgress } from "@/lib/employees/form/progress-engine";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import type { EmployeeFormData, StepProgressResult, SectionState } from "@/lib/employees/form/types";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";

interface Step2Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, StepProgressResult>;
}

export function Step2({ state, sectionStates, stepProgress }: Step2Props) {
  const activeStepDef = STEP_BY_ID.get(state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 2) return null;

  return (
    <div className="space-y-4">
      {/* Step header */}
      <div className="flex flex-col sm:flex-row gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
          Step 2 of 6
        </span>
        <span className="text-slate-300">•</span>
        <span className="text-xs font-medium text-slate-500">
          {stepProgress[2]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
        </span>
      </div>

      {/* Section cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeStepDef.sections.map((section) => {
          const secState = sectionStates[section.id] || "not_started";
          const isLocked = section.id === "disciplinary";

          // Check if section has padlock (restricted)
          const isRestricted = section.id === "disciplinary";

          return (
            <div
              key={section.id}
              className={cn(
                "rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-blue-400",
                isLocked && "border-red-300/50 animate-pulse",
                secState === "not_applicable" && "bg-slate-50/50"
              )}
            >
              {/* Section header with badge */}
              <div className="flex flex-col sm:flex-row items-start justify-between gap-2 mb-3">
                <h3 className="text-base font-bold text-[#1a1f3d]">
                  {section.title}
                </h3>

                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-semibold rounded-full px-1.5 py-0.5 ${getBadgeClass(secState)}`}>
                    {getBadgeText(secState)}
                  </span>
                  {isRestricted && (
                    <Lock className="h-3 w-3 text-slate-400" title="Restricted: Disciplinary records require admin access" />
                  )}
                </div>
              </div>

              {/* Entry list for repeating sections */}
              {section.hasNoneOption && secState === "not_applicable" && (
                <p className="text-xs text-slate-500 mt-1">
                  {section.noneOptionLabel || "None"}
                </p>
              )}

              {/* EntryList for repeating section fields */}
              {section.id === "qualification" || section.id === "experience" || section.id === "skills" || section.id === "awards" || section.id === "disciplinary" ? (
                <EntryList
                  sectionId={section.id}
                  entries={state.data.extras.lists[section.id] || []}
                  onChange={(entries) => {
                    // Update the entries in the form state
                    const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists, [section.id]: entries } };
                    state.setExtrasField(newExtras);
                  }}
                  onAdd={() => {
                    // Add empty entry
                    const emptyEntry: any = { id: `new-${section.id}-${Date.now()}` };
                    onChange([...(state.data.extras.lists[section.id] || []), emptyEntry]);
                  }}
                  onEdit={(rowId) => {
                    // Enable inline editing
                    // Focus the row for editing
                  }}
                  onSave={(rowId, updates) => {
                    // Save edited entry
                  }}
                  onDuplicate={(rowId) => {
                    // Duplicate entry
                    const original = (state.data.extras.lists[section.id] || []).find((e: any) => e.id === rowId);
                    if (original) {
                      const duplicate: any = { id: generateNewId(section.id), ...original };
                      onChange([...(state.data.extras.lists[section.id] || []), duplicate]);
                    }
                  }}
                  onRemove={(rowId) => {
                    // Remove entry with 8s undo
                    onChange((state.data.extras.lists[section.id] || []).filter((e: any) => e.id !== rowId));
                  }}
                  showNone={section.hasNoneOption}
                  locked={isRestricted}
                  label={section.title}
                  showRequired={false}
                />
              ) : (
                // Single section with no entries (just display fields)
                <div className="p-3 bg-slate-50 rounded text-slate-400">
                  <p className="text-xs text-slate-500">
                    {section.title} - {t(section.id)}
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {/* Empty placeholder slots for grid alignment */}
        {Array(3 - activeStepDef.sections.length % 3).fill(0).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs" />
        ))}
      </div>
    </div>
  );
}

function getBadgeClass(state: SectionState): string {
  switch (state) {
    case "complete": return "bg-emerald-100 text-emerald-700";
    case "not_applicable": return "bg-slate-100 text-slate-600";
    case "needs_attention": return "bg-amber-100 text-amber-800";
    case "in_progress": return "bg-blue-50 text-blue-600";
    case "optional": return "bg-slate-50 text-slate-500";
    case "locked": return "bg-slate-100 text-slate-400";
    default: return "bg-slate-100 text-slate-500";
  }
}

function getBadgeText(state: SectionState): string {
  switch (state) {
    case "complete": return "Complete";
    case "not_applicable": return "Not applicable";
    case "needs_attention": return "Required missing";
    case "in_progress": return "In progress";
    case "optional": return "Optional";
    case "locked": return "Restricted";
    default: return "Not started";
  }
}

// Generate new ID for entries
function generateNewId(sectionId: string): string {
  return `new-${sectionId}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Helper for translating section IDs to display names
const sectionLabels: Record<string, string> = {
  qualification: "Qualification",
  experience: "Experience",
  skills: "Skills",
  awards: "Awards",
  disciplinary: "Disciplinary",
  family: "Family",
  sponsorship: "Sponsorship",
  religiousLeave: "Religious Leave",
};

function t(key: string): string {
  return sectionLabels[key] || key;
}