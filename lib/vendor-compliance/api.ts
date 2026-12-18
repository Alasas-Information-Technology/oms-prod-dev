import type { SettingsPageMeta } from "@/components/oms/settings/SettingsPagination";
import api from "@/lib/api/axios";
import type {
  RequirementHistoryResponse,
  RequirementOptionsResponse,
  RequirementScope,
  RequirementsListResponse,
  ReviewDetailResponse,
  ReviewListResponse,
  ReviewTab,
  SaveRequirementPayload,
  VendorDocumentRequirement,
} from "./types";

export async function getRequirements(
  scope: RequirementScope,
): Promise<RequirementsListResponse> {
  const { data } = await api.get<RequirementsListResponse>(
    `/vendor-compliance/requirements?scope=${scope}`,
  );
  return data;
}

export async function getRequirementPage(scope: RequirementScope, page: number, search: string, signal?: AbortSignal) {
  const { data } = await api.get<RequirementsListResponse & {
    pageInfo: SettingsPageMeta;
    counts: { company: number; person: number; active: number };
  }>("/vendor-compliance/requirements", { params: { scope, page, search }, signal });
  return data;
}

export async function getRequirement(id: string) {
  const { data } = await api.get<VendorDocumentRequirement>(`/vendor-compliance/requirements/${encodeURIComponent(id)}`);
  return data;
}

export async function getRequirementOptions(): Promise<RequirementOptionsResponse> {
  const { data } = await api.get<RequirementOptionsResponse>(
    "/vendor-compliance/requirements/options",
  );
  return data;
}

export async function createRequirement(
  payload: SaveRequirementPayload,
): Promise<VendorDocumentRequirement> {
  const { data } = await api.post<VendorDocumentRequirement>(
    "/vendor-compliance/requirements",
    payload,
  );
  return data;
}

export async function updateRequirement(
  id: string,
  payload: SaveRequirementPayload,
): Promise<VendorDocumentRequirement> {
  const { data } = await api.put<VendorDocumentRequirement>(
    `/vendor-compliance/requirements/${id}`,
    payload,
  );
  return data;
}

export async function getRequirementHistory(
  id: string,
): Promise<RequirementHistoryResponse> {
  const { data } = await api.get<RequirementHistoryResponse>(
    `/vendor-compliance/requirements/${id}/history`,
  );
  return data;
}

export async function getRequirementHistoryPage(id: string, page: number, signal?: AbortSignal) {
  const { data } = await api.get<RequirementHistoryResponse & { pageInfo: SettingsPageMeta }>(
    `/vendor-compliance/requirements/${encodeURIComponent(id)}/history`, { params: { page }, signal },
  );
  return data;
}

export async function getReviewList(
  tab: ReviewTab,
  page: number = 1,
  signal?: AbortSignal,
): Promise<ReviewListResponse> {
  const { data } = await api.get<ReviewListResponse>(
    `/vendor-compliance/review?tab=${tab}&page=${page}`,
    { signal },
  );
  return data;
}

export async function getReviewDetail(
  documentId: string,
): Promise<ReviewDetailResponse> {
  const { data } = await api.get<ReviewDetailResponse>(
    `/vendor-compliance/review/${documentId}`,
  );
  return data;
}

export async function acceptVendorDocument(
  documentId: string,
  expiryDate?: string,
): Promise<ReviewDetailResponse> {
  const { data } = await api.post<ReviewDetailResponse>(
    `/vendor-compliance/review/${documentId}/accept`,
    expiryDate ? { expiryDate } : {},
  );
  return data;
}

export async function rejectVendorDocument(
  documentId: string,
  reason: string,
): Promise<ReviewDetailResponse> {
  const { data } = await api.post<ReviewDetailResponse>(
    `/vendor-compliance/review/${documentId}/reject`,
    { reason },
  );
  return data;
}

export async function requirementImpact(id: string) {
  const {data} = await api.get<{impactText:string}>(
    "/vendor-compliance/requirements/" + encodeURIComponent(id) + "/impact"
  );
  return data.impactText;
}
