"use client";

import { usePermission } from "@/hooks/usePermission";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  RequestorRequisitionFunnel,
} from "./RequestorRequisitionFunnel";

import {
  getRequestorSummary,
  type ApprovalStage,
  type RequestorRequisition,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

interface RequestorRequisitionOverviewProps {
  sectionName: string;
  requests: RequestorRequisition[];
}

const APPROVAL_STAGES: ApprovalStage[] = [
  "Section Head",
  "Dept. Head",
  "HR",
  "Finance",
];

export function RequestorRequisitionOverview({
  sectionName,
  requests,
}: RequestorRequisitionOverviewProps) {
  const { can } = usePermission();
  const summary = getRequestorSummary(requests);

  // REQUISITION STATUSES

  const statuses = [
    {
      label: "Draft",
      value: summary.draft,
      color: "#94a3b8",
    },
    {
      label: "Pending",
      value: summary.pending,
      color: "#d6a34d",
    },
    {
      label: "Approved",
      value: summary.approved,
      color: "#438b72",
    },
    {
      label: "Rejected",
      value: summary.rejected,
      color: "#c66c6c",
    },
    {
      label: "Sent Back",
      value: summary.returned,
      color: "#7882a5",
    },
  ];

  // APPROVAL PIPELINE

  const approvalPipeline = APPROVAL_STAGES.map(
    (stage) => ({
      label: stage,
      value: requests.filter(
        (request) =>
          request.status === "Pending" &&
          request.stage === stage,
      ).length,
    }),
  );

  return (
    <Card
      padding="sm"
      className="gap-4 rounded-lg border-border/70 shadow-none"
    >
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Requisition Overview
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {sectionName}
          </p>
        </div>

        {can("REQUISITION_CREATE") && <Button
          asChild
          size="sm"
          className="gap-1.5 rounded-md bg-[#282c52] text-white transition-colors duration-150 hover:bg-[#383d68]"
        >
          <Link href="/app/requests/new">
            <Plus className="size-3.5" />
            New Requisition
          </Link>
        </Button>}
      </div>

      {/* FUNNEL CHART */}

      <div className="min-w-0 border-t border-border/60 pt-3">
        <RequestorRequisitionFunnel
          statuses={statuses}
        />
      </div>

      {/* APPROVAL PIPELINE */}

      <div className="border-t border-border/70 pt-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="shrink-0 lg:w-28">
            <p className="text-xs font-semibold">
              Pending at
            </p>

            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Approval stage
            </p>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-y-3 sm:grid-cols-4">
            {approvalPipeline.map((stage, index) => (
              <div
                key={stage.label}
                className={`
                  flex items-center gap-3 px-3
                  ${
                    index % 2 !== 0
                      ? "border-l border-border/70"
                      : ""
                  }
                  ${
                    index === 2
                      ? "sm:border-l sm:border-border/70"
                      : ""
                  }
                `}
              >
                <span className="text-xl font-semibold tracking-tight tabular-nums">
                  {stage.value}
                </span>

                <span className="text-xs text-muted-foreground">
                  {stage.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}