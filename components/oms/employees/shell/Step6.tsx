"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/components/ui/utils";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { DateField } from "@/components/oms/employees/form-kit/DateField";
import { SegmentedChoice } from "@/components/oms/employees/form-kit/SegmentedChoice";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";
import { MoneyNumberField } from "@/components/oms/employees/form-kit/MoneyNumberField";
import { SearchableCombobox } from "@/components/oms/employees/form-kit/SearchableCombobox";
import { OrgUnitPicker } from "@/components/oms/employees/form-kit/OrgUnitPicker";
import { EntityPicker } from "@/components/oms/employees/form-kit/EntityPicker";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";
import { mapOrgUnitToFields } from "@/components/oms/employees/form-kit/org-unit-adapter";
import type { SectionState } from "@/lib/employees/form/types";

export interface Step6Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, any>;
}

const approvalFields = [
  { key: "applicationType", label: "Application type", type: "select" as const, options: ["Leave", "Purchase", "Travel", "Other"], required: true },
  { key: "approverRole", label: "Approver role", type: "select" as const, options: ["Manager", "Department head", "HR"], required: true },
  { key: "priority", label: "Priority", type: "text" as const, placeholder: "1-10", required: false },
];

const unitOptions = [
  { id: "diez", name: "DIEZ Authority" },
  { id: "digital", name: "Digital Services", parentId: "diez" },
  { id: "hr", name: "Human Resources", parentId: "diez" },
  { id: "finance", name: "Finance", parentId: "diez" },
];

const entityOptionsMap: Record<string, Array<{ value: string; label: string; context?: string }>> = {
  designation: [
    { value: "Senior Specialist", label: "Senior Specialist", context: "DIEZ Authority" },
    { value: "Specialist", label: "Specialist", context: "DIEZ Authority" },
    { value: "Manager", label: "Manager", context: "DIEZ Authority" },
    { value: "Director", label: "Director", context: "DIEZ Authority" },
  ],
  grade: [
    { value: "G5", label: "G5", context: "Grade 5" },
    { value: "G6", label: "G6", context: "Grade 6" },
    { value: "G7", label: "G7", context: "Grade 7" },
    { value: "G8", label: "G8", context: "Grade 8" },
  ],
  manager: [
    { value: "Layla Hassan", label: "Layla Hassan", context: "Unit head / reporting manager" },
    { value: "Aisha Rahman", label: "Aisha Rahman", context: "Unit head / reporting manager" },
    { value: "Omar Mahmoud", label: "Omar Mahmoud", context: "Unit head / reporting manager" },
  ],
  vendor: [
    { value: "Falcon Services", label: "Falcon Services", context: "Approved vendor" },
    { value: "Global HR", label: "Global HR", context: "Approved vendor" },
    { value: "Other", label: "Other", context: "Other vendor" },
  ],
};

export function Step6({ state, sectionStates, stepProgress }: Step6Props) {
  const activeStepDef = STEP_BY_ID.get(state.state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 6) return null;

  const fullState = state.state;
  const employee = fullState.data.employee;
  const extras = fullState.data.extras;

  const [isOvertimeEligible, setIsOvertimeEligible] = useState(employee.otEligible || false);
  const [isOutsourced, setIsOutsourced] = useState(employee.outsourced || false);
  const [isOnProbation, setIsOnProbation] = useState(extras?.fields?.probationApplicable === "Yes");
  const [probationMonths, setProbationMonths] = useState(Number(extras?.fields?.probationMonths) || 3);

  const today = new Date();
  const joiningDate = employee.dateOfJoin ? new Date(employee.dateOfJoin) : null;
  const probationEndDate = joiningDate && isOnProbation
    ? new Date(joiningDate.setMonth(joiningDate.getMonth() + probationMonths)).toISOString().split("T")[0]
    : "";

  const addMonthsToContract = (months: number) => {
    if (joiningDate) {
      const end = new Date(joiningDate);
      end.setMonth(end.getMonth() + months);
      state.setEmployeeField("contractEndDate", end.toISOString().split("T")[0]);
    }
  };

  const handleOrgUnitChange = (value: string, unit?: any) => {
    state.setExtrasField("orgUnit", value);
    state.setEmployeeField("businessUnit", unit?.name || value);
    const mapped = mapOrgUnitToFields(value, unit);
    state.setEmployeeField("department", mapped.department);
    state.setExtrasField("section", mapped.section);
    state.setEmployeeField("costCenter", mapped.costCenter);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold uppercase tracking-wider text-blue-700">Step 6 of 6</span>
          <span className="text-slate-300">•</span>
          <span className="text-sm font-medium text-slate-600">
            Job & approval · {stepProgress[6]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
          </span>
        </div>
        <p className="text-sm text-slate-600">Employment terms, organizational placement, shift setup and approvals.</p>
      </div>

      <div className="space-y-4">
        {/* Employment */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Employment</h3>
            <p className="text-sm text-slate-600 mt-1">Joining date, employee type, status and legal employer.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Joining date *</label>
              <DateField value={employee.dateOfJoin || ""} onChange={(val) => state.setEmployeeField("dateOfJoin", val)} />
            </div>
            <SegmentedChoice
              label="Employment type *"
              options={["PERMANENT", "FIXED_TERM", "TEMPORARY", "PART_TIME", "INTERN"]}
              value={employee.employmentType || ""}
              onChange={(val) => state.setEmployeeField("employmentType", val)}
            />
            <SegmentedChoice
              label="Status *"
              options={["ACTIVE", "ON_LEAVE", "INACTIVE"]}
              value={employee.status || ""}
              onChange={(val) => state.setEmployeeField("status", val)}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Legal employer *</label>
              <input
                type="text"
                value={employee.companyName || ""}
                onChange={(e) => state.setEmployeeField("companyName", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Offer letter reference *</label>
              <input
                type="text"
                value={extras?.fields?.offerLetter || ""}
                onChange={(e) => state.setExtrasField("offerLetter", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <SegmentedChoice
              label="End of service"
              options={["None", "End of service benefit", "Gratuity"]}
              value={extras?.fields?.endOfService || "None"}
              onChange={(val) => state.setExtrasField("endOfService", String(val))}
            />
          </div>
        </section>

        {/* Placement */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Placement</h3>
            <p className="text-sm text-slate-600 mt-1">Organisation unit, designation, grade and reporting manager.</p>
          </div>
          <div className="space-y-4">
            <OrgUnitPicker
              label="Organisation unit *"
              units={unitOptions}
              value={extras?.fields?.orgUnit || employee.businessUnit || ""}
              onChange={handleOrgUnitChange}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <EntityPicker
                label="Designation *"
                entities={entityOptionsMap.designation}
                value={employee.position || ""}
                onChange={(val) => state.setEmployeeField("position", val || "")}
              />
              <EntityPicker
                label="Grade"
                entities={entityOptionsMap.grade}
                value={employee.gradeNumber || ""}
                onChange={(val) => {
                  state.setEmployeeField("gradeNumber", val || "");
                  const grade = entityOptionsMap.grade.find((g) => g.value === val);
                  state.setEmployeeField("gradeName", grade?.label || "");
                }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Reporting manager *</label>
              <EntityPicker
                entities={entityOptionsMap.manager}
                value={employee.reportingManager || ""}
                onChange={(val) => state.setEmployeeField("reportingManager", val || "")}
              />
              <p className="text-xs text-blue-600 mt-1">Suggested: Layla Hassan (head of selected unit)</p>
            </div>
          </div>
        </section>

        {/* Work setup */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Work setup</h3>
            <p className="text-sm text-slate-600 mt-1">Location, shift, arrangement, overtime and attendance rules.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Work location *</label>
              <input
                type="text"
                value={employee.location || ""}
                onChange={(e) => state.setEmployeeField("location", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Site code</label>
              <input
                type="text"
                value={employee.siteCode || ""}
                onChange={(e) => state.setEmployeeField("siteCode", e.target.value)}
                className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <SegmentedChoice
              label="Shift *"
              options={["General Shift", "Morning Shift", "Night Shift", "Rotating Shift"]}
              value={employee.shift || ""}
              onChange={(val) => state.setEmployeeField("shift", val)}
            />
            <SegmentedChoice
              label="Work arrangement *"
              options={["ONSITE", "HYBRID", "REMOTE"]}
              value={employee.workArrangement || ""}
              onChange={(val) => state.setEmployeeField("workArrangement", val)}
            />
            <YesNoSwitch
              label="Overtime eligible *"
              value={isOvertimeEligible}
              onChange={(val) => {
                setIsOvertimeEligible(val);
                state.setEmployeeField("otEligible", val);
              }}
            />
            <YesNoSwitch
              label="Attendance tracking *"
              value={employee.attendanceRequired !== false}
              onChange={(val) => state.setEmployeeField("attendanceRequired", val)}
            />
            <YesNoSwitch
              label="Outsourced *"
              value={isOutsourced}
              onChange={(val) => {
                setIsOutsourced(val);
                state.setEmployeeField("outsourced", val);
              }}
            />
          </div>

          {isOvertimeEligible && (
            <div className="mt-4">
              <MoneyNumberField
                label="Overtime rate (AED/hour)"
                value={extras?.fields?.overtimeRate || ""}
                onChange={(val) => state.setExtrasField("overtimeRate", val === null ? "" : String(val))}
              />
            </div>
          )}

          {isOutsourced && (
            <div className="mt-4">
              <EntityPicker
                label="Vendor *"
                entities={entityOptionsMap.vendor}
                value={employee.outsourceVendor || ""}
                onChange={(val) => state.setEmployeeField("outsourceVendor", val || "")}
              />
            </div>
          )}
        </section>

        {/* Contract and probation */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Contract and probation</h3>
            <p className="text-sm text-slate-600 mt-1">Contract end date, probation months and confirmation timelines.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contract end date</label>
              <DateField value={employee.contractEndDate || ""} onChange={(val) => state.setEmployeeField("contractEndDate", val)} />
              <div className="flex flex-wrap gap-2 mt-2">
                <button type="button" onClick={() => addMonthsToContract(6)} className="px-2 py-1 text-xs rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100">+6 months</button>
                <button type="button" onClick={() => addMonthsToContract(12)} className="px-2 py-1 text-xs rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100">+1 year</button>
                <button type="button" onClick={() => addMonthsToContract(24)} className="px-2 py-1 text-xs rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100">+2 years</button>
              </div>
            </div>
            <YesNoSwitch
              label="Probation applies"
              value={isOnProbation}
              onChange={(val) => {
                setIsOnProbation(val);
                state.setExtrasField("probationApplicable", val ? "Yes" : "No");
              }}
            />
            {isOnProbation && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Probation months</label>
                  <input
                    type="number"
                    value={probationMonths}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setProbationMonths(val);
                      state.setExtrasField("probationMonths", String(val));
                    }}
                    className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Probation end date (computed)</label>
                  <input
                    type="text"
                    value={probationEndDate}
                    disabled
                    className="w-full min-h-11 rounded-md border border-slate-200 px-3 py-2 text-sm bg-slate-50"
                  />
                </div>
              </>
            )}
            <DateField label="Offer date" value={employee.offerDate || ""} onChange={(val) => state.setEmployeeField("offerDate", val)} />
            <DateField label="Confirmation date" value={employee.confirmationDate || ""} onChange={(val) => state.setEmployeeField("confirmationDate", val)} />
          </div>
        </section>

        {/* Approval rights */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-[#252d55]">Approval rights</h3>
            <p className="text-sm text-slate-600 mt-1">Application types and workflow delegation rights.</p>
            <p className="text-xs text-slate-500 mt-1">Reference only; these entries do not run live workflows.</p>
          </div>
          <EntryList
            sectionId="approvalRights"
            entries={extras?.lists?.approvalRights || []}
            onChange={(entries) => state.setList("approvalRights", entries)}
            fields={approvalFields}
            summaryFields={["applicationType", "approverRole"]}
            label="Approval right"
            showNone
            noneOptionLabel="Default rights only"
            isNone={!!fullState.ui.noneFlags?.approvalRights}
            onNoneChange={(isNone) => {
              state.setNoneFlag("approvalRights", isNone);
              if (isNone) state.setList("approvalRights", []);
            }}
          />
        </section>
      </div>
    </div>
  );
}
