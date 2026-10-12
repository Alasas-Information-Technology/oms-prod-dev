"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { EssentialsStrip } from "@/components/oms/requests/ui/EssentialsStrip";
import { BudgetMeter } from "@/components/oms/requests/ui/BudgetMeter";
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { formatAmount } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useApproverDecision } from "@/lib/requisition/api";
import { AttachmentList } from "@/components/oms/clarification/AttachmentList";
import { ChevronDown, ChevronUp } from "lucide-react";

export function HrDecisionPanel({ request, line, personaRole }: any) {
  const router = useRouter();
  const [activeDialog, setActiveDialog] = useState<"APPROVE" | "DECLINE" | null>(null);
  const [comment, setComment] = useState("");
  const [positionsExpanded, setPositionsExpanded] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  
  const { decide, isDeciding } = useApproverDecision();
  
  const fundingCode = typeof line.fundingRoute === "object" ? line.fundingRoute?.code : line.fundingRoute;
  const isUnbudgeted = fundingCode === "UNBUDGETED" || line.budget?.lineName === "Unbudgeted";
  const approveText = isUnbudgeted ? "Approve and send to Finance" : "Approve and hand over";

  const designationTitle =
    line.designation?.name ||
    request.role?.designationName ||
    request.title ||
    "Position";

  const statusLabel =
    line.status === "PENDING_HR"
      ? "With HR"
      : line.status?.label || line.status;

  const essentials = [
    { label: "Status", value: statusLabel },
    { label: "Positions", value: `${line.numberOfPositions || (line.positions?.length || 1)}` },
    { 
      label: "Budget", 
      value: `AED ${formatAmount(line.budget?.estimate || 0)}`,
      flag: line.budget?.over ? <FlagBadge /> : undefined
    },
    { label: "Period", value: `${line.engagement?.months || 12} months` },
    { label: "Waiting on", value: line.waitingOn?.name || "Aisha Al Nuaimi (HR)" },
  ];

  const openDecisionDialog = (decision: "APPROVE" | "DECLINE") => {
    setIdempotencyKey(`hr-${decision.toLowerCase()}-${line.lineId}-${Date.now()}`);
    setActiveDialog(decision);
    setComment("");
  };

  const handleDecision = async (decision: "APPROVE" | "DECLINE") => {
    try {
      await decide({
        lineId: line.lineId,
        action: decision,
        comment: comment,
        idempotencyKey: idempotencyKey || `hr-decision-${Date.now()}`,
        currentGate: "HR",
        personaRole: "HR",
      });
    } catch (e) {
      console.error(e);
    }
    setActiveDialog(null);
    setComment("");
  };

  const isCommentInvalid = activeDialog === "DECLINE" && comment.length < 20;
  
  const positions = line.positions || [];
  const completedCount = positions.filter((p: any) => p.isComplete).length;
  
  // Aggregate attachments from all positions
  const allAttachments = positions.flatMap((p: any) => p.attachments || []);

  return (
    <div className="flex flex-col h-full">
      <div className="p-8 pb-32 max-w-[900px] mx-auto w-full space-y-8">
        
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-1">{designationTitle}</h2>
          <p className="text-text-secondary">{request.requestNo} · Line {line.lineNo}</p>
        </div>

        <EssentialsStrip items={essentials} />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">Positions</h3>
            <span className="text-sm text-text-secondary">{completedCount} of {positions.length} complete</span>
          </div>
          
          <div className="border rounded-lg bg-surface overflow-hidden">
            <button 
              className="w-full p-4 flex items-center justify-between font-medium text-left hover:bg-surface-2 transition-colors"
              onClick={() => setPositionsExpanded(!positionsExpanded)}
            >
              <span>{positionsExpanded ? "Hide details" : "Show details"}</span>
              {positionsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            
            {positionsExpanded && (
              <div className="p-4 border-t space-y-6">
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">All Attachments</h4>
                  {allAttachments.length > 0 ? (
                    <AttachmentList attachments={allAttachments} />
                  ) : (
                    <p className="text-sm text-text-secondary">No attachments provided.</p>
                  )}
                </div>
                
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Position details</h4>
                  {positions.map((pos: any, i: number) => (
                    <div key={i} className="text-sm bg-surface-2 p-3 rounded border space-y-1">
                      <div className="flex justify-between font-medium">
                        <span>Position {pos.positionNo}</span>
                        {pos.fundingAmount && (
                          <span className="text-text-secondary">AED {formatAmount(pos.fundingAmount)}</span>
                        )}
                      </div>
                      <div className="text-text-secondary grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>Reporting to: {pos.reportingManagerName || "—"}</div>
                        <div>Start: {pos.expectedStart || "—"}</div>
                        <div>Location: {pos.workLocation?.label || pos.workLocation?.code || "—"}</div>
                        <div>Status: {pos.isComplete ? "Complete" : "Incomplete"}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-bold">Budget</h3>
          <BudgetMeter 
            committed={line.budget?.committed || 0}
            thisLine={line.budget?.estimate || 0}
            available={line.budget?.available || 0}
            over={line.budget?.over || false}
            overBy={line.budget?.overBy || 0}
            budgetLineName={line.budget?.lineName || (isUnbudgeted ? "Unbudgeted" : "Budget Line")}
          />
          {line.budget?.over && (
            <div className="flex items-start gap-2 bg-warning/10 p-3 rounded-lg border border-warning/20 text-warning-strong text-sm">
              <FlagBadge />
              <span>
                Over the available budget by AED {formatAmount(line.budget?.overBy || 0)}.
              </span>
            </div>
          )}
        </div>

      </div>

      {/* Sticky Action Bar */}
      <div className="fixed bottom-0 right-0 left-0 lg:left-[320px] bg-background border-t shadow-[0_-4px_12px_rgba(0,0,0,0.05)] p-4 flex items-center justify-end gap-3 px-8 z-10">
        <Button variant="outline" className="text-danger hover:bg-danger/10" onClick={() => openDecisionDialog("DECLINE")}>
          Decline
        </Button>
        <Button variant="outline" onClick={() => router.push(`/app/hr-review/${request.requestId || request.id}/send-back?line=${line.lineId}`)}>
          Send back for changes
        </Button>
        <Button variant="primary" onClick={() => openDecisionDialog("APPROVE")}>
          {approveText}
        </Button>
      </div>

      {/* Decision Dialogs */}
      <Dialog open={activeDialog !== null} onOpenChange={(open) => !open && setActiveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {activeDialog === "APPROVE" ? approveText : "Decline Line"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-text-primary">
              {activeDialog === "APPROVE" && (
                isUnbudgeted 
                  ? "This will move the line to Finance for funding allocation."
                  : "This will set the line to HR approved. It will be handed over to Procurement."
              )}
              {activeDialog === "DECLINE" && "This will close the line permanently and release any reserved funds."}
            </p>
            
            {activeDialog === "DECLINE" && (
              <div className="space-y-1">
                <Textarea 
                  placeholder="Provide a reason..." 
                  value={comment} 
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-[100px]"
                />
                <div className="flex justify-end text-xs text-text-muted">
                  {comment.length} / 20 characters minimum
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActiveDialog(null)} disabled={isDeciding}>Cancel</Button>
            <Button 
              variant={activeDialog === "DECLINE" ? "destructive" : "primary"}
              onClick={() => handleDecision(activeDialog!)}
              disabled={isDeciding || isCommentInvalid}
            >
              {isDeciding ? "Processing..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
