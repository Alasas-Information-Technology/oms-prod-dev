import api from "@/lib/api/axios";
import type {
  Catalog, Changes, CreateProcessInput, LookupSubject, LookupUser, Preview, PreviewInput,
  ProcessDetail, ProcessSummary, PublishInput, SavedDraft, SaveDraftInput, StartDraftInput,
  VersionDetail, VersionSummary,
} from "./types";

const root = "/approval/config";
const processes = `${root}/processes`;
const processPath = (id: string) => `${processes}/${encodeURIComponent(id)}`;

export async function getApprovalProcesses() {
  return (await api.get<ProcessSummary[]>(processes)).data;
}

export async function getApprovalProcess(id: string) {
  return (await api.get<ProcessDetail>(processPath(id))).data;
}

export async function getApprovalCatalog(subjectType?: string) {
  return (await api.get<Catalog>(`${root}/catalog`, { params: { subjectType } })).data;
}

export async function lookupApprovalUsers(q: string, limit = 20) {
  return (await api.get<LookupUser[]>(`${root}/lookup/users`, { params: { q, limit } })).data;
}

export async function lookupApprovalSubjects(subjectType: string, q: string, limit = 20) {
  return (await api.get<LookupSubject[]>(`${root}/lookup/subjects`, { params: { subjectType, q, limit } })).data;
}

export async function createApprovalProcess(input: CreateProcessInput) {
  return (await api.post<ProcessDetail>(processes, input)).data;
}

export async function startApprovalDraft(id: string, input: StartDraftInput) {
  return (await api.post<ProcessDetail & { existing?: boolean }>(`${processPath(id)}/draft`, input)).data;
}

export async function saveApprovalDraft(id: string, input: SaveDraftInput) {
  return (await api.put<SavedDraft>(`${processPath(id)}/draft`, input)).data;
}

export async function discardApprovalDraft(id: string, revision: number) {
  await api.delete<void>(`${processPath(id)}/draft`, { params: { revision } });
}

export async function previewApprovalRoute(id: string, version: "draft" | number, input: PreviewInput) {
  const target = version === "draft" ? "draft" : `versions/${version}`;
  return (await api.post<Preview>(`${processPath(id)}/${target}/preview`, input)).data;
}

export async function getApprovalDraftChanges(id: string) {
  return (await api.get<Changes>(`${processPath(id)}/draft/changes`)).data;
}

export async function publishApprovalDraft(id: string, input: PublishInput) {
  return (await api.post<{ versionNo: number; publishedAt: string }>(`${processPath(id)}/draft/publish`, input)).data;
}

export async function getApprovalVersions(id: string) {
  return (await api.get<VersionSummary[]>(`${processPath(id)}/versions`)).data;
}

export async function getApprovalVersion(id: string, version: number) {
  return (await api.get<VersionDetail>(`${processPath(id)}/versions/${version}`)).data;
}

export async function compareApprovalVersions(id: string, from: number, to: number | "draft") {
  return (await api.get<Changes>(`${processPath(id)}/compare`, { params: { from, to } })).data;
}
