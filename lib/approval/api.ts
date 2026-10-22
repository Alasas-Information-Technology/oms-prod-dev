/**
 * Universal Approval Engine - Frontend API Client
 *
 * Spec: docs/APPROVAL-ENGINE-DESIGN.md (§8, §13)
 */

import axios from "@/lib/api/axios";
import {
  InboxResponse,
  InboxQueryParams,
  InboxCounts,
  InstanceReadResponse,
  TaskDecisionInput,
  SubjectTypeInfo,
  HubInstancesResponse,
  HubSummaryResponse,
  HubQueryParams,
  BulkDecisionInput,
  BulkDecisionResponse,
} from "./types";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Fetch inbox tasks with filters and pagination.
 */
export async function getInbox(params?: InboxQueryParams): Promise<InboxResponse> {
  const query = new URLSearchParams();
  if (params?.view) query.set("view", params.view);
  if (params?.subjectType) query.set("subjectType", params.subjectType);
  if (params?.q) query.set("q", params.q);
  if (params?.overdue) query.set("overdue", "true");
  if (params?.sort) query.set("sort", params.sort);
  if (params?.page) query.set("page", String(params.page));
  if (params?.pageSize) query.set("pageSize", String(params.pageSize));

  const qs = query.toString();
  const url = `/approval/inbox${qs ? `?${qs}` : ""}`;
  const response = await axios.get(url);
  return response.data?.data ?? response.data;
}

/**
 * Fetch inbox badge counts for sidebar and indicators.
 */
export async function getInboxCounts(): Promise<InboxCounts> {
  const response = await axios.get("/approval/inbox/counts");
  return response.data?.data ?? response.data;
}

/**
 * Fetch the approval instance for a given subject (route, timeline, myTask).
 */
export async function getSubjectApproval(
  type: string,
  id: string,
): Promise<InstanceReadResponse> {
  const response = await axios.get(
    `/approval/subjects/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
  );
  return response.data?.data ?? response.data;
}

/**
 * Fetch instance details directly by instance ID.
 */
export async function getInstance(id: string): Promise<InstanceReadResponse> {
  const response = await axios.get(`/approval/instances/${encodeURIComponent(id)}`);
  return response.data?.data ?? response.data;
}

export class TaskConflictError extends Error {
  code = "TASK_CHANGED";
  constructor(message = "This task has already been updated or decided.") {
    super(message);
    this.name = "TaskConflictError";
  }
}

/**
 * Submit an approver decision on a task.
 * Handles 409 TASK_CHANGED conflict by throwing TaskConflictError.
 */
export async function submitDecision(
  taskId: string,
  input: TaskDecisionInput,
  idempotencyKey?: string,
): Promise<InstanceReadResponse> {
  const key = idempotencyKey || generateUUID();
  try {
    const response = await axios.post(
      `/approval/tasks/${encodeURIComponent(taskId)}/decision`,
      input,
      {
        headers: {
          "Idempotency-Key": key,
        },
      },
    );
    return response.data?.data ?? response.data;
  } catch (err: any) {
    if (err?.response?.status === 409) {
      throw new TaskConflictError(
        err?.response?.data?.message || "Task was modified or decided by another user.",
      );
    }
    throw err;
  }
}

/**
 * Administratively cancel an instance (requires APPROVAL_OVERRIDE).
 */
export async function cancelInstance(id: string, reason?: string): Promise<void> {
  await axios.post(`/approval/instances/${encodeURIComponent(id)}/cancel`, {
    reason,
  });
}

/**
 * Fetch available subject types for filtering.
 */
export async function getSubjectTypes(): Promise<SubjectTypeInfo[]> {
  const response = await axios.get("/approval/subject-types");
  return response.data?.data ?? response.data;
}

/**
 * Fetch consolidated Approvals Hub instances.
 * Spec: docs/APPROVALS-HUB-AND-ACTIONS.md (§3.1, §3.2, §3.3)
 */
export async function getHubInstances(params?: HubQueryParams): Promise<HubInstancesResponse> {
  const query = new URLSearchParams();
  if (params?.tab) query.set("tab", params.tab);
  if (params?.subjectType) query.set("subjectType", params.subjectType);
  if (params?.stepKey) query.set("stepKey", params.stepKey);
  if (params?.approverUserId) query.set("approverUserId", params.approverUserId);
  if (params?.orgUnitId) query.set("orgUnitId", params.orgUnitId);
  if (params?.status) query.set("status", params.status);
  if (params?.overdue) query.set("overdue", "true");
  if (params?.q) query.set("q", params.q);
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.groupBy) query.set("groupBy", params.groupBy);
  if (params?.sort) query.set("sort", params.sort);
  if (params?.page) query.set("page", String(params.page));
  if (params?.pageSize) query.set("pageSize", String(params.pageSize));

  const qs = query.toString();
  const url = `/approval/instances${qs ? `?${qs}` : ""}`;
  const response = await axios.get(url);
  return response.data?.data ?? response.data;
}

/**
 * Fetch Approvals Hub KPI strip and tab counts.
 * Accepts identical filters (excluding tab) so KPI figures strictly equal list figures.
 */
export async function getHubSummary(params?: HubQueryParams): Promise<HubSummaryResponse> {
  const query = new URLSearchParams();
  if (params?.subjectType) query.set("subjectType", params.subjectType);
  if (params?.stepKey) query.set("stepKey", params.stepKey);
  if (params?.approverUserId) query.set("approverUserId", params.approverUserId);
  if (params?.orgUnitId) query.set("orgUnitId", params.orgUnitId);
  if (params?.status) query.set("status", params.status);
  if (params?.overdue) query.set("overdue", "true");
  if (params?.q) query.set("q", params.q);
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);

  const qs = query.toString();
  const url = `/approval/instances/summary${qs ? `?${qs}` : ""}`;
  const response = await axios.get(url);
  return response.data?.data ?? response.data;
}

/**
 * Submit bulk approval decisions for up to 25 tasks.
 * Header Idempotency-Key guarantees atomic idempotent execution.
 */
export async function submitBulkDecision(
  input: BulkDecisionInput,
  idempotencyKey?: string,
): Promise<BulkDecisionResponse> {
  const key = idempotencyKey || generateUUID();
  const response = await axios.post("/approval/tasks/bulk-decision", input, {
    headers: {
      "Idempotency-Key": key,
    },
  });
  return response.data?.data ?? response.data;
}

export const getInstances = getHubInstances;

// ─── Settings & Process Versioning API (Section 5, §5.1, §5.2, §5.3) ─────────

export class VersionConflictError extends Error {
  code = "VERSION_CHANGED";
  constructor(
    message = "Process configuration was modified concurrently by another administrator. Please reload to see the latest version.",
  ) {
    super(message);
    this.name = "VersionConflictError";
  }
}

/**
 * Fetch all process definitions.
 */
export async function getProcesses(): Promise<import("./types").ProcessSummaryItem[]> {
  const response = await axios.get("/approval/processes");
  return response.data?.data ?? response.data;
}

/**
 * Fetch specific process version with step details and settings.
 */
export async function getProcessVersion(
  processId: string,
  versionNo: number,
): Promise<import("./types").ProcessVersionDetail> {
  const response = await axios.get(
    `/approval/processes/${encodeURIComponent(processId)}/versions/${versionNo}`,
  );
  return response.data?.data ?? response.data;
}

/**
 * Fetch version history for a process.
 */
export async function getProcessVersions(
  processId: string,
): Promise<import("./types").ProcessVersionHistoryItem[]> {
  const response = await axios.get(
    `/approval/processes/${encodeURIComponent(processId)}/versions`,
  );
  return response.data?.data ?? response.data;
}

/**
 * Clone latest version, apply allowed modifications, and publish as version n+1.
 * Throws VersionConflictError on 409 VERSION_CHANGED.
 */
export async function publishProcessVersion(
  processId: string,
  input: import("./types").PublishProcessVersionInput,
): Promise<import("./types").ProcessVersionDetail> {
  try {
    const response = await axios.post(
      `/approval/processes/${encodeURIComponent(processId)}/versions`,
      input,
    );
    return response.data?.data ?? response.data;
  } catch (err: any) {
    if (err?.response?.status === 409) {
      throw new VersionConflictError(
        err?.response?.data?.message ||
          "Process configuration was changed by another user. Reloading latest configuration.",
      );
    }
    throw err;
  }
}

/**
 * Preview approval route against draft version settings (read-only, zero DB writes).
 */
export async function previewProcess(
  processId: string,
  input: import("./types").PreviewProcessInput,
): Promise<any> {
  const response = await axios.post(
    `/approval/processes/${encodeURIComponent(processId)}/preview`,
    input,
  );
  return response.data?.data ?? response.data;
}

/**
 * Fetch approval engine health, SLA job status, outbox message counts, and overdue approvals.
 */
export async function getApprovalHealth(): Promise<import("./types").ApprovalHealthResponse> {
  const response = await axios.get("/approval/health");
  return response.data?.data ?? response.data;
}

/**
 * Re-queue a failed outbox row.
 */
export async function retryOutbox(
  outboxId: number,
): Promise<import("./types").RetryOutboxResponse> {
  const response = await axios.post(`/approval/outbox/${outboxId}/retry`);
  return response.data?.data ?? response.data;
}


