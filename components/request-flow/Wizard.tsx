"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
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
} from '@/lib/request-flow/api';
import type {
  AnswerKey,
  BudgetAutosaveInput,
  DesignationSummary,
  DurationStop,
  LineScoring,
  PresetField,
  RequestJobProfileItem,
  RequestPage,
  RouteAdvice,
} from '@/lib/request-flow/types';
import {
  BRAIN_QUESTIONS,
  optionsFor,
  stepProblems,
  type AnswersState,
} from '@/lib/request-flow/answers';
import { validateWizardBudget } from '@/lib/request-flow/wizard-budget-validation';
import SidebarInsetLoader from '../ui/sidebarinsetloader';
import { FloatingSuggestionsPanel } from './FloatingSuggestionsPanel';
import styles from './RequestEditor.module.css';
import { BrainScoringWeights, ScoringWeights } from './ScoringWeights';
import { Button } from '@/components/ui/button';
import { RequestVendorNames, RequestVendorsPanel } from './RequestVendors';
import {
  getRequestVendors, ignoredVendorText, saveRequestVendors, singleVendorReasonValid, vendorSelectionFrom,
  type RequestVendors, type VendorSelection,
} from '@/lib/request-flow/vendors';
import { StepNeed } from './StepNeed';
import { NeedRoleSection } from './steps/NeedRoleSection';
import { NeedDescriptionSection } from './steps/NeedDescriptionSection';
import { NeedHeadcountRouteSection } from './steps/NeedHeadcountRouteSection';
import { StepReview } from './StepReview';
import { WizardRail, WIZARD_STEPS } from './WizardRail';
import { WizardToolbar } from './WizardToolbar';
import { useDraftAutosave } from './useDraftAutosave';
import { useStep1Data } from './useStep1Data';
import {
  buildAutosavePayload,
  createInitialWizardState,
  wizardReducer,
  type WizardAction,
} from './wizardReducer';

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

  const [state, rawDispatch] = useReducer(
    wizardReducer,
    searchParams.get('preferredRoute'),
    createInitialWizardState,
  );
  useEffect(() => {
    if (!state.draftId) return;
    const controller = new AbortController();
    void getRequestVendors(state.draftId, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setVendorRead(data); },
      () => { if (!controller.signal.aborted) setVendorLoadingError(true); },
    );
    return () => controller.abort();
  }, [state.draftId, vendorRetry]);

  // Keep a synchronous mirror so queued autosaves always read same-tick updates.
  const stateRef = useRef(state);
  const dispatch = useCallback((action: WizardAction) => {
    stateRef.current = wizardReducer(stateRef.current, action);
    rawDispatch(action);
  }, []);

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

  const [draftScoringTotal, setDraftScoringTotal] = useState<Record<string, number>>({});
  const hasInvalidScoringTotal = state.scoringLines.some((line) => {
    if (!line.scoring || line.scoring.state === 'FAMILY_NOT_SET') return false;
    const total = draftScoringTotal[line.lineId] ?? line.scoring.totalPct;
    return line.scoring.state === 'TOTAL_NOT_100' || Math.abs(total - 100) > 0.01;
  });
  const firstScoringLine = state.scoringLines.find((line) => line.scoring && line.scoring.state !== 'FAMILY_NOT_SET');
  const activeScoringTotal = firstScoringLine?.scoring
    ? (draftScoringTotal[firstScoringLine.lineId] ?? firstScoringLine.scoring.totalPct)
    : null;

  const brainWeightIssue = state.brainIssues.find(({ question }) => question === 'scoring');

  const isReady = Boolean(catalog && !state.initialLoading && state.draftId);
  const weightsBusy = Object.values(state.weightWork).some(Boolean);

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
    draftId: state.draftId,
    step: state.step,
    initialLoading: state.initialLoading,
    catalog,
    jobFamilyId: state.jobFamilyId,
    designation: state.designation,
    jdAdditionalText: state.jdAdditionalText,
    getAnswers: () => stateRef.current.answers,
    onSuggestedResources: (count) => dispatch({ type: 'SET_SUGGESTED_RESOURCES', count }),
  });

  const applyPage = useCallback(
    (page: RequestPage) => {
      if (page.status === 'SENT_BACK') isRevisionRef.current = true;
      const effectiveFamily = page.jobFamilyId ?? page.answers?.area?.id ?? null;
      hydrateJdFromPage(page.id, effectiveFamily, page.jd);
      dispatch({ type: 'APPLY_PAGE', page });
    },
    [dispatch, hydrateJdFromPage],
  );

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
    getDraftId: () => stateRef.current.draftId,
    isRevision: () => isRevisionRef.current,
    isBlocked: () => !isReady || navigatingRef.current || discardInFlightRef.current,
    getCurrentStep: () => stateRef.current.step,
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
    buildPayload: (stepValue, version) =>
      buildAutosavePayload(stateRef.current, stepValue, version, catalog?.limits.maxResources),
    onSaveResult: (result, sentPayload) =>
      dispatch({ type: 'APPLY_AUTOSAVE_RESULT', result, sentPayload }),
    onConflictReload: async () => {
      const id = stateRef.current.draftId;
      if (!id) return;
      const page = await getRequestPage(id);
      setVersion(page.version);
      applyPage(page);
    },
  });

  const reloadLatest = useCallback(async () => {
    const id = stateRef.current.draftId;
    if (!id) return;
    const page = await getRequestPage(id);
    setVersion(page.version);
    applyPage(page);
  }, [applyPage, setVersion]);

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
          const pendingPage =
            initialPagePromiseRef.current?.id === initialDraftId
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
          setVersion(created.version);
          dispatch({
            type: 'INIT_CREATED',
            id: created.id,
            requisitionNo: created.requisitionNo,
            step: created.wizardStep,
          });
          window.history.replaceState(null, '', `/app/requests/${created.id}/edit`);
        }
      } catch (error) {
        dispatch({
          type: 'INIT_FAILED',
          error: readApiError(error).message ?? 'Could not open the request. Try again.',
        });
      } finally {
        dispatch({ type: 'INIT_DONE' });
      }
    }

    void openDraft();
  }, [applyPage, dispatch, setVersion, catalog, initialDraftId]);

  // Persist ?preferredRoute=... query param on a newly created draft once ready.
  useEffect(() => {
    if (isReady && !initialDraftId && stateRef.current.preferredRouteCode && saveState === 'IDLE') {
      scheduleSave();
    }
  }, [isReady, initialDraftId, saveState, scheduleSave]);

  useEffect(() => () => {
    adviceRequestRef.current?.abort();
  }, []);

  // Budget options depend on saved Step 1–2 answers, so flush any pending save first.
  useEffect(() => {
    if (state.step !== 3 || !state.draftId) return;
    const activeDraftId = state.draftId;
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.resolve().then(async () => {
      if (signal.aborted) return;
      dispatch({ type: 'SET_BUDGET_OPTIONS_STATE', loading: true, error: null });
      try {
        await enqueueSave(3);
        if (signal.aborted) return;
        const [options, freshBudget] = await Promise.all([
          getBudgetOptions(activeDraftId, signal),
          getBudget(activeDraftId, signal).catch(() => null),
        ]);
        if (signal.aborted) return;
        dispatch({ type: 'SET_BUDGET_OPTIONS_STATE', options, freshBudget });
      } catch {
        if (!signal.aborted) {
          dispatch({
            type: 'SET_BUDGET_OPTIONS_STATE',
            error: 'Could not load grades and budget lines. Please try again.',
          });
        }
      } finally {
        if (!signal.aborted) {
          dispatch({ type: 'SET_BUDGET_OPTIONS_STATE', loading: false });
        }
      }
    });
    return () => controller.abort();
  }, [state.step, state.draftId, state.budgetRetry, dispatch, enqueueSave]);

  // Validation & step readiness
  const hasUnavailable = useMemo(() => {
    if (!catalog) return false;
    return BRAIN_QUESTIONS.some((key) => {
      const chosen = state.answers[key];
      return Boolean(chosen && !optionsFor(catalog, key).some((option) => option.value === chosen.value));
    });
  }, [state.answers, catalog]);

  const problemsByStep = useMemo(() => {
    if (!catalog) return [];
    const input = {
      designationId: state.designation?.id ?? null,
      resources: state.resources,
      limits: catalog.limits,
      catalog,
      answers: state.answers,
    };
    return WIZARD_STEPS.map(({ number }) =>
      stepProblems(number, input).filter(
        ({ key }) => !(number === 2 && state.salaryGradeId && (key === 'level' || key === 'location')),
      ),
    );
  }, [state.answers, state.designation, state.resources, state.salaryGradeId, catalog]);

  const currentFunding = state.budgetInput?.fundingType ?? state.savedBudget?.fundingType;
  const currentGrades = useMemo(() => {
    const rawGrades =
      state.budgetInput?.grades ??
      state.savedBudget?.grades ??
      state.savedBudget?.cost?.grades
        ?.filter((grade) => Boolean(grade.gradeId))
        .map((grade) => ({ gradeId: grade.gradeId!, resources: grade.resources }));
    const availableIds = state.budgetOptions
      ? new Set(state.budgetOptions.grades.map((grade) => grade.gradeId))
      : null;
    if (rawGrades) {
      return availableIds ? rawGrades.filter((grade) => availableIds.has(grade.gradeId)) : rawGrades;
    }
    const profileGrade = state.budgetOptions?.grades.find((grade) => grade.isProfileGrade);
    return profileGrade && !state.jobProfile?.changed?.includes('GRADE')
      ? [{ gradeId: profileGrade.gradeId, resources: state.resources }]
      : [];
  }, [state.budgetInput?.grades, state.savedBudget, state.budgetOptions, state.jobProfile, state.resources]);

  const currentLineId =
    state.budgetInput?.selectedBudgetLineId !== undefined
      ? state.budgetInput.selectedBudgetLineId
      : state.savedBudget?.lines.length === 1
        ? state.savedBudget.lines[0].budgetLineId
        : null;
  const currentReason = state.budgetInput?.additionalBudgetReason ?? state.savedBudget?.additionalBudgetReason ?? '';

  const budgetValidation = useMemo(
    () =>
      validateWizardBudget({
        options: state.budgetOptions,
        grades: currentGrades,
        resources: state.resources,
        fundingType: currentFunding,
        selectedLineId: currentLineId,
        savedLines: state.savedBudget?.lines,
        reason: currentReason,
      }),
    [state.budgetOptions, currentGrades, state.resources, currentFunding, currentLineId, state.savedBudget?.lines, currentReason],
  );
  const budgetProblems = state.step === 3 ? budgetValidation.problems : [];

  const isDescriptionRequired = Boolean(jd && !jd.standard && jd.additionalMinChars > 0);
  const descriptionInputValid =
    !isDescriptionRequired || state.jdAdditionalText.trim().length >= (jd?.additionalMinChars ?? 0);
  const disabledRouteSet = useMemo(
    () => new Set((catalog?.disabledRoutes ?? []).map((r) => r.toUpperCase())),
    [catalog?.disabledRoutes],
  );
  const routeSelectedValid = Boolean(
    state.preferredRouteCode &&
      (state.preferredRouteCode === 'NOT_SURE' || !disabledRouteSet.has(state.preferredRouteCode.toUpperCase())),
  );

  const stepSpecificProblems = useMemo(() => {
    const extra: Array<{ key: string; message: string }> = [];
    if (state.step === 1) {
      if (!state.jobFamilyId) {
        extra.push({ key: 'jobFamilyId', message: jobFamiliesNoneText || 'Choose the job family for this role.' });
      } else if (!state.salaryGradeId) {
        extra.push({ key: 'salaryGradeId', message: jobProfilesNoneText || 'Choose the job profile for this role.' });
      }
      if (state.jobFamilyId && !descriptionInputValid && jd) {
        extra.push({
          key: 'jdAdditionalText',
          message: `Add at least ${jd.additionalMinChars} characters describing this role.`,
        });
      }
      if (!state.preferredRouteCode) {
        extra.push({ key: 'routeInMind', message: 'Choose the route you had in mind, or Not sure.' });
      } else if (!routeSelectedValid) {
        extra.push({ key: 'routeInMind', message: 'The selected route is not available here.' });
      }
    }
    if (state.step === 2 && (state.durationValue == null || !state.durationUnit)) {
      extra.push({ key: 'duration', message: 'Choose an engagement period.' });
    }
    return extra;
  }, [
    state.step,
    state.jobFamilyId,
    state.salaryGradeId,
    descriptionInputValid,
    state.preferredRouteCode,
    routeSelectedValid,
    state.durationValue,
    state.durationUnit,
    jobFamiliesNoneText,
    jobProfilesNoneText,
    jd,
  ]);

  const catalogProblems = problemsByStep[state.step - 1] ?? [];
  // Step 2 uses the engagement slider in place of the catalog duration question.
  const currentProblems = state.step === 2 ? catalogProblems.filter(({ key }) => key !== 'duration') : catalogProblems;
  const allProblems = [...currentProblems, ...stepSpecificProblems, ...budgetProblems];
  const vendorReasonIncomplete = vendorSelection != null && !singleVendorReasonValid(vendorSelection);
  const currentStepValid = allProblems.length === 0 && (state.step !== 1 || !vendorReasonIncomplete) && (state.step !== 3 || budgetValidation.complete);

  const step1Complete = Boolean(
    catalog &&
      problemsByStep[0]?.length === 0 &&
      state.jobFamilyId &&
      state.salaryGradeId &&
      descriptionInputValid &&
      routeSelectedValid,
  );
  const step2CatalogProblems = (problemsByStep[1] ?? []).filter(({ key }) => key !== 'duration');
  const step2Complete = Boolean(
    catalog &&
      step2CatalogProblems.length === 0 &&
      state.durationValue != null &&
      state.durationUnit != null &&
      !hasInvalidScoringTotal &&
      !brainWeightIssue &&
      !weightsBusy,
  );

  const completedSteps = useMemo(() => {
    const completed = new Set<number>();
    if (step1Complete && !vendorReasonIncomplete) completed.add(1);
    if (step2Complete) completed.add(2);
    if (budgetValidation.complete) completed.add(3);
    return completed;
  }, [vendorReasonIncomplete, step1Complete, step2Complete, budgetValidation.complete]);

  // Step 4: Load validation issues (and reuse resumed Step 4 draft without a redundant write).
  const loadReview = useCallback(async () => {
    const id = stateRef.current.draftId;
    if (!id) return;
    reviewRequestRef.current?.abort();
    const controller = new AbortController();
    reviewRequestRef.current = controller;
    dispatch({ type: 'SET_REVIEW_STATE', loading: true, failure: null });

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
          dispatch({
            type: 'SET_REVIEW_STATE',
            failure: 'Your changes could not be saved. Retry the review to save and check them.',
          });
          return;
        }
      }
      const [page, validation] = await Promise.all([
        resumed ?? getRequestPage(id, controller.signal),
        validateDraft(id, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      setVersion(page.version);
      dispatch({ type: 'SET_REVIEW_STATE', issues: validation.items, page });
      if (resumed) {
        resumedReviewPageRef.current = null;
        setSaveState('SAVED');
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      dispatch({
        type: 'SET_REVIEW_STATE',
        failure: readApiError(error).message ?? 'Could not check the request. Try again.',
      });
    } finally {
      if (!controller.signal.aborted) {
        dispatch({ type: 'SET_REVIEW_STATE', loading: false });
      }
    }
  }, [clearTimers, didSaveSucceed, dispatch, enqueueSave, getVersion, hasSaveTimer, setSaveState, setVersion]);

  useEffect(() => {
    if (state.step !== 4 || !isReady) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadReview();
    });
    return () => {
      cancelled = true;
      reviewRequestRef.current?.abort();
    };
  }, [state.step, isReady, loadReview]);

  // Focus & scroll management on step transitions
  useEffect(() => {
    if (!focusOnStepChangeRef.current) return;
    focusOnStepChangeRef.current = false;
    document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'instant' });
    if (state.step === 2 && focusBrainWeightsRef.current) return;
    const heading = stepContentRef.current?.querySelector<HTMLElement>('[data-wizard-step-heading]');
    (heading ?? stepContentRef.current)?.focus({ preventScroll: true });
  }, [state.step]);

  useEffect(() => {
    if (state.step !== 2 || !focusBrainWeightsRef.current) return;
    const panel = document.querySelector<HTMLElement>('[data-testid="brain-scoring-weights"]');
    if (!panel) return;
    focusBrainWeightsRef.current = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }, [state.step, state.scoringLines]);

  const checkBrain = useCallback(
    async (id: string, flush = false) => {
      const token = ++brainValidationTokenRef.current;
      const checkedAnswers = stateRef.current.answers;
      const checkedDuration = stateRef.current.durationValue;
      dispatch({ type: 'SET_BRAIN_VALIDATING', validating: true });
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
        dispatch({
          type: 'SET_BRAIN_ISSUES',
          issues: issues.filter(({ question }) => {
            if (question === 'duration') return stateRef.current.durationValue === checkedDuration;
            const answerKey = BRAIN_QUESTIONS.find((key) => key === question);
            return !answerKey || stateRef.current.answers[answerKey] === checkedAnswers[answerKey];
          }),
        });
        return (
          issues.length === 0 &&
          (!flush || (stateRef.current.answers === checkedAnswers && stateRef.current.durationValue === checkedDuration))
        );
      } catch (error) {
        if (token === brainValidationTokenRef.current) {
          dispatch({
            type: 'SET_BRAIN_ISSUES',
            issues: [
              {
                step: 2,
                question: 'brain',
                code: 'BRAIN_UNAVAILABLE',
                message: readApiError(error).message ?? 'Could not validate Brain. Try again.',
              },
            ],
          });
        }
        return false;
      } finally {
        if (token === brainValidationTokenRef.current) {
          dispatch({ type: 'SET_BRAIN_VALIDATING', validating: false });
        }
      }
    },
    [didSaveSucceed, dispatch, enqueueSave, waitForQueue],
  );

  useEffect(() => {
    if (state.step !== 2 || !state.draftId) return;
    const id = state.draftId;
    const timer = window.setTimeout(() => {
      void checkBrain(id);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [state.step, state.draftId, checkBrain]);

  function goToStep(nextStep: number, clearReturnToReview = false) {
    if (
      weightsBusy ||
      stateRef.current.presetPending ||
      navigatingRef.current ||
      discardInFlightRef.current ||
      (stateRef.current.step === 1 && vendorReasonIncomplete) ||
      nextStep === stateRef.current.step
    ) {
      return;
    }
    focusOnStepChangeRef.current = true;
    resumedReviewPageRef.current = null;
    setVendorReviewRoute(undefined);
    dispatch({ type: 'GO_TO_STEP', step: nextStep, clearReturnToReview });
    if (isReady && nextStep < 3) void enqueueSave(nextStep);
  }

  async function handleContinue() {
    if (
      !currentStepValid ||
      (state.step === 2 && Boolean(weightsBusy || state.brainValidating || brainWeightIssue || hasInvalidScoringTotal))
    ) {
      if (state.step === 1 && allProblems[0]) {
        dispatch({ type: 'SET_STEP1_ERROR', message: allProblems[0].message });
      }
      return;
    }
    dispatch({ type: 'SET_STEP1_ERROR', message: null });
    clearTimers();
    if (state.step === 1 && pendingVendors.current) {
      if (navigatingRef.current) return;
      navigatingRef.current = true;
      try {
        await enqueueSave(1);
        if (!didSaveSucceed() || pendingVendors.current) return;
      } finally {
        navigatingRef.current = false;
      }
    }
    if (state.step === 2 && state.draftId && !(await checkBrain(state.draftId, true))) return;
    if (state.returnToReview) {
      goToStep(4, true);
      return;
    }
    if (state.step < 4) goToStep(state.step + 1);
  }

  function handleBack() {
    if (state.returnToReview) {
      goToStep(4, true);
      return;
    }
    if (state.step > 1) goToStep(state.step - 1);
  }

  function handleEditStep(target: number) {
    dispatch({ type: 'SET_RETURN_TO_REVIEW', value: true });
    goToStep(target);
  }

  function retrySave() {
    if (navigatingRef.current || discardInFlightRef.current) return;
    clearTimers();
    if (stateRef.current.step === 4) void loadReview();
    else void enqueueSave(stateRef.current.step);
  }

  function handlePickDesignation(picked: DesignationSummary) {
    dispatch({ type: 'PICK_DESIGNATION', designation: picked });
    scheduleSave();
  }

  function handleJobFamilyChange(nextFamilyId: string) {
    if (stateRef.current.jobFamilyId !== nextFamilyId) resetForFamilyChange();
    const familyName = jobFamilies.find((family) => family.jobFamilyId === nextFamilyId)?.familyName;
    dispatch({ type: 'CHANGE_JOB_FAMILY', jobFamilyId: nextFamilyId, familyName });
    scheduleSave();
  }

  async function updatePreset(change: () => Promise<void>) {
    if (stateRef.current.presetPending) return;
    clearTimers();
    dispatch({ type: 'SET_PRESET_STATE', pending: true, error: null });
    try {
      await change();
      await reloadLatest();
      dispatch({ type: 'SET_PRESET_STATE', bumpBudget: true });
    } catch (error) {
      dispatch({
        type: 'SET_PRESET_STATE',
        error: readApiError(error).message ?? (error instanceof Error ? error.message : 'Could not update the job profile preset.'),
      });
    } finally {
      dispatch({ type: 'SET_PRESET_STATE', pending: false });
    }
  }

  function handlePickJobProfile(prof: RequestJobProfileItem, trigger: HTMLButtonElement) {
    const priorGrade = stateRef.current.salaryGradeId;
    if (priorGrade?.toLowerCase() === prof.salaryGradeId.toLowerCase()) return;
    const apply = () =>
      updatePreset(async () => {
        dispatch({ type: 'SET_SALARY_GRADE', salaryGradeId: prof.salaryGradeId });
        await enqueueSave(stateRef.current.step);
        if (!didSaveSucceed()) {
          dispatch({ type: 'SET_SALARY_GRADE', salaryGradeId: priorGrade });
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
    const id = stateRef.current.draftId;
    const line = stateRef.current.scoringLines[0]?.lineId ?? null;
    if (!id || !line) return;
    void updatePreset(async () => {
      await enqueueSave(stateRef.current.step);
      if (!didSaveSucceed()) throw new Error('Could not save the draft before resetting.');
      await resetProfileField(id, line, field);
    });
  }

  const handleWeightBusy = useCallback(
    (lineId: string, busy: boolean) => dispatch({ type: 'SET_WEIGHT_WORK', lineId, busy }),
    [dispatch],
  );

  const handleWeightsSaved = useCallback(
    (lineId: string, scoring: LineScoring) => {
      dispatch({ type: 'WEIGHTS_SAVED', lineId, scoring });
      if (state.draftId) void checkBrain(state.draftId);
    },
    [checkBrain, dispatch, state.draftId],
  );

  function updateAnswer(key: AnswerKey, answer: AnswersState[AnswerKey]) {
    dispatch({ type: 'UPDATE_ANSWER', key, answer });
    scheduleSave();
  }

  const handleBudgetChange = useCallback(
    (budget: BudgetAutosaveInput) => {
      dispatch({ type: 'CHANGE_BUDGET', budget });
      scheduleSave();
    },
    [dispatch, scheduleSave],
  );

  const handleSelectAutomaticallyAgain = useCallback(async () => {
    const id = stateRef.current.draftId;
    if (!id) return;
    dispatch({ type: 'SET_AUTO_RUNNING', running: true });
    try {
      const savedBudget = await runBudgetAuto(id);
      dispatch({ type: 'BUDGET_AUTO_APPLIED', savedBudget });
    } finally {
      dispatch({ type: 'SET_AUTO_RUNNING', running: false });
    }
  }, [dispatch]);

  const refreshAdviceReview = useCallback(() => {
    dispatch({
      type: 'SET_ADVICE_STATE',
      session: null,
      routeAdvice: null,
      error: 'Your request changed. Review it and get fresh advice.',
    });
    const id = stateRef.current.draftId;
    if (!id) return;
    dispatch({ type: 'SET_REVIEW_STATE', issues: null, failure: null, loading: true });
    reviewRequestRef.current?.abort();
    const controller = new AbortController();
    reviewRequestRef.current = controller;
    void Promise.all([getRequestPage(id, controller.signal), validateDraft(id, controller.signal)])
      .then(([page, validation]) => {
        if (controller.signal.aborted) return;
        setVersion(page.version);
        applyPage(page);
        dispatch({ type: 'SET_REVIEW_STATE', issues: validation.items });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          dispatch({ type: 'SET_REVIEW_STATE', failure: 'Could not reload this request. Try again.' });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          dispatch({ type: 'SET_REVIEW_STATE', loading: false });
        }
      });
  }, [applyPage, dispatch, setVersion]);

  const handleAdviceResult = useCallback(
    (routeAdvice: RouteAdvice) => {
      dispatch({ type: 'SET_ADVICE_STATE', routeAdvice });
      const id = stateRef.current.draftId;
      if (id) {
        void getRequestPage(id)
          .then((page) => dispatch({ type: 'SET_SCORING_FROM_PAGE', page }))
          .catch(() => undefined);
      }
    },
    [dispatch],
  );

  let adviceBlocker = state.preparingAdvice === 'analysing' ? 'FLEXIS is reviewing the request…' : null;
  if (state.preparingAdvice === 'saving' || saveState === 'SAVING' || weightsBusy) {
    adviceBlocker = 'Saving your changes…';
  } else if (saveState === 'ERROR') {
    adviceBlocker = 'Your changes need to be saved before getting advice.';
  } else if (saveState === 'CONFLICT') {
    adviceBlocker = 'Review the draft conflict notice before continuing.';
  } else if (state.reviewFailure) {
    adviceBlocker = 'Retry the review before getting advice.';
  } else if (state.reviewLoading || !state.reviewIssues) {
    adviceBlocker = 'Checking the request…';
  } else if (state.reviewIssues.length) {
    adviceBlocker = state.reviewIssues[0].message;
  } else if (hasUnavailable) {
    adviceBlocker = 'Replace the unavailable Brain answer before getting advice.';
  }
  const adviceDisabled = adviceBlocker !== null;

  async function handleGetAdvice() {
    if (stateRef.current.adviceSession || adviceDisabled || navigatingRef.current) return;
    dispatch({ type: 'SET_ADVICE_STATE', preparing: 'saving', error: null, initialFailure: null });
    navigatingRef.current = true;
    clearTimers();

    try {
      const id = stateRef.current.draftId;
      if (!id) throw new Error('Missing draft');

      if (saveState !== 'SAVED') {
        await enqueueSave(4);
        if (!didSaveSucceed()) throw new Error('Could not save the draft.');
      }

      dispatch({ type: 'SET_ADVICE_STATE', preparing: 'analysing' });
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

      setVersion(latest.version);
      dispatch({
        type: 'SET_REVIEW_STATE',
        page: latest,
      });
      dispatch({
        type: 'SET_ADVICE_STATE',
        initialFailure: outcome.failure,
        routeAdvice: outcome.result ?? stateRef.current.routeAdvice,
        session: latest,
      });
    } catch {
      if (!adviceRequestRef.current?.signal.aborted) {
        dispatch({ type: 'SET_ADVICE_STATE', error: 'Could not open route advice. Try again.' });
      }
    } finally {
      adviceRequestRef.current = null;
      dispatch({ type: 'SET_ADVICE_STATE', preparing: null });
      navigatingRef.current = false;
    }
  }

  async function handleDiscard() {
    const id = stateRef.current.draftId;
    if (!id || discardInFlightRef.current) return;
    discardInFlightRef.current = true;
    const hadPendingSave = hasPendingTimer();
    clearTimers();
    dispatch({ type: 'SET_DISCARD_STATE', error: null, discarding: true });
    try {
      await waitForQueue();
      await discardDraft(id);
      router.push('/app/requests');
    } catch {
      discardInFlightRef.current = false;
      dispatch({
        type: 'SET_DISCARD_STATE',
        error: 'Could not discard this draft. Try again or keep the draft.',
        discarding: false,
      });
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

  const failure = catalogError ?? state.loadError;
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

  if (!catalog || state.initialLoading || !state.draftId) {
    return (
      <SidebarInsetLoader
        label="Preparing your draft"
        sublabel="Please wait while we prepare your draft"
        placement="below-header"
        variant="grid"
      />
    );
  }

  const selectedRouteSummary =
    state.preferredRouteCode === 'NOT_SURE'
      ? 'Not sure'
      : catalog.routes.find((r) => r.routeCode === state.preferredRouteCode)?.routeName ?? state.preferredRouteCode;
  const durationLabelSummary =
    state.durationValue && state.durationUnit
      ? `${state.durationValue} ${state.durationUnit === 'WEEK' ? (state.durationValue === 1 ? 'wk' : 'wks') : (state.durationValue === 1 ? 'mo' : 'mos')}`
      : null;

  const descriptionComplete = Boolean(
    state.jobFamilyId &&
      jd &&
      !jdLoading &&
      (isDescriptionRequired
        ? state.jdAdditionalText.trim().length >= jd.additionalMinChars
        : Boolean(jd.standard || state.jdAdditionalText.trim().length > 0)),
  );
  const headcountValid = Boolean(
    state.resources >= 1 && (!catalog || state.resources <= catalog.limits.maxResources),
  );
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

  const needChecks = [
    Boolean(state.jobFamilyId),
    Boolean(state.salaryGradeId),
    ...(isDescriptionRequired ? [descriptionInputValid] : []),
    headcountValid,
    routeSelectedValid,
  ];

  return (
    <div className="flex min-h-screen flex-col justify-between print:min-h-0">
      <div className="mx-auto w-full max-w-360 space-y-5 px-4 py-4 sm:px-6 sm:py-6 pb-28 print:max-w-none print:space-y-4 print:px-0 print:py-0 print:pb-0">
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

        <div className={state.step === 4 ? 'flex flex-col gap-5' : 'flex flex-col items-start gap-6 lg:flex-row'}>
          <WizardRail
            currentStep={state.step}
            completedSteps={completedSteps}
            answers={state.answers}
            durationValue={state.durationValue}
            durationUnit={state.durationUnit}
            budgetStatus={{
              gradesDone:
                (state.budgetOptions ? state.budgetOptions.grades.length > 0 : currentGrades.length > 0) &&
                currentGrades.length > 0 &&
                !budgetValidation.problems.some((p) => p.key === 'grades'),
              fundingDone:
                Boolean(currentFunding) &&
                !budgetValidation.problems.some(
                  (p) => p.key === 'fundingType' || p.key === 'reason' || p.key === 'lines',
                ),
            }}
            summary={{
              roleName: state.designation?.name ?? null,
              resources: state.resources,
              routeName: selectedRouteSummary,
              durationLabel: durationLabelSummary,
            }}
            onStepClick={(target) => goToStep(target, true)}
          />

          <section
            ref={stepContentRef}
            tabIndex={-1}
            aria-label={WIZARD_STEPS[state.step - 1]?.label}
            className={`w-full min-w-0 flex-1 space-y-6 ${styles.editor}`}
          >
            {state.presetError && <p role="alert" className="text-sm text-destructive">{state.presetError}</p>}

            {state.step === 1 && (
              <>
                <StepNeed checks={needChecks}>
                  <NeedRoleSection
                    designation={state.designation}
                    profile={state.jobProfile}
                    resetting={state.presetPending}
                    jobFamilyId={state.jobFamilyId}
                    functionalAreaSource={state.functionalAreaSource}
                    jobFamilies={jobFamilies}
                    jobFamiliesLoading={jobFamiliesLoading}
                    familyWeightNotice={state.familyWeightNotice}
                    jobFamiliesNoneText={jobFamiliesNoneText}
                    jobProfiles={jobProfiles}
                    jobProfilesLoading={jobProfilesLoading}
                    jobProfilesNoneText={jobProfilesNoneText}
                    salaryGradeId={state.salaryGradeId}
                    jobProfileSource={state.jobProfileSource}
                    oldDraftProfilePrompt={state.oldDraftProfilePrompt}
                    step1Error={state.step1Error}
                    onPickDesignation={handlePickDesignation}
                    onPickJobProfile={state.presetPending ? undefined : handlePickJobProfile}
                    onJobFamilyChange={handleJobFamilyChange}
                    onReset={handleResetPreset}
                  />
                  <NeedDescriptionSection
                    completed={descriptionComplete}
                    jd={jd}
                    jdLoading={jdLoading}
                    jdError={jdError}
                    jdAdditionalText={state.jdAdditionalText}
                    jdNote={state.jdNote}
                    onRetryJd={retryJd}
                    onJdAdditionalChange={(text) => {
                      dispatch({ type: 'CHANGE_JD_TEXT', text });
                      scheduleSave();
                    }}
                  />
                  {state.clearedRouteNotice && (
                    <p role="status" data-testid="cleared-route-notice" className="text-sm text-muted-foreground">
                      {state.clearedRouteNotice}
                    </p>
                  )}
                  <NeedHeadcountRouteSection
                    limits={catalog.limits}
                    routes={catalog.routes}
                    disabledRoutes={catalog.disabledRoutes}
                    suggestedCount={state.countTouched ? null : state.suggestedCount}
                    resources={state.resources}
                    preferredRouteCode={state.preferredRouteCode}
                    onResourcesChange={(value) => {
                      dispatch({ type: 'CHANGE_RESOURCES', value });
                      scheduleSave();
                    }}
                    onPreferredRouteChange={(routeCode) => {
                      dispatch({ type: 'CHANGE_ROUTE', routeCode });
                      scheduleSave();
                    }}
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

            {state.step === 2 && (
              <StepCards
                catalog={catalog}
                data={{
                  answers: state.answers,
                  durationValue: state.durationValue,
                  durationUnit: state.durationUnit,
                  durationResetNotice: state.durationResetNotice,
                  durationSuggestion,
                  durationIssue: state.brainIssues.find(({ question }) => question === 'duration')?.message,
                  scoringSummary:
                    activeScoringTotal != null
                      ? {
                          totalPct: activeScoringTotal,
                          balanced: Math.abs(activeScoringTotal - 100) < 0.01,
                        }
                      : null,
                  scoringPanel: state.scoringLines.map(
                    (line) =>
                      line.scoring && (
                        <BrainScoringWeights
                          key={line.lineId}
                          role={state.scoringLines.length > 1 ? line.roleName : null}
                          scoring={line.scoring}
                          actions={{
                            requestId: state.draftId!,
                            lineId: line.lineId,
                            issues: state.brainIssues,
                            onBusy: (busy) => handleWeightBusy(line.lineId, busy),
                            onDraftTotalChange: (totalPct) =>
                              setDraftScoringTotal((prev) => ({ ...prev, [line.lineId]: totalPct })),
                            onSaved: (scoring) => handleWeightsSaved(line.lineId, scoring),
                          }}
                        />
                      ),
                  ),
                  validationIssues: state.brainIssues.filter(
                    ({ question }) => question !== 'duration' && question !== 'scoring',
                  ),
                  step1Summary: {
                    roleName: state.designation?.name ?? state.jobProfile?.profileName ?? null,
                    resources: state.resources,
                    routeName: selectedRouteSummary ?? state.answers.level?.label ?? null,
                  },
                  profile: state.jobProfile,
                  resetting: state.presetPending,
                }}
                actions={{
                  onReset: handleResetPreset,
                  onSelect: (key, value, label) =>
                    updateAnswer(key, value === '' ? null : { value, label, source: 'USER' }),
                  onDurationChange: (stop: DurationStop) => {
                    dispatch({ type: 'CHANGE_DURATION', stop });
                    scheduleSave();
                  },
                }}
              />
            )}

            {state.step === 3 && (
              <StepBudget
                data={{
                  resources: state.resources,
                  roleName: state.designation?.name ?? state.jobProfile?.profileName ?? undefined,
                  routeName: selectedRouteSummary,
                  levelName: state.answers.level?.label,
                  locationName: state.answers.location?.label,
                  options: state.budgetOptions,
                  optionsLoading: state.budgetOptionsLoading,
                  optionsError: state.budgetOptionsError,
                  savedBudget: state.savedBudget,
                  draftBudget: state.budgetInput,
                  autoRunning: state.autoRunning,
                  profile: state.jobProfile,
                  resetting: state.presetPending,
                }}
                actions={{
                  onReset: handleResetPreset,
                  onRetryOptions: () => dispatch({ type: 'SET_PRESET_STATE', bumpBudget: true }),
                  onBudgetChange: handleBudgetChange,
                  onSelectAutomaticallyAgain: handleSelectAutomaticallyAgain,
                }}
              />
            )}

            {state.step === 4 && (
              <>
                {state.adviceError && <p role="alert" className="text-sm text-destructive">{state.adviceError}</p>}
                {searchParams.get('adviceChanged') === '1' && (
                  <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                    Your request changed. Review it and get fresh advice.
                  </p>
                )}
                {state.preparingAdvice && (
                  <AdviceLoadingDialog
                    saving={state.preparingAdvice === 'saving'}
                    onStopWaiting={state.preparingAdvice === 'analysing' ? () => adviceRequestRef.current?.abort() : undefined}
                  />
                )}
                <StepReview
                  catalog={catalog}
                  data={{
                    vendorRow: ((reviewVendors || vendorSubmitError) && (
                      <div
                        ref={vendorReviewRow}
                        tabIndex={-1}
                        aria-label="Vendors"
                        className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
                      >
                        <div className="min-w-0 space-y-1">
                          {reviewVendors && (reviewVendors.ignoredText
                            ? <p className="text-sm">{reviewVendors.ignoredText}</p>
                            : reviewVendors.names.length
                            ? <RequestVendorNames vendors={reviewVendors} />
                            : <p className="text-sm"><strong>Vendors:</strong> None selected.</p>)}
                          {vendorSubmitError && <p role="alert" className="text-sm text-destructive">{vendorSubmitError}</p>}
                        </div>
                        {!reviewVendors?.ignoredText && <Button variant="outline" size="sm" className="h-9 rounded-lg px-3" onClick={() => handleEditStep(1)}>Change</Button>}
                      </div>
                    )),
                    answers: state.answers,
                    role: state.designation,
                    roleName: state.designation?.name,
                    roleBadgeLabel:
                      (state.salaryGradeId
                        ? jobProfiles.find(
                            (p) => p.salaryGradeId.toLowerCase() === state.salaryGradeId?.toLowerCase(),
                          )?.category.code
                        : null) ??
                      state.jobProfile?.profileCode ??
                      null,
                    jobFamilyId: state.jobFamilyId,
                    jobFamilyName:
                      jobFamilies.find((f) => f.jobFamilyId === state.jobFamilyId)?.familyName ?? null,
                    profile: state.jobProfile,
                    jd,
                    jdAdditionalText: state.jdAdditionalText,
                    durationValue: state.durationValue,
                    durationUnit: state.durationUnit,
                    resources: state.resources,
                    preferredRouteCode: state.preferredRouteCode,
                    requisitionNo: state.requisitionNo,
                    advice: state.routeAdvice,
                    scoringLines: state.scoringLines,
                    scoringPanel: state.adviceSession
                      ? null
                      : state.scoringLines.map(
                          (line) =>
                            line.scoring && (
                              <ScoringWeights
                                key={line.lineId}
                                role={state.scoringLines.length > 1 ? line.roleName : null}
                                scoring={line.scoring}
                                review
                                onEdit={() => {
                                  focusBrainWeightsRef.current = true;
                                  handleEditStep(2);
                                }}
                              />
                            ),
                        ),
                    advicePanel: state.adviceSession && (
                      <AdviceScreen
                        draft={state.adviceSession}
                        catalog={catalog}
                        initialAdvice={state.routeAdvice ?? state.adviceSession.advice}
                        initialFailure={state.initialAdviceFailure}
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
                    ),
                    budget: state.savedBudget,
                    items: state.reviewIssues ?? [],
                    loading: state.reviewLoading || (state.reviewIssues === null && !state.reviewFailure),
                    reviewFailure: state.reviewFailure,
                    hasUnavailable,
                  }}
                  actions={{
                    onRetryReview: retrySave,
                    onEditStep: handleEditStep,
                  }}
                />
              </>
            )}
          </section>
        </div>
      </div>

      <FloatingSuggestionsPanel
        catalog={catalog}
        suggestions={suggestions}
        answers={state.answers}
        onApply={(key, value, label) => updateAnswer(key, { value, label, source: 'EXTRACTED' })}
        onJumpToQuestion={(key) => {
          if (BRAIN_QUESTIONS.includes(key) && state.step !== 2) goToStep(2);
        }}
      />

      <WizardToolbar
        draftId={state.draftId}
        requisitionNo={state.requisitionNo}
        currentStep={state.step}
        returnToReview={state.returnToReview}
        saveStatus={saveState}
        savedAt={savedAt}
        onRetrySave={retrySave}
        continueDisabled={
          state.step === 4
            ? adviceDisabled
            : !currentStepValid || (state.step === 2 && Boolean(weightsBusy || state.brainValidating || brainWeightIssue || hasInvalidScoringTotal))
        }
        continueLabel={state.step === 4 ? 'Get FLEXIS advice' : state.returnToReview ? 'Update and return to Review' : 'Continue'}
        validationMessage={state.step === 4 ? adviceBlocker : allProblems[0]?.message ?? (state.step === 1 && vendorReasonIncomplete ? 'Enter a reason for selecting one vendor.' : undefined)}
        onBack={handleBack}
        onContinue={state.step === 4 ? (state.adviceSession ? undefined : handleGetAdvice) : handleContinue}
        onDiscard={() => dispatch({ type: 'SET_DISCARD_STATE', open: true, error: null })}
      />

      <DiscardModal
        isOpen={state.discardOpen}
        isDiscarding={state.discarding}
        error={state.discardError}
        requisitionNo={state.requisitionNo}
        onConfirm={() => void handleDiscard()}
        onCancel={() => dispatch({ type: 'SET_DISCARD_STATE', open: false })}
      />
    </div>
  );
}
