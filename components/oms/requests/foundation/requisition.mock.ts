/**
 * Resource Request Asynchronous Mock Service
 * 
 * Provides an offline-first, client-side data service backed by localStorage
 * (`oms_resource_requests_v3`) with simulated latency (60-120ms).
 * Strictly mirrors real REST/GraphQL mutations for drop-in backend replacement.
 */

import {
  LineStatus,
  Position,
  RequestLine,
  ResourceRequest,
  StatusEvent,
} from "./requisition.types";
import { INITIAL_RESOURCE_REQUESTS } from "./requisition-seed";
import {
  canTransition,
  createPositionsForApprovedLine,
  deriveRequestStatus,
  normalizeRole,
} from "./line-status-rules";
import { validateLine } from "./validators";
import { buildRoute } from "./route-builder";

const STORAGE_KEY = "oms_resource_requests_v3";
const SIMULATED_LATENCY_MS = 80;

// In-memory store fallback for SSR or environments where window is undefined
let inMemoryStore: ResourceRequest[] = JSON.parse(
  JSON.stringify(INITIAL_RESOURCE_REQUESTS)
);

function delay(ms: number = SIMULATED_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadStore(): ResourceRequest[] {
  if (typeof window === "undefined" || !window.localStorage) {
    return inMemoryStore;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_RESOURCE_REQUESTS)
      );
      return JSON.parse(JSON.stringify(INITIAL_RESOURCE_REQUESTS));
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(INITIAL_RESOURCE_REQUESTS)
    );
    return JSON.parse(JSON.stringify(INITIAL_RESOURCE_REQUESTS));
  } catch (error) {
    console.warn("Failed to load resource requests from localStorage:", error);
    return inMemoryStore;
  }
}

function saveStore(items: ResourceRequest[]): void {
  inMemoryStore = items;
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Failed to write resource requests to localStorage:", error);
    }
  }
}

/**
 * Generates sequential formatted requisition number: REQ-YYYY-####
 */
export function generateRequestNo(year: number = new Date().getFullYear()): string {
  const store = loadStore();
  const yearPrefix = `REQ-${year}-`;
  const existingNumbers = store
    .map((r) => r.requestNo)
    .filter((num) => num && num.startsWith(yearPrefix))
    .map((num) => {
      const parts = num.split("-");
      return parseInt(parts[2], 10);
    })
    .filter((n) => !isNaN(n));

  const nextSequence = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
  return `REQ-${year}-${String(nextSequence).padStart(4, "0")}`;
}

// ============================================================================
// Service Operations
// ============================================================================

/**
 * 1. Lists all resource requests, optionally scoped by requestor ID
 */
export async function listRequests(userId?: string): Promise<ResourceRequest[]> {
  await delay();
  const store = loadStore();
  const list = userId
    ? store.filter((r) => r.requestorId === userId)
    : store;

  // Re-derive status on read
  return list.map((r) => ({
    ...r,
    status: deriveRequestStatus(r.lines),
  }));
}

/**
 * 2. Retrieves a single request by ID or request number
 */
export async function getRequest(idOrNo: string): Promise<ResourceRequest | null> {
  await delay();
  if (!idOrNo) return null;
  const store = loadStore();
  const clean = idOrNo.trim();
  const found = store.find((r) => r.id === clean || r.requestNo === clean);
  if (!found) return null;

  return {
    ...found,
    status: deriveRequestStatus(found.lines),
  };
}

/**
 * 3. Saves or updates a draft request header and general details
 */
export async function saveDraft(
  requestData: Partial<ResourceRequest>
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const now = new Date().toISOString();

  let target: ResourceRequest;

  if (requestData.id) {
    const index = store.findIndex((r) => r.id === requestData.id);
    if (index >= 0) {
      target = {
        ...store[index],
        ...requestData,
        updatedAt: now,
      };
      target.status = deriveRequestStatus(target.lines);
      store[index] = target;
      saveStore(store);
      return target;
    }
  }

  // Create new draft
  const newId = requestData.id || `req-${Date.now()}`;
  const requestNo = requestData.requestNo || generateRequestNo();

  target = {
    id: newId,
    requestNo,
    requestorId: requestData.requestorId || "usr-ahmed",
    requestorName: requestData.requestorName || "Ahmed K.",
    fiscalYearId: requestData.fiscalYearId || "fy-2026",
    roleDetails: requestData.roleDetails || {
      jobTitle: "",
      category: "",
      roleType: "",
      experienceLevel: "",
      keySkills: [],
      niceToHaveSkills: [],
    },
    lines: requestData.lines || [],
    createdAt: now,
    updatedAt: now,
    status: deriveRequestStatus(requestData.lines || []),
  };

  store.unshift(target);
  saveStore(store);
  return target;
}

/**
 * 4. Saves or updates a specific line within a request
 */
export async function saveLine(
  requestId: string,
  line: RequestLine
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const index = store.findIndex((r) => r.id === requestId);
  if (index === -1) {
    throw new Error(`Request with ID ${requestId} not found.`);
  }

  const req = store[index];
  const lineIndex = req.lines.findIndex((l) => l.lineNo === line.lineNo);

  // If new line, ensure route is attached
  let preparedLine = { ...line };
  if (!preparedLine.route || preparedLine.route.length === 0) {
    preparedLine.route = buildRoute(preparedLine, {
      requestorId: req.requestorId,
      requestorName: req.requestorName,
    });
  }

  if (lineIndex >= 0) {
    req.lines[lineIndex] = preparedLine;
  } else {
    // Generate next line number (e.g. L1, L2, L3)
    if (!preparedLine.lineNo) {
      preparedLine.lineNo = `L${req.lines.length + 1}`;
    }
    req.lines.push(preparedLine);
  }

  req.updatedAt = new Date().toISOString();
  req.status = deriveRequestStatus(req.lines);
  store[index] = req;
  saveStore(store);
  return req;
}

/**
 * 5. Deletes a specific line from a request
 */
export async function deleteLine(
  requestId: string,
  lineNo: string
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const index = store.findIndex((r) => r.id === requestId);
  if (index === -1) {
    throw new Error(`Request ${requestId} not found.`);
  }

  const req = store[index];
  req.lines = req.lines.filter((l) => l.lineNo !== lineNo);
  req.updatedAt = new Date().toISOString();
  req.status = deriveRequestStatus(req.lines);
  store[index] = req;
  saveStore(store);
  return req;
}

/**
 * 6. Duplicates an existing line within a request
 */
export async function duplicateLine(
  requestId: string,
  lineNo: string
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const index = store.findIndex((r) => r.id === requestId);
  if (index === -1) {
    throw new Error(`Request ${requestId} not found.`);
  }

  const req = store[index];
  const source = req.lines.find((l) => l.lineNo === lineNo);
  if (!source) {
    throw new Error(`Line ${lineNo} not found.`);
  }

  const newLineNo = `L${req.lines.length + 1}`;
  const duplicated: RequestLine = {
    ...JSON.parse(JSON.stringify(source)),
    lineNo: newLineNo,
    status: "DRAFT",
    positions: [],
    history: [
      {
        id: `evt-${Date.now()}`,
        lineNo: newLineNo,
        from: null,
        to: "DRAFT",
        byName: req.requestorName,
        byRole: "Requestor",
        comment: `Duplicated from line ${lineNo}.`,
        at: new Date().toISOString(),
      },
    ],
  };

  duplicated.route = buildRoute(duplicated, {
    requestorId: req.requestorId,
    requestorName: req.requestorName,
  });

  req.lines.push(duplicated);
  req.updatedAt = new Date().toISOString();
  req.status = deriveRequestStatus(req.lines);
  store[index] = req;
  saveStore(store);
  return req;
}

/**
 * 7. Submits a request (transitions only complete lines from DRAFT to PENDING_DEPT_APPROVAL)
 */
export async function submitRequest(requestId: string): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const index = store.findIndex((r) => r.id === requestId);
  if (index === -1) {
    throw new Error(`Request ${requestId} not found.`);
  }

  const req = store[index];
  if (!req.lines || req.lines.length === 0) {
    throw new Error("Cannot submit a request with no commercial lines.");
  }

  const now = new Date().toISOString();
  let submittedCount = 0;

  for (const line of req.lines) {
    if (line.status === "DRAFT") {
      const validation = validateLine(line);
      if (validation.isValid) {
        line.status = "PENDING_DEPT_APPROVAL";
        submittedCount++;

        // Set first gate (Line Manager) to WAITING
        if (line.route && line.route.length > 0) {
          line.route[0].decision = "WAITING";
        }

        line.history.push({
          id: `evt-${Date.now()}-${line.lineNo}`,
          lineNo: line.lineNo,
          from: "DRAFT",
          to: "PENDING_DEPT_APPROVAL",
          byName: req.requestorName,
          byRole: "Requestor",
          comment: "Submitted for department approval.",
          at: now,
        });
      }
    }
  }

  if (submittedCount === 0) {
    throw new Error("No draft lines passed validation for submission.");
  }

  req.updatedAt = now;
  req.status = deriveRequestStatus(req.lines);
  store[index] = req;
  saveStore(store);
  return req;
}

/**
 * 8. Approver decision on a line (approve, send back, decline, with comment)
 * Supports both object options and positional arguments.
 */
export async function decideLine(
  requestIdOrOptions:
    | string
    | {
        requestId: string;
        lineNo: string;
        actor?: { id: string; name: string; role: string };
        actorId?: string;
        actorName?: string;
        actorRole?: string;
        decision: "APPROVE" | "SEND_BACK" | "DECLINE" | "APPROVED" | "SENT_BACK" | "DECLINED";
        comment?: string;
      },
  lineNoParam?: string,
  actorParam?: { id: string; name: string; role: string },
  decisionParam?: "APPROVE" | "SEND_BACK" | "DECLINE" | "APPROVED" | "SENT_BACK" | "DECLINED",
  commentParam: string = ""
): Promise<ResourceRequest> {
  await delay();

  let reqId: string;
  let targetLineNo: string;
  let actorObj: { id: string; name: string; role: string };
  let rawDecision: string;
  let commentStr: string;

  if (typeof requestIdOrOptions === "object") {
    reqId = requestIdOrOptions.requestId;
    targetLineNo = requestIdOrOptions.lineNo;
    actorObj = requestIdOrOptions.actor || {
      id: requestIdOrOptions.actorId || "usr-system",
      name: requestIdOrOptions.actorName || "Reviewer",
      role: requestIdOrOptions.actorRole || "APPROVER",
    };
    rawDecision = requestIdOrOptions.decision;
    commentStr = requestIdOrOptions.comment || "";
  } else {
    reqId = requestIdOrOptions;
    targetLineNo = lineNoParam || "L1";
    actorObj = actorParam || { id: "usr-system", name: "Reviewer", role: "APPROVER" };
    rawDecision = decisionParam || "APPROVE";
    commentStr = commentParam || "";
  }

  // Normalize decision string
  const decision: "APPROVE" | "SEND_BACK" | "DECLINE" =
    rawDecision === "APPROVED" || rawDecision === "APPROVE"
      ? "APPROVE"
      : rawDecision === "DECLINED" || rawDecision === "DECLINE"
      ? "DECLINE"
      : "SEND_BACK";

  const store = loadStore();
  const reqIndex = store.findIndex((r) => r.id === reqId);
  if (reqIndex === -1) {
    throw new Error(`Request ${reqId} not found.`);
  }

  const req = store[reqIndex];
  const line = req.lines.find((l) => l.lineNo === targetLineNo);
  if (!line) {
    throw new Error(`Line ${targetLineNo} not found in request.`);
  }

  const normalizedRole = normalizeRole(actorObj.role);
  const now = new Date().toISOString();
  const currentStatus = line.status;

  // Department stage: Gate 0 is Line Manager, Gate 1 is Department Head
  if (currentStatus === "PENDING_DEPT_APPROVAL") {
    const lmGate = line.route.find((g: any) => g.stage === "LINE_MANAGER" || g.gate === "LINE_MANAGER");
    const dhGate = line.route.find((g: any) => g.stage === "DEPARTMENT_HEAD" || g.gate === "DEPARTMENT_HEAD");

    // Line Manager decision
    if (normalizedRole === "LINE_MANAGER" || (normalizedRole === "SUPER_ADMIN" && lmGate?.decision === "WAITING")) {
      if (decision === "APPROVE") {
        if (lmGate) {
          lmGate.decision = "APPROVED";
          lmGate.decidedAt = now;
          lmGate.comment = commentStr;
        }
        // Activate Department Head gate
        if (dhGate) {
          dhGate.decision = "WAITING";
        }
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "PENDING_DEPT_APPROVAL",
          byName: actorObj.name,
          byRole: "Line Manager",
          comment: commentStr || "Approved by Line Manager.",
          at: now,
        });
      } else if (decision === "SEND_BACK") {
        if (lmGate) {
          lmGate.decision = "SENT_BACK";
          lmGate.decidedAt = now;
          lmGate.comment = commentStr;
        }
        line.status = "RETURNED_BY_DEPT";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "RETURNED_BY_DEPT",
          byName: actorObj.name,
          byRole: "Line Manager",
          comment: commentStr || "Returned by Line Manager.",
          at: now,
        });
      } else if (decision === "DECLINE") {
        if (lmGate) {
          lmGate.decision = "DECLINED";
          lmGate.decidedAt = now;
          lmGate.comment = commentStr;
        }
        line.status = "REJECTED_BY_DEPT";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "REJECTED_BY_DEPT",
          byName: actorObj.name,
          byRole: "Line Manager",
          comment: commentStr || "Declined by Line Manager.",
          at: now,
        });
      }
    }
    // Department Head decision (Gate 1 must be APPROVED first)
    else if (
      normalizedRole === "DEPARTMENT_HEAD" ||
      (normalizedRole === "SUPER_ADMIN" && lmGate?.decision === "APPROVED")
    ) {
      if (decision === "APPROVE") {
        if (dhGate) {
          dhGate.decision = "APPROVED";
          dhGate.decidedAt = now;
          dhGate.comment = commentStr;
        }
        line.status = "DEPT_APPROVED";

        // Auto-create positions for approved line per specification
        line.positions = createPositionsForApprovedLine(line, req.roleDetails?.jobTitle || req.title || "");

        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "DEPT_APPROVED",
          byName: actorObj.name,
          byRole: "Department Head",
          comment: commentStr || "Authorized by Department Head. Positions auto-created.",
          at: now,
        });
      } else if (decision === "SEND_BACK") {
        if (dhGate) {
          dhGate.decision = "SENT_BACK";
          dhGate.decidedAt = now;
          dhGate.comment = commentStr;
        }
        line.status = "RETURNED_BY_DEPT";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "RETURNED_BY_DEPT",
          byName: actorObj.name,
          byRole: "Department Head",
          comment: commentStr || "Returned by Department Head.",
          at: now,
        });
      } else if (decision === "DECLINE") {
        if (dhGate) {
          dhGate.decision = "DECLINED";
          dhGate.decidedAt = now;
          dhGate.comment = commentStr;
        }
        line.status = "REJECTED_BY_DEPT";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "REJECTED_BY_DEPT",
          byName: actorObj.name,
          byRole: "Department Head",
          comment: commentStr || "Declined by Department Head.",
          at: now,
        });
      }
    }
  }
  // HR Review Stage
  else if (currentStatus === "PENDING_HR_APPROVAL") {
    const hrGate = line.route.find((g) => g.stage === "HR");
    const finGate = line.route.find((g) => g.stage === "FINANCE_INFO");

    if (normalizedRole === "HR" || normalizedRole === "SUPER_ADMIN") {
      if (decision === "APPROVE") {
        if (hrGate) {
          hrGate.decision = "APPROVED";
          hrGate.decidedAt = now;
          hrGate.comment = commentStr;
        }
        // Notify Finance (for information)
        if (finGate) {
          finGate.decision = "NOT_NEEDED";
          finGate.decidedAt = now;
        }
        line.status = "HR_APPROVED";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "HR_APPROVED",
          byName: actorObj.name,
          byRole: "HR Reviewer",
          comment: commentStr || "Endorsed and approved by HR.",
          at: now,
        });
      } else if (decision === "SEND_BACK") {
        if (hrGate) {
          hrGate.decision = "SENT_BACK";
          hrGate.decidedAt = now;
          hrGate.comment = commentStr;
        }
        line.status = "RETURNED_BY_HR";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "RETURNED_BY_HR",
          byName: actorObj.name,
          byRole: "HR Reviewer",
          comment: commentStr || "Returned by HR.",
          at: now,
        });
      } else if (decision === "DECLINE") {
        if (hrGate) {
          hrGate.decision = "DECLINED";
          hrGate.decidedAt = now;
          hrGate.comment = commentStr;
        }
        line.status = "REJECTED_BY_HR";
        line.history.push({
          id: `evt-${Date.now()}`,
          lineNo: targetLineNo,
          from: currentStatus,
          to: "REJECTED_BY_HR",
          byName: actorObj.name,
          byRole: "HR Reviewer",
          comment: commentStr || "Declined by HR.",
          at: now,
        });
      }
    }
  }

  req.updatedAt = now;
  req.status = deriveRequestStatus(req.lines);
  store[reqIndex] = req;
  saveStore(store);
  return req;
}

/**
 * 9. Saves details/attachments of a position under a line
 */
export async function savePosition(
  requestId: string,
  lineNo: string,
  position: Position
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const req = store.find((r) => r.id === requestId);
  if (!req) throw new Error(`Request ${requestId} not found.`);

  const line = req.lines.find((l) => l.lineNo === lineNo);
  if (!line) throw new Error(`Line ${lineNo} not found.`);

  const posIndex = line.positions.findIndex((p) => p.positionNo === position.positionNo);
  if (posIndex >= 0) {
    line.positions[posIndex] = position;
  } else {
    line.positions.push(position);
  }

  req.updatedAt = new Date().toISOString();
  saveStore(store);
  return req;
}

/**
 * 10. Submits a DEPT_APPROVED line to HR (allowed only when every position is complete)
 */
export async function submitLineToHr(
  requestId: string,
  lineNo: string
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const req = store.find((r) => r.id === requestId);
  if (!req) throw new Error(`Request ${requestId} not found.`);

  const line = req.lines.find((l) => l.lineNo === lineNo);
  if (!line) throw new Error(`Line ${lineNo} not found.`);

  if (line.status !== "DEPT_APPROVED" && line.status !== "RETURNED_BY_HR") {
    throw new Error("Line must be DEPT_APPROVED or RETURNED_BY_HR before submitting to HR.");
  }

  const allComplete =
    line.positions.length > 0 && line.positions.every((p) => p.isComplete === true);
  if (!allComplete) {
    throw new Error("Every position must be marked complete before submitting to HR.");
  }

  const now = new Date().toISOString();
  line.status = "PENDING_HR_APPROVAL";

  const hrGate = line.route.find((g) => g.stage === "HR");
  if (hrGate) {
    hrGate.decision = "WAITING";
  }

  line.history.push({
    id: `evt-${Date.now()}`,
    lineNo,
    from: "DEPT_APPROVED",
    to: "PENDING_HR_APPROVAL",
    byName: req.requestorName,
    byRole: "Requestor",
    comment: "Submitted to HR with completed positions.",
    at: now,
  });

  req.updatedAt = now;
  req.status = deriveRequestStatus(req.lines);
  saveStore(store);
  return req;
}

/**
 * 11. Withdraws a line prior to HR approval
 */
export async function withdrawLine(
  requestId: string,
  lineNo: string,
  reason: string = "Withdrawn by Requestor"
): Promise<ResourceRequest> {
  await delay();
  const store = loadStore();
  const req = store.find((r) => r.id === requestId);
  if (!req) throw new Error(`Request ${requestId} not found.`);

  const line = req.lines.find((l) => l.lineNo === lineNo);
  if (!line) throw new Error(`Line ${lineNo} not found.`);

  if (line.status === "HR_APPROVED") {
    throw new Error("Cannot withdraw a line that has already received HR approval.");
  }

  const now = new Date().toISOString();
  const fromStatus = line.status;
  line.status = "WITHDRAWN";

  line.history.push({
    id: `evt-${Date.now()}`,
    lineNo,
    from: fromStatus,
    to: "WITHDRAWN",
    byName: req.requestorName,
    byRole: "Requestor",
    comment: reason,
    at: now,
  });

  req.updatedAt = now;
  req.status = deriveRequestStatus(req.lines);
  saveStore(store);
  return req;
}

/**
 * 12. Calculates pending action count for a user and role
 */
export async function pendingCountForUser(
  userId: string,
  roleInput: string
): Promise<number> {
  await delay();
  const store = loadStore();
  const role = normalizeRole(roleInput);
  let count = 0;

  for (const req of store) {
    for (const line of req.lines) {
      if (line.status === "PENDING_DEPT_APPROVAL") {
        const lmGate = line.route?.find((g: any) => g.stage === "LINE_MANAGER" || g.gate === "LINE_MANAGER");
        const dhGate = line.route?.find((g: any) => g.stage === "DEPARTMENT_HEAD" || g.gate === "DEPARTMENT_HEAD");

        if (role === "LINE_MANAGER" && lmGate?.decision === "WAITING") {
          count++;
        }
        if (
          role === "DEPARTMENT_HEAD" &&
          lmGate?.decision === "APPROVED" &&
          dhGate?.decision === "WAITING"
        ) {
          count++;
        }
      }
      if (line.status === "PENDING_HR_APPROVAL" && role === "HR") {
        count++;
      }
      if (
        (line.status === "RETURNED_BY_DEPT" || line.status === "RETURNED_BY_HR") &&
        role === "REQUESTOR" &&
        req.requestorId === userId
      ) {
        count++;
      }
    }
  }

  return count;
}

export async function listPendingLinesForUser(
  userId: string,
  roleInput: string
): Promise<{ reqId: string; reqNo: string; jobTitle: string; line: any; daysWaiting: number }[]> {
  await delay();
  const store = loadStore();
  const role = normalizeRole(roleInput);
  const results = [];

  for (const req of store) {
    for (const line of req.lines) {
      let isWaiting = false;
      if (line.status === "PENDING_DEPT_APPROVAL") {
        const lmGate = line.route?.find((g: any) => g.stage === "LINE_MANAGER" || g.gate === "LINE_MANAGER");
        const dhGate = line.route?.find((g: any) => g.stage === "DEPARTMENT_HEAD" || g.gate === "DEPARTMENT_HEAD");

        if (role === "LINE_MANAGER" && lmGate?.decision === "WAITING") {
          isWaiting = true;
        }
        if (role === "DEPARTMENT_HEAD" && lmGate?.decision === "APPROVED" && dhGate?.decision === "WAITING") {
          isWaiting = true;
        }
      }
      if (line.status === "PENDING_HR_APPROVAL" && role === "HR") {
        isWaiting = true;
      }
      if ((line.status === "RETURNED_BY_DEPT" || line.status === "RETURNED_BY_HR") && role === "REQUESTOR" && req.requestorId === userId) {
        isWaiting = true;
      }

      if (isWaiting) {
        // Calculate days waiting mock (just random or 1 for preview)
        results.push({
          reqId: req.id,
          reqNo: req.requestNo,
          jobTitle: req.roleDetails?.jobTitle || req.title || "Requisition",
          line: line,
          daysWaiting: Math.floor(Math.random() * 5) + 1,
        });
      }
    }
  }

  return results;
}

/**
 * 13. Retrieves consolidated audit timeline history across request and its lines
 */
export async function getRequestHistory(requestId: string): Promise<StatusEvent[]> {
  await delay();
  const store = loadStore();
  const req = store.find((r) => r.id === requestId);
  if (!req) return [];

  const allEvents: StatusEvent[] = [];
  for (const line of req.lines) {
    allEvents.push(...(line.history || []));
  }

  return allEvents.sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );
}

/**
 * Resets localStorage store back to canonical initial seed data
 */
export function resetMockStorage(): void {
  saveStore(JSON.parse(JSON.stringify(INITIAL_RESOURCE_REQUESTS)));
}
