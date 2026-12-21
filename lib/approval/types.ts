/**
 * Universal Approval Engine - Frontend Types
 *
 * Spec: docs/APPROVAL-ENGINE-DESIGN.md (§8, §13)
 */

import type { RequestVendorSummary } from '@/lib/request-flow/vendors';

export interface ApprovalSummary {
  vendors?: RequestVendorSummary;
  title: string;
  subtitle?: string | null;
  amountMinor?: number | null;
  currency?: string | null;
  chips?: string[];
  attributes?: Record<string, unknown>;
}

export type DeadlineStatus = 'OK' | 'AMBER' | 'RED';

export interface InboxItem {
  taskId: string;
  instanceId: string;
  subjectType: string;
  subjectTypeName: string;
  subjectId: string;
  parent?: { type: string; id: string } | null;
  summary: ApprovalSummary;
  requester: { id: string; name: string };
  stepName: string;
  stepKey: string;
  round: number;
  assignedAt: string;
  dueAt?: string | null;
  deadline?: DeadlineStatus | null;
  actingFor?: { id: string; name: string } | null;
  allowedActions: string[];
  link: string;
}

export interface InboxCounts {
  pending: number;
  overdue: number;
  delegated: number;
  requested?: number;
}

export interface InboxResponse {
  items: InboxItem[];
  page: number;
  pageSize: number;
  total: number;
  counts: InboxCounts;
}

export interface InboxQueryParams {
  view?: 'pending' | 'decided' | 'delegated' | 'requested';
  subjectType?: string;
  q?: string;
  overdue?: boolean;
  sort?: 'due' | 'submitted';
  page?: number;
  pageSize?: number;
}

export type StepState =
  | 'DONE'
  | 'PENDING'
  | 'QUEUED'
  | 'SKIPPED'
  | 'NOT_REQUIRED'
  | 'UPCOMING';

export interface RouteTaskAssignee {
  id: string;
  name: string;
}

export interface RouteStepTask {
  assignee: RouteTaskAssignee;
  status: string;
  decidedAt?: string | null;
  decidedBy?: RouteTaskAssignee | null;
  actedViaDelegation?: boolean;
  comment?: string | null;
}

export interface InstanceRouteStep {
  stage: number;
  stepKey: string;
  name: string;
  kind: 'APPROVAL' | 'INFORM';
  state: StepState;
  skippedReason?: string | null;
  tasks: RouteStepTask[];
}

export interface InstanceTimelineEvent {
  at: string;
  type: string;
  actor?: { id: string; name: string } | null;
  text: string;
  comment?: string | null;
  round: number;
}

export interface MyTaskInfo {
  taskId: string;
  version: number;
  allowedActions: string[];
  commentRequired?: string[];
}

export interface InstanceReadResponse {
  instanceId: string;
  status: string;
  round: number;
  submittedAt: string;
  expiresAt?: string | null;
  requester: { id: string; name: string };
  summary: ApprovalSummary;
  level: { current: number; of: number };
  route: InstanceRouteStep[];
  timeline: InstanceTimelineEvent[];
  myTask: MyTaskInfo | null;
}

export type DecisionAction =
  | 'APPROVE'
  | 'REJECT'
  | 'SEND_BACK'
  | 'REASSIGN'
  | 'COMMENT';

export interface TaskDecisionInput {
  action: DecisionAction;
  comment?: string | null;
  expectedVersion: number;
  reassignTo?: string | null;
}

export interface SubjectTypeInfo {
  code: string;
  name: string;
  description?: string | null;
  deepLinkPattern?: string | null;
  isActive: boolean;
}

// ─── Approvals Hub Types (Section 3.1, 3.2, 3.3) ─────────────────────────────

export type HubTabType = 'mine' | 'progress' | 'completed' | 'raised';
export type HubSortType = 'due' | 'submitted' | 'updated';
export type HubGroupBy = 'request' | 'none';

export interface HubRequester {
  userId: string;
  name: string;
  orgUnit?: string;
}

export interface HubCurrentStep {
  key: string;
  label: string;
  stage: number;
}

export interface HubActingFor {
  userId: string;
  name: string;
}

export interface HubWaitingOn {
  userId: string;
  name: string;
  actingFor?: HubActingFor | null;
}

export interface HubMyTask {
  taskId: string;
  allowedActions: string[];
  actingFor?: HubActingFor | null;
}

export interface HubParent {
  type: string;
  id: string;
  code?: string;
}

export interface HubInstanceRow {
  instanceId: string;
  subjectType: string;
  subjectId: string;
  parent?: HubParent;
  title: string;
  subtitle?: string;
  amountMinor?: number;
  currency?: string;
  requester: HubRequester;
  status: string;
  round: number;
  currentStep?: HubCurrentStep;
  waitingOn: HubWaitingOn[];
  summary?: ApprovalSummary;
  chips?: string[];
  submittedAt: string;
  dueAt?: string | null;
  ageDays: number;
  overdue: boolean;
  myTask: HubMyTask | null;
  link: string;
}

export interface HubGroup {
  parent: HubParent;
  title?: string;
  totalLines: number;
  waitingForMe: number;
  items: HubInstanceRow[];
}

export interface HubInstancesResponse {
  items: HubInstanceRow[];
  groups?: HubGroup[];
  page: number;
  pageSize: number;
  total: number;
}

export interface HubTabCounts {
  mine: number;
  progress: number;
  completed: number;
  raised: number;
}

export interface HubKpis {
  waitingForMe: number;
  overdue: number;
  inProgress: number;
  approvedThisMonth: number;
  rejectedThisMonth: number;
  avgTurnaroundDays: number;
}

export interface HubSummaryResponse {
  counts: HubTabCounts;
  kpis: HubKpis;
}

export interface HubQueryParams {
  tab?: HubTabType;
  subjectType?: string;
  stepKey?: string;
  approverUserId?: string;
  orgUnitId?: string;
  status?: string;
  overdue?: boolean;
  q?: string;
  from?: string;
  to?: string;
  groupBy?: HubGroupBy;
  sort?: HubSortType;
  page?: number;
  pageSize?: number;
}

export interface BulkDecisionInput {
  taskIds: string[];
  action: 'APPROVE';
  comment?: string;
}

export interface BulkDecisionTaskResult {
  taskId: string;
  status: 'OK' | 'TASK_CHANGED' | 'NOT_ALLOWED';
  instanceId?: string;
  message?: string;
}

export interface BulkDecisionResponse {
  results: BulkDecisionTaskResult[];
  succeeded: number;
  failed: number;
  total: number;
}

// ─── Next Action Types (Section 4, §4.1, §4.2) ──────────────────────────────

export type NextActionTone = 'primary' | 'secondary' | 'neutral';

export type NextActionCode =
  | 'REVIEW_AND_APPROVE'
  | 'REVISE_AND_RESUBMIT'
  | 'CONTINUE_DRAFT'
  | 'TRACK_APPROVAL'
  | 'VIEW_OUTCOME'
  | 'VIEW_DECISION'
  | 'VIEW';

export interface NextActionDto {
  code: NextActionCode;
  label: string;
  href: string;
  tone: NextActionTone;
  count?: number | null;
  stageLabel?: string | null;
  waitingOn?: string | null;
  actingFor?: { userId?: string; id?: string; name: string } | null;
}

export interface SecondaryActionDto {
  code: 'WITHDRAW' | 'CANCEL';
  label: string;
  danger?: boolean;
}

export interface ResolvedActions {
  nextAction: NextActionDto;
  secondaryActions: SecondaryActionDto[];
}
