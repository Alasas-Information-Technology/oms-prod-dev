"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Image, Lock } from "lucide-react";
import { AvatarUploader } from "@/components/oms/employees/photo";
import { cn } from "@/components/ui/utils";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { CountryBox } from "@/components/oms/employees/form-kit/CountryBox";
import { PhoneField } from "@/components/oms/employees/form-kit/PhoneField";
import { DateField } from "@/components/oms/employees/form-kit/DateField";
import { SegmentedChoice } from "@/components/oms/employees/form-kit/SegmentedChoice";
import { ChipGroup } from "@/components/oms/employees/form-kit/ChipGroup";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";
import { MoneyNumberField } from "@/components/oms/employees/form-kit/MoneyNumberField";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit/AutoGrowTextarea";
import { SearchableCombobox } from "@/components/oms/employees/form-kit/SearchableCombobox";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";
import type { SectionState } from "@/lib/employees/form/types";

export interface Step1Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, any>;
}

const emergencyContactFields = [
  { key: "name", label: "Name", type: "text" as const, required: true },
  { key: "relation", label: "Relation", type: "select" as const, options: ["Spouse", "Parent", "Child", "Sibling", "Other"], required: true },
  { key: "mobile", label: "Mobile", type: "tel" as const, required: true },
  { key: "email", label: "Email", type: "email" as const, required: false },
];

export function Step1({ state, sectionStates, stepProgress }: Step1Props) {
  const activeStepDef = STEP_BY_ID.get(state.state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 1) return null;

  const fullState = state.state;
  const noneFlags = fullState.ui.noneFlags || {};
  const [isChecking, setIsChecking] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState<string | null>(null);
  const [languageRead, setLanguageRead] = useState(false);
  const [languageWrite, setLanguageWrite] = useState(false);
  const [languageSpeak, setLanguageSpeak] = useState(false);
  const [isPermanentSame, setIsPermanentSame] = useState(
    fullState.data.extras?.fields?.sameAsPresent === "Yes"
  );

  const employee = fullState.data.employee;
  const extras = fullState.data.extras;

  const fullName = [extras?.fields?.title, extras?.fields?.firstName, extras?.fields?.middleName, extras?.fields?.lastName]
    .filter(Boolean)
    .join(" ");

  const dob = employee.dateOfBirth ? new Date(employee.dateOfBirth) : null;
  const today = new Date();
  let ageBadge = null;
  let ageWarning = null;

  if (dob) {
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    ageBadge = (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
        {age} years
      </span>
    );
    if (age < 18) {
      ageWarning = (
        <p className="mt-1 text-xs text-rose-600">Warning: Minimum working age is 18 years</p>
      );
    }
  }

  const checkEmployeeNumber = useCallback((empId: string) => {
    if (!empId) {
      setAvailabilityMessage(null);
      return;
    }
    setIsChecking(true);
    setAvailabilityMessage(null);
    setTimeout(() => {
      setAvailabilityMessage(`${empId} is free`);
      setIsChecking(false);
    }, 300);
  }, []);

  const togglePermanentSame = (checked: boolean) => {
    setIsPermanentSame(checked);
    state.setExtrasField("sameAsPresent", checked ? "Yes" : "No");
    if (checked) {
      // Sync present to permanent
      const presentFields = ["present_flat", "present_building", "present_postal", "present_country", "present_city", "present_mobile"];
      presentFields.forEach((pf) => {
        const permKey = pf.replace("present_", "permanent_");
        state.setExtrasField(permKey, extras?.fields?.[pf] || "");
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold uppercase tracking-wider text-blue-700">Step 1 of 6</span>
          <span className="text-slate-300">•</span>
          <span className="text-sm font-medium text-slate-600">
            Identity & contact · {stepProgress[1]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
          </span>
        </div>
        <p className="text-sm text-slate-600">Who they are and how to reach them.</p>
      </div>

      <div className="space-y-4">
        {/* Identity Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Identity</h3>
            <p className="text-sm text-slate-600 mt-1">Employee number, title, names and profile photo.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-shrink-0 flex flex-col items-center">
              <AvatarUploader
                mode="create"
                fullName={
                  [employee?.firstName, employee?.lastName].filter(Boolean).join(" ") || "Employee"
                }
                currentPhotoUrl={(extras?.fields?.photoPreviewUrl as string) || ((employee as any)?.photoPreviewUrl as string)}
                size={96}
                onDraftPhotoChanged={(draft) => {
                  if (draft) {
                    state.setEmployeeField("photoFileId", draft.stagingId);
                    state.setExtrasField("photoPreviewUrl", draft.previewUrl);
                    state.setExtrasField("photoCrop", draft.crop);
                  } else {
                    state.setEmployeeField("photoFileId", "");
                    state.setExtrasField("photoPreviewUrl", "");
                    state.setExtrasField("photoCrop", null);
                  }
                }}
              />
              <p className="text-xs text-slate-500 text-center mt-1.5">Profile photo</p>
            </div>

            <div className="flex-1 space-y-3">
              <ChipGroup
                label="Title"
                options={["Mr", "Mrs", "Ms", "Dr"]}
                value={extras?.fields?.title || ""}
                onChange={(val) => state.setExtrasField("title", String(val))}
                mode="single"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First name *</label>
                  <input
                    type="text"
                    value={extras?.fields?.firstName || ""}
                    onChange={(e) => state.setExtrasField("firstName", e.target.value)}
                    className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Middle name</label>
                  <input
                    type="text"
                    value={extras?.fields?.middleName || ""}
                    onChange={(e) => state.setExtrasField("middleName", e.target.value)}
                    className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last name *</label>
                  <input
                    type="text"
                    value={extras?.fields?.lastName || ""}
                    onChange={(e) => state.setExtrasField("lastName", e.target.value)}
                    className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Employee number *</label>
                <input
                  type="text"
                  value={employee.employeeId || ""}
                  onChange={(e) => {
                    state.setEmployeeField("employeeId", e.target.value);
                    checkEmployeeNumber(e.target.value);
                  }}
                  className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="EMP-2026-001"
                />
                {isChecking && <p className="text-xs text-slate-500 mt-1">Checking availability...</p>}
                {availabilityMessage && !isChecking && <p className="text-xs text-blue-600 mt-1">{availabilityMessage}</p>}
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-sm text-slate-700">
                  <span className="font-medium">Full name preview:</span> {fullName || "—"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Personal</h3>
            <p className="text-sm text-slate-600 mt-1">Demographics, nationality and birth details.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of birth *</label>
              <DateField
                value={employee.dateOfBirth || ""}
                onChange={(val) => state.setEmployeeField("dateOfBirth", val)}
              />
              {ageBadge && <div className="mt-1">{ageBadge}</div>}
              {ageWarning}
            </div>

            <SegmentedChoice
              label="Gender *"
              options={["Male", "Female", "Other"]}
              value={extras?.fields?.gender || ""}
              onChange={(val) => state.setExtrasField("gender", String(val))}
            />

            <CountryBox
              label="Nationality *"
              value={extras?.fields?.nationality || ""}
              onChange={(val) => state.setExtrasField("nationality", val || "")}
            />

            <CountryBox
              label="Country of birth"
              value={extras?.fields?.countryOfBirth || ""}
              onChange={(val) => state.setExtrasField("countryOfBirth", val || "")}
            />

            <ChipGroup
              label="Marital status"
              options={["Single", "Married", "Divorced", "Widowed"]}
              value={extras?.fields?.maritalStatus || ""}
              onChange={(val) => state.setExtrasField("maritalStatus", String(val))}
              mode="single"
            />

            <ChipGroup
              label="Blood group"
              options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]}
              value={extras?.fields?.bloodGroup || ""}
              onChange={(val) => state.setExtrasField("bloodGroup", String(val))}
              mode="single"
            />

            <MoneyNumberField
              label="Height (cm)"
              value={extras?.fields?.height || ""}
              onChange={(val) => state.setExtrasField("height", val === null ? "" : String(val))}
            />

            <MoneyNumberField
              label="Weight (kg)"
              value={extras?.fields?.weight || ""}
              onChange={(val) => state.setExtrasField("weight", val === null ? "" : String(val))}
            />
          </div>
        </section>

        {/* Contact Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Contact</h3>
            <p className="text-sm text-slate-600 mt-1">Work and personal email, present address, emergency contacts.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Work email *</label>
              <input
                type="email"
                value={extras?.fields?.work_email || extras?.fields?.workEmail || ""}
                onChange={(e) => {
                  state.setExtrasField("work_email", e.target.value);
                  state.setExtrasField("workEmail", e.target.value);
                }}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="name@company.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Personal email</label>
              <input
                type="email"
                value={extras?.fields?.personal_email || ""}
                onChange={(e) => state.setExtrasField("personal_email", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="p-3 border-l-2 border-blue-500 bg-blue-50 rounded-lg mb-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-blue-700">Present address</h4>
              <YesNoSwitch
                label="Permanent address is the same as present"
                value={isPermanentSame}
                onChange={togglePermanentSame}
              />
            </div>
            {isPermanentSame && <p className="text-xs text-blue-600 mt-1">Permanent address fields are synced with present address</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Present flat/unit *</label>
              <input
                type="text"
                value={extras?.fields?.present_flat || ""}
                onChange={(e) => state.setExtrasField("present_flat", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Present building *</label>
              <input
                type="text"
                value={extras?.fields?.present_building || ""}
                onChange={(e) => state.setExtrasField("present_building", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Present postal code *</label>
              <input
                type="text"
                value={extras?.fields?.present_postal || ""}
                onChange={(e) => state.setExtrasField("present_postal", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Present city *</label>
              <input
                type="text"
                value={extras?.fields?.present_city || ""}
                onChange={(e) => state.setExtrasField("present_city", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <CountryBox
              label="Present country *"
              value={extras?.fields?.present_country || ""}
              onChange={(val) => state.setExtrasField("present_country", val || "")}
            />
            <PhoneField
              label="Present mobile *"
              value={extras?.fields?.present_mobile || ""}
              onChange={(val) => state.setExtrasField("present_mobile", val)}
            />
          </div>

          <div className="mt-4">
            <EntryList
              sectionId="emergencyContacts"
              entries={extras?.lists?.emergencyContacts || []}
              onChange={(entries) => state.setList("emergencyContacts", entries)}
              fields={emergencyContactFields}
              summaryFields={["name", "relation"]}
              label="Emergency contacts"
              showRequired={false}
            />
          </div>
        </section>

        {/* Languages Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Languages</h3>
            <p className="text-sm text-slate-600 mt-1">Languages spoken, written and read.</p>
          </div>

          <div className="flex items-center gap-2 mb-3">
            <button
              type="button"
              onClick={() => {
                state.setNoneFlag("languages", !noneFlags.languages);
              }}
              className={cn(
                "px-3 py-1.5 rounded-md border text-sm",
                noneFlags.languages ? "bg-slate-100 border-slate-400 text-slate-700" : "border-slate-300 text-slate-600 hover:bg-slate-50"
              )}
            >
              {noneFlags.languages ? "✓ Not recorded" : "Not recorded"}
            </button>
          </div>

          {!noneFlags.languages && (
            <>
              <div className="flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setLanguageRead(!languageRead)}
                  className={cn(
                    "px-3 py-1.5 rounded-md border text-sm font-medium",
                    languageRead ? "bg-blue-50 border-blue-500 text-blue-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  )}
                >
                  Read
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageWrite(!languageWrite)}
                  className={cn(
                    "px-3 py-1.5 rounded-md border text-sm font-medium",
                    languageWrite ? "bg-blue-50 border-blue-500 text-blue-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  )}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageSpeak(!languageSpeak)}
                  className={cn(
                    "px-3 py-1.5 rounded-md border text-sm font-medium",
                    languageSpeak ? "bg-blue-50 border-blue-500 text-blue-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  )}
                >
                  Speak
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {["Arabic", "English", "Hindi", "Urdu", "Malayalam"].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className="px-3 py-1.5 rounded-md border border-slate-300 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {/* More details */}
        <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <summary className="cursor-pointer text-base font-semibold text-[#252d55]">More details</summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <AutoGrowTextarea
              label="Previous nationality"
              value={extras?.fields?.previousNationality || ""}
              onChange={(val) => state.setExtrasField("previousNationality", val)}
            />
            <SearchableCombobox
              label="Region of birth"
              options={["Gulf", "Middle East", "South Asia", "Southeast Asia", "Africa", "Europe", "Americas", "Other"]}
              value={extras?.fields?.regionOfBirth || ""}
              onChange={(val) => state.setExtrasField("regionOfBirth", val)}
            />
            <AutoGrowTextarea
              label="First point of entry"
              value={extras?.fields?.firstPointOfEntry || ""}
              onChange={(val) => state.setExtrasField("firstPointOfEntry", val)}
            />
            <AutoGrowTextarea
              label="Date of death"
              value={extras?.fields?.dateOfDeath || ""}
              onChange={(val) => state.setExtrasField("dateOfDeath", val)}
              disabled
            />
            <div className="sm:col-span-2">
              <AutoGrowTextarea
                label="Notes"
                value={extras?.fields?.notes || ""}
                onChange={(val) => state.setExtrasField("notes", val)}
                maxRows={4}
              />
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
