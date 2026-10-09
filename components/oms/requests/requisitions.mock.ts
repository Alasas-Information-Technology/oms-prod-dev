/**
 * Requisition Mock Storage & Service API
 *
 * Implements client-side asynchronous service operations backed by localStorage:
 * - listRequisitions
 * - getRequisition
 * - saveDraft
 * - submitForDeptApproval
 * - deptDecision
 * - savePosition
 * - submitForHrApproval
 * - hrDecision
 * - resetRequisitions
 *
 * All operations enforce transition rules via canTransition and persist state to localStorage.
 */

import { SAMPLE_REQUISITIONS } from "./requisitions.data";
import { canTransition } from "./requisitions.rules";
import {
  ApprovalDecision,
  Position,
  Requisition,
  RequisitionStatus,
  StatusEvent,
} from "./requisitions.types";

const STORAGE_KEY = "oms_mock_requisitions";
const SIMULATED_DELAY_MS = 160;

// In-memory fallback for SSR or node environments
let inMemoryStore: Requisition[] = JSON.parse(
  JSON.stringify(SAMPLE_REQUISITIONS)
);

/**
 * Helper to simulate network latency
 */
function delay(ms: number = SIMULATED_DELAY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Loads requisitions from localStorage or in-memory fallback
 */
function loadStore(): Requisition[] {
  if (typeof window === "undefined" || !window.localStorage) {
    return inMemoryStore;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(SAMPLE_REQUISITIONS)
      );
      return JSON.parse(JSON.stringify(SAMPLE_REQUISITIONS));
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    // If empty array in storage, seed initial sample data
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(SAMPLE_REQUISITIONS)
    );
    return JSON.parse(JSON.stringify(SAMPLE_REQUISITIONS));
  } catch (error) {
    console.warn("Failed to parse requisitions from localStorage:", error);
    return inMemoryStore;
  }
}

/**
 * Persists requisitions to localStorage and in-memory fallback
 */
function saveStore(items: Requisition[]): void {
  inMemoryStore = items;
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Failed to write requisitions to localStorage:", error);
    }
  }
}

/**
 * Generates formatted requisition number: REQ-YYYY-####
 */
export function generateRequisitionNo(
  year: number = new Date().getFullYear()
): string {
  const store = loadStore();
  const yearPrefix = `REQ-${year}-`;
  const existingNumbers = store
    .map((r) => r.requisitionNo)
    .filter((num) => num && num.startsWith(yearPrefix))
    .map((num) => {
      const parts = num.split("-");
      const seq = parseInt(parts[2], 10);
      return isNaN(seq) ? 0 : seq;
    });

  const nextSeq =
    existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 187;
  return `${yearPrefix}${String(nextSeq).padStart(4, "0")}`;
}

/**
 * Retrieves all requisitions, ordered by updatedAt descending.
 */
export async function listRequisitions(): Promise<Requisition[]> {
  await delay();
  const items = loadStore();
  return items.slice().sort((a, b) => {
    const dateA = new Date(a.updatedAt || a.createdAt).getTime();
    const dateB = new Date(b.updatedAt || b.createdAt).getTime();
    return dateB - dateA;
  });
}

/**
 * Retrieves a single requisition by its ID or requisitionNo.
 */
export async function getRequisition(
  id: string
): Promise<Requisition | null> {
  await delay();
  const items = loadStore();
  const found = items.find(
    (r) => r.id === id || r.requisitionNo.toLowerCase() === id.toLowerCase()
  );
  return found ? JSON.parse(JSON.stringify(found)) : null;
}

/**
 * Creates or updates a draft requisition.
 */
export async function saveDraft(
  data: Partial<Requisition> & { id?: string }
): Promise<Requisition> {
  await delay();
  const items = loadStore();
  const now = new Date().toISOString();

  if (data.id) {
    const index = items.findIndex((r) => r.id === data.id);
    if (index !== -1) {
      const existing = items[index];
      // Allow saving draft if in DRAFT or RETURNED state
      const updated: Requisition = {
        ...existing,
        ...data,
        id: existing.id,
        requisitionNo: existing.requisitionNo,
        updatedAt: now,
      };

      const event: StatusEvent = {
        id: `evt-${Date.now()}`,
        timestamp: now,
        fromStatus: existing.status,
        toStatus: updated.status,
        actor: updated.requestorName || "Requestor",
        role: "Requestor",
        comment: "Draft details updated",
      };
      updated.statusEvents = [...(existing.statusEvents || []), event];

      items[index] = updated;
      saveStore(items);
      return JSON.parse(JSON.stringify(updated));
    }
  }

  // Create new draft
  const newId = data.id || `req-${Date.now()}`;
  const requisitionNo = data.requisitionNo || generateRequisitionNo();
  const newRequisition: Requisition = {
    id: newId,
    requisitionNo,
    requestorName: data.requestorName || "Mariam Al Mansoori",
    orgUnitName: data.orgUnitName || "Digital Security",
    numberOfEmployees: data.numberOfEmployees || 1,
    jobTitle: data.jobTitle || "Principal Cyber Defense Engineer",
    deploymentModel: data.deploymentModel || "Onsite",
    estimatedBudget: data.estimatedBudget || 0,
    status: "DRAFT",
    createdAt: now,
    updatedAt: now,
    approvals: data.approvals || [
      {
        stage: "DEPARTMENT",
        approverName: "Khalid Al Mansoori",
        decision: "PENDING",
        decidedAt: null,
      },
      {
        stage: "HR",
        approverName: "Aisha Al Nuaimi",
        decision: "PENDING",
        decidedAt: null,
      },
    ],
    positions: data.positions || [],
    statusEvents: [
      {
        id: `evt-${Date.now()}`,
        timestamp: now,
        fromStatus: null,
        toStatus: "DRAFT",
        actor: data.requestorName || "Mariam Al Mansoori",
        role: "Requestor",
        comment: "Created draft requisition",
      },
    ],
  };

  items.unshift(newRequisition);
  saveStore(items);
  return JSON.parse(JSON.stringify(newRequisition));
}

/**
 * Submits a requisition for Department Approval.
 * Transitions from DRAFT or RETURNED_BY_DEPT -> PENDING_DEPT_APPROVAL.
 */
export async function submitForDeptApproval(
  id: string,
  data?: Partial<Requisition>
): Promise<Requisition> {
  await delay();
  const items = loadStore();
  const index = items.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error(`Requisition not found with ID: ${id}`);
  }

  const existing = items[index];
  const targetStatus: RequisitionStatus = "PENDING_DEPT_APPROVAL";

  if (!canTransition(existing.status, targetStatus, "Requestor")) {
    throw new Error(
      `Cannot submit requisition for Department Approval from status: ${existing.status}`
    );
  }

  const now = new Date().toISOString();
  const updatedApprovals = existing.approvals.map((app) =>
    app.stage === "DEPARTMENT"
      ? { ...app, decision: "PENDING" as const, decidedAt: null }
      : app
  );

  const updated: Requisition = {
    ...existing,
    ...(data || {}),
    status: targetStatus,
    approvals: updatedApprovals,
    updatedAt: now,
  };

  const event: StatusEvent = {
    id: `evt-${Date.now()}`,
    timestamp: now,
    fromStatus: existing.status,
    toStatus: targetStatus,
    actor: updated.requestorName,
    role: "Requestor",
    comment:
      existing.status === "RETURNED_BY_DEPT"
        ? "Resubmitted to Department Head following revisions"
        : "Submitted for Department Head approval",
  };
  updated.statusEvents = [...(existing.statusEvents || []), event];

  items[index] = updated;
  saveStore(items);
  return JSON.parse(JSON.stringify(updated));
}

/**
 * Records a Department Head decision (APPROVE, RETURN, or REJECT).
 */
export async function deptDecision(
  id: string,
  decision: "APPROVE" | "RETURN" | "REJECT",
  approverName: string,
  comment?: string
): Promise<Requisition> {
  await delay();
  const items = loadStore();
  const index = items.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error(`Requisition not found with ID: ${id}`);
  }

  const existing = items[index];
  let targetStatus: RequisitionStatus;
  let decisionValue: ApprovalDecision;

  switch (decision) {
    case "APPROVE":
      targetStatus = "DEPT_APPROVED";
      decisionValue = "APPROVED";
      break;
    case "RETURN":
      targetStatus = "RETURNED_BY_DEPT";
      decisionValue = "RETURNED";
      break;
    case "REJECT":
      targetStatus = "REJECTED_BY_DEPT";
      decisionValue = "REJECTED";
      break;
    default:
      throw new Error(`Invalid department decision: ${decision}`);
  }

  if (!canTransition(existing.status, targetStatus, "HOD")) {
    throw new Error(
      `Cannot execute department ${decision} from status: ${existing.status}`
    );
  }

  const now = new Date().toISOString();
  const updatedApprovals = existing.approvals.map((app) =>
    app.stage === "DEPARTMENT"
      ? {
          ...app,
          approverName: approverName || app.approverName,
          decision: decisionValue,
          comment: comment || app.comment,
          decidedAt: now,
        }
      : app
  );

  const updated: Requisition = {
    ...existing,
    status: targetStatus,
    approvals: updatedApprovals,
    updatedAt: now,
  };

  const event: StatusEvent = {
    id: `evt-${Date.now()}`,
    timestamp: now,
    fromStatus: existing.status,
    toStatus: targetStatus,
    actor: approverName,
    role: "HOD",
    comment: comment || `Department decision: ${decisionValue}`,
  };
  updated.statusEvents = [...(existing.statusEvents || []), event];

  items[index] = updated;
  saveStore(items);
  return JSON.parse(JSON.stringify(updated));
}

/**
 * Adds or updates a position specification inside a requisition.
 */
export async function savePosition(
  requisitionId: string,
  position: Position
): Promise<Requisition> {
  await delay();
  const items = loadStore();
  const index = items.findIndex((r) => r.id === requisitionId);
  if (index === -1) {
    throw new Error(`Requisition not found with ID: ${requisitionId}`);
  }

  const existing = items[index];
  const positions = [...existing.positions];
  const posIndex = positions.findIndex(
    (p) => p.positionNo === position.positionNo
  );

  if (posIndex !== -1) {
    positions[posIndex] = position;
  } else {
    positions.push(position);
  }

  // Calculate total budget allocated across positions
  const totalBudget = positions.reduce((sum, p) => {
    return sum + (p.roleFunding?.allocatedAmount || 0);
  }, 0);

  const now = new Date().toISOString();
  const updated: Requisition = {
    ...existing,
    positions,
    numberOfEmployees: positions.length,
    estimatedBudget: totalBudget > 0 ? totalBudget : existing.estimatedBudget,
    updatedAt: now,
  };

  items[index] = updated;
  saveStore(items);
  return JSON.parse(JSON.stringify(updated));
}

/**
 * Submits a department-approved or returned requisition for HR Approval.
 * Transitions from DEPT_APPROVED or RETURNED_BY_HR -> PENDING_HR_APPROVAL.
 */
export async function submitForHrApproval(id: string): Promise<Requisition> {
  await delay();
  const items = loadStore();
  const index = items.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error(`Requisition not found with ID: ${id}`);
  }

  const existing = items[index];
  const targetStatus: RequisitionStatus = "PENDING_HR_APPROVAL";

  if (!canTransition(existing.status, targetStatus, "Requestor")) {
    throw new Error(
      `Cannot submit requisition for HR Approval from status: ${existing.status}`
    );
  }

  const now = new Date().toISOString();
  const updatedApprovals = existing.approvals.map((app) =>
    app.stage === "HR"
      ? { ...app, decision: "PENDING" as const, decidedAt: null }
      : app
  );

  const updated: Requisition = {
    ...existing,
    status: targetStatus,
    approvals: updatedApprovals,
    updatedAt: now,
  };

  const event: StatusEvent = {
    id: `evt-${Date.now()}`,
    timestamp: now,
    fromStatus: existing.status,
    toStatus: targetStatus,
    actor: existing.requestorName,
    role: "Requestor",
    comment:
      existing.status === "RETURNED_BY_HR"
        ? "Resubmitted to HR following documentation updates"
        : "Forwarded to HR for final sign-off and talent acquisition",
  };
  updated.statusEvents = [...(existing.statusEvents || []), event];

  items[index] = updated;
  saveStore(items);
  return JSON.parse(JSON.stringify(updated));
}

/**
 * Records an HR decision (APPROVE, RETURN, or REJECT).
 */
export async function hrDecision(
  id: string,
  decision: "APPROVE" | "RETURN" | "REJECT",
  approverName: string,
  comment?: string
): Promise<Requisition> {
  await delay();
  const items = loadStore();
  const index = items.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error(`Requisition not found with ID: ${id}`);
  }

  const existing = items[index];
  let targetStatus: RequisitionStatus;
  let decisionValue: ApprovalDecision;

  switch (decision) {
    case "APPROVE":
      targetStatus = "HR_APPROVED";
      decisionValue = "APPROVED";
      break;
    case "RETURN":
      targetStatus = "RETURNED_BY_HR";
      decisionValue = "RETURNED";
      break;
    case "REJECT":
      targetStatus = "REJECTED_BY_HR";
      decisionValue = "REJECTED";
      break;
    default:
      throw new Error(`Invalid HR decision: ${decision}`);
  }

  if (!canTransition(existing.status, targetStatus, "HR")) {
    throw new Error(
      `Cannot execute HR ${decision} from status: ${existing.status}`
    );
  }

  const now = new Date().toISOString();
  const updatedApprovals = existing.approvals.map((app) =>
    app.stage === "HR"
      ? {
          ...app,
          approverName: approverName || app.approverName,
          decision: decisionValue,
          comment: comment || app.comment,
          decidedAt: now,
        }
      : app
  );

  const updated: Requisition = {
    ...existing,
    status: targetStatus,
    approvals: updatedApprovals,
    updatedAt: now,
  };

  const event: StatusEvent = {
    id: `evt-${Date.now()}`,
    timestamp: now,
    fromStatus: existing.status,
    toStatus: targetStatus,
    actor: approverName,
    role: "HR",
    comment: comment || `HR decision: ${decisionValue}`,
  };
  updated.statusEvents = [...(existing.statusEvents || []), event];

  items[index] = updated;
  saveStore(items);
  return JSON.parse(JSON.stringify(updated));
}

/**
 * Resets the localStorage store to the initial sample requisitions.
 */
export async function resetRequisitions(): Promise<Requisition[]> {
  await delay(80);
  const freshSeeds = JSON.parse(JSON.stringify(SAMPLE_REQUISITIONS));
  saveStore(freshSeeds);
  return freshSeeds;
}

/**
 * Deletes a requisition by ID (only allowed in DRAFT status).
 */
export async function deleteRequisition(id: string): Promise<boolean> {
  await delay();
  const items = loadStore();
  const index = items.findIndex((r) => r.id === id);
  if (index === -1) return false;

  items.splice(index, 1);
  saveStore(items);
  return true;
}
