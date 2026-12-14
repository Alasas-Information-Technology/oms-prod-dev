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
export async function getInboxCounts(signal?: AbortSignal): Promise<InboxCounts> {
  const response = await axios.get("/approval/inbox/counts", { signal });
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
  } catch (err) {
    const response = (err as { response?: { status?: number; data?: { message?: string } } } | null)?.response;
    if (response?.status === 409) {
      throw new TaskConflictError(
        response.data?.message || "Task was modified or decided by another user.",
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
export async function getHubInstances(params?: HubQueryParams, signal?: AbortSignal): Promise<HubInstancesResponse> {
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
  const response = await axios.get(url, { signal, timeout: 15000 });
  return response.data?.data ?? response.data;
}

/**
 * Fetch Approvals Hub KPI strip and tab counts.
 * Accepts identical filters (excluding tab) so KPI figures strictly equal list figures.
 */
export async function getHubSummary(params?: HubQueryParams, signal?: AbortSignal): Promise<HubSummaryResponse> {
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
  const response = await axios.get(url, { signal, timeout: 15000 });
  return response.data?.data ?? response.data;
}

/**
 * Submit bulk approval decisions for up to 25 tasks.
 * The idempotency key protects each task when retrying an interrupted response.
 */
export async function submitBulkDecision(
  input: BulkDecisionInput,
  idempotencyKey?: string,
): Promise<BulkDecisionResponse> {
  const key = idempotencyKey || generateUUID();
  type BatchPayload = BulkDecisionResponse | {
    results: BulkDecisionResponse["results"];
    summary: Omit<BulkDecisionResponse, "results">;
  };
  const response = await axios.post<BatchPayload | { data: BatchPayload }>("/approval/tasks/bulk-decision", input, {
    headers: {
      "Idempotency-Key": key,
    },
  });
  const body = "data" in response.data ? response.data.data : response.data;
  return "summary" in body ? { results: body.results, ...body.summary } : body;
}

export const getInstances = getHubInstances;
