export type RequirementScope = "COMPANY" | "PERSON";
export type ExpiryRule = "REQUIRED" | "OPTIONAL" | "NONE";
export type FileTypeOption = "PDF" | "JPEG" | "PNG";

export interface EmployeeDocumentTypeOption {
  typeId: string;
  code: string;
  name: string;
  expiryRule: ExpiryRule;
  fileTypes: FileTypeOption[];
  maxSizeMb: number;
}

export interface VendorDocumentRequirement {
  requirementId: string;
  code: string;
  scope: RequirementScope;
  nameEn: string;
  nameAr: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  employeeDocumentType: {
    typeId: string;
    code: string;
    name: string;
  } | null;
  appliesOnshore: boolean | null;
  appliesOffshore: boolean | null;
  mandatory: boolean;
  expiryRule: ExpiryRule | null;
  remindDays: number[];
  fileTypes: FileTypeOption[] | null;
  maxSizeMb: number | null;
  hrCheck: boolean;
  inherited: {
    expiryRule: ExpiryRule;
    fileTypes: FileTypeOption[];
    maxSizeMb: number;
  } | null;
  sortOrder: number;
  isActive: boolean;
  documentsHeld: number;
  rowVersion: string;
}

export interface RequirementsListResponse {
  items: VendorDocumentRequirement[];
}

export interface RequirementOptionsResponse {
  employeeDocumentTypes: EmployeeDocumentTypeOption[];
  fileTypes: FileTypeOption[];
  limits: {
    maxSizeMb: number;
    remindDaysMax: number;
    remindDayMin: number;
    remindDayMax: number;
  };
}

export interface SaveRequirementPayload {
  code?: string;
  scope?: RequirementScope;
  nameEn: string;
  nameAr: string;
  descriptionEn: string | null;
  descriptionAr: string | null;
  employeeDocumentTypeId?: string | null;
  appliesOnshore: boolean | null;
  appliesOffshore: boolean | null;
  mandatory: boolean;
  expiryRule: ExpiryRule | null;
  remindDays: number[];
  fileTypes: FileTypeOption[] | null;
  maxSizeMb: number | null;
  hrCheck: boolean;
  sortOrder: number;
  isActive: boolean;
  rowVersion?: string;
  reason: string;
}

export interface RequirementHistoryItem {
  changedAt: string;
  changedText: string;
  changedByName: string;
  reason: string;
  changes: Array<{
    field: string;
    from: string | null;
    to: string | null;
  }>;
}

export interface RequirementHistoryResponse {
  items: RequirementHistoryItem[];
}

export type ReviewTab = "WAITING" | "REJECTED" | "EXPIRING";

export interface ReviewListItem {
  documentId: string;
  vendorName: string;
  requirementName: string;
  version: number;
  uploadedAt: string;
  uploadedText: string;
  expiryDate: string | null;
  expiryText: string | null;
  stateText: string;
  tone: "danger" | "warning" | "info" | "success" | "neutral";
}

export interface ReviewListResponse {
  items: ReviewListItem[];
  counts: {
    WAITING: number;
    REJECTED: number;
    EXPIRING: number;
  };
  total: number;
}

export interface ReviewDetailResponse {
  document: ReviewListItem & {
    documentNumber: string | null;
    issueDate: string | null;
    uploadedByName: string;
    reviewState: "PENDING_REVIEW" | "ACCEPTED" | "REJECTED";
    rejectReason: string | null;
    reviewedByName: string | null;
    reviewedAt: string | null;
  };
  requirement: {
    name: string;
    expiryRule: ExpiryRule;
    hrCheck: boolean;
  };
  versions: Array<{
    documentId: string;
    version: number;
    reviewState: "PENDING_REVIEW" | "ACCEPTED" | "REJECTED";
    uploadedText: string;
  }>;
  events: Array<{
    text: string;
    at: string;
    atText: string;
  }>;
  canReview: boolean;
}
