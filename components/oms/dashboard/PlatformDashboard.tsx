"use client";

import * as React from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import { ArrowRight, RefreshCw, X } from "lucide-react";
import {
  getAdminDashboard,
  getPlatformDashboard,
  runPlatformJob,
  updatePlatformSetting,
  type AdminDashboardData,
  type PlatformDashboardData,
  type PlatformJob,
  type PlatformSettingItem,
} from "@/lib/api/platform";

const CARD_TRANSITION = { duration: 0.32, ease: [0.16, 1, 0.3, 1] as const };

type PendingAction =
  | { kind: "job"; job: PlatformJob }
  | { kind: "switch"; setting: PlatformSettingItem; nextValue: boolean };

export function PlatformStatusBar() {
  const [data, setData] = React.useState<PlatformDashboardData | null>(null);

  React.useEffect(() => {
    let active = true;
    getPlatformDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        // Non-blocking strip; PlatformDashboard surfaces fetch errors with retry.
      });
    return () => {
      active = false;
    };
  }, []);

  if (!data) return null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-4 sm:px-6">
        <motion.div
          role="region"
          aria-label="Platform runtime status"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...CARD_TRANSITION, delay: 0.04 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-neutral-950 px-5 py-3 text-xs text-neutral-300"
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary" />
              <strong className="font-semibold text-white">Mode:</strong>{" "}
              {data.environment.nodeEnv}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-success" />
              <strong className="font-semibold text-white">Storage:</strong>{" "}
              {data.environment.storageProvider}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span
                className={`size-1.5 rounded-full ${
                  data.integrity.identityDrift > 0 ? "bg-warning" : "bg-success"
                }`}
              />
              <strong className="font-semibold text-white">
                Identity drift:
              </strong>{" "}
              {data.integrity.identityDrift}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span
                className={`size-1.5 rounded-full ${
                  data.integrity.rolesWithNoHolders > 0
                    ? "bg-warning"
                    : "bg-success"
                }`}
              />
              <strong className="font-semibold text-white">
                Roles without holders:
              </strong>{" "}
              {data.integrity.rolesWithNoHolders}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span
                className={`size-1.5 rounded-full ${
                  data.errors.last24h5xx > 0 ? "bg-danger" : "bg-success"
                }`}
              />
              <strong className="font-semibold text-white">
                5xx (24h):
              </strong>{" "}
              {data.errors.last24h5xx}
            </span>
          </div>

          {data.environment.testRoutesEnabled && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/15 px-2.5 py-0.5 text-[11px] font-medium text-[#ffbf69]">
              <span className="size-1.5 rounded-full bg-warning" />
              Test routes enabled (dev only)
            </span>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}

export function PlatformDashboard() {
  const [data, setData] = React.useState<PlatformDashboardData | null>(null);
  const [adminData, setAdminData] = React.useState<AdminDashboardData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [pinging, setPinging] = React.useState(false);
  const [reloadKey, setReloadKey] = React.useState(0);

  const [pending, setPending] = React.useState<PendingAction | null>(null);
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [toast, setToast] = React.useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const load = React.useCallback((asPing = false) => {
    if (asPing) setPinging(true);
    else setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([getPlatformDashboard(), getAdminDashboard().catch(() => null)])
      .then(([platformRes, adminRes]) => {
        if (!active) return;
        setData(platformRes);
        if (adminRes) setAdminData(adminRes);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load platform dashboard.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setPinging(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  React.useEffect(() => {
    if (!pending) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        setPending(null);
        setReason("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pending, submitting]);

  const confirmAction = async () => {
    if (!pending || reason.trim().length < 3 || submitting) return;
    setSubmitting(true);
    setToast(null);
    try {
      if (pending.kind === "job") {
        const res = await runPlatformJob(pending.job.name, reason.trim());
        setToast({
          tone: "ok",
          text: `Ran "${pending.job.label}" (${res.result === "OK" ? "Succeeded" : res.result}, ${res.durationMs} ms).`,
        });
      } else {
        await updatePlatformSetting({
          key: pending.setting.key,
          value: pending.nextValue,
          revision: pending.setting.revision,
          reason: reason.trim(),
        });
        setToast({
          tone: "ok",
          text: `${pending.setting.label} turned ${pending.nextValue ? "on" : "off"}.`,
        });
      }
      setPending(null);
      setReason("");
      load(true);
    } catch (err) {
      setToast({
        tone: "err",
        text: err instanceof Error ? err.message : "Action failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <section aria-label="Platform operations" className="px-4 sm:px-6">
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/35 bg-danger/10 p-4 text-sm text-danger"
        >
          <span>Could not load platform operations: {error}</span>
          <button
            type="button"
            onClick={() => load(false)}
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
      <section aria-label="Platform operations" className="space-y-5 px-4 sm:px-6">
        <div className="h-[190px] animate-pulse rounded-2xl border border-border bg-muted/40" aria-busy="true" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="h-[340px] animate-pulse rounded-2xl border border-border bg-muted/40 lg:col-span-4" />
          <div className="h-[340px] animate-pulse rounded-2xl border border-border bg-muted/40 lg:col-span-8" />
        </div>
      </section>
    );
  }

  const healthyCount = data.health.filter((h) => h.status === "UP").length;
  const issueCount =
    data.queues.approvalOverdue +
    data.queues.stagingWaiting +
    data.queues.notificationFailures +
    data.queues.kscrOutboxPending +
    data.securitySignals.lockedAccounts +
    data.errors.last24h5xx;

  const overdueApprovals = adminData?.approvals.overdue ?? data.queues.approvalOverdue;
  const overdueHref = adminData?.approvals.href ?? "/app/platform/diagnostics";
  const unitsWithoutManager = adminData?.setup.unitsWithoutManager ?? data.integrity.unitsWithoutManager;
  const unitsHref = adminData?.setup.href ?? "/app/platform/diagnostics";

  return (
    <MotionConfig reducedMotion="user">
      <section
        data-dashboard-section="platform"
        aria-label="Platform operations"
        className="space-y-5 px-4 sm:px-6"
      >
        {toast && (
          <div
            role={toast.tone === "err" ? "alert" : "status"}
            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm ${
              toast.tone === "ok"
                ? "border-success/35 bg-success/10 text-success"
                : "border-danger/35 bg-danger/10 text-danger"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setToast(null)}
              className="inline-flex size-8 items-center justify-center rounded-md hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-white/10"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Service health */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...CARD_TRANSITION, delay: 0.2 }}
          className="rounded-2xl border border-border bg-card p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
                <span className="absolute inline-flex size-full rounded-full bg-primary opacity-70 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
              </span>
              <h3 className="text-sm font-semibold text-foreground tabular-nums">
                Service health · {healthyCount}/{data.health.length} up
                {issueCount > 0 ? ` · ${issueCount} waiting` : ""}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[11px] text-text-muted">
                {data.environment.database} · {data.environment.commit}
              </span>
              <button
                type="button"
                disabled={pinging}
                onClick={() => load(true)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary-tint/60 px-3 text-xs font-medium text-secondary transition-colors hover:border-primary hover:bg-primary-tint disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-primary/35 dark:bg-primary-tint dark:text-primary-light"
              >
                <RefreshCw
                  className={`size-3.5 text-primary-dark dark:text-primary ${pinging ? "motion-safe:animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{pinging ? "Pinging…" : "Ping all"}</span>
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.health.map((item) => {
              const isUp = item.status === "UP";
              const isOff = item.status === "OFF" || item.status === "UNCONFIGURED";
              return (
                <div
                  key={item.name}
                  className={`flex min-h-12 items-center justify-between rounded-xl border bg-background/60 px-3.5 py-2.5 text-xs transition-colors ${
                    isUp
                      ? "border-border hover:border-primary/50"
                      : isOff
                        ? "border-border"
                        : "border-danger/40 hover:border-danger/70"
                  }`}
                >
                  <span className="font-medium text-foreground">{item.name}</span>
                  <span className="flex items-center gap-2.5">
                    {item.durationMs !== null && (
                      <span className="font-mono text-text-muted tabular-nums">
                        {item.durationMs} ms
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isUp
                          ? "bg-success/12 text-success"
                          : isOff
                            ? "bg-secondary-tint text-text-secondary dark:text-secondary-light"
                            : "bg-danger/12 text-danger"
                      }`}
                    >
                      {isUp
                        ? "Healthy"
                        : item.status === "OFF"
                          ? "Off"
                          : item.status === "UNCONFIGURED"
                            ? "Not set"
                            : "Attention"}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom operations grid */}
        <div className="grid items-start gap-5 lg:grid-cols-12">
          {/* Left column: Feature switches + Attention KPI cards */}
          <div className="space-y-5 lg:col-span-4">
            <motion.article
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...CARD_TRANSITION, delay: 0.24 }}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">
                  Feature switches
                </h3>
                <Link
                  href="/app/platform/settings"
                  className="text-xs font-medium text-danger underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Manage
                </Link>
              </div>
              <ul className="divide-y divide-border/70">
                {data.switches.map((sw) => {
                  const enabled = sw.effectiveValue === "true";
                  return (
                    <li
                      key={sw.key}
                      className="flex min-h-12 items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {sw.label}
                        </p>
                        {sw.forcedOffByEnv && (
                          <p className="text-[11px] text-[#9A4300] dark:text-warning">
                            Forced off by environment
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`Toggle ${sw.label}`}
                        disabled={sw.forcedOffByEnv || submitting}
                        onClick={() =>
                          setPending({
                            kind: "switch",
                            setting: sw,
                            nextValue: !enabled,
                          })
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                          enabled ? "bg-primary" : "bg-muted-foreground/35"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block size-5 rounded-full bg-white transition-transform ${
                            enabled ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.article>

            {overdueApprovals > 0 && (
              <motion.article
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...CARD_TRANSITION, delay: 0.28 }}
                className="rounded-2xl border border-warning/40 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">
                      Overdue approvals
                    </h3>
                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-warning/12 px-2 py-0.5 text-[11px] font-medium text-[#9A4300] dark:text-warning">
                      <span className="size-1.5 rounded-full bg-warning" />
                      Attention required
                    </span>
                  </div>
                  <p className="font-display text-2xl font-bold tabular-nums text-foreground">
                    {overdueApprovals}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-xs">
                  <span className="text-text-secondary">SLA threshold exceeded</span>
                  <Link
                    href={overdueHref}
                    className="inline-flex items-center gap-1 font-medium text-secondary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-primary-light"
                  >
                    <span>Review</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </motion.article>
            )}

            {unitsWithoutManager > 0 && (
              <motion.article
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...CARD_TRANSITION, delay: 0.32 }}
                className="rounded-2xl border border-warning/40 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">
                      Units without a manager
                    </h3>
                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-warning/12 px-2 py-0.5 text-[11px] font-medium text-[#9A4300] dark:text-warning">
                      <span className="size-1.5 rounded-full bg-warning" />
                      Org structure gap
                    </span>
                  </div>
                  <p className="font-display text-2xl font-bold tabular-nums text-foreground">
                    {unitsWithoutManager}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-xs">
                  <span className="text-text-secondary">Unassigned reporting lines</span>
                  <Link
                    href={unitsHref}
                    className="inline-flex items-center gap-1 font-medium text-secondary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-primary-light"
                  >
                    <span>Assign</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </motion.article>
            )}
          </div>

          {/* Right column: Scheduled jobs */}
          <motion.article
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...CARD_TRANSITION, delay: 0.26 }}
            className="rounded-2xl border border-border bg-card p-5 lg:col-span-8"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground tabular-nums">
                Scheduled jobs ({data.jobs.length})
              </h3>
              <Link
                href="/app/platform/jobs"
                className="text-xs font-medium text-danger underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Run or review
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-muted">
                    <th className="py-2.5 pr-4 font-medium">Job</th>
                    <th className="py-2.5 pr-4 font-medium">Schedule</th>
                    <th className="py-2.5 pr-4 font-medium">Last result</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Duration</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {data.jobs.map((job) => (
                    <tr
                      key={job.name}
                      className="h-11 transition-colors hover:bg-primary-tint/35"
                    >
                      <td className="py-2 pr-4 font-medium text-foreground">
                        {job.label}
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">
                        {job.schedule}
                      </td>
                      <td className="py-2 pr-4">
                        {job.result === "NEVER" ? (
                          <span className="text-text-muted">Awaiting run</span>
                        ) : (
                          <span
                            className={
                              job.result === "OK"
                                ? "font-medium text-success"
                                : "font-medium text-danger"
                            }
                          >
                            {job.result === "OK" ? "Succeeded" : job.result}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-right text-text-muted tabular-nums">
                        {job.durationMs !== null ? `${job.durationMs} ms` : "—"}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "job", job })}
                          className="min-h-8 rounded-md border border-primary/40 bg-primary-tint/50 px-3 text-[11px] font-semibold text-secondary transition-colors hover:border-primary hover:bg-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-primary/35 dark:bg-primary-tint dark:text-primary-light"
                        >
                          Run
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.article>
        </div>

        {/* Audited confirmation modal */}
        {pending && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => {
              if (!submitting) {
                setPending(null);
                setReason("");
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="platform-confirm-title"
              className="w-full max-w-md rounded-2xl border border-border bg-card p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h2
                id="platform-confirm-title"
                className="text-base font-semibold text-foreground"
              >
                {pending.kind === "job"
                  ? `Run “${pending.job.label}”?`
                  : `Turn ${pending.nextValue ? "on" : "off"} “${pending.setting.label}”?`}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                This action is recorded in the security audit log.
              </p>
              <div className="mt-4 space-y-3">
                <input
                  aria-label="Reason for action"
                  placeholder="Reason (at least 3 characters)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && reason.trim().length >= 3) {
                      void confirmAction();
                    }
                  }}
                  autoFocus
                  className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setPending(null);
                      setReason("");
                    }}
                    className="min-h-11 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={submitting || reason.trim().length < 3}
                    onClick={() => void confirmAction()}
                    className="min-h-11 rounded-md bg-secondary px-4 text-sm font-medium text-white hover:bg-secondary-dark disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-primary dark:text-primary-foreground"
                  >
                    {submitting
                      ? "Applying…"
                      : pending.kind === "job"
                        ? "Confirm run"
                        : "Confirm change"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </MotionConfig>
  );
}
