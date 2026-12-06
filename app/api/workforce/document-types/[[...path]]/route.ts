import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND = (
  process.env.BACKEND_BASE_URL || "http://localhost:4000"
).replace(/\/+$/, "");

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

async function forward(
  request: NextRequest,
  context: RouteContext
): Promise<Response> {
  const { path = [] } = await context.params;

  if (
    path.some(
      (part) => !part || part === "." || part === ".." || /[\\/]/.test(part)
    )
  ) {
    return NextResponse.json(
      { message: "Invalid route parameter" },
      { status: 400 }
    );
  }

  const token =
    request.cookies.get("oms_access_token")?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return NextResponse.json(
      { message: "Please log in to OMS." },
      { status: 401 }
    );
  }

  const endpoint = ["api", "v1", "workforce", "document-types", ...path]
    .map(encodeURIComponent)
    .join("/");

  const target = `${BACKEND}/${endpoint}${request.nextUrl.search}`;

  const headers = new Headers({
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  });

  if (["POST", "PUT", "PATCH"].includes(request.method)) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(target, {
      method: request.method,
      headers,
      body: ["POST", "PUT", "PATCH", "DELETE"].includes(request.method)
        ? await request.text()
        : undefined,
      cache: "no-store",
      redirect: "manual",
    });

    const resultHeaders = new Headers({
      "Cache-Control": response.headers.get("cache-control") || "no-store",
      "X-Content-Type-Options": "nosniff",
    });

    const contentType = response.headers.get("content-type");
    if (contentType) {
      resultHeaders.set("Content-Type", contentType);
    }

    return new Response(response.body, {
      status: response.status,
      headers: resultHeaders,
    });
  } catch {
    return NextResponse.json(
      { message: "Document types service unavailable" },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

