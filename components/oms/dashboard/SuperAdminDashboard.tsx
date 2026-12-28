"use client";

import * as React from "react";
import Link from "next/link";
import { getAdminDashboard, type AdminDashboardData } from "@/lib/api/platform";

export function SuperAdminDashboard() {
  const [data, setData] = React.useState<AdminDashboardData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [reloadKey, setReloadKey] = React.useState(0);

  const load = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    getAdminDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load organisation overview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (error) {
    return (
      <section aria-label="Organisation overview" className="px-4 sm:px-6">
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>Could not load organisation overview: {error}</span>
          <button
            type="button"
            onClick={load}
            className="min-h-11 rounded-md border border-destructive/40 bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (loading || !data) {
    return (
      <section aria-label="Organisation overview" className="px-4 sm:px-6">
        <div className="min-h-[220px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />
      </section>
    );
  }

  const totalHeadcount = Math.max(data.people.headcountTotal, 1);
  const internalPct = Math.round((data.people.headcountInternal / totalHeadcount) * 100);

  const attentionItems = [
    { label: "Overdue approvals", value: data.approvals.overdue, href: data.approvals.href },
    { label: "Employee documents expiring (30d)", value: data.people.docsExpiring30d, href: data.people.href },
    { label: "Vendor documents to review", value: data.vendors.docsToReview, href: data.vendors.href },
    { label: "Units without a manager", value: data.setup.unitsWithoutManager, href: data.setup.href },
    { label: "Locked user accounts", value: data.access.lockedUsers, href: data.access.href },
  ].filter((item) => item.value > 0);

  return (
    <section
      data-dashboard-section="organisation"
      aria-label="Organisation overview"
      className="space-y-5 px-4 sm:px-6"
    >
      {/* Narrative header */}
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Organisation pulse
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {data.people.headcountTotal} active employees across DIEZ ·{" "}
            {data.access.activeUsers} active accounts ·{" "}
            {attentionItems.length === 0
              ? "Everything looks steady right now."
              : `${attentionItems.length} areas need your attention.`}
          </p>
        </div>
        <Link
          href={data.access.href}
          className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Manage users
        </Link>
      </header>

      {/* Needs attention bar (only rendered when something actually needs action) */}
      {attentionItems.length > 0 && (
        <div className="flex flex-wrap gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5">
          {attentionItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-500/30 bg-background px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="tabular-nums text-amber-700 dark:text-amber-300">
                {item.value}
              </span>
              <span className="text-foreground">{item.label}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Three coherent story groups (instead of 8 repetitive boxes) */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Story 1: People */}
        <Link
          href={data.people.href}
          className="block rounded-2xl border border-border bg-card p-5 transition-colors hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <h3 className="text-sm font-semibold">People & workforce</h3>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            {data.people.headcountTotal}
          </p>
          <p className="text-xs text-muted-foreground">Active employees in DIEZ</p>

          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted"
            aria-label={`${internalPct}% DIEZ staff, ${100 - internalPct}% outsourced`}
          >
            <div className="h-full bg-secondary" style={{ width: `${internalPct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{data.people.headcountInternal} DIEZ staff</span>
            <span>{data.people.headcountOutsourced} outsourced</span>
          </div>

          <dl className="mt-4 space-y-1.5 border-t border-border/70 pt-3 text-sm">
            <Row label="Joined this month" value={data.people.joinersThisMonth} />
            <Row label="Left this month" value={data.people.leaversThisMonth} />
            <Row label="Documents expiring (30d)" value={data.people.docsExpiring30d} />
          </dl>
        </Link>

        {/* Story 2: Hiring & Vendors */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Hiring, vendors & intake</h3>
          <dl className="mt-4 space-y-2.5 text-sm">
            <LinkRow label="Open requisitions" value={data.requisitions.open} href={data.requisitions.href} />
            <LinkRow label="Overdue approvals" value={data.approvals.overdue} href={data.approvals.href} />
            <LinkRow label="Active vendors" value={data.vendors.active} href={data.vendors.href} />
            <LinkRow label="Accredited vendors" value={data.vendors.accredited} href={data.vendors.href} />
            <LinkRow label="Vendor docs to review" value={data.vendors.docsToReview} href={data.vendors.href} />
            <LinkRow label="Open intake rounds" value={data.dataCollection.openRounds} href={data.dataCollection.href} />
            <LinkRow label="Intake awaiting review" value={data.dataCollection.toReview} href={data.dataCollection.href} />
          </dl>
        </div>

        {/* Story 3: Access, Security & Setup */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Access, security & setup</h3>
          <dl className="mt-4 space-y-2.5 text-sm">
            <LinkRow label="Active user accounts" value={data.access.activeUsers} href={data.access.href} />
            <LinkRow label="Invited (pending login)" value={data.access.invitedUsers} href={data.access.href} />
            <LinkRow label="Locked accounts" value={data.access.lockedUsers} href={data.access.href} />
            <LinkRow label="Failed logins (7 days)" value={data.security.failedLogins7d} href={data.security.href} />
            <LinkRow label="Active sessions" value={data.security.activeSessions} href={data.security.href} />
            <LinkRow label="Units without a manager" value={data.setup.unitsWithoutManager} href={data.setup.href} />
            <LinkRow label="Users without scope" value={data.setup.usersWithoutScope} href={data.setup.href} />
          </dl>
        </div>
      </div>

      {/* Recent administrative activity timeline */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-3 text-sm font-semibold">Recent administrative changes</h3>
        {data.recentAdminChanges.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent administrative changes recorded.</p>
        ) : (
          <ul className="divide-y divide-border/70 text-sm">
            {data.recentAdminChanges.slice(0, 6).map((ch, idx) => (
              <li key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <span className="font-medium text-foreground">{ch.actor}</span>
                  <span className="mx-1.5 text-muted-foreground">·</span>
                  <span className="text-muted-foreground">{ch.eventType.replace(/_/g, " ").toLowerCase()}</span>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {new Date(ch.createdAt).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function LinkRow({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-8 items-center justify-between rounded-md px-1.5 py-0.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums text-foreground">{value}</dd>
    </Link>
  );
}
