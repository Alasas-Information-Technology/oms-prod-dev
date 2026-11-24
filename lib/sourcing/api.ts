/**
 * Sourcing Module - Frontend API Client
 *
 * Spec: docs/SOURCING-PHASE-1-SPEC.md (Section 8: Frozen API Contract)
 * Uses the app's existing Axios HTTP layer (lib/api/axios).
 */

import api from "@/lib/api/axios";
import {
  SourcingCasesResponse,
  SourcingCaseDetail,
  SourcingEventsResponse,
  EligibleVendorsResponse,
  BriefPreviewResponse,
  CreateInvitationsPayload,
  VendorInvitationsResponse,
  VendorInvitationDetail,
  VendorSubmissionsResponse,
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

// -------------------------------------------------------------
// Vendor Sourcing Portal APIs (Spec Section 8.2)
// -------------------------------------------------------------

export async function getVendorInvitations(params?: {
  tab?: 'OPEN' | 'ANSWERED' | 'CLOSED';
  page?: number;
}): Promise<VendorInvitationsResponse> {
  const query = new URLSearchParams();
  if (params?.tab) query.set('tab', params.tab);
  if (params?.page != null) query.set('page', String(params.page));
  const qs = query.toString();
  const res = await api.get(`/vendor/sourcing/invitations${qs ? `?${qs}` : ''}`);
  return res.data?.data ?? res.data;
}

export async function getVendorInvitationDetail(
  invitationId: string,
): Promise<VendorInvitationDetail> {
  const res = await api.get(`/vendor/sourcing/invitations/${invitationId}`);
  return res.data?.data ?? res.data;
}

export async function acceptVendorInvitation(
  invitationId: string,
): Promise<VendorInvitationDetail> {
  const res = await api.post(`/vendor/sourcing/invitations/${invitationId}/accept`);
  return res.data?.data ?? res.data;
}

export async function declineVendorInvitation(
  invitationId: string,
  payload: { reasonCode: string; reasonText?: string },
): Promise<VendorInvitationDetail> {
  const res = await api.post(`/vendor/sourcing/invitations/${invitationId}/decline`, payload);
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
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );
  return res.data?.data ?? res.data;
}

export async function withdrawVendorCandidate(
  candidateId: string,
): Promise<VendorInvitationDetail> {
  const res = await api.post(`/vendor/sourcing/candidates/${candidateId}/withdraw`);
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
      headers: { 'Content-Type': 'multipart/form-data' },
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
  const res = await api.get(`/vendor/sourcing/candidates${qs ? `?${qs}` : ''}`);
  return res.data?.data ?? res.data;
}
