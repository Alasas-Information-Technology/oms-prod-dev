"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  GitCommit,
  History,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { InstanceReadResponse, HubInstanceRow } from "@/lib/approval/types";
import { getSubjectApproval, getInstances } from "@/lib/approval/api";
import { ApprovalRoute } from "./ApprovalRoute";
import { ApprovalTimeline } from "./ApprovalTimeline";
import { DecisionPanel, MultiLineApprovalItem } from "./DecisionPanel";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

interface ApprovalPanelProps {
  id?: string;
  subjectType: string;
  subjectId: string;
  requisitionId?: string;
  autoFocusComment?: boolean;
  className?: string;
  onStatusChange?: (newStatus: string) => void;
  onDecisionComplete?: () => void;
  showTimelineTab?: boolean;
}

export function ApprovalPanel({
  id = "approval-panel",
  subjectType,
  subjectId,
  requisitionId,
  autoFocusComment = false,
  className,
  onStatusChange,
  onDecisionComplete,
  showTimelineTab = true,
}: ApprovalPanelProps) {
  const { user } = useAuth();
  const [data, setData] = useState<InstanceReadResponse | null>(null);
  const [multiLines, setMultiLines] = useState<MultiLineApprovalItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("route");

  const loadApprovalState = useCallback(async () => {
    if (!subjectType || !subjectId) return;

    setIsLoading(true);
    setError(null);
    try {
      const res = await getSubjectApproval(subjectType, subjectId);
      setData(res);
      if (res?.status && onStatusChange) {
        onStatusChange(res.status);
      }

      // Check if other lines of this requisition are waiting on this viewer
      if (res?.myTask && requisitionId) {
        try {
          const myInstances = await getInstances({ tab: "mine", subjectType: "REQUISITION_LINE" });
          const items = (myInstances.items || []).filter(
            (it: HubInstanceRow) => (it.parent?.id === requisitionId || it.parent?.code === requisitionId || it.subjectId === subjectId) && it.myTask,
          );
          if (items.length > 1) {
            setMultiLines(
              items.map((it: HubInstanceRow) => ({
                taskId: it.myTask!.taskId,
                lineId: it.subjectId,
                title: it.title,
                subtitle: it.subtitle,
                amountMinor: it.amountMinor,
              })),
            );
          } else {
            setMultiLines([]);
          }
        } catch {
          setMultiLines([]);
        }
      } else {
        setMultiLines([]);
      }
    } catch (err: any) {
      if (err?.response?.status === 404) {
        // No active instance found for this subject yet
        setData(null);
      } else {
        setError(err?.response?.data?.message || err?.message || "Failed to load approval state");
      }
    } finally {
      setIsLoading(false);
    }
  }, [subjectType, subjectId, requisitionId, onStatusChange]);

  useEffect(() => {
    loadApprovalState();
  }, [loadApprovalState]);

  if (isLoading) {
    return (
      <div className={cn("p-6 rounded-lg border border-border bg-card/50 flex flex-col items-center justify-center min-h-[220px] gap-2 text-muted-foreground", className)}>
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="text-xs font-medium">Loading approval governance status...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn("p-5 rounded-lg border border-destructive/20 bg-destructive/5 text-destructive flex items-center justify-between gap-3 text-xs", className)}>
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadApprovalState}
          className="min-h-[44px] px-3 text-xs font-semibold"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={cn("p-6 rounded-lg border border-border/80 bg-muted/20 text-center space-y-1.5", className)}>
        <ShieldCheck className="h-6 w-6 mx-auto text-muted-foreground/60" />
        <p className="text-xs font-semibold text-foreground">No Active Approval Route</p>
        <p className="text-[11px] text-muted-foreground">
          This item has not yet been submitted to the Universal Approval Engine or is in draft state.
        </p>
      </div>
    );
  }

  return (
    <div id={id} className={cn("bg-card text-card-foreground border border-border rounded-xl shadow-xs overflow-hidden", className)}>
      {/* Panel Header */}
      <div className="p-4 sm:p-5 border-b border-border/70 bg-muted/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-md bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-foreground tracking-tight">
                Governance & Approval Route
              </h3>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border",
                  data.status === "ACTIVE"
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                    : data.status === "APPROVED"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
                )}
              >
                {data.status}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Round {data.round} · Stage {data.level.current} of {data.level.of} · Requested by {data.requester.name}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={loadApprovalState}
          className="min-h-[44px] min-w-[44px] p-2 text-muted-foreground hover:text-foreground cursor-pointer rounded-md"
          title="Refresh approval status"
          aria-label="Refresh approval status"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Tabs / Content Section */}
      <div className="p-4 sm:p-5 space-y-5">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-[280px] min-h-[44px]">
            <TabsTrigger value="route" className="min-h-[40px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <GitCommit className="h-3.5 w-3.5" />
              <span>Route ({data.route.length})</span>
            </TabsTrigger>
            {showTimelineTab && (
              <TabsTrigger value="timeline" className="min-h-[40px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <History className="h-3.5 w-3.5" />
                <span>Audit Trail ({data.timeline.length})</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="route" className="mt-4 focus-visible:outline-none">
            <ApprovalRoute route={data.route} />
          </TabsContent>

          {showTimelineTab && (
            <TabsContent value="timeline" className="mt-4 focus-visible:outline-none">
              <ApprovalTimeline
                timeline={data.timeline}
                currentRound={data.round}
              />
            </TabsContent>
          )}
        </Tabs>

        {/* If the current user has an actionable pending task, render DecisionPanel */}
        {data.myTask && (() => {
          const myStep = data.route.find(
            (r) =>
              (r.state === "PENDING" || r.tasks.some((t) => t.status === "PENDING")) &&
              r.tasks.some((t) => t.status === "PENDING" && t.assignee?.id?.toLowerCase() === user?.userId?.toLowerCase()),
          ) || data.route.find(
            (r) =>
              r.state === "PENDING" ||
              r.tasks.some((t) => t.status === "PENDING"),
          );

          return (
            <div className="pt-2 border-t border-border/60">
              <DecisionPanel
                instanceId={data.instanceId}
                requisitionId={(data.summary as any)?.parent?.id || (data.summary?.attributes as any)?.requisitionId}
                myTask={data.myTask}
                multiLines={multiLines}
                summary={data.summary}
                attributes={data.summary?.attributes}
                currentUserId={user?.userId}
                currentStepKey={myStep?.stepKey}
                stepName={myStep?.name}
                autoFocusComment={autoFocusComment}
                onDecisionComplete={() => {
                  loadApprovalState();
                  onDecisionComplete?.();
                }}
                onConflictReload={loadApprovalState}
              />
            </div>
          );
        })()}
      </div>
    </div>
  );
}
