/**
 * Core type definitions for Employee Documents & Files
 * Conforming to Spec Sections 4, 5, 6, 7.3, and 8.
 */

export type DocumentCategory =
  | "IDENTITY"
  | "IMMIGRATION"
  | "EMPLOYMENT"
  | "EDUCATION"
  | "HEALTH"
  | "HOUSING"
  | "OTHER";

export type DocumentRule = "REQUIRED" | "OPTIONAL" | "NONE";

export type AppliesTo = "EMPLOYEE" | "FAMILY" | "BOTH";

export type RequirementLevel = "MANDATORY" | "OPTIONAL";

export type ExpiryState =
  | "VALID"
  | "EXPIRING"
  | "EXPIRED"
  | "NO_EXPIRY"
  | "INCOMPLETE_DATES";

export type RequirementState =
  | "MISSING"
  | "INCOMPLETE_DATES"
  | "VALID"
  | "EXPIRING"
  | "EXPIRED";

export type DateSource = "MANUAL" | "EXTRACTED" | "EXTRACTED_EDITED";

export type ReadingTagState = "verified" | "read" | "changed" | "none";

/** Document type definition from registry (Section 4) */
export interface DocumentType {
  id: string;
  typeCode: string;
  displayName: string;
  category: DocumentCategory;
  folderSlug: string;
  appliesTo: AppliesTo;
  requirementCode: string | null;
  requirementLevel: RequirementLevel;
  issueDateRule: DocumentRule;
  expiryDateRule: DocumentRule;
  numberRule: DocumentRule;
  allowsMultiple: boolean;
  sides: 1 | 2;
  extractorCode?: string | null;
  warnDays: number;
  sensitive: boolean;
  encryptNumber: boolean;
  allowedContentTypes: string[];
  maxSizeBytes: number;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
}

export interface CreateDocumentTypeInput {
  typeCode: string;
  displayName: string;
  category: DocumentCategory;
  folderSlug: string;
  appliesTo: AppliesTo;
  requirementCode?: string | null;
  requirementLevel: RequirementLevel;
  issueDateRule: DocumentRule;
  expiryDateRule: DocumentRule;
  numberRule: DocumentRule;
  allowsMultiple?: boolean;
  sides?: 1 | 2;
  extractorCode?: string | null;
  warnDays?: number;
  sensitive?: boolean;
  encryptNumber?: boolean;
  allowedContentTypes?: string[];
  maxSizeMb?: number;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateDocumentTypeInput extends Partial<CreateDocumentTypeInput> {}

/** Staging upload response (Section 7.3) */
export interface StagingUploadResponse {
  stagingId: string;
  name: string;
  size: number;
  contentType: string;
  scan: "CLEAN" | string;
}

export type FieldReadStatus = 'READ' | 'CHECK' | 'NOT_FOUND';

export type ExtractionReasonCode =
  | 'ROTATED'
  | 'TOO_DARK'
  | 'TOO_BLURRY'
  | 'CARD_TOO_SMALL'
  | 'GLARE'
  | 'UNSUPPORTED_LAYOUT'
  | 'TIMEOUT'
  | 'NO_TEXT'
  | 'RULE_REJECTED'
  | 'AMBIGUOUS'
  | 'EXPIRED_DATE_INVALID'
  | 'FUTURE_ISSUE'
  | 'AMBIGUOUS_DATE'
  | string;

export interface FieldCandidate {
  value: string;
  source: 'MRZ' | 'OCR' | 'PDF_TEXT' | 'PRINTED' | 'REGION';
  confidence: number;
  region?: { page: number; x: number; y: number; w: number; h: number };
}

export interface FieldExtractionDetail {
  status: FieldReadStatus;
  value: string | null;
  candidates: FieldCandidate[];
  reasonCode?: ExtractionReasonCode;
  source?: 'MRZ' | 'OCR' | 'PDF_TEXT' | 'PRINTED' | 'REGION';
}

export interface ExtractionQuality {
  brightness?: number;
  blur?: number;
  resolution?: { width: number; height: number };
  cardFraction?: number;
  [key: string]: any;
}

export interface ExtractionDiagnostics {
  stages?: Array<any>;
  [key: string]: any;
}

/** MRZ/OCR Extracted Field (Section 6.1, 7.3) */
export interface ExtractedField {
  value: string;
  source: "MRZ" | "OCR" | "PDF_TEXT";
  verified: boolean;
  confidence: number;
}

/** Normalized fraction bounding box (0..1) on the document */
export interface ExtractedRegion {
  field: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ExtractedWarning {
  code: string;
  message: string;
}

/** Staging analyze response (Section 7.3) */
export interface AnalyzeResponse {
  stagingId: string;
  readable: boolean;
  documentTypeSuggestion: {
    code: string;
    confidence: number;
  } | null;
  fields?: {
    documentNumber: ExtractedField | null;
    issueDate: ExtractedField | null;
    expiryDate: ExtractedField | null;
  };
  fieldDetails?: {
    documentNumber?: FieldExtractionDetail;
    issueDate?: FieldExtractionDetail;
    expiryDate?: FieldExtractionDetail;
  };
  holder?: {
    name?: string | null;
    dateOfBirth?: string | null;
    nationality?: string | null;
  };
  warnings: ExtractedWarning[];
  regions: ExtractedRegion[];
  durationMs: number;
  quality?: ExtractionQuality;
  diagnostics?: ExtractionDiagnostics;
}

/** Subject of the document */
export type DocumentSubject =
  | { kind: "EMPLOYEE" }
  | { kind: "FAMILY"; familyItemKey: string; familyMemberName?: string };

/** Commit payload for POST /employees/:id/documents (Section 7.3) */
export interface DocumentCommitPayload {
  stagingIds: string[];
  typeCode: string;
  subject: DocumentSubject;
  slotId?: string;
  documentNumber?: string;
  issueDate?: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD
  placeIssued?: string;
  expectedVersion?: number;
  effectiveDate?: string;
  reason?: string;
}

/** Payload for PUT /employees/:id/documents/:slotId (correct details without new file) */
export interface CorrectDetailsPayload {
  documentNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  placeIssued?: string;
  expectedVersion?: number;
  effectiveDate?: string;
  reason?: string;
}

/** Read-side document representation for list and cards */
export interface EmployeeDocumentItem {
  slotId: string;
  documentId?: string;
  typeCode: string;
  displayName: string;
  category: DocumentCategory;
  documentNumberMasked?: string;
  issueDate: string | null;
  expiryDate: string | null;
  placeIssued?: string | null;
  expiryState: ExpiryState;
  daysRemaining?: number | null;
  versionNo: number;
  versionCount: number;
  dateSource: DateSource;
  fileId?: string;
  fileName?: string;
  fileSize?: number;
  sensitive: boolean;
  isLocked?: boolean;
  subject: DocumentSubject;
  updatedAt?: string;
  updatedBy?: string;
}

/** Version history item for versions drawer (Section 8.3) */
export interface DocumentVersionItem {
  versionNo: number;
  documentNumberMasked?: string;
  issueDate: string | null;
  expiryDate: string | null;
  placeIssued?: string | null;
  fileId: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  uploadedBy: string;
  dateSource: DateSource;
  isCurrent: boolean;
}

/** Requirement evaluation row (Section 5) */
export interface EvaluatedRequirement {
  requirementCode: string;
  requirementLevel: RequirementLevel;
  displayName: string;
  state: RequirementState;
  satisfiedByDocumentId?: string;
  satisfiedByTypeCode?: string;
  daysRemaining?: number;
  warnDays?: number;
}

/** Minimal document shape accepted by the client evaluator */
export interface StagedOrSavedDocument {
  id?: string;
  slotId?: string;
  stagingId?: string;
  typeCode: string;
  documentType?: string;
  documentNumber?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  placeIssued?: string | null;
  status?: string;
  isCurrent?: boolean;
}

/** Upload State Machine steps */
export type UploadStep =
  | "idle"
  | "uploading"
  | "scanning"
  | "reading"
  | "review"
  | "saving"
  | "saved"
  | "error";

export interface UploadMachineError {
  code: string;
  message: string;
  canRetry: boolean;
}

export interface UploadMachineState {
  step: UploadStep;
  progress: number;
  stagingId: string | null;
  fileName: string | null;
  fileSize: number | null;
  analysis: AnalyzeResponse | null;
  error: UploadMachineError | null;
}

/**
 * Standard plain-English error message mapping for all 15 error codes
 * from Spec Section 7.3 and Section 8.
 */
export const DOCUMENT_ERROR_MESSAGES: Record<string, string> = {
  FILE_TYPE_NOT_ALLOWED:
    "This file looks like a program or unsupported format, not a document.",
  FILE_TOO_LARGE:
    "This file is larger than the allowed limit (10 MB for documents, 5 MB for photos).",
  FILE_EMPTY: "The selected file is empty. Please choose a valid document.",
  FILE_INFECTED: "The security check found a problem with this file.",
  SCAN_UNAVAILABLE:
    "The security scanner is temporarily unavailable. Please try again in a moment.",
  STORAGE_UNAVAILABLE:
    "Documents are temporarily unavailable. Try again in a moment.",
  STAGING_NOT_FOUND:
    "The staged file could not be found. Please upload it again.",
  STAGING_EXPIRED: "This file was removed after 7 days. Add it again.",
  MANDATORY_DOCUMENT_REQUIRED:
    "This mandatory document is required and cannot be removed without a replacement.",
  DOCUMENT_DATES_REQUIRED:
    "Document number, valid from date, and expiry date are required.",
  DOCUMENT_DATES_INVALID:
    "The expiry date cannot be earlier than the valid from date.",
  DOCUMENT_EXPIRED:
    "This document is expired and cannot be used for a new employee.",
  DOCUMENT_TYPE_NOT_APPLICABLE:
    "This document type does not apply to this person.",
  VERSION_CONFLICT:
    "Another user updated this document. Please refresh and review the changes.",
  FILE_INTEGRITY_FAILED:
    "Document integrity check failed. Please re-upload the file.",
};

export const DEFAULT_ERROR_MESSAGE =
  "An unexpected error occurred. Please try again.";

/**
 * Maps an error code or Error object into a user-facing plain-English message and retry eligibility.
 */
export function mapErrorCodeToUserMessage(
  codeOrError: string | unknown
): UploadMachineError {
  let code = "UNKNOWN";

  if (typeof codeOrError === "string") {
    code = codeOrError.trim().toUpperCase();
  } else if (codeOrError && typeof codeOrError === "object") {
    const anyErr = codeOrError as any;
    code =
      anyErr.response?.data?.code ||
      anyErr.response?.data?.error ||
      anyErr.code ||
      anyErr.message ||
      "UNKNOWN";
    if (typeof code === "string") {
      code = code.trim().toUpperCase();
    }
  }

  const message = DOCUMENT_ERROR_MESSAGES[code] || DEFAULT_ERROR_MESSAGE;

  // Some errors cannot be retried with the exact same file (e.g. infected, wrong format, empty, expired document)
  const nonRetryable = [
    "FILE_TYPE_NOT_ALLOWED",
    "FILE_TOO_LARGE",
    "FILE_EMPTY",
    "FILE_INFECTED",
    "DOCUMENT_EXPIRED",
    "DOCUMENT_DATES_INVALID",
    "DOCUMENT_TYPE_NOT_APPLICABLE",
  ];

  return {
    code,
    message,
    canRetry: !nonRetryable.includes(code),
  };
}

