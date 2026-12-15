import { CandidateEvidencePage } from "@/components/selection/CandidateEvidencePage";

export default async function EvidencePage({ params }: { params: Promise<{ candidateId: string }> }) {
  const { candidateId } = await params;
  return <CandidateEvidencePage candidateId={candidateId} />;
}
