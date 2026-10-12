"use client";

import { useAuth } from "@/context/AuthContext";
import { useRequisitionsList } from "@/lib/requisition/api";
import { positionsComplete } from "@/lib/requisition/mock-service";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useMemo } from "react";
import { HrDecisionPanel } from "./HrDecisionPanel";
import { HrQueue } from "./HrQueue";

export function HrReviewWorkspace() {
  const { user } = useAuth();
  const personaRole = user?.roles?.[0] || "HR";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlLineId = searchParams.get("line");

  // Fetch all requests to check for lines waiting on HR
  const { items: allRequests, isLoading: isListLoading } = useRequisitionsList({
    scope: "all",
    tab: "all",
  });

  // Flatten to lines waiting for HR whose positions are complete
  const queueLines = useMemo(() => {
    const lines: Array<any> = [];

    for (const req of allRequests) {
      for (const line of req.lines || []) {
        // Must be waiting on HR and positions complete
        const isWaitingOnHr = line.status === "PENDING_HR" || (line.status as any)?.code === "PENDING_HR";
        if (isWaitingOnHr && positionsComplete(line.positions)) {
          lines.push({
            requestId: req.requestId || req.id,
            requestNo: req.requestNo,
            roleName:
              line.designation?.name ||
              req.title ||
              (req.role as any)?.designationName ||
              "Position",
            lineId: line.lineId,
            lineNo: line.lineNo,
            ageDays: 3, // Mock age
            amount: line.budget?.estimate || 0,
            overBudget: line.budget?.over || false,
            daysLeft: line.deadline?.daysRemaining || 0,
            severity: line.deadline?.severity || "NEUTRAL",
            resendNote: line.resendNote || null,
            lineObj: line,
            requestObj: req,
          });
        }
      }
    }
    return lines;
  }, [allRequests]);

  const selectedLineId = urlLineId || (queueLines.length > 0 ? queueLines[0].lineId : null);
  const selectedItem = queueLines.find(q => q.lineId === selectedLineId);

  React.useEffect(() => {
    if (!urlLineId && selectedLineId) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("line", selectedLineId);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [urlLineId, selectedLineId, pathname, router, searchParams]);

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-64px)] overflow-hidden">
      <div className="w-full lg:w-[320px] border-b lg:border-b-0 lg:border-r border-border shrink-0 flex flex-col bg-surface overflow-hidden h-1/3 lg:h-full">
        <HrQueue
          items={queueLines}
          selectedLineId={selectedLineId}
          onSelect={(id) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("line", id);
            router.push(`${pathname}?${params.toString()}`);
          }}
          isLoading={isListLoading}
        />
      </div>
      <div className="flex-1 overflow-y-auto bg-background h-2/3 lg:h-full">
        {selectedItem ? (
          <HrDecisionPanel
            request={selectedItem.requestObj}
            line={selectedItem.lineObj}
            personaRole={personaRole}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-text-secondary">
            {isListLoading ? "Loading..." : "You're all caught up! No approvals waiting."}
          </div>
        )}
      </div>
    </div>
  );
}