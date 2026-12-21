"use client";

import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  RequestorRequisitionFunnel,
} from "../requestor/RequestorRequisitionFunnel";

import {
  getSectionHeadSummary,
  type SectionHeadRequisition,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

interface SectionHeadRequisitionOverviewProps {
  requests: SectionHeadRequisition[];
}

export function SectionHeadRequisitionOverview({
  requests,
}: SectionHeadRequisitionOverviewProps) {
  const summary = getSectionHeadSummary(
    requests,
  );

  const statuses = [
    {
      label: "My Approval",
      value: summary.myApproval,
      color: "#d6a34d",
    },
    {
      label: "In Progress",
      value: summary.inProgress,
      color: "#9ba9c1",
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
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className="min-w-0 gap-3 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-sm font-semibold tracking-tight">
            Requisition Overview
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Section manpower requests
          </p>

        </div>

        <Button
          asChild
          size="sm"
          variant="outline"
          className="gap-1.5"
        >
          <Link href="/app/requests">

            View Requisitions

            <ArrowRight className="size-3.5" />

          </Link>
        </Button>

      </div>

      {/* SHARED BKLIT FUNNEL */}

      <div className="min-w-0 border-t border-border/70 pt-2">

        <RequestorRequisitionFunnel
          statuses={statuses}
        />

      </div>

    </Card>
  );
}