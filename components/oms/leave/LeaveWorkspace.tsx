
"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import {
  CalendarDays,
  ClipboardCheck,
  Settings2,
  CalendarPlus,
  Clock3,
  Wallet,
  ShieldCheck,
  FileClock,
  ArrowRight,
} from "lucide-react";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

// =============================================
// TYPES
// =============================================

interface InfoCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  description: string;
}

// =============================================
// SUMMARY CARD
// =============================================

function InfoCard({
  icon,
  label,
  value,
  description,
}: InfoCardProps) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-5 shadow-sm">
      <div className="flex size-12 items-center justify-center rounded-xl bg-slate-100 text-[#252d55]">
        {icon}
      </div>

      <p className="mt-4 text-sm font-medium text-muted-foreground">
        {label}
      </p>

      <p className="mt-2 text-2xl font-semibold text-[#252d55]">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

// =============================================
// LEAVE MAIN WORKSPACE
// =============================================

export function LeaveWorkspace() {
  return (
    <div className="min-h-full bg-[#fafafa] pb-12">
      {/* BREADCRUMBS */}

      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Leave",
            isCurrent: true,
          },
        ]}
      />

      <main className="mx-auto w-full max-w-[1600px] space-y-6 px-5 py-6">
        {/* ===================================== */}
        {/* PAGE HEADER */}
        {/* ===================================== */}

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold text-[#252d55]">
              <CalendarDays className="size-7" />
              Leave Management
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              View leave balances, manage applications,
              and track leave requests.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {/* LEAVE APPROVAL */}

            <Link
              href="/app/leave/approvals"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ClipboardCheck className="size-4" />
              Leave Approval
            </Link>

            {/* LEAVE SETUP */}

            <Link
              href="/app/leave/setup"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Settings2 className="size-4" />
              Leave Setup
            </Link>

            {/* APPLY FOR LEAVE */}

            <button
              type="button"
              disabled
              title="Leave Request API integration is pending"
              className="inline-flex h-10 cursor-not-allowed items-center gap-2 rounded-lg bg-[#252d55] px-4 text-sm font-semibold text-white opacity-50"
            >
              <CalendarPlus className="size-4" />
              Apply for Leave
            </button>
          </div>
        </header>

        {/* ===================================== */}
        {/* SUMMARY CARDS */}
        {/* ===================================== */}

        <section className="grid gap-4 md:grid-cols-3">
          <InfoCard
            icon={
              <Wallet className="size-6" />
            }
            label="Available Balance"
            value="—"
            description="Employee leave balance integration pending."
          />

          <InfoCard
            icon={
              <Clock3 className="size-6" />
            }
            label="Pending Applications"
            value="—"
            description="Leave Request API integration pending."
          />

          <InfoCard
            icon={
              <ShieldCheck className="size-6" />
            }
            label="Approved Leave"
            value="—"
            description="Approved leave records will appear after API integration."
          />
        </section>

        {/* ===================================== */}
        {/* LEAVE BALANCE SECTION */}
        {/* ===================================== */}

        <section className="rounded-xl border border-border/70 bg-card p-6 shadow-sm">
          <div className="border-b border-border/60 pb-4">
            <h2 className="text-lg font-semibold text-[#252d55]">
              My Leave Balances
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              View your available leave entitlement
              for each applicable leave type.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Wallet className="size-10 text-slate-400" />

            <h3 className="mt-4 text-base font-semibold text-[#252d55]">
              Leave Balances
            </h3>

            <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
              Employee leave balances will be displayed
              here after the Leave Main APIs are connected
              to employee enrollments and the balance ledger.
            </p>
          </div>
        </section>

        {/* ===================================== */}
        {/* REQUEST HISTORY AND APPROVAL */}
        {/* ===================================== */}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* MY LEAVE REQUESTS */}

          <section className="rounded-xl border border-border/70 bg-card p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-border/60 pb-4">
              <div className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-[#252d55]">
                <FileClock className="size-5" />
              </div>

              <div>
                <h2 className="font-semibold text-[#252d55]">
                  My Leave Requests
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  Track applications and their status.
                </p>
              </div>
            </div>

            <div className="flex min-h-[210px] flex-col items-center justify-center text-center">
              <FileClock className="size-9 text-slate-400" />

              <h3 className="mt-3 text-sm font-semibold">
                Request History
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Submitted, approved, rejected, and
                withdrawn applications will appear here
                after API integration.
              </p>
            </div>
          </section>

          {/* LEAVE APPROVAL */}

          <section className="rounded-xl border border-border/70 bg-card p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-border/60 pb-4">
              <div className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-[#252d55]">
                <ClipboardCheck className="size-5" />
              </div>

              <div>
                <h2 className="font-semibold text-[#252d55]">
                  Leave Approval
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  Review and manage employee leave requests.
                </p>
              </div>
            </div>

            <div className="flex min-h-[210px] flex-col items-center justify-center text-center">
              <ClipboardCheck className="size-9 text-slate-400" />

              <h3 className="mt-3 text-sm font-semibold">
                Approval Workspace
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                A separate Leave Approval screen is
                available. Its API integration will be
                completed in the approval phase.
              </p>

              <Link
                href="/app/leave/approvals"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#252d55] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1b2143]"
              >
                Open Leave Approval
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </section>
        </div>

        {/* ===================================== */}
        {/* LEAVE SETUP LINK */}
        {/* ===================================== */}

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/70 bg-card p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#252d55]">
              <Settings2 className="size-5" />
            </div>

            <div>
              <h2 className="font-semibold text-[#252d55]">
                Leave Setup
              </h2>

              <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
                Configure Leave Types, Leave Plans,
                eligibility rules, work schedules,
                and holiday calendars.
              </p>
            </div>
          </div>

          <Link
            href="/app/leave/setup"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
          >
            Open Leave Setup
            <ArrowRight className="size-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
