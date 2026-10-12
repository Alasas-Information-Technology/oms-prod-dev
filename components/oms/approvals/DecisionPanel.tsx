"use client";

import React, { useState } from "react";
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
  DialogDescription,
} from "@/components/ui/dialog";
import { useApproverDecision } from "@/lib/requisition/api";
import {
  getGateFromLineStatus,
  getStageRejectionConsequence,
} from "@/lib/requisition/mock-service";
import {
  ChevronDown,
  ChevronRight,
  FileText,
  History,
  Layers,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Undo2,
  XCircle,
  CheckCircle2,
} from "lucide-react";

interface DecisionPanelProps {
  request: any;
  line: any;
  personaRole: string;
}

export function DecisionPanel({ request, line, personaRole }: DecisionPanelProps) {
  const [activeDialog, setActiveDialog] = useState<"APPROVE" | "SEND_BACK" | "DECLINE" | null>(null);
  const [comment, setComment] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");

  // Collapsed sections state per Spec §3.9
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isTrailOpen, setIsTrailOpen] = useState(false);
  const [isDocsOpen, setIsDocsOpen] = useState(false);

  const currentGate = getGateFromLineStatus(line?.status);

  // Derive dynamic rejection consequence from line or request route data (Task 4)
  const consequenceText = getStageRejectionConsequence(
    line?.route || request?.route,
    currentGate
  );

  const roleName =
    line?.designation?.name ||
    line?.roleDetails?.jobTitle ||
    request?.role?.designationName ||
    request?.title ||
    "Contingent Role";

  const statusLabel =
    typeof line?.status === "object"
      ? line?.status?.label
      : line?.status?.replace(/_/g, " ") || "Pending";

  // EssentialsStrip items (5 facts)
  const essentials = [
    { label: "Status", value: statusLabel },
    { label: "Positions", value: `${line?.numberOfPositions || line?.commercials?.numberOfPeople || 1}` },
    {
      label: "Budget",
      value: `AED ${formatAmount(line?.budget?.estimate || 0)}`,
      flag: line?.budget?.over ? <FlagBadge /> : undefined,
    },
    { label: "Period", value: `${line?.engagement?.months || line?.assignment?.durationMonths || 12} months` },
    { label: "Waiting on", value: line?.waitingOn?.name || personaRole },
  ];

  const { decide, isDeciding } = useApproverDecision();

  const openDecisionDialog = (action: "APPROVE" | "SEND_BACK" | "DECLINE") => {
    // Generate fresh idempotency key when modal opens
    const key =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    setIdempotencyKey(key);
    setComment("");
    setActiveDialog(action);
  };

  const handleConfirmDecision = async () => {
    if (!activeDialog) return;
    try {
      await decide({
        lineId: line.lineId,
        action: activeDialog,
        comment: comment.trim(),
        idempotencyKey,
        currentGate,
        personaRole,
      });
      setActiveDialog(null);
      setComment("");
    } catch (e) {
      console.error("Decision failed:", e);
    }
  };

  const isCommentTooShort =
    (activeDialog === "SEND_BACK" || activeDialog === "DECLINE") &&
    comment.trim().length < 20;

  // Stated consequence per decision
  const getApprovalConsequenceDescription = () => {
    if (currentGate === "HOD") {
      return "Approving marks this line as Department approved and automatically generates position records for the requester to fill.";
    }
    if (currentGate === "LINE_MANAGER") {
      return "Approving advances this line to the next approval stage (Section Head or Department Head).";
    }
    if (currentGate === "SECTION_HEAD") {
      return "Approving advances this line to Department Head (Khalid Al Suwaidi) for review.";
    }
    if (currentGate === "HR") {
      const isUnbudgeted =
        line?.fundingRoute?.code === "UNBUDGETED" ||
        line?.fundingRoute === "UNBUDGETED" ||
        line?.budget?.lineName === "Unbudgeted";
      return isUnbudgeted
        ? "Approving advances this line to Finance for funding line allocation."
        : "Approving completes HR review and hands over to Procurement.";
    }
    if (currentGate === "FINANCE") {
      return "Approving completes Finance review and hands over to Procurement.";
    }
    return "Approving moves the line to the next approval stage.";
  };

  return (
    <div className="flex flex-col h-full bg-background relative overflow-y-auto">
      <div className="p-6 lg:p-8 pb-36 max-w-[960px] mx-auto w-full space-y-6">
        {/* Header */}
        <div className="border-b border-border pb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-2 text-text-secondary">
              {request?.requestNo || "REQ"} · Line {line?.lineNo || 1}
            </span>
            {line?.budget?.over && <FlagBadge />}
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">
            {roleName}
          </h2>
          <p className="text-sm text-text-secondary mt-0.5">
            {request?.role?.orgUnit?.name || request?.department || "Digital Security"} · {request?.role?.fiscalYear || "FY2026"}
          </p>
        </div>

        {/* EssentialsStrip (5 facts) */}
        <div>
          <EssentialsStrip items={essentials} />
        </div>

        {/* Read-only Budget Meter (Spec §3.4, §3.9) */}
        <div className="space-y-3 bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Budget Availability
            </h3>
            <span className="text-xs text-text-muted">Read-only estimate</span>
          </div>

          <BudgetMeter
            committed={line?.budget?.committed || 0}
            thisLine={line?.budget?.estimate || 0}
            available={line?.budget?.available || 0}
            over={line?.budget?.over || false}
            overBy={line?.budget?.overBy || 0}
            budgetLineName={line?.budget?.lineName || "Budget Line"}
          />

          {line?.budget?.over && (
            <div className="flex items-start gap-2.5 bg-warning/10 p-3 rounded-lg border border-warning/20 text-text-primary text-xs">
              <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-warning-strong">Over Budget: </span>
                Over the available budget by AED {formatAmount(line?.budget?.overBy || 0)}. Flagged for review.
              </div>
            </div>
          )}
        </div>

        {/* Justification */}
        <div className="space-y-2 bg-surface border border-border rounded-lg p-5">
          <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Justification & Need
          </h3>
          <div className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
            {line?.lineJustification ||
              request?.role?.justification ||
              line?.justification ||
              "No justification provided."}
          </div>
        </div>

        {/* Stage Rejection Consequence (Task 4) */}
        <div className="space-y-2 bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">
              Stage Rejection Consequence
            </h3>
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted px-2 py-0.5 bg-surface-2 rounded">
              {currentGate.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed bg-surface-2/60 p-3 rounded border border-border/50">
            {consequenceText}
          </p>
        </div>

        {/* Collapsible Section 1: Full Line Details (§3.9) */}
        <div className="bg-surface border border-border rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setIsDetailsOpen(!isDetailsOpen)}
            className="w-full flex items-center justify-between p-4 text-sm font-semibold text-text-primary hover:bg-surface-2/50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              Full line details
            </span>
            {isDetailsOpen ? (
              <ChevronDown className="w-4 h-4 text-text-muted" />
            ) : (
              <ChevronRight className="w-4 h-4 text-text-muted" />
            )}
          </button>
          {isDetailsOpen && (
            <div className="p-4 pt-1 border-t border-border/60 bg-surface-2/30 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-text-secondary">
              <div>
                <span className="font-semibold text-text-primary">Deployment: </span>
                {line?.deployment?.name || "Hybrid"}
              </div>
              <div>
                <span className="font-semibold text-text-primary">Grade: </span>
                {line?.grade?.code || "Standard"} ({line?.grade?.minSalary ? `AED ${formatAmount(line.grade.minSalary)} – ${formatAmount(line.grade.maxSalary)}` : "Band N/A"})
              </div>
              <div>
                <span className="font-semibold text-text-primary">Funding route: </span>
                {typeof line?.fundingRoute === "object" ? line?.fundingRoute?.label : line?.fundingRoute || "Budgeted"}
              </div>
              <div>
                <span className="font-semibold text-text-primary">Work location: </span>
                {line?.workLocation?.label || line?.assignment?.location || "DIEZ premises"}
              </div>
              <div>
                <span className="font-semibold text-text-primary">Start / End: </span>
                {line?.engagement?.start || "2026-09-01"} to {line?.engagement?.end || "2027-09-01"}
              </div>
              <div>
                <span className="font-semibold text-text-primary">Positions: </span>
                {line?.numberOfPositions || 1} person(s)
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Section 2: Approval Trail / History (§3.9) */}
        <div className="bg-surface border border-border rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setIsTrailOpen(!isTrailOpen)}
            className="w-full flex items-center justify-between p-4 text-sm font-semibold text-text-primary hover:bg-surface-2/50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              Approval trail & History
            </span>
            {isTrailOpen ? (
              <ChevronDown className="w-4 h-4 text-text-muted" />
            ) : (
              <ChevronRight className="w-4 h-4 text-text-muted" />
            )}
          </button>
          {isTrailOpen && (
            <div className="p-4 pt-1 border-t border-border/60 bg-surface-2/30 space-y-2 text-xs">
              {line?.history && line.history.length > 0 ? (
                line.history.map((h: any, idx: number) => (
                  <div key={idx} className="p-2.5 rounded bg-surface border border-border/70 flex justify-between items-start">
                    <div>
                      <span className="font-semibold text-text-primary">
                        {h.to ? `Changed to ${h.to}` : h.action || "Status change"}
                      </span>
                      <span className="text-text-muted"> by {h.byName || h.actor || "Approver"}</span>
                      {h.comment && <p className="text-text-secondary mt-1 italic">"{h.comment}"</p>}
                    </div>
                    <span className="text-[11px] text-text-muted shrink-0 ml-2">
                      {h.at || h.timestamp ? new Date(h.at || h.timestamp).toLocaleDateString() : ""}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-text-muted py-2">No prior trail recorded for this line.</div>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Section 3: Documents (§3.9) */}
        <div className="bg-surface border border-border rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setIsDocsOpen(!isDocsOpen)}
            className="w-full flex items-center justify-between p-4 text-sm font-semibold text-text-primary hover:bg-surface-2/50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Documents & Attachments
            </span>
            {isDocsOpen ? (
              <ChevronDown className="w-4 h-4 text-text-muted" />
            ) : (
              <ChevronRight className="w-4 h-4 text-text-muted" />
            )}
          </button>
          {isDocsOpen && (
            <div className="p-4 pt-1 border-t border-border/60 bg-surface-2/30 text-xs text-text-muted">
              {line?.attachments && line.attachments.length > 0 ? (
                <ul className="space-y-1">
                  {line.attachments.map((doc: any, i: number) => (
                    <li key={i} className="flex items-center gap-2 text-text-primary">
                      <FileText className="w-3.5 h-3.5 text-primary" />
                      {doc.name || doc.fileName || `Attachment ${i + 1}`}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-2">No documents attached to this line.</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ONE Sticky Action Bar (Approve, Send back, Decline ONLY - REMOVED OMS / permanent hire) */}
      <div className="sticky bottom-0 right-0 left-0 bg-background/95 backdrop-blur border-t border-border shadow-[0_-4px_16px_rgba(0,0,0,0.06)] p-4 flex items-center justify-end gap-3 px-6 lg:px-8 z-20">
        <Button
          type="button"
          variant="outline"
          className="text-danger hover:bg-danger/10 border-danger/30 hover:border-danger font-medium"
          onClick={() => openDecisionDialog("DECLINE")}
          disabled={isDeciding}
        >
          <XCircle className="w-4 h-4 mr-1.5" />
          Decline
        </Button>
        <Button
          type="button"
          variant="outline"
          className="font-medium text-text-primary hover:bg-surface-2"
          onClick={() => openDecisionDialog("SEND_BACK")}
          disabled={isDeciding}
        >
          <Undo2 className="w-4 h-4 mr-1.5 text-text-secondary" />
          Send back for changes
        </Button>
        <Button
          type="button"
          variant="primary"
          className="font-semibold shadow-xs"
          onClick={() => openDecisionDialog("APPROVE")}
          disabled={isDeciding}
        >
          <CheckCircle2 className="w-4 h-4 mr-1.5" />
          Approve
        </Button>
      </div>

      {/* Decision Confirmation Dialogs */}
      <Dialog
        open={activeDialog !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActiveDialog(null);
            setComment("");
          }
        }}
      >
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {activeDialog === "APPROVE" && (
                <>
                  <CheckCircle2 className="w-5 h-5 text-success" />
                  Approve Line
                </>
              )}
              {activeDialog === "SEND_BACK" && (
                <>
                  <Undo2 className="w-5 h-5 text-warning" />
                  Send Back for Changes
                </>
              )}
              {activeDialog === "DECLINE" && (
                <>
                  <XCircle className="w-5 h-5 text-danger" />
                  Decline Requisition Line
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-text-muted">
              {request?.requestNo} · Line {line?.lineNo} ({roleName})
            </DialogDescription>
          </DialogHeader>

          <div className="py-3 space-y-4">
            {/* Restate consequence */}
            <div className="p-3 rounded-lg bg-surface border border-border text-xs text-text-primary leading-relaxed space-y-1">
              <div className="font-semibold text-text-secondary uppercase tracking-wider text-[10px]">
                Consequence
              </div>
              <div>
                {activeDialog === "APPROVE" && getApprovalConsequenceDescription()}
                {activeDialog === "SEND_BACK" &&
                  "This line will be returned to the requester for changes. Its status becomes Sent back."}
                {activeDialog === "DECLINE" &&
                  "Declining closes this line permanently and releases all reserved funds. This decision cannot be undone."}
              </div>
            </div>

            {/* Comment with 20-character live counter for Send Back & Decline */}
            {(activeDialog === "SEND_BACK" || activeDialog === "DECLINE") && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-primary block">
                  Mandatory reason for {activeDialog === "SEND_BACK" ? "sending back" : "declining"}:
                </label>
                <Textarea
                  placeholder={
                    activeDialog === "SEND_BACK"
                      ? "Explain what revisions are needed (minimum 20 characters)..."
                      : "Provide a detailed justification for declining this line (minimum 20 characters)..."
                  }
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-[110px] text-xs resize-none"
                  autoFocus
                />
                <div className="flex justify-between items-center text-[11px] pt-1">
                  <span className={comment.trim().length >= 20 ? "text-success font-medium" : "text-text-muted"}>
                    {comment.trim().length >= 20
                      ? "Requirement satisfied"
                      : `${20 - comment.trim().length} more characters required`}
                  </span>
                  <span
                    className={
                      comment.trim().length >= 20
                        ? "text-success font-semibold"
                        : "text-text-muted font-mono"
                    }
                  >
                    {comment.length} / 20 characters minimum
                  </span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveDialog(null)}
              disabled={isDeciding}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={activeDialog === "DECLINE" ? "destructive" : "primary"}
              onClick={handleConfirmDecision}
              disabled={isDeciding || isCommentTooShort}
            >
              {isDeciding
                ? "Processing..."
                : activeDialog === "APPROVE"
                ? "Confirm Approval"
                : activeDialog === "SEND_BACK"
                ? "Send Back Line"
                : "Confirm Decline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
