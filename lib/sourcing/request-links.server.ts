import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";
import { requestSourcingPath, type RequestSourcingLine } from "@/lib/request-flow/vendors";
import type { SourcingCaseDetail } from "./types";

export async function resolveSourcingRequest(caseId: string) {
  const read = new NextRequest("http://localhost/", { headers: await headers() });
  const response = await proxyToBackend(read, `/api/v1/sourcing/cases/${encodeURIComponent(caseId)}`);
  if (!response.ok) notFound();
  const { case: detail } = await response.json() as SourcingCaseDetail;
  if (!detail?.requisitionId) notFound();
  const requestId = detail.requisitionId;
  const sourcing = await proxyToBackend(read, `/api/v1${requestSourcingPath(requestId)}`);
  const lineNo = sourcing.ok
    ? (await sourcing.json() as { lines: RequestSourcingLine[] }).lines?.find(line => line.caseId === caseId)?.lineNo
    : undefined;
  return { requestId, lineNo };
}
