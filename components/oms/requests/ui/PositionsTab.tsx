"use client";

import React, { useState } from "react";
import {
  RequisitionDetail,
  RequisitionLine,
  RequisitionPosition,
} from "@/components/oms/requests/foundation/requisition.types";
import { Button } from "@/components/ui/button";
import { PositionDrawer } from "./PositionDrawer";
import { cn } from "@/lib/utils";
import {
  Send,
  Copy,
  AlertCircle,
  CheckCircle2,
  Lock,
  Clock,
  User,
  Calendar,
  MapPin,
  Coins,
  Paperclip,
} from "lucide-react";
import {
  positionsComplete,
  formatPositionsMissingMessage,
  isPositionComplete,
  copyToAllPositions,
  createPositionsOnHodApproval,
} from "@/lib/requisition/mock-service";
import { useSendToHr, useUpdatePosition } from "@/lib/requisition/api";

interface PositionsTabProps {
  request: RequisitionDetail;
  personaRole: string;
}

export function PositionsTab({ request, personaRole }: PositionsTabProps) {
  const [selectedPosition, setSelectedPosition] = useState<RequisitionPosition | null>(null);
  const [selectedLine, setSelectedLine] = useState<RequisitionLine | null>(null);
  const [errorMessage, setErrorMessage] = useState<Record<string, string>>({});

  const { send: sendToHr, isSending } = useSendToHr();
  const { update: updatePosition } = useUpdatePosition();

  // Eligible lines that have positions or have reached department approval
  const eligibleLines = request.lines.filter(
    (l) =>
      l.status === "DEPT_APPROVED" ||
      l.status === "POSITIONS_PENDING" ||
      l.status === "PENDING_HR" ||
      l.status === "HR_APPROVED" ||
      (l.positions && l.positions.length > 0)
  );

  const handleCopyAllOnLine = async (line: RequisitionLine) => {
    const positions = line.positions || [];
    if (positions.length <= 1) return;

    // Pick first completed position or the first position as source
    const source = positions.find((p) => isPositionComplete(p).complete) || positions[0];

    const lineKey = line.lineId || String(line.lineNo);

    try {
      await updatePosition({
        requestId: request.requestId || request.id,
        lineId: lineKey,
        position: source,
        copyToAll: true,
      });
    } catch (err: any) {
      console.error("Failed to copy positions", err);
    }
  };

  const handleSendToHR = async (line: RequisitionLine) => {
    const lineKey = line.lineId || String(line.lineNo);
    setErrorMessage((prev) => ({ ...prev, [lineKey]: "" }));

    try {
      const result = await sendToHr({
        requestId: request.requestId || request.id,
        lineId: lineKey,
        personaRole,
      });

      if (result.skipped) {
        console.log("Duplicate request skipped by double-click guard");
      }
    } catch (err: any) {
      setErrorMessage((prev) => ({
        ...prev,
        [lineKey]: err.message || "Failed to send line to HR",
      }));
    }
  };

  const handleSavePosition = async (
    updatedPos: RequisitionPosition,
    copyToAll = false
  ) => {
    if (!selectedLine) return;
    const selectedLineKey = selectedLine.lineId || String(selectedLine.lineNo);
    try {
      await updatePosition({
        requestId: request.requestId || request.id,
        lineId: selectedLineKey,
        position: updatedPos,
        copyToAll,
      });
    } catch (err: any) {
      console.error("Failed to update position", err);
    }
  };

  if (eligibleLines.length === 0) {
    return (
      <div className="p-10 border border-dashed border-border rounded-lg bg-surface text-center flex flex-col items-center justify-center">
        <Clock className="w-10 h-10 text-text-muted mb-3" />
        <h3 className="font-bold text-base text-foreground">Positions Pending</h3>
        <p className="text-text-secondary text-sm max-w-md mt-1 mb-2">
          Position details appear once a line item is approved by the Head of Department.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {eligibleLines.map((line) => {
        // Ensure positions exist for this line
        const positions: RequisitionPosition[] =
          line.positions && line.positions.length > 0
            ? line.positions
            : createPositionsOnHodApproval(
                line.lineId || String(line.lineNo),
                line.numberOfPositions || line.commercials?.numberOfPeople || 1
              );

        const isHandedOver = line.status === "HR_APPROVED";
        const isWithHr = line.status === "PENDING_HR";
        const isRequesterOrDelegate =
          personaRole === "Requestor" || personaRole === "Delegate";
        
        // Permissions: Only requester/delegates edit, everyone read-only once Handed over (4.5)
        const canEdit = isRequesterOrDelegate && !isHandedOver && !isWithHr;

        // Completeness checks
        const arePositionsComplete = positionsComplete(positions);
        const missingDetailsMessage = !arePositionsComplete
          ? formatPositionsMissingMessage(positions)
          : "";
        const readyCount = positions.filter((p) => p.isComplete).length;

        return (
          <div
            key={line.lineId || line.lineNo}
            className="border border-border rounded-xl bg-surface p-6 shadow-sm space-y-6"
          >
            {/* Line Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/70 pb-5">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold text-foreground">
                    Line {line.lineNo} · {line.designation?.name || "Candidate Position"}
                  </h3>
                  
                  {isHandedOver ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success/15 text-success border border-success/30">
                      <Lock className="w-3 h-3" />
                      Handed over to Procurement
                    </span>
                  ) : isWithHr ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/30">
                      <Clock className="w-3 h-3" />
                      With HR (Aisha Al Nuaimi)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success/10 text-success border border-success/20">
                      <CheckCircle2 className="w-3 h-3" />
                      Department approved
                    </span>
                  )}
                </div>

                <p className="text-xs text-text-secondary mt-1">
                  {readyCount} of {positions.length} positions ready · {line.deployment?.name || "Hybrid"} · Grade {line.grade?.code || "G6"}
                </p>
              </div>

              {/* Line Header Actions */}
              <div className="flex flex-wrap items-center gap-3">
                {canEdit && positions.length > 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyAllOnLine(line)}
                    className="gap-1.5 text-xs"
                    title="Copy details from first completed position to all sibling positions"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy to all positions on this line
                  </Button>
                )}

                {canEdit && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleSendToHR(line)}
                    disabled={!arePositionsComplete || isSending}
                    className="gap-2 text-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSending ? "Sending..." : "Send to HR"}
                  </Button>
                )}
              </div>
            </div>

            {/* Incomplete Reason Alert */}
            {canEdit && !arePositionsComplete && (
              <div className="flex items-start gap-2.5 p-3.5 bg-warning/10 border border-warning/30 rounded-lg text-xs text-text-primary">
                <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-warning-text block mb-0.5">
                    Position details incomplete
                  </span>
                  <span>{missingDetailsMessage}</span>
                </div>
              </div>
            )}

            {/* Error Message from Failed Action */}
            {errorMessage[line.lineId || String(line.lineNo)] && (
              <div className="flex items-center gap-2 p-3 bg-danger/10 border border-danger/30 rounded-lg text-xs text-danger">
                <AlertCircle className="w-4 h-4 text-danger shrink-0" />
                <span>{errorMessage[line.lineId || String(line.lineNo)]}</span>
              </div>
            )}

            {/* Handed Over Lock Banner (§4.5) */}
            {isHandedOver && (
              <div className="flex items-center gap-2.5 p-3.5 bg-surface-2 border border-border rounded-lg text-xs text-text-secondary">
                <Lock className="w-4 h-4 text-text-secondary shrink-0" />
                <span>
                  Approved by HR. Changes after approval are not part of this request.
                </span>
              </div>
            )}

            {/* With HR Notice */}
            {isWithHr && !isHandedOver && (
              <div className="flex items-center gap-2.5 p-3.5 bg-primary/10 border border-primary/20 rounded-lg text-xs text-primary">
                <Clock className="w-4 h-4 text-primary shrink-0" />
                <span>
                  This line is currently with HR for review and hand-over. Changes are locked while under review.
                </span>
              </div>
            )}

            {/* Positions Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {positions.map((pos) => {
                const posComplete = pos.isComplete;
                return (
                  <div
                    key={pos.positionId || pos.positionNo}
                    className={cn(
                      "border rounded-xl p-5 bg-background hover:border-primary/40 transition-all flex flex-col justify-between shadow-xs",
                      posComplete ? "border-border" : "border-warning/40 bg-warning/5"
                    )}
                  >
                    <div className="space-y-3">
                      {/* Card Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "w-2.5 h-2.5 rounded-full shrink-0",
                              posComplete ? "bg-success" : "bg-warning"
                            )}
                            title={posComplete ? "Complete" : "Incomplete"}
                          />
                          <span className="font-bold text-sm text-foreground">
                            Position {pos.positionNo} of {positions.length}
                          </span>
                        </div>

                        {posComplete ? (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-success/15 text-success">
                            Ready
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-warning/15 text-warning">
                            Needs details
                          </span>
                        )}
                      </div>

                      {/* Details summary */}
                      <div className="space-y-2 pt-2 border-t border-border/40 text-xs">
                        <div className="flex items-center gap-2 text-text-secondary">
                          <User className="w-3.5 h-3.5 text-text-muted shrink-0" />
                          <span className="truncate">
                            {pos.reportingManagerName || "No manager assigned"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-text-secondary">
                          <Calendar className="w-3.5 h-3.5 text-text-muted shrink-0" />
                          <span>{pos.expectedStart || "Start date not set"}</span>
                        </div>

                        <div className="flex items-center gap-2 text-text-secondary">
                          <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" />
                          <span className="truncate">
                            {pos.workLocation?.label || pos.workLocation?.code || "Location not set"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-text-secondary">
                          <Coins className="w-3.5 h-3.5 text-text-muted shrink-0" />
                          <span>
                            {pos.fundingAmount
                              ? `AED ${(pos.fundingAmount / 100).toLocaleString()}`
                              : "Not allocated"}
                          </span>
                        </div>

                        {pos.attachments && pos.attachments.length > 0 && (
                          <div className="flex items-center gap-2 text-text-secondary">
                            <Paperclip className="w-3.5 h-3.5 text-text-muted shrink-0" />
                            <span>{pos.attachments.length} attachment(s)</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Action */}
                    <div className="pt-4 mt-2 border-t border-border/40">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedLine(line);
                          setSelectedPosition(pos);
                        }}
                        className="w-full text-xs font-semibold hover:border-primary"
                      >
                        {canEdit ? (posComplete ? "Edit details" : "Fill details") : "View details"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Position Drawer */}
      <PositionDrawer
        position={selectedPosition}
        line={selectedLine}
        open={Boolean(selectedPosition)}
        onClose={() => {
          setSelectedPosition(null);
          setSelectedLine(null);
        }}
        onSave={handleSavePosition}
        readOnly={
          !selectedLine ||
          selectedLine.status === "HR_APPROVED" ||
          selectedLine.status === "PENDING_HR" ||
          (personaRole !== "Requestor" && personaRole !== "Delegate")
        }
      />
    </div>
  );
}
