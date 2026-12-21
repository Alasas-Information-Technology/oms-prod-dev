"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useConfirm } from '@/hooks/use-confirm';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import {
  createDraft,
  discardDraft,
  getBudget,
  getBudgetOptions,
  getRequestPage,
  readApiError,
  requestAdvice,
  resetProfileField,
  runBudgetAuto,
  validateDraft,
  type ApiErrorDetails,
} from '@/lib/request-flow/api';
import type {
  AnswerKey,
  AutosaveDraftInput,
  AutosaveDraftResult,
  BudgetAutosaveInput,
  BudgetOptionsResult,
  DesignationSummary,
  DurationStop,
  JobProfileSummary,
  LineScoring,
  PresetField,
  RequestJobProfileItem,
  RequestPage,
  RouteAdvice,
  SavedBudgetDetail,
  ValidationItem,
} from '@/lib/request-flow/types';
import {
  BRAIN_QUESTIONS,
  answersFromPage,
  draftAnswerInput,
  emptyAnswers,
  optionsFor,
  stepProblems,
  type AnswersState,
} from '@/lib/request-flow/answers';
import { validateWizardBudget } from '@/lib/request-flow/wizard-budget-validation';
import SidebarInsetLoader from '../ui/sidebarinsetloader';
import { FloatingSuggestionsPanel } from './FloatingSuggestionsPanel';
import styles from './RequestEditor.module.css';
import { BrainScoringWeights, ScoringWeights } from './ScoringWeights';
import { StepNeed } from './StepNeed';
import { StepReview } from './StepReview';
import { NeedRoleSection } from './steps/NeedRoleSection';
import { NeedDescriptionSection } from './steps/NeedDescriptionSection';
import { NeedHeadcountRouteSection } from './steps/NeedHeadcountRouteSection';
import { Button } from '@/components/ui/button';
import { RequestVendorNames, RequestVendorsPanel } from './RequestVendors';
import {
  getRequestVendors, ignoredVendorText, saveRequestVendors, singleVendorReasonValid, vendorSelectionFrom,
  type RequestVendors, type VendorSelection,
} from '@/lib/request-flow/vendors';
import { WizardRail, WIZARD_STEPS } from './WizardRail';
import { WizardToolbar } from './WizardToolbar';
import { useDraftAutosave } from './useDraftAutosave';
import { useStep1Data } from './useStep1Data';

// Lazy-load non-initial steps and heavy dialogs (e.g. StepBudget brings in Recharts).
const StepCards = dynamic(() => import('./StepCards').then((m) => m.StepCards));
const StepBudget = dynamic(() => import('./StepBudget').then((m) => m.StepBudget), {
  loading: () => <SidebarInsetLoader label="Loading budget workspace" placement="below-header" variant="grid" />,
});
const AdviceLoadingDialog = dynamic(() => import('./AdviceLoadingDialog').then((m) => m.AdviceLoadingDialog));
const AdviceScreen = dynamic(() => import('./AdviceScreen').then((m) => m.AdviceScreen));
const DiscardModal = dynamic(() => import('./DiscardModal').then((m) => m.DiscardModal));

interface WizardProps {
  initialDraftId?: string;
}

/** Snapshot of all form fields that autosave serializes into PUT /draft or /revision. */
interface WizardFormSnapshot {
  designation: DesignationSummary | null;
  jobFamilyId: string | null;
  salaryGradeId: string | null;
  jdAdditionalText: string;
  durationValue: number | null;
  resources: number;
  preferredRouteCode: string | null;
  answers: AnswersState;
  budgetInput: BudgetAutosaveInput | null;
  countTouched: boolean;
}

export function Wizard({ initialDraftId }: WizardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const confirm = useConfirm();
  const { catalog, error: catalogError } = useCatalog();

  const [vendorRead, setVendorRead] = useState<RequestVendors>();
  const [vendorSelection, setVendorSelection] = useState<VendorSelection>();
  const [vendorLoadingError, setVendorLoadingError] = useState(false);
  const [vendorRetry, setVendorRetry] = useState(0);
  const [vendorSaveError, setVendorSaveError] = useState<unknown>();
  const [vendorSubmitError, setVendorSubmitError] = useState('');
  const [vendorReviewRoute, setVendorReviewRoute] = useState<string>();
  const pendingVendors = useRef<VendorSelection | undefined>(undefined);
  const vendorReviewRow = useRef<HTMLDivElement>(null);

  // Core draft identity & navigation state
  const [draftId, setDraftId] = useState<string | null>(initialDraftId ?? null);
  const [requisitionNo, setRequisitionNo] = useState('');
  const [step, setStep] = useState(1);
  const [returnToReview, setReturnToReview] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Step 1 (Need) & Step 2 (Brain) form state
  const [designation, setDesignation] = useState<DesignationSummary | null>(null);
  const [resources, setResources] = useState(1);
  const [countTouched, setCountTouched] = useState(false);
  const [preferredRouteCode, setPreferredRouteCode] = useState<string | null>(
    searchParams.get('preferredRoute'),
  );
  const [jobFamilyId, setJobFamilyId] = useState<string | null>(null);
  const [functionalAreaSource, setFunctionalAreaSource] = useState<'AUTO' | 'MANUAL' | null>(null);
  const [salaryGradeId, setSalaryGradeId] = useState<string | null>(null);
  const [jobProfile, setJobProfile] = useState<JobProfileSummary | null>(null);
  const [jobProfileSource, setJobProfileSource] = useState<'AUTO' | 'MANUAL' | null>(null);
  const [oldDraftProfilePrompt, setOldDraftProfilePrompt] = useState<string | null>(null);
  const [jdAdditionalText, setJdAdditionalText] = useState('');
  const [jdNote, setJdNote] = useState<string | null>(null);
  const [clearedRouteNotice, setClearedRouteNotice] = useState<string | null>(null);
  const [familyWeightNotice, setFamilyWeightNotice] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [suggestedCount, setSuggestedCount] = useState<number | null>(null);

  const [answers, setAnswers] = useState<AnswersState>(emptyAnswers);
  const [durationValue, setDurationValue] = useState<number | null>(null);
  const [durationUnit, setDurationUnit] = useState<'WEEK' | 'MONTH' | null>(null);
  const [durationResetNotice, setDurationResetNotice] = useState<string | null>(null);

  // Scoring weights & preset actions
  const [scoringLines, setScoringLines] = useState<NonNullable<RequestPage['lines']>>([]);
  const [weightWork, setWeightWork] = useState<Record<string, boolean>>({});
  const [presetPending, setPresetPending] = useState(false);
  const [presetError, setPresetError] = useState<string | null>(null);
  const weightsBusy = Object.values(weightWork).some(Boolean);

  // Brain server-side validation
  const [brainIssues, setBrainIssues] = useState<ValidationItem[]>([]);
  const [brainValidating, setBrainValidating] = useState(false);

  // Step 3 (Budget) state
  const [budgetOptionsLoading, setBudgetOptionsLoading] = useState(true);
  const [budgetOptionsError, setBudgetOptionsError] = useState<string | null>(null);
  const [budgetRetry, setBudgetRetry] = useState(0);
  const [budgetOptions, setBudgetOptions] = useState<BudgetOptionsResult | null>(null);
  const [savedBudget, setSavedBudget] = useState<SavedBudgetDetail | null>(null);
  const [budgetInput, setBudgetInput] = useState<BudgetAutosaveInput | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);

  // Step 4 (Review & Advice) state
  const [reviewIssues, setReviewIssues] = useState<ValidationItem[] | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewFailure, setReviewFailure] = useState<string | null>(null);
  const [adviceSession, setAdviceSession] = useState<RequestPage | null>(null);
  const [routeAdvice, setRouteAdvice] = useState<RouteAdvice | null>(null);
  const [preparingAdvice, setPreparingAdvice] = useState<'saving' | 'analysing' | null>(null);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [initialAdviceFailure, setInitialAdviceFailure] = useState<ApiErrorDetails | null>(null);

  // Discard modal state
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discardError, setDiscardError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);

  // Refs kept for async queues, abort controllers, and focus management.
  const draftIdRef = useRef<string | null>(draftId);
  const stepRef = useRef(1);
  const lineIdRef = useRef<string | null>(null);
  const isRevisionRef = useRef(false);
  const initialisedRef = useRef(false);
  const navigatingRef = useRef(false);
  const discardInFlightRef = useRef(false);
  const brainValidationTokenRef = useRef(0);
  const focusBrainWeightsRef = useRef(false);
  const focusOnStepChangeRef = useRef(false);
  const stepContentRef = useRef<HTMLElement | null>(null);
  const reviewRequestRef = useRef<AbortController | null>(null);
  const adviceRequestRef = useRef<AbortController | null>(null);
  const resumedReviewPageRef = useRef<RequestPage | null>(null);
  const initialPagePromiseRef = useRef<{ id: string; promise: Promise<RequestPage> } | null>(null);

  // Single mutable snapshot so queued saves always read the latest form values even if triggered in the same tick.
  const formRef = useRef<WizardFormSnapshot>({
    designation: null,
    jobFamilyId: null,
    salaryGradeId: null,
    jdAdditionalText: '',
    durationValue: null,
    resources: 1,
    preferredRouteCode: searchParams.get('preferredRoute'),
    answers: emptyAnswers(),
    budgetInput: null,
    countTouched: false,
  });

  const isReady = Boolean(catalog && !initialLoading && draftId);

  const applyScoring = useCallback((page: RequestPage) => {
    lineIdRef.current = page.lineId ?? page.lines?.[0]?.lineId ?? null;
    setScoringLines(
      page.lines?.length
        ? page.lines
        : page.lineId
          ? [{ lineId: page.lineId, roleName: page.roleName ?? page.role?.name, scoring: page.scoring, jobProfile: page.jobProfile }]
          : [],
    );
  }, []);

  // Step 1 catalog lookups (families, profiles, standard JD) & AI suggestions
  const {
    jobFamilies,
    jobFamiliesLoading,
    jobFamiliesNoneText,
    jobProfiles,
    jobProfilesLoading,
    jobProfilesNoneText,
    jd,
    jdLoading,
    jdError,
    retryJd,
    hydrateJdFromPage,
    resetForFamilyChange,
    suggestions,
    durationSuggestion,
  } = useStep1Data({
    draftId,
    step,
    initialLoading,
    catalog,
    jobFamilyId,
    designation,
    jdAdditionalText,
    getAnswers: () => formRef.current.answers,
    onSuggestedResources: (capped) => {
      if (formRef.current.countTouched) return;
      formRef.current.resources = capped;
      setResources(capped);
      setSuggestedCount(capped);
    },
  });

  const applyPage = useCallback((page: RequestPage) => {
    isRevisionRef.current = page.status === 'SENT_BACK';

    const savedStep = page.status === 'SENT_BACK' ? 4 : Math.min(4, Math.max(1, page.wizardStep));
    const initialStep = page.durationResetNotice ? Math.min(2, savedStep) : savedStep;
    const nextDesignation: DesignationSummary | null = page.role
      ? { id: page.role.id, code: page.role.code, name: page.role.name, summary: null }
      : null;
    const effectiveRoute = page.routeInMind ?? page.preferredRouteCode ?? null;
    const effectiveFamily = page.jobFamilyId ?? page.answers?.area?.id ?? null;
    const nextJdText = page.jdAdditionalText ?? page.jd?.additionalText ?? '';
    const nextAnswers = answersFromPage(page);
    const touched = page.resources !== 1;

    draftIdRef.current = page.id;
    stepRef.current = initialStep;
    formRef.current = {
      designation: nextDesignation,
      jobFamilyId: effectiveFamily,
      salaryGradeId: page.salaryGradeId ?? null,
      jdAdditionalText: nextJdText,
      durationValue: page.durationValue ?? null,
      resources: page.resources,
      preferredRouteCode: effectiveRoute,
      answers: nextAnswers,
      budgetInput: null,
      countTouched: touched,
    };

    setDraftId(page.id);
    setRequisitionNo(page.requisitionNo);
    setStep(initialStep);
    setDesignation(nextDesignation);
    setJobFamilyId(effectiveFamily);
    setFunctionalAreaSource(page.jobFamilySource ?? page.functionalAreaSource ?? null);
    setSalaryGradeId(page.salaryGradeId ?? null);
    setJobProfileSource(page.jobProfileSource ?? null);
    setJobProfile(page.jobProfile ?? page.lines?.[0]?.jobProfile ?? null);
    applyScoring(page);
    setOldDraftProfilePrompt(page.oldDraftProfilePrompt ?? null);
    hydrateJdFromPage(page.id, effectiveFamily, page.jd);
    setJdAdditionalText(nextJdText);
    setClearedRouteNotice(page.clearedRouteNotice ?? null);
    setDurationValue(page.durationValue ?? null);
    setDurationUnit(page.durationUnit ?? null);
    setDurationResetNotice(page.durationResetNotice ?? null);
    setResources(page.resources);
    setPreferredRouteCode(effectiveRoute);
    setCountTouched(touched);
    setAnswers(nextAnswers);
    setSavedBudget(page.budget ?? null);
    setBudgetInput(null);
  }, [applyScoring, hydrateJdFromPage]);

  // Serialized autosave queue with optimistic locking & conflict reload
  const {
    saveState,
    setSaveState,
    savedAt,
    conflictNotice,
    enqueueSave,
    scheduleSave,
    clearTimers,
    getVersion,
    setVersion,
    didSaveSucceed,
    hasSaveTimer,
    hasPendingTimer,
    waitForQueue,
  } = useDraftAutosave({
    getDraftId: () => draftIdRef.current,
    isRevision: () => isRevisionRef.current,
    isBlocked: () => !isReady || navigatingRef.current || discardInFlightRef.current,
    getCurrentStep: () => stepRef.current,
    onAfterSave: async (id) => {
      const selection = pendingVendors.current;
      if (!selection) return;
      if (!singleVendorReasonValid(selection)) return false;
      try {
        const saved = await saveRequestVendors(id, {
          vendorIds: selection.vendorIds,
          singleSourceReason: selection.vendorIds.length === 1 ? selection.singleSourceReason?.trim() ?? null : null,
        });
        setVendorRead(saved);
        if (pendingVendors.current === selection) {
          pendingVendors.current = undefined;
          setVendorSelection(undefined);
          setVendorSaveError(undefined);
        }
      } catch (error) {
        if (pendingVendors.current === selection) setVendorSaveError(error);
        throw error;
      }
    },
    onBeforeSave: () => {
      resumedReviewPageRef.current = null;
    },
    buildPayload: (stepValue, version) => {
      const form = formRef.current;
      return {
        version,
        wizardStep: stepValue,
        designationId: form.designation?.id ?? null,
        jobFamilyId: form.jobFamilyId,
        salaryGradeId: form.salaryGradeId ?? undefined,
        jdAdditionalText: form.jdAdditionalText,
        durationValue: form.durationValue,
        durationUnit: form.durationValue != null ? 'MONTH' : null,
        resources: Math.min(
          Math.max(1, form.resources),
          catalog?.limits.maxResources ?? Math.max(1, form.resources),
        ),
        preferredRouteCode: form.preferredRouteCode,
        routeInMind: form.preferredRouteCode,
        answers: draftAnswerInput(form.answers),
        budget: form.budgetInput ?? undefined,
      };
    },
    onSaveResult: (result: AutosaveDraftResult, sentPayload: AutosaveDraftInput) => {
      const form = formRef.current;
      const sameProfile =
        form.jobFamilyId === sentPayload.jobFamilyId &&
        form.salaryGradeId === (sentPayload.salaryGradeId ?? null) &&
        (form.designation?.id ?? null) === sentPayload.designationId;
      if (sameProfile) {
        if (result.salaryGradeId !== undefined) {
          formRef.current.salaryGradeId = result.salaryGradeId;
          setSalaryGradeId(result.salaryGradeId);
        }
        if (result.jobProfileSource !== undefined) {
          setJobProfileSource(result.jobProfileSource);
        }
        // First-time profile selection fills designation, level, and location on the backend.
        if (!sentPayload.salaryGradeId && result.salaryGradeId && result.profile) {
          const preset = result.profile;
          const presetDesignation: DesignationSummary = {
            id: preset.jobLevel.designationId,
            code: '',
            name: preset.jobLevel.name,
            summary: null,
          };
          const nextAnswers: AnswersState = {
            ...formRef.current.answers,
            level: { value: preset.category.categoryId, label: preset.category.code, source: 'USER' },
            location: { value: preset.deployment.deploymentId, label: preset.deployment.name, source: 'USER' },
          };
          formRef.current.designation = presetDesignation;
          formRef.current.answers = nextAnswers;
          setDesignation(presetDesignation);
          setAnswers(nextAnswers);
        }
        if (result.jobProfile !== undefined) setJobProfile(result.jobProfile);
        if (result.scoring !== undefined) {
          setScoringLines((lines) =>
            lines.map((line) => (line.lineId === lineIdRef.current ? { ...line, scoring: result.scoring } : line)),
          );
        }
      }
      if (result.jdNote && form.jdAdditionalText === sentPayload.jdAdditionalText) setJdNote(result.jdNote);
      if (result.budgetCleared && formRef.current.budgetInput === sentPayload.budget) {
        formRef.current.budgetInput = null;
        setBudgetInput(null);
        setSavedBudget(null);
      }
    },
    onConflictReload: async () => {
      const id = draftIdRef.current;
      if (!id) return;
      const page = await getRequestPage(id);
      setVersion(page.version);
      applyPage(page);
    },
  });

  const reloadLatest = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    const page = await getRequestPage(id);
    setVersion(page.version);
    applyPage(page);
  }, [applyPage, setVersion]);

  useEffect(() => {
    if (!draftId) return;
    const controller = new AbortController();
    void getRequestVendors(draftId, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setVendorRead(data); },
      () => { if (!controller.signal.aborted) setVendorLoadingError(true); },
    );
    return () => controller.abort();
  }, [draftId, vendorRetry]);

  // Pre-fetch the existing draft in parallel with the catalog on mount.
  useEffect(() => {
    if (!initialDraftId || initialPagePromiseRef.current?.id === initialDraftId) return;
    const promise = getRequestPage(initialDraftId);
    promise.catch(() => undefined);
    initialPagePromiseRef.current = { id: initialDraftId, promise };
  }, [initialDraftId]);

  useEffect(() => {
    if (!catalog || initialisedRef.current) return;
    initialisedRef.current = true;

    async function openDraft() {
      try {
        if (initialDraftId) {
          const pendingPage = initialPagePromiseRef.current?.id === initialDraftId
            ? initialPagePromiseRef.current.promise
            : getRequestPage(initialDraftId);
          const page = await pendingPage;
          if (page.wizardStep === 4 && !page.durationResetNotice) {
            resumedReviewPageRef.current = page;
          }
          setVersion(page.version);
          applyPage(page);
        } else {
          const created = await createDraft();
          draftIdRef.current = created.id;
          setVersion(created.version);
          stepRef.current = created.wizardStep;
          setDraftId(created.id);
          setRequisitionNo(created.requisitionNo);
          setStep(created.wizardStep);
          window.history.replaceState(null, '', `/app/requests/${created.id}/edit`);
        }
      } catch (error) {
        setLoadError(readApiError(error).message ?? 'Could not open the request. Try again.');
      } finally {
        setInitialLoading(false);
      }
    }

    void openDraft();
  }, [applyPage, setVersion, catalog, initialDraftId]);

  // If the user started on /requests/new?preferredRoute=..., persist that route once ready.
  useEffect(() => {
    if (isReady && !initialDraftId && formRef.current.preferredRouteCode && saveState === 'IDLE') {
      scheduleSave();
    }
  }, [isReady, initialDraftId, saveState, scheduleSave]);

  useEffect(() => () => {
    adviceRequestRef.current?.abort();
  }, []);

  // Budget options depend on saved Step 1–2 answers, so flush any pending save first.
  useEffect(() => {
    if (step !== 3 || !draftId) return;
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.resolve().then(async () => {
      if (signal.aborted) return;
      setBudgetOptionsLoading(true);
      setBudgetOptionsError(null);
      try {
        await enqueueSave(3);
        if (signal.aborted) return;
        if (!didSaveSucceed()) throw new Error('Could not save the draft.');
        const budgetAtRead = formRef.current.budgetInput;
        const [options, freshBudget] = await Promise.all([
          getBudgetOptions(draftId, signal),
          getBudget(draftId, signal).catch(() => null),
        ]);
        if (signal.aborted) return;
        setBudgetOptions(options);
        if (freshBudget) {
          setSavedBudget(freshBudget);
          if (formRef.current.budgetInput === budgetAtRead) {
            formRef.current.budgetInput = null;
            setBudgetInput(null);
          }
        }
      } catch {
        if (!signal.aborted) setBudgetOptionsError('Could not load grades and budget lines. Please try again.');
      } finally {
        if (!signal.aborted) setBudgetOptionsLoading(false);
      }
    });
    return () => controller.abort();
  }, [step, draftId, enqueueSave, didSaveSucceed, budgetRetry]);

  // Validation & step readiness calculations
  const hasUnavailable = useMemo(() => {
    if (!catalog) return false;
    return BRAIN_QUESTIONS.some((key) => {
      const chosen = answers[key];
      return Boolean(chosen && !optionsFor(catalog, key).some((option) => option.value === chosen.value));
    });
  }, [answers, catalog]);

  const problemsByStep = useMemo(() => {
    if (!catalog) return [];
    const input = { designationId: designation?.id ?? null, resources, limits: catalog.limits, catalog, answers };
    return WIZARD_STEPS.map(({ number }) =>
      stepProblems(number, input).filter(
        ({ key }) => !(number === 2 && salaryGradeId && (key === 'level' || key === 'location')),
      ),
    );
  }, [answers, catalog, designation, resources, salaryGradeId]);

  const currentFunding = budgetInput?.fundingType !== undefined ? budgetInput.fundingType : savedBudget?.fundingType;
  const currentGrades = useMemo(() => {
    const grades =
      budgetInput?.grades ??
      savedBudget?.grades ??
      savedBudget?.cost?.grades
        ?.filter((grade) => Boolean(grade.gradeId))
        .map((grade) => ({ gradeId: grade.gradeId!, resources: grade.resources }));
    if (grades) return grades;
    const profileGrade = budgetOptions?.grades.find((grade) => grade.isProfileGrade);
    return profileGrade && !jobProfile?.changed?.includes('GRADE')
      ? [{ gradeId: profileGrade.gradeId, resources }]
      : [];
  }, [budgetInput?.grades, savedBudget, budgetOptions, jobProfile, resources]);

  const currentLineId =
    budgetInput?.selectedBudgetLineId !== undefined
      ? budgetInput.selectedBudgetLineId
      : savedBudget?.lines.length === 1
        ? savedBudget.lines[0].budgetLineId
        : null;
  const currentReason = budgetInput?.additionalBudgetReason ?? savedBudget?.additionalBudgetReason ?? '';

  const budgetValidation = useMemo(
    () =>
      validateWizardBudget({
        options: budgetOptions,
        grades: currentGrades,
        resources,
        fundingType: currentFunding,
        selectedLineId: currentLineId,
        savedLines: savedBudget?.lines,
        reason: currentReason,
      }),
    [budgetOptions, currentGrades, resources, currentFunding, currentLineId, savedBudget?.lines, currentReason],
  );
  const budgetProblems = step === 3 ? budgetValidation.problems : [];

  const stepSpecificProblems = useMemo(() => {
    const extra: Array<{ key: string; message: string }> = [];
    if (step === 1) {
      if (!jobFamilyId) {
        extra.push({ key: 'jobFamilyId', message: jobFamiliesNoneText || 'Choose the job family for this role.' });
      } else if (!salaryGradeId) {
        extra.push({ key: 'salaryGradeId', message: jobProfilesNoneText || 'Choose the job profile for this role.' });
      }
      if (jobFamilyId && jd && !jd.standard && jd.additionalMinChars > 0) {
        if (jdAdditionalText.trim().length < jd.additionalMinChars) {
          extra.push({
            key: 'jdAdditionalText',
            message: `Add at least ${jd.additionalMinChars} characters describing this role.`,
          });
        }
      }
      const disabledSet = new Set((catalog?.disabledRoutes ?? []).map((r) => r.toUpperCase()));
      if (!preferredRouteCode) {
        extra.push({ key: 'routeInMind', message: 'Choose the route you had in mind, or Not sure.' });
      } else if (preferredRouteCode !== 'NOT_SURE' && disabledSet.has(preferredRouteCode.toUpperCase())) {
        extra.push({ key: 'routeInMind', message: 'The selected route is not available here.' });
      }
    }
    if (step === 2 && (durationValue == null || !durationUnit)) {
      extra.push({ key: 'duration', message: 'Choose an engagement period.' });
    }
    return extra;
  }, [
    step,
    jobFamilyId,
    jobFamiliesNoneText,
    jobProfilesNoneText,
    jd,
    salaryGradeId,
    jdAdditionalText,
    preferredRouteCode,
    catalog?.disabledRoutes,
    durationValue,
    durationUnit,
  ]);

  const catalogProblems = problemsByStep[step - 1] ?? [];
  // Step 2 uses the engagement slider in place of the catalog duration question.
  const currentProblems = step === 2 ? catalogProblems.filter(({ key }) => key !== 'duration') : catalogProblems;
  const allProblems = [...currentProblems, ...stepSpecificProblems, ...budgetProblems];
  const vendorReasonIncomplete = vendorSelection != null && !singleVendorReasonValid(vendorSelection);
  const currentStepValid = allProblems.length === 0 && (step !== 1 || !vendorReasonIncomplete) && (step !== 3 || budgetValidation.complete);

  const completedSteps = useMemo(() => {
    const completed = new Set<number>();
    for (let number = 1; number <= 3; number += 1) {
      if (problemsByStep[number - 1]?.length === 0 && (number !== 3 || budgetValidation.complete)) {
        completed.add(number);
      }
    }
    return completed;
  }, [problemsByStep, budgetValidation.complete]);

  // Step 4: Load validation issues (and reuse resumed Step 4 draft without a redundant write).
  const loadReview = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    reviewRequestRef.current?.abort();
    const controller = new AbortController();
    reviewRequestRef.current = controller;
    setReviewLoading(true);
    setReviewFailure(null);

    const resumed =
      !hasSaveTimer() &&
      resumedReviewPageRef.current?.version === getVersion()
        ? resumedReviewPageRef.current
        : null;
    clearTimers();

    try {
      if (!resumed) {
        await enqueueSave(4);
        if (controller.signal.aborted) return;
        if (!didSaveSucceed()) {
          setReviewFailure('Your changes could not be saved. Retry the review to save and check them.');
          return;
        }
      }
      const [page, validation] = await Promise.all([
        resumed ?? getRequestPage(id, controller.signal),
        validateDraft(id, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      setVersion(page.version);
      setSavedBudget(page.budget ?? null);
      applyScoring(page);
      setReviewIssues(validation.items);
      if (resumed) {
        resumedReviewPageRef.current = null;
        setSaveState('SAVED');
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      setReviewFailure(readApiError(error).message ?? 'Could not check the request. Try again.');
    } finally {
      if (!controller.signal.aborted) setReviewLoading(false);
    }
  }, [applyScoring, clearTimers, didSaveSucceed, enqueueSave, getVersion, hasSaveTimer, setSaveState, setVersion]);

  useEffect(() => {
    if (step !== 4 || !isReady) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadReview();
    });
    return () => {
      cancelled = true;
      reviewRequestRef.current?.abort();
    };
  }, [step, isReady, loadReview]);

  // Scroll the shell container to top and move focus to the new step heading on navigation.
  useEffect(() => {
    if (!focusOnStepChangeRef.current) return;
    focusOnStepChangeRef.current = false;
    document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'instant' });
    if (step === 2 && focusBrainWeightsRef.current) return;
    const heading = stepContentRef.current?.querySelector<HTMLElement>('[data-wizard-step-heading]');
    (heading ?? stepContentRef.current)?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    if (step !== 2 || !focusBrainWeightsRef.current) return;
    const panel = document.querySelector<HTMLElement>('[data-testid="brain-scoring-weights"]');
    if (!panel) return;
    focusBrainWeightsRef.current = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }, [step, scoringLines]);

  const checkBrain = useCallback(
    async (id: string, flush = false) => {
      const token = ++brainValidationTokenRef.current;
      const checkedAnswers = formRef.current.answers;
      const checkedDuration = formRef.current.durationValue;
      setBrainValidating(true);
      try {
        if (flush) {
          await enqueueSave(2);
          if (!didSaveSucceed()) return false;
        } else {
          await waitForQueue();
        }
        const validation = await validateDraft(id);
        if (token !== brainValidationTokenRef.current) return false;
        const issues = validation.items.filter((item) => item.step === 2);
        setBrainIssues(
          issues.filter(({ question }) => {
            if (question === 'duration') return formRef.current.durationValue === checkedDuration;
            const answerKey = BRAIN_QUESTIONS.find((key) => key === question);
            return !answerKey || formRef.current.answers[answerKey] === checkedAnswers[answerKey];
          }),
        );
        return (
          issues.length === 0 &&
          (!flush || (formRef.current.answers === checkedAnswers && formRef.current.durationValue === checkedDuration))
        );
      } catch (error) {
        if (token === brainValidationTokenRef.current) {
          setBrainIssues([
            {
              step: 2,
              question: 'brain',
              code: 'BRAIN_UNAVAILABLE',
              message: readApiError(error).message ?? 'Could not validate Brain. Try again.',
            },
          ]);
        }
        return false;
      } finally {
        if (token === brainValidationTokenRef.current) setBrainValidating(false);
      }
    },
    [enqueueSave, didSaveSucceed, waitForQueue],
  );

  useEffect(() => {
    if (step !== 2 || !draftId) return;
    const timer = window.setTimeout(() => {
      void checkBrain(draftId);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [step, draftId, checkBrain]);

  // Navigation handlers
  function goToStep(nextStep: number) {
    if (weightsBusy || presetPending || (stepRef.current === 1 && vendorReasonIncomplete) || navigatingRef.current || discardInFlightRef.current || nextStep === stepRef.current) {
      return;
    }
    focusOnStepChangeRef.current = true;
    resumedReviewPageRef.current = null;
    stepRef.current = nextStep;
    setAdviceSession(null);
    setRouteAdvice(null);
    setVendorReviewRoute(undefined);
    setStep(nextStep);
    if (isReady && nextStep < 3) void enqueueSave(nextStep);
  }

  async function handleContinue() {
    if (!currentStepValid) {
      if (step === 1 && allProblems[0]) setStep1Error(allProblems[0].message);
      return;
    }
    setStep1Error(null);
    clearTimers();
    if ((step === 1 && pendingVendors.current) || step === 2) {
      if (navigatingRef.current) return;
      navigatingRef.current = true;
      try {
        if (step === 2 && draftId) {
          if (!(await checkBrain(draftId, true))) return;
        } else {
          await enqueueSave(step);
          if (!didSaveSucceed()) return;
        }
      } finally {
        navigatingRef.current = false;
      }
    }
    if (returnToReview) {
      setReturnToReview(false);
      goToStep(4);
      return;
    }
    if (step < 4) goToStep(step + 1);
  }

  function handleBack() {
    if (returnToReview) {
      setReturnToReview(false);
      goToStep(4);
      return;
    }
    if (step > 1) goToStep(step - 1);
  }

  function handleEditStep(target: number) {
    setReturnToReview(true);
    goToStep(target);
  }

  function retrySave() {
    if (navigatingRef.current || discardInFlightRef.current) return;
    clearTimers();
    if (stepRef.current === 4) void loadReview();
    else void enqueueSave(stepRef.current);
  }

  // Form change handlers
  function handlePickDesignation(picked: DesignationSummary) {
    const prevId = formRef.current.designation?.id;
    formRef.current.designation = picked;
    setDesignation(picked);
    if (prevId && prevId !== picked.id && formRef.current.jdAdditionalText.trim().length > 0) {
      setJdNote('Check your additional text still fits the new role.');
    }
    scheduleSave();
  }

  function handleJobFamilyChange(nextFamilyId: string) {
    const prevFamily = formRef.current.jobFamilyId;
    const normalized = nextFamilyId || null;
    formRef.current.jobFamilyId = normalized;
    setJobFamilyId(normalized);
    setFunctionalAreaSource('MANUAL');

    if (prevFamily !== nextFamilyId) {
      const name = jobFamilies.find((family) => family.jobFamilyId === nextFamilyId)?.familyName;
      setFamilyWeightNotice(prevFamily && name ? `Scoring weights will use the defaults for ${name}.` : null);
      resetForFamilyChange();
      formRef.current.salaryGradeId = null;
      formRef.current.designation = null;
      setSalaryGradeId(null);
      setJobProfileSource(null);
      setJobProfile(null);
      setScoringLines([]);
      setDesignation(null);
      if (prevFamily && formRef.current.jdAdditionalText.trim().length > 0) {
        setJdNote('Check your additional text still fits the new role.');
      }
    }
    scheduleSave();
  }

  async function updatePreset(change: () => Promise<void>) {
    if (presetPending) return;
    clearTimers();
    setPresetPending(true);
    setPresetError(null);
    try {
      await change();
      await reloadLatest();
      setBudgetRetry((v) => v + 1);
    } catch (error) {
      setPresetError(
        readApiError(error).message ?? (error instanceof Error ? error.message : 'Could not update the job profile preset.'),
      );
    } finally {
      setPresetPending(false);
    }
  }

  function handlePickJobProfile(prof: RequestJobProfileItem, trigger: HTMLButtonElement) {
    const priorGrade = formRef.current.salaryGradeId;
    if (priorGrade?.toLowerCase() === prof.salaryGradeId.toLowerCase()) return;
    const apply = () =>
      updatePreset(async () => {
        formRef.current.salaryGradeId = prof.salaryGradeId;
        await enqueueSave(stepRef.current);
        if (!didSaveSucceed()) {
          formRef.current.salaryGradeId = priorGrade;
          throw new Error('Could not save the selected job profile.');
        }
      });

    if (priorGrade) {
      confirm(
        {
          title: 'Change job profile?',
          description: `This replaces job level, Level, Location and grade with ${prof.profileName ?? prof.jobLevel.name}’s. Continue?`,
          confirmLabel: 'Change profile',
        },
        apply,
      )(trigger);
    } else {
      void apply();
    }
  }

  function handleResetPreset(field: PresetField) {
    const id = draftIdRef.current;
    const line = lineIdRef.current;
    if (!id || !line) return;
    void updatePreset(async () => {
      await enqueueSave(stepRef.current);
      if (!didSaveSucceed()) throw new Error('Could not save the draft before resetting.');
      await resetProfileField(id, line, field);
    });
  }

  function handleWeightsSaved(lineId: string, scoring: LineScoring) {
    setScoringLines((lines) => lines.map((line) => (line.lineId === lineId ? { ...line, scoring } : line)));
    if (draftId) void checkBrain(draftId);
  }

  function handleJdAdditionalChange(value: string) {
    formRef.current.jdAdditionalText = value;
    setJdAdditionalText(value);
    scheduleSave();
  }

  function handleDurationChange(stop: DurationStop) {
    formRef.current.durationValue = stop.value;
    setDurationValue(stop.value);
    setDurationUnit(stop.unit);
    setDurationResetNotice(null);
    setBrainIssues((items) => items.filter((item) => item.question !== 'duration'));
    scheduleSave();
  }

  function handleResourcesChange(value: number) {
    const next = Math.max(value, 0);
    formRef.current.resources = next;
    formRef.current.countTouched = true;
    setResources(next);
    setCountTouched(true);
    setSuggestedCount(null);
    scheduleSave();
  }

  function handleRouteChange(value: string | null) {
    formRef.current.preferredRouteCode = value;
    setPreferredRouteCode(value);
    scheduleSave();
  }

  function updateAnswer(key: AnswerKey, answer: AnswersState[AnswerKey]) {
    const next = { ...formRef.current.answers, [key]: answer };
    formRef.current.answers = next;
    setAnswers(next);
    setBrainIssues((items) => items.filter((item) => item.question !== key));
    scheduleSave();
  }

  const handleBudgetChange = useCallback(
    (nextBudget: BudgetAutosaveInput) => {
      formRef.current.budgetInput = nextBudget;
      setBudgetInput(nextBudget);
      scheduleSave();
    },
    [scheduleSave],
  );

  const handleSelectAutomaticallyAgain = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    setAutoRunning(true);
    clearTimers();
    const budgetBeforeAuto = formRef.current.budgetInput;
    try {
      await waitForQueue();
      const nextBudget = await runBudgetAuto(id);
      setSavedBudget(nextBudget);
      if (formRef.current.budgetInput === budgetBeforeAuto) {
        formRef.current.budgetInput = null;
        setBudgetInput(null);
      }
      setBudgetRetry((v) => v + 1);
    } finally {
      setAutoRunning(false);
    }
  }, [clearTimers, waitForQueue]);

  const refreshAdviceReview = useCallback(() => {
    setAdviceSession(null);
    setRouteAdvice(null);
    setAdviceError('Your request changed. Review it and get fresh advice.');
    const id = draftIdRef.current;
    if (!id) return;
    setReviewIssues(null);
    setReviewFailure(null);
    reviewRequestRef.current?.abort();
    const controller = new AbortController();
    reviewRequestRef.current = controller;
    setReviewLoading(true);
    void Promise.all([getRequestPage(id, controller.signal), validateDraft(id, controller.signal)])
      .then(([page, validation]) => {
        if (controller.signal.aborted) return;
        setVersion(page.version);
        applyPage(page);
        setReviewIssues(validation.items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setReviewFailure('Could not reload this request. Try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewLoading(false);
      });
  }, [applyPage, setVersion]);

  const handleAdviceResult = useCallback(
    (result: RouteAdvice) => {
      setRouteAdvice(result);
      if (draftId) void getRequestPage(draftId).then(applyScoring).catch(() => undefined);
    },
    [applyScoring, draftId],
  );

  let adviceBlocker = preparingAdvice === 'analysing' ? 'FLEXIS is reviewing the request…' : null;
  if (preparingAdvice === 'saving' || saveState === 'SAVING' || weightsBusy) {
    adviceBlocker = 'Saving your changes…';
  } else if (saveState === 'ERROR') {
    adviceBlocker = 'Your changes need to be saved before getting advice.';
  } else if (saveState === 'CONFLICT') {
    adviceBlocker = 'Review the draft conflict notice before continuing.';
  } else if (reviewFailure) {
    adviceBlocker = 'Retry the review before getting advice.';
  } else if (reviewLoading || !reviewIssues) {
    adviceBlocker = 'Checking the request…';
  } else if (reviewIssues.length) {
    adviceBlocker = reviewIssues[0].message;
  } else if (hasUnavailable) {
    adviceBlocker = 'Replace the unavailable Brain answer before getting advice.';
  }
  const adviceDisabled = adviceBlocker !== null;

  async function handleGetAdvice() {
    if (adviceSession || adviceDisabled || navigatingRef.current) return;
    setPreparingAdvice('saving');
    navigatingRef.current = true;
    setAdviceError(null);
    setInitialAdviceFailure(null);
    clearTimers();

    try {
      const id = draftIdRef.current;
      if (!id) throw new Error('Missing draft');

      if (saveState !== 'SAVED') {
        await enqueueSave(4);
        if (!didSaveSucceed()) throw new Error('Could not save the draft.');
      }
      setPreparingAdvice('analysing');
      const controller = new AbortController();
      adviceRequestRef.current = controller;

      // Minimum 500ms analysis animation prevents jarring flashes on fast responses.
      const [outcome] = await Promise.all([
        requestAdvice(id, controller.signal).then(
          (result) => ({ result, failure: null }),
          (error: unknown) => ({ result: null, failure: readApiError(error) }),
        ),
        new Promise((resolve) => setTimeout(resolve, 500)),
      ]);
      if (controller.signal.aborted) return;
      if (outcome.result?.stale) {
        refreshAdviceReview();
        return;
      }

      const latest = await getRequestPage(id, controller.signal);
      if (controller.signal.aborted) return;

      setInitialAdviceFailure(outcome.failure);
      setVersion(latest.version);
      setSavedBudget(latest.budget ?? null);
      applyScoring(latest);
      if (outcome.result) setRouteAdvice(outcome.result);
      setAdviceSession(latest);
    } catch {
      if (!adviceRequestRef.current?.signal.aborted) {
        setAdviceError('Could not open route advice. Try again.');
      }
    } finally {
      adviceRequestRef.current = null;
      setPreparingAdvice(null);
      navigatingRef.current = false;
    }
  }

  async function handleDiscard() {
    const id = draftIdRef.current;
    if (!id || discardInFlightRef.current) return;
    discardInFlightRef.current = true;
    const hadPendingSave = hasPendingTimer();
    clearTimers();
    setDiscardError(null);
    setDiscarding(true);
    try {
      await waitForQueue();
      await discardDraft(id);
      router.push('/app/requests');
    } catch {
      discardInFlightRef.current = false;
      setDiscardError('Could not discard this draft. Try again or keep the draft.');
      setDiscarding(false);
      if (hadPendingSave) scheduleSave();
    }
  }

  // Loading & error gates
  if (!catalog && !catalogError) {
    return (
      <SidebarInsetLoader
        label="Loading the request catalog"
        sublabel="Please wait while we load data from the request catalog"
        placement="below-header"
        variant="grid"
      />
    );
  }

  const failure = catalogError ?? loadError;
  if (failure) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-16 text-center">
        <p role="alert" className="rounded-xl bg-danger/10 p-4 text-sm text-danger">
          {failure}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[44px] rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!catalog || initialLoading || !draftId) {
    return (
      <SidebarInsetLoader
        label="Preparing your draft"
        sublabel="Please wait while we prepare your draft"
        placement="below-header"
        variant="grid"
      />
    );
  }

  const presetProps = { profile: jobProfile, onReset: handleResetPreset, resetting: presetPending };
  const selectedRouteSummary =
    preferredRouteCode === 'NOT_SURE'
      ? 'Not sure'
      : catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.routeName ?? preferredRouteCode;
  const durationLabelSummary =
    durationValue && durationUnit
      ? `${durationValue} ${durationUnit === 'WEEK' ? (durationValue === 1 ? 'wk' : 'wks') : (durationValue === 1 ? 'mo' : 'mos')}`
      : null;

  const brainScoring = scoringLines.map(
    (line) =>
      line.scoring && (
        <BrainScoringWeights
          key={line.lineId}
          role={scoringLines.length > 1 ? line.roleName : null}
          scoring={line.scoring}
          actions={{
            requestId: draftId,
            lineId: line.lineId,
            issues: brainIssues,
            onBusy: (busy) => setWeightWork((work) => ({ ...work, [line.lineId]: busy })),
            onSaved: (scoring) => handleWeightsSaved(line.lineId, scoring),
          }}
        />
      ),
  );
  const scoringReview = scoringLines.map(
    (line) =>
      line.scoring && (
        <ScoringWeights
          key={line.lineId}
          role={scoringLines.length > 1 ? line.roleName : null}
          scoring={line.scoring}
          review
          onEdit={() => {
            focusBrainWeightsRef.current = true;
            handleEditStep(2);
          }}
        />
      ),
  );
  const brainWeightIssue = brainIssues.find(({ question }) => question === 'scoring');

  const descriptionComplete = Boolean(jd && (!jd.missingText || jdAdditionalText.trim().length >= jd.additionalMinChars));
  const pickedVendors = vendorSelection ?? (vendorRead && vendorSelectionFrom(vendorRead));
  const vendorRouteIgnored = vendorReviewRoute
    ? !['X', 'I', 'L', 'E'].includes(vendorReviewRoute)
    : vendorRead?.routeUsesVendors === false;
  const reviewVendors = vendorRead && pickedVendors && {
    names: [...new Map([...vendorRead.chosen, ...vendorRead.available].map((vendor) => [vendor.vendorId, vendor])).values()]
      .filter((vendor) => pickedVendors.vendorIds.includes(vendor.vendorId)).map((vendor) => vendor.name),
    singleSourceReason: pickedVendors.vendorIds.length === 1 ? pickedVendors.singleSourceReason : null,
    ignoredText: vendorRouteIgnored ? ignoredVendorText : null,
  };

  return (
    <div className="flex min-h-screen flex-col justify-between">
      <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-4 sm:px-6 sm:py-6 pb-28">
        {conflictNotice && (
          <div
            data-testid="version-conflict-banner"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 p-4 text-xs text-danger"
          >
            <span>{conflictNotice}</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] rounded bg-danger px-3 font-semibold text-destructive-foreground"
            >
              Reload the page
            </button>
          </div>
        )}

        <div className={step === 4 ? 'flex flex-col gap-5' : 'flex flex-col items-start gap-6 lg:flex-row'}>
          <WizardRail
            currentStep={step}
            completedSteps={completedSteps}
            answers={answers}
            budgetStatus={{
              gradesDone: currentGrades.length > 0 && !budgetProblems.some((p) => p.key === 'grades'),
              fundingDone:
                Boolean(currentFunding) &&
                !budgetProblems.some((p) => p.key === 'fundingType' || p.key === 'reason' || p.key === 'lines'),
            }}
            summary={{
              roleName: designation?.name ?? null,
              resources,
              routeName: selectedRouteSummary,
              durationLabel: durationLabelSummary,
            }}
            onStepClick={(target) => {
              if (returnToReview) setReturnToReview(false);
              goToStep(target);
            }}
          />

          <section
            ref={stepContentRef}
            tabIndex={-1}
            aria-label={WIZARD_STEPS[step - 1]?.label}
            className={`w-full min-w-0 flex-1 space-y-6 ${styles.editor}`}
          >
            {presetError && <p role="alert" className="text-sm text-destructive">{presetError}</p>}

            {step === 1 && (
              <>
                <StepNeed completedChecks={[jobFamilyId, salaryGradeId, descriptionComplete, preferredRouteCode].filter(Boolean).length}>
                  <NeedRoleSection
                    {...presetProps}
                    designation={designation}
                    jobFamilyId={jobFamilyId}
                    functionalAreaSource={functionalAreaSource}
                    jobFamilies={jobFamilies}
                    familyWeightNotice={familyWeightNotice}
                    jobFamiliesLoading={jobFamiliesLoading}
                    jobFamiliesNoneText={jobFamiliesNoneText}
                    jobProfiles={jobProfiles}
                    jobProfilesLoading={jobProfilesLoading}
                    jobProfilesNoneText={jobProfilesNoneText}
                    salaryGradeId={salaryGradeId}
                    jobProfileSource={jobProfileSource}
                    oldDraftProfilePrompt={oldDraftProfilePrompt}
                    step1Error={step1Error}
                    onPickDesignation={handlePickDesignation}
                    onPickJobProfile={presetPending ? undefined : handlePickJobProfile}
                    onJobFamilyChange={handleJobFamilyChange}
                  />
                  <NeedDescriptionSection
                    completed={descriptionComplete}
                    jd={jd}
                    jdLoading={jdLoading}
                    jdError={jdError}
                    onRetryJd={retryJd}
                    jdAdditionalText={jdAdditionalText}
                    jdNote={jdNote}
                    onJdAdditionalChange={handleJdAdditionalChange}
                  />
                  {clearedRouteNotice && <p role="status" data-testid="cleared-route-notice" className="text-sm text-muted-foreground">{clearedRouteNotice}</p>}
                  <NeedHeadcountRouteSection
                    limits={catalog.limits}
                    routes={catalog.routes}
                    disabledRoutes={catalog.disabledRoutes}
                    resources={resources}
                    suggestedCount={countTouched ? null : suggestedCount}
                    preferredRouteCode={preferredRouteCode}
                    onResourcesChange={handleResourcesChange}
                    onPreferredRouteChange={handleRouteChange}
                  />
                </StepNeed>
                <RequestVendorsPanel
                  data={vendorRead}
                  selection={vendorSelection}
                  error={vendorSaveError}
                  loading={!vendorRead && !vendorLoadingError}
                  unavailable={vendorLoadingError}
                  onRetry={() => { setVendorLoadingError(false); setVendorRetry((value) => value + 1); }}
                  onChange={(selection) => {
                    pendingVendors.current = selection;
                    setVendorSelection(selection);
                    setVendorSubmitError('');
                    setVendorSaveError(undefined);
                    scheduleSave();
                  }}
                />
              </>
            )}

            {step === 2 && (
              <StepCards
                catalog={catalog}
                data={{
                  ...presetProps,
                  answers,
                  durationValue,
                  durationUnit,
                  durationResetNotice,
                  durationSuggestion,
                  durationIssue: brainIssues.find(({ question }) => question === 'duration')?.message,
                  scoringPanel: brainScoring,
                  validationIssues: brainIssues.filter(({ question }) => question !== 'duration' && question !== 'scoring'),
                  step1Summary: {
                    roleName: designation?.name ?? jobProfile?.profileName ?? null,
                    resources,
                    routeName: selectedRouteSummary ?? answers.level?.label ?? null,
                  },
                }}
                actions={{
                  onReset: handleResetPreset,
                  onSelect: (key, value, label) => updateAnswer(key, value === '' ? null : { value, label, source: 'USER' }),
                  onDurationChange: handleDurationChange,
                }}
              />
            )}

            {step === 3 && (
              <StepBudget
                {...presetProps}
                resources={resources}
                roleName={designation?.name}
                levelName={answers.level?.label}
                locationName={answers.location?.label}
                options={budgetOptions}
                optionsLoading={budgetOptionsLoading}
                optionsError={budgetOptionsError}
                onRetryOptions={() => setBudgetRetry((v) => v + 1)}
                savedBudget={savedBudget}
                draftBudget={budgetInput}
                onBudgetChange={handleBudgetChange}
                onSelectAutomaticallyAgain={handleSelectAutomaticallyAgain}
                autoRunning={autoRunning}
              />
            )}

            {step === 4 && (
              <>
                {adviceError && <p role="alert" className="text-sm text-destructive">{adviceError}</p>}
                {searchParams.get('adviceChanged') === '1' && (
                  <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                    Your request changed. Review it and get fresh advice.
                  </p>
                )}
                {preparingAdvice && (
                  <AdviceLoadingDialog
                    saving={preparingAdvice === 'saving'}
                    onStopWaiting={preparingAdvice === 'analysing' ? () => adviceRequestRef.current?.abort() : undefined}
                  />
                )}
                <StepReview
                  catalog={catalog}
                  answers={answers}
                  role={designation}
                  roleName={designation?.name}
                  jobFamilyId={jobFamilyId}
                  profile={jobProfile}
                  jd={jd}
                  jdAdditionalText={jdAdditionalText}
                  durationValue={durationValue}
                  durationUnit={durationUnit}
                  resources={resources}
                  preferredRouteCode={preferredRouteCode}
                  requisitionNo={requisitionNo}
                  advice={routeAdvice}
                  scoringPanel={adviceSession ? null : scoringReview}
                  vendorRow={(reviewVendors || vendorSubmitError) && (
                    <div ref={vendorReviewRow} tabIndex={-1} aria-label="Vendors" className="flex min-w-0 flex-wrap items-start justify-between gap-3 border-t pt-3">
                      <div className="min-w-0 space-y-1">
                        {reviewVendors && (reviewVendors.ignoredText
                          ? <p className="text-sm">{reviewVendors.ignoredText}</p>
                          : reviewVendors.names.length
                          ? <RequestVendorNames vendors={reviewVendors} />
                          : <p className="text-sm"><strong>Vendors:</strong> None selected.</p>)}
                        {vendorSubmitError && <p role="alert" className="text-sm text-destructive">{vendorSubmitError}</p>}
                      </div>
                      {!reviewVendors?.ignoredText && <Button variant="outline" className="min-h-11" onClick={() => handleEditStep(1)}>Change</Button>}
                    </div>
                  )}
                  advicePanel={
                    adviceSession && (
                      <AdviceScreen
                        draft={adviceSession}
                        catalog={catalog}
                        initialAdvice={routeAdvice ?? adviceSession.advice}
                        initialFailure={initialAdviceFailure}
                        onAdvice={handleAdviceResult}
                        onEdit={handleEditStep}
                        onRefresh={refreshAdviceReview}
                        onRouteChange={setVendorReviewRoute}
                        onVendorError={(message) => {
                          setVendorSubmitError(message);
                          requestAnimationFrame(() => vendorReviewRow.current?.focus());
                        }}
                        onSelectAutomaticallyAgain={handleSelectAutomaticallyAgain}
                      />
                    )
                  }
                  budget={savedBudget}
                  items={reviewIssues ?? []}
                  loading={reviewLoading || (reviewIssues === null && !reviewFailure)}
                  reviewFailure={reviewFailure}
                  onRetryReview={retrySave}
                  hasUnavailable={hasUnavailable}
                  onEditStep={handleEditStep}
                />
              </>
            )}
          </section>
        </div>
      </div>

      <FloatingSuggestionsPanel
        catalog={catalog}
        suggestions={suggestions}
        answers={answers}
        onApply={(key, value, label) => updateAnswer(key, { value, label, source: 'EXTRACTED' })}
        onJumpToQuestion={(key) => {
          if (BRAIN_QUESTIONS.includes(key) && step !== 2) goToStep(2);
        }}
      />

      <WizardToolbar
        draftId={draftId}
        requisitionNo={requisitionNo}
        currentStep={step}
        returnToReview={returnToReview}
        saveStatus={saveState}
        savedAt={savedAt}
        onRetrySave={retrySave}
        continueDisabled={
          step === 4
            ? adviceDisabled
            : !currentStepValid || (step === 2 && Boolean(weightsBusy || brainValidating || brainWeightIssue))
        }
        continueLabel={step === 4 ? 'Get FLEXIS advice' : returnToReview ? 'Update and return to Review' : 'Continue'}
        validationMessage={step === 4 ? adviceBlocker : allProblems[0]?.message ?? (step === 1 && vendorReasonIncomplete ? 'Enter a reason for selecting one vendor.' : undefined)}
        onBack={handleBack}
        onContinue={step === 4 ? (adviceSession ? undefined : handleGetAdvice) : handleContinue}
        onDiscard={() => {
          setDiscardError(null);
          setDiscardOpen(true);
        }}
      />

      <DiscardModal
        isOpen={discardOpen}
        isDiscarding={discarding}
        error={discardError}
        requisitionNo={requisitionNo}
        onConfirm={() => void handleDiscard()}
        onCancel={() => setDiscardOpen(false)}
      />
    </div>
  );
}
