
import {
  fetchWithAccess,
} from "@/lib/self-service/fetch-with-access";

import type {
  InboxCounts,
  InboxQueryParams,
  InboxResponse,
  InstanceReadResponse,
  TaskDecisionInput,
} from "@/lib/approval/types";

const BASE = "/api/approval";

export class EmployeeApprovalApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | null,
    message: string,
  ) {
    super(message);
    this.name = "EmployeeApprovalApiError";
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function unwrap(value: unknown): unknown {
  if (
    isRecord(value) &&
    value.success === true &&
    value.data !== undefined
  ) {
    return value.data;
  }

  return value;
}

function getError(
  payload: unknown,
  status: number,
): {
  code: string | null;
  message: string;
} {
  const root = isRecord(payload)
    ? payload
    : {};

  const nested = isRecord(root.error)
    ? root.error
    : {};

  const code =
    typeof root.code === "string"
      ? root.code
      : typeof nested.code === "string"
        ? nested.code
        : null;

  const supplied =
    root.message ?? nested.message;

  const message =
    typeof supplied === "string"
      ? supplied
      : Array.isArray(supplied)
        ? supplied
            .filter(
              (item): item is string =>
                typeof item === "string",
            )
            .join(". ")
        : status === 401
          ? "Your session has expired."
          : status === 403
            ? "You do not have permission to access these approvals."
            : status === 404
              ? "Approval not found or not available to your account."
              : status === 409
                ? "This approval has changed. Reload its details."
                : "Unable to complete the approval request.";

  return { code, message };
}

async function request(
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetchWithAccess(
    `${BASE}${path}`,
    {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body
          ? {
              "Content-Type": "application/json",
            }
          : {}),
        ...init?.headers,
      },
    },
  );

  const payload: unknown =
    await response.json().catch(() => null);

  if (!response.ok) {
    const error = getError(
      payload,
      response.status,
    );

    throw new EmployeeApprovalApiError(
      response.status,
      error.code,
      error.message,
    );
  }

  return unwrap(payload);
}

function ensureUuid(value: string): string {
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuid.test(value)) {
    throw new Error(
      "Invalid approval identifier.",
    );
  }

  return value;
}

function ensureObject(
  value: unknown,
): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(
      "Invalid approval server response.",
    );
  }

  return value;
}

export async function getEmployeeInbox(
  params: InboxQueryParams = {},
): Promise<InboxResponse> {
  const query = new URLSearchParams();

  query.set(
    "view",
    params.view ?? "pending",
  );

  query.set(
    "page",
    String(params.page ?? 1),
  );

  query.set(
    "pageSize",
    String(params.pageSize ?? 10),
  );

  if (params.q?.trim()) {
    query.set("q", params.q.trim());
  }

  if (params.subjectType) {
    query.set(
      "subjectType",
      params.subjectType,
    );
  }

  if (params.overdue) {
    query.set("overdue", "true");
  }

  if (params.sort) {
    query.set("sort", params.sort);
  }

  const value = ensureObject(
    await request(
      `/inbox?${query.toString()}`,
    ),
  );

  if (
    !Array.isArray(value.items) ||
    typeof value.total !== "number"
  ) {
    throw new Error(
      "Invalid employee inbox response.",
    );
  }

  return value as unknown as InboxResponse;
}

export async function getEmployeeInboxCounts():
  Promise<InboxCounts> {
  const value = ensureObject(
    await request("/inbox/counts"),
  );

  if (typeof value.pending !== "number") {
    throw new Error(
      "Invalid approval counts response.",
    );
  }

  return value as unknown as InboxCounts;
}

export async function getEmployeeApprovalInstance(
  instanceId: string,
): Promise<InstanceReadResponse> {
  const id = ensureUuid(instanceId);

  const value = ensureObject(
    await request(
      `/instances/${encodeURIComponent(id)}`,
    ),
  );

  if (
    typeof value.instanceId !== "string" ||
    !Array.isArray(value.route) ||
    !Array.isArray(value.timeline)
  ) {
    throw new Error(
      "Invalid approval details response.",
    );
  }

  return value as unknown as InstanceReadResponse;
}

export async function submitEmployeeApprovalDecision(
  taskId: string,
  input: TaskDecisionInput,
  idempotencyKey: string,
): Promise<InstanceReadResponse> {
  const id = ensureUuid(taskId);
  const key = ensureUuid(idempotencyKey);

  const value = ensureObject(
    await request(
      `/tasks/${encodeURIComponent(id)}/decision`,
      {
        method: "POST",
        headers: {
          "Idempotency-Key": key,
        },
        body: JSON.stringify(input),
      },
    ),
  );

  if (
    typeof value.instanceId !== "string" ||
    !Array.isArray(value.route)
  ) {
    throw new Error(
      "Invalid approval decision response.",
    );
  }

  return value as unknown as InstanceReadResponse;
}

export function newDecisionKey(): string {
  if (
    typeof crypto === "undefined" ||
    typeof crypto.randomUUID !== "function"
  ) {
    throw new Error(
      "Secure approval submission is unavailable in this browser.",
    );
  }

  return crypto.randomUUID();
}
