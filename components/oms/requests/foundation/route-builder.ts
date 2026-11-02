/**
 * Approval Route Builder
 * 
 * Generates the full ApprovalGate array for a given RequestLine based on the
 * route pipeline rules defined in route-config.ts.
 */

import { ApprovalGate, RequestLine } from "./requisition.types";
import {
  DEFAULT_APPROVAL_ROUTE_PIPELINE,
  RouteResolutionContext,
} from "./route-config";

/**
 * Builds the ordered approval route for a specific request line.
 * 
 * Returns:
 * 1. Line Manager (Requestor's reporting manager, REQUIRED)
 * 2. Department Head (Head of the line's specific department, REQUIRED)
 * 3. HR (HR Reviewer, REQUIRED)
 * 4. Finance (Finance Controller, FOR_INFORMATION)
 */
export function buildRoute(
  line: RequestLine,
  context?: RouteResolutionContext
): ApprovalGate[] {
  return DEFAULT_APPROVAL_ROUTE_PIPELINE.map((gateDef, index) => {
    const approver = gateDef.resolveApprover(line, context);

    // Initial state: first gate is WAITING, subsequent gates are NOT_YET
    const initialDecision = index === 0 ? "WAITING" : "NOT_YET";

    return {
      gate: gateDef.gate,
      approverName: approver.name,
      approverId: approver.id,
      mode: gateDef.mode,
      decision: initialDecision,
      comment: undefined,
      decidedAt: null,
    };
  });
}
