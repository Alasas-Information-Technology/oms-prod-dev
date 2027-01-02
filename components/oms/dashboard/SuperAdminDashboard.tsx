"use client";

import * as React from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAdminDashboard, type AdminDashboardData } from "@/lib/api/platform";

interface SuperAdminDashboardProps {
  /** When false (e.g. Platform Owner view), attention KPIs live inside PlatformDashboard instead. */
  showAttentionBar?: boolean;
  /** When false, Recent administrative changes is rendered lower on the page via RecentAdminChangesCard. */
  showRecentChanges?: boolean;
}

const CARD_TRANSITION = { duration: 0.32, ease: [0.16, 1, 0.3, 1] as const };

export function RecentAdminChangesCard() {
  const [changes, setChanges] = React.useState<AdminDashboardData["recentAdminChanges"] | null>(null);

  React.useEffect(() => {
    let active = true;
    getAdminDashboard()
      .then((res) => {
        if (active) setChanges(res.recentAdminChanges);
      })
      .catch(() => {
        if (active) setChanges([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (changes === null) return null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...CARD_TRANSITION, delay: 0.28 }}
          className="rounded-2xl border border-border bg-card p-5"
        >
          <h3 className="mb-2.5 text-sm font-semibold text-foreground">
            Recent administrative changes
          </h3>
          <RecentAdminChangesList changes={changes} />
        </motion.div>
      </div>
    </MotionConfig>
  );
}

function RecentAdminChangesList({
  changes,
}: {
  changes: AdminDashboardData["recentAdminChanges"];
}) {
  if (changes.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        No recent administrative changes recorded.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/70 text-xs">
      {changes.slice(0, 6).map((ch, idx) => (
        <li key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
          <div className="min-w-0">
            <span className="font-medium text-foreground">{ch.actor}</span>
            <span className="mx-1.5 text-muted-foreground">·</span>
            <span className="text-text-secondary">
              {ch.eventType.replace(/_/g, " ").toLowerCase()}
            </span>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {new Date(ch.createdAt).toLocaleString("en-GB", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Dubai",
            })}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SuperAdminDashboard({
  showAttentionBar = true,
  showRecentChanges = true,
}: SuperAdminDashboardProps) {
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm text-danger"
        >
          <span>Could not load organisation overview: {error}</span>
          <button
            type="button"
            onClick={load}
            className="min-h-11 rounded-md border border-danger/35 bg-background px-4 text-sm font-medium text-foreground hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (loading || !data) {
    return (
      <section aria-label="Organisation overview" className="space-y-4 px-4 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[290px] animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
        <div className="h-[88px] animate-pulse rounded-2xl border border-border bg-muted/40" />
      </section>
    );
  }

  const headcountData = [
    { name: "DIEZ staff", value: data.people.headcountInternal, color: "var(--secondary)" },
    { name: "Outsourced", value: data.people.headcountOutsourced, color: "var(--primary)" },
  ];
  const hasHeadcount = data.people.headcountTotal > 0;
  const peopleBarData = [
    {
      name: "Workforce",
      internal: data.people.headcountInternal,
      outsourced: data.people.headcountOutsourced,
    },
  ];

  const funnelData = [
    { label: "Requisitions", value: data.requisitions.open, color: "var(--secondary)" },
    { label: "Vendors", value: data.vendors.active, color: "var(--primary)" },
    { label: "Intake rounds", value: data.dataCollection.openRounds, color: "var(--accent)" },
  ];
  const funnelMax = Math.max(...funnelData.map((d) => d.value), 1);

  const totalAccounts = data.access.activeUsers + data.access.invitedUsers;
  const activePct = totalAccounts > 0 ? ((data.access.activeUsers / totalAccounts) * 100).toFixed(1) : "0.0";
  const accountBarData = [
    {
      name: "Accounts",
      active: data.access.activeUsers,
      invited: data.access.invitedUsers,
    },
  ];

  const attentionItems = [
    { label: "Overdue approvals", value: data.approvals.overdue, href: data.approvals.href },
    { label: "Employee documents expiring (30d)", value: data.people.docsExpiring30d, href: data.people.href },
    { label: "Vendor documents to review", value: data.vendors.docsToReview, href: data.vendors.href },
    { label: "Units without a manager", value: data.setup.unitsWithoutManager, href: data.setup.href },
    { label: "Locked user accounts", value: data.access.lockedUsers, href: data.access.href },
  ].filter((item) => item.value > 0);

  return (
    <MotionConfig reducedMotion="user">
      <section
        data-dashboard-section="organisation"
        aria-label="Organisation overview"
        className="space-y-5 px-4 sm:px-6"
      >
        {showAttentionBar && attentionItems.length > 0 && (
          <div className="flex flex-wrap gap-2.5 rounded-xl border border-warning/35 bg-warning/10 p-3.5">
            {attentionItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-warning/30 bg-background px-3 text-sm font-medium hover:bg-warning/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="font-semibold tabular-nums text-[#9A4300] dark:text-warning">
                  {item.value}
                </span>
                <span className="text-foreground">{item.label}</span>
              </Link>
            ))}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Card 1: People */}
          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...CARD_TRANSITION, delay: 0 }}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/45"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={data.people.href}
                  className="text-sm font-semibold text-foreground hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:text-primary"
                >
                  People
                </Link>
                {data.people.joinersThisMonth > 0 && (
                  <span className="rounded-full bg-success/12 px-2 py-0.5 text-[11px] font-medium text-success tabular-nums">
                    +{data.people.joinersThisMonth} mo
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-4">
                <p className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {data.people.headcountTotal}
                </p>
                {hasHeadcount && (
                  <div className="size-11 shrink-0" aria-label="DIEZ staff versus outsourced ratio">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={headcountData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={13}
                          outerRadius={20}
                          strokeWidth={0}
                          startAngle={90}
                          endAngle={-270}
                        >
                          {headcountData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const row = payload[0].payload as { name: string; value: number };
                            return (
                              <div className="rounded-lg border border-border bg-popover px-2 py-1 text-xs text-popover-foreground tabular-nums">
                                {row.name}: {row.value}
                              </div>
                            );
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="mt-3 h-4 w-full" aria-label="Workforce composition bar">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={peopleBarData}
                    layout="vertical"
                    margin={{ top: 2, right: 0, left: 0, bottom: 2 }}
                    barSize={8}
                  >
                    <XAxis type="number" hide domain={[0, Math.max(data.people.headcountTotal, 1)]} />
                    <YAxis type="category" dataKey="name" hide />
                    <Bar dataKey="internal" stackId="a" fill="var(--secondary)" radius={[4, 0, 0, 4]} />
                    <Bar dataKey="outsourced" stackId="a" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 flex items-center justify-between text-xs text-text-secondary tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-secondary" />
                  {data.people.headcountInternal} DIEZ staff
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" />
                  {data.people.headcountOutsourced} outsourced
                </span>
              </div>
            </div>

            <dl className="mt-5 space-y-2 border-t border-border/70 pt-3.5 text-xs">
              <Row label="Joined this month" value={data.people.joinersThisMonth} />
              <Row label="Left this month" value={data.people.leaversThisMonth} />
              <Row label="Documents expiring (30d)" value={data.people.docsExpiring30d} />
            </dl>
          </motion.article>

          {/* Card 2: Hiring, vendors & intake */}
          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...CARD_TRANSITION, delay: 0.06 }}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/45"
          >
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Hiring, vendors &amp; intake
              </h3>

              <div className="mt-3 rounded-lg border border-border/70 bg-muted/40 p-3">
                <div className="h-[78px] w-full" aria-label="Hiring, vendors, and intake volume comparison">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={funnelData}
                      layout="vertical"
                      margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
                      barSize={8}
                    >
                      <XAxis type="number" hide domain={[0, funnelMax]} />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={82}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--primary-tint)", opacity: 0.55 }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0].payload as { label: string; value: number };
                          return (
                            <div className="rounded-lg border border-border bg-popover px-2.5 py-1 text-xs text-popover-foreground tabular-nums">
                              {item.label}: {item.value}
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="value" radius={[4, 4, 4, 4]}>
                        {funnelData.map((entry) => (
                          <Cell key={entry.label} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <dl className="mt-3 space-y-0.5 border-t border-border/70 pt-2.5 text-xs">
              <LinkRow label="Open requisitions" value={data.requisitions.open} href={data.requisitions.href} />
              <LinkRow label="Active vendors" value={data.vendors.active} href={data.vendors.href} />
              <LinkRow label="Accredited vendors" value={data.vendors.accredited} href={data.vendors.href} />
              <LinkRow label="Open intake rounds" value={data.dataCollection.openRounds} href={data.dataCollection.href} />
              <LinkRow label="Intake awaiting review" value={data.dataCollection.toReview} href={data.dataCollection.href} />
              <LinkRow label="Intake approved" value={data.dataCollection.approved} href={data.dataCollection.href} />
            </dl>
          </motion.article>

          {/* Card 3: Access, security & setup */}
          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...CARD_TRANSITION, delay: 0.12 }}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/45"
          >
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Access, security &amp; setup
              </h3>

              <div className="mt-3 rounded-lg border border-border/70 bg-muted/40 p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-text-secondary">Account activation</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {activePct}% active
                  </span>
                </div>

                <div className="mt-2 h-4 w-full" aria-label="Active versus invited accounts bar">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={accountBarData}
                      layout="vertical"
                      margin={{ top: 2, right: 0, left: 0, bottom: 2 }}
                      barSize={8}
                    >
                      <XAxis type="number" hide domain={[0, Math.max(totalAccounts, 1)]} />
                      <YAxis type="category" dataKey="name" hide />
                      <Bar dataKey="active" stackId="acct" fill="var(--primary)" radius={[4, 0, 0, 4]} />
                      <Bar dataKey="invited" stackId="acct" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-text-secondary tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-primary" />
                    {data.access.activeUsers} active
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-accent" />
                    {data.access.invitedUsers} pending
                  </span>
                </div>
              </div>
            </div>

            <dl className="mt-3 space-y-0.5 border-t border-border/70 pt-2.5 text-xs">
              <LinkRow label="Active user accounts" value={data.access.activeUsers} href={data.access.href} />
              <LinkRow label="Invited (pending login)" value={data.access.invitedUsers} href={data.access.href} />
              <LinkRow label="Failed logins (7 days)" value={data.security.failedLogins7d} href={data.security.href} />
              <LinkRow label="Active sessions" value={data.security.activeSessions} href={data.security.href} />
              <LinkRow label="Users without scope" value={data.setup.usersWithoutScope} href={data.setup.href} />
              <LinkRow label="Grades without amounts" value={data.setup.gradesWithoutAmounts} href={data.setup.href} />
            </dl>
          </motion.article>
        </div>

        {/* Recent administrative changes */}
        {showRecentChanges && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...CARD_TRANSITION, delay: 0.16 }}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <h3 className="mb-2.5 text-sm font-semibold text-foreground">
              Recent administrative changes
            </h3>
            <RecentAdminChangesList changes={data.recentAdminChanges} />
          </motion.div>
        )}
      </section>
    </MotionConfig>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

function LinkRow({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-8 items-center justify-between rounded-md px-1.5 py-1 transition-colors hover:bg-primary-tint/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <dt className="text-text-secondary">{label}</dt>
      <dd className="font-semibold tabular-nums text-foreground">{value}</dd>
    </Link>
  );
}
