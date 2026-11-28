import api from "@/lib/api/axios";
import type { RequisitionSettings, SavedSettings, SaveSettingsInput, SettingsHistory } from "./types";

const path = "/requisition/settings";

export async function getRequisitionSettings(): Promise<RequisitionSettings> {
  return (await api.get<RequisitionSettings>(path)).data;
}

export async function saveRequisitionSettings(input: SaveSettingsInput): Promise<SavedSettings> {
  return (await api.put<SavedSettings>(path, input)).data;
}

export async function getRequisitionSettingsHistory(key: string, page: number): Promise<SettingsHistory> {
  return (await api.get<SettingsHistory>(`${path}/history`, {
    params: { key: key || undefined, page, pageSize: 20 },
  })).data;
}
