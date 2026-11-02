"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { CheckCircle2, AlertTriangle, CircleDot, MinusCircle, Lock, CircleDashed } from "lucide-react";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { stepStatus } from "@/lib/employees/form/progress-engine";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import type { EmployeeFormData, StepProgressResult, SectionState } from "@/lib/employees/form/types";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";

interface Step2Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, StepProgressResult>;
}

const qualificationFields = [
  { key: "qualification", label: "Qualification", type: "select" as const, options: ["10th", "12th", "Diploma", "Bachelor", "Master", "PhD", "Certification", "Other"], required: true },
  { key: "institution", label: "Institution", type: "text" as const, required: true },
  { key: "country", label: "Country", type: "text" as const, required: true },
  { key: "city", label: "City", type: "text" as const, required: false },
  { key: "year", label: "Month and Year", type: "text" as const, placeholder: "YYYY-MM", required: true },
  { key: "attested", label: "Attested", type: "select" as const, options: ["Yes", "No"], required: false },
  { key: "attestedDetail", label: "Attestation Details", type: "text" as const, required: false },
];

const experienceFields = [
  { key: "employer", label: "Employer", type: "text" as const, required: true },
  { key: "designation", label: "Designation", type: "text" as const, required: true },
  { key: "country", label: "Country", type: "text" as const, required: true },
  { key: "city", label: "City", type: "text" as const, required: false },
  { key: "start", label: "Start Date", type: "date" as const, required: true },
  { key: "end", label: "End Date", type: "date" as const, required: false },
  { key: "contactPerson", label: "Contact Person", type: "text" as const, required: false },
  { key: "contactDetails", label: "Contact Details", type: "text" as const, required: false },
  { key: "responsibility", label: "Responsibilities", type: "textarea" as const, required: false },
];

const skillsFields = [
  { key: "category", label: "Category", type: "select" as const, options: ["Technical", "Communication", "Leadership", "Language", "Other"], required: true },
  { key: "name", label: "Skill Name", type: "text" as const, required: true },
  { key: "rating", label: "Rating (1-5)", type: "text" as const, placeholder: "1-5", required: true },
  { key: "remarks", label: "Remarks", type: "textarea" as const, required: false },
];

const awardsFields = [
  { key: "type", label: "Award Type", type: "select" as const, options: ["Appreciation", "Recognition", "Certificate", "Staff Appreciation", "Other"], required: true },
  { key: "year", label: "Year", type: "text" as const, required: true },
  { key: "remarks", label: "Remarks", type: "textarea" as const, required: false },
];

const disciplinaryFields = [
  { key: "type", label: "Type", type: "select" as const, options: ["Verbal Warning", "Written Warning", "Final Warning", "Counselling", "Other"], required: true },
  { key: "year", label: "Year", type: "text" as const, required: true },
  { key: "remarks", label: "Remarks", type: "textarea" as const, required: false },
];

export function Step2({ state, sectionStates, stepProgress }: Step2Props) {
  const activeStepDef = STEP_BY_ID.get(state.state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 2) return null;

  const fullState = state.state;
  const noneFlags = fullState.ui.noneFlags || {};

  const getSectionFields = (sectionId: string) => {
    switch (sectionId) {
      case "qualification":
        return qualificationFields;
      case "experience":
        return experienceFields;
      case "skills":
        return skillsFields;
      case "awards":
        return awardsFields;
      case "disciplinary":
        return disciplinaryFields;
      default:
        return [];
    }
  };

  const getSummaryFields = (sectionId: string) => {
    switch (sectionId) {
      case "qualification":
        return ["qualification", "institution", "year"];
      case "experience":
        return ["employer", "designation", "start"];
      case "skills":
        return ["name", "category", "rating"];
      case "awards":
        return ["type", "year"];
      case "disciplinary":
        return ["type", "year"];
      default:
        return [];
    }
  };

  return (
    <div className="space-y-6">
      {/* Step header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold uppercase tracking-wider text-blue-700">
            Step 2 of 6
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-sm font-medium text-slate-600">
            Career & records · {stepProgress[2]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
          </span>
        </div>
        <p className="text-sm text-slate-600">
          Education, work experience, competencies and recognitions.
        </p>
      </div>

      {/* Section cards */}
      <div className="space-y-4">
        {activeStepDef.sections.map((section) => {
          const secState = sectionStates[section.id] || "not_started";
          const isRestricted = section.id === "disciplinary";
          const entries = fullState.data.extras?.lists?.[section.id] || [];

          return (
            <section
              key={section.id}
              className={cn(
                "rounded-2xl border bg-white p-5 shadow-sm transition-all",
                secState === "complete" && "border-emerald-200",
                secState === "needs_attention" && "border-amber-300",
                isRestricted && "border-slate-300"
              )}
              aria-labelledby={`section-${section.id}-title`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3
                      id={`section-${section.id}-title`}
                      className="text-lg font-semibold text-[#252d55]"
                    >
                      {section.title}
                    </h3>
                    {isRestricted && (
                      <Lock
                        className="h-4 w-4 text-slate-500"
                        title="Restricted: Disciplinary records require admin access"
                        aria-label="Restricted"
                      />
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{section.description}</p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold",
                    secState === "complete" && "bg-emerald-100 text-emerald-700",
                    secState === "not_applicable" && "bg-slate-100 text-slate-600",
                    secState === "needs_attention" && "bg-amber-100 text-amber-800",
                    secState === "in_progress" && "bg-blue-50 text-blue-600",
                    secState === "optional" && "bg-slate-50 text-slate-500",
                    secState === "not_started" && "bg-slate-100 text-slate-500"
                  )}
                >
                  {secState === "complete" && "Complete"}
                  {secState === "not_applicable" && "Not applicable"}
                  {secState === "needs_attention" && "Required missing"}
                  {secState === "in_progress" && "In progress"}
                  {secState === "optional" && "Optional"}
                  {secState === "not_started" && "Not started"}
                </span>
              </div>

              {isRestricted && (
                <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-slate-500" />
                  <span>Restricted. You need disciplinary-records permission to view or add entries.</span>
                </div>
              )}

              <EntryList
                sectionId={section.id}
                entries={entries}
                onChange={(updatedEntries) => {
                  state.setList(section.id, updatedEntries);
                }}
                fields={getSectionFields(section.id)}
                summaryFields={getSummaryFields(section.id)}
                showNone={section.hasNoneOption && !isRestricted}
                noneOptionLabel={section.noneOptionLabel || "None recorded"}
                isNone={!!noneFlags[section.id]}
                onNoneChange={(isNone) => {
                  state.setNoneFlag(section.id, isNone);
                  if (isNone) {
                    state.setList(section.id, []);
                  }
                }}
                locked={isRestricted}
                label={section.title}
                showRequired={false}
              />
            </section>
          );
        })}
      </div>
    </div>
  );
}
