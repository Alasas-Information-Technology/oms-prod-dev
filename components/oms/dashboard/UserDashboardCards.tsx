
"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

// =====================================================
// SAMPLE DATA
// =====================================================

// Demo data only. Not connected to backend APIs.

const DEMO_REQUISITIONS = [
  {
    label: "Draft",
    count: 2,
    color: "text-slate-600",
  },
  {
    label: "In Progress",
    count: 4,
    color: "text-blue-600",
  },
  {
    label: "Approved",
    count: 1,
    color: "text-emerald-600",
  },
];

interface LeaveBalancePreview {
  id: string;
  name: string;
  balance: number | null;
  unit: "days" | "hours";
  approvalOnly?: boolean;
}

const DEMO_LEAVE_BALANCES: LeaveBalancePreview[] = [
  {
    id: "annual",
    name: "Annual Leave",
    balance: 18.5,
    unit: "days",
  },
  {
    id: "sick",
    name: "Sick Leave",
    balance: 7,
    unit: "days",
  },
  {
    id: "compensatory",
    name: "Compensatory Leave",
    balance: 4,
    unit: "hours",
  },
  {
    id: "compassionate",
    name: "Compassionate Leave",
    balance: null,
    unit: "days",
    approvalOnly: true,
  },
];

// =====================================================
// REUSABLE HEADER
// =====================================================

function CardHeader({
  title,
  icon,
}: {
  title: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[18px] font-medium tracking-tight text-[#20283d] dark:text-foreground">
        {title}
      </h2>

      <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#e1e3e8] dark:border-border bg-white text-[#26344e] dark:text-foreground">
        {icon}
      </div>
    </div>
  );
}

// =====================================================
// REUSABLE CARD LINK
// =====================================================

function CardLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-8 items-center gap-2 self-start rounded-lg border border-[#e1e4e9] dark:border-border bg-white px-3 text-xs font-medium text-[#25334d] dark:text-foreground shadow-sm transition-colors hover:bg-slate-50"
    >
      {label}
      <ArrowRight className="size-3.5" />
    </Link>
  );
}

// =====================================================
// COMPACT LEAVE BALANCE TILE
// =====================================================

function LeaveBalanceTile({
  leave,
}: {
  leave: LeaveBalancePreview;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-[#edf0f4] dark:border-border bg-[#f8fafc] dark:bg-muted/50 px-3 py-2.5">
      <p
        className="truncate text-[11px] font-normal text-slate-500"
        title={leave.name}
      >
        {leave.name}
      </p>

      {leave.approvalOnly ? (
        <p className="mt-1 text-[12px] font-medium text-amber-700">
          Approval only
        </p>
      ) : (
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-[19px] font-medium leading-none text-[#17254a] dark:text-foreground">
            {leave.balance}
          </span>

          <span className="text-[11px] text-slate-500">
            {leave.unit}
          </span>
        </div>
      )}
    </div>
  );
}

// =====================================================
// MY LEAVE BALANCES
// =====================================================

function MyLeaveBalancesCard() {
  return (
    <article className="w-full rounded-[16px] border border-[#e2e4e8] dark:border-border bg-white px-5 py-4">
      <CardHeader
        title="My Leave Balances"
        icon={
          <CalendarDays
            className="size-5"
            strokeWidth={1.7}
          />
        }
      />

      {/* LEAVE TYPES IN 2 X 2 GRID */}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {DEMO_LEAVE_BALANCES.map((leave) => (
          <LeaveBalanceTile
            key={leave.id}
            leave={leave}
          />
        ))}
      </div>

      {/* ACTION */}

      <div className="mt-3 flex justify-end">
        <CardLink
          href="/app/leave"
          label="View All Leave"
        />
      </div>
    </article>
  );
}

// =====================================================
// MY REQUISITIONS
// =====================================================

function MyRequisitionsCard() {
  const total = DEMO_REQUISITIONS.reduce(
    (sum, item) => sum + item.count,
    0
  );

  return (
    <article className="w-full rounded-[16px] border border-[#e2e4e8] dark:border-border bg-white px-5 py-4">
      <CardHeader
        title="My Requisitions"
        icon={
          <ClipboardList
            className="size-5"
            strokeWidth={1.7}
          />
        }
      />

      <p className="mt-1 text-xs text-slate-500">
        {total} total requisitions
      </p>

      {/* STATUS BREAKDOWN */}

      <div className="mt-3 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
        {DEMO_REQUISITIONS.map((item) => (
          <div key={item.label} className="min-w-0">
            <p
              className={`text-[21px] font-medium leading-none ${item.color}`}
            >
              {item.count}
            </p>

            <p className="mt-1.5 text-[11px] text-slate-500">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {/* ACTION */}

      <div className="mt-3 flex justify-end">
        <CardLink
          href="/app/requests?view=mine"
          label="View Requisitions"
        />
      </div>
    </article>
  );
}

// =====================================================
// USER DASHBOARD CARDS
// =====================================================

export function UserDashboardCards() {
  return (
    <section
      aria-label="User dashboard summaries"
      className="flex w-full flex-col items-start"
    >
      {/* COMPACT LEFT COLUMN */}

      <div className="flex w-full max-w-[460px] flex-col gap-3">
        {/* LEAVE FIRST — VISIBLE WITHOUT SCROLLING DOWN */}

        <MyLeaveBalancesCard />

        {/* REQUISITIONS SECOND */}

        <MyRequisitionsCard />
      </div>
    </section>
  );
}
