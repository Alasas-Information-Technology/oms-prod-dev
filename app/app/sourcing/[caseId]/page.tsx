import { redirect } from "next/navigation";
import { resolveSourcingRequest } from "@/lib/sourcing/request-links.server";

export default async function LegacySourcingCase({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const { requestId, lineNo } = await resolveSourcingRequest(caseId);
  const query = lineNo === undefined ? `sourcingCase=${encodeURIComponent(caseId)}` : `line=${lineNo}`;
  redirect(`/app/requests/${encodeURIComponent(requestId)}?${query}#vendors`);
}
