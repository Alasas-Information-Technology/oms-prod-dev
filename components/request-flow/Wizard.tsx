"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, RefreshCw, Trash2 } from 'lucide-react';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import {
  autosaveDraft,
  createDraft,
  discardDraft,
  extractSuggestions,
  getRequestPage,
  readApiError,
  validateDraft,
} from '@/lib/request-flow/api';
import type {
  AnswerKey,
  AutosaveDraftInput,
  ChosenAnswer,
  DesignationSummary,
  ExtractSuggestion,
  RequestCatalog,
  RequestPage,
  ValidationItem,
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
import { StepNeed } from './StepNeed';
import { StepCards } from './StepCards';
import { StepReview } from './StepReview';
import { DiscardModal } from './DiscardModal';

interface WizardProps {
  initialDraftId?: string;
}

type SaveState = 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR' | 'CONFLICT';

interface ReviewState {
  briefText: string;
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
  const { catalog, loading: catalogLoading, error: catalogError } = useCatalog();

  const [draftId, setDraftId] = useState<string | null>(initialDraftId ?? null);
  const [requisitionNo, setRequisitionNo] = useState('');
  const [step, setStep] = useState(1);
  const [returnToReview, setReturnToReview] = useState(false);
  const [designation, setDesignation] = useState<DesignationSummary | null>(null);
  const [needText, setNeedText] = useState('');
  const [resources, setResources] = useState(1);
  const [countTouched, setCountTouched] = useState(false);
  const [preferredRouteCode, setPreferredRouteCode] = useState<string | null>(
    searchParams.get('preferredRoute'),
  );
  const [answers, setAnswers] = useState<AnswersState>(emptyAnswers);
  const [suggestions, setSuggestions] = useState<Partial<Record<AnswerKey, ExtractSuggestion>>>({});
  const [suggestedCount, setSuggestedCount] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('IDLE');
  const [savedAt, setSavedAt] = useState('');
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [review, setReview] = useState<ReviewState | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const draftIdRef = useRef<string | null>(draftId);
  const versionRef = useRef(1);
  const stepRef = useRef(1);
  const designationRef = useRef<DesignationSummary | null>(null);
  const needRef = useRef('');
  const resourcesRef = useRef(1);
  const routeRef = useRef<string | null>(preferredRouteCode);
  const answersRef = useRef<AnswersState>(emptyAnswers());
  const countTouchedRef = useRef(false);
  const initialisedRef = useRef(false);
  const readyRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigatingRef = useRef(false);
  const extractToken = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const reviewToken = useRef(0);

  const applyAnswers = useCallback((next: AnswersState) => {
    answersRef.current = next;
    setAnswers(next);
  }, []);

  const applyPage = useCallback((page: RequestPage) => {
    draftIdRef.current = page.id;
    versionRef.current = page.version;
    stepRef.current = page.wizardStep;
    designationRef.current = page.role
      ? {
          id: page.role.id,
          code: page.role.code,
          name: page.role.name,
          summary: null,
        }
      : null;
    needRef.current = page.needText ?? '';
    resourcesRef.current = page.resources;
    routeRef.current = page.preferredRouteCode;

    setDraftId(page.id);
    setRequisitionNo(page.requisitionNo);
    setStep(page.wizardStep);
    setDesignation(designationRef.current);
    setNeedText(needRef.current);
    setResources(page.resources);
    setPreferredRouteCode(page.preferredRouteCode);
    setCountTouched(page.resources !== 1);
    countTouchedRef.current = page.resources !== 1;
    applyAnswers(answersFromPage(page));
  }, [applyAnswers]);

  const reloadLatest = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    const page = await getRequestPage(id);
    applyPage(page);
  }, [applyPage]);

  const enqueueSave = useCallback((stepValue: number): Promise<void> => {
    const task = saveQueue.current.then(async () => {
      const id = draftIdRef.current;
      if (!id) return;
      setSaveState('SAVING');
      const payload: AutosaveDraftInput = {
        version: versionRef.current,
        wizardStep: stepValue,
        designationId: designationRef.current?.id ?? null,
        needText: needRef.current.trim().length > 0 ? needRef.current : null,
        resources: Math.min(
          Math.max(1, resourcesRef.current),
          catalog?.limits.maxResources ?? Math.max(1, resourcesRef.current),
        ),
        preferredRouteCode: routeRef.current,
        answers: draftAnswerInput(answersRef.current),
      };
      try {
        const result = await autosaveDraft(id, payload);
        versionRef.current = result.version;
        setSaveState('SAVED');
        setSavedAt(clockTime(result.savedAt));
        setConflictNotice(null);
      } catch (error) {
        const details = readApiError(error);
        if (details.code === 'DRAFT_VERSION_CONFLICT') {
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
        if (retryTimer.current) clearTimeout(retryTimer.current);
        if (!navigatingRef.current) {
          retryTimer.current = setTimeout(() => {
            void enqueueSave(stepRef.current);
          }, RETRY_DELAY);
        }
      }
    });
    saveQueue.current = task.catch(() => undefined);
    return saveQueue.current;
  }, [reloadLatest]);

  const scheduleSave = useCallback(() => {
    if (!readyRef.current || navigatingRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveState('SAVING');
    saveTimer.current = setTimeout(() => {
      void enqueueSave(stepRef.current);
    }, SAVE_DELAY);
  }, [enqueueSave]);

  useEffect(() => {
    if (!catalog) return;
    if (initialisedRef.current) return;
    initialisedRef.current = true;

    async function openDraft() {
      try {
        if (initialDraftId) {
          const page = await getRequestPage(initialDraftId);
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
        if (routeRef.current) scheduleSave();
      }
    }

    void openDraft();
  }, [applyPage, catalog, initialDraftId, scheduleSave]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, []);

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
      needText,
      resources,
      limits: catalog.limits,
      catalog,
      answers,
    });
  }, [answers, catalog, designation, needText, resources, step]);

  const currentStepValid = problems.length === 0;

  const completedSteps = useMemo(() => {
    if (!catalog) return new Set<number>();
    const completed = new Set<number>();
    for (let number = 1; number <= 7; number += 1) {
      const found = stepProblems(number, {
        designationId: designation?.id ?? null,
        needText,
        resources,
        limits: catalog.limits,
        catalog,
        answers,
      });
      if (found.length === 0) completed.add(number);
    }
    return completed;
  }, [answers, catalog, designation, needText, resources]);

  const loadReview = useCallback(async () => {
    const id = draftIdRef.current;
    if (!id) return;
    const token = reviewToken.current + 1;
    reviewToken.current = token;
    setReviewLoading(true);
    try {
      await enqueueSave(8);
      const [page, validation] = await Promise.all([getRequestPage(id), validateDraft(id)]);
      if (reviewToken.current !== token) return;
      versionRef.current = page.version;
      setReview({ briefText: page.briefText, items: validation.items });
    } catch (error) {
      if (reviewToken.current !== token) return;
      const details = readApiError(error);
      setReview({
        briefText: '',
        items: [
          {
            question: 'request',
            step: 1,
            code: 'REVIEW_UNAVAILABLE',
            message: details.message ?? 'Could not check the request. Try again.',
          },
        ],
      });
    } finally {
      if (reviewToken.current === token) setReviewLoading(false);
    }
  }, [enqueueSave]);

  useEffect(() => {
    if (step !== 8) return;
    if (!readyRef.current) return;
    void loadReview();
  }, [step, loadReview, initialLoading]);

  useEffect(() => {
    if (!catalog || !designation || !draftId) return;
    const token = extractToken.current + 1;
    extractToken.current = token;
    const timer = setTimeout(() => {
      extractSuggestions(draftId, designation.id, needText)
        .then((result) => {
          if (extractToken.current !== token) return;
          const found: Partial<Record<AnswerKey, ExtractSuggestion>> = {};
          for (const suggestion of result.suggestions) {
            const key = SUGGESTED_QUESTIONS[suggestion.question];
            if (!key || answersRef.current[key]) continue;
            found[key] = suggestion;
          }
          setSuggestions(found);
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
          if (extractToken.current === token) setSuggestions({});
        });
    }, 600);
    return () => clearTimeout(timer);
  }, [catalog, designation, draftId, needText]);

  function confirmSuggestionsForStep(stepNumber: number): AnswersState {
    const next: AnswersState = { ...answersRef.current };
    for (const key of STEP_QUESTIONS[stepNumber] ?? []) {
      const suggestion = suggestions[key];
      if (next[key] || !suggestion) continue;
      const option = optionsFor(catalog as RequestCatalog, key).find(
        (item) => item.value === suggestion.code,
      );
      if (!option) continue;
      next[key] = { value: option.value, label: option.label, source: 'EXTRACTED' };
    }
    applyAnswers(next);
    return next;
  }

  function goToStep(nextStep: number) {
    stepRef.current = nextStep;
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (readyRef.current) void enqueueSave(nextStep);
  }

  function handleContinue() {
    if (!currentStepValid) return;
    confirmSuggestionsForStep(step);
    if (returnToReview) {
      setReturnToReview(false);
      goToStep(8);
      return;
    }
    if (step < 8) goToStep(step + 1);
  }

  function handleBack() {
    if (returnToReview) {
      setReturnToReview(false);
      goToStep(8);
      return;
    }
    if (step > 1) goToStep(step - 1);
  }

  function handleEditStep(target: number) {
    setReturnToReview(true);
    goToStep(target);
  }

  function handlePickDesignation(picked: DesignationSummary) {
    designationRef.current = picked;
    setDesignation(picked);
    scheduleSave();
  }

  function handleNeedChange(value: string) {
    needRef.current = value;
    setNeedText(value);
    scheduleSave();
  }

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

  function handleSelectAnswer(key: AnswerKey, value: string, label: string) {
    const next: AnswersState = { ...answersRef.current };
    next[key] = value === '' ? null : { value, label, source: 'USER' };
    applyAnswers(next);
    scheduleSave();
  }

  function handleAcceptSuggestion(key: AnswerKey, suggestion: ExtractSuggestion) {
    if (answersRef.current[key]) return;
    const next: AnswersState = { ...answersRef.current };
    next[key] = { value: suggestion.code, label: suggestion.label, source: 'EXTRACTED' };
    applyAnswers(next);
    scheduleSave();
  }

  async function handleGetAdvice() {
    if (!review || review.items.length > 0 || hasUnavailable || reviewLoading) return;
    navigatingRef.current = true;
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
      retryTimer.current = null;
    }
    try {
      await enqueueSave(8);
      const id = draftIdRef.current;
      if (!id) return;
      const latest = await getRequestPage(id);
      versionRef.current = latest.version;
      router.push(`/app/requests/${id}/advice?draft=${latest.version}`);
    } catch {
      navigatingRef.current = false;
    }
  }

  async function handleDiscard() {
    const id = draftIdRef.current;
    if (!id) return;
    setDiscarding(true);
    try {
      await discardDraft(id);
      router.push('/app/requests');
    } catch {
      setDiscarding(false);
      setDiscardOpen(false);
    }
  }

  if (!catalog && !catalogError) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <RefreshCw className="mx-auto h-8 w-8 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-foreground">Loading the request catalog…</p>
      </div>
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
      <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <RefreshCw className="mx-auto h-8 w-8 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-foreground">Preparing your draft…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
      <header className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <span
            data-testid="requisition-code-badge"
            className="rounded border border-border bg-muted px-2.5 py-1 font-mono text-xs font-bold text-foreground"
          >
            {requisitionNo || 'DRAFT'}
          </span>
          <span className="text-xs text-muted-foreground">
            {returnToReview ? 'Editing from Review' : `Step ${step} of ${WIZARD_STEPS.length}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div data-testid="autosave-indicator" className="flex items-center gap-1.5 font-medium" role="status">
            {saveState === 'SAVING' ? (
              <span className="text-primary">Saving…</span>
            ) : saveState === 'SAVED' ? (
              <span className="text-muted-foreground">{savedAt ? `Saved ${savedAt}` : 'Saved'}</span>
            ) : saveState === 'ERROR' ? (
              <span className="flex items-center gap-1 text-danger">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Couldn&apos;t save. Retrying</span>
              </span>
            ) : saveState === 'CONFLICT' ? (
              <span className="text-danger">Draft changed elsewhere</span>
            ) : null}
          </div>

          <button
            type="button"
            data-testid="discard-draft-button"
            onClick={() => setDiscardOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded px-2 text-xs text-muted-foreground hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Discard</span>
          </button>
        </div>
      </header>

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

      <div className="flex flex-col items-start gap-8 lg:flex-row">
        <WizardRail
          currentStep={step}
          completedSteps={completedSteps}
          onStepClick={(target) => {
            if (returnToReview) setReturnToReview(false);
            goToStep(target);
          }}
        />

        <main className="w-full min-w-0 flex-1 space-y-8">
          {step === 1 ? (
            <StepNeed
              catalog={catalog}
              limits={catalog.limits}
              designation={designation}
              needText={needText}
              resources={resources}
              preferredRouteCode={preferredRouteCode}
              suggestions={suggestions}
              suggestedCount={suggestedCount}
              countTouched={countTouched}
              answers={answers}
              advisorName={catalog.advisorName}
              onPickDesignation={handlePickDesignation}
              onNeedChange={handleNeedChange}
              onResourcesChange={handleResourcesChange}
              onPreferredRouteChange={handleRouteChange}
              onAcceptSuggestion={handleAcceptSuggestion}
            />
          ) : null}

          {step >= 2 && step <= 7 ? (
            <StepCards
              stepNumber={step}
              catalog={catalog}
              answers={answers}
              suggestions={suggestions}
              onSelect={handleSelectAnswer}
            />
          ) : null}

          {step === 8 ? (
            <>
              {searchParams.get('adviceChanged') === '1' ? (
                <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                  Your request changed. Review it and get fresh advice.
                </p>
              ) : null}
              <StepReview
                catalog={catalog}
                answers={answers}
                briefText={review?.briefText ?? ''}
                advisorName={catalog.advisorName}
                items={review?.items ?? []}
                loading={reviewLoading || review === null}
                hasUnavailable={hasUnavailable}
                onEditStep={handleEditStep}
                onGetAdvice={() => void handleGetAdvice()}
                advicePendingSave={saveState === 'SAVING' || saveState === 'ERROR' || saveState === 'CONFLICT'}
              />
            </>
          ) : null}

          {step < 8 ? (
            <footer className="flex flex-col justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
              <div>
                {step > 1 || returnToReview ? (
                  <button
                    type="button"
                    data-testid="wizard-back-button"
                    onClick={handleBack}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>{returnToReview ? 'Cancel to Review' : 'Back'}</span>
                  </button>
                ) : null}
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  data-testid="wizard-continue-button"
                  disabled={!currentStepValid}
                  onClick={handleContinue}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary px-8 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>{returnToReview ? 'Update and return to Review' : 'Continue'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {!currentStepValid && problems.length > 0 ? (
                  <p data-testid="step-validation-message" className="text-right text-xs text-danger" role="status">
                    {problems[0].message}
                  </p>
                ) : null}
              </div>
            </footer>
          ) : null}
        </main>
      </div>

      <DiscardModal
        isOpen={discardOpen}
        isDiscarding={discarding}
        requisitionNo={requisitionNo}
        onConfirm={() => void handleDiscard()}
        onCancel={() => setDiscardOpen(false)}
      />
    </div>
  );
}
