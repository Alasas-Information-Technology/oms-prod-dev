export interface ApprovalUser {
  userId: string;
  displayName: string;
}

export type ConditionRule = { field: string; op: string; value: unknown };
export type Condition = { all: (ConditionRule | Condition)[] } | { any: (ConditionRule | Condition)[] };
export type Resolver = { type: string; params: Record<string, unknown> };

export interface ApprovalStep {
  stepKey: string;
  stageNo: number;
  name: string;
  kind: "APPROVAL" | "INFORM";
  mode: "SINGLE" | "ANY" | "ALL" | "QUORUM";
  quorumCount: number | null;
  resolver: Resolver | null;
  condition: Condition | null;
  allowedActions: string[];
  slaHours: number | null;
  onTimeout: "NONE" | "REMIND" | "ESCALATE" | "CLOSE";
  onUnresolved: "BLOCK" | "SKIP" | "FALLBACK";
  fallback: Resolver | null;
}

export interface Definition {
  settings: {
    resubmitMode: string;
    materialFields: string[];
    skipSelf: boolean;
    skipDuplicates: boolean;
    resolveAt: string;
    autoCloseDays: number | null;
    allowWithdraw: string;
    commentRequiredOn: string[];
  };
  steps: ApprovalStep[];
  bindings: {
    bindingId: string | null;
    priority: number;
    condition: Condition | null;
    effectiveFrom: string;
    effectiveTo: string | null;
    isActive: boolean;
  }[];
}

export interface StepTexts {
  who: string;
  mode: string;
  condition: string;
  conditionShort: string;
  timeLimit: string;
  unresolved: string;
}

export interface Texts {
  steps: Record<string, StepTexts>;
  bindings: Record<string, string>;
}

export interface Issue {
  code: string;
  stepKey: string | null;
  bindingIndex: number | null;
  path: string;
  message: string;
}

export interface Validation {
  valid: boolean;
  errors: Issue[];
  warnings: Issue[];
}

export type RoutePill = { stageNo: number; name: string; conditional: boolean };
type Published = { versionNo: number; publishedAt: string; publishedBy: ApprovalUser };
type Modified = { revision: number; modifiedAt: string; modifiedBy: ApprovalUser };
type RunningCount = { versionNo: number; count: number };
type VersionDefinition = { definition: Definition; texts: Texts };

export interface ProcessSummary {
  processId: string;
  code: string;
  name: string;
  subjectType: string;
  subjectLabel: string;
  live: Published | null;
  draft: (Modified & { changeCount: number }) | null;
  usedFor: { summary: string; detail: string; activeBindings: number };
  routePills: RoutePill[];
  runningCount: number;
}

export type LiveVersion = Published & VersionDefinition & { changeNote: string };
export type Draft = Modified & VersionDefinition & { basedOnVersionNo: number | null; validation: Validation };

export interface ProcessDetail {
  process: Pick<ProcessSummary, "processId" | "code" | "name" | "subjectType" | "subjectLabel"> & {
    description: string | null;
  };
  live: LiveVersion | null;
  draft: Draft | null;
  runningByVersion: RunningCount[];
  canManage: boolean;
}

type CatalogOption = { code: string; label: string };
export type FieldType = "MONEY" | "NUMBER" | "TEXT" | "ENUM" | "BOOLEAN" | "DATE" | "USER" | "USER_LIST";

export interface CatalogField {
  path: string;
  label: string;
  shortLabel: string | null;
  type: FieldType;
  options: { value: string; label: string }[] | null;
  example: unknown;
  material: boolean;
  userField: boolean;
}

export interface Catalog {
  resolverTypes: {
    type: string;
    label: string;
    params: { name: string; label: string; kind: "ORG_LEVEL" | "FUNCTION" | "SCOPE" | "ROLE" | "USER" | "FIELD" }[];
  }[];
  orgLevels: { code: string; name: string; depth: number }[];
  functions: { code: string; name: string }[];
  scopes: CatalogOption[];
  roles: { code: string; name: string; holders: number }[];
  fields: CatalogField[];
  operators: Partial<Record<FieldType, { op: string; label: string }[]>>;
  actions: (CatalogOption & { requiredForApproval: boolean })[];
  modes: (CatalogOption & { code: ApprovalStep["mode"] })[];
  onTimeout: (CatalogOption & { code: ApprovalStep["onTimeout"] })[];
  onUnresolved: (CatalogOption & { code: ApprovalStep["onUnresolved"] })[];
  settingsOptions: Record<"resubmitMode" | "resolveAt" | "allowWithdraw", CatalogOption[]>;
  subjectTypes: (CatalogOption & { hasAdapter: boolean })[];
}

export type LookupUser = ApprovalUser & { unitName: string | null };
export type LookupSubject = { subjectId: string; number: string; title: string; status: string; requester: ApprovalUser };

export type PreviewSample = { kind: "SUBJECT"; subjectId: string }
  | { kind: "CONTEXT"; requesterUserId: string; context: Record<string, unknown> };

export type PreviewInput = { definition: Definition | null; sample: PreviewSample };

export interface Preview {
  ranAt: string;
  summary: string;
  wouldBlock: boolean;
  steps: {
    stepKey: string;
    stageNo: number;
    name: string;
    status: "WILL_ASK" | "INFORM" | "SKIPPED_CONDITION" | "SKIPPED_SELF" | "SKIPPED_DUPLICATE" | "NOBODY_FOUND";
    approvers: ApprovalUser[];
    approverCount: number;
    reason: string;
    consequence: string | null;
  }[];
  context: Record<string, unknown>;
}

export interface Changes {
  fromVersionNo: number | null;
  toVersionNo: number | null;
  items: {
    area: "ROUTE" | "RULES" | "USED_FOR";
    kind: "ADDED" | "REMOVED" | "CHANGED" | "MOVED";
    stepKey: string | null;
    field: string;
    before: unknown;
    after: unknown;
    sentence: string;
  }[];
  impact: { newVersionNo: number; running: RunningCount[] };
  lastTest: null;
}

export type CreateProcessInput = Pick<ProcessDetail["process"], "code" | "name" | "subjectType"> & { description?: string | null };
export type StartDraftInput = { fromVersionNo: number | null; replace?: boolean };
export type SaveDraftInput = Pick<Draft, "revision" | "definition">;
export type SavedDraft = Omit<Draft, "basedOnVersionNo" | "modifiedBy">;
export type PublishInput = { revision: number; changeNote: string };
type VersionStatus = { status: "PUBLISHED" | "RETIRED" };
export type VersionSummary = Published & VersionStatus & { changeNote: string; routePills: RoutePill[]; runningCount: number };
export type VersionDetail = LiveVersion & VersionStatus;
