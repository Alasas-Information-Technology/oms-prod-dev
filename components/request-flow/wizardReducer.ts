import {
  answersFromPage,
  draftAnswerInput,
  emptyAnswers,
  type AnswersState,
} from '@/lib/request-flow/answers';
import type { ApiErrorDetails } from '@/lib/request-flow/api';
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
  RequestPage,
  RouteAdvice,
  SavedBudgetDetail,
  ValidationItem,
} from '@/lib/request-flow/types';

export interface WizardState {
  // Core draft identity & navigation
  draftId: string | null;
  requisitionNo: string;
  step: number;
  returnToReview: boolean;
  initialLoading: boolean;
  loadError: string | null;

  // Step 1 (Need) & Step 2 (Brain) fields
  designation: DesignationSummary | null;
  resources: number;
  countTouched: boolean;
  preferredRouteCode: string | null;
  jobFamilyId: string | null;
  functionalAreaSource: 'AUTO' | 'MANUAL' | null;
  salaryGradeId: string | null;
  jobProfile: JobProfileSummary | null;
  jobProfileSource: 'AUTO' | 'MANUAL' | null;
  oldDraftProfilePrompt: string | null;
  jdAdditionalText: string;
  jdNote: string | null;
  clearedRouteNotice: string | null;
  familyWeightNotice: string | null;
  step1Error: string | null;
  suggestedCount: number | null;

  answers: AnswersState;
  durationValue: number | null;
  durationUnit: 'WEEK' | 'MONTH' | null;
  durationResetNotice: string | null;

  // KSCR scoring & profile preset actions
  scoringLines: NonNullable<RequestPage['lines']>;
  weightWork: Record<string, boolean>;
  presetPending: boolean;
  presetError: string | null;

  // Brain server validation
  brainIssues: ValidationItem[];
  brainValidating: boolean;

  // Step 3 (Budget)
  budgetOptionsLoading: boolean;
  budgetOptionsError: string | null;
  budgetRetry: number;
  budgetOptions: BudgetOptionsResult | null;
  savedBudget: SavedBudgetDetail | null;
  budgetInput: BudgetAutosaveInput | null;
  autoRunning: boolean;

  // Step 4 (Review & Advice)
  reviewIssues: ValidationItem[] | null;
  reviewLoading: boolean;
  reviewFailure: string | null;
  adviceSession: RequestPage | null;
  routeAdvice: RouteAdvice | null;
  preparingAdvice: 'saving' | 'analysing' | null;
  adviceError: string | null;
  initialAdviceFailure: ApiErrorDetails | null;

  // Discard dialog
  discardOpen: boolean;
  discardError: string | null;
  discarding: boolean;
}

export type WizardAction =
  | { type: 'INIT_CREATED'; id: string; requisitionNo: string; step: number }
  | { type: 'INIT_FAILED'; error: string }
  | { type: 'INIT_DONE' }
  | { type: 'APPLY_PAGE'; page: RequestPage }
  | { type: 'APPLY_AUTOSAVE_RESULT'; result: AutosaveDraftResult; sentPayload: AutosaveDraftInput }
  | { type: 'GO_TO_STEP'; step: number; clearReturnToReview?: boolean }
  | { type: 'SET_RETURN_TO_REVIEW'; value: boolean }
  | { type: 'SET_STEP1_ERROR'; message: string | null }
  | { type: 'PICK_DESIGNATION'; designation: DesignationSummary }
  | { type: 'CHANGE_JOB_FAMILY'; jobFamilyId: string; familyName?: string | null }
  | { type: 'SET_SALARY_GRADE'; salaryGradeId: string | null }
  | { type: 'CHANGE_JD_TEXT'; text: string }
  | { type: 'CHANGE_RESOURCES'; value: number }
  | { type: 'SET_SUGGESTED_RESOURCES'; count: number }
  | { type: 'CHANGE_ROUTE'; routeCode: string | null }
  | { type: 'UPDATE_ANSWER'; key: AnswerKey; answer: AnswersState[AnswerKey] }
  | { type: 'CHANGE_DURATION'; stop: DurationStop }
  | { type: 'SET_WEIGHT_WORK'; lineId: string; busy: boolean }
  | { type: 'WEIGHTS_SAVED'; lineId: string; scoring: LineScoring }
  | { type: 'SET_SCORING_FROM_PAGE'; page: RequestPage }
  | { type: 'SET_BRAIN_VALIDATING'; validating: boolean }
  | { type: 'SET_BRAIN_ISSUES'; issues: ValidationItem[] }
  | { type: 'SET_BUDGET_OPTIONS_STATE'; loading?: boolean; error?: string | null; options?: BudgetOptionsResult; freshBudget?: SavedBudgetDetail | null }
  | { type: 'CHANGE_BUDGET'; budget: BudgetAutosaveInput }
  | { type: 'SET_AUTO_RUNNING'; running: boolean }
  | { type: 'BUDGET_AUTO_APPLIED'; savedBudget: SavedBudgetDetail }
  | { type: 'SET_PRESET_STATE'; pending?: boolean; error?: string | null; bumpBudget?: boolean }
  | { type: 'SET_REVIEW_STATE'; loading?: boolean; failure?: string | null; issues?: ValidationItem[] | null; page?: RequestPage }
  | {
      type: 'SET_ADVICE_STATE';
      preparing?: 'saving' | 'analysing' | null;
      error?: string | null;
      session?: RequestPage | null;
      routeAdvice?: RouteAdvice | null;
      initialFailure?: ApiErrorDetails | null;
    }
  | { type: 'SET_DISCARD_STATE'; open?: boolean; error?: string | null; discarding?: boolean };

export function createInitialWizardState(preferredRouteCode: string | null = null): WizardState {
  return {
    draftId: null,
    requisitionNo: '',
    step: 1,
    returnToReview: false,
    initialLoading: true,
    loadError: null,
    designation: null,
    resources: 1,
    countTouched: false,
    preferredRouteCode,
    jobFamilyId: null,
    functionalAreaSource: null,
    salaryGradeId: null,
    jobProfile: null,
    jobProfileSource: null,
    oldDraftProfilePrompt: null,
    jdAdditionalText: '',
    jdNote: null,
    clearedRouteNotice: null,
    familyWeightNotice: null,
    step1Error: null,
    suggestedCount: null,
    answers: emptyAnswers(),
    durationValue: null,
    durationUnit: null,
    durationResetNotice: null,
    scoringLines: [],
    weightWork: {},
    presetPending: false,
    presetError: null,
    brainIssues: [],
    brainValidating: false,
    budgetOptionsLoading: true,
    budgetOptionsError: null,
    budgetRetry: 0,
    budgetOptions: null,
    savedBudget: null,
    budgetInput: null,
    autoRunning: false,
    reviewIssues: null,
    reviewLoading: false,
    reviewFailure: null,
    adviceSession: null,
    routeAdvice: null,
    preparingAdvice: null,
    adviceError: null,
    initialAdviceFailure: null,
    discardOpen: false,
    discardError: null,
    discarding: false,
  };
}

export function extractScoringLines(page: RequestPage): NonNullable<RequestPage['lines']> {
  if (page.lines?.length) return page.lines;
  if (page.lineId) {
    return [
      {
        lineId: page.lineId,
        roleName: page.roleName ?? page.role?.name,
        scoring: page.scoring,
        jobProfile: page.jobProfile,
      },
    ];
  }
  return [];
}

/** Serializes the current wizard state into the PUT /draft or /revision autosave payload. */
export function buildAutosavePayload(
  state: WizardState,
  stepValue: number,
  version: number,
  maxResourcesLimit?: number,
): AutosaveDraftInput {
  return {
    version,
    wizardStep: stepValue,
    designationId: state.designation?.id ?? null,
    jobFamilyId: state.jobFamilyId,
    salaryGradeId: state.salaryGradeId ?? undefined,
    jdAdditionalText: state.jdAdditionalText,
    durationValue: state.durationValue,
    durationUnit: state.durationValue != null ? 'MONTH' : null,
    resources: Math.min(Math.max(1, state.resources), maxResourcesLimit ?? Math.max(1, state.resources)),
    preferredRouteCode: state.preferredRouteCode,
    routeInMind: state.preferredRouteCode,
    answers: draftAnswerInput(state.answers),
    budget: state.budgetInput ?? undefined,
  };
}

export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'INIT_CREATED':
      return {
        ...state,
        draftId: action.id,
        requisitionNo: action.requisitionNo,
        step: action.step,
      };
    case 'INIT_FAILED':
      return { ...state, loadError: action.error };
    case 'INIT_DONE':
      return { ...state, initialLoading: false };

    case 'APPLY_PAGE': {
      const { page } = action;
      const savedStep = page.status === 'SENT_BACK' ? 4 : Math.min(4, Math.max(1, page.wizardStep));
      const initialStep = page.durationResetNotice ? Math.min(2, savedStep) : savedStep;
      return {
        ...state,
        draftId: page.id,
        requisitionNo: page.requisitionNo,
        step: initialStep,
        designation: page.role
          ? { id: page.role.id, code: page.role.code, name: page.role.name, summary: null }
          : null,
        jobFamilyId: page.jobFamilyId ?? page.answers?.area?.id ?? null,
        functionalAreaSource: page.jobFamilySource ?? page.functionalAreaSource ?? null,
        salaryGradeId: page.salaryGradeId ?? null,
        jobProfileSource: page.jobProfileSource ?? null,
        jobProfile: page.jobProfile ?? page.lines?.[0]?.jobProfile ?? null,
        scoringLines: extractScoringLines(page),
        oldDraftProfilePrompt: page.oldDraftProfilePrompt ?? null,
        jdAdditionalText: page.jdAdditionalText ?? page.jd?.additionalText ?? '',
        clearedRouteNotice: page.clearedRouteNotice ?? null,
        durationValue: page.durationValue ?? null,
        durationUnit: page.durationUnit ?? null,
        durationResetNotice: page.durationResetNotice ?? null,
        resources: page.resources,
        preferredRouteCode: page.routeInMind ?? page.preferredRouteCode ?? null,
        countTouched: page.resources !== 1,
        answers: answersFromPage(page),
        savedBudget: page.budget ?? null,
        budgetInput: null,
      };
    }

    case 'APPLY_AUTOSAVE_RESULT': {
      const { result, sentPayload } = action;
      let next = state;
      if (result.salaryGradeId !== undefined) {
        next = { ...next, salaryGradeId: result.salaryGradeId };
      }
      if (result.jobProfileSource !== undefined) {
        next = { ...next, jobProfileSource: result.jobProfileSource };
      }
      // First-time profile selection populates designation, level, and location on the backend.
      if (!sentPayload.salaryGradeId && result.salaryGradeId && result.profile) {
        const preset = result.profile;
        next = {
          ...next,
          designation: {
            id: preset.jobLevel.designationId,
            code: '',
            name: preset.jobLevel.name,
            summary: null,
          },
          answers: {
            ...next.answers,
            level: { value: preset.category.categoryId, label: preset.category.code, source: 'USER' },
            location: { value: preset.deployment.deploymentId, label: preset.deployment.name, source: 'USER' },
          },
        };
      }
      if (result.jobProfile !== undefined) {
        next = { ...next, jobProfile: result.jobProfile };
      }
      if (result.scoring !== undefined) {
        const primaryLineId = next.scoringLines[0]?.lineId ?? null;
        next = {
          ...next,
          scoringLines: next.scoringLines.map((line) =>
            line.lineId === primaryLineId ? { ...line, scoring: result.scoring } : line,
          ),
        };
      }
      if (result.jdNote) {
        next = { ...next, jdNote: result.jdNote };
      }
      if (result.budgetCleared && next.budgetInput === sentPayload.budget) {
        next = { ...next, budgetInput: null, savedBudget: null };
      }
      return next;
    }

    case 'GO_TO_STEP':
      return {
        ...state,
        step: action.step,
        returnToReview: action.clearReturnToReview ? false : state.returnToReview,
        adviceSession: null,
        routeAdvice: null,
      };
    case 'SET_RETURN_TO_REVIEW':
      return { ...state, returnToReview: action.value };
    case 'SET_STEP1_ERROR':
      return { ...state, step1Error: action.message };

    case 'PICK_DESIGNATION': {
      const changed = Boolean(state.designation?.id && state.designation.id !== action.designation.id);
      return {
        ...state,
        designation: action.designation,
        jdNote:
          changed && state.jdAdditionalText.trim().length > 0
            ? 'Check your additional text still fits the new role.'
            : state.jdNote,
      };
    }

    case 'CHANGE_JOB_FAMILY': {
      const normalized = action.jobFamilyId || null;
      const changed = state.jobFamilyId !== action.jobFamilyId;
      if (!changed) {
        return { ...state, jobFamilyId: normalized, functionalAreaSource: 'MANUAL' };
      }
      const hadFamily = Boolean(state.jobFamilyId);
      return {
        ...state,
        jobFamilyId: normalized,
        functionalAreaSource: 'MANUAL',
        familyWeightNotice:
          hadFamily && action.familyName ? `Scoring weights will use the defaults for ${action.familyName}.` : null,
        salaryGradeId: null,
        jobProfileSource: null,
        jobProfile: null,
        scoringLines: [],
        designation: null,
        jdNote:
          hadFamily && state.jdAdditionalText.trim().length > 0
            ? 'Check your additional text still fits the new role.'
            : state.jdNote,
      };
    }

    case 'SET_SALARY_GRADE':
      return { ...state, salaryGradeId: action.salaryGradeId };
    case 'CHANGE_JD_TEXT':
      return { ...state, jdAdditionalText: action.text };
    case 'CHANGE_RESOURCES':
      return {
        ...state,
        resources: Math.max(action.value, 0),
        countTouched: true,
        suggestedCount: null,
      };
    case 'SET_SUGGESTED_RESOURCES':
      return state.countTouched
        ? state
        : { ...state, resources: action.count, suggestedCount: action.count };
    case 'CHANGE_ROUTE':
      return { ...state, preferredRouteCode: action.routeCode };

    case 'UPDATE_ANSWER':
      return {
        ...state,
        answers: { ...state.answers, [action.key]: action.answer },
        brainIssues: state.brainIssues.filter((item) => item.question !== action.key),
      };
    case 'CHANGE_DURATION':
      return {
        ...state,
        durationValue: action.stop.value,
        durationUnit: action.stop.unit,
        durationResetNotice: null,
        brainIssues: state.brainIssues.filter((item) => item.question !== 'duration'),
      };

    case 'SET_WEIGHT_WORK':
      return {
        ...state,
        weightWork: { ...state.weightWork, [action.lineId]: action.busy },
      };
    case 'WEIGHTS_SAVED':
      return {
        ...state,
        scoringLines: state.scoringLines.map((line) =>
          line.lineId === action.lineId ? { ...line, scoring: action.scoring } : line,
        ),
      };
    case 'SET_SCORING_FROM_PAGE':
      return {
        ...state,
        scoringLines: extractScoringLines(action.page),
      };
    case 'SET_BRAIN_VALIDATING':
      return { ...state, brainValidating: action.validating };
    case 'SET_BRAIN_ISSUES':
      return { ...state, brainIssues: action.issues };

    case 'SET_BUDGET_OPTIONS_STATE':
      return {
        ...state,
        budgetOptionsLoading: action.loading ?? state.budgetOptionsLoading,
        budgetOptionsError:
          action.error !== undefined ? action.error : state.budgetOptionsError,
        budgetOptions: action.options !== undefined ? action.options : state.budgetOptions,
        savedBudget: action.freshBudget ? action.freshBudget : state.savedBudget,
        budgetInput: action.freshBudget ? null : state.budgetInput,
      };
    case 'CHANGE_BUDGET':
      return { ...state, budgetInput: action.budget };
    case 'SET_AUTO_RUNNING':
      return { ...state, autoRunning: action.running };
    case 'BUDGET_AUTO_APPLIED':
      return {
        ...state,
        savedBudget: action.savedBudget,
        budgetInput: null,
        budgetRetry: state.budgetRetry + 1,
      };

    case 'SET_PRESET_STATE':
      return {
        ...state,
        presetPending: action.pending ?? state.presetPending,
        presetError: action.error !== undefined ? action.error : state.presetError,
        budgetRetry: action.bumpBudget ? state.budgetRetry + 1 : state.budgetRetry,
      };

    case 'SET_REVIEW_STATE':
      return {
        ...state,
        reviewLoading: action.loading ?? state.reviewLoading,
        reviewFailure: action.failure !== undefined ? action.failure : state.reviewFailure,
        reviewIssues: action.issues !== undefined ? action.issues : state.reviewIssues,
        savedBudget: action.page ? (action.page.budget ?? null) : state.savedBudget,
        scoringLines: action.page ? extractScoringLines(action.page) : state.scoringLines,
      };

    case 'SET_ADVICE_STATE':
      return {
        ...state,
        preparingAdvice: action.preparing !== undefined ? action.preparing : state.preparingAdvice,
        adviceError: action.error !== undefined ? action.error : state.adviceError,
        adviceSession: action.session !== undefined ? action.session : state.adviceSession,
        routeAdvice: action.routeAdvice !== undefined ? action.routeAdvice : state.routeAdvice,
        initialAdviceFailure:
          action.initialFailure !== undefined ? action.initialFailure : state.initialAdviceFailure,
      };

    case 'SET_DISCARD_STATE':
      return {
        ...state,
        discardOpen: action.open !== undefined ? action.open : state.discardOpen,
        discardError: action.error !== undefined ? action.error : state.discardError,
        discarding: action.discarding !== undefined ? action.discarding : state.discarding,
      };
  }
}
