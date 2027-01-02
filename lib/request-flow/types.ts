/**
 * Requisition flow payloads, as the back end returns them.
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md
 */

import type { RequestVendorSummary } from './vendors';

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

export interface DurationStop {
  value: number;
  unit: 'WEEK' | 'MONTH';
  label: string;
  months: number;
}

export interface RequestCatalog {
  routes: ContractRoute[];
  levels: LevelOption[];
  locations: LocationOption[];
  functionalAreas?: AreaOption[];
  areas?: AreaOption[];
  workTypes: MasterOption[];
  speeds: MasterOption[];
  hours: MasterOption[];
  situations: MasterOption[];
  durations: MasterOption[];
  costBases: MasterOption[];
  disabledRoutes?: string[];
  durationStops?: DurationStop[];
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

export type FundingType = 'BUDGETED' | 'UNALLOCATED' | 'UNBUDGETED';

export interface BudgetOptionGrade {
  isProfileGrade?: boolean;
  gradeId: string;
  salaryGradeId: string;
  code: string;
  name: string;
  minSalaryMinor: number;
  maxSalaryMinor: number;
}

export interface BudgetOptionLine {
  budgetLineId: string;
  code: string;
  name: string;
  expenseType: string;
  unitName: string;
  ownerName: string | null;
  availableMinor: number;
}

export interface BudgetAutoMeta {
  active: boolean;
  gradeAuto: boolean;
  linesAuto: boolean;
  messageText?: string | null;
}

export interface BudgetOptionsResult {
  months: number | null;
  fullCostMonths: number | null;
  reserveMonths: number | null;
  resources: number;
  gradeFromProfile?: boolean;
  grades: BudgetOptionGrade[];
  fiscalYear: string;
  lines: BudgetOptionLine[];
  auto?: BudgetAutoMeta | null;
}

export interface BudgetAutosaveGradeInput {
  gradeId: string;
  resources: number;
}

export interface BudgetAutosaveLineInput {
  budgetLineId: string;
  amountMinor: number;
}

export interface BudgetAutosaveInput {
  selectedBudgetLineId?: string | null;
  fundingType?: FundingType | null;
  additionalBudgetReason?: string | null;
  grades?: BudgetAutosaveGradeInput[];
  lines?: BudgetAutosaveLineInput[];
}

export interface SavedBudgetLineDetail {
  budgetLineId: string;
  code: string;
  name: string;
  expenseType: string;
  unitName: string;
  ownerName: string | null;
  ownerUserId: string | null;
  availableMinor: number;
  allocatedMinor: number;
  reservedMinor?: number | null;
  releasedMinor?: number | null;
  decision?: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  allocationSource?: 'REQUESTER' | 'FINANCE';
  source?: 'AUTO' | 'MANUAL';
  selectionSource?: 'AUTO' | 'MANUAL';
  allocatedByUserId?: string | null;
  allocatedByName?: string | null;
  allocatedAt?: string | null;
}

export interface FinanceOptionOfferedLine {
  budgetLineId: string;
  code: string;
  name: string;
  expenseType: string;
  unitName: string | null;
  ownerName: string | null;
  ownerUserId: string | null;
  availableMinor: number;
}

export interface FinanceRequesterLine {
  budgetLineId: string;
  code: string;
  name: string;
  expenseType: string;
  allocatedMinor: number;
}

export interface FinanceOptionsResult {
  shortfallMinor: number;
  reason: string | null;
  requesterLines: FinanceRequesterLine[];
  lines: FinanceOptionOfferedLine[];
}

export interface FinanceApprovalInput {
  taskId: string;
  lines: Array<{
    budgetLineId: string;
    amountMinor: number;
  }>;
  comment?: string;
}

export interface SavedBudgetGradeDetail {
  gradeId: string;
  salaryGradeId: string;
  code: string;
  name: string;
  resources: number;
  salaryMinMinor: number;
  salaryMaxMinor: number;
  source?: 'AUTO' | 'MANUAL';
}

export interface SavedBudgetDetail {
  fundingType: FundingType | null;
  additionalBudgetReason: string | null;
  gradeFromProfile?: boolean;
  cost: import('./budget-cost').BudgetCostResult;
  lines: SavedBudgetLineDetail[];
  grades?: SavedBudgetGradeDetail[];
  covered: boolean;
  shortfallMinor?: number;
  auto?: BudgetAutoMeta | null;
}

export interface JobDescriptionStandard {
  jdId: string;
  versionNo: number;
  title: string;
  summary: string;
  responsibilities: string;
  requirements: string;
}

export interface RequestJobFamilyItem {
  jobFamilyId: string;
  familyCode: string;
  familyName: string;
  ownerUnitName: string | null;
  hasJobDescription: boolean;
}

export interface RequestJobFamiliesResponse {
  scope: 'MY_UNITS' | 'ALL';
  items: RequestJobFamilyItem[];
  noneText: string | null;
}

export interface RequestJobProfileItem {
  salaryGradeId: string;
  profileCode: string | null;
  profileName: string | null;
  jobLevel: {
    designationId: string;
    name: string;
  };
  grade: {
    gradeId: string;
    gradeCode: string;
  };
  salaryMin: number;
  salaryMax: number;
  salaryText: string;
  category: {
    categoryId: string;
    code: string;
  };
  deployment: {
    deploymentId: string;
    name: string;
  };
}

export interface RequestJobProfilesResponse {
  items: RequestJobProfileItem[];
  noneText: string | null;
}

export type PresetField = 'JOB_LEVEL' | 'LEVEL' | 'LOCATION' | 'GRADE';

export interface LineScoring {
  jobFamilyId: string | null;
  state: 'OK' | 'TOTAL_NOT_100' | 'FAMILY_NOT_SET' | 'FAMILY_CHANGED';
  totalPct: number;
  overallPassMark: number | null;
  weightingProfile: string | null;
  flexis: { available: boolean; stale: boolean; noAdviceText: string | null };
  pillars: {
    pillarCode: string;
    pillarName: string;
    familyWeight: number;
    flexisWeight: number | null;
    flexisReason: string | null;
    weightPct: number;
    source: 'FAMILY' | 'FLEXIS' | 'REQUESTER';
    min: number;
    max: number;
    step: number;
    minPassingScore: number | null;
  }[];
}

export interface JobProfileSummary {
  changed?: PresetField[];
  salaryGradeId: string;
  profileCode: string | null;
  profileName: string | null;
}

export interface WizardJobDescription {
  standard: {
    jobFamilyId?: string;
    jdId?: string;
    versionNo: number;
    text?: string;
    title?: string;
    summary?: string;
    responsibilities?: string;
    requirements?: string;
  } | null;
  missingText: string | null;
  additionalMinChars: number;
  additionalText?: string;
  additionalTextLabel?: string;
  standardText?: string | null;
  jdId?: string | null;
  versionNo?: number | null;
}

export interface RequestPage {
  vendors?: RequestVendorSummary;
  id: string;
  lineId?: string | null;
  scoring?: LineScoring | null;
  lines?: { lineId: string; roleName?: string | null; scoring?: LineScoring | null; jobProfile?: JobProfileSummary | null }[];
  requisitionNo: string;
  version: number;
  wizardStep: number;
  resumeStep?: number;
  role: RequestRole | null;
  roleName?: string | null;
  roleText?: string | null;
  jobFamilyId?: string | null;
  functionalAreaSource?: 'AUTO' | 'MANUAL' | null;
  jobFamilySource?: 'AUTO' | 'MANUAL' | null;
  salaryGradeId?: string | null;
  jobProfile?: JobProfileSummary | null;
  jobProfileSource?: 'AUTO' | 'MANUAL' | null;
  oldDraftProfilePrompt?: string | null;
  scoringReadiness?: {
    ready: boolean;
    message: string | null;
  } | null;
  jd?: WizardJobDescription | null;
  jdAdditionalText?: string | null;
  jdAdditionalTextLabel?: string;
  durationValue?: number | null;
  durationUnit?: 'WEEK' | 'MONTH' | null;
  durationMonths?: number | null;
  clearedRouteNotice?: string | null;
  durationResetNotice?: string | null;
  routeInMind?: string | null;
  needText: string | null;
  resources: number;
  preferredRouteCode: string | null;
  chosenRoute: string | null;
  recommendedRoute: string | null;
  answers: DraftAnswers;
  briefText: string;
  costEstimated: boolean;
  costEstimate: CostEstimate;
  budget?: SavedBudgetDetail | null;
  status: string;
  statusLabel: string;
  advice?: RouteAdvice | null;
  adviceMix?: RequestAdviceMix | null;
  adviceDecisionText?: string | null;
  canEdit: boolean;
  canWithdraw: boolean;
  nextAction: string;
  adviceSummary?: {
    adviceId: string;
    runNo: number;
    scores: Array<{
      routeCode: string;
      fitPct: number | null;
      rank: number | null;
      reason: string | null;
    }>;
    stale: boolean;
  } | null;
  choice?: {
    decision: string;
    reason: string | null;
  } | null;
  approvalSummary?: {
    instanceId: string;
    status: string;
    round: number;
  } | null;
  handlerUserId?: string | null;
  ownerName?: string | null;
  ownerTeamName?: string | null;
  approvedAt?: string | null;
  round?: number | null;
  activity?: Array<{ type: string; description: string; date: string }> | null;
}

export interface ApprovalStepTask {
  assignee: {
    id: string;
    name: string;
  };
  status: string;
  decidedAt: string | null;
  decidedBy: {
    id: string;
    name: string;
  } | null;
  actedViaDelegation: boolean;
  comment: string | null;
}

export interface ApprovalRouteStep {
  stage: number;
  stepKey: string;
  name: string;
  kind?: string;
  state: 'DONE' | 'CURRENT' | 'QUEUED' | 'WAITING' | 'SKIPPED' | 'NOT_REQUIRED' | 'UPCOMING' | 'PENDING';
  outcome?: 'APPROVED' | 'REJECTED';
  skippedReason?: string | null;
  tasks: ApprovalStepTask[];
}

export interface ApprovalTimelineEvent {
  at: string;
  type: string;
  actor: {
    id: string;
    name: string;
  };
  text: string;
  comment: string | null;
  round: number;
}

export interface SubjectApprovalInstance {
  instanceId: string;
  status: string;
  round: number;
  submittedAt: string;
  expiresAt: string | null;
  requester: {
    id: string;
    name: string;
  };
  summary: {
    title?: string;
    subtitle?: string;
    amountMinor?: number;
    currency?: string;
    chips?: string[];
    attributes?: Record<string, unknown> & {
      route?: { name?: string; startsIn?: string; commitment?: string; costModel?: string; fundingClass?: string };
      budgetShortfallMinor?: number;
      additionalBudgetReason?: string | null;
      scoring?: LineScoring | null;
      jobProfile?: JobProfileSummary | null;
    };
  };
  level: {
    current: number;
    of: number;
  };
  route: ApprovalRouteStep[];
  timeline: ApprovalTimelineEvent[];
  myTask?: {
    taskId: string;
    stepKey?: string;
    version: number;
    allowedActions: string[];
    commentRequired?: string[];
  } | null;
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
  jobFamilyId?: string | null;
  salaryGradeId?: string | null;
  jdAdditionalText?: string | null;
  durationValue?: number | null;
  durationUnit?: 'WEEK' | 'MONTH' | null;
  resources?: number;
  preferredRouteCode?: string | null;
  routeInMind?: string | null;
  answers?: DraftAnswerInput;
  budget?: BudgetAutosaveInput | null;
}

export interface AutosaveDraftResult {
  version: number;
  wizardStep: number;
  savedAt: string;
  jobFamilyId?: string | null;
  jobFamilySource?: 'AUTO' | 'MANUAL' | null;
  salaryGradeId?: string | null;
  jobProfileSource?: 'AUTO' | 'MANUAL' | null;
  profile?: RequestJobProfileItem | null;
  jobProfile?: JobProfileSummary | null;
  scoring?: LineScoring | null;
  budgetCleared?: boolean;
  jdNote?: string | null;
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
  durationSuggestion?: (DurationStop & { note?: string | null }) | null;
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
  disabled?: boolean;
}

export interface RouteAdvice {
  weights?: { pillarCode: string; weightPct: number; reason: string | null }[] | null;
  adviceId: string;
  runNo: number;
  cached: boolean;
  stale: boolean;
  askedRoute: string | null;
  recommendedRoute: string;
  disabledRoutes?: string[];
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

export type MixParamCode =
  | 'ROUTE'
  | 'WORK_TYPE'
  | 'LEVEL'
  | 'LOCATION'
  | 'SPEED'
  | 'HOURS'
  | 'SITUATION'
  | 'DURATION'
  | 'PEOPLE'
  | 'COST_BASIS'
  | 'WEIGHTS';

export type MixPick = 'YOURS' | 'FLEXIS' | 'OTHER';

export interface AdviceMixRow {
  paramCode: MixParamCode;
  label: string;
  yours: { value: string | number | null; text: string; tag: string | null };
  flexis: { value: string | number | null; text: string; reason: string | null } | null;
  same: boolean;
  pick: MixPick | null;
  lines?: {
    lineId: string;
    roleText: string;
    yours: { pillarCode: string; pillarName: string; weightPct: number; source: LineScoring['pillars'][number]['source'] }[];
    flexis: { pillarCode: string; pillarName: string; weightPct: number; reason: string | null }[];
  }[];
}

/** The live summary under the table (X5), all amounts in fils from the server. */
export interface AdviceMixSummary {
  finalRouteCode: string;
  finalRouteFitPct: number | null;
  costBeforeMinor: number | null;
  costAfterMinor: number | null;
  budgetEffect: 'COVERED' | 'SHORTFALL' | 'AUTO_REFILL' | 'REDUCE' | 'REVIEW';
  budgetEffectText: string;
  shortfallMinor: number;
  approvers: { stepName: string; displayName: string | null }[];
  gradeFits: boolean;
  gradeMessage: string | null;
  noteShown: boolean;
  adviceDecision: 'FOLLOWED' | 'MIXED' | 'OVERRIDDEN';
}

export interface AdviceMix {
  adviceId: string;
  stale?: boolean;
  rows: AdviceMixRow[];
  adviceDecision: 'FOLLOWED' | 'MIXED' | 'OVERRIDDEN' | null;
  noteShown: boolean;
  summary: AdviceMixSummary | null;
}

/** One row of the approver's three columns (revision 6, section 4). */
export interface RequestAdviceMixRow {
  label: string;
  requesterText: string;
  adviceText: string | null;
  finalText: string;
  sourceText: string;
  overruled: boolean;
}

export interface RequestAdviceMix {
  rows: RequestAdviceMixRow[];
  decisionText: string;
  takenText: string | null;
  note: string | null;
  fitText: string | null;
  reasons: string[];
}

export interface AdviceMixSaveInput {
  adviceId: string;
  paramCode?: MixParamCode;
  pick?: MixPick;
  otherRouteCode?: string;
  rows?: Array<{ param: MixParamCode; pick: MixPick; otherRouteCode?: string | null }>;
  pickAll?: 'FLEXIS' | 'YOURS';
}

export interface RouteSubmission {
  revisedBudgetLines?: Array<{ budgetLineId: string; amountMinor: number }>;
  expectedVersion: number;
  adviceId: string | null;
  decision: AdviceDecision;
  routeCode: string;
  reason: string | null;
  /** S1.9: the approvers' note, saved with the route choice. */
  note?: string | null;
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

export interface HrJobDescriptionItem {
  jdId: string;
  jobFamilyId: string;
  familyName: string;
  designationId: string;
  designationCode: string;
  designationName: string;
  title: string;
  summary: string;
  responsibilities: string;
  requirements: string;
  versionNo: number;
  isActive: boolean;
  rowVersion: string;
  createdAt: string;
  modifiedAt: string | null;
}

export interface MissingJobDescriptionItem {
  jobFamilyId: string;
  familyName: string;
  designationId: string;
  designationCode: string;
  designationName: string;
}

export interface JobDescriptionHistoryItem {
  historyId: string;
  jdId: string;
  versionNo: number;
  action: string;
  title: string;
  summary: string;
  responsibilities: string;
  requirements: string;
  reason: string;
  changedByDisplayName: string | null;
  changedAt: string;
}

export interface FunctionalAreaTreeNode {
  orgUnitId: string;
  name: string;
  typeText: string;
  own: { jobFamilyId: string; name: string } | null;
  inherited: { jobFamilyId: string; name: string; fromUnitName: string } | null;
  children: FunctionalAreaTreeNode[];
}
