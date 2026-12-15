"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useConfirm } from '@/hooks/use-confirm';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import {
  autosaveDraft,
  autosaveRevision,
  createDraft,
  discardDraft,
  extractSuggestions,
  getBudget,
  getBudgetOptions,
  getRequestJobFamilies,
  getRequestJobProfiles,
  getRequestPage,
  getWizardJobDescription,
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
  BudgetAutosaveInput,
  BudgetOptionsResult,
  DesignationSummary,
  DurationStop,
  ExtractSuggestion,
  RequestJobFamilyItem,
  RequestJobProfileItem,
  RequestPage,
  JobProfileSummary,
  LineScoring,
  PresetField,
  RouteAdvice,
  SavedBudgetDetail,
  ValidationItem,
  WizardJobDescription,
} from '@/lib/request-flow/types';
import {
  ANSWER_KEYS,
  STEP_QUESTIONS,
  SUGGESTED_QUESTIONS,
  answersFromPage,
  draftAnswerInput,
  emptyAnswers,
  optionsFor,
  stepProblems,
  type AnswersState,
} from '@/lib/request-flow/answers';
import { WizardRail, WIZARD_STEPS } from './WizardRail';
import styles from './RequestEditor.module.css';
import { StepNeed } from './StepNeed';
import { budgetCost } from '@/lib/request-flow/budget-cost';
import { BrainScoringWeights, ScoringWeights } from './ScoringWeights';
import { StepReview } from './StepReview';
import { FloatingSuggestionsPanel } from './FloatingSuggestionsPanel';
import { WizardToolbar } from './WizardToolbar';
import SidebarInsetLoader from '../ui/sidebarinsetloader';
import { Button } from '@/components/ui/button';
import { RequestVendorNames, RequestVendorsPanel } from './RequestVendors';
import { getRequestVendors, ignoredVendorText, saveRequestVendors, singleVendorReasonValid, vendorSelectionFrom, type RequestVendors, type VendorSelection } from '@/lib/request-flow/vendors';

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

type SaveState = 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR' | 'CONFLICT';

interface ReviewState {
  items: ValidationItem[];
}

const SAVE_DELAY = 800;
const RETRY_DELAY = 2500;

function clockTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function Wizard({ initialDraftId }: WizardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { catalog, error: catalogError } = useCatalog();

  const [draftId, setDraftId] = useState<string | null>(initialDraftId ?? null);
  const [requisitionNo, setRequisitionNo] = useState('');
  const [step, setStep] = useState(1);
  const [returnToReview, setReturnToReview] = useState(false);
  const [designation, setDesignation] = useState<DesignationSummary | null>(null);
  const [resources, setResources] = useState(1);
  const [countTouched, setCountTouched] = useState(false);
  const [preferredRouteCode, setPreferredRouteCode] = useState<string | null>(
    searchParams.get('preferredRoute'),
  );
  const [jobFamilyId, setJobFamilyId] = useState<string | null>(null);
  const [functionalAreaSource, setFunctionalAreaSource] = useState<'AUTO' | 'MANUAL' | null>(null);
  const [jobFamilies, setJobFamilies] = useState<RequestJobFamilyItem[]>([]);
  const [jobFamiliesLoading, setJobFamiliesLoading] = useState(false);
  const [jobFamiliesNoneText, setJobFamiliesNoneText] = useState<string | null>(null);
  const [jobProfiles, setJobProfiles] = useState<RequestJobProfileItem[]>([]);
  const [jobProfilesLoading, setJobProfilesLoading] = useState(false);
  const [jobProfilesNoneText, setJobProfilesNoneText] = useState<string | null>(null);
  const [salaryGradeId, setSalaryGradeId] = useState<string | null>(null);
  const confirm = useConfirm();
  const lineIdRef = useRef<string | null>(null);
  const [jobProfile, setJobProfile] = useState<JobProfileSummary | null>(null);
  const [scoringLines, setScoringLines] = useState<NonNullable<RequestPage['lines']>>([]);
  const [weightWork, setWeightWork] = useState<Record<string, boolean>>({});
  const [presetPending, setPresetPending] = useState(false);
  const [presetError, setPresetError] = useState<string | null>(null);
  const [familyWeightNotice, setFamilyWeightNotice] = useState<string | null>(null);
  const weightsBusy = Object.values(weightWork).some(Boolean);
  const applyScoring = useCallback((page: RequestPage) => {
    lineIdRef.current = page.lineId ?? page.lines?.[0]?.lineId ?? null;
    setScoringLines(page.lines?.length ? page.lines : page.lineId ? [{
      lineId: page.lineId, roleName: page.roleName ?? page.role?.name, scoring: page.scoring, jobProfile: page.jobProfile,
    }] : []);
  }, []);
  const [jobProfileSource, setJobProfileSource] = useState<'AUTO' | 'MANUAL' | null>(null);
  const [oldDraftProfilePrompt, setOldDraftProfilePrompt] = useState<string | null>(null);
  const salaryGradeIdRef = useRef<string | null>(null);
  const [jd, setJd] = useState<WizardJobDescription | null>(null);
  const [jdLoading, setJdLoading] = useState(false);
  const [jdError, setJdError] = useState<string | null>(null);
  const [jdRetryTick, setJdRetryTick] = useState(0);
  const [jdAdditionalText, setJdAdditionalText] = useState('');
  const [jdNote, setJdNote] = useState<string | null>(null);
  const [clearedRouteNotice, setClearedRouteNotice] = useState<string | null>(null);
  const [durationValue, setDurationValue] = useState<number | null>(null);
  const [durationUnit, setDurationUnit] = useState<'WEEK' | 'MONTH' | null>(null);
  const [durationSuggestion, setDurationSuggestion] = useState<(DurationStop & { note?: string | null }) | null>(null);
  const [brainIssues, setBrainIssues] = useState<ValidationItem[]>([]);
  const [brainValidating, setBrainValidating] = useState(false);
  const brainValidationToken = useRef(0);
  const focusBrainWeights = useRef(false);
  const [durationResetNotice, setDurationResetNotice] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AnswersState>(emptyAnswers);
  const [suggestions, setSuggestions] = useState<Partial<Record<AnswerKey, ExtractSuggestion>>>({});
  const [suggestedCount, setSuggestedCount] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('IDLE');
  const [savedAt, setSavedAt] = useState('');
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [review, setReview] = useState<ReviewState | null>(null);
  const [adviceSession, setAdviceSession] = useState<RequestPage | null>(null);
  const [routeAdvice, setRouteAdvice] = useState<RouteAdvice | null>(null);
  const [preparingAdvice, setPreparingAdvice] = useState<'saving' | 'analysing' | null>(null);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewFailure, setReviewFailure] = useState<string | null>(null);
  const [initialAdviceFailure, setInitialAdviceFailure] = useState<ApiErrorDetails | null>(null);
  const [vendorRead, setVendorRead] = useState<RequestVendors>();
  const [vendorLoadingError, setVendorLoadingError] = useState(false);
  const [vendorRetry, setVendorRetry] = useState(0);
  const [vendorSelection, setVendorSelection] = useState<VendorSelection>();
  const pendingVendors = useRef<VendorSelection | undefined>(undefined);
  const [vendorSaveError, setVendorSaveError] = useState<unknown>();
  const [vendorSubmitError, setVendorSubmitError] = useState("");
  const [vendorReviewRoute, setVendorReviewRoute] = useState<string>();
  const vendorReviewRow = useRef<HTMLDivElement>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discardError, setDiscardError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);

  // Budget state for Step 3
  const [budgetOptionsLoading, setBudgetOptionsLoading] = useState(true);
  const [budgetOptionsError, setBudgetOptionsError] = useState<string | null>(null);
  const [budgetRetry, setBudgetRetry] = useState(0);
  const [budgetOptions, setBudgetOptions] = useState<BudgetOptionsResult | null>(null);
  const [savedBudget, setSavedBudget] = useState<SavedBudgetDetail | null>(null);
  const [budgetInput, setBudgetInput] = useState<BudgetAutosaveInput | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);

  const draftIdRef = useRef<string | null>(draftId);
  const versionRef = useRef(1);
  const stepRef = useRef(1);
  const designationRef = useRef<DesignationSummary | null>(null);
  const jobFamilyRef = useRef<string | null>(null);
  const jdAdditionalRef = useRef('');
  const durationValueRef = useRef<number | null>(null);
  const resourcesRef = useRef(1);
  const routeRef = useRef<string | null>(preferredRouteCode);
  const answersRef = useRef<AnswersState>(emptyAnswers());
  const budgetInputRef = useRef<BudgetAutosaveInput | null>(null);
  const savedBudgetRef = useRef<SavedBudgetDetail | null>(null);
  const countTouchedRef = useRef(false);
  const initialisedRef = useRef(false);
  const readyRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigatingRef = useRef(false);
  const extractToken = useRef(0);
  const saveSucceeded = useRef(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const reviewRequest = useRef<AbortController | null>(null);
  const resumedReviewPage = useRef<RequestPage | null>(null);
  const adviceRequest = useRef<AbortController | null>(null);
  const stepContent = useRef<HTMLElement | null>(null);
  const focusOnStepChange = useRef(false);
  const discardInFlight = useRef(false);
  const isRevisionRef = useRef(false);
  const enqueueSaveRef = useRef<(stepValue: number) => Promise<void>>(() => Promise.resolve());
  const initialPagePromiseRef = useRef<{ id: string; promise: Promise<RequestPage> } | null>(null);
  const loadedFamiliesDraftRef = useRef<string | null>(null);
  const loadedProfilesKeyRef = useRef<string | null>(null);
  const jdHydratedKeyRef = useRef<string | null>(null);
  const jdRetryHandledRef = useRef(0);

  const applyAnswers = useCallback((next: AnswersState) => {
    answersRef.current = next;
    setAnswers(next);
  }, []);

  const applyPage = useCallback((page: RequestPage) => {
    if (page.status === 'SENT_BACK') {
      isRevisionRef.current = true;
    }
    draftIdRef.current = page.id;
    versionRef.current = page.version;
    const savedStep = page.status === 'SENT_BACK' ? 4 : Math.min(4, Math.max(1, page.wizardStep));
    const initialStep = page.durationResetNotice ? Math.min(2, savedStep) : savedStep;
    stepRef.current = initialStep;
    designationRef.current = page.role
      ? {
        id: page.role.id,
        code: page.role.code,
        name: page.role.name,
        summary: null,
      }
      : null;
    resourcesRef.current = page.resources;
    const effectiveRoute = page.routeInMind ?? page.preferredRouteCode ?? null;
    routeRef.current = effectiveRoute;
    const effectiveFamily = page.jobFamilyId ?? page.answers?.area?.id ?? null;
    jobFamilyRef.current = effectiveFamily;
    jdAdditionalRef.current = page.jdAdditionalText ?? page.jd?.additionalText ?? '';
    durationValueRef.current = page.durationValue ?? null;

    setDraftId(page.id);
    setRequisitionNo(page.requisitionNo);
    setStep(initialStep);
    setDesignation(designationRef.current);
    setJobFamilyId(effectiveFamily);
    setFunctionalAreaSource(page.jobFamilySource ?? page.functionalAreaSource ?? null);
    salaryGradeIdRef.current = page.salaryGradeId ?? null;
    setSalaryGradeId(page.salaryGradeId ?? null);
    setJobProfileSource(page.jobProfileSource ?? null);
    setJobProfile(page.jobProfile ?? page.lines?.[0]?.jobProfile ?? null);
    applyScoring(page);
    setOldDraftProfilePrompt(page.oldDraftProfilePrompt ?? null);
    if (page.jd && effectiveFamily) {
      jdHydratedKeyRef.current = `${page.id}:${effectiveFamily}`;
    }
    setJd(page.jd ?? null);
    setJdAdditionalText(jdAdditionalRef.current);
    setClearedRouteNotice(page.clearedRouteNotice ?? null);
    setDurationValue(page.durationValue ?? null);
    setDurationUnit(page.durationUnit ?? null);
    setDurationResetNotice(page.durationResetNotice ?? null);
    setResources(page.resources);
    setPreferredRouteCode(effectiveRoute);
    setCountTouched(page.resources !== 1);
    countTouchedRef.current = page.resources !== 1;
    applyAnswers(answersFromPage(page));

    savedBudgetRef.current = page.budget ?? null;
    setSavedBudget(page.budget ?? null);
    budgetInputRef.current = null;
    setBudgetInput(null);
  }, [applyAnswers, applyScoring]);

  const reloadLatest = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    const page = await getRequestPage(id);
    applyPage(page);
  }, [applyPage]);

  useEffect(() => {
    if (!draftId) return;
    const controller = new AbortController();
    getRequestVendors(draftId, controller.signal).then(
      data => { if (!controller.signal.aborted) setVendorRead(data); },
      () => { if (!controller.signal.aborted) setVendorLoadingError(true); },
    );
    return () => controller.abort();
  }, [draftId, vendorRetry]);

  const enqueueSave = useCallback((stepValue: number): Promise<void> => {
    const task = saveQueue.current.then(async () => {
      const id = draftIdRef.current;
      saveSucceeded.current = false;
      if (!id || discardInFlight.current) return;
      resumedReviewPage.current = null;
      setSaveState('SAVING');
      const answersPayload = draftAnswerInput(answersRef.current);
      const budgetPayload = budgetInputRef.current;
      const profileIdSent = salaryGradeIdRef.current;
      const payload: AutosaveDraftInput = {
        version: versionRef.current,
        wizardStep: stepValue,
        designationId: designationRef.current?.id ?? null,
        jobFamilyId: jobFamilyRef.current,
        salaryGradeId: profileIdSent ?? undefined,
        jdAdditionalText: jdAdditionalRef.current,
        durationValue: durationValueRef.current,
        durationUnit: durationValueRef.current != null ? 'MONTH' : null,
        resources: Math.min(
          Math.max(1, resourcesRef.current),
          catalog?.limits.maxResources ?? Math.max(1, resourcesRef.current),
        ),
        preferredRouteCode: routeRef.current,
        routeInMind: routeRef.current,
        answers: answersPayload,
        budget: budgetPayload ?? undefined,
      };
      try {
        const result = isRevisionRef.current
          ? await autosaveRevision(id, payload)
          : await autosaveDraft(id, payload);
        versionRef.current = result.version;
        if (result.salaryGradeId !== undefined) {
          salaryGradeIdRef.current = result.salaryGradeId;
          setSalaryGradeId(result.salaryGradeId);
        }
        if (result.jobProfileSource !== undefined) {
          setJobProfileSource(result.jobProfileSource);
        }
        if (!profileIdSent && result.salaryGradeId && result.profile) {
          const preset = result.profile;
          designationRef.current = { id: preset.jobLevel.designationId, code: '', name: preset.jobLevel.name, summary: null };
          setDesignation(designationRef.current);
          applyAnswers({
            ...answersRef.current,
            level: { value: preset.category.categoryId, label: preset.category.code, source: 'USER' },
            location: { value: preset.deployment.deploymentId, label: preset.deployment.name, source: 'USER' },
          });
        }
        if (result.jobProfile !== undefined) setJobProfile(result.jobProfile);
        if (result.scoring !== undefined) {
          setScoringLines((lines) => lines.map((line) => line.lineId === lineIdRef.current ? { ...line, scoring: result.scoring } : line));
        }
        if (result.jdNote) {
          setJdNote(result.jdNote);
        }
        if (result.budgetCleared && budgetInputRef.current === payload.budget) {
          budgetInputRef.current = null;
          setBudgetInput(null);
          savedBudgetRef.current = null;
          setSavedBudget(null);
        }
        const vendorsToSave = pendingVendors.current;
        if (vendorsToSave && !singleVendorReasonValid(vendorsToSave)) {
          setSaveState('ERROR');
          return;
        }
        if (vendorsToSave) {
          try {
            const saved = await saveRequestVendors(id, {
              vendorIds: vendorsToSave.vendorIds,
              singleSourceReason: vendorsToSave.vendorIds.length === 1 ? vendorsToSave.singleSourceReason?.trim() ?? null : null,
            });
            setVendorRead(saved);
            if (pendingVendors.current === vendorsToSave) {
              pendingVendors.current = undefined;
              setVendorSelection(undefined);
            }
            setVendorSaveError(undefined);
          } catch (error) {
            setVendorSaveError(error);
            throw error;
          }
        }
        saveSucceeded.current = true;
        if (retryTimer.current) clearTimeout(retryTimer.current);
        retryTimer.current = null;
        setSaveState('SAVED');
        setSavedAt(clockTime(result.savedAt));
        setConflictNotice(null);
      } catch (error) {
        const details = readApiError(error);
        if (details.code === 'DRAFT_VERSION_CONFLICT' || details.code === 'REVISION_VERSION_CONFLICT') {
          setSaveState('CONFLICT');
          setConflictNotice(
            'This draft was changed in another tab or window. The latest saved version is loaded here.',
          );
          try {
            await reloadLatest();
          } catch {
            setConflictNotice(
              'This draft was changed in another tab or window. Reload the page to see the latest version.',
            );
          }
          return;
        }
        setSaveState('ERROR');
        const retryable = details.status == null || details.status === 429 || details.status >= 500;
        if (retryable && !retryTimer.current && !navigatingRef.current && !discardInFlight.current) {
          retryTimer.current = setTimeout(() => {
            void enqueueSaveRef.current(stepRef.current);
          }, Math.max(RETRY_DELAY, details.retryAfterSeconds * 1000));
        }
      }
    });
    saveQueue.current = task.catch(() => undefined);
    return saveQueue.current;
  }, [reloadLatest, catalog, applyAnswers]);

  useEffect(() => {
    enqueueSaveRef.current = enqueueSave;
  }, [enqueueSave]);

  const scheduleSave = useCallback(() => {
    if (!readyRef.current || navigatingRef.current || discardInFlight.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = null;
    setSaveState('SAVING');
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void enqueueSave(stepRef.current);
    }, SAVE_DELAY);
  }, [enqueueSave]);

  // Start fetching the draft in parallel with the catalog on mount.
  useEffect(() => {
    if (!initialDraftId) return;
    if (initialPagePromiseRef.current?.id === initialDraftId) return;
    const promise = getRequestPage(initialDraftId);
    promise.catch(() => undefined);
    initialPagePromiseRef.current = { id: initialDraftId, promise };
  }, [initialDraftId]);

  useEffect(() => {
    if (!catalog) return;
    if (initialisedRef.current) return;
    initialisedRef.current = true;

    async function openDraft() {
      try {
        if (initialDraftId) {
          const pendingPage = initialPagePromiseRef.current?.id === initialDraftId
            ? initialPagePromiseRef.current.promise
            : getRequestPage(initialDraftId);
          const page = await pendingPage;
          if (page.wizardStep === 4 && !page.durationResetNotice) resumedReviewPage.current = page;
          applyPage(page);
        } else {
          const created = await createDraft();
          draftIdRef.current = created.id;
          versionRef.current = created.version;
          stepRef.current = created.wizardStep;
          setDraftId(created.id);
          setRequisitionNo(created.requisitionNo);
          setStep(created.wizardStep);
          window.history.replaceState(null, '', `/app/requests/${created.id}/edit`);
        }
      } catch (error) {
        const details = readApiError(error);
        setLoadError(details.message ?? 'Could not open the request. Try again.');
      } finally {
        setInitialLoading(false);
        readyRef.current = true;
        if (!initialDraftId && routeRef.current) scheduleSave();
      }
    }

    void openDraft();
  }, [applyPage, catalog, initialDraftId, scheduleSave]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (retryTimer.current) clearTimeout(retryTimer.current);
      adviceRequest.current?.abort();
    };
  }, []);

  // Flush answers before loading options; ignore responses after leaving this step.
  useEffect(() => {
    if (step !== 3 || !draftId) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setBudgetOptionsLoading(true);
      setBudgetOptionsError(null);
      return enqueueSave(3);
    })
      .then(() => Promise.all([
        getBudgetOptions(draftId),
        getBudget(draftId).catch(() => null),
      ]))
      .then(([opts, freshBudget]) => {
        if (cancelled) return;
        setBudgetOptions(opts);
        if (freshBudget) {
          savedBudgetRef.current = freshBudget;
          setSavedBudget(freshBudget);
          budgetInputRef.current = null;
          setBudgetInput(null);
        }
      })
      .catch(() => {
        if (!cancelled) setBudgetOptionsError('Could not load grades and budget lines. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setBudgetOptionsLoading(false);
      });
    return () => { cancelled = true; };
  }, [step, draftId, enqueueSave, budgetRetry]);

  const hasUnavailable = useMemo(() => {
    if (!catalog) return false;
    return ANSWER_KEYS.some((key) => {
      const chosen = answers[key];
      if (!chosen) return false;
      return !optionsFor(catalog, key).some((option) => option.value === chosen.value);
    });
  }, [answers, catalog]);

  const problems = useMemo(() => {
    if (!catalog) return [];
    return stepProblems(step, {
      designationId: designation?.id ?? null,
      resources,
      limits: catalog.limits,
      catalog,
      answers,
    });
  }, [answers, catalog, designation, resources, step]);

  const currentFunding = budgetInput?.fundingType ?? savedBudget?.fundingType;
  const currentGrades = useMemo(() => {
    const grades = budgetInput?.grades ?? savedBudget?.grades ?? savedBudget?.cost?.grades
      ?.filter((grade) => Boolean(grade.gradeId))
      .map((grade) => ({ gradeId: grade.gradeId!, resources: grade.resources }));
    if (grades) return grades;
    const profileGrade = budgetOptions?.grades.find((grade) => grade.isProfileGrade);
    return profileGrade && !jobProfile?.changed?.includes('GRADE') ? [{ gradeId: profileGrade.gradeId, resources }] : [];
  }, [budgetInput?.grades, savedBudget, budgetOptions, jobProfile, resources]);
  const currentLineId = budgetInput?.selectedBudgetLineId !== undefined
    ? budgetInput.selectedBudgetLineId
    : savedBudget?.lines.length === 1 ? savedBudget.lines[0].budgetLineId : null;
  const currentReason = budgetInput?.additionalBudgetReason ?? savedBudget?.additionalBudgetReason ?? '';

  const budgetProblems = useMemo(() => {
    if (step !== 3) return [];
    const step3Problems: { key: string; message: string }[] = [];

    // Part A: Grades
    if (budgetOptions?.grades && budgetOptions.grades.length > 0) {
      const grades = currentGrades;
      const totalPos = grades.reduce((sum, g) => sum + g.resources, 0);
      if (grades.length === 0) {
        step3Problems.push({ key: 'grades', message: 'Select at least one grade.' });
      } else if (totalPos !== resources) {
        step3Problems.push({
          key: 'grades',
          message: `Positions across grades must add up to exactly ${resources}.`,
        });
      }
    }

    // Part B: Funding
    if (!currentFunding) {
      step3Problems.push({ key: 'fundingType', message: 'Choose a funding type.' });
    } else if (currentFunding === 'UNBUDGETED') {
      const reason = currentReason;
      if (!reason || reason.trim().length < 20) {
        step3Problems.push({
          key: 'reason',
          message: 'Reason for unbudgeted request must be at least 20 characters.',
        });
      }
    } else {
      const hasLines = currentLineId || (savedBudget?.lines && savedBudget.lines.length > 0);
      if (!hasLines) {
        step3Problems.push({ key: 'lines', message: 'Select one budget line.' });
      } else {
        const planningMonths = budgetOptions?.months ?? 3;
        const gradesInput = currentGrades.map(({ gradeId, resources }) => {
          const optGrade = budgetOptions?.grades?.find((g) => g.gradeId === gradeId);
          return {
            gradeId,
            resources,
            minSalaryMinor: optGrade?.minSalaryMinor ?? 0,
            maxSalaryMinor: optGrade?.maxSalaryMinor ?? 0,
          };
        });
        const costCalc = budgetCost(gradesInput, planningMonths, budgetOptions?.reserveMonths ?? 0);
        const reqMinor = costCalc.requestedAmountMinor;

        let covered = 0;
        if (savedBudget?.lines && savedBudget.lines.length > 0) {
          covered = savedBudget.lines.reduce((s, l) => s + (l.allocatedMinor || 0), 0);
        } else if (currentLineId && budgetOptions?.lines) {
          const l = budgetOptions.lines.find((b) => b.budgetLineId === currentLineId);
          if (l) covered = Math.min(reqMinor, l.availableMinor);
        }

        if (covered > reqMinor) {
          step3Problems.push({
            key: 'lines',
            message: 'Total allocated across budget lines cannot exceed requested amount.',
          });
        } else if (covered < reqMinor) {
          const reason = currentReason;
          if (!reason || reason.trim().length < 20) {
            step3Problems.push({
              key: 'reason',
              message: 'Reason for additional budget must be at least 20 characters.',
            });
          }
        }
      }
    }

    return step3Problems;
  }, [step, budgetOptions, currentGrades, resources, currentFunding, currentReason, currentLineId, savedBudget?.lines]);

  const r4Problems = useMemo(() => {
    const extra: Array<{ key: string; message: string }> = [];
    if (step === 1) {
      if (!jobFamilyId) {
        extra.push({
          key: 'jobFamilyId',
          message: jobFamiliesNoneText || 'Choose the job family for this role.',
        });
      } else if (!salaryGradeId) {
        extra.push({
          key: 'salaryGradeId',
          message: jobProfilesNoneText || 'Choose the job profile for this role.',
        });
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
    if (step === 2) {
      if (durationValue == null || !durationUnit) {
        extra.push({ key: 'duration', message: 'Choose an engagement period.' });
      }
    }
    return extra;
  }, [step, jobFamilyId, jobFamiliesNoneText, salaryGradeId, jobProfilesNoneText, jd, jdAdditionalText, preferredRouteCode, catalog?.disabledRoutes, durationValue, durationUnit]);

  const allProblems = useMemo(() => {
    const filteredProblems =
      step === 2
        ? problems.filter(
            (p) =>
              p.key !== 'duration' &&
              (!salaryGradeId || (p.key !== 'level' && p.key !== 'location')),
          )
        : problems;
    return [...filteredProblems, ...r4Problems, ...budgetProblems];
  }, [step, problems, r4Problems, budgetProblems, salaryGradeId]);

  const currentStepValid = allProblems.length === 0
    && (step !== 1 || !vendorSelection || singleVendorReasonValid(vendorSelection));

  const completedSteps = useMemo(() => {
    if (!catalog) return new Set<number>();
    const completed = new Set<number>();
    for (let number = 1; number <= 3; number += 1) {
      const found = stepProblems(number, {
        designationId: designation?.id ?? null,
          resources,
        limits: catalog.limits,
        catalog,
        answers,
      }).filter((p) => !(number === 2 && salaryGradeId && (p.key === 'level' || p.key === 'location')));
      if (number === 3) {
        let bValid = true;
        if (budgetOptions?.grades && budgetOptions.grades.length > 0) {
          const totalPos = currentGrades.reduce((sum, g) => sum + g.resources, 0);
          if (totalPos !== resources) bValid = false;
        }
        if (!currentFunding) {
          bValid = false;
        } else if (currentFunding === 'UNBUDGETED') {
          if (!reasonValid(currentReason)) bValid = false;
        } else {
          const hasLines = currentLineId || (savedBudget?.lines && savedBudget.lines.length > 0);
          if (!hasLines) {
            bValid = false;
          } else {
            const planningMonths = budgetOptions?.months ?? 3;
            const gradesInput = currentGrades.map(({ gradeId, resources }) => {
              const optGrade = budgetOptions?.grades?.find((g) => g.gradeId === gradeId);
              return {
                gradeId,
                resources,
                minSalaryMinor: optGrade?.minSalaryMinor ?? 0,
                maxSalaryMinor: optGrade?.maxSalaryMinor ?? 0,
              };
            });
            const costCalc = budgetCost(gradesInput, planningMonths, budgetOptions?.reserveMonths ?? 0);
            const reqMinor = costCalc.requestedAmountMinor;
            let covered = 0;
            if (savedBudget?.lines && savedBudget.lines.length > 0) {
              covered = savedBudget.lines.reduce((s, l) => s + (l.allocatedMinor || 0), 0);
            } else if (currentLineId && budgetOptions?.lines) {
              const l = budgetOptions.lines.find((b) => b.budgetLineId === currentLineId);
              if (l) covered = Math.min(reqMinor, l.availableMinor);
            }

            if (covered > reqMinor) {
              bValid = false;
            } else if (covered < reqMinor && !reasonValid(currentReason)) {
              bValid = false;
            }
          }
        }
        if (found.length === 0 && bValid) completed.add(number);
      } else {
        if (found.length === 0) completed.add(number);
      }
    }
    return completed;
  }, [answers, catalog, designation, resources, currentFunding, currentGrades, currentLineId, currentReason, budgetOptions, savedBudget?.lines, salaryGradeId]);

  function reasonValid(r: string): boolean {
    return r.trim().length >= 20 && r.trim().length <= 1000;
  }

  const loadReview = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    reviewRequest.current?.abort();
    const controller = new AbortController();
    reviewRequest.current = controller;
    setReviewLoading(true);
    setReviewFailure(null);
    const resumed = !saveTimer.current && resumedReviewPage.current?.version === versionRef.current
      ? resumedReviewPage.current
      : null;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    try {
      if (!resumed) {
        await enqueueSave(4);
        if (controller.signal.aborted) return;
        if (!saveSucceeded.current) {
          setReviewFailure('Your changes could not be saved. Retry the review to save and check them.');
          return;
        }
      }
      const [page, validation] = await Promise.all([
        resumed ?? getRequestPage(id, controller.signal),
        validateDraft(id, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      versionRef.current = page.version;
      savedBudgetRef.current = page.budget ?? null;
      setSavedBudget(page.budget ?? null);
      applyScoring(page);
      setReview({ items: validation.items });
      if (resumed) {
        resumedReviewPage.current = null;
        setSaveState('SAVED');
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      setReviewFailure(readApiError(error).message ?? 'Could not check the request. Try again.');
    } finally {
      if (!controller.signal.aborted) setReviewLoading(false);
    }
  }, [applyScoring, enqueueSave]);

  useEffect(() => {
    if (step !== 4 || !readyRef.current) return;
    void loadReview();
    return () => reviewRequest.current?.abort();
  }, [step, loadReview, initialLoading]);

  useEffect(() => {
    if (!focusOnStepChange.current) return;
    focusOnStepChange.current = false;
    const container = document.getElementById('main-content');
    container?.scrollTo({ top: 0, behavior: 'instant' });
    if (step === 2 && focusBrainWeights.current) return;
    const heading = stepContent.current?.querySelector<HTMLElement>('[data-wizard-step-heading]');
    (heading ?? stepContent.current)?.focus({ preventScroll: true });
  }, [step]);

  function retrySave() {
    if (navigatingRef.current || discardInFlight.current) return;
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = null;
    if (stepRef.current === 4) void loadReview();
    else void enqueueSave(stepRef.current);
  }

  useEffect(() => {
    if (!catalog || !designation || !draftId || step > 2) return;
    const token = extractToken.current + 1;
    extractToken.current = token;
    const timer = setTimeout(() => {
      if (!jdAdditionalText.trim()) { setSuggestions({}); setDurationSuggestion(null); return; }
      extractSuggestions(draftId, designation.id, jdAdditionalText.slice(0, catalog.limits.maxNeedLength))
        .then((result) => {
          if (extractToken.current !== token) return;
          const found: Partial<Record<AnswerKey, ExtractSuggestion>> = {};
          for (const suggestion of result.suggestions) {
            const key = SUGGESTED_QUESTIONS[suggestion.question];
            if (!key || key === 'duration' || answersRef.current[key]) continue;
            found[key] = suggestion;
          }
          setSuggestions(found);
          setDurationSuggestion(result.durationSuggestion ?? null);
          if (
            result.resources !== null &&
            result.resources > 0 &&
            !countTouchedRef.current
          ) {
            const capped = Math.min(result.resources, catalog.limits.maxResources);
            resourcesRef.current = capped;
            setResources(capped);
            setSuggestedCount(capped);
          }
        })
        .catch(() => {
          if (extractToken.current === token) { setSuggestions({}); setDurationSuggestion(null); }
        });
    }, 600);
    return () => clearTimeout(timer);
  }, [catalog, designation, draftId, jdAdditionalText, step]);

  function goToStep(nextStep: number) {
    if (weightsBusy || presetPending || navigatingRef.current || discardInFlight.current || nextStep === stepRef.current) return;
    if (stepRef.current === 1 && pendingVendors.current && !singleVendorReasonValid(pendingVendors.current)) {
      document.getElementById('vendor-reason')?.focus();
      return;
    }
    focusOnStepChange.current = true;
    resumedReviewPage.current = null;
    stepRef.current = nextStep;
    setAdviceSession(null);
    setRouteAdvice(null);
    setVendorReviewRoute(undefined);
    setStep(nextStep);
    if (readyRef.current && nextStep < 3) void enqueueSave(nextStep);
  }

  async function handleContinue() {
    if (!currentStepValid) {
      if (step === 1 && allProblems[0]) setStep1Error(allProblems[0].message);
      return;
    }
    setStep1Error(null);
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (step === 2 && draftId && !(await checkBrain(draftId, true))) return;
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

  const pickedVendors = vendorSelection ?? (vendorRead && vendorSelectionFrom(vendorRead));
  const vendorRouteIgnored = vendorReviewRoute
    ? !['X', 'I', 'L', 'E'].includes(vendorReviewRoute)
    : vendorRead?.routeUsesVendors === false;
  const reviewVendors = vendorRead && pickedVendors && {
    names: [...new Map([...vendorRead.chosen, ...vendorRead.available].map(vendor => [vendor.vendorId, vendor])).values()]
      .filter(vendor => pickedVendors.vendorIds.includes(vendor.vendorId)).map(vendor => vendor.name),
    singleSourceReason: pickedVendors.vendorIds.length === 1 ? pickedVendors.singleSourceReason : null,
    ignoredText: vendorRouteIgnored ? ignoredVendorText : null,
  };

  function handlePickDesignation(picked: DesignationSummary) {
    const prevId = designationRef.current?.id;
    designationRef.current = picked;
    setDesignation(picked);
    if (prevId && prevId !== picked.id && jdAdditionalRef.current.trim().length > 0) {
      setJdNote('Check your additional text still fits the new role.');
    }
    scheduleSave();
  }

  function handleJobFamilyChange(nextFamilyId: string) {
    const prevFamily = jobFamilyRef.current;
    jobFamilyRef.current = nextFamilyId || null;
    setJobFamilyId(nextFamilyId || null);
    setFunctionalAreaSource('MANUAL');
    if (prevFamily !== nextFamilyId) {
      const name = jobFamilies.find((family) => family.jobFamilyId === nextFamilyId)?.familyName;
      setFamilyWeightNotice(prevFamily && name ? `Scoring weights will use the defaults for ${name}.` : null);
      setJobProfiles([]);
      setJobProfilesNoneText(null);
      salaryGradeIdRef.current = null;
      setSalaryGradeId(null);
      setJobProfileSource(null);
      setJobProfile(null);
      setScoringLines([]);
      designationRef.current = null;
      setDesignation(null);
      jdHydratedKeyRef.current = null;
      setJd(null);
      if (prevFamily && jdAdditionalRef.current.trim().length > 0) {
        setJdNote('Check your additional text still fits the new role.');
      }
    }
    scheduleSave();
  }

  async function updatePreset(change: () => Promise<void>) {
    if (presetPending) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    setPresetPending(true);
    setPresetError(null);
    try {
      await change();
      await reloadLatest();
      setBudgetRetry((value) => value + 1);
    } catch (error) {
      setPresetError(readApiError(error).message ?? (error instanceof Error ? error.message : 'Could not update the job profile preset.'));
    } finally {
      setPresetPending(false);
    }
  }

  function handlePickJobProfile(prof: RequestJobProfileItem, trigger: HTMLButtonElement) {
    const priorGrade = salaryGradeIdRef.current;
    if (priorGrade?.toLowerCase() === prof.salaryGradeId.toLowerCase()) return;
    const apply = () => updatePreset(async () => {
      salaryGradeIdRef.current = prof.salaryGradeId;
      await enqueueSave(stepRef.current);
      if (!saveSucceeded.current) {
        salaryGradeIdRef.current = priorGrade;
        throw new Error('Could not save the selected job profile.');
      }
    });
    if (priorGrade) {
      confirm({
        title: 'Change job profile?',
        description: `This replaces job level, Level, Location and grade with ${prof.profileName ?? prof.jobLevel.name}’s. Continue?`,
        confirmLabel: 'Change profile',
      }, apply)(trigger);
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
      if (!saveSucceeded.current) throw new Error('Could not save the draft before resetting.');
      await resetProfileField(id, line, field);
    });
  }

  const presetProps = { profile: jobProfile, onReset: handleResetPreset, resetting: presetPending };

  const checkBrain = useCallback(async (id: string, flush = false) => {
    const token = ++brainValidationToken.current;
    const checkedAnswers = answersRef.current;
    const checkedDuration = durationValueRef.current;
    setBrainValidating(true);
    try {
      if (flush) {
        await enqueueSave(2);
        if (!saveSucceeded.current) return false;
      } else {
        await saveQueue.current;
      }
      const validation = await validateDraft(id);
      if (token !== brainValidationToken.current) return false;
      const issues = validation.items.filter((item) => item.step === 2);
      setBrainIssues(issues.filter(({ question }) => {
        if (question === 'duration') return durationValueRef.current === checkedDuration;
        const answerKey = ANSWER_KEYS.find((key) => key === question);
        return !answerKey || answersRef.current[answerKey] === checkedAnswers[answerKey];
      }));
      return issues.length === 0 && (
        !flush || (answersRef.current === checkedAnswers && durationValueRef.current === checkedDuration)
      );
    } catch (error) {
      if (token === brainValidationToken.current) setBrainIssues([{
        step: 2, question: 'brain', code: 'BRAIN_UNAVAILABLE', message: readApiError(error).message ?? 'Could not validate Brain. Try again.',
      }]);
      return false;
    } finally {
      if (token === brainValidationToken.current) setBrainValidating(false);
    }
  }, [enqueueSave]);

  useEffect(() => {
    if (step !== 2 || !draftId) return;
    const timer = window.setTimeout(() => { void checkBrain(draftId); }, 0);
    return () => window.clearTimeout(timer);
  }, [step, draftId, checkBrain]);

  useEffect(() => {
    if (step !== 2 || !focusBrainWeights.current) return;
    const panel = document.querySelector<HTMLElement>('[data-testid="brain-scoring-weights"]');
    if (!panel) return;
    focusBrainWeights.current = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }, [step, scoringLines]);

  function handleWeightsSaved(lineId: string, scoring: LineScoring) {
    setScoringLines((lines) => lines.map((line) => line.lineId === lineId ? { ...line, scoring } : line));
    if (draftId) void checkBrain(draftId);
  }

  const brainScoring = draftId && scoringLines.map((line) => line.scoring && (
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
  ));
  const scoringReview = scoringLines.map((line) => line.scoring && (
    <ScoringWeights key={line.lineId} role={scoringLines.length > 1 ? line.roleName : null} scoring={line.scoring} review onEdit={() => { focusBrainWeights.current = true; handleEditStep(2); }} />
  ));
  const brainWeightIssue = brainIssues.find(({ question }) => question === 'scoring');

  function handleJdAdditionalChange(value: string) {
    jdAdditionalRef.current = value;
    setJdAdditionalText(value);
    scheduleSave();
  }

  function handleDurationChange(stop: DurationStop) {
    durationValueRef.current = stop.value;
    setDurationValue(stop.value);
    setDurationUnit(stop.unit);
    setDurationResetNotice(null);
    setBrainIssues((items) => items.filter((item) => item.question !== 'duration'));
    scheduleSave();
  }

  useEffect(() => {
    if (!draftId || initialLoading || step !== 1 || loadedFamiliesDraftRef.current === draftId) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setJobFamiliesLoading(true);
      return getRequestJobFamilies(draftId);
    })
      .then((res) => {
        if (!cancelled) {
          loadedFamiliesDraftRef.current = draftId;
          setJobFamilies(res.items);
          setJobFamiliesNoneText(res.noneText);
        }
      })
      .catch(() => {
        if (!cancelled) setJobFamilies([]);
      })
      .finally(() => {
        if (!cancelled) setJobFamiliesLoading(false);
      });
    return () => { cancelled = true; };
  }, [draftId, initialLoading, step]);

  useEffect(() => {
    if (!draftId || !jobFamilyId || initialLoading || step !== 1) return;
    const key = `${draftId}:${jobFamilyId}`;
    if (loadedProfilesKeyRef.current === key) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setJobProfilesLoading(true);
      return getRequestJobProfiles(draftId, jobFamilyId);
    })
      .then((res) => {
        if (!cancelled) {
          loadedProfilesKeyRef.current = key;
          setJobProfiles(res.items);
          setJobProfilesNoneText(res.noneText);
        }
      })
      .catch(() => {
        if (!cancelled) setJobProfiles([]);
      })
      .finally(() => {
        if (!cancelled) setJobProfilesLoading(false);
      });
    return () => { cancelled = true; };
  }, [draftId, jobFamilyId, initialLoading, step]);

  useEffect(() => {
    if (!draftId || !jobFamilyId) {
      return;
    }
    const key = `${draftId}:${jobFamilyId}`;
    const isRetry = jdRetryTick !== jdRetryHandledRef.current;
    if (!isRetry && jdHydratedKeyRef.current === key) return;
    jdRetryHandledRef.current = jdRetryTick;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        setJdLoading(true);
        setJdError(null);
      }
      return getWizardJobDescription(draftId, jobFamilyId);
    })
      .then((res) => {
        if (!cancelled) {
          jdHydratedKeyRef.current = key;
          setJd(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setJd(null);
          setJdError("Couldn't load the job description. Try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setJdLoading(false);
      });
    return () => { cancelled = true; };
  }, [draftId, jobFamilyId, jdRetryTick]);

  function handleResourcesChange(value: number) {
    const next = Math.max(value, 0);
    resourcesRef.current = next;
    setResources(next);
    setCountTouched(true);
    countTouchedRef.current = true;
    setSuggestedCount(null);
    scheduleSave();
  }

  function handleRouteChange(value: string | null) {
    routeRef.current = value;
    setPreferredRouteCode(value);
    scheduleSave();
  }

  function updateAnswer(key: AnswerKey, answer: AnswersState[AnswerKey]) {
    applyAnswers({ ...answersRef.current, [key]: answer });
    setBrainIssues((items) => items.filter((item) => item.question !== key));
    scheduleSave();
  }

  function handleSelectAnswer(key: AnswerKey, value: string, label: string) {
    updateAnswer(key, value === '' ? null : { value, label, source: 'USER' });
  }

  function handleApplySuggestion(key: AnswerKey, value: string, label: string) {
    updateAnswer(key, { value, label, source: 'EXTRACTED' });
  }

  const handleBudgetChange = useCallback((nextBudget: BudgetAutosaveInput) => {
    budgetInputRef.current = nextBudget;
    setBudgetInput(nextBudget);
    scheduleSave();
  }, [scheduleSave]);

  const handleSelectAutomaticallyAgain = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    setAutoRunning(true);
    try {
      const nextBudget = await runBudgetAuto(id);
      savedBudgetRef.current = nextBudget;
      setSavedBudget(nextBudget);
      budgetInputRef.current = null;
      setBudgetInput(null);
      setBudgetRetry((v) => v + 1);
    } finally {
      setAutoRunning(false);
    }
  }, []);

  const refreshAdviceReview = useCallback(() => {
    setAdviceSession(null);
    setRouteAdvice(null);
    setAdviceError('Your request changed. Review it and get fresh advice.');
    const id = draftIdRef.current;
    if (!id) return;
    setReview(null);
    setReviewFailure(null);
    reviewRequest.current?.abort();
    const controller = new AbortController();
    reviewRequest.current = controller;
    setReviewLoading(true);
    void Promise.all([getRequestPage(id, controller.signal), validateDraft(id, controller.signal)])
      .then(([page, validation]) => {
        if (controller.signal.aborted) return;
        applyPage(page);
        setReview({ items: validation.items });
      })
      .catch(() => {
        if (!controller.signal.aborted) setReviewFailure('Could not reload this request. Try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setReviewLoading(false);
      });
  }, [applyPage]);

  const handleAdviceResult = useCallback((result: RouteAdvice) => {
    setRouteAdvice(result);
    if (draftId) void getRequestPage(draftId).then(applyScoring).catch(() => undefined);
  }, [applyScoring, draftId]);

  let adviceBlocker = preparingAdvice === 'analysing' ? 'FLEXIS is reviewing the request…' : null;
  if (preparingAdvice === 'saving' || saveState === 'SAVING' || weightsBusy) {
    adviceBlocker = 'Saving your changes…';
  } else if (saveState === 'ERROR') {
    adviceBlocker = 'Your changes need to be saved before getting advice.';
  } else if (saveState === 'CONFLICT') {
    adviceBlocker = 'Review the draft conflict notice before continuing.';
  } else if (reviewFailure) {
    adviceBlocker = 'Retry the review before getting advice.';
  } else if (reviewLoading || !review) {
    adviceBlocker = 'Checking the request…';
  } else if (review.items.length) {
    adviceBlocker = review.items[0].message;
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
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
      retryTimer.current = null;
    }
    try {
      const id = draftIdRef.current;
      if (!id) throw new Error('Missing draft');

      if (saveState !== 'SAVED') {
        await enqueueSave(4);
        if (!saveSucceeded.current) throw new Error('Could not save the draft.');
      }

      setPreparingAdvice('analysing');

      const controller = new AbortController();
      adviceRequest.current = controller;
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
      const { result: adviceResult, failure } = outcome;
      setInitialAdviceFailure(failure);

      versionRef.current = latest.version;
      savedBudgetRef.current = latest.budget ?? null;
      setSavedBudget(latest.budget ?? null);
      applyScoring(latest);

      if (adviceResult) {
        setRouteAdvice(adviceResult);
      }
      setAdviceSession(latest);
    } catch {
      if (!adviceRequest.current?.signal.aborted) setAdviceError('Could not open route advice. Try again.');
    } finally {
      adviceRequest.current = null;
      setPreparingAdvice(null);
      navigatingRef.current = false;
    }
  }

  async function handleDiscard() {
    const id = draftIdRef.current;
    if (!id || discardInFlight.current) return;
    discardInFlight.current = true;
    const hadPendingSave = Boolean(saveTimer.current || retryTimer.current);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (retryTimer.current) clearTimeout(retryTimer.current);
    saveTimer.current = null;
    retryTimer.current = null;
    setDiscardError(null);
    setDiscarding(true);
    try {
      await saveQueue.current;
      await discardDraft(id);
      router.push('/app/requests');
    } catch {
      discardInFlight.current = false;
      setDiscardError('Could not discard this draft. Try again or keep the draft.');
      setDiscarding(false);
      if (hadPendingSave) scheduleSave();
    }
  }

  if (!catalog && !catalogError) {
    return (
      <SidebarInsetLoader
        label='Loading the request catalog'
        sublabel='Please wait while we load data from the request catalog'
        placement="below-header"
        variant='grid' />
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
        label='Preparing your draft'
        sublabel='Please wait while we prepare your draft'
        placement="below-header"
        variant='grid' />
    );
  }

  const selectedRouteSummary = preferredRouteCode === 'NOT_SURE'
    ? 'Not sure'
    : catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.routeName ?? preferredRouteCode;
  const durationLabelSummary = durationValue && durationUnit
    ? `${durationValue} ${durationUnit === 'WEEK' ? (durationValue === 1 ? 'wk' : 'wks') : (durationValue === 1 ? 'mo' : 'mos')}`
    : null;

  return (
    <div className="flex min-h-screen flex-col justify-between">
      <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-4 sm:px-6 sm:py-6 pb-28">
        {conflictNotice ? (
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
        ) : null}

        <div className={step === 4 ? "flex flex-col gap-5" : "flex flex-col items-start gap-6 lg:flex-row"}>
          <WizardRail
            currentStep={step}
            completedSteps={completedSteps}
            answers={answers}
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

          <section ref={stepContent} tabIndex={-1} aria-label={WIZARD_STEPS[step - 1]?.label}
            className={`w-full min-w-0 flex-1 space-y-6 ${initialDraftId ? styles.editor : ""}`}>
            {presetError && <p role="alert" className="text-sm text-destructive">{presetError}</p>}
            {step === 1 ? (<>
              <StepNeed
                {...presetProps}
                editDesign={Boolean(initialDraftId)}
                catalog={catalog}
                limits={catalog.limits}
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
                jd={jd}
                jdLoading={jdLoading}
                jdError={jdError}
                onRetryJd={() => setJdRetryTick((n) => n + 1)}
                jdAdditionalText={jdAdditionalText}
                jdNote={jdNote}
                clearedRouteNotice={clearedRouteNotice}
                step1Error={step1Error}
                resources={resources}
                preferredRouteCode={preferredRouteCode}
                suggestions={suggestions}
                suggestedCount={suggestedCount}
                countTouched={countTouched}
                answers={answers}
                advisorName={catalog.advisorName}
                onPickDesignation={handlePickDesignation}
                onPickJobProfile={presetPending ? undefined : handlePickJobProfile}
                onJobFamilyChange={handleJobFamilyChange}
                onJdAdditionalChange={handleJdAdditionalChange}
                onResourcesChange={handleResourcesChange}
                onPreferredRouteChange={handleRouteChange}
                onAcceptSuggestion={(key, s) => handleApplySuggestion(key, s.code, s.label)}
              />
              <RequestVendorsPanel data={vendorRead} selection={vendorSelection} error={vendorSaveError}
                loading={!vendorRead && !vendorLoadingError} unavailable={vendorLoadingError}
                onRetry={() => { setVendorLoadingError(false); setVendorRetry(value => value + 1); }}
                onChange={selection => {
                  pendingVendors.current = selection;
                  setVendorSelection(selection);
                  setVendorSubmitError("");
                  setVendorSaveError(undefined);
                  scheduleSave();
                }} />
            </>) : null}

            {step === 2 ? (
              <StepCards
                {...presetProps}
                editDesign={Boolean(initialDraftId)}
                stepNumber={2}
                catalog={catalog}
                answers={answers}
                durationValue={durationValue}
                durationUnit={durationUnit}
                durationResetNotice={durationResetNotice}
                durationSuggestion={durationSuggestion}
                durationIssue={brainIssues.find(({ question }) => question === 'duration')?.message}
                scoringPanel={brainScoring}
                validationIssues={brainIssues.filter(({ question }) => question !== 'duration' && question !== 'scoring')}
                onSelect={handleSelectAnswer}
                onDurationChange={handleDurationChange}
              />
            ) : null}

            {step === 3 ? (
              <StepBudget
                {...presetProps}
                editDesign={Boolean(initialDraftId)}
                resources={resources}
                roleName={designation?.name}
                levelName={answers.level?.label}
                locationName={answers.location?.label}
                options={budgetOptions}
                optionsLoading={budgetOptionsLoading}
                optionsError={budgetOptionsError}
                onRetryOptions={() => setBudgetRetry((value) => value + 1)}
                savedBudget={savedBudget}
                draftBudget={budgetInput}
                onBudgetChange={handleBudgetChange}
                onSelectAutomaticallyAgain={handleSelectAutomaticallyAgain}
                autoRunning={autoRunning}
              />
            ) : null}

            {step === 4 ? (
              <>
                {adviceError && <p role="alert" className="text-sm text-destructive">{adviceError}</p>}
                {searchParams.get('adviceChanged') === '1' ? (
                  <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                    Your request changed. Review it and get fresh advice.
                  </p>
                ) : null}
                {preparingAdvice && (
                  <AdviceLoadingDialog
                    saving={preparingAdvice === 'saving'}
                    onStopWaiting={preparingAdvice === 'analysing' ? () => adviceRequest.current?.abort() : undefined}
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
                        {reviewVendors?.ignoredText ? <p className="text-sm">{reviewVendors.ignoredText}</p>
                          : reviewVendors && (reviewVendors.names.length ? <RequestVendorNames vendors={reviewVendors} />
                            : <p className="text-sm"><strong>Vendors:</strong> None selected.</p>)}
                        {vendorSubmitError && <p role="alert" className="text-sm text-destructive">{vendorSubmitError}</p>}
                      </div>
                      {!reviewVendors?.ignoredText && <Button variant="outline" className="min-h-11" onClick={() => handleEditStep(1)}>Change</Button>}
                    </div>
                  )}
                  advicePanel={adviceSession && (
                    <AdviceScreen
                      draft={adviceSession}
                      catalog={catalog}
                      initialAdvice={routeAdvice ?? adviceSession.advice}
                      initialFailure={initialAdviceFailure}
                      onAdvice={handleAdviceResult}
                      onEdit={handleEditStep}
                      onRefresh={refreshAdviceReview}
                      onSelectAutomaticallyAgain={handleSelectAutomaticallyAgain}
                      onRouteChange={setVendorReviewRoute}
                      onVendorError={message => {
                        setVendorSubmitError(message);
                        requestAnimationFrame(() => vendorReviewRow.current?.focus());
                      }}
                    />
                  )}
                  budget={savedBudget}
                  items={review?.items ?? []}
                  loading={reviewLoading || (review === null && !reviewFailure)}
                  reviewFailure={reviewFailure}
                  onRetryReview={retrySave}
                  hasUnavailable={hasUnavailable}
                  onEditStep={handleEditStep}
                />
              </>
            ) : null}
          </section>
        </div>
      </div>

      <FloatingSuggestionsPanel
        catalog={catalog}
        suggestions={suggestions}
        answers={answers}
        onApply={handleApplySuggestion}
        onJumpToQuestion={(key) => {
          if (STEP_QUESTIONS[2]?.includes(key) && step !== 2) {
            goToStep(2);
          }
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
        continueDisabled={step === 4 ? adviceDisabled : !currentStepValid || (step === 2 && Boolean(weightsBusy || brainValidating || brainWeightIssue))}
        continueLabel={step === 4 ? 'Get FLEXIS advice' : returnToReview ? 'Update and return to Review' : 'Continue'}
        validationMessage={step === 4 ? adviceBlocker : allProblems[0]?.message}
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
