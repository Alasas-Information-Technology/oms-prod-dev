"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import {
  createDraft,
  getRequestPage,
  autosaveDraft,
  validateDraft,
  discardDraft,
} from '@/lib/request-flow/api';
import {
  RequestPagePayload,
  ExtractedSuggestion,
} from '@/lib/request-flow/types';
import { buildBriefText } from '@/lib/request-flow/brief';
import { WizardRail, WIZARD_STEPS } from './WizardRail';
import { StepNeed } from './StepNeed';
import { StepCards } from './StepCards';
import { StepReview } from './StepReview';
import { DiscardModal } from './DiscardModal';
import { ArrowLeft, ArrowRight, Trash2, AlertCircle, RefreshCw } from 'lucide-react';

interface WizardProps {
  initialDraftId?: string;
}

export function Wizard({ initialDraftId }: WizardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPreferredRoute = searchParams.get('preferredRoute');

  const { routes, questions, hasWizardQuestions, advisorName, maxResources, loading: catalogLoading, error: catalogError } =
    useCatalog();

  // Core Draft State
  const [draftId, setDraftId] = useState<string | null>(initialDraftId || null);
  const [requisitionNo, setRequisitionNo] = useState<string>('');
  const [version, setVersion] = useState<number>(1);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [returnToReview, setReturnToReview] = useState<boolean>(false);

  // Form Fields
  const [roleName, setRoleName] = useState<string>('');
  const [needText, setNeedText] = useState<string>('');
  const [resources, setResources] = useState<number>(1);
  const [preferredRouteCode, setPreferredRouteCode] = useState<string | null>(
    initialPreferredRoute || null,
  );

  // Factor Answers: factorCode -> { optionCode, source }
  const [answers, setAnswers] = useState<
    Record<string, { optionCode: string; source: 'USER' | 'EXTRACTED' }>
  >({});

  // Loading & Autosave status
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [autosaveState, setAutosaveState] = useState<
    'IDLE' | 'SAVING' | 'SAVED' | 'ERROR' | 'CONFLICT'
  >('IDLE');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);

  // Discard Modal
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);

  // Refs for autosave debounce & serialized queue
  const autosaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstLoadRef = useRef(true);
  const isSavingRef = useRef(false);
  const pendingSaveRef = useRef<{ stepOverride?: number } | null>(null);
  const versionRef = useRef(version);
  versionRef.current = version;

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const roleNameRef = useRef(roleName);
  roleNameRef.current = roleName;
  const needTextRef = useRef(needText);
  needTextRef.current = needText;
  const resourcesRef = useRef(resources);
  resourcesRef.current = resources;
  const preferredRouteRef = useRef(preferredRouteCode);
  preferredRouteRef.current = preferredRouteCode;
  const currentStepRef = useRef(currentStep);
  currentStepRef.current = currentStep;
  const draftIdRef = useRef(draftId);
  draftIdRef.current = draftId;

  const [draftLoadError, setDraftLoadError] = useState<string | null>(null);

  // Initialize or resume draft
  useEffect(() => {
    if (catalogLoading || catalogError || !hasWizardQuestions) return;
    let mounted = true;

    async function initDraft() {
      try {
        const urlIdMatch =
          typeof window !== 'undefined'
            ? window.location.pathname.match(/\/app\/requests\/([^\/]+)\/edit/)
            : null;
        const effectiveId = initialDraftId || (urlIdMatch ? urlIdMatch[1] : null);

        if (effectiveId) {
          // Resume existing draft
          const page = await getRequestPage(effectiveId);
          if (!mounted) return;

          if (!Array.isArray(page.answers)) {
            setDraftLoadError("This draft uses the revised request format. This wizard needs to be updated before it can edit the draft.");
            return;
          }

          setDraftId(page.id);
          draftIdRef.current = page.id;
          setRequisitionNo(page.requisitionNo);
          setVersion(page.version);
          versionRef.current = page.version;
          setCurrentStep(page.wizardStep || 1);
          currentStepRef.current = page.wizardStep || 1;
          setRoleName(page.roleName || '');
          setNeedText(page.needText || '');
          setResources(page.resources || 1);
          setPreferredRouteCode(page.preferredRouteCode || null);

          const answerMap: Record<string, { optionCode: string; source: 'USER' | 'EXTRACTED' }> = {};
          page.answers.forEach((a) => {
            answerMap[a.factorCode] = {
              optionCode: a.optionCode,
              source: a.source,
            };
          });
          setAnswers(answerMap);
        } else {
          // Create new draft or reuse recent empty draft (Rule D2)
          const newDraft = await createDraft();
          if (!mounted) return;

          setDraftId(newDraft.id);
          draftIdRef.current = newDraft.id;
          setRequisitionNo(newDraft.requisitionNo);
          setVersion(newDraft.version);
          versionRef.current = newDraft.version;
          setCurrentStep(newDraft.wizardStep || 1);
          currentStepRef.current = newDraft.wizardStep || 1;

          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', `/app/requests/${newDraft.id}/edit`);
          }

          if (initialPreferredRoute) {
            setPreferredRouteCode(initialPreferredRoute);
          }
        }
      } catch (err: any) {
        if (!mounted) return;
        setDraftLoadError('Could not open the draft. Try again.');
      } finally {
        if (mounted) {
          setInitialLoading(false);
          // Let initial state settle before enabling autosave trigger
          setTimeout(() => {
            isFirstLoadRef.current = false;
          }, 400);
        }
      }
    }

    initDraft();

    return () => {
      mounted = false;
    };
  }, [catalogLoading, catalogError, hasWizardQuestions, initialDraftId, initialPreferredRoute]);

  // Set of factors explicitly answered by user
  const userAnsweredFactors = useMemo(() => {
    const set = new Set<string>();
    Object.entries(answers).forEach(([code, ans]) => {
      if (ans.source === 'USER') set.add(code);
    });
    return set;
  }, [answers]);

  // Core serialized autosave executor
  const flushAutosave = useCallback(async (stepOverride?: number) => {
    const curDraftId = draftIdRef.current;
    if (!curDraftId || isFirstLoadRef.current) return;

    if (isSavingRef.current) {
      pendingSaveRef.current = { stepOverride };
      return;
    }

    isSavingRef.current = true;
    setAutosaveState('SAVING');

    try {
      const factorPayload = Object.entries(answersRef.current).map(([factorCode, ans]) => ({
        factorCode,
        optionCode: ans.optionCode,
        source: ans.source,
      }));

      const targetStep = stepOverride !== undefined ? stepOverride : currentStepRef.current;

      const res = await autosaveDraft(curDraftId, {
        version: versionRef.current,
        wizardStep: targetStep,
        roleName: roleNameRef.current,
        needText: needTextRef.current,
        resources: resourcesRef.current,
        preferredRouteCode: preferredRouteRef.current,
        factors: factorPayload,
      });

      setVersion(res.version);
      versionRef.current = res.version;
      setAutosaveState('SAVED');

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setLastSavedTime(`${hh}:${mm}`);
    } catch (err: any) {
      if (err?.response?.status === 409 || err?.status === 409) {
        setAutosaveState('CONFLICT');
        setConflictMessage('Draft was modified by another session. Please refresh.');
      } else {
        setAutosaveState('ERROR');
      }
    } finally {
      isSavingRef.current = false;
      if (pendingSaveRef.current) {
        const next = pendingSaveRef.current;
        pendingSaveRef.current = null;
        flushAutosave(next.stepOverride);
      }
    }
  }, []);

  // Autosave trigger whenever form changes (Debounced ~800ms)
  const triggerAutosave = useCallback(
    (stepOverride?: number) => {
      if (!draftIdRef.current || isFirstLoadRef.current) return;

      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }

      setAutosaveState('SAVING');

      autosaveTimeoutRef.current = setTimeout(() => {
        flushAutosave(stepOverride);
      }, 800);
    },
    [flushAutosave],
  );

  // Trigger autosave on field mutations
  useEffect(() => {
    triggerAutosave();
  }, [roleName, needText, resources, preferredRouteCode, answers, triggerAutosave]);

  // Handle card option selection
  const handleSelectOption = (factorCode: string, optionCode: string) => {
    setAnswers((prev) => ({
      ...prev,
      [factorCode]: {
        optionCode,
        source: 'USER', // Clicking always makes it user-confirmed
      },
    }));
  };

  // Handle accepting brief reader suggestion (Rule W10)
  const handleAcceptSuggestion = (suggestion: ExtractedSuggestion) => {
    // Only accept if not already answered by user
    if (answers[suggestion.factorCode]?.source === 'USER') return;

    setAnswers((prev) => ({
      ...prev,
      [suggestion.factorCode]: {
        optionCode: suggestion.optionCode,
        source: 'EXTRACTED', // tagged as suggested
      },
    }));
  };

  // Validation per step
  const stepValidation = useMemo(() => {
    const errors: Array<{ step: number; field: string; message: string }> = [];

    // Step 1: The need
    const trimmedRole = roleName.trim();
    if (!trimmedRole) {
      errors.push({ step: 1, field: 'roleName', message: 'Role or task name is required.' });
    } else if (trimmedRole.length < 3 || trimmedRole.length > 120) {
      errors.push({ step: 1, field: 'roleName', message: 'Role must be between 3 and 120 characters.' });
    }
    if (needText && needText.length > 500) {
      errors.push({ step: 1, field: 'needText', message: 'Need text cannot exceed 500 characters.' });
    }
    if (!resources || resources < 1 || resources > maxResources) {
      errors.push({ step: 1, field: 'resources', message: `Resources must be between 1 and ${maxResources}.` });
    }

    // Question options lookup map for active check (Rule W8)
    const questionMap = new Map(questions.map((q) => [q.factorCode, q]));

    const checkAnswer = (code: string, step: number, label: string) => {
      const ans = answers[code];
      if (!ans || !ans.optionCode) {
        errors.push({ step, field: code, message: `${label} is required.` });
        return;
      }
      const q = questionMap.get(code);
      const opt = q?.options.find((o) => o.optionCode === ans.optionCode);
      if (opt && !opt.isActive) {
        errors.push({
          step,
          field: code,
          message: `Selected option '${opt.optionLabel}' is no longer available.`,
        });
      }
    };

    // Step 2: Scope
    checkAnswer('BRAIN_TYPE', 2, 'Type of work');
    checkAnswer('BRAIN_LEVEL', 2, 'Seniority level');
    // BRAIN_AREA is optional, but if answered, check isActive
    if (answers['BRAIN_AREA']?.optionCode) {
      const q = questionMap.get('BRAIN_AREA');
      const opt = q?.options.find((o) => o.optionCode === answers['BRAIN_AREA']?.optionCode);
      if (opt && !opt.isActive) {
        errors.push({
          step: 2,
          field: 'BRAIN_AREA',
          message: `Selected area '${opt.optionLabel}' is no longer available.`,
        });
      }
    }

    // Step 3: Location
    checkAnswer('LOCATION', 3, 'Work location');

    // Step 4: Speed
    checkAnswer('SPEED', 4, 'Speed to start');

    // Step 5: Working Hours
    checkAnswer('HOURS', 5, 'Working hours');

    // Step 6: Situation & Duration (Both required on Step 6!)
    checkAnswer('SITUATION', 6, 'Situation');
    checkAnswer('DURATION', 6, 'Duration');

    // Step 7: Cost
    checkAnswer('COST', 7, 'Cost preference');

    return errors;
  }, [roleName, needText, resources, maxResources, answers, questions]);

  // Current step errors
  const currentStepErrors = useMemo(() => {
    return stepValidation.filter((e) => e.step === currentStep);
  }, [stepValidation, currentStep]);

  const isCurrentStepValid = currentStepErrors.length === 0;

  // Completed steps calculation
  const completedSteps = useMemo(() => {
    const set = new Set<number>();
    for (let s = 1; s <= 7; s++) {
      if (!stepValidation.some((e) => e.step === s)) {
        set.add(s);
      }
    }
    if (stepValidation.length === 0 && roleName.trim().length >= 3) {
      set.add(8);
    }
    return set;
  }, [stepValidation, roleName]);

  // Navigate to step
  const goToStep = (step: number) => {
    if (step === currentStep) return;
    setCurrentStep(step);
    currentStepRef.current = step;
    flushAutosave(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle Continue
  const handleContinue = () => {
    if (!isCurrentStepValid) return;

    if (returnToReview) {
      setReturnToReview(false);
      goToStep(8);
    } else if (currentStep < 8) {
      goToStep(currentStep + 1);
    }
  };

  // Handle Back
  const handleBack = () => {
    if (returnToReview) {
      setReturnToReview(false);
      goToStep(8);
    } else if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  };

  // Handle Edit link from Review
  const handleEditFromReview = (targetStep: number) => {
    setReturnToReview(true);
    goToStep(targetStep);
  };

  // Discard draft
  const handleConfirmDiscard = async () => {
    if (!draftId) return;
    try {
      setIsDiscarding(true);
      await discardDraft(draftId);
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('rasikh_active_draft_id');
      }
      router.push('/app/requests');
    } catch {
      setIsDiscarding(false);
      setIsDiscardOpen(false);
    }
  };

  // Computed Brief Text matching Spec 5.4 template
  const computedBriefText = useMemo(() => {
    const qMap = new Map(questions.map((q) => [q.factorCode, q]));
    const getOptLabel = (code: string) => {
      const optCode = answers[code]?.optionCode;
      if (!optCode) return undefined;
      return qMap.get(code)?.options.find((o) => o.optionCode === optCode)?.optionLabel;
    };

    return buildBriefText({
      resources,
      role: roleName,
      situationLabel: getOptLabel('SITUATION'),
      speedLabel: getOptLabel('SPEED'),
      durationLabel: getOptLabel('DURATION'),
      hoursLabel: getOptLabel('HOURS'),
      locationLabel: getOptLabel('LOCATION'),
      levelLabel: getOptLabel('BRAIN_LEVEL'),
      typeLabel: getOptLabel('BRAIN_TYPE'),
      areaLabel: getOptLabel('BRAIN_AREA'),
      costLabel: getOptLabel('COST'),
      needText,
    });
  }, [resources, roleName, needText, answers, questions]);

  // Loading Screen
  const loadError = catalogError ?? draftLoadError ?? (!catalogLoading && !hasWizardQuestions
    ? "This wizard needs to be updated to use the revised request catalog."
    : null);

  if (!loadError && (catalogLoading || initialLoading)) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
        <div className="inline-block animate-spin text-primary">
          <RefreshCw className="w-8 h-8" />
        </div>
        <p className="text-sm font-medium text-foreground">Preparing requisition draft...</p>
      </div>
    );
  }

  // Error Screen
  if (loadError) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-4 rounded-xl bg-danger/10 text-danger text-sm flex items-center justify-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span role="alert">{loadError}</span>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[44px] px-6 rounded-lg bg-primary text-primary-foreground font-medium text-sm"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Top Header Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border gap-3">
        <div className="flex items-center gap-3">
          <span
            data-testid="requisition-code-badge"
            className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-muted text-foreground border border-border"
          >
            {requisitionNo || 'DRAFT'}
          </span>
          <span className="text-xs text-muted-foreground">
            {returnToReview ? 'Editing from Review' : `Step ${currentStep} of ${WIZARD_STEPS.length}`}
          </span>
        </div>

        {/* Autosave status indicator & Discard action */}
        <div className="flex items-center gap-4 text-xs">
          <div data-testid="autosave-indicator" className="flex items-center gap-1.5 font-medium">
            {autosaveState === 'SAVING' ? (
              <span className="text-primary flex items-center gap-1 animate-pulse">
                <span>Saving...</span>
              </span>
            ) : autosaveState === 'SAVED' ? (
              <span className="text-muted-foreground">
                Saved {lastSavedTime || 'just now'}
              </span>
            ) : autosaveState === 'ERROR' ? (
              <span className="text-danger flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Couldn&apos;t save. Retrying</span>
              </span>
            ) : autosaveState === 'CONFLICT' ? (
              <span className="text-danger flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{conflictMessage}</span>
              </span>
            ) : null}
          </div>

          <button
            type="button"
            data-testid="discard-draft-button"
            onClick={() => setIsDiscardOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-danger transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-2 py-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Discard</span>
          </button>
        </div>
      </header>

      {/* Version Conflict Warning Banner */}
      {autosaveState === 'CONFLICT' && (
        <div
          data-testid="version-conflict-banner"
          className="p-4 rounded-xl border border-danger/40 bg-danger/10 text-danger flex items-center justify-between text-xs"
        >
          <span>{conflictMessage || 'Draft was modified by another session. Please refresh.'}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-3 py-1.5 rounded bg-danger text-destructive-foreground font-semibold hover:bg-danger/90"
          >
            Refresh page
          </button>
        </div>
      )}

      {/* Main Body: Left Rail + Step Content */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Step Navigation Rail */}
        <WizardRail
          currentStep={currentStep}
          completedSteps={completedSteps}
          onStepClick={(step) => {
            if (returnToReview) setReturnToReview(false);
            goToStep(step);
          }}
        />

        {/* Step Content Container */}
        <main className="flex-1 w-full min-w-0 space-y-8">
          {currentStep === 1 && (
            <StepNeed
              roleName={roleName}
              needText={needText}
              resources={resources}
              preferredRouteCode={preferredRouteCode}
              routes={routes}
              questions={questions}
              advisorName={advisorName}
              maxResources={maxResources}
              userAnsweredFactors={userAnsweredFactors}
              onRoleChange={setRoleName}
              onNeedChange={setNeedText}
              onResourcesChange={setResources}
              onPreferredRouteChange={setPreferredRouteCode}
              onAcceptSuggestion={handleAcceptSuggestion}
            />
          )}

          {currentStep >= 2 && currentStep <= 7 && (
            <StepCards
              stepNumber={currentStep}
              questions={questions}
              answers={answers}
              onSelectOption={handleSelectOption}
            />
          )}

          {currentStep === 8 && (
            <>
            {searchParams.get("adviceChanged") === "1" && (
              <p role="status">Your request changed. Review it and get fresh advice.</p>
            )}
            <StepReview
              roleName={roleName}
              needText={needText}
              resources={resources}
              preferredRouteCode={preferredRouteCode}
              routes={routes}
              questions={questions}
              answers={answers}
              briefText={computedBriefText}
              advisorName={advisorName}
              validationErrors={stepValidation}
              onEditStep={handleEditFromReview}
              advicePendingSave={autosaveState !== "SAVED" && autosaveState !== "IDLE"}
              onGetAdvice={() => {
                router.push(`/app/requests/${draftId}/advice?draft=${versionRef.current}`);
              }}
            />
            </>
          )}

          {/* Bottom Action Bar (Steps 1 to 7) */}
          {currentStep < 8 && (
            <footer className="pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                {currentStep > 1 && (
                  <button
                    type="button"
                    data-testid="wizard-back-button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{returnToReview ? 'Cancel to Review' : 'Back'}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  data-testid="wizard-continue-button"
                  disabled={!isCurrentStepValid}
                  onClick={handleContinue}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-8 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span>{returnToReview ? 'Update & Return to Review' : 'Continue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {!isCurrentStepValid && currentStepErrors.length > 0 && (
                  <p
                    data-testid="step-validation-message"
                    className="text-xs text-danger text-right"
                  >
                    {currentStepErrors[0].message}
                  </p>
                )}
              </div>
            </footer>
          )}
        </main>
      </div>

      {/* In-page Discard Confirmation Modal */}
      <DiscardModal
        isOpen={isDiscardOpen}
        isDiscarding={isDiscarding}
        requisitionNo={requisitionNo}
        onConfirm={handleConfirmDiscard}
        onCancel={() => setIsDiscardOpen(false)}
      />
    </div>
  );
}