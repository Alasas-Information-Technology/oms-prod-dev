/**
 * React Query hooks for Employee Documents
 * Conforming to Spec Sections 7.3 and 8.
 */

import { useQuery } from "@tanstack/react-query";
import {
  fetchDocumentTypes,
  fetchEmployeeDocuments,
  fetchEmployeeRequirements,
  fetchDocumentVersions,
} from "./api";
import type {
  DocumentType,
  EmployeeDocumentItem,
  EvaluatedRequirement,
  DocumentVersionItem,
} from "./types";

export const EMPLOYEE_DOCUMENT_QUERY_KEYS = {
  types: ["employee-document-types"] as const,
  documents: (employeeId: string, includeHistory = false) =>
    ["employee-documents", employeeId, { includeHistory }] as const,
  requirements: (employeeId: string) =>
    ["employee-requirements", employeeId] as const,
  versions: (employeeId: string, slotId: string) =>
    ["employee-document-versions", employeeId, slotId] as const,
};

/**
 * Fetch all document types from registry.
 * Cached for 5 minutes as registry changes infrequently.
 */
export function useDocumentTypes() {
  return useQuery<DocumentType[], Error>({
    queryKey: EMPLOYEE_DOCUMENT_QUERY_KEYS.types,
    queryFn: fetchDocumentTypes,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch documents for a specific employee.
 */
export function useEmployeeDocuments(
  employeeId: string | null | undefined,
  includeHistory = false
) {
  return useQuery<EmployeeDocumentItem[], Error>({
    queryKey: EMPLOYEE_DOCUMENT_QUERY_KEYS.documents(
      employeeId || "",
      includeHistory
    ),
    queryFn: () => fetchEmployeeDocuments(employeeId!, includeHistory),
    enabled: Boolean(employeeId),
  });
}

/**
 * Fetch mandatory requirement evaluations for an employee.
 */
export function useRequirements(employeeId: string | null | undefined) {
  return useQuery<EvaluatedRequirement[], Error>({
    queryKey: EMPLOYEE_DOCUMENT_QUERY_KEYS.requirements(employeeId || ""),
    queryFn: () => fetchEmployeeRequirements(employeeId!),
    enabled: Boolean(employeeId),
  });
}

/**
 * Fetch version history for a specific document slot.
 */
export function useVersions(
  employeeId: string | null | undefined,
  slotId: string | null | undefined
) {
  return useQuery<DocumentVersionItem[], Error>({
    queryKey: EMPLOYEE_DOCUMENT_QUERY_KEYS.versions(
      employeeId || "",
      slotId || ""
    ),
    queryFn: () => fetchDocumentVersions(employeeId!, slotId!),
    enabled: Boolean(employeeId && slotId),
  });
}

