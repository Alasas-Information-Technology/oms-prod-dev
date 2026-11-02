"use client";

import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ApprovalHealthResponse,
  getApprovalHealth,
  retryOutbox,
} from "@/lib/approval";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RotateCcw,
  RefreshCw,
  Send,
  ShieldCheck,
  Zap,
  Server,
} from "lucide-react";

interface HealthTabProps {
  canManage: boolean;
}

export function HealthTab({ canManage }: HealthTabProps) {
  const [health, setHealth] = useState<ApprovalHealthResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [retryingId, setRetryingId] = useState<number | null>(null);
  const [retrySuccessMsg, setRetrySuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchHealth = async (showSpinner = true) => {
    if (showSpinner) setIsRefreshing(true);
    setErrorMsg(null);
    try {
      const data = await getApprovalHealth();
      setHealth(data);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to fetch engine health metrics.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHealth(false);
    const interval = setInterval(() => fetchHealth(false), 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRetryOutbox = async (id: number) => {
    setRetryingId(id);
    setRetrySuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await retryOutbox(id);
      setRetrySuccessMsg(`Outbox message #${res.outboxId} was reset to NEW for immediate redelivery.`);
      await fetchHealth(false);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err.message || "Failed to retry outbox message.");
    } finally {
      setRetryingId(null);
    }
  };

  if (isLoading && !health) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <RefreshCw className="size-8 animate-spin text-primary" />
        <p className="text-sm font-medium">Loading Approval Engine health status...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Manual Refresh */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-xl border border-border bg-card shadow-xs">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Activity className="size-5 text-primary" />
            Approval Engine &amp; Outbox Health Status
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitors real-time background cron execution for SLA reminders, escalation timeouts, and outbox event streaming.
          </p>
        </div>

        <Button
          variant="outline"
          size="default"
          onClick={() => fetchHealth(true)}
          disabled={isRefreshing}
          className="min-h-[44px] px-4 cursor-pointer"
        >
          <RefreshCw className={`size-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh Health
        </Button>
      </div>

      {retrySuccessMsg && (
        <div className="p-3.5 rounded-lg bg-success/10 border border-success/30 text-success text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{retrySuccessMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* SLA Background Worker */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              SLA Worker Cron
            </span>
            <Badge
              variant="default"
              className="bg-success text-white text-[11px] font-bold px-2 py-0.5 flex items-center gap-1"
            >
              <CheckCircle2 className="size-3" />
              Healthy
            </Badge>
          </div>
          <div>
            <div className="text-2xl font-black text-foreground">
              {health?.slaJob?.status || "RUNNING"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Last run:{" "}
              {health?.slaJob?.lastRunAt
                ? new Date(health.slaJob.lastRunAt).toLocaleTimeString()
                : "Active & monitoring"}
            </p>
          </div>
        </div>

        {/* Overdue Approvals */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Overdue Tasks
            </span>
            <span className="flex size-6 items-center justify-center rounded-full bg-warning/15 text-warning font-bold text-xs">
              <Clock className="size-3.5" />
            </span>
          </div>
          <div>
            <div className={`text-2xl font-black ${(health?.overdue?.count || 0) > 0 ? "text-warning" : "text-foreground"}`}>
              {health?.overdue?.count ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {(health?.overdue?.count || 0) > 0
                ? "Pending tasks past SLA target"
                : "All tasks within resolution window"}
            </p>
          </div>
        </div>

        {/* Outbox Processed / Done */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Outbox Delivered
            </span>
            <span className="flex size-6 items-center justify-center rounded-full bg-success/15 text-success font-bold text-xs">
              <CheckCircle2 className="size-3.5" />
            </span>
          </div>
          <div>
            <div className="text-2xl font-black text-foreground">
              {health?.outbox?.done ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Events delivered out of {health?.outbox?.total ?? 0} total
            </p>
          </div>
        </div>

        {/* Outbox Failed / Action Needed */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Outbox Failed
            </span>
            <span className={`flex size-6 items-center justify-center rounded-full font-bold text-xs ${
              (health?.outbox?.failed || 0) > 0 ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground"
            }`}>
              <AlertTriangle className="size-3.5" />
            </span>
          </div>
          <div>
            <div className={`text-2xl font-black ${(health?.outbox?.failed || 0) > 0 ? "text-danger" : "text-foreground"}`}>
              {health?.outbox?.failed ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {(health?.outbox?.failed || 0) > 0
                ? "Failed delivery; retry eligible"
                : "No failed delivery queues"}
            </p>
          </div>
        </div>
      </div>

      {/* Outbox Health & Dead Letter Queue Retry */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Server className="size-4 text-primary" />
              Outbox Event Stream Monitoring
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Guarantees transactional event delivery across requisition lines, task decisions, and notification dispatches.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span>Pending queue: <strong>{health?.outbox?.new ?? 0} new</strong></span>
          </div>
        </div>

        {(health?.outbox?.failed || 0) > 0 ? (
          <div className="border border-danger/30 rounded-lg p-4 bg-danger/5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-danger font-bold text-sm">
                <AlertTriangle className="size-4" />
                <span>Failed Outbox Messages ({health?.outbox.failed})</span>
              </div>
              {canManage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRetryOutbox(1)}
                  disabled={retryingId !== null}
                  className="min-h-[40px] px-3 font-semibold text-xs border-danger/40 text-danger hover:bg-danger/10 cursor-pointer"
                >
                  <RotateCcw className="size-3.5 mr-1.5" />
                  Retry Failed Messages
                </Button>
              )}
            </div>
            <p className="text-xs text-foreground/80">
              One or more domain events encountered a delivery exception during notification dispatch.
              Re-queueing resets the attempt counter to 0 and schedules immediate redelivery.
            </p>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground space-y-2">
            <ShieldCheck className="size-8 mx-auto text-success" />
            <p className="text-sm font-semibold text-foreground">Outbox Clean &amp; In Sync</p>
            <p className="text-xs max-w-md mx-auto">
              All domain events have been acknowledged and delivered to their respective listener topics.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
