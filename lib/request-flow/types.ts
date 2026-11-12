/**
 * Requisition flow payloads, as the back end returns them.
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md
 */

export type FundingClass = 'CAPEX' | 'OPEX';

export interface ContractRoute {
  routeCode: string;
  routeName: string;
  tagline: string | null;
  description: string | null;
  fundingClass: FundingClass;
  spendType: string;
  costModel: string | null;
  startText: string | null;
  commitmentText: string | null;
  ownerTeamName: string | null;
  displayOrder: number;
}

export interface MasterOption {
  code: string;
  name: string;
  hint: string | null;
  displayOrder: number;
}

export interface LevelOption {
  id: string;
  code: string;
  name: string;
  hint: string | null;
}

export interface LocationOption {
  id: string;
  code: string;
  name: string;
  hint: string | null;
}

export interface AreaOption {
  id: string;
  name: string;
  hint: string | null;
}

export interface CountBand {
  label: string;
  min: number;
  max: number;
}

export interface RequestLimits {
  maxResources: number;
  maxNeedLength: number;
}

export interface RequestCatalog {
  routes: ContractRoute[];
  levels: LevelOption[];
  locations: LocationOption[];
  areas: AreaOption[];
  workTypes: MasterOption[];
  speeds: MasterOption[];
  hours: MasterOption[];
  situations: MasterOption[];
  durations: MasterOption[];
  costBases: MasterOption[];
  countBands: CountBand[];
  limits: RequestLimits;
  advisorName: string;
  adviceEnabled: boolean;
}

export interface DesignationSummary {
  id: string;
  code: string;
  name: string;
  summary: string | null;
}

export interface DraftCreated {
  id: string;
  requisitionNo: string;
  status: string;
  version: number;
  wizardStep: number;
}

export type AnswerKey =
  | 'workType'
  | 'level'
  | 'area'
  | 'location'
  | 'speed'
  | 'hours'
  | 'situation'
  | 'duration'
  | 'costBasis';

export interface IdName {
  id: string;
  name: string;
}

export interface CodeName {
  code: string;
  name: string;
}

export interface DraftAnswers {
  level: IdName | null;
  location: IdName | null;
  area: IdName | null;
  workType: CodeName | null;
  speed: CodeName | null;
  hours: CodeName | null;
  situation: CodeName | null;
  duration: CodeName | null;
  costBasis: CodeName | null;
}

export interface CostEstimate {
  estimated: boolean;
  minMinor: number | null;
  maxMinor: number | null;
  currency: string;
  months: number | null;
}

export interface RequestRole {
  id: string;
  code: string;
  name: string;
}

export interface RequestPage {
  id: string;
  requisitionNo: string;
  version: number;
  wizardStep: number;
  role: RequestRole | null;
  needText: string | null;
  resources: number;
  preferredRouteCode: string | null;
  chosenRoute: string | null;
  recommendedRoute: string | null;
  answers: DraftAnswers;
  briefText: string;
  costEstimated: boolean;
  costEstimate: CostEstimate;
  status: string;
  statusLabel: string;
  canEdit: boolean;
  canWithdraw: boolean;
  nextAction: string;
}

export interface DraftAnswerInput {
  categoryId?: string | null;
  deploymentId?: string | null;
  jobFamilyId?: string | null;
  workTypeCode?: string | null;
  speedCode?: string | null;
  hoursCode?: string | null;
  situationCode?: string | null;
  durationCode?: string | null;
  costBasisCode?: string | null;
}

export interface AutosaveDraftInput {
  version: number;
  wizardStep: number;
  designationId?: string | null;
  needText?: string | null;
  resources?: number;
  preferredRouteCode?: string | null;
  answers?: DraftAnswerInput;
}

export interface AutosaveDraftResult {
  version: number;
  wizardStep: number;
  savedAt: string;
}

export interface ValidationItem {
  question: string;
  step: number;
  code: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  items: ValidationItem[];
}

export interface ExtractSuggestion {
  question: string;
  code: string;
  label: string;
  matched: string[];
}

export interface ExtractResult {
  suggestions: ExtractSuggestion[];
  resources: number | null;
}

export interface OpenRequisitionItem {
  id: string;
  requisitionNo: string;
  roleName: string;
  status: string;
  routeCode: string | null;
  routeName: string | null;
  createdAt: string | null;
}

export interface RouteFit {
  code: string;
  name: string;
  fitPct: number | null;
}

export interface AdviceHandledBy {
  name: string | null;
  team: string;
}

export interface AdviceRecommended extends RouteFit {
  fitPct: number;
  fundingClass: string;
  spendType: string;
  reasons: string[];
  startText: string | null;
  costModel: string | null;
  commitmentText: string | null;
  handledBy: AdviceHandledBy;
}

export interface AdviceAsked extends RouteFit {
  startText: string | null;
  commitmentText: string | null;
  costModel: string | null;
}

export interface AdviceRankingItem extends RouteFit {
  rank: number | null;
  reason: string | null;
}

export interface RouteAdvice {
  adviceId: string;
  runNo: number;
  cached: boolean;
  stale: boolean;
  askedRoute: string | null;
  recommendedRoute: string;
  headline: string;
  recommended: AdviceRecommended;
  asked: AdviceAsked | null;
  ranking: AdviceRankingItem[];
  createdAt: string;
}

export interface RouteUnresolvedDetails {
  stepKey: string;
  stepName: string;
  orgUnitId: string | null;
  orgUnitName: string | null;
  reason: string;
}

export interface RoutePreviewStep {
  stage: number;
  stepKey: string;
  name: string;
  approver: { displayName: string } | null;
}

export interface RoutePreview {
  resolvable: boolean;
  unresolvableStep: RouteUnresolvedDetails | null;
  steps: RoutePreviewStep[];
}

export type AdviceDecision = 'FOLLOW_ADVICE' | 'KEEP_ASKED' | 'CHOOSE_OTHER' | 'NO_ADVICE';

export interface RouteSubmission {
  expectedVersion: number;
  adviceId: string | null;
  decision: AdviceDecision;
  routeCode: string;
  reason: string | null;
}

export interface RouteSubmissionResult {
  id: string;
  requisitionNo: string;
  status: string;
  chosenRoute: string;
  costEstimate: CostEstimate;
}

/**
 * An answer that is on screen: a user choice, a suggestion held in the browser,
 * or a value loaded from the saved draft.
 */
export interface ChosenAnswer {
  value: string;
  label: string;
  source: 'USER' | 'EXTRACTED' | 'SAVED';
}
