"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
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
} from "lucide-react";
import { cn } from "@/components/ui/utils";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { EntryList } from "@/components/oms/employees/form-kit/entry/EntryList";
import { SearchableCombobox } from "@/components/oms/employees/form-kit/SearchableCombobox";
import { CountryBox } from "@/components/oms/employees/form-kit/CountryBox";
import { PhoneField } from "@/components/oms/employees/form-kit/PhoneField";
import { DateField } from "@/components/oms/employees/form-kit/DateField";
import { SegmentedChoice } from "@/components/oms/employees/form-kit/SegmentedChoice";
import { ChipGroup } from "@/components/oms/employees/form-kit/ChipGroup";
import { YesNoSwitch } from "@/components/oms/employees/form-kit/YesNoSwitch";
import { MoneyNumberField } from "@/components/oms/employees/form-kit/MoneyNumberField";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit/AutoGrowTextarea";
import { SectionCardPlaceholder } from "./SectionCardPlaceholder";

export interface Step1Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, string>;
  stepProgress: Record<number, any>;
}

export function Step1({ state, sectionStates, stepProgress }: Step1Props) {
  const activeStepDef = STEP_BY_ID.get(state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 1) return null;

  const router = useRouter();
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  // Employee number availability check timeout
  const [isChecking, setIsChecking] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState<string | null>(null);
  const numberTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced availability check
  const checkAvailability = useCallback((employeeId: string) => {
    // Clear any existing timeout
    if (numberTimeoutRef.current) {
      clearTimeout(numberTimeoutRef.current);
    }

    setIsChecking(true);
    setAvailabilityMessage(null);

    numberTimeoutRef.current = setTimeout(async () => {
      try {
        // Simulate API call - in production this would check with backend
        // For now, mark as free after a short delay
        setAvailabilityMessage("EMP-2026-004 is free");
      } catch (error) {
        setAvailabilityMessage("Could not check availability");
      } finally {
        setIsChecking(false);
      }
    }, 500);
  }, []);

  // Auto-check when employee number changes
  useEffect(() => {
    if (state.data.employee.employeeId) {
      checkAvailability(state.data.employee.employeeId);
    }
  }, [state.data.employee.employeeId, checkAvailability]);

  // Compute full name preview
  const fullName = `${state.data.employee.title || ""} ${state.data.employee.firstName || ""} ${
    state.data.employee.middleName || ""
  } ${state.data.employee.lastName || ""}`.trim();

  // Age badge computation
  const dob = state.data.employee.dateOfBirth
    ? new Date(state.data.employee.dateOfBirth)
    : null;
  const today = new Date();
  let ageBadge = null;
  let ageWarning = null;

  if (dob) {
    const age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    const adjustedAge =
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < dob.getDate())
        ? age - 1
        : age;

    ageBadge = (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-blue-50 text-blue-700 text-xs font-medium">
        {adjustedAge} years
      </span>
    );

    // Warning if under minimum working age (18)
    if (adjustedAge < 18) {
      ageWarning = (
        <p className="mt-1 text-xs text-rose-600">
          Warning: Minimum working age is 18 years
        </p>
      );
    }
  }

  // Handle employee number change
  const handleEmployeeNumberChange = useCallback((id: string) => {
    // Check availability
    checkAvailability(id);
  }, [checkAvailability]);

  // Toggle none flag for languages
  const toggleLanguageNone = useCallback(() => {
    toggleNoneFlag("languages");
    setLiveAnnouncement("Language section marked as not applicable");
  }, [toggleNoneFlag]);

  // Handle contact address change
  const handlePresentAddressChange = useCallback((values: any) => {
    setExtrasField("presentAddress", values);
  }, [setExtrasField]);

  // Handle permanent address same-as-present toggle
  const [isPermanentSame, setIsPermanentSame] = useState<boolean | undefined>(
    state.data.extras?.presentAddress?.sameAsPresent
  );

  const togglePermanentSame = useCallback(() => {
    setIsPermanentSame((prev) => {
      const next = !prev;
      setExtrasField("presentAddress", {
        ...state.data.extras.presentAddress,
        sameAsPresent: next,
      });
      return next;
    });
  }, [setExtrasField]);

  // Emergency contacts management
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [editingEmergency, setEditingEmergency] = useState<string | null>(null);

  const handleAddEmergency = useCallback(() => {
    setShowEmergencyForm(true);
  }, []);

  const handleSaveEmergency = useCallback((entry: any) => {
    const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists } };
    newExtras.lists.emergencyContacts = [
      ...(state.data.extras.lists.emergencyContacts || []),
      { ...entry, id: `emergency-${Date.now()}` },
    ];
    setExtrasField(newExtras);
    setShowEmergencyForm(false);
  }, [setExtrasField, state.data.extras]);

  const handleRemoveEmergency = useCallback((id: string) => {
    if (window.confirm("Remove this emergency contact?")) {
      const newExtras = { ...state.data.extras, lists: { ...state.data.extras.lists } };
      newExtras.lists.emergencyContacts = (
        state.data.extras.lists.emergencyContacts || []
      ).filter((e: any) => e.id !== id);
      setExtrasField(newExtras);
    }
  }, [setExtrasField]);

  // Language chips state
  const [languageR, setLanguageR] = useState(false);
  const [languageW, setLanguageW] = useState(false);
  const [languageS, setLanguageS] = useState(false);

  const toggleLanguageRead = useCallback(() => setLanguageR((v) => !v));
  const toggleLanguageWrite = useCallback(() => setLanguageW((v) => !v));
  const toggleLanguageSpeak = useCallback(() => setLanguageS((v) => !v));

  // More details expanded state
  const [moreDetailsExpanded, setMoreDetailsExpanded] = useState(false);

  const handleSectionSelect = useCallback(
    (sectionId: string) => {
      setActiveSection(sectionId);
    },
    [setActiveSection]
  );

  // Live announcement
  useEffect(() => {
    const announce = () => {
      const targetStep = STEP_BY_ID.get(state.ui.activeStep);
      if (targetStep) {
        const sectionsDone = (stepProgress[state.ui.activeStep]?.completedSections || 0);
        const totalSections = targetStep.sections.length;
        setLiveAnnouncement(
          `Step 1 of 6: Identity & contact. ${sectionsDone} of ${totalSections} sections done.`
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
              Step 1 of 6: Identity & contact
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Step 1 of {FORM_STEPS.length}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-medium text-slate-500">
              {stepProgress[1]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} done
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
              onSelectStep={(stepId) => {
                setActiveStep(stepId);
                checkAvailability(
                  state.data.employee.employeeId || ""
                );
              }}
              stepProgress={stepProgress}
              sectionStates={sectionStates}
            />
          </div>

          {/* MIDDLE: Content Workspace */}
          <div className="lg:block flex-1 min-w-0 space-y-6">

            {/* Step 1 Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-xl font-bold text-[#252d55] mb-2">
                Identity & contact
              </h2>
              <p className="text-sm text-slate-500">
                Who they are and how to reach them.
              </p>
            </div>

            {/* Identity Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                {/* Photo drop zone */}
                <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer hover:border-slate-400 transition-colors">
                  <Image
                    className="h-24 w-24 object-cover rounded-md"
                    src={state.data.employee.profilePhoto || "/placeholder-employee.svg"}
                    alt="Profile photo"
                  />
                  <p className="mt-1 text-xs text-slate-500 text-center">Add photo</p>
                </div>

                {/* Name inputs */}
                <div className="space-y-3">
                  {/* Title chips */}
                  <div className="flex gap-1">
                    <ChipGroup
                      options={["Mr", "Mrs", "Ms", "Dr"]}
                      selected={state.data.employee.title || "Mr"}
                      onChange={(val) =>
                        setEmployeeField("title", val as string)
                      }
                      showRequired={false}
                    />
                  </div>

                  {/* Name fields side by side */}
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-600 mb-1">
                        First name
                      </label>
                      <input
                        value={state.data.employee.firstName || ""}
                        onChange={(e) =>
                          setEmployeeField("firstName", e.target.value)
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="John"
                        disabled={state.ui.lockedSections?.identity}
                        aria-describedby="firstName-help"
                      />
                      <p className="mt-1 text-xs text-slate-500" id="firstName-help">
                        Required for creation
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-600 mb-1">
                        Last name
                      </label>
                      <input
                        value={state.data.employee.lastName || ""}
                        onChange={(e) =>
                          setEmployeeField("lastName", e.target.value)
                        }
                        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Doe"
                        disabled={state.ui.lockedSections?.identity}
                        aria-describedby="lastName-help"
                      />
                      <p className="mt-1 text-xs text-slate-500" id="lastName-help">
                        Required for creation
                      </p>
                    </div>
                  </div>

                  {/* Employee number with availability check */}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-600 mb-1">
                        Employee number
                      </label>
                      <div className="relative">
                        <input
                          value={state.data.employee.employeeId || ""}
                          onChange={(e) =>
                            setEmployeeField("employeeId", e.target.value || "")
                          }
                          className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="EMP-2026-001"
                          disabled={state.ui.lockedSections?.identity}
                        />
                        {isChecking && (
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                            <span className="animate-spin h-3.5 w-3.5 text-slate-400" />
                            <span className="text-xs text-slate-500">Checking...</span>
                          </div>
                        )}
                        {!isChecking && availabilityMessage && (
                          <div className="absolute right-2 top--full mt-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium">
                            {availabilityMessage}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Availability status */}
                    {!isChecking && availabilityMessage && (
                      <p className="col-span-2 text-xs text-blue-600 mt-1">
                        {availabilityMessage}
                      </p>
                    )}
                  </div>

                  {/* Full name preview */}
                  <div className="mt-3 p-3 bg-slate-50 rounded border border-slate-200">
                    <p className="text-sm font-medium text-slate-700">
                      <strong>Full name preview:</strong> {fullName || "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Age badge and DOB */}
              <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <DateField
                  label="Date of birth"
                  placeholder="Select date"
                  value={state.data.employee.dateOfBirth}
                  onChange={(val) => setEmployeeField("dateOfBirth", val)}
                  minDate={new Date(1900, 0, 1)}
                  maxDate={today}
                  showRelativeHint
                  referenceDate={today}
                />
                {ageBadge}
                {ageWarning}
              </div>

              {/* Personal details grid */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Gender
                  </label>
                  <SegmentedChoice
                    options={["Male", "Female", "Other"]}
                    selected={state.data.extras.gender || "Male"}
                    onChange={(val) => setExtrasField("gender", val as string)}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Nationality
                  </label>
                  <CountryBox
                    value={state.data.extras.nationality || "United Arab Emirates"}
                    onChange={(val) => setExtrasField("nationality", val)}
                    showUAEFirst
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Marital status and blood group */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Marital status
                  </label>
                  <ChipGroup
                    options={["Single", "Married", "Divorced", "Widowed", "Separated"]}
                    selected={state.data.extras.maritalStatus || "Single"}
                    onChange={(val) =>
                      setExtrasField("maritalStatus", val as string)
                    }
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Blood group
                  </label>
                  <ChipGroup
                    options=["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
                    selected={state.data.extras.bloodGroup || ""}
                    onChange={(val) =>
                      setExtrasField("bloodGroup", val as string)
                    }
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Height and weight */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Height
                  </label>
                  <MoneyNumberField
                    label="Height"
                    helperText="cm"
                    defaultValue={state.data.extras.height || ""}
                    onChange={(val) => setExtrasField("height", val)}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Weight
                  </label>
                  <MoneyNumberField
                    label="Weight"
                    helperText="kg"
                    defaultValue={state.data.extras.weight || ""}
                    onChange={(val) => setExtrasField("weight", val)}
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Religion and mother tongue */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Religion
                  </label>
                  <AutoGrowTextarea
                    label="Religion"
                    helperText="e.g. Islam, Christianity, Hinduism"
                    defaultValue={state.data.extras.religion || ""}
                    onChange={(val) => setExtrasField("religion", val)}
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Mother tongue
                  </label>
                  <SearchableCombobox
                    options={["Arabic", "English", "Hindi", "Urdu", "Malayalam", "Tamil", "Telugu", "Spanish", "French", "Other"]}
                    value={state.data.extras.motherTongue || "English"}
                    onChange={(val) => setExtrasField("motherTongue", val)}
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Place of birth */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-600 mb-1">
                  Place of birth
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <CountryBox
                    value={state.data.extras.placeOfBirth || ""}
                    onChange={(val) => setExtrasField("placeOfBirth", val)}
                    showRequired={false}
                  />
                  <input
                    value={state.data.extras.cityOfBirth || ""}
                    onChange={(e) =>
                      setExtrasField("cityOfBirth", e.target.value)
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="City"
                    disabled={state.ui.lockedSections?.personal}
                  />
                </div>
              </div>
            </div>

            {/* Contact Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">Contact information</h3>

              {/* Work and personal email */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Work email
                  </label>
                  <input
                    value={state.data.extras.workEmail || ""}
                    onChange={(e) =>
                      setExtrasField("workEmail", e.target.value)
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "work@example.com"
                    aria-describedby="workEmail-help"
                  />
                  <p className="mt-1 text-xs text-slate-500" id="workEmail-help">
                    Format: name@company.com
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Personal email
                  </label>
                  <input
                    value={state.data.extras.personalEmail || ""}
                    onChange={(e) =>
                      setExtrasField("personalEmail", e.target.value)
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "personal@example.com"
                  />
                </div>
              </div>

              {/* Address section with "Same as permanent" switch */}
              <div className="mt-4 p-3 border-l-2 border-blue-500 bg-blue-50 rounded-tl rounded-bl">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium text-blue-700">
                    Present address
                  </h4>
                  <YesNoSwitch
                    checked={isPermanentSame !== false}
                    onCheckedChange={togglePermanentSame}
                    size="sm"
                  >
                    <span className="flex items-center gap-1">
                      <span>Permanent address is the same</span>
                    </span>
                  </YesNoSwitch>
                </div>
                {isPermanentSame !== false && (
                  <p className="text-xs text-blue-500/80">
                    Permanent address fields are read-only and synced with present address
                  </p>
                )}
              </div>

              {/* Present address fields */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Street/Building
                  </label>
                  <input
                    value={state.data.extras.presentAddress?.street || ""}
                    onChange={(e) =>
                      setExtrasField("presentAddress", {
                        ...state.data.extras.presentAddress,
                        street: e.target.value,
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "Street, building, floor"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Postal code
                  </label>
                  <input
                    value={state.data.extras.presentAddress?.postalCode || ""}
                    onChange={(e) =>
                      setExtrasField("presentAddress", {
                        ...state.data.extras.presentAddress,
                        postalCode: e.target.value,
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "Postal code"
                  />
                </div>
              </div>

              {/* City and Country */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    City
                  </label>
                  <input
                    value={state.data.extras.presentAddress?.city || ""}
                    onChange={(e) =>
                      setExtrasField("presentAddress", {
                        ...state.data.extras.presentAddress,
                        city: e.target.value,
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder "Dubai"
                  />
                  <CountryBox
                    value={state.data.extras.presentAddress?.country || "United Arab Emirates"}
                    onChange={(val) =>
                      setExtrasField("presentAddress", {
                        ...state.data.extras.presentAddress,
                        country: val,
                      })
                    }
                    showUAEFirst
                    showRequired={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Mobile
                  </label>
                  <PhoneField
                    value={state.data.extras.presentAddress?.mobile || ""}
                    onChange={(val) =>
                      setExtrasField("presentAddress", {
                        ...state.data.extras.presentAddress,
                        mobile: val,
                      })
                    }
                    showRequired={false}
                  />
                </div>
              </div>

              {/* Emergency contacts */}
              <div className="mt-4">
                <h4 className="text-sm font-medium text-slate-600 mb-2">
                  Emergency contacts
                  <button
                    type="button"
                    onClick={handleAddEmergency}
                    className="ml-2 text-xs text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    + Add
                  </button>
                </h4>

                {showEmergencyForm && (
                  <div className="mt-2 p-2 border rounded bg-blue-50">
                    <p className="text-xs text-blue-700">Add emergency contact</p>
                    <select
                      className="w-full rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Spouse">Spouse</option>
                      <option value="Child">Child</option>
                      <option value="Parent">Parent</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Other">Other</option>
                    </select>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEmergencyForm(false)}
                        className="flex-1 px-2 py-1 rounded bg-white text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEmergency}
                        className="px-3 py-1 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800 transition-colors"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                )}

                {state.data.extras.lists.emergencyContacts?.length > 0 && (
                  <div className="mt-3 p-2 bg-slate-50 rounded border border-slate-200">
                    {state.data.extras.lists.emergencyContacts.map(
                      (contact: any, index: number) => (
                        <div
                          key={contact.id}
                          className="flex items-center gap-2 py-1 border-b border-slate-100 last:border-0"
                        >
                          <span className="text-sm font-medium text-slate-700">
                            {contact.name || "—"}
                          </span>
                          <span className="text-xs text-slate-500">
                            {contact.relation || "—"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEmergency(contact.id)}
                            className="ml-auto text-xs text-rose-500 hover:text-rose-700"
                          >
                            Remove
                          </button>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Languages Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs mb-4">
              <h3 className="text-base font-bold text-[#1a1f3d] mb-3">
                Languages spoken, written and read
              </h3>

              {/* None option */}
              {sectionStates.identity !== "not_applicable" && (
                <div className="flex items-center justify-between mb-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!!state.ui.noneFlags.languages}
                      onChange={toggleLanguageNone}
                      className="rounded bg-slate-200 p-1"
                    />
                    <span>Not recorded</span>
                  </label>
                  <button
                    onClick={toggleLanguageNone}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    ⚐
                  </button>
                </div>
              )}

              {/* Language chips with R/W/S toggles */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  onClick={toggleLanguageRead}
                  className={cn(
                    "flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500",
                    languageR && "bg-blue-50 text-blue-700 border-blue-500"
                  )}
                  title="Read"
                >
                  Read
                </button>
                <button
                  onClick={toggleLanguageWrite}
                  className={cn(
                    "flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500",
                    languageW && "bg-blue-50 text-blue-700 border-blue-500"
                  )}
                  title="Write"
                >
                  Write
                </button>
                <button
                  onClick={toggleLanguageSpeak}
                  className={cn(
                    "flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500",
                    languageS && "bg-blue-50 text-blue-700 border-blue-500"
                  )}
                  title="Speak"
                >
                  Speak
                </button>
              </div>

              {/* Quick pick languages */}
              <div className="mt-3 text-sm text-slate-500">
                <p>Quick select:</p>
                <div className="grid grid-cols-5 gap-1 mt-1">
                  <button className="px-2 py-0.5 rounded border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">Arabic</button>
                  <button className="px-2 py-0.5 rounded border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colars">English</button>
                  <button className="px-2 py-0.5 rounded border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">Hindi</button>
                  <button className="px-2 py-0.5 rounded border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">Urdu</button>
                  <button className="px-2 py-0.5 rounded border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">Malayalam</button>
                </div>
              </div>
            </div>

            {/* More Details Card (collapsed by default) */}
            <details
              open={moreDetailsExpanded}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <summary className="cursor-pointer text-sm font-medium text-slate-600 flex items-center gap-2">
                <span>More details</span>
                <svg
                  className="h-3.5 w-3.5 text-slate-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414L14.586 15l-3.293 3.293a1 1 0 01-1.414-1.414L10 12.586l-3.293-3.293a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </summary>

              <div className="grid grid-cols-2 gap-4 mt-3">
                {/* Previous nationality */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Previous nationality
                  </label>
                  <AutoGrowTextarea
                    label="Previous nationality"
                    defaultValue={state.data.extras.previousNationality || ""}
                    onChange={(val) => setExtrasField("previousNationality", val)}
                    showRequired={false}
                    rows={1}
                  />
                </div>

                {/* Region of birth */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Region of birth
                  </label>
                  <SearchableCombobox
                    options=["Gulf", "Middle East", "South Asia", "Southeast Asia", "Africa", "Europe", "Americas", "Other"]
                    value={state.data.extras.regionOfBirth || ""}
                    onChange={(val) => setExtrasField("regionOfBirth", val)}
                    showRequired={false}
                  />
                </div>

                {/* First point of entry */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    First point of entry
                  </label>
                  <AutoGrowTextarea
                    label="First point of entry"
                    defaultValue={state.data.extras.firstPointOfEntry || ""}
                    onChange={(val) => setExtrasField("firstPointOfEntry", val)}
                    showRequired={false}
                    rows={1}
                  />
                </div>

                {/* Date of death (restricted) */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Date of death
                  </label>
                  <AutoGrowTextarea
                    label="Date of death"
                    defaultValue={state.data.extras.dateOfDeath || ""}
                    onChange={(val) => setExtrasField("dateOfDeath", val)}
                    showRequired={false}
                    rows={1}
                    disabled
                  />
                  <p className="mt-1 text-xs text-slate-500/80">
                    Restricted field
                  </p>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Notes
                  </label>
                  <AutoGrowTextarea
                    label="Notes"
                    helperText="Optional personal or professional notes"
                    defaultValue={state.data.extras.notes || ""}
                    onChange={(val) => setExtrasField("notes", val)}
                    showRequired={false}
                    rows={2}
                  />
                </div>
              </div>
            </details>
          </div>

          {/* RIGHT: Summary Panel (Desktop >= 1280px) */}
          <div className="lg:block hidden xl:block shrink-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sticky top-64">
              <h3 className="text-lg font-bold text-[#1a1f3d] mb-4">
                Ready to create 1 of 5
              </h3>
              <p className="text-sm text-slate-500 mb-3">
                Required items for employee creation
              </p>

              {/* Identity summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Identity</p>
                <p className="text-sm font-medium text-slate-700">
                  {fullName || "—"} ({state.data.employee.employeeId || "—"})
                </p>
              </div>

              {/* Personal summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Personal</p>
                <p className="text-sm font-medium text-slate-700">
                  DOB: {state.data.employee.dateOfBirth || "—"} · {state.data.extras.nationality || "—"}
                </p>
              </div>

              {/* Contact summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Contact</p>
                <p className="text-sm font-medium text-slate-700">
                  {state.data.extras.workEmail || "—"} · Present: {state.data.extras.presentAddress?.city || "—"}
                </p>
              </div>

              {/* Languages summary */}
              <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200">
                <p className="text-xs text-slate-600">Languages</p>
                <p className="text-sm font-medium text-slate-700">
                  {languageR ? "R" : ""}{languageW ? "W" : ""}{languageS ? "S" : ""} — {languageR || languageW || languageS ? "Some" : "None recorded"}
                </p>
              </div>

              {/* Progress */}
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-500">Progress</p>
                <p className="text-sm font-bold text-blue-700">
                  {stepProgress[1]?.completedSections || 0} of {activeStepDef?.sections?.length || 0} sections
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

          {/* Skip for now (optional) */}
          <button
            type="button"
            onClick={() => setActiveStep(3)}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition-colors"
          >
            Skip for now
          </button>

          <button
            type="button"
            onClick={() => router.push("/app/employees/" + state.data.employee.employeeId + "/overview")}
            className="sm:ml-2 flex-1 sm:min-w-[140px] px-4 py-2 rounded-lg bg-[#252d55] text-white font-medium hover:bg-[#1a1e38] transition-colors"
          >
            Continue to Career & records →
          </button>
        </div>
      </footer>
    </div>
  );
}