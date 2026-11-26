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

export async function getReviewList(
  tab: ReviewTab,
  page: number = 1,
): Promise<ReviewListResponse> {
  const { data } = await api.get<ReviewListResponse>(
    `/vendor-compliance/review?tab=${tab}&page=${page}`,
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
