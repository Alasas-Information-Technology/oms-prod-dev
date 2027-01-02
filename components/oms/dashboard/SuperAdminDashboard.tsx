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
      <section aria-label="Organisation administration overview" className="px-4 sm:px-6">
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
      <section aria-label="Organisation administration overview" className="px-4 sm:px-6">
        <div className="min-h-[220px] animate-pulse rounded-xl bg-muted/40" aria-busy="true" />
      </section>
    );
  }

  return (
    <section
      data-dashboard-section="organisation"
      aria-label="Organisation administration overview"
      className="space-y-4 px-4 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Organisation overview</h2>
        <p className="text-xs text-muted-foreground">Whole DIEZ organisation</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PanelCard title="People" href={data.people.href}>
          <Row label="Headcount" value={data.people.headcountTotal} />
          <Row label="DIEZ staff" value={data.people.headcountInternal} />
          <Row label="Outsourced" value={data.people.headcountOutsourced} />
          <Row label="Expiring in 30 days" value={data.people.docsExpiring30d} />
        </PanelCard>

        <PanelCard title="Vendors" href={data.vendors.href}>
          <Row label="Active" value={data.vendors.active} />
          <Row label="Accredited" value={data.vendors.accredited} />
          <Row label="Documents to review" value={data.vendors.docsToReview} />
          <Row label="Documents expiring" value={data.vendors.docsExpiring} />
        </PanelCard>

        <PanelCard title="Requisitions & approvals" href={data.requisitions.href}>
          <Row label="Open requests" value={data.requisitions.open} />
          <Row label="Overdue approvals" value={data.approvals.overdue} />
        </PanelCard>

        <PanelCard title="Data collection" href={data.dataCollection.href}>
          <Row label="Open rounds" value={data.dataCollection.openRounds} />
          <Row label="Submitted" value={data.dataCollection.submitted} />
          <Row label="To review" value={data.dataCollection.toReview} />
          <Row label="Approved" value={data.dataCollection.approved} />
        </PanelCard>

        <PanelCard title="Access" href={data.access.href}>
          <Row label="Active users" value={data.access.activeUsers} />
          <Row label="Invited" value={data.access.invitedUsers} />
          <Row label="Locked" value={data.access.lockedUsers} />
        </PanelCard>

        <PanelCard title="Security" href={data.security.href}>
          <Row label="Failed logins (7d)" value={data.security.failedLogins7d} />
          <Row label="Active sessions" value={data.security.activeSessions} />
        </PanelCard>

        <PanelCard title="Setup" href={data.setup.href}>
          <Row label="Units without manager" value={data.setup.unitsWithoutManager} />
          <Row label="Users without scope" value={data.setup.usersWithoutScope} />
          <Row label="Grades without amounts" value={data.setup.gradesWithoutAmounts} />
        </PanelCard>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold">Recent admin changes</h3>
          {data.recentAdminChanges.length === 0 ? (
            <p className="text-xs text-muted-foreground">No recent changes.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {data.recentAdminChanges.slice(0, 5).map((ch, idx) => (
                <li key={idx} className="truncate">
                  <span className="font-medium">{ch.actor}</span>: {ch.eventType}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function PanelCard({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="block rounded-xl border bg-card p-4 shadow-sm transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <div className="space-y-1">{children}</div>
    </Link>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}
