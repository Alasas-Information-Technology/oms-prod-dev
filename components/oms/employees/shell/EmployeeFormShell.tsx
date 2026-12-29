"use client";
import { PortalAccessPanel } from "../portal/PortalAccessPanel";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { cn } from "@/lib/utils";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import {
  sectionStatus,
  stepStatus,
  getRequiredProgress,
  completeness,
} from "@/lib/employees/form/progress-engine";
import {
  draftStore,
  type EmployeeDraft,
} from "@/lib/employees/form/draft-store";
import type {
  FormMode,
  EmployeeFormData,
  StepProgressResult,
  SectionState,
} from "@/lib/employees/form/types";

import { VerticalRail } from "./VerticalRail";
import { StickyFooter } from "./StickyFooter";
import {
  getEmployeeLookups,
  type EmployeeLookups,
} from "@/lib/api/employees";
import {
  MobileRailControl,
  MobileSummarySheet,
} from "./ResponsiveControls";
import { EmployeeStepContent } from "./EmployeeStepContent";
import { createEmployee, updateEmployee } from "@/components/oms/employees/employee-store";
import { saveHrmsExtras, addSessionDocument } from "@/components/oms/employees/employee-hrms";

type ErrorFieldTarget = {
  stepId: number;
  sectionId: string;
  fieldKey: string;
  label: string;
};

const API_ERROR_FIELD_MAP: Record<string, ErrorFieldTarget> = {
  employeeId: { stepId: 1, sectionId: "identity", fieldKey: "employeeId", label: "Employee Number" },
  firstName: { stepId: 1, sectionId: "identity", fieldKey: "firstName", label: "First Name" },
  lastName: { stepId: 1, sectionId: "identity", fieldKey: "lastName", label: "Last Name" },
  nationality: { stepId: 1, sectionId: "personal", fieldKey: "nationality", label: "Nationality" },
  gender: { stepId: 1, sectionId: "personal", fieldKey: "gender", label: "Gender" },
  dateOfBirth: { stepId: 1, sectionId: "personal", fieldKey: "dateOfBirth", label: "Date of Birth" },
  workEmail: { stepId: 1, sectionId: "contact", fieldKey: "workEmail", label: "Work Email" },
  email: { stepId: 1, sectionId: "contact", fieldKey: "workEmail", label: "Work Email" },
  personalEmail: { stepId: 1, sectionId: "contact", fieldKey: "personalEmail", label: "Personal Email" },
  presentMobile: { stepId: 1, sectionId: "contact", fieldKey: "presentMobile", label: "Mobile Phone" },
  phone: { stepId: 1, sectionId: "contact", fieldKey: "presentMobile", label: "Mobile Phone" },
  documents: { stepId: 4, sectionId: "documents", fieldKey: "documents", label: "Documents" },
  dateOfJoin: { stepId: 6, sectionId: "employment", fieldKey: "dateOfJoin", label: "Joining Date" },
  joiningDate: { stepId: 6, sectionId: "employment", fieldKey: "dateOfJoin", label: "Joining Date" },
  employmentType: { stepId: 6, sectionId: "employment", fieldKey: "employmentType", label: "Employment Type" },
  companyName: { stepId: 6, sectionId: "employment", fieldKey: "companyName", label: "Legal Employer" },
  legalEmployer: { stepId: 6, sectionId: "employment", fieldKey: "companyName", label: "Legal Employer" },
  offerLetter: { stepId: 6, sectionId: "employment", fieldKey: "offerLetter", label: "Offer Letter Reference" },
  offerLetterReference: { stepId: 6, sectionId: "employment", fieldKey: "offerLetter", label: "Offer Letter Reference" },
  orgUnitId: { stepId: 6, sectionId: "placement", fieldKey: "orgUnitId", label: "Organisation Unit" },
  designation: { stepId: 6, sectionId: "placement", fieldKey: "designation", label: "Designation" },
  reportingManager: { stepId: 6, sectionId: "placement", fieldKey: "reportingManager", label: "Reporting Manager" },
  location: { stepId: 6, sectionId: "workSetup", fieldKey: "location", label: "Work Location" },
  workLocation: { stepId: 6, sectionId: "workSetup", fieldKey: "location", label: "Work Location" },
  shift: { stepId: 6, sectionId: "workSetup", fieldKey: "shift", label: "Shift" },
  workArrangement: { stepId: 6, sectionId: "workSetup", fieldKey: "workArrangement", label: "Work Arrangement" },
};

export function resolveErrorFieldTarget(error: unknown, message: string): ErrorFieldTarget | null {
  if (error && typeof error === "object") {
    const errObj = error as Record<string, unknown>;
    const rawField =
      (typeof errObj.field === "string" && errObj.field) ||
      (typeof errObj.fieldKey === "string" && errObj.fieldKey) ||
      (errObj.details && typeof (errObj.details as Record<string, unknown>).field === "string"
        ? ((errObj.details as Record<string, unknown>).field as string)
        : undefined);
    if (rawField && API_ERROR_FIELD_MAP[rawField]) {
      return API_ERROR_FIELD_MAP[rawField];
    }
  }

  const lower = message.toLowerCase();
  const keywordRules: Array<[RegExp, ErrorFieldTarget]> = [
    [/employee\s*(id|number)|emp\s*(id|number)|duplicate\s*employee|already\s*exists/, API_ERROR_FIELD_MAP.employeeId],
    [/first\s*name/, API_ERROR_FIELD_MAP.firstName],
    [/last\s*name/, API_ERROR_FIELD_MAP.lastName],
    [/nationality/, API_ERROR_FIELD_MAP.nationality],
    [/gender/, API_ERROR_FIELD_MAP.gender],
    [/date\s*of\s*birth|birth\s*date|\bdob\b/, API_ERROR_FIELD_MAP.dateOfBirth],
    [/personal\s*email/, API_ERROR_FIELD_MAP.personalEmail],
    [/work\s*email|\bemail\b/, API_ERROR_FIELD_MAP.workEmail],
    [/mobile|phone/, API_ERROR_FIELD_MAP.presentMobile],
    [/passport|emirates\s*id|national\s*id|document/, API_ERROR_FIELD_MAP.documents],
    [/joining\s*date|date\s*of\s*join/, API_ERROR_FIELD_MAP.dateOfJoin],
    [/employment\s*type/, API_ERROR_FIELD_MAP.employmentType],
    [/legal\s*employer|company\s*name/, API_ERROR_FIELD_MAP.companyName],
    [/offer\s*letter/, API_ERROR_FIELD_MAP.offerLetter],
    [/organi[sz]ation\s*unit|org\s*unit|department/, API_ERROR_FIELD_MAP.orgUnitId],
    [/designation|job\s*title/, API_ERROR_FIELD_MAP.designation],
    [/reporting\s*manager/, API_ERROR_FIELD_MAP.reportingManager],
    [/work\s*location|\blocation\b/, API_ERROR_FIELD_MAP.location],
    [/\bshift\b/, API_ERROR_FIELD_MAP.shift],
    [/work\s*arrangement/, API_ERROR_FIELD_MAP.workArrangement],
  ];

  for (const [pattern, target] of keywordRules) {
    if (pattern.test(lower)) {
      return target;
    }
  }

  return null;
}

export interface EmployeeFormShellProps {
  mode?: FormMode;
  initialData?: Partial<EmployeeFormData>;
  employeeId?: string;
  onSave?: (data: EmployeeFormData, confirmDuplicatePerson?: boolean) => Promise<any> | void;
}

const DRAFT_ID_KEY = "current-employee-draft-id";

export function EmployeeFormShell({
  mode = "create",
  initialData,
  employeeId,
  onSave,
}: EmployeeFormShellProps) {
  const router = useRouter();
  const formState = useEmployeeFormState(initialData);
  const {
    state,
    setEmployeeField,
    setExtrasField,
    toggleNoneFlag,
    setActiveStep,
    setActiveSection,
    setAttemptedCreate,
    loadData,
    reset,
  } = formState;

  // Active step reference for accessible focus management
  const activeStepHeadingRef = useRef<HTMLHeadingElement | null>(null);

  // Live screen-reader announcement text
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  // Draft management state
  const [draftStatus, setDraftStatus] = useState<
    "saved" | "saving" | "unsaved" | "error"
  >("saved");
  const [hasEdited, setHasEdited] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [activeDraftId, setActiveDraftId] = useState<string>(() => {
    return employeeId || "draft-" + (typeof window !== "undefined" ? Date.now() : "new");
  });
  const [pendingDraftToResume, setPendingDraftToResume] =
    useState<EmployeeDraft | null>(null);

  // Responsive drawer states
  const [isSummarySheetOpen, setIsSummarySheetOpen] = useState(false);

  // Success dialog after creation
  const [showCreatedModal, setShowCreatedModal] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createErrorTarget, setCreateErrorTarget] = useState<ErrorFieldTarget | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // EM9_CREATE_INTEGRATION
  const [lookups, setLookups] =
    useState<EmployeeLookups | null>(null);

  const [lookupError, setLookupError] =
    useState("");

  const [saveError, setSaveError] =
    useState("");

  const [savingEmployee, setSavingEmployee] =
    useState(false);

  useEffect(() => {
    let alive = true;

    getEmployeeLookups()
      .then((result) => {
        if (alive) setLookups(result);
      })
      .catch((error: unknown) => {
        if (alive) {
          setLookupError(
            error instanceof Error
              ? error.message
              : "Cannot load Employee lookups."
          );
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  // Auto-save debounce timer ref
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstRender = useRef(true);

  // --------------------------------------------------------------------------
  // Live Progress Computations
  // --------------------------------------------------------------------------
  const stepProgress = useMemo<Record<number, StepProgressResult>>(() => {
    const map: Record<number, StepProgressResult> = {};
    for (const step of FORM_STEPS) {
      map[step.id] = stepStatus(step, state.data, state.ui);
    }
    return map;
  }, [state.data, state.ui]);

  const sectionStates = useMemo<Record<string, SectionState>>(() => {
    const map: Record<string, SectionState> = {};
    for (const step of FORM_STEPS) {
      for (const section of step.sections) {
        map[section.id] = sectionStatus(section, state.data, state.ui);
      }
    }
    return map;
  }, [state.data, state.ui]);

  const requiredProgress = useMemo(() => {
    return getRequiredProgress(state.data);
  }, [state.data]);

  const completenessResult = useMemo(() => {
    return completeness(state.data, state.ui);
  }, [state.data, state.ui]);

  const activeStepDef = useMemo(() => {
    return STEP_BY_ID.get(state.ui.activeStep) || FORM_STEPS[0];
  }, [state.ui.activeStep]);

  const nextStepDef = useMemo(() => {
    if (state.ui.activeStep >= FORM_STEPS.length) return null;
    return STEP_BY_ID.get(state.ui.activeStep + 1) || null;
  }, [state.ui.activeStep]);

  const visibleSections = useMemo(() => {
    return activeStepDef.sections;
  }, [activeStepDef]);

  const activeSectionDef = useMemo(() => {
    return (
      visibleSections.find((sec) => sec.id === state.ui.activeSection) ||
      visibleSections[0]
    );
  }, [visibleSections, state.ui.activeSection]);

  const activeSectionIndex = useMemo(() => {
    if (!activeSectionDef) return 0;
    const idx = visibleSections.findIndex((sec) => sec.id === activeSectionDef.id);
    return idx >= 0 ? idx : 0;
  }, [visibleSections, activeSectionDef]);

  const stepMissing = useMemo(() => {
    const baseMissing = requiredProgress.missingList.filter(
      (item) => item.stepId === activeStepDef.id,
    );
    if (
      baseMissing.length > 0 ||
      (activeStepDef.id !== 2 && activeStepDef.id !== 3 && activeStepDef.id !== 5)
    ) {
      return baseMissing;
    }

    const lists = state.data.extras.lists || {};
    const noneFlags = state.ui.noneFlags || {};
    const editors = state.ui.entryEditors || {};

    if (activeStepDef.id === 5) {
      const step5Required: Array<{
        stepId: number;
        sectionId: string;
        fieldKey: string;
        label: string;
      }> = [];

      if ((lists.benefits?.length || 0) === 0 && !noneFlags.benefits) {
        if (!editors.benefits?.benefit?.trim()) {
          step5Required.push({
            stepId: 5,
            sectionId: "benefits",
            fieldKey: "benefit-name",
            label: "Benefit",
          });
        }
      }

      return step5Required;
    }

    if (activeStepDef.id === 3) {
      const step3Required: Array<{
        stepId: number;
        sectionId: string;
        fieldKey: string;
        label: string;
      }> = [];

      if ((lists.family?.length || 0) === 0 && !noneFlags.family) {
        if (!editors.family?.name?.trim()) {
          step3Required.push({
            stepId: 3,
            sectionId: "family",
            fieldKey: "family-name",
            label: "Full name",
          });
        }
      }

      return step3Required;
    }

    const step2Required: Array<{
      stepId: number;
      sectionId: string;
      fieldKey: string;
      label: string;
    }> = [];

    if ((lists.qualification?.length || 0) === 0 && !noneFlags.qualification) {
      if (!editors.qualification?.qualification?.trim()) {
        step2Required.push({
          stepId: 2,
          sectionId: "qualification",
          fieldKey: "qual-degree",
          label: "Degree / Certificate",
        });
      }
      if (!editors.qualification?.university?.trim()) {
        step2Required.push({
          stepId: 2,
          sectionId: "qualification",
          fieldKey: "qual-university",
          label: "Institution",
        });
      }
    }
    if ((lists.experience?.length || 0) === 0 && !noneFlags.experience) {
      if (!editors.experience?.employer?.trim()) {
        step2Required.push({
          stepId: 2,
          sectionId: "experience",
          fieldKey: "exp-employer",
          label: "Company name",
        });
      }
      if (!editors.experience?.designation?.trim()) {
        step2Required.push({
          stepId: 2,
          sectionId: "experience",
          fieldKey: "exp-designation",
          label: "Designation / Role",
        });
      }
    }
    if ((lists.skills?.length || 0) === 0 && !noneFlags.skills) {
      if (!editors.skills?.name?.trim()) {
        step2Required.push({
          stepId: 2,
          sectionId: "skills",
          fieldKey: "skill-name",
          label: "Skill name",
        });
      }
    }
    if ((lists.awards?.length || 0) === 0 && !noneFlags.awards) {
      if (!editors.awards?.type?.trim()) {
        step2Required.push({
          stepId: 2,
          sectionId: "awards",
          fieldKey: "award-title",
          label: "Award title",
        });
      }
    }

    return step2Required;
  }, [
    requiredProgress.missingList,
    activeStepDef.id,
    state.data.extras.lists,
    state.ui.noneFlags,
    state.ui.entryEditors,
  ]);

  const isCurrentStepSatisfiedOrOptional = useMemo(() => {
    const curProg = stepProgress[state.ui.activeStep];
    return !curProg?.hasBlocker;
  }, [stepProgress, state.ui.activeStep]);

  // --------------------------------------------------------------------------
  // Browser draft storage disabled for live Employee PII.
  // --------------------------------------------------------------------------

  const handleSaveDraft = useCallback(async () => {
    setDraftStatus("unsaved");

    setLiveAnnouncement(
      "Browser draft saving is disabled for live Employee data."
    );
  }, []);

  useEffect(() => {
    setHasEdited(true);
    setDraftStatus("unsaved");
  }, [state.data]);

  // Leave-page guard - warn if there are unsaved changes
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (state.ui.attemptedCreate) return;
      if (state.ui.activeStep > 1 && isFormUnsaved()) {
        e.preventDefault();
        e.returnValue = "You have unsaved changes. Are you sure you want to leave?";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [state.ui.attemptedCreate, isFormUnsaved]);

  function isFormUnsaved(): boolean {
    // Check if any section has noneFlags or has active entry editors with unsaved data
    const hasNoneFlags = Object.values(state.ui.noneFlags).some((v) => v);
    const hasUnsavedEditors = Object.values(state.ui.entryEditors).some(
      (editor) => editor != null
    );
    // Also check if touched fields differ from initial (simplified check)
    const touchedCount = Object.values(state.ui.touched).filter((v) => v).length;
    return hasEdited || hasNoneFlags || hasUnsavedEditors || touchedCount > 0;
  }

  // --------------------------------------------------------------------------
  // Navigation & Focus Management
  // --------------------------------------------------------------------------
  const handleSelectStep = useCallback(
    (stepId: number, sectionId?: string) => {
      const targetStep = STEP_BY_ID.get(stepId);
      const nextSection = sectionId || targetStep?.sections[0]?.id;

      if (stepId !== state.ui.activeStep) {
        setActiveStep(stepId);
        handleSaveDraft();

        if (targetStep) {
          const prog = stepProgress[stepId];
          setLiveAnnouncement(
            `Navigated to Step ${stepId} of ${FORM_STEPS.length}: ${targetStep.title}. ${prog?.completedSections || 0} of ${targetStep.sections.length} sections done.`
          );
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
          activeStepHeadingRef.current?.focus();
        }, 100);
      }

      if (nextSection) {
        setActiveSection(nextSection);
      }
    },
    [setActiveStep, setActiveSection, handleSaveDraft, state.ui.activeStep, stepProgress]
  );

  const handleSelectSection = useCallback(
    (sectionId: string) => {
      setActiveSection(sectionId);
      setTimeout(() => {
        const el = document.getElementById(`sec-${sectionId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 50);
    },
    [setActiveSection]
  );

  const handleJumpToField = useCallback(
    (stepId: number, sectionId: string, fieldKey: string) => {
      handleSelectStep(stepId, sectionId);
      setTimeout(() => {
        const fieldEl =
          document.getElementById(`field-${fieldKey}`) ||
          document.getElementById(fieldKey) ||
          document.getElementById("btn-add-benefit") ||
          document.getElementById(`sec-${sectionId}`);
        fieldEl?.focus();
        setLiveAnnouncement(
          `Jumped to missing field ${fieldKey} in ${sectionId}.`
        );
      }, 150);
    },
    [handleSelectStep]
  );

  const handleBack = useCallback(() => {
    if (state.ui.activeStep > 1) {
      handleSelectStep(state.ui.activeStep - 1);
    }
  }, [handleSelectStep, state.ui.activeStep]);

  const handleContinue = useCallback(() => {
    if (state.ui.activeStep < FORM_STEPS.length) {
      handleSelectStep(state.ui.activeStep + 1);
    }
  }, [handleSelectStep, state.ui.activeStep]);

  const handleDiscardDraft = useCallback(async () => {
    if (activeDraftId) {
      await draftStore.clear(activeDraftId);
    }
    reset();
    setDraftStatus("saved");
    setPendingDraftToResume(null);
    setLiveAnnouncement("Draft has been discarded.");
    router.push("/app/employees");
  }, [activeDraftId, reset, router]);

  const handleResumeDraft = useCallback(
    (draft: EmployeeDraft) => {
      loadData(draft.data.employee, draft.data.extras);
      setActiveDraftId(draft.id);
      if (draft.activeStep) {
        setActiveStep(draft.activeStep);
      }
      setPendingDraftToResume(null);
      setLiveAnnouncement(
        `Restored saved draft for ${draft.name || "Employee"}.`
      );
    },
    [loadData, setActiveStep]
  );

  // --------------------------------------------------------------------------
  // Primary Create / Submit Handling
  const [createdEmployeeId, setCreatedEmployeeId] = useState<string | null>(null);
  const handleCreate = useCallback(async (confirmDuplicate = false) => {
    if (savingEmployee) return;
    if (requiredProgress.missingList.length > 0) {
      setAttemptedCreate(true);
      const firstMissing = requiredProgress.missingList[0];
      handleJumpToField(
        firstMissing.stepId,
        firstMissing.sectionId,
        firstMissing.fieldKey,
      );
      return;
    }
    setCreateError("");
    setCreateErrorTarget(null);
    setSaveError("");
    if (!confirmDuplicate) setDuplicateWarning(null);

    setSavingEmployee(true);
    try {
      const record = {
        ...state.data.employee,
        id: state.data.employee.id || (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `employee-${Date.now()}`),
        employeeId: state.data.employee.employeeId.trim(),
        fullName: [state.data.extras.fields.firstName, state.data.extras.fields.middleName, state.data.extras.fields.lastName].filter(Boolean).join(" ").trim(),
      };
      if (onSave) {
        const saved = await onSave({ ...state.data, employee: record }, confirmDuplicate);
        if (saved?.id) { record.id = saved.id; setCreatedEmployeeId(saved.id); }
      } else if (mode === "edit") {
        updateEmployee(record);
      } else {
        createEmployee(record);
      }
      saveHrmsExtras(record.id, state.data.extras);
      for (const document of state.data.documents || []) addSessionDocument(record.id, document);

      if (activeDraftId) {
        await draftStore.clear(activeDraftId);
      }

      setDuplicateWarning(null);
      setShowCreatedModal(true);
      setLiveAnnouncement(
        "Employee created successfully in OMS."
      );
    } catch (error: any) {
      if (
        error?.code === "DUPLICATE_PERSON_CONFIRMATION_REQUIRED" ||
        error?.message?.includes("same identity document") ||
        error?.message?.includes("DUPLICATE_PERSON")
      ) {
        setDuplicateWarning(
          error?.message || "An employee has the same national ID or passport number as an existing employee."
        );
      } else {
        const message =
          error instanceof Error
            ? error.message
            : "Could not create Employee.";

        const target = resolveErrorFieldTarget(error, message);
        setSaveError(message);
        setCreateError(message);
        setCreateErrorTarget(target);
        setLiveAnnouncement(message);
      }
    } finally {
      setSavingEmployee(false);
    }
  }, [
    onSave,
    state.data,
    activeDraftId,
    mode,
    savingEmployee,
    requiredProgress.missingList,
    setAttemptedCreate,
    handleJumpToField,
  ]);

  const pageTitle =
    mode === "create"
      ? "New Employee"
      : mode === "edit"
        ? `Edit ${state.data.employee.fullName || state.data.employee.employeeId || "Employee"}`
        : state.data.employee.fullName || state.data.employee.employeeId || "Employee";

  const breadcrumbCrumbs = useMemo(
    () => [
      { label: "Employees", href: "/app/employees" },
      { label: pageTitle, isCurrent: true },
    ],
    [pageTitle],
  );

  const activeProgress = stepProgress[activeStepDef.id] || {
    stepId: activeStepDef.id,
    status: "not_started",
    percent: 0,
    completedSections: 0,
    totalSections: activeStepDef.sections.length,
    missingRequiredCount: 0,
    hasBlocker: false,
  };

return (
  <div className="min-h-full bg-background text-foreground flex flex-col font-sans">
    <PageBarBreadcrumbs crumbs={breadcrumbCrumbs} />

    {/* Accessible live polite region */}
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {liveAnnouncement}
    </div>

    {/* 1. Resume Draft Notification Banner (if saved draft exists) */}
    {pendingDraftToResume && (
      <div
        role="alert"
        className="border-b border-primary/30 bg-primary/10 px-4 py-3 sm:px-6 animate-in fade-in"
      >
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-foreground">
            <Clock className="h-4 w-4 text-primary shrink-0" />
            <span>
              Found an existing draft for{" "}
              <strong className="font-bold">
                {pendingDraftToResume.name || "Employee"}
              </strong>{" "}
              ({pendingDraftToResume.employeeNumber || "EMP"}) saved recently.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingDraftToResume(null)}
              className="px-3 py-1.5 rounded-lg border border-border bg-card font-semibold text-foreground hover:bg-muted transition-colors"
            >
              Start New
            </button>
            <button
              type="button"
              onClick={() => handleResumeDraft(pendingDraftToResume)}
              className="px-3 py-1.5 rounded-lg bg-secondary font-semibold text-white hover:bg-secondary-dark transition-colors shadow-2xs"
            >
              Resume Draft
            </button>
          </div>
        </div>
      </div>
    )}

    {lookupError && (
      <p
        role="alert"
        className="mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8 text-sm text-amber-700 dark:text-amber-300"
      >
        Cannot load master data: {lookupError}
      </p>
    )}

    {saveError && (
      <div
        role="alert"
        className="mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8"
      >
        {createErrorTarget ? (
          <button
            type="button"
            onClick={() =>
              handleJumpToField(
                createErrorTarget.stepId,
                createErrorTarget.sectionId,
                createErrorTarget.fieldKey,
              )
            }
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-left text-sm text-rose-700 transition-colors hover:bg-rose-100/80 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
          >
            <span>{saveError}</span>
            <span className="shrink-0 text-xs font-semibold underline underline-offset-2">
              Go to {createErrorTarget.label} →
            </span>
          </button>
        ) : (
          <p className="text-sm text-rose-600 dark:text-rose-400">
            {saveError}
          </p>
        )}
      </div>
    )}

    {savingEmployee && (
      <p
        role="status"
        className="mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8 text-sm text-muted-foreground"
      >
        Creating employee in OMS...
      </p>
    )}

    {/* 2. Mobile rail control (< 1024px) */}
    <MobileRailControl
      steps={FORM_STEPS}
      activeStep={state.ui.activeStep}
      activeStepDef={activeStepDef}
      activeProgress={activeProgress}
      requiredProgress={requiredProgress}
      onSelectStep={handleSelectStep}
      onSelectSection={handleSelectSection}
      stepProgress={stepProgress}
      sectionStates={sectionStates}
      onOpenSummarySheet={() => setIsSummarySheetOpen(true)}
    />

    {/* 3. Main Two-Column Onboarding Workspace */}
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
      <div className="lg:relative flex items-start gap-6">
        {/* Left: Vertical Onboarding Rail + Employee Readiness (Desktop >= 1024px) */}
        <div className="hidden lg:block shrink-0 lg:sticky lg:top-0">
          <VerticalRail
            steps={FORM_STEPS}
            activeStep={state.ui.activeStep}
            onSelectStep={handleSelectStep}
            onSelectSection={handleSelectSection}
            stepProgress={stepProgress}
            sectionStates={sectionStates}
            activeSectionId={activeSectionDef?.id}
            employeeName={state.data.employee.fullName}
            employeeNumber={state.data.employee.employeeId}
            completedRequired={requiredProgress.completedRequired}
            totalRequired={requiredProgress.totalRequired}
            requiredPercent={requiredProgress.percentage}
            missingRequired={requiredProgress.missingList}
            onJumpToField={handleJumpToField}
          />
        </div>

        {/* Right: Active Step Card */}
        <div className="flex-1 min-w-0 rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
          {/* Card Header */}
          <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-sm font-bold text-white shadow-2xs">
                {activeStepDef.id}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <span>
                    Step {activeStepDef.id} of {FORM_STEPS.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="normal-case font-medium">
                    Section {activeSectionIndex + 1} of {visibleSections.length}
                  </span>
                </div>
                <h2
                  ref={activeStepHeadingRef}
                  tabIndex={-1}
                  data-testid={`step-${activeStepDef.id}-heading`}
                  className="mt-0.5 truncate text-lg sm:text-xl font-bold text-foreground focus:outline-none"
                >
                  {activeStepDef.title}
                </h2>
              </div>
            </div>

            <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-border bg-muted/30 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:self-center">
              <span className="tabular-nums">
                {activeProgress.completedSections} / {activeProgress.totalSections} completed
              </span>
              <span className="rounded-md bg-muted px-2 py-0.5 font-semibold tabular-nums text-foreground">
                {activeProgress.percent}%
              </span>
            </div>
          </div>

          {/* Required Details Remaining Strip */}
          <div
            data-testid="step-required-strip"
            className="border-b border-border bg-muted/20 px-5 py-3 sm:px-6 space-y-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    stepMissing.length === 0 ? "bg-emerald-500" : "bg-amber-500",
                  )}
                  aria-hidden="true"
                />
                Required details
              </span>
              {stepMissing.length > 0 ? (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                  {stepMissing.length} remaining
                </span>
              ) : (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  0 remaining
                </span>
              )}
            </div>

            {stepMissing.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {stepMissing.map((item) => (
                  <button
                    key={`${item.sectionId}-${item.fieldKey}`}
                    type="button"
                    onClick={() =>
                      handleJumpToField(item.stepId, item.sectionId, item.fieldKey)
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-amber-400 hover:bg-amber-100/80 dark:border-amber-800/60 dark:bg-amber-950/30 dark:hover:bg-amber-950/50"
                  >
                    <span className="size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Horizontal Numbered Section Tabs */}
          <div
            role="tablist"
            aria-label={`${activeStepDef.title} sections`}
            className="flex items-center gap-1 overflow-x-auto border-b border-border px-5 pt-1 sm:px-6"
          >
            {visibleSections.map((section, idx) => {
              const isTabActive = activeSectionDef?.id === section.id;
              const secState = sectionStates[section.id] || "not_started";
              const isTabDone =
                secState === "complete" || secState === "not_applicable";

              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  aria-selected={isTabActive}
                  aria-controls={`sec-${section.id}`}
                  onClick={() => handleSelectSection(section.id)}
                  className={cn(
                    "relative inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    isTabActive
                      ? "border-primary font-semibold text-foreground"
                      : "border-transparent font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                      isTabActive
                        ? "bg-primary text-white"
                        : isTabDone
                          ? "bg-emerald-600 text-white"
                          : "border border-border bg-card text-muted-foreground",
                    )}
                  >
                    {isTabDone && !isTabActive ? (
                      <Check className="size-3 stroke-[2.5]" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span>{section.title}</span>
                </button>
              );
            })}
          </div>

          {/* Active Section Content */}
          <div className="p-5 sm:p-6 space-y-4">
            {duplicateWarning && (
              <div
                data-testid="duplicate-person-warning"
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                    <p className="font-medium">
                      Duplicate person warning: {duplicateWarning}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="confirm-duplicate-person-btn"
                    disabled={savingEmployee}
                    onClick={() => handleCreate(true)}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-amber-700 transition"
                  >
                    Confirm and create employee
                  </button>
                </div>
              </div>
            )}
            {createError && (
              createErrorTarget ? (
                <button
                  type="button"
                  data-testid="duplicate-employee-error"
                  role="alert"
                  onClick={() =>
                    handleJumpToField(
                      createErrorTarget.stepId,
                      createErrorTarget.sectionId,
                      createErrorTarget.fieldKey,
                    )
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-left text-sm font-medium text-rose-900 transition-colors hover:bg-rose-100/80 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
                >
                  <span>{createError}</span>
                  <span className="shrink-0 text-xs font-semibold underline underline-offset-2">
                    Go to {createErrorTarget.label} →
                  </span>
                </button>
              ) : (
                <div
                  data-testid="duplicate-employee-error"
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {createError}
                </div>
              )
            )}

            <EmployeeStepContent
              state={formState}
              sectionStates={sectionStates}
              requiredMissing={requiredProgress.missingList}
              mode={mode}
              nextStepTitle={nextStepDef?.title}
              onContinueStep={handleContinue}
            />
          </div>
        </div>
      </div>
    </main>

    {/* 5. Mobile Summary Drawer/Sheet */}
    <MobileSummarySheet
      isOpen={isSummarySheetOpen}
      onClose={() => setIsSummarySheetOpen(false)}
      data={state.data}
      requiredProgress={requiredProgress}
      completenessResult={completenessResult}
      onJumpToField={handleJumpToField}
    />

    {/* 6. Sticky Action Footer */}
    <StickyFooter
      mode={mode}
      activeStep={state.ui.activeStep}
      totalSteps={FORM_STEPS.length}
      nextStepTitle={nextStepDef?.title}
      isStepOptionalOrSatisfied={isCurrentStepSatisfiedOrOptional}
      isReadyToCreate={requiredProgress.missingList.length === 0}
      onBack={handleBack}
      onContinue={handleContinue}
      onSkipForNow={handleContinue}
      onCreate={handleCreate}
    />

    {/* 7. Creation Success Modal */}
    {showCreatedModal && (
      <div
        data-testid="success-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in"
      >
        <div className="touch-sheet overflow-y-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <h3
            id="success-title"
            className="text-lg font-bold text-slate-900 mb-1"
          >
            Employee created
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            EMP Number:{" "}
            <span className="font-mono font-bold text-slate-800">
              {state.data.employee.employeeId || "EMP-2026-NEW"}
            </span>{" "}
            for{" "}
            <span className="font-bold text-slate-800">
              {state.data.employee.fullName || "New Hire"}
            </span>
          </p>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-left mb-6 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-slate-600">
              <span>Required Items</span>
              <span className="font-bold text-emerald-700" data-testid="required-ready-count">
                Ready to create {requiredProgress.completedRequired} of {requiredProgress.totalRequired}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Profile Completeness</span>
              <span className="font-bold text-blue-700">
                {completenessResult.percentage}%
              </span>
            </div>
          </div>

          {createdEmployeeId && <PortalAccessPanel employeeId={createdEmployeeId} />}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setShowCreatedModal(false);
                router.push("/app/employees");
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#252d55] text-xs font-semibold text-white hover:bg-[#1a1e38] transition-colors shadow-xs"
            >
              Go to Employee Directory
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
}