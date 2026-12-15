import { redirect } from "next/navigation";
import { requestCandidateEvidenceHref } from "@/lib/selection/api";
import { resolveSourcingRequest } from "@/lib/sourcing/request-links.server";

export default async function LegacyCandidateEvidence({ params }: { params: Promise<{ caseId: string; candidateId: string }> }) {
  const { caseId, candidateId } = await params;
  const { requestId, lineNo } = await resolveSourcingRequest(caseId);
  redirect(requestCandidateEvidenceHref(requestId, candidateId, lineNo));
}
