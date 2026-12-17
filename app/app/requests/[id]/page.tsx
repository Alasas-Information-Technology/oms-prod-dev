"use client";

import { useMemo } from "react";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RequestDetailPage } from "@/components/request-flow/RequestDetailPage";
import { useRequestSourcing, useSourcingCase, useSourcingLine } from "@/components/request-flow/RequestSourcing";
import { requestsApi } from "@/lib/requisition/requests-api";

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const lineId = useSearchParams().get("lineId");
  const sourcing = useRequestSourcing(id);
  const selected = useSourcingLine(sourcing.data?.lines ?? []);
  const detail = useSourcingCase(selected?.caseId);
  const summary = useQuery({
    queryKey: ["requisition-summary-api", id],
    queryFn: () => requestsApi.summary(id),
    retry: false,
  });
  const line = summary.data?.id === id && summary.data.lines?.find(item => item.id === lineId);
  const label = line ? [`Line ${line.lineNo}`, line.designation?.name].filter(Boolean).join(" · ") : undefined;

  const number = summary.data?.requestNo;
  const crumbs = useMemo(() => [
    { label: "Requisitions", href: "/app/requests" },
    { label: number || "Details" },
  ], [number]);

  return <>
    <PageBarBreadcrumbs crumbs={crumbs} />
    <RequestDetailPage key={JSON.stringify([id, lineId])} id={id} requestedLineId={lineId}
    canReviewCvs={Boolean(selected?.cvCount && detail.data?.permissions.canViewCvs)}
    sourcingLines={sourcing.data?.lines} verifiedLineLabel={label} nextAction={summary.data?.nextAction} onRefresh={summary.refetch} />
  </>;
}
