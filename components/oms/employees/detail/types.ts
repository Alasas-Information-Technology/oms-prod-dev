export type SectionEnvelopeStatus =
  | 'OK'
  | 'NOT_CONNECTED'
  | 'FORBIDDEN'
  | 'ERROR';

export interface SectionEnvelope<T = unknown> {
  status: SectionEnvelopeStatus;
  data?: T;
  reason?: string;
  requestId?: string;
}

export interface HeaderVersion {
  current: number;
  viewing: number;
  isCurrent: boolean;
  asOfDateTime?: string | null;
}

export interface HeaderArchived {
  on: string;
  byName: string;
  reason: string | null;
}

export interface ScheduledChange {
  id: string;
  sectionLabel: string;
  summary: string;
  effectiveFrom: string;
  scheduledBy?: string;
  scheduledAt?: string;
  sectionCode?: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actorName: string;
  summary: string;
  versionNo: number | null;
  tab: string | null;
}

export interface Person {
  employeeId: string;
  displayName: string;
  initials: string;
  designation: string;
  photoUrl: string | null;
  isOutsourced: boolean;
  vendorName: string | null;
  canOpen: boolean;
}

export interface OrgPathNode {
  id: string;
  name: string;
}

export interface OrgPosition {
  path: OrgPathNode[];
  manager: Person | null;
  self: Person;
  peers: {
    total: number;
    items: Person[];
  };
  directReports: {
    total: number;
    items: Person[];
  };
}

export interface ApprovalStep {
  order: number;
  roleLabel: string;
  approver: Person | null;
  conditionText: string;
  state: 'RESOLVED' | 'NO_APPROVER';
  note: string | null;
}

export interface ApprovalRoute {
  processLabel: string;
  scopeLabel: string;
  steps: ApprovalStep[];
}

export interface ApprovalRouteData {
  routes: ApprovalRoute[];
}

export interface LeaveBalancePlan {
  planName: string;
  entitled: number;
  used: number;
  pending: number;
  available: number;
  unit: 'days' | 'hours';
}

export interface UpcomingLeaveBooking {
  from: string;
  to: string;
  days: number;
  statusLabel: string;
}

export interface LeaveSummaryData {
  balances: LeaveBalancePlan[];
  upcoming: UpcomingLeaveBooking[];
}

export interface EmployeeOverviewResponse {
  employeeId: string;
  version: HeaderVersion | null;
  archived: HeaderArchived | null;
  scheduledChanges: ScheduledChange[];
  organization: SectionEnvelope<OrgPosition>;
  approvalRoute: SectionEnvelope<ApprovalRouteData>;
  leave: SectionEnvelope<LeaveSummaryData>;
  attendance: SectionEnvelope;
  efficiency: SectionEnvelope;
  activity: SectionEnvelope<ActivityEvent[]>;
}

export type DetailTabKey =
  | 'overview'
  | 'personal'
  | 'career'
  | 'family'
  | 'documents'
  | 'benefits'
  | 'assignment'
  | 'activity'
  | 'history';

export interface TabProgress {
  tabKey: DetailTabKey;
  label: string;
  completedSections: number;
  totalSections: number;
  status: 'complete' | 'in_progress' | 'not_started' | 'locked';
}

export interface MissingGapItem {
  fieldKey: string;
  label: string;
  sectionKey: string;
  sectionTitle: string;
  tabKey: DetailTabKey;
  actionWord: 'Add' | 'Upload' | 'Choose';
}

export interface ProfileCompletenessSummary {
  completedCount: number;
  totalCount: number;
  percentage: number;
  remainingCount: number;
  tabs: Record<DetailTabKey, TabProgress>;
  missingItems: MissingGapItem[];
}

