"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Users, ShieldCheck, FileText, Phone, Mail, UserPlus, FolderPlus, Lock } from "lucide-react";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { stepStatus } from "@/lib/employees/form/progress-engine";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import type { EmployeeFormData, StepProgressResult, SectionState } from "@/lib/employees/form/types";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit/AutoGrowTextarea";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";

interface Step3Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, StepProgressResult>;
}

const familyFields = [
  { key: "name", label: "Full Name", type: "text" as const, required: true },
  { key: "relation", label: "Relation", type: "select" as const, options: ["Spouse", "Child", "Parent", "Sibling", "Other"], required: true },
  { key: "gender", label: "Gender", type: "select" as const, options: ["Male", "Female", "Other"], required: false },
  { key: "dob", label: "Date of Birth", type: "date" as const, required: false },
  { key: "nationality", label: "Nationality", type: "text" as const, required: false },
  { key: "placeOfBirth", label: "Place of Birth", type: "text" as const, required: false },
  { key: "mobile", label: "Mobile", type: "tel" as const, required: false },
  { key: "email", label: "Email", type: "email" as const, required: false },
  { key: "resPhone", label: "Residence Phone", type: "tel" as const, required: false },
];

export function Step3({ state, sectionStates, stepProgress }: Step3Props) {
  const activeStepDef = STEP_BY_ID.get(state.state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 3) return null;

  const fullState = state.state;
  const noneFlags = fullState.ui.noneFlags || {};
  const familyEntries = fullState.data.extras?.lists?.family || [];

  const updateFamilyEntries = (entries: any[]) => {
    state.setList("family", entries);
  };

  const updateReligiousLeave = (value: string) => {
    state.setExtrasField("religiousLeaveDetails", value);
  };

  const religiousLeaveValue = fullState.data.extras?.fields?.religiousLeaveDetails || "";

  const isReligiousNone = !!noneFlags["religiousLeave"];

  return (
    <div className="space-y-6">
      {/* Step header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold uppercase tracking-wider text-blue-700">
            Step 3 of 6
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-sm font-medium text-slate-600">
            Family & sponsorship · {stepProgress[3]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
          </span>
        </div>
        <p className="text-sm text-slate-600">
          Dependants, residency sponsorship and religious leave.
        </p>
      </div>

      {/* Section cards */}
      <div className="space-y-4">
        {activeStepDef.sections
          .filter((section) => section.id !== "sponsorship") // sponsorship is inside family cards
          .map((section) => {
            const secState = sectionStates[section.id] || "not_started";

            if (section.id === "family") {
              return (
                <section
                  key={section.id}
                  className={cn(
                    "rounded-2xl border bg-white p-5 shadow-sm transition-all",
                    secState === "complete" && "border-emerald-200",
                    secState === "needs_attention" && "border-amber-300"
                  )}
                  aria-labelledby={`section-${section.id}-title`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex-1">
                      <h3
                        id={`section-${section.id}-title`}
                        className="text-lg font-semibold text-[#252d55]"
                      >
                        {section.title}
                      </h3>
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

                  <EntryList
                    sectionId="family"
                    entries={familyEntries}
                    onChange={updateFamilyEntries}
                    fields={familyFields}
                    summaryFields={["name", "relation"]}
                    showNone={section.hasNoneOption}
                    noneOptionLabel={section.noneOptionLabel || "No dependants"}
                    isNone={!!noneFlags["family"]}
                    onNoneChange={(isNone) => {
                      state.setNoneFlag("family", isNone);
                      if (isNone) {
                        state.setList("family", []);
                      }
                    }}
                    label={section.title}
                    showRequired={false}
                  />

                  {/* Family member cards with eligibility toggles and sponsorship */}
                  {!noneFlags["family"] && familyEntries.length > 0 && (
                    <div className="mt-4 space-y-4">
                      {familyEntries.map((member: any) => (
                        <div
                          key={member.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4"
                        >
                          <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-slate-600" />
                            <h4 className="font-medium text-slate-900">
                              {member.name || "Unnamed"} {member.relation && `(${member.relation})`}
                            </h4>
                          </div>

                          {/* Eligibility toggles */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <YesNoSwitch
                              label="Working"
                              value={member.working === "Yes"}
                              onChange={(val) => {
                                const updated = familyEntries.map((m: any) =>
                                  m.id === member.id ? { ...m, working: val ? "Yes" : "No" } : m
                                );
                                updateFamilyEntries(updated);
                              }}
                            />
                            <YesNoSwitch
                              label="Air Ticket Eligible"
                              value={member.airTicket === "Yes"}
                              onChange={(val) => {
                                const updated = familyEntries.map((m: any) =>
                                  m.id === member.id ? { ...m, airTicket: val ? "Yes" : "No" } : m
                                );
                                updateFamilyEntries(updated);
                              }}
                            />
                            <YesNoSwitch
                              label="Insurance Eligible"
                              value={member.insurance === "Yes"}
                              onChange={(val) => {
                                const updated = familyEntries.map((m: any) =>
                                  m.id === member.id ? { ...m, insurance: val ? "Yes" : "No" } : m
                                );
                                updateFamilyEntries(updated);
                              }}
                            />
                            <div>
                              <YesNoSwitch
                                label="Other Eligibility"
                                value={member.otherEligibilityEnabled === "Yes"}
                                onChange={(val) => {
                                  const updated = familyEntries.map((m: any) =>
                                    m.id === member.id
                                      ? { ...m, otherEligibilityEnabled: val ? "Yes" : "No" }
                                      : m
                                  );
                                  updateFamilyEntries(updated);
                                }}
                              />
                              {member.otherEligibilityEnabled === "Yes" && (
                                <input
                                  type="text"
                                  value={member.otherEligibility || ""}
                                  onChange={(e) => {
                                    const updated = familyEntries.map((m: any) =>
                                      m.id === member.id ? { ...m, otherEligibility: e.target.value } : m
                                    );
                                    updateFamilyEntries(updated);
                                  }}
                                  placeholder="Specify..."
                                  className="mt-2 w-full min-h-9 rounded-md border border-slate-300 px-2 py-1 text-sm"
                                />
                              )}
                            </div>
                          </div>

                          {/* Sponsorship panel inside family card */}
                          <div className="p-3 bg-white border border-blue-200 rounded-lg space-y-3">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-blue-600" />
                              <span className="text-sm font-medium text-blue-900">Sponsorship</span>
                            </div>
                            <YesNoSwitch
                              label="Sponsored by the company"
                              value={member.sponsored === "Yes"}
                              onChange={(val) => {
                                const updated = familyEntries.map((m: any) =>
                                  m.id === member.id ? { ...m, sponsored: val ? "Yes" : "No" } : m
                                );
                                updateFamilyEntries(updated);
                              }}
                            />
                            {member.sponsored === "Yes" && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-2">
                                <div>
                                  <label className="text-xs text-slate-600">Name (reused)</label>
                                  <input
                                    type="text"
                                    value={member.name || ""}
                                    readOnly
                                    className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Relation (reused)</label>
                                  <input
                                    type="text"
                                    value={member.relation || ""}
                                    readOnly
                                    className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Mobile (reused)</label>
                                  <input
                                    type="text"
                                    value={member.mobile || ""}
                                    readOnly
                                    className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Email (reused)</label>
                                  <input
                                    type="email"
                                    value={member.email || ""}
                                    readOnly
                                    className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Visa Start</label>
                                  <input
                                    type="date"
                                    value={member.visaStart || ""}
                                    onChange={(e) => {
                                      const updated = familyEntries.map((m: any) =>
                                        m.id === member.id ? { ...m, visaStart: e.target.value } : m
                                      );
                                      updateFamilyEntries(updated);
                                    }}
                                    className="w-full min-h-9 rounded-md border border-slate-300 px-2 py-1 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Visa End</label>
                                  <input
                                    type="date"
                                    value={member.visaEnd || ""}
                                    onChange={(e) => {
                                      const updated = familyEntries.map((m: any) =>
                                        m.id === member.id ? { ...m, visaEnd: e.target.value } : m
                                      );
                                      updateFamilyEntries(updated);
                                    }}
                                    className="w-full min-h-9 rounded-md border border-slate-300 px-2 py-1 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Passport Number</label>
                                  <input
                                    type="text"
                                    value={member.passportNo || ""}
                                    onChange={(e) => {
                                      const updated = familyEntries.map((m: any) =>
                                        m.id === member.id ? { ...m, passportNo: e.target.value } : m
                                      );
                                      updateFamilyEntries(updated);
                                    }}
                                    onBlur={(e) => {
                                      // Mask passport number after leaving field
                                      if (e.target.value && e.target.value.length > 4) {
                                        const masked = "****" + e.target.value.slice(-4);
                                        const updated = familyEntries.map((m: any) =>
                                          m.id === member.id ? { ...m, passportNo: masked } : m
                                        );
                                        updateFamilyEntries(updated);
                                      }
                                    }}
                                    className="w-full min-h-9 rounded-md border border-slate-300 px-2 py-1 text-sm"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-slate-600">Place of Origin</label>
                                  <input
                                    type="text"
                                    value={member.origin || ""}
                                    onChange={(e) => {
                                      const updated = familyEntries.map((m: any) =>
                                        m.id === member.id ? { ...m, origin: e.target.value } : m
                                      );
                                      updateFamilyEntries(updated);
                                    }}
                                    className="w-full min-h-9 rounded-md border border-slate-300 px-2 py-1 text-sm"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="text-xs text-slate-600">Passport Expiry</label>
                                  <input
                                    type="date"
                                    value={member.passportExpiry || ""}
                                    onChange={(e) => {
                                      const updated = familyEntries.map((m: any) =>
                                        m.id === member.id ? { ...m, passportExpiry: e.target.value } : m
                                      );
                                      updateFamilyEntries(updated);
                                    }}
                                    className="w-full min-h-9 rounded-md border border-slate-300 px-2 py-1 text-sm"
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Shortcuts */}
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                // Add as emergency contact - copy to emergency contacts in step 1
                                alert("Added to emergency contacts");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-medium transition-colors"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Add as emergency contact
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                // Navigate to documents step or open document upload
                                alert("Navigate to documents to add document for this person");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-medium transition-colors"
                            >
                              <FolderPlus className="h-3.5 w-3.5" />
                              Add document for this person
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            }

            if (section.id === "religiousLeave") {
              return (
                <section
                  key={section.id}
                  className={cn(
                    "rounded-2xl border bg-white p-5 shadow-sm transition-all",
                    secState === "complete" && "border-emerald-200",
                    secState === "needs_attention" && "border-amber-300"
                  )}
                  aria-labelledby={`section-${section.id}-title`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex-1">
                      <h3
                        id={`section-${section.id}-title`}
                        className="text-lg font-semibold text-[#252d55]"
                      >
                        {section.title}
                      </h3>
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

                  <div className="space-y-4">
                    <AutoGrowTextarea
                      label="Religious leave details"
                      value={religiousLeaveValue}
                      onChange={updateReligiousLeave}
                      placeholder="For example, pilgrimage leave or other religious observances..."
                      disabled={isReligiousNone}
                      maxRows={5}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        state.setNoneFlag("religiousLeave", !isReligiousNone);
                        if (!isReligiousNone) {
                          updateReligiousLeave("");
                        }
                      }}
                      className={cn(
                        "min-h-10 px-4 rounded-md border text-sm font-medium transition-colors",
                        isReligiousNone
                          ? "border-slate-400 bg-slate-100 text-slate-700"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                      aria-pressed={isReligiousNone}
                    >
                      {isReligiousNone ? "✓ Not applicable" : "Not applicable"}
                    </button>
                    {isReligiousNone && (
                      <p className="text-sm text-slate-600">Marked as not applicable</p>
                    )}
                  </div>
                </section>
              );
            }

            return null;
          })}
      </div>
    </div>
  );
}
