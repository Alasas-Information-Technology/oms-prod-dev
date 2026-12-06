import { RequisitionPosition } from "@/components/oms/requests/foundation/requisition.types";

/**
 * Validates whether a position is complete.
 * Requires: reporting manager, expected start date, and work location.
 */
export function isPositionComplete(position: RequisitionPosition): { complete: boolean; missing: string[] } {
  const missing: string[] = [];
  
  const hasManager = Boolean(position.reportingManagerName?.trim() || position.reportingManagerId?.trim());
  if (!hasManager) missing.push("Reporting Manager");

  const hasStart = Boolean(position.expectedStart?.trim());
  if (!hasStart) missing.push("Expected Start Date");

  const hasLocation = Boolean(position.workLocation?.code?.trim() || position.workLocation?.label?.trim());
  if (!hasLocation) missing.push("Work Location");

  if (position.fundingAmount !== undefined && position.fundingAmount <= 0) {
    missing.push("Funding Amount");
  }

  return {
    complete: missing.length === 0,
    missing
  };
}

function formatMissingList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/**
 * Formats human-readable explanation of missing fields per position (§4.2 REQUISITION_POSITIONS_INCOMPLETE).
 */
export function formatPositionsMissingMessage(positions: RequisitionPosition[]): string {
  if (!positions || positions.length === 0) {
    return "Cannot send to HR: No positions available on this line.";
  }

  const incomplete = positions.filter((p) => !isPositionComplete(p).complete);
  if (incomplete.length === 0) return "";

  const parts = incomplete.map((p) => {
    const { missing } = isPositionComplete(p);
    const missingStr = missing.length > 0
      ? formatMissingList(missing.map((m) => m.toLowerCase()))
      : "mandatory details";
    return `Position ${p.positionNo} is missing ${missingStr}`;
  });

  return `Cannot send to HR: ${parts.join("; ")}.`;
}

/**
 * Copies details from the specified position (or the first position) to all other positions on the same line.
 */
export function copyToAllPositions(
  positions: RequisitionPosition[],
  source?: number | RequisitionPosition
): RequisitionPosition[] {
  if (!positions || positions.length === 0) return positions;

  let sourcePos: RequisitionPosition;
  if (!source || typeof source === "number") {
    const idx = typeof source === "number" ? source : 0;
    sourcePos = positions[idx] || positions[0];
  } else {
    sourcePos = source;
  }

  const { complete } = isPositionComplete(sourcePos);

  return positions.map((p) => {
    if (p.positionNo === sourcePos.positionNo && p.positionId === sourcePos.positionId) {
      return {
        ...p,
        ...sourcePos,
        isComplete: complete,
      };
    }
    return {
      ...p,
      reportingManagerId: sourcePos.reportingManagerId,
      reportingManagerName: sourcePos.reportingManagerName,
      expectedStart: sourcePos.expectedStart,
      workLocation: sourcePos.workLocation ? { ...sourcePos.workLocation } : undefined,
      fundingBudgetLineId: sourcePos.fundingBudgetLineId || p.fundingBudgetLineId,
      fundingBudgetLineName: sourcePos.fundingBudgetLineName || p.fundingBudgetLineName,
      fundingAmount: sourcePos.fundingAmount !== undefined ? sourcePos.fundingAmount : p.fundingAmount,
      attachments: sourcePos.attachments ? [...sourcePos.attachments] : (p.attachments || []),
      attachmentIds: sourcePos.attachmentIds ? [...sourcePos.attachmentIds] : (p.attachmentIds || []),
      details: sourcePos.details ? { ...p.details, ...sourcePos.details } : p.details,
      roleFunding: sourcePos.roleFunding ? { ...p.roleFunding, ...sourcePos.roleFunding } : p.roleFunding,
      isComplete: complete,
    };
  });
}

/**
 * Validates if a line can be sent to HR based on position completeness.
 */
export function canSendLineToHR(positions: RequisitionPosition[]): { canSend: boolean; message: string } {
  if (!positions || positions.length === 0) {
    return { canSend: false, message: "Cannot send to HR: No positions available on this line." };
  }

  const allComplete = positions.every((p) => isPositionComplete(p).complete);

  if (allComplete) {
    return { canSend: true, message: "" };
  }

  return {
    canSend: false,
    message: formatPositionsMissingMessage(positions),
  };
}
