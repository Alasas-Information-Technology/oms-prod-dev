"use client";

import Link from "next/link";

import {
  ClipboardList,
  ClipboardCheck,
  Clock,
  MessageSquare,
  ArrowRight,
  ChevronDown,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export type SectionHeadApprovalCategory =
  | "requisitions"
  | "daily-work"
  | "attendance-corrections"
  | "more-inquiry";

interface SectionHeadApprovalCentreProps {
  pendingRequisitions: number;
  pendingWork: number;
  attendanceCorrections: number;
  moreInquiry: number;
  selectedCategory: SectionHeadApprovalCategory | null;
  onCategorySelect: (
    category: SectionHeadApprovalCategory,
  ) => void;
}

export function SectionHeadApprovalCentre({
  pendingRequisitions,
  pendingWork,
  attendanceCorrections,
  moreInquiry,
  selectedCategory,
  onCategorySelect,
}: SectionHeadApprovalCentreProps) {
  const approvals = [
    {
      key: "requisitions" as const,
      title: "Requisitions",
      description: "New manpower requests",
      value: pendingRequisitions,
      icon: ClipboardList,
      valueColor: "text-foreground",
    },
    {
      key: "daily-work" as const,
      title: "Daily Work",
      description: "Review work and working hours",
      value: pendingWork,
      icon: ClipboardCheck,
      valueColor:
        pendingWork > 0
          ? "text-amber-700 dark:text-amber-400"
          : "text-foreground",
    },
    {
      key: "attendance-corrections" as const,
      title: "Attendance Corrections",
      description: "Review employee timing requests",
      value: attendanceCorrections,
      icon: Clock,
      valueColor: "text-foreground",
    },
    {
      key: "more-inquiry" as const,
      title: "More Inquiry",
      description: "Awaiting employee response",
      value: moreInquiry,
      icon: MessageSquare,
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

          const isSelected =
            selectedCategory === approval.key;

          return (
            <button
              key={approval.key}
              type="button"
              aria-expanded={isSelected}
              aria-controls="section-head-approval-details"
              onClick={() =>
                onCategorySelect(approval.key)
              }
              className={`
                group relative flex min-h-[56px] w-full
                items-center gap-3 rounded-md px-2 py-2.5
                text-left outline-none
                transition-colors duration-200
                focus-visible:ring-2
                focus-visible:ring-ring
                ${
                  isSelected
                    ? "bg-slate-100 dark:bg-slate-800/70"
                    : "hover:bg-muted/40"
                }
              `}
            >

              {/* SELECTED INDICATOR */}

              <span
                aria-hidden="true"
                className={`
                  absolute bottom-2 left-0 top-2
                  w-[3px] rounded-full bg-[#252d55]
                  transition-opacity duration-200
                  dark:bg-slate-300
                  ${
                    isSelected
                      ? "opacity-100"
                      : "opacity-0"
                  }
                `}
              />

              {/* ICON */}

              <div
                className={`
                  flex size-9 shrink-0 items-center
                  justify-center rounded-lg
                  transition-colors duration-200
                  ${
                    isSelected
                      ? "bg-[#252d55] text-white"
                      : "bg-muted/50 text-muted-foreground"
                  }
                `}
              >
                <Icon
                  className="size-4"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              {/* DESCRIPTION */}

              <div className="min-w-0 flex-1">

                <p className="text-xs font-medium text-foreground sm:text-sm">
                  {approval.title}
                </p>

                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {approval.description}
                </p>

              </div>

              {/* COUNT */}

              <span
                className={`min-w-6 shrink-0 text-right text-xl font-semibold tabular-nums ${approval.valueColor}`}
              >
                {approval.value}
              </span>

              {/* EXPAND INDICATOR */}

              <ChevronDown
                className={`
                  size-4 shrink-0 text-muted-foreground
                  transition-transform duration-200
                  ${isSelected ? "rotate-180" : ""}
                `}
              />

            </button>
          );
        })}

      </div>

    </Card>
  );
}