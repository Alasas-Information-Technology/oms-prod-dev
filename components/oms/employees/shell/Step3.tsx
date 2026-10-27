"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { User, ShieldCheck, Calendar, Folder, Users, Mail, Phone, Plus, Xmark } from "lucide-react";
import { useEmployeeFormState, type SectionState } from "@/lib/employees/form/use-employee-form-state";
import { sectionStatus, stepStatus, getRequiredProgress } from "@/lib/employees/form/progress-engine";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import type { EmployeeFormData, StepProgressResult, SectionState } from "@/lib/employees/form/types";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";

interface Step3Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, StepProgressResult>;
}

export function Step3({ state, sectionStates, stepProgress }: Step3Props) {
  const activeStepDef = STEP_BY_ID.get(state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 3) return null;

  return (
    <div className="space-y-4">
      {/* Step header */}
      <div className="flex flex-col sm:flex-row gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
          Step 3 of 6
        </span>
        <span className="text-slate-300">•</span>
        <span className="text-xs font-medium text-slate-500">
          {stepProgress[3]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
        </span>
      </div>

      {/* Section cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeStepDef.sections.map((section) => {
          const secState = sectionStates[section.id] || "not_started";
          const isFamilySection = section.id === "family";
          const isSponsorshipSection = section.id === "sponsorship";
          const isReligiousSection = section.id === "religiousLeave";

          return (
            <div
              key={section.id}
              className={cn(
                "rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-blue-400",
                secState === "not_applicable" && "bg-slate-50/50",
                secState === "needs_attention" && "border-amber-300"
              )}
            >
              {/* Section header */}
              <div className="flex flex-col sm:flex-row items-start justify-between gap-2 mb-3">
                <h3 className="text-base font-bold text-[#1a1f3d]">
                  {section.title}
                </h3>

                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-semibold rounded-full px-1.5 py-0.5 ${getBadgeClass(secState)}`}>
                    {getBadgeText(secState)}
                  </span>
                </div>
              </div>

              {/* Family section: list of family members with emergency contact toggle and add document shortcut */}
              {isFamilySection && (
                <div className="space-y-3">
                  {/* Family entries using EntryList */}
                  <EntryList
                    sectionId="family"
                    entries={state.data.extras.lists.family || []}
                    onChange={(entries) => {
                      const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists, family: entries } };
                      state.setExtrasField(newExtras);
                    }}
                    onAdd={() => {
                      // Add new family member entry
                      const newEntry: any = {
                        id: `family-new-${Date.now()}`,
                        title: "Mr",
                        name: "",
                        relation: "Spouse",
                        gender: "Male",
                        dob: "",
                        nationality: "",
                        placeOfBirth: "",
                        resPhone: "",
                        mobile: "",
                        email: "",
                        working: "Yes",
                        airTicket: "No",
                        insurance: "No",
                        otherEligibility: "",
                      };
                      onChange([...(state.data.extras.lists.family || []), newEntry]);
                    }}
                    onEdit={(rowId) => {
                      // Enable inline editing for family member
                    }}
                    onSave={(rowId, updates) => {
                      // Save family member entry
                    }}
                    onDuplicate={(rowId) => {
                      // Duplicate family member
                      const original = (state.data.extras.lists.family || []).find((e: any) => e.id === rowId);
                      if (original) {
                        const duplicate: any = { id: generateNewId("family"), ...original };
                        onChange([...(state.data.extras.lists.family || []), duplicate]);
                      }
                    }}
                    onRemove={(rowId) => {
                      // Remove family member with unsaved guard
                      const entryToRemove = (state.data.extras.lists.family || []).find((e: any) => e.id === rowId);
                      if (entryToRemove?.dirty) {
                        // Prompt unsaved entry guard
                        if (window.confirm("You have unsaved changes. Are you sure you want to remove this entry?")) {
                          onChange((state.data.extras.lists.family || []).filter((e: any) => e.id !== rowId));
                        }
                      } else {
                        onChange((state.data.extras.lists.family || []).filter((e: any) => e.id !== rowId));
                      }
                    }}
                    showNone={section.hasNoneOption}
                    locked={false}
                    label={section.title}
                    showRequired={false}
                  />

                  {/* "Add as emergency contact" shortcut - appears below family list */}
                  {state.data.extras.lists.family?.length > 0 && (
                    <div className="mt-3 p-3 border-l-2 border-blue-500 bg-blue-50 rounded-tl rounded-bl flex items-start gap-2">
                      <Users className="h-4 w-4 text-blue-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-blue-700">Add as emergency contact</p>
                        <p className="text-xs text-blue-500/80">Select a family member to mark as emergency contact</p>
                      </div>
                      <button
                        type="button"
                        className="ml-2 text-xs text-blue-600 hover:text-blue-800 transition-colors"
                        onClick={() => window.alert("Emergency contact selection UI")}
                      >
                        ⚡
                      </button>
                    </div>
                  )}

                  {/* "Add document for this person" shortcut */}
                  {state.data.extras.lists.family?.length > 0 && (
                    <div className="mt-3 p-3 border-l-2 border-emerald-500 bg-emerald-50 rounded-tl rounded-bl flex items-start gap-2">
                      <Folder className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-emerald-700">Add document for this person</p>
                        <p className="text-xs text-emerald-500/80">Upload passport, visa, or ID document</p>
                      </div>
                      <button
                        type="button"
                        className="ml-2 text-xs text-emerald-600 hover:text-emerald-800 transition-colors"
                        onClick={() => window.alert("Document upload UI")}
                      >
                        📎
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Sponsorship section: inside each family card */}
              {isSponsorshipSection && (
                <div className="mt-4 p-3 border-l-2 border-amber-500 bg-amber-50 rounded-b rounded-t">
                  <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-2">
                    Family Sponsorship
                  </h4>
                  <p className="text-xs text-amber-700 mb-2">
                    Visa sponsorship and passport tracking for dependants
                  </p>
                  {/* Sponsorship fields */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <label className="block text-slate-500 text-[10px] mb-1">Name</label>
                      <p className="text-slate-700">{state.data.employee.fullName || "—"}</p>
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] mb-1">Visa Start</label>
                      <p className="text-slate-400">—</p>
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] mb-1">Visa End</label>
                      <p className="text-slate-400">—</p>
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] mb-1">Active</label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="rounded bg-slate-200 p-1"
                          disabled
                        />
                        <span className="text-slate-500">Active</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Religious leave section */}
              {isReligiousSection && (
                <div className="mt-4 p-3 border-l-2 border-emerald-500 bg-emerald-50 rounded-b rounded-t">
                  <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">
                    Religious Leave
                  </h4>
                  <p className="text-xs text-emerald-600 mb-2">
                    Pilgrimage and statutory religious leave entitlements
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <label className="block text-slate-500 text-[10px] mb-1">Leave Type</label>
                      <select className="rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="pilgrimage">Pilgrimage</option>
                        <option value="statutory">Statutory Religious Leave</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] mb-1">Duration (days)</label>
                      <input
                        type="number"
                        className="rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="0"
                        value="0"
                      />
                    </div>
                  </div>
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

function getBadgeClass(state: string): string {
  switch (state) {
    case "complete": return "bg-emerald-100 text-emerald-700";
    case "not_applicable": return "bg-slate-100 text-slate-600";
    case "needs_attention": return "bg-amber-100 text-amber-800";
    case "in_progress": return "bg-blue-50 text-blue-600";
    case "optional": return "bg-slate-50 text-slate-500";
    default: return "bg-slate-100 text-slate-500";
  }
}

function getBadgeText(state: string): string {
  switch (state) {
    case "complete": return "Complete";
    case "not_applicable": return "Not applicable";
    case "needs_attention": return "Required missing";
    case "in_progress": return "In progress";
    case "optional": return "Optional";
    default: return "Not started";
  }
}

// Generate new ID for entries
function generateNewId(sectionId: string): string {
  return `new-${sectionId}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Section label mapping
const sectionLabels: Record<string, string> = {
  family: "Family",
  sponsorship: "Sponsorship",
  religiousLeave: "Religious Leave",
};

const t = (key: string): string => sectionLabels[key] || key;