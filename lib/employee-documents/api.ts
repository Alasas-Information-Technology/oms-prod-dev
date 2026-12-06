import type { SettingsPageMeta } from "@/components/oms/settings/SettingsPagination";
/**
 * API Client for Employee Documents & Files
 * Conforming to Spec Section 7.3.
 */

import api from "@/lib/api/axios";
import type {
  DocumentType,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
  StagingUploadResponse,
  AnalyzeResponse,
  DocumentCommitPayload,
  CorrectDetailsPayload,
  EmployeeDocumentItem,
  DocumentVersionItem,
  EvaluatedRequirement,
} from "./types";
import { unwrapAnalyzeEnvelope } from "./analyze-contract";

/**
 * Normalizes document type data from either camelCase or snake_case API representations.
 */
export function normalizeDocumentType(raw: any): DocumentType {
  return {
    id: raw.id || raw.type_id || "",
    typeCode: raw.typeCode || raw.type_code || "",
    displayName: raw.displayName || raw.display_name || "",
    category: raw.category || "OTHER",
    folderSlug: raw.folderSlug || raw.folder_slug || "",
    appliesTo: raw.appliesTo || raw.applies_to || "EMPLOYEE",
    requirementCode:
      raw.requirementCode !== undefined
        ? raw.requirementCode
        : (raw.requirement_code ?? null),
    requirementLevel:
      raw.requirementLevel || raw.requirement_level || "OPTIONAL",
    issueDateRule: raw.issueDateRule || raw.issue_date_rule || "OPTIONAL",
    expiryDateRule: raw.expiryDateRule || raw.expiry_date_rule || "OPTIONAL",
    numberRule: raw.numberRule || raw.number_rule || "OPTIONAL",
    allowsMultiple: Boolean(raw.allowsMultiple ?? raw.allows_multiple),
    sides: (raw.sides === 2 ? 2 : 1) as 1 | 2,
    extractorCode:
      raw.extractorCode !== undefined
        ? raw.extractorCode
        : (raw.extractor_code ?? null),
    warnDays: Number(raw.warnDays ?? raw.warn_days ?? 30),
    sensitive: Boolean(raw.sensitive),
    encryptNumber: Boolean(raw.encryptNumber ?? raw.encrypt_number),
    allowedContentTypes: Array.isArray(raw.allowedContentTypes)
      ? raw.allowedContentTypes
      : typeof raw.allowed_content_types === "string"
      ? raw.allowed_content_types.split(",").map((s: string) => s.trim())
      : ["application/pdf", "image/png", "image/jpeg"],
    maxSizeBytes: Number(
      raw.maxSizeBytes ??
        (raw.max_size_mb
          ? raw.max_size_mb * 1024 * 1024
          : 10 * 1024 * 1024)
    ),
    sortOrder: Number(raw.sortOrder ?? raw.sort_order ?? 0),
    isSystem: Boolean(raw.isSystem ?? raw.is_system),
    isActive: Boolean(raw.isActive ?? raw.is_active ?? true),
  };
}

/**
 * Maps frontend camelCase input to backend class-validator snake_case DTO.
 */
function toBackendPayload(input: CreateDocumentTypeInput | UpdateDocumentTypeInput) {
  const payload: Record<string, any> = {};
  if (input.typeCode !== undefined) payload.type_code = input.typeCode;
  if (input.displayName !== undefined) payload.display_name = input.displayName;
  if (input.category !== undefined) payload.category = input.category;
  if (input.folderSlug !== undefined) payload.folder_slug = input.folderSlug;
  if (input.appliesTo !== undefined) payload.applies_to = input.appliesTo;
  if (input.requirementCode !== undefined)
    payload.requirement_code = input.requirementCode || undefined;
  if (input.requirementLevel !== undefined)
    payload.requirement_level = input.requirementLevel;
  if (input.issueDateRule !== undefined)
    payload.issue_date_rule = input.issueDateRule;
  if (input.expiryDateRule !== undefined)
    payload.expiry_date_rule = input.expiryDateRule;
  if (input.numberRule !== undefined)
    payload.number_rule = input.numberRule;
  if (input.allowsMultiple !== undefined)
    payload.allows_multiple = input.allowsMultiple;
  if (input.sides !== undefined) payload.sides = input.sides;
  if (input.extractorCode !== undefined)
    payload.extractor_code = input.extractorCode || undefined;
  if (input.warnDays !== undefined) payload.warn_days = input.warnDays;
  if (input.sensitive !== undefined) payload.sensitive = input.sensitive;
  if (input.encryptNumber !== undefined)
    payload.encrypt_number = input.encryptNumber;
  if (input.allowedContentTypes !== undefined) {
    payload.allowed_content_types = Array.isArray(input.allowedContentTypes)
      ? input.allowedContentTypes.join(",")
      : input.allowedContentTypes;
  }
  if (input.maxSizeMb !== undefined) payload.max_size_mb = input.maxSizeMb;
  if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;
  if (input.isActive !== undefined) payload.is_active = input.isActive;
  return payload;
}

/**
 * Fetch all document types from the registry.
 */
export async function fetchDocumentTypes(
  includeInactive = false
): Promise<DocumentType[]> {
  const query = includeInactive ? "?includeInactive=true" : "";
  const response = await api.get<any>(`/workforce/document-types${query}`);
  const payload = response.data?.data ?? response.data;
  const rawList = Array.isArray(payload) ? payload : [];
  return rawList.map(normalizeDocumentType);
}

export async function fetchDocumentTypePage(
  filters: { includeInactive: boolean; page: number; search: string; category?: string },
  signal?: AbortSignal,
) {
  const response = await api.get("/workforce/document-types", { params: filters, signal });
  const payload = response.data?.data ?? response.data;
  return {
    items: (payload.items as unknown[]).map(normalizeDocumentType),
    pageInfo: payload.pageInfo as SettingsPageMeta,
    metrics: payload.metrics as { total: number; active: number; mandatory: number; automated: number },
  };
}

/**
 * Create a new document type in the registry.
 */
export async function createDocumentType(
  input: CreateDocumentTypeInput
): Promise<DocumentType> {
  const response = await api.post<any>(
    "/workforce/document-types",
    toBackendPayload(input)
  );
  const data = response.data?.data ?? response.data;
  return normalizeDocumentType(data);
}

/**
 * Update an existing document type in the registry.
 */
export async function updateDocumentType(
  id: string,
  input: UpdateDocumentTypeInput
): Promise<DocumentType> {
  const response = await api.put<any>(
    `/workforce/document-types/${encodeURIComponent(id)}`,
    toBackendPayload(input)
  );
  const data = response.data?.data ?? response.data;
  return normalizeDocumentType(data);
}

/**
 * Delete a custom (non-system) document type from the registry.
 */
export async function deleteDocumentType(id: string): Promise<void> {
  await api.delete(`/workforce/document-types/${encodeURIComponent(id)}`);
}

/**
 * Upload a document or photo to staging.
 * Enforces scanning and encryption on the server.
 */
export async function stageEmployeeFile(
  file: File,
  purpose: "DOCUMENT" | "PHOTO" = "DOCUMENT",
  typeCode?: string,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<StagingUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("purpose", purpose);
  if (typeCode) {
    formData.append("typeCode", typeCode);
  }

  const response = await api.post<StagingUploadResponse>(
    "/workforce/employee-files/staging",
    formData,
    {
      signal,
      headers: {
        // Leave Content-Type undefined so browser sets boundary multipart/form-data
        "Content-Type": undefined,
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percent);
        }
      },
    }
  );

  const body = response.data as any;
  return body?.data ?? body;
}

/**
 * Run MRZ/OCR extraction analysis on a staged file.
 */
export async function analyzeStagedFile(
  stagingId: string,
  signal?: AbortSignal
): Promise<AnalyzeResponse> {
  const response = await api.post<unknown>(
    `/workforce/employee-files/staging/${encodeURIComponent(stagingId)}/analyze`,
    {},
    { signal }
  );
  // Never hand the `{ success, data, meta }` envelope to the form: the analysis
  // is `data`, and `analysis.fields` is undefined on the envelope.
  return unwrapAnalyzeEnvelope(response.data) as AnalyzeResponse;
}

/**
 * Discard / delete a staged file before commitment.
 */
export async function deleteStagedFile(stagingId: string): Promise<void> {
  await api.delete(
    `/workforce/employee-files/staging/${encodeURIComponent(stagingId)}`
  );
}

/**
 * Fetch current documents for an employee.
 */
export async function fetchEmployeeDocuments(
  employeeId: string,
  includeHistory = false
): Promise<EmployeeDocumentItem[]> {
  const response = await api.get<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents`,
    {
      params: { includeHistory: includeHistory ? "true" : undefined },
    }
  );
  const payload = response.data?.data ?? response.data;
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && typeof payload === "object") {
    const employeeDocs = Array.isArray(payload.employee) ? payload.employee : [];
    const familyDocs: any[] = [];
    if (Array.isArray(payload.family)) {
      for (const fam of payload.family) {
        if (Array.isArray(fam.documents)) {
          for (const doc of fam.documents) {
            familyDocs.push({
              ...doc,
              subject: {
                kind: "FAMILY",
                familyItemKey: fam.familyMemberId,
                name: fam.name,
              },
            });
          }
        }
      }
    }
    return [...employeeDocs, ...familyDocs];
  }
  return [];
}

/**
 * Fetch evaluated requirements for an employee.
 */
export async function fetchEmployeeRequirements(
  employeeId: string
): Promise<EvaluatedRequirement[]> {
  const response = await api.get<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/requirements`
  );
  const payload = response.data?.data ?? response.data;
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.requirements)) {
    return payload.requirements;
  }
  return [];
}

/**
 * Commit a staged document to create a new slot or new version.
 */
export async function commitEmployeeDocument(
  employeeId: string,
  payload: DocumentCommitPayload
): Promise<EmployeeDocumentItem> {
  const response = await api.post<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents`,
    payload
  );
  const body = response.data as any;
  return body?.data ?? body;
}

/**
 * Correct document details (metadata only, no new file).
 */
export async function correctDocumentDetails(
  employeeId: string,
  slotId: string,
  payload: CorrectDetailsPayload
): Promise<EmployeeDocumentItem> {
  const response = await api.put<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(slotId)}`,
    payload
  );
  const body = response.data as any;
  return body?.data ?? body;
}

/**
 * End a document slot (mandatory guard applies on server).
 */
export async function endEmployeeDocument(
  employeeId: string,
  slotId: string
): Promise<{ success: boolean }> {
  const response = await api.delete<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(slotId)}`
  );
  const body = response.data as any;
  return body?.data ?? body;
}

/**
 * Fetch version history for a document slot.
 */
export async function fetchDocumentVersions(
  employeeId: string,
  slotId: string
): Promise<DocumentVersionItem[]> {
  const response = await api.get<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(slotId)}/versions`
  );
  const payload = response.data?.data ?? response.data;
  if (Array.isArray(payload)) {
    return payload;
  }
  return [];
}

/**
 * Get direct download URL for a file.
 */
export function getDocumentDownloadUrl(
  employeeId: string,
  fileId: string
): string {
  return `/api/workforce/employees/${encodeURIComponent(employeeId)}/documents/files/${encodeURIComponent(fileId)}/download`;
}

/**
 * Get inline sandboxed preview URL for a file.
 */
export function getDocumentPreviewUrl(
  employeeId: string,
  fileId: string
): string {
  return `/api/workforce/employees/${encodeURIComponent(employeeId)}/documents/files/${encodeURIComponent(fileId)}/preview`;
}

/**
 * Update/set employee profile photo from a staged file.
 */
export async function uploadProfilePhoto(
  employeeId: string,
  stagingId: string,
  crop?: { x: number; y: number; width: number; height: number }
): Promise<{ photoVersion: string }> {
  const response = await api.put<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/photo`,
    {
      stagingId,
      crop,
    }
  );
  const body = response.data as any;
  return body?.data ?? body;
}

/**
 * Remove employee profile photo.
 */
export async function deleteProfilePhoto(
  employeeId: string
): Promise<{ success: boolean }> {
  const response = await api.delete<any>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/photo`
  );
  const body = response.data as any;
  return body?.data ?? body;
}

