import api from "@/lib/api/axios";
import { isAxiosError } from "axios";

export interface VendorChoice {
  vendorId: string;
  code: string;
  name: string;
  eligible: boolean;
  reasonText: string | null;
  licenceText?: string | null;
}

interface Department {
  orgUnitId: string;
  code: string;
  name: string;
  vendorCount: number;
  canManage: boolean;
}

interface DepartmentGroup {
  department: Pick<Department, "orgUnitId" | "name">;
  vendors: (VendorChoice & { accreditationText: string; addedText: string })[];
  canManage: boolean;
  history: { action: "ADDED" | "REMOVED"; vendorName: string; by: string; atText: string; reason: string }[];
}

export const departmentGroupsKey = ["department-vendor-groups"] as const;
const groups = "/vendor-groups/departments";
export const listDepartmentGroups = async () => (await api.get<{ items: Department[] }>(groups)).data.items;
const group = (id: string) => `${groups}/${encodeURIComponent(id)}`;
export const getDepartmentGroup = async (id: string) => (await api.get<DepartmentGroup>(group(id))).data;
export const findAvailableVendors = async (id: string, q: string) => (await api.get<{ items: VendorChoice[] }>(`${group(id)}/available`, { params: { q } })).data.items;
export const saveDepartmentGroup = async (id: string, data: { add: string[]; remove: string[]; reason: string }) => (await api.put<DepartmentGroup>(group(id), data)).data;

export function vendorErrors(error: unknown): { vendorId?: string; code: string; message: string }[] {
  if (!isAxiosError(error)) return [];
  const body = error.response?.data;
  const errors = body?.error?.details?.errors ?? body?.details?.errors;
  return Array.isArray(errors) ? errors : [];
}
