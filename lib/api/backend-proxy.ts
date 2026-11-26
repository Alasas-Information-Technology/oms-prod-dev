
import {
  NextRequest,
  NextResponse,
} from "next/server";

const BACKEND_BASE_URL = (
  process.env.BACKEND_BASE_URL ??
  "http://127.0.0.1:4000"
).replace(/\/+$/, "").replace("://localhost:", "://127.0.0.1:");

/**
 * Only use the token issued by the real
 * OMS login / refresh flow.
 *
 * Do not mint JWTs from client headers.
 */
export function buildBackendHeaders(
  request: NextRequest
): Headers {
  const headers = new Headers();

  const accessToken =
    request.cookies.get("oms_access_token")?.value;

  const authorization =
    request.headers.get("authorization");

  if (accessToken) {
    headers.set(
      "Authorization",
      `Bearer ${accessToken}`
    );
  } else if (
    authorization?.startsWith("Bearer ")
  ) {
    headers.set(
      "Authorization",
      authorization
    );
  }

  const allowedHeaders = [
    "content-type",
    "accept",
    "accept-language",
    "idempotency-key",
    "x-correlation-id",
    "user-agent",
  ];

  for (const name of allowedHeaders) {
    const value =
      request.headers.get(name);

    if (value) {
      headers.set(name, value);
    }
  }

  return headers;
}

export interface ForwarderConfig {
  allowedMethods: string[];
  allowedPathPrefixes?: string[];
}

export function validateForwarder(
  method: string,
  path: string[] | undefined,
  config: ForwarderConfig
): { ok: boolean; status?: number; message?: string } {
  if (!config.allowedMethods.includes(method.toUpperCase())) {
    return { ok: false, status: 405, message: `Method ${method} not allowed for this forwarder.` };
  }
  if (config.allowedPathPrefixes && config.allowedPathPrefixes.length > 0) {
    const prefix = path && path.length > 0 ? path[0]?.toLowerCase() : "";
    if (prefix && !config.allowedPathPrefixes.includes(prefix)) {
      return { ok: false, status: 404, message: `Route /${(path || []).join('/')} not found in forwarder allow-list.` };
    }
  }
  return { ok: true };
}

export async function proxyToBackend(
  request: NextRequest,
  backendPath: string,
  options?: {
    unwrapEnvelope?: boolean;
    preserveStatus?: boolean;
  }
): Promise<NextResponse> {
  console.log("🚀 ~ proxyToBackend ~ backendPath:", backendPath)


  const query =
    new URLSearchParams(
      request.nextUrl.searchParams
    );

  query.delete("devBypass");

  const target =
    `${BACKEND_BASE_URL}${backendPath}` +
    (query.size ? `?${query.toString()}` : "");

  const headers =
    buildBackendHeaders(request);

  const isMultipart = headers.get("content-type")?.startsWith("multipart/form-data");

  try {
    const response = await fetch(
      target,
      {
        method: request.method,
        headers,
        cache: "no-store",
        ...(
          request.method !== "GET" &&
            request.method !== "HEAD"
            ? {
              body:
                isMultipart ? await request.arrayBuffer() : await request.text(),
            }
            : {}
        ),
      }
    );

    if (response.status === 204) {
      return new NextResponse(null, {
        status: 204,
      });
    }

    const contentType =
      response.headers.get("content-type") ?? "";

    // Preserve files and other binary responses.
    if (
      !contentType.includes("application/json") &&
      !contentType.includes("+json")
    ) {
      const outputHeaders = new Headers();

      if (contentType) {
        outputHeaders.set(
          "Content-Type",
          contentType
        );
      }

      const disposition =
        response.headers.get(
          "content-disposition"
        );

      if (disposition) {
        outputHeaders.set(
          "Content-Disposition",
          disposition
        );
      }

      return new NextResponse(
        await response.arrayBuffer(),
        {
          status: response.status,
          headers: outputHeaders,
        }
      );
    }

    const payload: unknown =
      await response.json();

    const object =
      payload &&
        typeof payload === "object"
        ? payload as Record<string, unknown>
        : null;

    if (!response.ok) {
      return NextResponse.json(
        object?.error ??
        payload ??
        { message: "Backend error" },
        { status: response.status }
      );
    }

    const contentLang = response.headers.get("content-language");
    const jsonInit = {
      headers: contentLang ? { "Content-Language": contentLang } : undefined,
      status: options?.preserveStatus ? response.status : undefined,
    };

    const unwrap =
      options?.unwrapEnvelope !== false;

    if (
      unwrap &&
      object?.success === true &&
      "data" in object
    ) {
      return NextResponse.json(
        object.data,
        jsonInit,
      );
    }

    return NextResponse.json(
      payload,
      jsonInit,
    );
  } catch {
    return NextResponse.json(
      {
        message:
          "Failed to communicate with OMS backend.",
      },
      { status: 502 }
    );
  }
}

export async function proxySSEToBackend(
  request: NextRequest,
  backendPath: string
): Promise<Response> {
  const target =
    `${BACKEND_BASE_URL}${backendPath}` +
    request.nextUrl.search;

  try {
    const backendResponse = await fetch(
      target,
      {
        method: "GET",
        headers:
          buildBackendHeaders(request),
        cache: "no-store",
      }
    );

    if (
      !backendResponse.ok ||
      !backendResponse.body
    ) {
      return new Response(
        "Cannot establish event stream",
        {
          status:
            backendResponse.status || 502,
        }
      );
    }

    return new Response(
      backendResponse.body,
      {
        headers: {
          "Content-Type":
            "text/event-stream",
          "Cache-Control":
            "no-cache, no-transform",
          Connection:
            "keep-alive",
          "X-Accel-Buffering":
            "no",
        },
      }
    );
  } catch {
    return new Response(
      "Cannot connect to backend events",
      { status: 502 }
    );
  }
}
