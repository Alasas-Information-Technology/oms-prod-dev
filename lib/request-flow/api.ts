/**
 * Requisition flow API client.
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md
 */

import api from '@/lib/api/axios';
import { isAxiosError } from 'axios';
import type {
  AutosaveDraftInput,
  AutosaveDraftResult,
  FinanceApprovalInput,
  FinanceOptionsResult,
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
  SubjectApprovalInstance,
  BudgetOptionsResult,
  SavedBudgetDetail,
  WizardJobDescription,
  RequestJobFamiliesResponse,
  RequestJobProfilesResponse,
  HrJobDescriptionItem,
  MissingJobDescriptionItem,
  JobDescriptionHistoryItem,
  FunctionalAreaTreeNode,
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

export async function getRequestJobFamilies(
  id: string,
): Promise<RequestJobFamiliesResponse> {
  const res = await api.get<ApiPayload<RequestJobFamiliesResponse>>(
    `/requisition/requests/${id}/job-families`,
  );
  return unwrap(res.data);
}

export async function getRequestJobProfiles(
  id: string,
  jobFamilyId: string,
): Promise<RequestJobProfilesResponse> {
  const res = await api.get<ApiPayload<RequestJobProfilesResponse>>(
    `/requisition/requests/${id}/job-profiles`,
    { params: { jobFamilyId } },
  );
  return unwrap(res.data);
}

export async function getWizardJobDescription(
  id: string,
  jobFamilyId: string,
): Promise<WizardJobDescription> {
  const res = await api.get<ApiPayload<WizardJobDescription>>(
    `/requisition/requests/${id}/job-description`,
    { params: { jobFamilyId } },
  );
  return unwrap(res.data);
}

export async function listJobDescriptions(params: {
  jobFamilyId?: string;
  q?: string;
  missing?: boolean;
  page?: number;
}): Promise<{
  items: Array<HrJobDescriptionItem | MissingJobDescriptionItem>;
  total: number;
  page: number;
  pageSize: number;
  missing: boolean;
}> {
  const res = await api.get<
    ApiPayload<{
      items: Array<HrJobDescriptionItem | MissingJobDescriptionItem>;
      total: number;
      page: number;
      pageSize: number;
      missing: boolean;
    }>
  >('/requisition/job-descriptions', {
    params: {
      jobFamilyId: params.jobFamilyId || undefined,
      q: params.q || undefined,
      missing: params.missing ? 'true' : undefined,
      page: params.page || 1,
    },
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
    },
  });
  return unwrap(res.data);
}

export async function createJobDescription(input: {
  jobFamilyId: string;
  designationId: string;
  title: string;
  summary: string;
  responsibilities: string;
  requirements: string;
  reason: string;
}): Promise<HrJobDescriptionItem> {
  const res = await api.post<ApiPayload<HrJobDescriptionItem>>(
    '/requisition/job-descriptions',
    input,
  );
  return unwrap(res.data);
}

export async function updateJobDescription(
  id: string,
  input: {
    title: string;
    summary: string;
    responsibilities: string;
    requirements: string;
    reason: string;
    rowVersion: string;
  },
): Promise<HrJobDescriptionItem> {
  const res = await api.put<ApiPayload<HrJobDescriptionItem>>(
    `/requisition/job-descriptions/${id}`,
    input,
  );
  return unwrap(res.data);
}

export async function deactivateJobDescription(
  id: string,
  reason: string,
): Promise<HrJobDescriptionItem> {
  const res = await api.post<ApiPayload<HrJobDescriptionItem>>(
    `/requisition/job-descriptions/${id}/deactivate`,
    { reason },
  );
  return unwrap(res.data);
}

export async function getJobDescriptionHistory(
  id: string,
): Promise<{ jdId: string; items: JobDescriptionHistoryItem[] }> {
  const res = await api.get<ApiPayload<{ jdId: string; items: JobDescriptionHistoryItem[] }>>(
    `/requisition/job-descriptions/${id}/history`,
  );
  return unwrap(res.data);
}

export async function getFunctionalAreaUnits(): Promise<{ units: FunctionalAreaTreeNode[] }> {
  const res = await api.get<ApiPayload<{ units: FunctionalAreaTreeNode[] }>>(
    '/requisition/functional-areas/units',
    {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    },
  );
  return unwrap(res.data);
}

export async function setUnitFunctionalArea(
  orgUnitId: string,
  jobFamilyId: string | null,
): Promise<{ orgUnitId: string; jobFamilyId: string | null }> {
  const res = await api.put<ApiPayload<{ orgUnitId: string; jobFamilyId: string | null }>>(
    `/requisition/functional-areas/units/${orgUnitId}`,
    { jobFamilyId },
  );
  return unwrap(res.data);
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

export async function getBudget(id: string): Promise<SavedBudgetDetail> {
  const res = await api.get<ApiPayload<SavedBudgetDetail>>(
    `/requisition/requests/${id}/budget`,
  );
  return unwrap(res.data);
}

export async function runBudgetAuto(id: string): Promise<SavedBudgetDetail> {
  const res = await api.post<ApiPayload<SavedBudgetDetail>>(
    `/requisition/requests/${id}/budget/auto`,
    {},
  );
  return unwrap(res.data);
}

export async function getBudgetOptions(id: string): Promise<BudgetOptionsResult> {
  const res = await api.get<ApiPayload<BudgetOptionsResult>>(
    `/requisition/requests/${id}/budget-options`,
    {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    },
  );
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

export interface OwnedRequisitionDraft {
  id: string;
  code: string;
  firstDesignation: string | null;
  lineCount: number;
  updatedAt: string;
  expiresAt: string | null;
}

export async function listOwnedRequisitionDrafts(): Promise<OwnedRequisitionDraft[]> {
  const response = await api.get<ApiPayload<OwnedRequisitionDraft[]>>('/requisition/drafts');
  const drafts = unwrap(response.data);
  if (!Array.isArray(drafts)) throw new Error('Unexpected draft list response');
  return drafts;
}

export interface RequisitionDraftItem {
  id: string;
  code: string;
  roleName?: string;
  lineCount?: number;
  status: string;
  updatedAt?: string;
  createdAt?: string;
  routeCode?: string | null;
  routeName?: string | null;
}

export async function fetchRequisitionDrafts(limit = 10): Promise<RequisitionDraftItem[]> {
  const draftsMap = new Map<string, RequisitionDraftItem>();

  // 1. Primary: Fetch from dedicated server drafts API (/requisition/drafts)
  try {
    const res = await api.get<ApiPayload<Array<{
      id: string;
      code: string;
      firstDesignation?: string | null;
      lineCount?: number;
      updatedAt?: string;
      expiresAt?: string | null;
    }>>>('/requisition/drafts');
    const items = unwrap(res.data);
    if (Array.isArray(items)) {
      for (const d of items) {
        if (!d.id) continue;
        draftsMap.set(d.id, {
          id: d.id,
          code: d.code || 'DRAFT',
          roleName: d.firstDesignation || (d.lineCount ? `${d.lineCount} position${d.lineCount > 1 ? 's' : ''}` : 'Untitled Draft'),
          lineCount: d.lineCount,
          status: 'DRAFT',
          updatedAt: d.updatedAt,
        });
      }
    }
  } catch {
    // Non-blocking fallback
  }

  // 2. Secondary: Fetch active open requests (/requisition/requests)
  try {
    const open = await getOpenRequests(limit);
    for (const req of open) {
      if (!req.id) continue;
      const existing = draftsMap.get(req.id);
      if (!existing) {
        draftsMap.set(req.id, {
          id: req.id,
          code: req.requisitionNo || 'DRAFT',
          roleName: req.roleName || 'Untitled Request',
          status: req.status || 'DRAFT',
          routeCode: req.routeCode,
          routeName: req.routeName,
          createdAt: req.createdAt ?? undefined,
          updatedAt: req.createdAt ?? undefined,
        });
      } else {
        if (req.routeName && !existing.routeName) existing.routeName = req.routeName;
        if (req.routeCode && !existing.routeCode) existing.routeCode = req.routeCode;
      }
    }
  } catch {
    // Non-blocking
  }

  // 3. Fallback: Browser local draft repository
  if (typeof window !== 'undefined') {
    try {
      const { localDraftRepository } = await import('@/lib/requisition/repository');
      const local = await localDraftRepository.list();
      for (const d of local) {
        if (!d.id || draftsMap.has(d.id)) continue;
        const firstLine = d.lines?.[0];
        draftsMap.set(d.id, {
          id: d.id,
          code: d.code || 'DRAFT',
          roleName: firstLine?.designationName || d.justification || 'Draft Requisition',
          lineCount: d.lines?.length || 0,
          status: d.status || 'DRAFT',
          updatedAt: d.updatedAt,
        });
      }
    } catch {
      // Ignored
    }
  }

  return Array.from(draftsMap.values());
}

function safeUUID(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function requestAdvice(id: string, signal: AbortSignal): Promise<RouteAdvice> {
  const res = await api.post<ApiPayload<RouteAdvice>>(
    `/requisition/requests/${id}/advice`,
    undefined,
    { signal, timeout: 0, headers: { 'Idempotency-Key': safeUUID() } },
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

export async function resubmitRoute(
  id: string,
  input: RouteSubmission,
  idempotencyKey: string,
): Promise<RouteSubmissionResult> {
  const res = await api.post<ApiPayload<RouteSubmissionResult>>(
    `/requisition/requests/${id}/resubmit`,
    input,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  return unwrap(res.data);
}

export async function openRevision(
  id: string,
): Promise<RequestPage> {
  const res = await api.post<ApiPayload<RequestPage>>(
    `/requisition/requests/${id}/revision`,
  );
  return unwrap(res.data);
}

export async function autosaveRevision(
  id: string,
  input: AutosaveDraftInput,
): Promise<AutosaveDraftResult> {
  const res = await api.put<ApiPayload<AutosaveDraftResult>>(
    `/requisition/requests/${id}/revision`,
    input,
  );
  return unwrap(res.data);
}

export async function withdrawRequest(
  id: string,
  reason: string,
  idempotencyKey: string,
): Promise<{ id: string; status: string; withdrawnAt: string }> {
  const res = await api.post<ApiPayload<{ id: string; status: string; withdrawnAt: string }>>(
    `/requisition/requests/${id}/withdraw`,
    { reason },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  return unwrap(res.data);
}

export async function getSubjectApproval(
  lineId: string,
): Promise<SubjectApprovalInstance> {
  const res = await api.get<ApiPayload<SubjectApprovalInstance>>(
    `/approval/subjects/REQUISITION_LINE/${lineId}`,
  );
  return unwrap(res.data);
}

export async function getFinanceOptions(
  id: string,
  signal?: AbortSignal,
): Promise<FinanceOptionsResult> {
  const res = await api.get<ApiPayload<FinanceOptionsResult>>(
    `/requisition/requests/${id}/finance-options`,
    { signal },
  );
  return unwrap(res.data);
}

export async function submitFinanceApproval(
  id: string,
  input: FinanceApprovalInput,
): Promise<{ id: string; status: string; approvedAt: string }> {
  const key =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : 'fin-' + Date.now() + '-' + Math.random().toString(36).slice(2);

  const res = await fetch(`/api/requisition/requests/${id}/finance-approval`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    const message = errorBody?.message || errorBody?.error?.message || `HTTP ${res.status}`;
    throw Object.assign(new Error(message), { status: res.status });
  }

  const payload = await res.json();
  return unwrap(payload);
}
