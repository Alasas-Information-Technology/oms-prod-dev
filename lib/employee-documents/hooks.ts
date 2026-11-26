/**
 * React Query hooks for Employee Documents
 * Conforming to Spec Sections 7.3 and 8.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchDocumentTypes,
  fetchDocumentTypePage,
  createDocumentType,
  updateDocumentType,
  deleteDocumentType,
  fetchEmployeeDocuments,
  fetchEmployeeRequirements,
  fetchDocumentVersions,
} from "./api";
import type {
  DocumentType,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
  EmployeeDocumentItem,
  EvaluatedRequirement,
  DocumentVersionItem,
} from "./types";

export const EMPLOYEE_DOCUMENT_QUERY_KEYS = {
  types: (includeInactive = false) =>
    ["employee-document-types", { includeInactive }] as const,
  documents: (employeeId: string, includeHistory = false) =>
    ["employee-documents", employeeId, { includeHistory }] as const,
  requirements: (employeeId: string) =>
    ["employee-requirements", employeeId] as const,
  versions: (employeeId: string, slotId: string) =>
    ["employee-document-versions", employeeId, slotId] as const,
};

/**
 * Fetch document types from registry.
 * @param includeInactive whether to include inactive types (default false)
 */
export function useDocumentTypes(includeInactive = false) {
  return useQuery<DocumentType[], Error>({
    queryKey: EMPLOYEE_DOCUMENT_QUERY_KEYS.types(includeInactive),
    queryFn: () => fetchDocumentTypes(includeInactive),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDocumentTypePage(filters: Parameters<typeof fetchDocumentTypePage>[0], enabled: boolean) {
  return useQuery({
    queryKey: ["employee-document-types", "page", filters],
    queryFn: ({ signal }) => fetchDocumentTypePage(filters, signal),
    enabled,
  });
}

/**
 * Mutation to create a new document type in the registry.
 */
export function useCreateDocumentTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation<DocumentType, Error, CreateDocumentTypeInput>({
    mutationFn: (input) => createDocumentType(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["employee-document-types"],
      });
    },
  });
}

/**
 * Mutation to update an existing document type.
 */
export function useUpdateDocumentTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation<
    DocumentType,
    Error,
    { id: string; input: UpdateDocumentTypeInput }
  >({
    mutationFn: ({ id, input }) => updateDocumentType(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["employee-document-types"],
      });
    },
  });
}

/**
 * Mutation to delete a custom document type.
 */
export function useDeleteDocumentTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => deleteDocumentType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["employee-document-types"],
      });
    },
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

