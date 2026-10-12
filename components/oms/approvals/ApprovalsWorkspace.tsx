"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useRequisitionsList } from "@/lib/requisition/api";
import {
  canAct,
  daysLeft as computeDaysLeft,
  severity as computeSeverity,
} from "@/lib/requisition/mock-service";
import { REQUISITION_CONFIG } from "@/lib/requisition/config";
import { ApprovalsQueue } from "./ApprovalsQueue";
import { DecisionPanel } from "./DecisionPanel";
import { CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

function computeAgeDays(line: any, req: any): number {
  const dateStr = line.lastActionAt || line.createdAt || req.updatedAt || req.createdAt;
  if (!dateStr) return 2;
  const elapsed = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, elapsed);
}

export function ApprovalsWorkspace() {
  const { user } = useAuth();
  const personaRole = user?.roles?.[0] || "Line Manager";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useParams();
  const urlLineId = searchParams.get("line");
  const urlRequestId = (params?.requestId || params?.id) as string | undefined;

  // Mobile queue collapse state (< 1024px)
  const [isMobileQueueOpen, setIsMobileQueueOpen] = useState(false);

  // Fetch requests that need action for this persona
  const { items: pendingRequests, isLoading: isListLoading } = useRequisitionsList({
    tab: "needs-action",
    personaRole,
  });

  // Flatten to lines waiting for this persona
  const queueLines = useMemo(() => {
    const lines: Array<{
      requestId: string;
      requestNo: string;
      roleName: string;
      lineId: string;
      lineNo: number;
      ageDays: number;
      amount: number;
      overBudget: boolean;
      daysLeft: number;
      severity: string;
      lineObj: any;
      requestObj: any;
    }> = [];

    for (const req of pendingRequests) {
      for (const line of req.lines || []) {
        if (canAct(personaRole, line, "APPROVE")) {
          const dRemaining =
            line.deadline?.daysRemaining ??
            (computeDaysLeft(line, REQUISITION_CONFIG) ?? 0);
          const sev =
            line.deadline?.severity ||
            (computeSeverity(line, REQUISITION_CONFIG) ?? "NEUTRAL");

          lines.push({
            requestId: req.requestId || req.id,
            requestNo: req.requestNo,
            roleName:
              line.designation?.name ||
              (line as any).roleDetails?.jobTitle ||
              req.title ||
              "Contingent Resource",
            lineId: line.lineId || "",
            lineNo: Number(line.lineNo) || 1,
            ageDays: computeAgeDays(line, req),
            amount: line.budget?.estimate || 0,
            overBudget: Boolean(line.budget?.over),
            daysLeft: dRemaining,
            severity: sev,
            lineObj: line,
            requestObj: req,
          });
        }
      }
    }
    return lines;
  }, [pendingRequests, personaRole]);

  // Determine active line
  const selectedLineId = useMemo(() => {
    if (urlLineId && queueLines.some((q) => q.lineId === urlLineId)) {
      return urlLineId;
    }
    if (urlRequestId) {
      const match = queueLines.find(
        (q) => q.requestId === urlRequestId || q.requestNo === urlRequestId
      );
      if (match) return match.lineId;
    }
    return queueLines.length > 0 ? queueLines[0].lineId : null;
  }, [urlLineId, urlRequestId, queueLines]);

  const selectedItem = queueLines.find((q) => q.lineId === selectedLineId);

  // Sync selected line to search params or route
  useEffect(() => {
    if (!urlLineId && selectedLineId && queueLines.length > 0) {
      const p = new URLSearchParams(searchParams.toString());
      p.set("line", selectedLineId);
      router.replace(`${pathname}?${p.toString()}`);
    }
  }, [urlLineId, selectedLineId, queueLines, pathname, router, searchParams]);

  const handleSelectLine = (lineId: string) => {
    const item = queueLines.find((q) => q.lineId === lineId);
    if (!item) return;

    // Below 1024px, auto-collapse queue after selecting
    setIsMobileQueueOpen(false);

    // Preserve path and set line query param
    const p = new URLSearchParams(searchParams.toString());
    p.set("line", lineId);
    router.push(`${pathname}?${p.toString()}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] h-[calc(100vh-64px)] overflow-hidden bg-background">
      {/* Below 1024px mobile collapsible header */}
      <div className="lg:hidden border-b border-border bg-surface shrink-0">
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-text-primary">Review Queue</span>
            <span className="px-1.5 py-0.5 rounded bg-surface-2 font-semibold text-text-secondary text-[11px]">
              {queueLines.length}
            </span>
            {selectedItem && (
              <span className="text-text-muted truncate max-w-[160px]">
                · {selectedItem.roleName}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsMobileQueueOpen(!isMobileQueueOpen)}
            className="text-xs font-semibold px-2.5 py-1 rounded border border-border bg-surface hover:bg-surface-2 flex items-center gap-1 text-text-primary transition-colors"
          >
            {isMobileQueueOpen ? (
              <>
                Collapse <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Queue ({queueLines.length}) <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {/* Collapsible queue container on mobile */}
        {isMobileQueueOpen && (
          <div className="max-h-72 border-t border-border overflow-y-auto">
            <ApprovalsQueue
              items={queueLines}
              selectedLineId={selectedLineId}
              onSelect={handleSelectLine}
              isLoading={isListLoading}
              personaRole={personaRole}
            />
          </div>
        )}
      </div>

      {/* Desktop permanent 320px sidebar */}
      <div className="hidden lg:block w-[320px] border-r border-border shrink-0 bg-surface h-full overflow-hidden">
        <ApprovalsQueue
          items={queueLines}
          selectedLineId={selectedLineId}
          onSelect={handleSelectLine}
          isLoading={isListLoading}
          personaRole={personaRole}
        />
      </div>

      {/* Decision panel right (1fr) */}
      <div className="flex-1 overflow-y-auto bg-background h-full">
        {selectedItem ? (
          <DecisionPanel
            request={selectedItem.requestObj}
            line={selectedItem.lineObj}
            personaRole={personaRole}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-surface-2 border border-border flex items-center justify-center mb-4 text-text-muted">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-bold text-text-primary mb-1">
              No approvals waiting
            </h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              {isListLoading
                ? "Loading approval queue..."
                : `You're all caught up! No requisition lines are currently waiting for your decision as ${personaRole}.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
