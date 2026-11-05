export class SelfServiceError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "SelfServiceError";
  }
}

export type ResourceState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "not_connected" }
  | { status: "not_linked" }
  | { status: "forbidden" }
  | { status: "error"; message: string };

export async function selfRequest<T>(
  path: "" | "/home" | "/org" | "/sections/contact",
  options?: {
    method?: "GET" | "PUT";
    body?: object;
    signal?: AbortSignal;
  }
): Promise<T> {
  const response = await fetch(`/api/workforce/me${path}`, {
    method: options?.method ?? "GET",
    ...(options?.body
      ? { body: JSON.stringify(options.body) }
      : {}),
    ...(options?.body
      ? { headers: { "Content-Type": "application/json" } }
      : {}),
    signal: options?.signal,
    credentials: "same-origin",
    cache: "no-store",
  });

  const payload: unknown = await response
    .json()
    .catch(() => ({}));

  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  if (!response.ok) {
    const code =
      typeof record.code === "string"
        ? record.code
        : "REQUEST_FAILED";

    const message =
      typeof record.message === "string"
        ? record.message
        : "Unable to load this information.";

    throw new SelfServiceError(
      response.status,
      code,
      message
    );
  }

  return payload as T;
}

export function toResourceError<T>(
  err: unknown
): ResourceState<T> {
  if (err instanceof SelfServiceError) {
    if (err.code === "NO_EMPLOYEE_LINKED") {
      return { status: "not_linked" };
    }

    if (
      err.status === 404 ||
      err.status === 501 ||
      err.status === 502
    ) {
      return { status: "not_connected" };
    }

    if (err.status === 401 || err.status === 403) {
      return { status: "forbidden" };
    }

    return {
      status: "error",
      message: err.message,
    };
  }

  return {
    status: "error",
    message: "Could not reach the portal. Please try again.",
  };
}

export function asObject(
  value: unknown
): Record<string, unknown> {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function asString(value: unknown): string {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : "";
}

export function asCollection(
  value: unknown
): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter(
        (v) => v && typeof v === "object"
      ) as Record<string, unknown>[]
    : [];
}