import api from "@/lib/api/axios";
import type { CandidateEvidenceRead, FairnessFilters, FairnessReport, MeaningSearchResult, RankedCandidates, SimilarCandidate } from "./types";

export function candidateEvidenceHref(caseId: string, candidateId: string) {
  return `/app/sourcing/${encodeURIComponent(caseId)}/candidates/${encodeURIComponent(candidateId)}`;
}

export function requestCandidateEvidenceHref(requestId: string, candidateId: string, lineNo?: number) {
  const line = lineNo === undefined ? "" : `?line=${lineNo}`;
  return `/app/requests/${encodeURIComponent(requestId)}/candidates/${encodeURIComponent(candidateId)}${line}`;
}

export async function getRankedCandidates(caseId: string, signal?: AbortSignal) {
  const response = await api.get<RankedCandidates>(`/selection/cases/${encodeURIComponent(caseId)}/candidates`, { params: { view: "CV" }, signal });
  return response.data;
}

export async function getSimilarCandidates(candidateId: string, signal?: AbortSignal) {
  const response = await api.get<{ items: SimilarCandidate[] }>(`/selection/candidates/${encodeURIComponent(candidateId)}/similar`, { signal });
  return response.data.items;
}

export async function downloadSelection(lineId: string, format: "xlsx" | "pdf") {
  const { data, headers } = await api.get<Blob>(`/selection/lines/${encodeURIComponent(lineId)}/export`, { params: { format }, responseType: "blob" });
  const disposition = String(headers["content-disposition"] ?? "");
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const quoted = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  let name = quoted ?? `ranked-candidates.${format}`;
  if (encoded) {
    try { name = decodeURIComponent(encoded); } catch { /* Keep the plain filename. */ }
  }
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name.split(/[\\/]/).at(-1) || `ranked-candidates.${format}`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function getCandidateEvidence(candidateId: string, signal?: AbortSignal) {
  const response = await api.get<CandidateEvidenceRead>(`/selection/candidates/${encodeURIComponent(candidateId)}/evidence`, { signal });
  return response.data;
}

export async function changeRatedPillar(evaluationId: string, pillarCode: string, input: { level: number; reason?: string }) {
  await api.put(`/selection/evaluations/${encodeURIComponent(evaluationId)}/pillars/${encodeURIComponent(pillarCode)}`, input);
}

export async function scoreAgain(candidateId: string) {
  await api.post(`/selection/candidates/${encodeURIComponent(candidateId)}/score-again`);
}

export async function updateExperienceRelevance(experienceId: string, relevanceCode: string, verificationStatus: string) {
  await api.put(`/selection/experience/${encodeURIComponent(experienceId)}`, { relevanceCode, verificationStatus });
}

export async function searchCvMeaning(query: string, signal?: AbortSignal) {
  const response = await api.get<{ items: MeaningSearchResult[] }>("/selection/search", { params: { q: query, limit: 20 }, signal });
  return response.data.items;
}

export async function getFairnessReport(filters: FairnessFilters, signal?: AbortSignal) {
  const response = await api.get<FairnessReport>("/selection/fairness", { params: filters, signal });
  return response.data;
}
