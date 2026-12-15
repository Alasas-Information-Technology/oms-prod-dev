import { CandidateEvidencePage } from "@/components/selection/CandidateEvidencePage";

export default async function RequestCandidateEvidence({
  params, searchParams,
}: {
  params: Promise<{ id: string; candidateId: string }>;
  searchParams: Promise<{ line?: string }>;
}) {
  const [{ id, candidateId }, { line }] = await Promise.all([params, searchParams]);
  const query = typeof line === "string" && /^\d+$/.test(line) ? `?line=${line}` : "?tab=vendors";
  return <CandidateEvidencePage candidateId={candidateId} backToRequest={`/app/requests/${encodeURIComponent(id)}${query}#vendors`} />;
}
