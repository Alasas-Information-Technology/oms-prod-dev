/**
 * Requisition flow API client.
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md
 */

import api from '@/lib/api/axios';
import { isAxiosError } from 'axios';
import type {
  AutosaveDraftInput,
  AutosaveDraftResult,
  DesignationSummary,
  DraftCreated,
  ExtractResult,
  OpenRequisitionItem,
  RequestCatalog,
  RequestPage,
  RouteAdvice,
  RoutePreview,
  RouteSubmission,
  RouteSubmissionResult,
  ValidationResult,
} from './types';

type ApiPayload<T> = T | { success: boolean; data: T };

function unwrap<T>(payload: ApiPayload<T>): T {
  if (isRecord(payload) && 'success' in payload && 'data' in payload) {
    return (payload as { success: boolean; data: T }).data;
  }
  return payload as T;
}

interface OpenRequestRow {
  id?: string;
  requisitionId?: string;
  requisitionNo?: string;
  code?: string;
  roleName?: string | null;
  jobTitle?: string | null;
  title?: string | null;
  status?: string;
  routeCode?: string | null;
  routeName?: string | null;
  createdAt?: string | null;
}

export interface ApiErrorDetails {
  status: number | null;
  code: string | null;
  message: string | null;
  details: Record<string, unknown> | null;
  retryAfterSeconds: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Reads the error envelope the back end sends: { success:false, error:{ code, message, details } }. */
export function readApiError(error: unknown): ApiErrorDetails {
  if (!isAxiosError(error)) {
    return { status: null, code: null, message: null, details: null, retryAfterSeconds: 0 };
  }
  const status = error.response?.status ?? null;
  const body: unknown = error.response?.data;
  const errorBody = isRecord(body) && isRecord(body.error) ? body.error : null;
  const details = errorBody && isRecord(errorBody.details) ? errorBody.details : null;
  const retryRaw = details?.retryAfterSeconds ?? (isRecord(body) ? body.retryAfterSeconds : null);
  const retry = Number(retryRaw);

  return {
    status,
    code: errorBody ? nonEmptyString(errorBody.code) : null,
    message: errorBody ? nonEmptyString(errorBody.message) : null,
    details,
    retryAfterSeconds: Number.isFinite(retry) && retry > 0 ? retry : 0,
  };
}

export async function getCatalog(): Promise<RequestCatalog> {
  const res = await api.get<ApiPayload<RequestCatalog>>('/requisition/request-catalog');
  return unwrap(res.data);
}

export async function searchDesignations(query: string): Promise<DesignationSummary[]> {
  const res = await api.get<ApiPayload<DesignationSummary[]>>(
    '/requisition/request-catalog/designations',
    { params: { q: query } },
  );
  return unwrap(res.data);
}

export async function createDraft(): Promise<DraftCreated> {
  const res = await api.post<ApiPayload<DraftCreated>>('/requisition/requests', {});
  return unwrap(res.data);
}

export async function autosaveDraft(
  id: string,
  input: AutosaveDraftInput,
): Promise<AutosaveDraftResult> {
  const res = await api.put<ApiPayload<AutosaveDraftResult>>(
    `/requisition/requests/${id}/draft`,
    input,
  );
  return unwrap(res.data);
}

export async function getRequestPage(id: string): Promise<RequestPage> {
  const res = await api.get<ApiPayload<RequestPage>>(`/requisition/requests/${id}`);
  return unwrap(res.data);
}

export async function validateDraft(id: string): Promise<ValidationResult> {
  const res = await api.post<ApiPayload<ValidationResult>>(
    `/requisition/requests/${id}/validate`,
    {},
  );
  return unwrap(res.data);
}

export async function extractSuggestions(
  id: string,
  designationId: string,
  needText: string,
): Promise<ExtractResult> {
  const res = await api.post<ApiPayload<ExtractResult>>(
    `/requisition/requests/${id}/extract`,
    { designationId, needText },
  );
  return unwrap(res.data);
}

export async function discardDraft(id: string): Promise<void> {
  await api.delete(`/requisition/requests/${id}`);
}

export async function getOpenRequests(limit = 3): Promise<OpenRequisitionItem[]> {
  const res = await api.get<ApiPayload<OpenRequestRow[]>>('/requisition/requests', {
    params: { limit, page: 1 },
  });
  const rows = unwrap(res.data);

  return rows
    .filter((row) => typeof (row.id ?? row.requisitionId) === 'string')
    .map((row) => ({
      id: row.id ?? row.requisitionId ?? '',
      requisitionNo: row.requisitionNo ?? row.code ?? '',
      roleName: row.roleName ?? row.jobTitle ?? row.title ?? '',
      status: row.status ?? '',
      routeCode: row.routeCode ?? null,
      routeName: row.routeName ?? null,
      createdAt: row.createdAt ?? null,
    }));
}

export async function requestAdvice(id: string, signal: AbortSignal): Promise<RouteAdvice> {
  const res = await api.post<ApiPayload<RouteAdvice>>(
    `/requisition/requests/${id}/advice`,
    undefined,
    { signal, timeout: 0, headers: { 'Idempotency-Key': crypto.randomUUID() } },
  );
  return unwrap(res.data);
}

export async function previewRoute(
  id: string,
  routeCode: string,
  signal: AbortSignal,
): Promise<RoutePreview> {
  const res = await api.get<ApiPayload<RoutePreview>>(
    `/requisition/requests/${id}/approval-preview`,
    { params: { routeCode }, signal },
  );
  return unwrap(res.data);
}

export async function submitRoute(
  id: string,
  input: RouteSubmission,
  idempotencyKey: string,
): Promise<RouteSubmissionResult> {
  const res = await api.post<ApiPayload<RouteSubmissionResult>>(
    `/requisition/requests/${id}/submit`,
    input,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  return unwrap(res.data);
}
