import api from "@/lib/api/axios";
import type { VendorChoice } from "@/lib/api/vendor-groups";

export interface RequestVendorSummary {
  names: string[];
  singleSourceReason: string | null;
  ignoredText: string | null;
}

export interface RequestVendors {
  department: { orgUnitId: string; name: string } | null;
  chosen: VendorChoice[];
  available: VendorChoice[];
  unavailable: { vendorId: string; name: string; reasonText: string | null }[];
  maxVendors: number;
  singleSourceReason: string | null;
  routeUsesVendors: boolean | null;
  editable: boolean;
  emptyText: string | null;
}

export interface VendorSelection {
  vendorIds: string[];
  singleSourceReason: string | null;
}

export const requestVendorsKey = (id: string) => ["request-vendors", id] as const;
const resource = (id: string) => `/requisition/requests/${encodeURIComponent(id)}/vendors`;
export const getRequestVendors = async (id: string, signal?: AbortSignal) => (await api.get<RequestVendors>(resource(id), { signal })).data;
export const saveRequestVendors = async (id: string, input: VendorSelection) => (await api.put<RequestVendors>(resource(id), input)).data;

export const ignoredVendorText = "This route doesn't use vendors. The vendors you picked won't be invited.";

export function vendorSelectionFrom(read: RequestVendors): VendorSelection {
  return { vendorIds: read.chosen.map(vendor => vendor.vendorId), singleSourceReason: read.singleSourceReason };
}

export function singleVendorReasonValid(selection: VendorSelection) {
  const length = selection.singleSourceReason?.trim().length ?? 0;
  return selection.vendorIds.length !== 1 || (length >= 10 && length <= 300);
}

export interface RequestSourcingLine {
  lineId: string;
  lineNo: number;
  designation: string;
  positions: number;
  caseId: string;
  stage: string;
  stageText: string;
  deadlineText: string | null;
  vendors: { invitationId: string; vendorName: string; replyText: string; batchNo: number; cvText: string; lastActivityText: string | null }[];
  skipped: { vendorName: string; reasonText: string }[];
  cvCount: number;
  actions: { canExtend: boolean; canAddVendors: boolean; canNewBatch: boolean; canClose: boolean };
}

export const requestSourcingKey = (id: string) => ["request-sourcing", id] as const;
export const requestSourcingPath = (id: string) => `/requisition/requests/${encodeURIComponent(id)}/sourcing`;
export const getRequestSourcing = async (id: string, signal?: AbortSignal) => (await api.get<{ lines: RequestSourcingLine[] }>(requestSourcingPath(id), { signal })).data;
