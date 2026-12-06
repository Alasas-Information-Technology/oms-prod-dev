import {
  NextRequest,
  NextResponse,
} from "next/server";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ path: string[] }>;
};

const BACKEND = (
  process.env.BACKEND_BASE_URL ??
  "http://127.0.0.1:4000"
)
  .replace(/\/+$/, "")
  .replace("://localhost:", "://127.0.0.1:");

const UUID_REGEX =
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function targetPath(path: string[]): string | null {
  if (path.length === 1 && path[0] === "types") {
    return "/api/v1/leave-types";
  }

  if (
    path.length === 2 &&
    path[0] === "types" &&
    UUID_REGEX.test(path[1])
  ) {
    return `/api/v1/leave-types/${path[1]}`;
  }

  if (path[0] === "plans" && path.length === 1) {
    return "/api/v1/leave-plans";
  }

  if (
    path[0] === "plans" &&
    path.length === 2 &&
    UUID_REGEX.test(path[1])
  ) {
    return `/api/v1/leave-plans/${path[1]}`;
  }

  if (path[0] === "eligibility") {
    return path.length === 2
      ? `/api/v1/leave-setup/eligibility/${path[1]}`
      : "/api/v1/leave-setup/eligibility";
  }

  if (path[0] === "holidays") {
    return path.length === 2
      ? `/api/v1/leave-setup/holidays/${path[1]}`
      : "/api/v1/leave-setup/holidays";
  }

  if (path[0] === "schedules") {
    return "/api/v1/leave-setup/schedules";
  }

  if (path[0] === "form-context") {
    return "/api/v1/leave-requests/form-context";
  }

  if (path[0] === "team-availability") {
    return "/api/v1/leave-requests/team-availability";
  }

  if (path[0] === "balances") {
    return "/api/v1/leave-requests/balances/me";
  }

  if (path[0] === "preview") {
    return "/api/v1/leave-requests/preview";
  }

  if (path[0] === "documents") {
    if (path[1] === "upload") {
      return "/api/v1/leave-requests/documents/upload";
    }
    if (path.length === 3) {
      return `/api/v1/leave-requests/documents/${encodeURIComponent(path[1])}/${encodeURIComponent(path[2])}`;
    }
  }

  if (path[0] === "requests") {
    if (path.length === 1) {
      return "/api/v1/leave-requests";
    }
    if (path.length === 2) {
      return `/api/v1/leave-requests/${path[1]}`;
    }
    if (
      path.length === 3 &&
      ["submit", "resubmit", "withdraw", "cancel", "decide"].includes(path[2])
    ) {
      return `/api/v1/leave-requests/${path[1]}/${path[2]}`;
    }
  }

  return null;
}

async function forward(
  request: NextRequest,
  context: Context
) {
  const { path } = await context.params;
  const backendPath = targetPath(path);

  if (!backendPath) {
    return NextResponse.json(
      { message: "Leave API route not found" },
      { status: 404 }
    );
  }

  const token =
    request.cookies.get("oms_access_token")?.value ||
    request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

  const xUserId = request.headers.get("x-user-id");
  const xEmail = request.headers.get("x-email");
  const refreshToken = request.cookies.get("oms_refresh_token")?.value;

  // If access token cookie expired in browser but refresh token cookie is still active,
  // signal 401 TOKEN_EXPIRED so the client transparently refreshes the session cookie and retries.
  const isDocumentDownload =
    path[0] === "documents" && request.method === "GET";
  if (!token && !xUserId && refreshToken && !isDocumentDownload) {
    return NextResponse.json(
      {
        code: "TOKEN_EXPIRED",
        message: "Access token expired",
      },
      { status: 401 }
    );
  }

  const headers = new Headers({
    Accept: "application/json",
  });

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (xUserId) {
    headers.set("x-user-id", xUserId);
  }
  if (xEmail) {
    headers.set("x-email", xEmail);
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }

  const contentType = request.headers.get("content-type") || "";
  const isMultipart = contentType.includes("multipart/form-data");

  if (
    request.method !== "GET" &&
    request.method !== "HEAD"
  ) {
    if (isMultipart) {
      headers.set("Content-Type", contentType);
    } else {
      headers.set("Content-Type", "application/json");
    }
  }

  const searchParams = new URLSearchParams(
    request.nextUrl.searchParams
  );
  searchParams.delete("devBypass");
  const query = searchParams.size
    ? `?${searchParams.toString()}`
    : "";

  try {
    let bodyPayload: BodyInit | undefined = undefined;
    if (request.method !== "GET" && request.method !== "HEAD") {
      bodyPayload = isMultipart
        ? await request.arrayBuffer()
        : await request.text();
    }

    const response = await fetch(
      `${BACKEND}${backendPath}${query}`,
      {
        method: request.method,
        headers,
        cache: "no-store",
        ...(bodyPayload !== undefined ? { body: bodyPayload } : {}),
      }
    );

    if (response.status === 204) {
      return new NextResponse(null, {
        status: 204,
      });
    }

    const respContentType = response.headers.get("content-type") || "";
    if (
      !respContentType.includes("application/json") &&
      path[0] === "documents" &&
      request.method === "GET"
    ) {
      const arrayBuf = await response.arrayBuffer();
      return new NextResponse(arrayBuf, {
        status: response.status,
        headers: {
          "Content-Type": respContentType || "application/octet-stream",
          "Content-Disposition":
            response.headers.get("content-disposition") || "inline",
        },
      });
    }

    const raw = await response.text();

    let result: unknown;

    try {
      result = raw ? JSON.parse(raw) : null;
    } catch {
      result = {
        message: raw || "Unexpected backend response",
      };
    }

    return NextResponse.json(result, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "OMS backend is unavailable" },
      { status: 502 }
    );
  }
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
