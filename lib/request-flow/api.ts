/**
 * Requisition Flow API Client
 * Spec: docs/REQUISITION-FLOW-V2-SPEC.md
 */

import api from '@/lib/api/axios';
import {
  RequestCatalogResponse,
  RequisitionSettingsResponse,
  AutosaveDraftInput,
  AutosaveDraftResponse,
  RequestPagePayload,
  RequestValidationResponse,
  ExtractBriefResponse,
  OpenRequisitionItem,
} from './types';

export async function getCatalog(): Promise<RequestCatalogResponse> {
  const res = await api.get<RequestCatalogResponse>('/requisition/request-catalog');
  return res.data;
}

export async function getSettings(): Promise<RequisitionSettingsResponse> {
  const res = await api.get<RequisitionSettingsResponse>('/requisition/settings');
  return res.data;
}

export async function createDraft(orgUnitId?: string): Promise<{
  id: string;
  requisitionNo: string;
  status: string;
  version: number;
  wizardStep: number;
}> {
  const res = await api.post<any>('/requisition/requests', { orgUnitId });
  return res.data?.data || res.data;
}

export async function autosaveDraft(
  id: string,
  input: AutosaveDraftInput,
): Promise<AutosaveDraftResponse> {
  const res = await api.put<any>(`/requisition/requests/${id}/draft`, input);
  return res.data?.data || res.data;
}

export async function getRequestPage(id: string): Promise<RequestPagePayload> {
  const res = await api.get<any>(`/requisition/requests/${id}`);
  return res.data?.data || res.data;
}

export async function validateDraft(id: string): Promise<RequestValidationResponse> {
  const res = await api.get<any>(`/requisition/requests/${id}/validate`);
  return res.data?.data || res.data;
}

export async function extractSuggestions(
  roleName: string,
  needText: string,
): Promise<ExtractBriefResponse> {
  const res = await api.post<ExtractBriefResponse>('/requisition/extract', {
    roleName,
    needText,
  });
  return res.data;
}

export async function discardDraft(id: string): Promise<{ success: boolean; id: string }> {
  const res = await api.delete(`/requisition/requests/${id}`);
  return res.data;
}

export async function getOpenRequests(limit = 3): Promise<OpenRequisitionItem[]> {
  try {
    const res = await api.get('/requisition/requests', {
      params: { limit, page: 1 },
    });
    const items = res.data?.data || res.data || [];
    return items.map((r: any) => ({
      id: r.id || r.requisitionId,
      requisitionNo: r.requisitionNo || r.code,
      roleName: r.roleName || r.jobTitle || r.title || 'Untitled request',
      status: r.status,
      routeCode: r.routeCode,
      routeName: r.routeName,
      createdAt: r.createdAt,
    }));
  } catch {
    return [];
  }
}
