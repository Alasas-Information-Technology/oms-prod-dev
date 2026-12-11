"use client";

import Link from "next/link";

import {
  ClipboardList,
  ClipboardCheck,
  Clock,
  MessageSquare,
  ArrowRight,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  DashboardListRow,
} from "@/components/oms/dashboard/DashboardListRow";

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
      description: "Awaiting your approval",
      value: pendingRequisitions,
      icon: ClipboardList,
      iconColor: "text-amber-600",
      iconBg: "bg-amber-50 dark:bg-amber-500/15",
      valueColor: "text-amber-600",
    },
    {
      title: "Daily Work",
      description: "Employee work submissions",
      value: pendingWork,
      icon: ClipboardCheck,
      iconColor: "text-red-600",
      iconBg: "bg-red-50 dark:bg-red-500/15",
      valueColor: "text-red-600",
    },
    {
      title: "Attendance Corrections",
      description: "Employee timing corrections",
      value: attendanceCorrections,
      icon: Clock,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50 dark:bg-blue-500/15",
      valueColor: "text-blue-600",
    },
    {
      title: "More Inquiry Follow-ups",
      description: "Awaiting employee amendments",
      value: moreInquiry,
      icon: MessageSquare,
      iconColor: "text-indigo-600",
      iconBg: "bg-indigo-50 dark:bg-indigo-500/15",
      valueColor: "text-indigo-600",
    },
  ];

  return (
    <WidgetShell
      title="Approval Centre"
      minHeight={0}
      className="h-full gap-2 rounded-xl"
    >
      <div className="flex h-full flex-col gap-3">

        {/* APPROVAL LIST */}

        <div className="flex flex-col gap-1.5">
          {approvals.map((approval) => (
            <DashboardListRow
              key={approval.title}
              icon={approval.icon}
              iconColor={approval.iconColor}
              iconBg={approval.iconBg}
              className="min-h-12"
              title={
                <span className="text-xs font-medium">
                  {approval.title}
                </span>
              }
              subtitle={
                <span className="text-[11px]">
                  {approval.description}
                </span>
              }
              trailing={
                <span
                  className={`text-lg font-semibold tabular-nums ${approval.valueColor}`}
                >
                  {approval.value}
                </span>
              }
            />
          ))}
        </div>

        {/* OPEN APPROVALS */}

        <div className="mt-auto border-t border-border/60 pt-3">
          <Button
            asChild
            size="sm"
            className="w-full bg-[#282c52] text-white hover:bg-[#363b65]"
          >
            <Link href="/app/work-reports">
              Open Approvals

              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>

      </div>
    </WidgetShell>
  );
}