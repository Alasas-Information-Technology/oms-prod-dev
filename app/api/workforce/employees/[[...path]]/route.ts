import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND = (
  process.env.BACKEND_BASE_URL ||
  "http://127.0.0.1:4000"
).replace(/\/+$/, "").replace("://localhost:", "://127.0.0.1:");

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

function allowed(path: string[], method: string): boolean {
  if (path.length === 1 && path[0] === 'check-work-email') return method === 'GET';
  if (path.length === 2 && path[0] === 'portal-access' && path[1] === 'bulk') return method === 'POST';
  if (path.length === 2 && path[1] === 'portal-access') return method === 'GET';
  if (path.length === 3 && path[1] === 'portal-access' && ['invitation', 'disable', 'enable', 'change-email', 'correct-code'].includes(path[2])) return method === 'POST';
  if (path.length === 0) {
    return method === "GET" || method === "POST";
  }

  if (
    path.length === 1 &&
    [
      "kpis",
      "filter-options",
      "meta",
      "lookups",
      "me",
      "export",
    ].includes(path[0])
  ) {
    return method === "GET";
  }

  if (path.length === 1) {
    return ["GET", "PUT", "DELETE"].includes(method);
  }

  if (path.length === 2) {
    if (
      [
        "assignments",
        "org-context",
        "versions",
        "overview",
        "org-chart",
        "documents",
        "photo",
      ].includes(path[1])
    ) {
      if (path[1] === "photo") {
        return ["GET", "PUT", "DELETE"].includes(method);
      }
      return method === "GET" || (path[1] === "documents" && method === "POST");
    }
    if (["rollback", "reinstate"].includes(path[1])) {
      return method === "POST";
    }
    if (method === "POST") {
      return true;
    }
  }

  if (path.length === 3) {
    if (path[1] === "documents") {
      if (path[2] === "requirements") {
        return method === "GET";
      }
      return ["PUT", "DELETE"].includes(method);
    }
    if (path[1] === "versions") {
      return method === "GET";
    }
    if (path[1] === "history") {
      return method === "GET";
    }
    if (path[1] === "rollback" && path[2] === "preview") {
      return method === "POST";
    }
    if (path[1] === "sections") {
      return method === "PUT";
    }
    return ["PUT", "DELETE"].includes(method);
  }

  if (path.length === 4) {
    if (path[1] === "documents" && path[3] === "versions") {
      return method === "GET";
    }
    if (path[1] === "versions" && ["diff", "verify"].includes(path[3])) {
      return method === "GET";
    }
    if (path[1] === "sections" && path[3] === "complete") {
      return method === "PUT";
    }
    if (path[1] === "sections" && path[3] === "items") {
      return method === "POST";
    }
    if (path[1] === "sections" && path[3] === "scheduled") {
      return method === "DELETE";
    }
    if (path[3] === "scheduled") {
      return method === "DELETE";
    }
    if (path[1] === "sections") {
      return ["PUT", "DELETE"].includes(method);
    }
  }

  if (path.length === 5) {
    if (
      path[1] === "documents" &&
      path[2] === "files" &&
      ["download", "preview"].includes(path[4])
    ) {
      return method === "GET";
    }
    if (path[1] === "sections" && path[4] === "scheduled") {
      return method === "DELETE";
    }
  }

  return false;
}

async function forward(
  request: NextRequest,
  context: RouteContext
): Promise<Response> {
  const { path = [] } = await context.params;

  if (
    path.some(
      (part) =>
        !part ||
        part === "." ||
        part === ".." ||
        /[\\/]/.test(part)
    ) ||
    !allowed(path, request.method)
  ) {
    return NextResponse.json(
      { message: "Employee endpoint not supported" },
      { status: 404 }
    );
  }

  // Only use the real OMS login session.
  // Never create development JWTs or trust identity headers.
  const token =
    request.cookies.get("oms_access_token")?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return NextResponse.json(
      { message: "Please log in to OMS." },
      { status: 401 }
    );
  }

  const endpoint = [
    "api",
    "v1",
    "workforce",
    "employees",
    ...path,
  ]
    .map(encodeURIComponent)
    .join("/");

  const target = `${BACKEND}/${endpoint}${request.nextUrl.search}`;

  const headers = new Headers({
    Authorization: `Bearer ${token}`,
  });

  headers.set(
    "Accept",
    path[0] === "export"
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : "application/json"
  );

  if (["POST", "PUT", "DELETE"].includes(request.method)) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(target, {
      method: request.method,
      headers,
      body: ["POST", "PUT", "DELETE"].includes(request.method)
        ? await request.text()
        : undefined,
      cache: "no-store",
      redirect: "manual",
    });

    const resultHeaders = new Headers({
      "Cache-Control": response.headers.get("cache-control") || "no-store",
      "X-Content-Type-Options": "nosniff",
    });

    const etag = response.headers.get("etag");
    if (etag) {
      resultHeaders.set("ETag", etag);
    }

    const contentType = response.headers.get("content-type");

    if (contentType) {
      resultHeaders.set("Content-Type", contentType);
    }

    const disposition = response.headers.get(
      "content-disposition"
    );

    if (disposition) {
      resultHeaders.set("Content-Disposition", disposition);
    }

    return new Response(response.body, {
      status: response.status,
      headers: resultHeaders,
    });
  } catch {
    return NextResponse.json(
      { message: "Employee service unavailable" },
      { status: 502 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  return forward(request, context);
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  return forward(request, context);
}

export async function PUT(
  request: NextRequest,
  context: RouteContext
) {
  return forward(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  return forward(request, context);
}