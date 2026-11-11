"use client";
import { PortalAccessPanel } from "../portal/PortalAccessPanel";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  ArrowRight,
} from "lucide-react";
import { FORM_STEPS, STEP_BY_ID } from "@/lib/employees/form/steps";
import {
  useEmployeeFormState,
  INITIAL_EMPLOYEE_RECORD,
} from "@/lib/employees/form/use-employee-form-state";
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

import { ShellHeader } from "./ShellHeader";
import { VerticalRail } from "./VerticalRail";
import { SummaryPanel } from "./SummaryPanel";
import { StickyFooter } from "./StickyFooter";
import {
  getEmployeeLookups,
  type EmployeeLookups,
} from "@/lib/api/employees";
import {
  TabletSummaryBar,
  MobileRailControl,
  MobileSummarySheet,
} from "./ResponsiveControls";
import { EmployeeStepContent } from "./EmployeeStepContent";
import { createEmployee, updateEmployee } from "@/components/oms/employees/employee-store";
import { saveHrmsExtras, addSessionDocument } from "@/components/oms/employees/employee-hrms";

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
    (stepId: number) => {
      if (stepId === state.ui.activeStep) return;
      setActiveStep(stepId);

      // Save draft upon changing step
      handleSaveDraft();

      // Announce step change to screen readers
      const targetStep = STEP_BY_ID.get(stepId);
      if (targetStep) {
        const prog = stepProgress[stepId];
        setLiveAnnouncement(
          `Navigated to Step ${stepId} of 6: ${targetStep.title}. ${prog?.completedSections || 0} of ${targetStep.sections.length} sections done.`
        );
      }

      // Smooth scroll to top of content area and shift focus to step heading
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => {
        activeStepHeadingRef.current?.focus();
      }, 100);
    },
    [setActiveStep, handleSaveDraft, state.ui.activeStep, stepProgress]
  );

  const handleSelectSection = useCallback(
    (sectionId: string) => {
      setActiveSection(sectionId);
      const el = document.getElementById(`sec-${sectionId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        el.focus();
      }
    },
    [setActiveSection]
  );

  const handleJumpToField = useCallback(
    (stepId: number, sectionId: string, fieldKey: string) => {
      handleSelectStep(stepId);
      setTimeout(() => {
        handleSelectSection(sectionId);
        // Announce focus
        setLiveAnnouncement(
          `Jumped to missing field ${fieldKey} in ${sectionId}.`
        );
      }, 200);
    },
    [handleSelectStep, handleSelectSection]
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
    setCreateError("");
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

        setSaveError(message);
        setCreateError(message);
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
  ]);

return (
  <div className="min-h-screen bg-[#fafaf8] text-[#1a1f3d] flex flex-col font-sans">
    {/* Accessible live polite region */}
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {liveAnnouncement}
    </div>

    {/* 1. Page Header */}
    <ShellHeader
      mode={mode}
      employeeName={state.data.employee.fullName}
      employeeNumber={state.data.employee.employeeId}
      draftStatus={draftStatus}
      lastSavedTime={lastSavedTime}
      onSaveDraft={handleSaveDraft}
      onDiscard={handleDiscardDraft}
    />

    {/* 2. Resume Draft Notification Banner (if saved draft exists) */}
    {pendingDraftToResume && (
      <div
        role="alert"
        className="border-b border-blue-200 bg-blue-50 px-4 py-3 sm:px-6 animate-in fade-in"
      >
        <div className="mx-auto flex max-w-[1600px] flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-blue-900">
            <Clock className="h-4 w-4 text-blue-600 shrink-0" />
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
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Start New
            </button>
            <button
              type="button"
              onClick={() => handleResumeDraft(pendingDraftToResume)}
              className="px-3 py-1.5 rounded-lg bg-blue-700 font-semibold text-white hover:bg-blue-800 transition-colors shadow-2xs"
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
        className="mx-auto max-w-[1600px] rounded-lg bg-amber-50 px-6 py-3 text-sm text-amber-800"
      >
        Cannot load master data: {lookupError}
      </p>
    )}

    {saveError && (
      <p
        role="alert"
        className="mx-auto max-w-[1600px] rounded-lg bg-red-50 px-6 py-3 text-sm text-red-700"
      >
        {saveError}
      </p>
    )}

    {savingEmployee && (
      <p
        role="status"
        className="mx-auto max-w-[1600px] px-6 py-2 text-sm text-slate-600"
      >
        Creating employee in OMS...
      </p>
    )}

    {/* 3. Responsive Controls */}
    {/* Tablet horizontal bar (1024px - 1279px) */}
    <TabletSummaryBar
      data={state.data}
      requiredProgress={requiredProgress}
      completenessResult={completenessResult}
      onOpenBlockersSheet={() => setIsSummarySheetOpen(true)}
    />

    {/* Mobile rail control (< 1024px & 390px) */}
    <MobileRailControl
      steps={FORM_STEPS}
      activeStep={state.ui.activeStep}
      activeStepDef={activeStepDef}
      activeProgress={stepProgress[state.ui.activeStep]}
      requiredProgress={requiredProgress}
      onSelectStep={handleSelectStep}
      onSelectSection={handleSelectSection}
      stepProgress={stepProgress}
      sectionStates={sectionStates}
      onOpenSummarySheet={() => setIsSummarySheetOpen(true)}
    />

    {/* 4. Main Body Layout Container */}
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex items-start gap-8">
        {/* Left: Vertical Rail (Desktop >= 1024px) */}
        <div className="hidden lg:block shrink-0">
          <VerticalRail
            steps={FORM_STEPS}
            activeStep={state.ui.activeStep}
            onSelectStep={handleSelectStep}
            onSelectSection={handleSelectSection}
            stepProgress={stepProgress}
            sectionStates={sectionStates}
            activeSectionId={state.ui.activeSection}
          />
        </div>

        {/* Middle: Content Workspace (Max 860px) */}
        <div className="flex-1 min-w-0 max-w-[860px] space-y-6">
          {/* Step Header Title Area */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    STEP {activeStepDef.id} OF {FORM_STEPS.length}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs font-medium text-slate-500">
                    {stepProgress[activeStepDef.id]?.completedSections || 0} of{" "}
                    {activeStepDef.sections.length} done
                  </span>
                </div>

                <h2
                  ref={activeStepHeadingRef}
                  tabIndex={-1}
                  data-testid={`step-${activeStepDef.id}-heading`}
                  className="text-xl sm:text-2xl font-bold text-[#252d55] mt-1 focus:outline-none"
                >
                  {activeStepDef.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {activeStepDef.description}
                </p>
              </div>

              {/* Step Progress Pill */}
              <div className="shrink-0 flex items-center gap-2">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-[#252d55] font-mono">
                    {stepProgress[activeStepDef.id]?.percent || 0}%
                  </div>
                  <div className="text-[11px] text-slate-400">Step progress</div>
                </div>
                <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-blue-700 text-xs font-mono">
                  {stepProgress[activeStepDef.id]?.percent || 0}%
                </div>
              </div>
            </div>
          </div>

          {/* Step Section Content */}
          <div className="space-y-4">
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
            {createError && <div data-testid="duplicate-employee-error" role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm font-medium text-rose-900">{createError}</div>}
            <EmployeeStepContent
              state={formState}
              sectionStates={sectionStates}
              requiredMissing={requiredProgress.missingList}
              mode={mode}
            />
          </div>
        </div>

        {/* Right: Summary Panel (Desktop >= 1280px) */}
        <div className="hidden xl:block shrink-0">
          <SummaryPanel
            data={state.data}
            requiredProgress={requiredProgress}
            completenessResult={completenessResult}
            onJumpToField={handleJumpToField}
          />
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
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl text-center">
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