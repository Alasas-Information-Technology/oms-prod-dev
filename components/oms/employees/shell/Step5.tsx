"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  AlertCircle,
  CheckCircle,
  FileText,
  Calendar,
  Mail,
  Plane,
  Truck,
  Home,
  CreditCard,
  Leaf,
  Building,
} from "lucide-react";
import { cn } from "@/components/ui/utils";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { SegmentedChoice } from "@/components/oms/employees/form-kit/SegmentedChoice";
import { ChipGroup } from "@/components/oms/employees/form-kit/ChipGroup";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";
import { SearchableCombobox } from "@/components/oms/employees/form-kit/SearchableCombobox";
import { MoneyNumberField } from "@/components/oms/employees/form-kit/MoneyNumberField";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit/AutoGrowTextarea";
import { DateRangeField } from "@/components/oms/employees/form-kit/DateRangeField";
import { MonthYearField } from "@/components/oms/employees/form-kit/MonthYearField";

export interface Step5Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, string>;
  stepProgress: Record<number, any>;
}

export function Step5({ state, sectionStates, stepProgress }: Step5Props) {
  const activeStepDef = STEP_BY_ID.get(state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 5) return null;

  const router = useRouter();
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  // Benefits quick-add chips
  const [benefitsSelected, setBenefitsSelected] = useState<string[]>([]);
  const handleBenefitToggle = useCallback((value: string) => {
    setBenefitsSelected((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }, []);

  // Beneficiary from family
  const [showBeneficiaryForm, setShowBeneficiaryForm] = useState(false);
  const [editingBeneficiary, setEditingBeneficiary] = useState<string | null>(null);
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [beneficiaryRelation, setBeneficiaryRelation] = useState("Spouse");
  const [beneficiaryPercentage, setBeneficiaryPercentage] = useState("100");

  const addBeneficiary = useCallback(() => {
    setShowBeneficiaryForm(true);
  }, []);

  const saveBeneficiary = useCallback(() => {
    if (!beneficiaryName) return;
    const newBeneficiary = {
      id: `beneficiary-${Date.now()}`,
      name: beneficiaryName,
      relation: beneficiaryRelation,
      percentage: Number(beneficiaryPercentage),
    };
    // Add to extras.lists.beneficiaries
    const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists, beneficiaries: [...(state.data.extras.lists.beneficiaries || []), newBeneficiary] } };
    setExtrasField(newExtras);
    setShowBeneficiaryForm(false);
    setLiveAnnouncement(`Added ${beneficiaryName} as beneficiary`);
  }, [setExtrasField, state.data.extras, beneficiaryName, beneficiaryPercentage]);

  // Air ticket
  const [showAirTicket, setShowAirTicket] = useState(false);
  const [ticketClass, setTicketClass] = useState("Economy");
  const [ticketDestination, setTicketDestination] = useState("");
  const [ticketDate, setTicketDate] = useState<string | undefined>();

  const addAirTicket = useCallback(() => {
    setShowAirTicket(true);
  }, []);

  const saveAirTicket = useCallback(() => {
    if (!ticketDestination) return;
    const newTicket = {
      id: `air-ticket-${Date.now()}`,
      destination: ticketDestination,
      class: ticketClass,
      date: ticketDate,
    };
    const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists, airTickets: [...(state.data.extras.lists.airTickets || []), newTicket] } };
    setExtrasField(newExtras);
    setShowAirTicket(false);
    setLiveAnnouncement(`Added air ticket to ${ticketDestination}`);
  }, [setExtrasField, ticketDestination, ticketClass]);

  // Tenancy
  const [tenancyType, setTenancyType] = useState<string | undefined>(
    state.data.extras.tenancyType
  );
  const [tenancyNone, setTenancyNone] = useState<
    boolean | undefined
  >(state.data.extras.tenancyType === "NONE");

  const handleTenancyTypeChange = useCallback((val: string) => {
    setTenancyType(val);
    setExtrasField("tenancyType", val);
  }, [setExtrasField]);

  const handleTenancyNoneToggle = useCallback(() => {
    setTenancyNone((prev) => {
      const next = !prev;
      setExtrasField("tenancyType", next ? "NONE" : undefined);
      return next;
    });
  }, [setExtrasField]);

  // Assets - vehicle
  const [vehicle, setVehicle] = useState<string | undefined>(
    state.data.extras.vehicle
  );
  const [licensePlate, setLicensePlate] = useState<string | undefined>(
    state.data.extras.licensePlate
  );
  const [vehicleTags, setVehicleTags] = useState<string[]>(
    (state.data.extras.vehicleTags || [] as string[]).filter(Boolean)
  );

  const addVehicleTag = useCallback((tag: string) => {
    setVehicleTags((prev) => [...new Set([...prev, tag])]);
  }, []);

  const removeVehicleTag = useCallback((tag: string) => {
    setVehicleTags((prev) => prev.filter((t) => t !== tag));
  }, []);

  // Range picker with presets
  const [rangeStart, setRangeStart] = useState<string | undefined>(
    state.data.extras.rangeStart
  );
  const [rangeEnd, setRangeEnd] = useState<string | undefined>(
    state.data.extras.rangeEnd
  );

  const presetRanges = [
    { label: "Last 30 days", start: "-30d", end: "today" },
    { label: "This month", start: "1st of month", end: "last day of month" },
    { label: "Last 90 days", start: "-90d", end: "today" },
    { label: "This year", start: "1st of year", end: "last day of year" },
  ];

  const handleRangePreset = useCallback((preset: { label: string; start: string; end: string }) => {
    setRangeStart(preset.start);
    setRangeEnd(preset.end);
    setExtrasField("rangeStart", preset.start);
    setExtrasField("rangeEnd", preset.end);
  }, [setExtrasField]);

  // Full name preview
  const fullName = `${state.data.employee.title || ""} ${state.data.employee.firstName || ""} ${
    state.data.employee.middleName || ""
  } ${state.data.employee.lastName || ""}`.trim();

  // Live announcement
  useEffect(() => {
    const announce = () => {
      const targetStep = STEP_BY_ID.get(state.ui.activeStep);
      if (targetStep) {
        const sectionsDone = stepProgress[state.ui.activeStep]?.completedSections || 0;
        const totalSections = targetStep.sections.length;
        setLiveAnnouncement(
          `Step 5 of 6: Benefits. ${sectionsDone} of ${totalSections} sections done.`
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
              Step 5 of 6: Benefits
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Step 5 of {FORM_STEPS.length}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-medium text-slate-500">
              {stepProgress[5]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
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
          <div className="lg:flex-1 min-w-0 space-y-6">

            {/* Step 5 Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-xl font-bold text-[#252d55] mb-2">
                Benefits & tenancy
              </h2>
              <p className="text-sm text-slate-500">
                Employee benefits, tenancy arrangements and asset holdings.
              </p>
            </div>

            {/* Benefits Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Benefits
              </h3>

              {/* Quick-add chips */}
              <div className="grid grid-cols-4 gap-1 mb-4">
                <SegmentedChoice
                  options={["Health", "Dental", "Vision", "Life", "Travel"]}
                  selected={benefitsSelected.includes("Health") ? "Health" : ""}
                  onChange={(val) => handleBenefitToggle(val as "Health" | "Dental" | "Vision" | "Life" | "Travel")}
                  showRequired={false}
                  multiple
                />
                <SegmentedChoice
                  options={["Health", "Dental", "Vision", "Life", "Travel"]}
                  selected={benefitsSelected.includes("Dental") ? "Dental" : ""}
                  onChange={(val) => handleBenefitToggle(val as "Health" | "Dental" | "Vision" | "Life" | "Travel")}
                  showRequired={false}
                  multiple
                />
                <SegmentedChoice
                  options={["Health", "Dental", "Vision", "Life", "Travel"]}
                  selected={benefitsSelected.includes("Vision") ? "Vision" : ""}
                  onChange={(val) => handleBenefitToggle(val as "Health" | "Dental" | "Vision" | "Life" | "Travel")}
                  showRequired={false}
                  multiple
                />
                <SegmentedChoice
                  options={["Health", "Dental", "Vision", "Life", "Travel"]}
                  selected={benefitsSelected.includes("Life") ? "Life" : ""}
                  onChange={(val) => handleBenefitToggle(val as "Health" | "Dental" | "Vision" | "Life" | "Travel")}
                  showRequired={false}
                  multiple
                />
                <SegmentedChoice
                  options={["Health", "Dental", "Vision", "Life", "Travel"]}
                  selected={benefitsSelected.includes("Travel") ? "Travel" : ""}
                  onChange={(val) => handleBenefitToggle(val as "Health" | "Dental" | "Vision" | "Life" | "Travel")}
                  showRequired={false}
                  multiple
                />
              </div>

              {/* Add benefit manually */}
              <div className="mt-3">
                <button
                  type="button"
                  onClick={addBenefit}
                  className="w-full px-3 py-2 rounded-lg bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition-colors text-sm"
                >
                  Add benefit manually
                </button>
              </div>

              {/* Beneficiary from family */}
              <div className="mt-4 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-500 mb-2">Beneficiaries</p>
                <button
                  type="button"
                  onClick={addBeneficiary}
                  className="w-full px-3 py-2 rounded-lg bg-white text-slate-600 hover:bg-slate-50 transition-colors text-sm flex items-center justify-center gap-2"
                >
                  <plus className="h-4 w-4" />
                  <span>Add beneficiary from family</span>
                </button>
              </div>

              {showBeneficiaryForm && (
                <div className="mt-2 p-2 border rounded bg-blue-50">
                  <p className="text-xs text-blue-700">Add beneficiary</p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <input
                      type="text"
                      value={beneficiaryName}
                      onChange={(e) => setBeneficiaryName(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Beneficiary name"
                    />
                    <SearchableCombobox
                      options={["Spouse", "Child", "Parent", "Sibling", "Other"]}
                      value={beneficiaryRelation}
                      onChange={(val) => setBeneficiaryRelation(val)}
                      showRequired={false}
                    />
                    <input
                      type="number"
                      value={beneficiaryPercentage}
                      onChange={(e) => setBeneficiaryPercentage(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      max="100"
                      placeholder="Percentage"
                    />
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={saveBeneficiary}
                        className="flex-1 px-2 py-1 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBeneficiaryForm(false)}
                        className="px-2 py-1 rounded bg-white text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Existing beneficiaries */}
              {state.data.extras.lists.beneficiaries?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-slate-500">Beneficiaries ({state.data.extras.lists.beneficiaries.length})</p>
                  {state.data.extras.lists.beneficiaries.map(
                    (b: any, index: number) => (
                      <div
                        key={b.id}
                        className="flex items-center gap-2 py-1 border-b border-slate-100 last:border-0"
                      >
                        <span className="text-sm font-medium text-slate-700">
                          {b.name} ({b.relation})
                        </span>
                        <span className="text-xs text-slate-500">
                          {b.percentage}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingBeneficiary(b.id)}
                          className="ml-auto text-xs text-blue-500 hover:text-blue-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExtrasField({
                              ...state.data.extras,
                              lists: {
                                ...state.data.extras.lists,
                                beneficiaries:
                                  (state.data.extras.lists.beneficiaries || []).filter(
                                    (bb: any) => bb.id !== b.id
                                  ),
                              },
                            })
                          }
                          className="ml-1 text-xs text-rose-500 hover:text-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Air ticket reveal */}
              {showAirTicket && (
                <div className="mt-3 p-2 border rounded bg-blue-50">
                  <p className="text-xs text-blue-700">Add air ticket</p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <SearchableCombobox
                      options={["Dubai", "Abu Dhabi", "Al Ain", "Other"]}
                      value={ticketDestination}
                      onChange={(val) => setTicketDestination(val)}
                      showRequired={false}
                    />
                    <SegmentedChoice
                      options={["Economy", "Business", "First"]}
                      selected={ticketClass}
                      onChange={(val) => setTicketClass(val as "Economy" | "Business" | "First")}
                      showRequired={false}
                    />
                    <DateField
                      label="Travel date"
                      placeholder="Select date"
                      value={ticketDate}
                      onChange={(val) => setTicketDate(val)}
                      minDate={new Date()}
                    />
                    <button
                      type="button"
                      onClick={saveAirTicket}
                      className="self-center px-4 py-1.5 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 transition-colors text-sm"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              {/* Existing air tickets */}
              {state.data.extras.lists.airTickets?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-slate-500">Air tickets ({state.data.extras.lists.airTickets.length})</p>
                  {state.data.extras.lists.airTickets.map(
                    (t: any, index: number) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-2 py-1 border-b border-slate-100 last:border-0"
                      >
                        <span className="text-sm font-medium text-slate-700">
                          {t.destination} · {t.class}
                        </span>
                        <span className="text-xs text-slate-500">
                          {t.date || "—"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExtrasField({
                              ...state.data.extras,
                              lists: {
                                ...state.data.extras.lists,
                                airTickets:
                                  (state.data.extras.lists.airTickets || []).filter(
                                    (aa: any) => aa.id !== t.id
                                  ),
                              },
                            })
                          }
                          className="ml-auto text-xs text-rose-500 hover:text-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Preset chips for quick add */}
              <div className="mt-3 grid grid-cols-3 gap-1">
                <SegmentedChoice
                  options={["Health insurance", "Dental plan", "Vision care", "Life insurance", "Travel allowance"]}
                  selected={benefitsSelected.includes("Health insurance") ? "Health insurance" : ""}
                  onChange={(val) => handleBenefitToggle(val as "Health insurance" | "Dental plan" | "Vision care" | "Life insurance" | "Travel allowance")}
                  showRequired={false}
                  multiple
                />
              </div>
            </div>

            {/* Tenancy Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Tenancy
              </h3>

              {/* None option */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <YesNoSwitch
                  checked={tenancyNone !== false}
                  onCheckedChange={handleTenancyNoneToggle}
                  size="sm"
                >
                  <span className="flex items-center gap-1">
                    <span>Tenancy is NONE</span>
                  </span>
                </YesNoSwitch>
              </div>

              {/* Tenancy type (revealed when not None) */}
              {!tenancyNone && tenancyType && (
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <SearchableCombobox
                    options={["Villa", "Apartment", "Townhouse", "Compound housing"]}
                    value={tenancyType}
                    onChange={handleTenancyTypeChange}
                    showRequired={false}
                  />
                  <MoneyNumberField
                    label="Annual rent (AED)"
                    defaultValue={state.data.extras.annualRent || ""}
                    onChange={(val) => setExtrasField("annualRent", val)}
                    showRequired={false}
                  />
                </div>
              )}

              {/* When tenancy is None, show explanation */}
              {tenancyNone && (
                <p className="mt-2 text-xs text-slate-500/80">
                  Tenancy not applicable - employee provides own accommodation
                </p>
              )}
            </div>

            {/* Assets Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Assets
              </h3>

              {/* Vehicle */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <SearchableCombobox
                  options={["Sedan", "SUV", "Truck", "Van", "Motorcycle"]}
                  value={vehicle || "Sedan"}
                  onChange={(val) => setVehicle(val)}
                  showRequired={false}
                />
                <input
                  value={licensePlate || ""}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="License plate"
                />
              </div>

              {/* Tags */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                <SearchableCombobox
                  options={["Personal", "Company", "Pool", "Export"]}
                  value={vehicleTags.includes("Personal") ? "Personal" : ""}
                  onChange={(val) => addVehicleTag(val as string)}
                  showRequired={false}
                  multiple
                />
                <button
                  type="button"
                  onClick={() => addVehicleTag("Company")}
                  className="flex-1 px-2 py-1 rounded border border-slate-300 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Company
                </button>
                <button
                  type="button"
                  onClick={() => addVehicleTag("Pool")}
                  className="ml-1 flex-1 px-2 py-1 rounded border border-slate-300 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Pool
                </button>
              </div>

              {/* Existing tags */}
              {vehicleTags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {vehicleTags.map((tag: string) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-xs font-medium text-slate-600 bg-slate-50"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeVehicleTag(tag)}
                        className="ml-1 text-xs text-rose-500 hover:text-rose-700"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Accommodation */}
              <div className="mt-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-500">Accommodation provided</p>
                <SegmentedChoice
                  options={["Provided", "Allowance", "None"]}
                  selected={state.data.extras.accommodationType || "Provided"}
                  onChange={(val) => setExtrasField("accommodationType", val as string)}
                  showRequired={false}
                />
              </div>
            </div>

            {/* RIGHT: Summary Panel (Desktop >= 1280px) */}
            <div className="lg:block hidden xl:block shrink-0">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sticky top-64">
                <h3 className="text-lg font-bold text-[#1a1f3d] mb-4">
                  Benefits summary
                </h3>
                <p className="text-sm text-slate-500 mb-3">
                  Employee benefits and tenancy arrangements
                </p>

                {/* Benefits summary */}
                <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                  <p className="text-xs text-slate-600">Benefits selected</p>
                  <p className="text-sm font-medium text-slate-700">
                    {benefitsSelected.length > 0
                      ? benefitsSelected.join(", ")
                      : "None selected"}
                  </p>
                </div>

                {/* Beneficiaries summary */}
                {state.data.extras.lists.beneficiaries?.length > 0 && (
                  <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                    <p className="text-xs text-slate-600">Beneficiaries</p>
                    <p className="text-sm font-medium text-slate-700">
                      {state.data.extras.lists.beneficiaries.length} entries
                    </p>
                  </div>
                )}

                {/* Air tickets summary */}
                {state.data.extras.lists.airTickets?.length > 0 && (
                  <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                    <p className="text-xs text-slate-600">Air tickets</p>
                    <p className="text-sm font-medium text-slate-700">
                      {state.data.extras.lists.airTickets.length} tickets
                    </p>
                  </div>
                )}

                {/* Tenancy summary */}
                <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                  <p className="text-xs text-slate-600">Tenancy</p>
                  <p className="text-sm font-medium text-slate-700">
                    {tenancyNone ? "NONE" : tenancyType || "—"}
                  </p>
                </div>

                {/* Assets summary */}
                <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                  <p className="text-xs text-slate-600">Assets</p>
                  <p className="text-sm font-medium text-slate-700">
                    Vehicle: {vehicle || "—"} · Tags: {vehicleTags.length} ·
                    Accommodation: {state.data.extras.accommodationType || "—"}
                  </p>
                </div>

                {/* Progress */}
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500">Progress</p>
                  <p className="text-sm font-bold text-blue-700">
                    {stepProgress[5]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} sections
                  </p>
                </div>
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

          <button
            type="button"
            onClick={() => setActiveStep(4)}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition-colors"
          >
            Skip for now
          </button>

          <button
            type="button"
            onClick={() => router.push("/app/employees/") + state.data.employee.employeeId + "/overview"}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-[#252d55] text-white font-medium hover:bg-[#1a1e38] transition-colors"
          >
            Create employee →
          </button>
        </div>
      </footer>
    </div>
  );
}