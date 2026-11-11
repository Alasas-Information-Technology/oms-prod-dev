/**
 * Requisition Flow Types
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md
 */

export interface ContractRoute {
  routeCode: string;
  routeName: string;
  description: string;
  fundingClass: 'CAPEX' | 'OPEX';
  spendType: string;
  costModel: string;
  startText: string;
  commitmentText: string;
  ownerTeam: string;
  ownerRole?: string;
  ownerName?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface FactorOption {
  optionCode: string;
  optionLabel: string;
  hint: string | null;
  planningMonths?: number | null;
  displayOrder: number;
  isActive: boolean;
}

export interface RequestQuestion {
  factorCode: string;
  factorName: string;
  promptText: string;
  hint: string | null;
  groupCode: string;
  displayOrder: number;
  options: FactorOption[];
}

export interface RequestCatalogResponse {
  routes: ContractRoute[];
  questions: RequestQuestion[];
}

export interface SettingItem {
  key: string;
  value: string;
  dataType: string;
  label?: string;
  description?: string;
  group?: string;
}

export interface RequisitionSettingsResponse {
  groups: {
    GENERAL?: SettingItem[];
    ADVICE?: SettingItem[];
    [key: string]: SettingItem[] | undefined;
  };
}

export interface DraftAnswerItem {
  factorCode: string;
  optionCode: string;
  source?: 'USER' | 'EXTRACTED';
}

export interface AutosaveDraftInput {
  version: number;
  wizardStep?: number;
  roleName?: string;
  needText?: string;
  resources?: number;
  preferredRouteCode?: string | null;
  factors?: DraftAnswerItem[];
}

export interface AutosaveDraftResponse {
  id: string;
  requisitionNo: string;
  version: number;
  wizardStep: number;
  updatedAt: string;
}

export interface RequestPageAnswer {
  factorCode: string;
  optionCode: string;
  optionLabel: string;
  source: 'USER' | 'EXTRACTED';
  isActive: boolean;
}

export interface RequestPagePayload {
  id: string;
  requisitionNo: string;
  status: string;
  version: number;
  wizardStep: number;
  roleName: string;
  needText: string;
  resources: number;
  preferredRouteCode: string | null;
  answers: RequestPageAnswer[];
  briefText: string;
  availableActions: {
    canEdit: boolean;
    canSubmit: boolean;
    canWithdraw: boolean;
    canResubmit: boolean;
    canRevision: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ValidationErrorItem {
  step: number;
  field: string;
  message: string;
}

export interface RequestValidationResponse {
  valid: boolean;
  errors: ValidationErrorItem[];
}

export interface ExtractedSuggestion {
  factorCode: string;
  optionCode: string;
  optionLabel?: string;
  confidence?: number;
  matched?: string[];
  matchedKeywords?: string[];
}

export interface ExtractBriefResponse {
  resources: number | null;
  factors?: ExtractedSuggestion[];
  suggestions?: ExtractedSuggestion[];
}

export interface OpenRequisitionItem {
  id: string;
  requisitionNo: string;
  roleName?: string;
  jobTitle?: string;
  status: string;
  routeCode?: string | null;
  routeName?: string | null;
  createdAt?: string;
}
