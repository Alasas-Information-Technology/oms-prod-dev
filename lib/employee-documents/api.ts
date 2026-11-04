/**
 * API Client for Employee Documents & Files
 * Conforming to Spec Section 7.3.
 */

import api from "@/lib/api/axios";
import type {
  DocumentType,
  StagingUploadResponse,
  AnalyzeResponse,
  DocumentCommitPayload,
  CorrectDetailsPayload,
  EmployeeDocumentItem,
  DocumentVersionItem,
  EvaluatedRequirement,
} from "./types";

/**
 * Fetch all active document types from the registry.
 */
export async function fetchDocumentTypes(): Promise<DocumentType[]> {
  const response = await api.get<DocumentType[]>("/workforce/document-types");
  return response.data;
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

  return response.data;
}

/**
 * Run MRZ/OCR extraction analysis on a staged file.
 */
export async function analyzeStagedFile(
  stagingId: string,
  signal?: AbortSignal
): Promise<AnalyzeResponse> {
  const response = await api.post<AnalyzeResponse>(
    `/workforce/employee-files/staging/${encodeURIComponent(stagingId)}/analyze`,
    {},
    { signal }
  );
  return response.data;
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
  const response = await api.get<EmployeeDocumentItem[]>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents`,
    {
      params: { includeHistory: includeHistory ? "true" : undefined },
    }
  );
  return response.data;
}

/**
 * Fetch evaluated requirements for an employee.
 */
export async function fetchEmployeeRequirements(
  employeeId: string
): Promise<EvaluatedRequirement[]> {
  const response = await api.get<EvaluatedRequirement[]>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/requirements`
  );
  return response.data;
}

/**
 * Commit a staged document to create a new slot or new version.
 */
export async function commitEmployeeDocument(
  employeeId: string,
  payload: DocumentCommitPayload
): Promise<EmployeeDocumentItem> {
  const response = await api.post<EmployeeDocumentItem>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents`,
    payload
  );
  return response.data;
}

/**
 * Correct document details (metadata only, no new file).
 */
export async function correctDocumentDetails(
  employeeId: string,
  slotId: string,
  payload: CorrectDetailsPayload
): Promise<EmployeeDocumentItem> {
  const response = await api.put<EmployeeDocumentItem>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(slotId)}`,
    payload
  );
  return response.data;
}

/**
 * End a document slot (mandatory guard applies on server).
 */
export async function endEmployeeDocument(
  employeeId: string,
  slotId: string
): Promise<{ success: boolean }> {
  const response = await api.delete<{ success: boolean }>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(slotId)}`
  );
  return response.data;
}

/**
 * Fetch version history for a document slot.
 */
export async function fetchDocumentVersions(
  employeeId: string,
  slotId: string
): Promise<DocumentVersionItem[]> {
  const response = await api.get<DocumentVersionItem[]>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(slotId)}/versions`
  );
  return response.data;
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
  const response = await api.put<{ photoVersion: string }>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/photo`,
    {
      stagingId,
      crop,
    }
  );
  return response.data;
}

/**
 * Remove employee profile photo.
 */
export async function deleteProfilePhoto(
  employeeId: string
): Promise<{ success: boolean }> {
  const response = await api.delete<{ success: boolean }>(
    `/workforce/employees/${encodeURIComponent(employeeId)}/photo`
  );
  return response.data;
}

