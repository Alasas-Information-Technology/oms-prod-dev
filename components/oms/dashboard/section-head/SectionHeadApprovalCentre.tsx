"use client";

import Link from "next/link";

import {
  ClipboardList,
  ClipboardCheck,
  Clock,
  MessageSquare,
  ArrowRight,
  ChevronRight,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface SectionHeadApprovalCentreProps {
  pendingRequisitions: number;
  pendingWork: number;
  attendanceCorrections: number;
  moreInquiry: number;
}

export function SectionHeadApprovalCentre({
  pendingRequisitions,
  pendingWork,
  attendanceCorrections,
  moreInquiry,
}: SectionHeadApprovalCentreProps) {
  const approvals = [
    {
      title: "Requisitions",
      description: "New manpower requests",
      value: pendingRequisitions,
      icon: ClipboardList,
      href: "/app/requests",
      valueColor: "text-foreground",
    },
    {
      title: "Daily Work",
      description: "Review work and working hours",
      value: pendingWork,
      icon: ClipboardCheck,
      href: "/app/work-reports",
      valueColor:
        pendingWork > 0
          ? "text-amber-700 dark:text-amber-400"
          : "text-foreground",
    },
    {
      title: "Attendance Corrections",
      description: "Review employee timing requests",
      value: attendanceCorrections,
      icon: Clock,
      href: null,
      valueColor: "text-foreground",
    },
    {
      title: "More Inquiry",
      description: "Awaiting employee response",
      value: moreInquiry,
      icon: MessageSquare,
      href: "/app/work-reports",
      valueColor: "text-foreground",
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className="h-full min-w-0 gap-3 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Approval Centre
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Manage outstanding decisions
          </p>
        </div>

        <Button
          asChild
          size="sm"
          className="gap-1.5 rounded-md bg-secondary text-white hover:bg-secondary/90"
        >
          <Link href="/app/work-reports">
            Open Approvals

            <ArrowRight className="size-3.5" />
          </Link>
        </Button>

      </div>

      {/* APPROVAL CATEGORIES */}

      <div className="divide-y divide-border/70 border-t border-border/70">

        {approvals.map((approval) => {
          const Icon = approval.icon;

          const content = (
            <>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/50 text-muted-foreground">
                <Icon
                  className="size-4"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0 flex-1">

                <p className="text-xs font-medium text-foreground sm:text-sm">
                  {approval.title}
                </p>

                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {approval.description}
                </p>

              </div>

              <span
                className={`min-w-6 shrink-0 text-right text-xl font-semibold tabular-nums ${approval.valueColor}`}
              >
                {approval.value}
              </span>

              {approval.href && (
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              )}
            </>
          );

          const rowClassName =
            "group flex min-h-[56px] items-center gap-3 rounded-md px-1 py-2.5";

          return approval.href ? (
            <Link
              key={approval.title}
              href={approval.href}
              className={`${rowClassName} transition-colors duration-150 hover:bg-muted/30`}
            >
              {content}
            </Link>
          ) : (
            <div
              key={approval.title}
              className={rowClassName}
            >
              {content}
            </div>
          );
        })}

      </div>

    </Card>
  );
}