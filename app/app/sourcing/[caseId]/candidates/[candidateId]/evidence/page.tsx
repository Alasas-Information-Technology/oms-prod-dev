import { CandidateEvidencePage } from "@/components/selection/CandidateEvidencePage";

export default async function EvidencePage({ params }: { params: Promise<{ caseId: string; candidateId: string }> }) {
  const { caseId, candidateId } = await params;
  return <CandidateEvidencePage caseId={caseId} candidateId={candidateId} />;
}
