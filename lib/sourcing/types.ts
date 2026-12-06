/**
 * Sourcing Module - Frontend Types
 *
 * Source of truth: docs/SOURCING-PHASE-1-SPEC.md (Section 8: Frozen API Contract)
 */

export interface SourcingRoute {
  code: string;
  name: string;
}

export interface SourcingOwner {
  userId: string;
  displayName: string;
}

export interface SourcingVendorRef {
  vendorId: string;
  code: string;
  name: string;
}

export interface SourcingNextAction {
  code: 'INVITE' | 'FOLLOW_UP' | 'REVIEW';
  label: string;
}

export interface SourcingCaseListItem {
  caseId: string;
  requestNo: string;
  requisitionId: string;
  lineId: string;
  designation: string;
  roleText?: string | null;
  level: string;
  positions: number;
  route: SourcingRoute;
  department: string;
  status: 'TO_INVITE' | 'COLLECTING' | 'CVS_RECEIVED' | 'CLOSED_NO_CVS' | 'CANCELLED';
  owner: SourcingOwner;
  ownerCanAct: boolean;
  stageText: string;
  nextDeadlineAt: string | null;
  nextDeadlineText: string | null;
  cvCount: number;
  vendorCount: number;
  nextAction: SourcingNextAction | null;
  openedAt: string;
  daysOpen: number;
}

export interface SourcingCasesCounts {
  TO_INVITE: number;
  COLLECTING: number;
  CVS_RECEIVED: number;
  CLOSED: number;
}

export interface SourcingCasesResponse {
  items: SourcingCaseListItem[];
  counts: SourcingCasesCounts;
  total: number;
  page: number;
  pageSize: number;
}

export interface SourcingCaseHeader {
  caseId: string;
  requestNo: string;
  requisitionId: string;
  lineId: string;
  designation: string;
  roleText?: string | null;
  level: string;
  positions: number;
  route: SourcingRoute;
  department: string;
  deploymentModel: string;
  location: string;
  durationMonths: number;
  expectedStart: string;
  status: string;
  owner: SourcingOwner;
  ownerCanAct: boolean;
  openedAt: string;
  daysOpen?: number;
  singleSourceReason: string | null;
}

export interface SourcingBoardRow {
  invitationId: string;
  vendor: SourcingVendorRef;
  batchNo: number;
  status: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'CLOSED' | 'WITHDRAWN_BY_DIEZ';
  statusText: string;
  cvLimit: number;
  cvActive: number;
  invitedAt: string;
  deadlineAt: string;
  deadlineText: string;
  isOpen: boolean;
  respondedAt: string | null;
  declineReason: string | null;
  extendedCount: number;
  lastActivityAt: string | null;
}

export interface SourcingDuplicate {
  candidateRef: string;
  duplicateOfRef: string;
  basis: string;
  basisText: string;
}

export interface SourcingPermissions {
  canInvite: boolean;
  canExtend: boolean;
  canNewBatch: boolean;
  canClose: boolean;
  canReassign: boolean;
  canViewCvs: boolean;
}

export interface SourcingCaseSettings {
  windowDefaultDays: number;
  windowMinDays: number;
  windowMaxDays: number;
  cvLimitDefault: number;
  cvLimitMax: number;
  maxVendorsPerCase: number;
  extensionMaxDays: number;
}

export interface SourcingCaseDetail {
  case: SourcingCaseHeader;
  summaryText: string;
  board: SourcingBoardRow[];
  duplicates: SourcingDuplicate[];
  permissions: SourcingPermissions;
  settings: SourcingCaseSettings;
}

export interface SourcingEventActor {
  type: 'USER' | 'VENDOR_USER' | 'SYSTEM';
  displayName: string;
}

export interface SourcingEvent {
  at: string;
  actor: SourcingEventActor;
  code: string;
  text: string;
}

export interface SourcingEventsResponse {
  items: SourcingEvent[];
  total: number;
}

export interface EligibleVendorItem {
  vendor: SourcingVendorRef;
  licenceExpiry: string;
  warning: string | null;
  hasRatesThisYear: boolean;
  pastInvitations: number;
  answeredShare: number;
}

export interface IneligibleVendorItem {
  vendor: SourcingVendorRef;
  reason: string;
}

export interface EligibleVendorsResponse {
  deadlineAt: string;
  deadlineText: string;
  eligible: EligibleVendorItem[];
  notEligible: IneligibleVendorItem[];
}

export interface BriefPreviewResponse {
  text: string;
}

export interface CreateInvitationsPayload {
  vendorIds: string[];
  windowDays: number;
  cvLimit: number;
  message?: string | null;
  singleSourceReason?: string | null;
}

// -------------------------------------------------------------
// Vendor Sourcing Portal Types (Spec Section 8.2)
// -------------------------------------------------------------

export interface VendorInvitationListItem {
  invitationId: string;
  requestNo: string;
  designation: string;
  roleText?: string | null;
  level: string;
  positions: number;
  deadlineAt: string;
  deadlineText: string;
  timeText?: string;
  tone?: 'danger' | 'warning' | 'info' | 'success' | 'neutral';
  batchNo: number;
  status: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'CLOSED' | 'WITHDRAWN_BY_DIEZ';
  statusText: string;
  cvLimit: number;
  cvActive: number;
  isOpen: boolean;
}

export interface VendorInvitationsCounts {
  OPEN: number;
  ANSWERED: number;
  CLOSED: number;
}

export interface VendorInvitationsResponse {
  items: VendorInvitationListItem[];
  counts: VendorInvitationsCounts;
  total: number;
}

export interface VendorCandidateItem {
  candidateId: string;
  candidateRef: string;
  fullName: string;
  nationalityCode?: string | null;
  submittedAt: string;
  status: string;
  statusText: string;
  replacedByRef: string | null;
}

export interface VendorLimits {
  cvRemaining: number;
  fileTypes: string[];
  maxSizeMb: number;
}

export interface VendorDeclineReason {
  code: string;
  label: string;
}

export interface VendorNationality {
  code: string;
  name: string;
}

export interface VendorInvitationDetail {
  invitation: VendorInvitationListItem & {
    invitedAt: string;
    respondedAt: string | null;
    declineReason: string | null;
  };
  brief: {
    text: string;
    language?: 'en' | 'ar';
    notice?: string | null;
  };
  candidates: VendorCandidateItem[];
  canAccept: boolean;
  canDecline: boolean;
  canUpload: boolean;
  canWithdraw: boolean;
  limits: VendorLimits;
  declineReasons: VendorDeclineReason[];
  nationalities: VendorNationality[];
}

export interface VendorSubmissionItem {
  candidateId: string;
  candidateRef: string;
  invitationId?: string;
  fullName: string;
  requestNo: string;
  designation: string;
  roleText?: string | null;
  submittedAt: string;
  status: string;
  statusText: string;
}

export interface VendorSubmissionsResponse {
  items: VendorSubmissionItem[];
  total: number;
  statusCounts?: {
    submitted: number;
    withdrawn: number;
    replaced: number;
  };
}

// -------------------------------------------------------------
// Sourcing Board Actions & Overview Types (Spec Section 8.1 / SU3)
// -------------------------------------------------------------

export interface CreateBatchPayload {
  vendorIds: string[];
  windowDays: number;
  cvLimit: number;
  message?: string | null;
}

export interface ExtendCasePayload {
  invitationIds?: string[] | null;
  workingDays: number;
  reason: string;
}

export interface CloseCasePayload {
  reason?: string | null;
}

export interface CancelCasePayload {
  reason: string;
}

export interface ReassignCasePayload {
  ownerUserId: string;
  reason: string;
}

export interface ProcurementUserItem {
  userId: string;
  displayName: string;
  unitName?: string;
}

export interface SourcingCandidateItem {
  candidateId: string;
  candidateRef: string;
  fullName: string;
  nationality: {
    code: string;
    name: string;
  };
  residence?: {
    code: string;
    name: string;
  } | null;
  yearsExperience?: number;
  noticePeriodDays?: number;
  earliestStartDate?: string | null;
  status: string;
  submittedAt: string;
  duplicateOfRef?: string | null;
  duplicateBasisText?: string | null;
  file: {
    name: string;
    sizeKb: number;
    purged: boolean;
  };
  vendor?: {
    vendorId: string;
    code: string;
    name: string;
  } | null;
}

export interface SourcingOverviewCaseItem extends SourcingCaseListItem {
  invited: number;
  answered: number;
  declined: number;
}

export interface SourcingOverviewVendorItem {
  vendor: {
    vendorId: string;
    code: string;
    name: string;
  };
  invited: number;
  answered: number;
  answeredShare: number;
  declined: number;
  topDeclineReason?: string | null;
  cvs: number;
  avgDaysToFirstCv?: number | null;
  duplicatesFlagged: number;
}

export interface SourcingOverviewResponse {
  cases: {
    items: SourcingOverviewCaseItem[];
    total: number;
  };
  vendors: SourcingOverviewVendorItem[];
}

// -------------------------------------------------------------
// Sourcing Settings (Spec Section 4 & 8.1, SU4)
// -------------------------------------------------------------

export interface SourcingSettingPlaceholder {
  name: string;
  label: string;
  sample: string;
}

export interface SourcingSettingItem {
  key: string;
  label: string;
  type: 'int' | 'enum_list' | 'int_list' | 'bool' | 'text' | 'template';
  value: unknown;
  defaultValue: unknown;
  min?: number;
  max?: number;
  maxItems?: number;
  minItem?: number;
  maxItem?: number;
  options?: string[];
  placeholders?: SourcingSettingPlaceholder[];
  nullable?: boolean;
}

export interface SourcingSettingsGroup {
  key: string;
  label: string;
  settings: SourcingSettingItem[];
}

export interface SourcingSettingsResponse {
  canManage: boolean;
  revision: string;
  groups: SourcingSettingsGroup[];
  values: Record<string, unknown>;
  saved?: string[];
}

export interface UpdateSourcingSettingsPayload {
  settings: Record<string, unknown>;
  reason: string;
  revision?: string;
}

export interface SourcingSettingsHistoryItem {
  historyId: string;
  batchId: string;
  settingKey: string;
  oldValue: string | null;
  newValue: string | null;
  reason: string;
  changedBy: {
    userId: string | null;
    displayName: string;
  };
  changedAt: string;
}

export interface SourcingSettingsHistoryResponse {
  items: SourcingSettingsHistoryItem[];
  total: number;
}

// -------------------------------------------------------------
// Bulk CV Drafts & Prefill Types (Spec SOURCING-BULK-CV-AND-PREFILL)
// -------------------------------------------------------------

export type CvDraftParseStatus = 'READING' | 'READY' | 'NO_TEXT' | 'FAILED' | 'OFF';

export interface CvDraftSuggestion {
  value: string | number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  source: 'RULE' | 'AI';
  needsCheck: boolean;
  confirmed: boolean;
}

export interface CvDraftFields {
  fullName: string | null;
  nationalityCode: string | null;
  residenceCode: string | null;
  yearsExperience: number | null;
  noticePeriodDays: number | null;
  earliestStartDate: string | null;
}

export interface CvDraftContactSuggestion {
  value: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CvDraftFieldError {
  field: string;
  code: string;
  message: string;
}

export interface CvDraftError {
  code: string;
  message: string;
  errors: CvDraftFieldError[];
}

export interface CvDraftItem {
  draftId: string;
  invitationId: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
  parseStatus: CvDraftParseStatus;
  parseStatusText: string;
  parseSource: 'RULES' | 'RULES_AI' | null;
  replacesCandidateId: string | null;
  expiresAt: string;
  fields: CvDraftFields;
  suggestions: Partial<Record<keyof CvDraftFields, CvDraftSuggestion>>;
  contactSuggestions: {
    email: CvDraftContactSuggestion | null;
    mobile: CvDraftContactSuggestion | null;
  };
  flags: Array<{ code: string; message: string }>;
  lastError?: CvDraftError | null;
  needsCheck: boolean;
}

export interface CvDraftsCounts {
  total: number;
  ready: number;
  needsYou: number;
  remaining: number;
}

export interface CvDraftsListResponse {
  items: CvDraftItem[];
  counts: CvDraftsCounts;
  summaryText: string;
  remainingText: string;
}

export interface RefusedCvDraftFile {
  fileName: string;
  code: string;
  reason?: string | null;
  message: string;
}

export interface AddCvDraftsResponse {
  accepted: CvDraftItem[];
  refused: RefusedCvDraftFile[];
  summary: string;
  counts: CvDraftsCounts;
}

export interface PatchCvDraftPayload {
  fullName?: string | null;
  nationalityCode?: string | null;
  residenceCode?: string | null;
  yearsExperience?: number | null;
  noticePeriodDays?: number | null;
  earliestStartDate?: string | null;
  confirmedFields?: string[];
}

export interface SendCvDraftItemPayload {
  draftId: string;
  email: string;
  mobile: string;
  fullName: string;
  nationalityCode: string;
  residenceCode?: string | null;
  yearsExperience?: number | null;
  noticePeriodDays?: number | null;
  earliestStartDate?: string | null;
}

export interface SendCvDraftsResponse {
  sent: Array<{ draftId: string; candidateId: string; candidateRef: string }>;
  failed: Array<{
    draftId: string;
    code: string;
    message: string;
    errors: CvDraftFieldError[];
  }>;
  summaryText: string;
}


