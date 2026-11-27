/**
 * Sourcing Module - Frontend API Client
 *
 * Spec: docs/SOURCING-PHASE-1-SPEC.md (Section 8: Frozen API Contract)
 * Uses the app's existing Axios HTTP layer (lib/api/axios).
 */

import api from "@/lib/api/axios";
import { vendorHeaders } from "@/lib/vendor-portal/api";
import {
  SourcingCasesResponse,
  SourcingCaseDetail,
  SourcingEventsResponse,
  EligibleVendorsResponse,
  BriefPreviewResponse,
  CreateInvitationsPayload,
  CreateBatchPayload,
  ExtendCasePayload,
  CloseCasePayload,
  CancelCasePayload,
  ReassignCasePayload,
  ProcurementUserItem,
  SourcingCandidateItem,
  SourcingOverviewResponse,
  VendorInvitationsResponse,
  VendorInvitationDetail,
  VendorSubmissionsResponse,
  AddCvDraftsResponse,
  CvDraftItem,
  CvDraftsListResponse,
  PatchCvDraftPayload,
  SendCvDraftItemPayload,
  SendCvDraftsResponse,
  SourcingSettingsResponse,
  UpdateSourcingSettingsPayload,
  SourcingSettingsHistoryResponse,
} from "./types";

export async function getCases(params: {
  tab?: string;
  scope?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}, signal?: AbortSignal): Promise<SourcingCasesResponse> {
  const res = await api.get("/sourcing/cases", { params, signal, timeout: 12_000 });
  return res.data?.data ?? res.data;
}

export async function getCase(caseId: string): Promise<SourcingCaseDetail> {
  const res = await api.get(`/sourcing/cases/${caseId}`);
  return res.data?.data ?? res.data;
}

export async function getCaseEvents(
  caseId: string,
  page: number = 1,
  pageSize: number = 20,
): Promise<SourcingEventsResponse> {
  const res = await api.get(`/sourcing/cases/${caseId}/events?page=${page}&pageSize=${pageSize}`);
  return res.data?.data ?? res.data;
}

export async function getEligibleVendors(
  caseId: string,
  params?: { q?: string; windowDays?: number },
): Promise<EligibleVendorsResponse> {
  const query = new URLSearchParams();
  if (params?.q) query.set("q", params.q);
  if (params?.windowDays != null) query.set("windowDays", String(params.windowDays));

  const qs = query.toString();
  const res = await api.get(`/sourcing/cases/${caseId}/eligible-vendors${qs ? `?${qs}` : ""}`);
  return res.data?.data ?? res.data;
}

export async function previewBrief(
  caseId: string,
  payload: { message?: string | null; windowDays: number; cvLimit: number },
): Promise<BriefPreviewResponse> {
  const res = await api.post(`/sourcing/cases/${caseId}/brief-preview`, payload);
  return res.data?.data ?? res.data;
}

export async function createInvitations(
  caseId: string,
  payload: CreateInvitationsPayload,
): Promise<SourcingCaseDetail> {
  const res = await api.post(`/sourcing/cases/${caseId}/invitations`, payload);
  return res.data?.data ?? res.data;
}

export async function createBatch(
  caseId: string,
  payload: CreateBatchPayload,
): Promise<SourcingCaseDetail> {
  const res = await api.post(`/sourcing/cases/${caseId}/batches`, payload);
  return res.data?.data ?? res.data;
}

export async function extendCase(
  caseId: string,
  payload: ExtendCasePayload,
): Promise<SourcingCaseDetail> {
  const res = await api.post(`/sourcing/cases/${caseId}/extend`, payload);
  return res.data?.data ?? res.data;
}

export async function closeCase(
  caseId: string,
  payload?: CloseCasePayload,
): Promise<SourcingCaseDetail> {
  const res = await api.post(`/sourcing/cases/${caseId}/close`, payload ?? {});
  return res.data?.data ?? res.data;
}

export async function cancelCase(
  caseId: string,
  payload: CancelCasePayload,
): Promise<{ success: boolean }> {
  const res = await api.post(`/sourcing/cases/${caseId}/cancel`, payload);
  return res.data?.data ?? res.data;
}

export async function reassignCase(
  caseId: string,
  payload: ReassignCasePayload,
): Promise<{ success: boolean }> {
  const res = await api.post(`/sourcing/cases/${caseId}/reassign`, payload);
  return res.data?.data ?? res.data;
}

export async function getProcurementUsers(
  q?: string,
): Promise<ProcurementUserItem[]> {
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  const qs = query.toString();
  const res = await api.get(`/sourcing/lookup/procurement-users${qs ? `?${qs}` : ""}`);
  return res.data?.data ?? res.data;
}

export async function getCaseCandidates(
  caseId: string,
): Promise<SourcingCandidateItem[]> {
  const res = await api.get(`/sourcing/cases/${caseId}/candidates`);
  return res.data?.data ?? res.data;
}

export async function getSourcingOverview(params?: {
  status?: string;
  departmentId?: string;
  route?: string;
  ownerUserId?: string;
  page?: number;
}): Promise<SourcingOverviewResponse> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.departmentId) query.set("departmentId", params.departmentId);
  if (params?.route) query.set("route", params.route);
  if (params?.ownerUserId) query.set("ownerUserId", params.ownerUserId);
  if (params?.page != null) query.set("page", String(params.page));
  const qs = query.toString();
  const res = await api.get(`/sourcing/overview${qs ? `?${qs}` : ""}`);
  return res.data?.data ?? res.data;
}

// -------------------------------------------------------------
// Vendor Sourcing Portal APIs (Spec Section 8.2)
// -------------------------------------------------------------

export async function getVendorInvitations(params?: {
  tab?: 'OPEN' | 'ANSWERED' | 'CLOSED';
  q?: string;
  page?: number;
}): Promise<VendorInvitationsResponse> {
  const query = new URLSearchParams();
  if (params?.tab) query.set('tab', params.tab);
  if (params?.q) query.set('q', params.q);
  if (params?.page != null) query.set('page', String(params.page));
  const qs = query.toString();
  const res = await api.get(`/vendor/sourcing/invitations${qs ? `?${qs}` : ''}`, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function getVendorInvitationDetail(
  invitationId: string,
): Promise<VendorInvitationDetail> {
  const res = await api.get(`/vendor/sourcing/invitations/${invitationId}`, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function acceptVendorInvitation(
  invitationId: string,
): Promise<VendorInvitationDetail> {
  const res = await api.post(`/vendor/sourcing/invitations/${invitationId}/accept`, undefined, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function declineVendorInvitation(
  invitationId: string,
  payload: { reasonCode: string; reasonText?: string },
): Promise<VendorInvitationDetail> {
  const res = await api.post(`/vendor/sourcing/invitations/${invitationId}/decline`, payload, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function uploadVendorCandidate(
  invitationId: string,
  formData: FormData,
): Promise<{ candidateId: string; candidateRef: string }> {
  const res = await api.post(
    `/vendor/sourcing/invitations/${invitationId}/candidates`,
    formData,
    {
      headers: { ...vendorHeaders(), 'Content-Type': 'multipart/form-data' },
    },
  );
  return res.data?.data ?? res.data;
}

export async function withdrawVendorCandidate(
  candidateId: string,
): Promise<VendorInvitationDetail> {
  const res = await api.post(`/vendor/sourcing/candidates/${candidateId}/withdraw`, undefined, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function replaceVendorCandidate(
  candidateId: string,
  formData: FormData,
): Promise<{ candidateId: string; candidateRef: string }> {
  const res = await api.post(
    `/vendor/sourcing/candidates/${candidateId}/replace`,
    formData,
    {
      headers: { ...vendorHeaders(), 'Content-Type': 'multipart/form-data' },
    },
  );
  return res.data?.data ?? res.data;
}

export async function getVendorSubmissions(params?: {
  status?: string;
  page?: number;
}): Promise<VendorSubmissionsResponse> {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.page != null) query.set('page', String(params.page));
  const qs = query.toString();
  const res = await api.get(`/vendor/sourcing/candidates${qs ? `?${qs}` : ''}`, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

// -------------------------------------------------------------
// Bulk CV Drafts APIs (Spec SOURCING-BULK-CV-AND-PREFILL)
// -------------------------------------------------------------

export async function addVendorDrafts(
  invitationId: string,
  formData: FormData,
): Promise<AddCvDraftsResponse> {
  const res = await api.post(
    `/vendor/sourcing/invitations/${invitationId}/drafts`,
    formData,
    {
      headers: { ...vendorHeaders(), 'Content-Type': 'multipart/form-data' },
    },
  );
  return res.data?.data ?? res.data;
}

export async function getVendorDrafts(
  invitationId: string,
): Promise<CvDraftsListResponse> {
  const res = await api.get(`/vendor/sourcing/invitations/${invitationId}/drafts`, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function patchVendorDraft(
  draftId: string,
  payload: PatchCvDraftPayload,
): Promise<CvDraftItem> {
  const res = await api.patch(`/vendor/sourcing/drafts/${draftId}`, payload, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function deleteVendorDraft(
  draftId: string,
): Promise<{ deleted: boolean; draftId: string }> {
  const res = await api.delete(`/vendor/sourcing/drafts/${draftId}`, {
    headers: vendorHeaders(),
  });
  return res.data?.data ?? res.data;
}

export async function sendVendorDrafts(
  invitationId: string,
  items: SendCvDraftItemPayload[],
): Promise<SendCvDraftsResponse> {
  const res = await api.post(
    `/vendor/sourcing/invitations/${invitationId}/drafts/send`,
    { items },
    {
      headers: vendorHeaders(),
    },
  );
  return res.data?.data ?? res.data;
}

// -------------------------------------------------------------
// Sourcing Settings APIs (Spec Section 4 & 8.1, SU4)
// -------------------------------------------------------------

export async function getSourcingSettings(): Promise<SourcingSettingsResponse> {
  const res = await api.get('/sourcing/settings');
  return res.data?.data ?? res.data;
}

export async function updateSourcingSettings(
  payload: UpdateSourcingSettingsPayload,
): Promise<SourcingSettingsResponse & { saved: string[] }> {
  const res = await api.put('/sourcing/settings', payload);
  return res.data?.data ?? res.data;
}

export async function getSourcingSettingsHistory(
  page: number = 1,
  pageSize: number = 20,
): Promise<SourcingSettingsHistoryResponse> {
  const res = await api.get(`/sourcing/settings/history?page=${page}&pageSize=${pageSize}`);
  return res.data?.data ?? res.data;
}

