"use client";

import React, { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  User,
  Image,
  Flag,
  MapPin,
  Mail,
  Phone,
  Plus,
  Trash,
  Edit,
  Lock,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/components/ui/utils";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";
import { SearchableCombobox } from "@/components/oms/employees/form-kit/SearchableCombobox";
import { CountryBox } from "@/components/oms/employees/form-kit/CountryBox";
import { PhoneField } from "@/components/oms/employees/form-kit/PhoneField";
import { DateField } from "@/components/oms/employees/form-kit/DateField";
import { DateRangeField } from "@/components/oms/employees/form-kit/DateRangeField";
import { MonthYearField } from "@/components/oms/employees/form-kit/MonthYearField";
import { SegmentedChoice } from "@/components/oms/employees/form-kit/SegmentedChoice";
import { ChipGroup } from "@/components/oms/employees/form-kit/ChipGroup";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";
import { MoneyNumberField } from "@/components/oms/employees/form-kit/MoneyNumberField";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit/AutoGrowTextarea";
import { OrgUnitPicker } from "@/components/oms/employees/form-kit/OrgUnitPicker";
import { EntityPicker } from "@/components/oms/employees/form-kit/EntityPicker";
import { SectionCardPlaceholder } from "./SectionCardPlaceholder";

export interface Step6Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, string>;
  stepProgress: Record<number, any>;
}

export function Step6({ state, sectionStates, stepProgress }: Step6Props) {
  const activeStepDef = STEP_BY_ID.get(state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 6) return null;

  const router = useRouter();
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  // Compute full name
  const fullName = `${state.data.employee.title || ""} ${state.data.employee.firstName || ""} ${
    state.data.employee.middleName || ""
  } ${state.data.employee.lastName || ""}`.trim();

  // Employment type chips
  const handleEmploymentTypeChange = useCallback((val: string) =>
    setEmployeeField("employmentType", val)
  , [setEmployeeField]);

  // Status chips
  const handleStatusChange = useCallback((val: string) =>
    setEmployeeField("status", val)
  , [setEmployeeField]);

  // Offer letter reference
  const handleOfferLetterChange = useCallback((val: string) =>
    setExtrasField("offerLetter", val)
  , [setExtrasField]);

  // End of service
  const handleEndOfServiceChange = useCallback((val: string) =>
    setExtrasField("endOfService", val)
  , [setExtrasField]);

  // Work location
  const handleWorkLocationChange = useCallback((val: string) =>
    setExtrasField("workLocation", val)
  , [setExtrasField]);

  // Site code
  const handleSiteCodeChange = useCallback((val: string) =>
    setExtrasField("siteCode", val)
  , [setExtrasField]);

  // Overtime eligible toggle and rate reveal
  const [isOvertimeEligible, setIsOvertimeEligible] = useState<
    boolean | undefined
  >(state.data.extras?.overtimeEligible === true);

  const handleOvertimeEligibleChange = useCallback((val: boolean) => {
    setIsOvertimeEligible(val);
    setExtrasField("overtimeEligible", val);
  }, [setExtrasField]);

  // Overtime rate (revealed when overtime eligible)
  const [overtimeRate, setOvertimeRate] = useState<string | undefined>(
    state.data.extras.overtimeRate
  );

  const handleOvertimeRateChange = useCallback((val: string) => {
    setOvertimeRate(val);
    setExtrasField("overtimeRate", val);
  }, [setExtrasField]);

  // Outsourced toggle and vendor reveal
  const [isOutsourced, setIsOutsourced] = useState<
    boolean | undefined
  >(state.data.extras?.outsourced === true);

  const handleOutsourcedChange = useCallback((val: boolean) => {
    setIsOutsourced(val);
    setExtrasField("outsourced", val);
  }, [setExtrasField]);

  // Vendor (revealed when outsourced)
  const [vendor, setVendor] = useState<string | undefined>(
    state.data.extras.vendor
  );

  const handleVendorChange = useCallback((val: string) => {
    setVendor(val);
    setExtrasField("vendor", val);
  }, [setExtrasField]);

  // Attendance tracking
  const [attendanceRequired, setAttendanceRequired] = useState<
    boolean | undefined
  >(state.data.extras?.attendanceRequired === true);

  const handleAttendanceChange = useCallback((val: boolean) => {
    setAttendanceRequired(val);
    setExtrasField("attendanceRequired", val);
  }, [setExtrasField]);

  // Contract end date with shortcuts
  const [contractEndDate, setContractEndDate] = useState<string | undefined>(
    state.data.employee.contractEndDate
  );

  const handleContractEndDateChange = useCallback((val: string) => {
    setContractEndDate(val);
    setEmployeeField("contractEndDate", val);
  }, [setEmployeeField]);

  // Shortcut buttons for contract end
  const addSixMonths = useCallback(() => {
    if (contractEndDate) {
      const date = new Date(contractEndDate);
      date.setMonth(date.getMonth() + 6);
      setContractEndDate(date.toISOString().split("T")[0]);
    }
  }, [contractEndDate]);

  const addOneYear = useCallback(() => {
    if (contractEndDate) {
      const date = new Date(contractEndDate);
      date.setMonth(date.getMonth() + 12);
      setContractEndDate(date.toISOString().split("T")[0]);
    }
  }, [contractEndDate]);

  const addTwoYears = useCallback(() => {
    if (contractEndDate) {
      const date = new Date(contractEndDate);
      date.setMonth(date.getMonth() + 24);
      setContractEndDate(date.toISOString().split("T")[0]);
    }
  }, [contractEndDate]);

  // Probation switch
  const [isOnProbation, setIsOnProbation] = useState<
    boolean | undefined
  >(state.data.extras?.onProbation === true);

  const handleProbationChange = useCallback((val: boolean) => {
    setIsOnProbation(val);
    setExtrasField("onProbation", val);
  }, [setExtrasField]);

  // Probation months
  const [probationMonths, setProbationMonths] = useState<number | undefined>(
    state.data.extras.probationMonths
  );

  const handleProbationMonthsChange = useCallback((val: number) => {
    setProbationMonths(val);
    setExtrasField("probationMonths", val);
  }, [setExtrasField]);

  // Probation end date (computed)
  const probationEndDate = probationMonths
    ? new Date(
        new Date(state.data.employee.joiningDate).setMonth(
          new Date(state.data.employee.joiningDate).getMonth() + probationMonths
        )
      ).toISOString().split("T")[0]
    : undefined;

  // Offer date
  const [offerDate, setOfferDate] = useState<string | undefined>(
    state.data.employee.offerDate
  );

  const handleOfferDateChange = useCallback((val: string) => {
    setOfferDate(val);
    setEmployeeField("offerDate", val);
  }, [setEmployeeField]);

  // Confirmation date
  const [confirmationDate, setConfirmationDate] = useState<string | undefined>(
    state.data.employee.confirmationDate
  );

  const handleConfirmationDateChange = useCallback((val: string) => {
    setConfirmationDate(val);
    setEmployeeField("confirmationDate", val);
  }, [setEmployeeField]);

  // Approval entries management
  const [showAddApproval, setShowAddApproval] = useState(false);
  const [editingApproval, setEditingApproval] = useState<string | null>(null);

  const handleAddApproval = useCallback(() => {
    setShowAddApproval(true);
  }, []);

  const handleSaveApproval = useCallback((approval: any) => {
    const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists } };
    newExtras.lists.approvalRights = [
      ...(state.data.extras.lists.approvalRights || []),
      { ...approval, id: `approval-${Date.now()}` },
    ];
    setExtrasField(newExtras);
    setShowAddApproval(false);
  }, [setExtrasField, state.data.extras]);

  const handleRemoveApproval = useCallback((id: string) => {
    if (window.confirm("Remove this approval right?")) {
      const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists } };
      newExtras.lists.approvalRights = (
        state.data.extras.lists.approvalRights || []
      ).filter((a: any) => a.id !== id);
      setExtrasField(newExtras);
    }
  }, [setExtrasField]);

  // Live announcement
  useEffect(() => {
    const announce = () => {
      const targetStep = STEP_BY_ID.get(state.ui.activeStep);
      if (targetStep) {
        const sectionsDone = stepProgress[state.ui.activeStep]?.completedSections || 0;
        const totalSections = targetStep.sections.length;
        setLiveAnnouncement(
          `Step 6 of 6: Job & approval. ${sectionsDone} of ${totalSections} sections done.`
        );
      }
    };
    announce();
  }, [state.ui.activeStep, stepProgress]);

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#1a1f3d] font-sans">
      {/* Live region for screen readers */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Page Header */}
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-slate-700">
              Step 6 of 6: Job & approval
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Step 6 of {FORM_STEPS.length}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-medium text-slate-500">
              {stepProgress[6]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT: Vertical Rail (Desktop) */}
          <div className="hidden lg:block space-y-2">
            <VerticalRail
              steps={FORM_STEPS}
              activeStep={state.ui.activeStep}
              onSelectStep={(stepId) => setActiveStep(stepId)}
              stepProgress={stepProgress}
              sectionStates={sectionStates}
            />
          </div>

          {/* MIDDLE: Content Workspace */}
          <div className="lg:block flex-1 min-w-0 space-y-6">

            {/* Step 6 Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-xl font-bold text-[#252d55] mb-2">
                Job & approval
              </h2>
              <p className="text-sm text-slate-500">
                Employment terms, organizational placement, shift setup and approvals.
              </p>
            </div>

            {/* Employment Card (1 of 5) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">Employment</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Joining date
                  </label>
                  <DateField
                    label="Joining date"
                    placeholder="Select date"
                    value={state.data.employee.joiningDate}
                    onChange={(val) => setEmployeeField("joiningDate", val)}
                    minDate={new Date(1900, 0, 1)}
                    maxDate={today}
                    showRelativeHint
                    referenceDate={today}
                  />
                  <p className="mt-1 text-xs text-slate-500/80">
                    Relative hint: {computeRelativeDate(
                      state.data.employee.joiningDate,
                      today
                    )}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Employment type
                  </label>
                  <SegmentedChoice
                    options=["PERMANENT", "FIXED_TERM", "CONTRACT"]
                    selected={state.data.employee.employmentType || "PERMANENT"}
                    onChange={handleEmploymentTypeChange}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Status
                  </label>
                  <SegmentedChoice
                    options=["Active", "On leave", "Inactive"]
                    selected={state.data.employee.status || "Active"}
                    onChange={handleStatusChange}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Legal employer
                  </label>
                  <input
                    value={state.data.employee.legalEmployer || ""}
                    onChange={(e) =>
                      setEmployeeField("legalEmployer", e.target.value)
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "Legal employer name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-salte-600 mb-1">
                    Organisation type
                  </label>
                  <SegmentedChoice
                    options=["Government", "Government-owned", "Private", "Other"]
                    selected={state.data.employee.organisationType || "Private"}
                    onChange={(val) =>
                      setEmployeeField("organisationType", val as string)
                    }
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Offer letter and end of service */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Offer letter reference
                  </label>
                  <input
                    value={state.data.extras.offerLetter || ""}
                    onChange={(e) =>
                      setExtrasField("offerLetter", e.target.value)
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "REF-2026-089"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    End of service
                  </label>
                  <SegmentedChoice
                    options=["None", "End of service benefit", "Gratuity"]
                    selected={state.data.extras.endOfService || "None"}
                    onChange={handleEndOfServiceChange}
                    showRequired={false}
                  />
                </div>
              </div>
            </div>

            {/* Placement Card (2 of 5) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Placement
              </h3>
              <OrgUnitPicker
                value={state.data.employee.businessUnit || ""}
                onChange={(val) => {
                  setEmployeeField("businessUnit", val);
                  // When unit changes, suggest designation and reporting manager
                  setExtrasField("position", val);
                }}
                showRequired={false}
              />
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Designation
                  </label>
                  <EntityPicker
                    entityType="designation"
                    value={state.data.employee.designation || ""}
                    onChange={(val) => setEmployeeField("designation", val)}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Grade
                  </label>
                  <EntityPicker
                    entityType="grade"
                    value={state.data.employee.grade || ""}
                    onChange={(val) => setEmployeeField("grade", val)}
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Reporting manager suggestion */}
              <div className="mt-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-500 mb-2">Reporting manager</p>
                <div className="flex items-center gap-2">
                  <EntityPicker
                    entityType="manager"
                    value={state.data.employee.reportingManager || ""}
                    onChange={(val) => setEmployeeField("reportingManager", val)}
                    showRequired={false}
                  />
                  <span className="text-xs text-blue-600">
                    Suggested: Layla Hassan
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500/80">
                  Head of the chosen organisation unit
                </p>
              </div>
            </div>

            {/* Work Setup Card (3 of 5) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Work setup
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Work location
                  </label>
                  <Input
                    value={state.data.extras.workLocation || ""}
                    onChange={(e) => setExtrasField("workLocation", e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "Dubai HQ"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Site code
                  </label>
                  <Input
                    value={state.data.extras.siteCode || ""}
                    onChange={(e) => setExtrasField("siteCode", e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "DXB-01"
                  />
                </div>
              </div>

              {/* Work arrangement chips */}
              <div className="grid grid-cols-3 gap-2 mt-3">
                <SegmentedChoice
                  options=["On-site", "Hybrid", "Remote"]
                  selected={state.data.extras.workArrangement || "On-site"}
                  onChange={(val) => setExtrasField("workArrangement", val as string)}
                  showRequired={false}
                />
              </div>

              {/* Shift */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Shift
                  </label>
                  <SegmentedChoice
                    options=["General Shift", "Night Shift", "Rotating Shift"]
                    selected={state.data.extras.shift || "General Shift"}
                    onChange={(val) => setExtrasField("shift", val as string)}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Machine code
                  </label>
                  <Input
                    value={state.data.extras.machineCode || ""}
                    onChange={(e) => setExtrasField("machineCode", e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "MACH-001"
                  />
                </div>
              </div>

              {/* Overtime eligible switch */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <YesNoSwitch
                  checked={isOvertimeEligible !== false}
                  onCheckedChange={handleOvertimeEligibleChange}
                  size="sm"
                >
                  <span className="flex items-center gap-1">
                    <span>Overtime eligible</span>
                  </span>
                </YesNoSwitch>
              </div>

              {/* Overtime rate (revealed when eligible) */}
              {isOvertimeEligible && (
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      Overtime rate
                    </label>
                    <MoneyNumberField
                      label="AED/hour"
                      defaultValue={overtimeRate || ""}
                      onChange={handleOvertimeRateChange}
                      showRequired={false}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      Maximum hours/week
                    </label>
                    <Input
                      value={state.data.extras.maxOvertimeHours || ""}
                      onChange={(e) =>
                        setExtrasField("maxOvertimeHours", e.target.value)
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder "Max 50"
                    />
                  </div>
                </div>
              )}

              {/* Outsourced toggle */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <YesNoSwitch
                  checked={isOutsourced !== false}
                  onCheckedChange={handleOutsourcedChange}
                  size="sm"
                >
                  <span className="flex items-center gap-1">
                    <span>Outsourced</span>
                  </span>
                </YesNoSwitch>
              </div>

              {/* Vendor (revealed when outsourced) */}
              {isOutsourced && (
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      Vendor
                    </label>
                    <SearchableCombobox
                      options=["ABC Consulting", "XYZ Services", "Global HR", "Other"]
                      value={vendor || "Other"}
                      onChange={handleVendorChange}
                      showRequired={false}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      Portal access requested
                    </label>
                    <YesNoSwitch
                      checked={state.data.extras?.portalAccess === true}
                      onCheckedChange={() =>
                        setExtrasField("portalAccess", true)
                      }
                      size="sm"
                    />
                  </div>
                </div>
              )}

              {/* Attendance tracking */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <YesNoSwitch
                  checked={attendanceRequired !== false}
                  onCheckedChange={handleAttendanceChange}
                  size="sm"
                >
                  <span className="flex items-center gap-1">
                    <span>Attendance tracking</span>
                  </span>
                </YesNoSwitch>
              </div>
            </div>

            {/* Contract and Probation Card (4 of 5) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Contract and probation
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Contract end date
                  </label>
                  <Input
                    value={contractEndDate || ""}
                    onChange={handleContractEndDateChange}
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "Contract end date"
                    disabled={isOnProbation}
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={addSixMonths}
                      className="flex-1 px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 transition-colors"
                    >
                      +6 months
                    </button>
                    <button
                      type="button"
                      onClick={addOneYear}
                      className="ml-2 flex-1 px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 transition-colors"
                    >
                      +1 year
                    </button>
                    <button
                      type="button"
                      onClick={addTwoYears}
                      className="ml-2 flex-1 px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 transition-colors"
                    >
                      +2 years
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500/80">
                    Computed from joining date + probation months
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Probation
                  </label>
                  <YesNoSwitch
                    checked={isOnProbation !== false}
                    onCheckedChange={handleProbationChange}
                    size="sm"
                  >
                    <span className="flex items-center gap-1">
                      <span>On probation</span>
                    </span>
                  </YesNoSwitch>
                </div>
              </div>

              {/* Probation months */}
              {isOnProbation && (
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      Probation months
                    </label>
                    <Input
                      type="number"
                      value={probationMonths || ""}
                      onChange={(e) =>
                        handleProbationMonthsChange(
                          Number(e.target.value) || undefined
                        )
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      placeholder "3"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      Probation end date
                    </label>
                    {probationEndDate && (
                      <Input
                        value={probationEndDate}
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Offer and confirmation dates */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Offer date
                  </label>
                  <DateField
                    label="Offer date"
                    placeholder="Select date"
                    value={offerDate}
                    onChange={handleOfferDateChange}
                    minDate={new Date(1900, 0, 1)}
                    maxDate={today}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Confirmation date
                  </label>
                  <DateField
                    label="Confirmation date"
                    placeholder="Select date"
                    value={confirmationDate}
                    onChange={handleConfirmationDateChange}
                    minDate={new Date(1900, 0, 1)}
                    maxDate={today}
                  />
                </div>
              </div>
            </div>

            {/* Approval Rights Card (5 of 5) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Approval rights
              </h3>
              <p className="text-xs text-slate-500 mb-2">
                These are reference data and do not run live workflows.
              </p>

              {/* Add approval right */}
              {showAddApproval && (
                <div className="mt-2 p-2 border rounded bg-blue-50">
                  <p className="text-xs text-blue-700">Add approval right</p>
                  <select
                    className="w-full rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="applicationType1">Application Type 1</option>
                    <option value="applicationType2">Application Type 2</option>
                    <option value="applicationType3">Application Type 3</option>
                  </select>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddApproval(false)}
                      className="flex-1 px-2 py-1 rounded bg-white text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveApproval}
                      className="px-3 py-1 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              {/* Approval entries list */}
              {state.data.extras.lists.approvalRights?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-slate-500">Approval rights ({state.data.extras.lists.approvalRights.length})</p>
                  {state.data.extras.lists.approvalRights.map(
                    (approval: any, index: number) => (
                      <div
                        key={approval.id}
                        className="flex items-center gap-2 py-1 border-b border-slate-100 last:border-0"
                      >
                        <span className="text-sm font-medium text-slate-700">
                          {approval.applicationType || "—"}
                        </span>
                        <span className="text-xs text-slate-500">
                          {approval.approverRole || "—"}
                        </span>
                        <span className="text-xs text-slate-500">
                          Priority {approval.priority || "—"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveApproval(approval.id)}
                          className="ml-auto text-xs text-rose-500 hover:text-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Legacy default approval role */}
              <div className="mt-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-500">Legacy default approval role</p>
                <SegmentedChoice
                  options=["Default rights only", "Custom rights", "Manager approval"]
                  selected={state.data.extras?.legacyDefaultApprovalRole || "Default rights only"}
                  onChange={(val) =>
                    setExtrasField("legacyDefaultApprovalRole", val as string)
                  }
                  showRequired={false}
                />
              </div>
            </div>
          </div>

          {/* RIGHT: Summary Panel (Desktop >= 1280px) */}
          <div className="lg:block hidden xl:block shrink-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sticky top-64">
              <h3 className="text-lg font-bold text-[#1a1f3d] mb-4">
                Ready to create 6 of 9
              </h3>
              <p className="text-sm text-slate-500 mb-3">
                Required items for employee creation
              </p>

              {/* Employment summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Employment</p>
                <p className="text-sm font-medium text-slate-700">
                  {state.data.employee.employmentType || "—"} · {state.data.employee.status || "—"}
                </p>
              </div>

              {/* Placement summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Placement</p>
                <p className="text-sm font-medium text-slate-700">
                  {state.data.employee.businessUnit || "—"} · {state.data.employee.designation || "—"}
                </p>
              </div>

              {/* Work setup summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Work setup</p>
                <p className="text-sm font-medium text-slate-700">
                  {state.data.extras.workArrangement || "—"} · OT: {${
                    isOvertimeEligible ? "Yes" : "No"
                  }}
                </p>
              </div>

              {/* Contract summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Contract</p>
                <p className="text-sm font-medium text-slate-700">
                  {contractEndDate || "—"} · Probation: {isOnProbation ? "Yes" : "No"}
                </p>
              </div>

              {/* Approval summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Approval rights</p>
                <p className="text-sm font-medium text-slate-700">
                  {state.data.extras.lists.approvalRights?.length || 0} entries
                </p>
              </div>

              {/* Progress */}
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-500">Progress</p>
                <p className="text-sm font-bold text-blue-700">
                  {stepProgress[6]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} sections
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Sticky Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row justify-between items-start gap-3">
          <button
            type="button"
            onClick={() => router.push("/app/employees")}
            className="flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-slate-50 text-slate-600 font-medium hover:bg-slate-100 transition-colors"
          >
            Back to employees
          </button>

          {/* Skip for now */}
          <button
            type="button"
            onClick={() => setActiveStep(5)}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition-colors"
          >
            Skip for now
          </button>

          <button
            type="button"
            onClick={() => router.push("/app/employees/" + state.data.employee.employeeId + "/overview")}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-[#252d55] text-white font-medium hover:bg-[#1a1e38] transition-colors"
          >
            Create employee →
          </button>
        </div>
      </footer>
    </div>
  );
}

/** Helper: compute relative date string */
function computeRelativeDate(dateString: string, reference: Date): string {
  const date = new Date(dateString);
  const diffMs = reference.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 0) return `in ${diffDays} days`;
  if (diffDays > -7) return `${Math.abs(diffDays)} days ago`;
  if (diffDays > -30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  const months = Math.floor(diffDays / 30);
  return `${months} ${months === 1 ? "month" : "months"} ago`;
}