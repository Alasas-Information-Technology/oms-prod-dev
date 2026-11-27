import { NextRequest, NextResponse } from "next/server";
import { buildBackendHeaders, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const BACKEND_BASE_URL = (
  process.env.BACKEND_BASE_URL ?? "http://127.0.0.1:4000"
).replace(/\/+$/, "").replace("://localhost:", "://127.0.0.1:");

const VENDOR_SOURCING_CONFIG = {
  allowedMethods: ["GET", "POST", "PATCH", "DELETE"],
  allowedPathPrefixes: ["invitations", "candidates", "drafts"],
};

function getBackendPath(path: string[]) {
  const safePath = path.map((segment) => encodeURIComponent(segment)).join("/");
  return `/api/v1/vendor/sourcing/${safePath}`;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("GET", path, VENDOR_SOURCING_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }

  const backendPath = getBackendPath(path);
  const query = new URLSearchParams(request.nextUrl.searchParams);
  query.delete("devBypass");
  const target = `${BACKEND_BASE_URL}${backendPath}${query.size ? `?${query.toString()}` : ""}`;

  const headers = buildBackendHeaders(request);

  try {
    const response = await fetch(target, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") || "";

    // Handle binary file download (e.g. CV download)
    if (!contentType.includes("application/json") && !contentType.includes("+json")) {
      const arrayBuffer = await response.arrayBuffer();
      const outputHeaders = new Headers();
      if (contentType) outputHeaders.set("Content-Type", contentType);
      const disposition = response.headers.get("content-disposition");
      if (disposition) outputHeaders.set("Content-Disposition", disposition);

      return new NextResponse(arrayBuffer, {
        status: response.status,
        headers: outputHeaders,
      });
    }

    const raw = await response.text();
    let result: unknown;
    try {
      result = raw ? JSON.parse(raw) : null;
    } catch {
      result = { message: raw || "Unexpected backend response" };
    }

    const contentLang = response.headers.get("content-language");
    return NextResponse.json(result, {
      status: response.status,
      headers: contentLang ? { "Content-Language": contentLang } : undefined,
    });
  } catch (error: unknown) {
    console.error("[vendor-sourcing-proxy] GET error:", error);
    return NextResponse.json({ message: (error as Error)?.message || "Failed to reach backend service" }, { status: 502 });
  }
}

async function forwardMutation(
  method: "POST" | "PATCH" | "DELETE",
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder(method, path, VENDOR_SOURCING_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }

  const backendPath = getBackendPath(path);
  const query = new URLSearchParams(request.nextUrl.searchParams);
  query.delete("devBypass");
  const target = `${BACKEND_BASE_URL}${backendPath}${query.size ? `?${query.toString()}` : ""}`;

  const headers = buildBackendHeaders(request);
  const contentType = request.headers.get("content-type") || "";
  const isMultipart = contentType.includes("multipart/form-data");

  try {
    const bodyPayload: BodyInit | undefined =
      method === "DELETE"
        ? undefined
        : isMultipart
          ? await request.arrayBuffer()
          : await request.text();

    const response = await fetch(target, {
      method,
      headers,
      cache: "no-store",
      body: bodyPayload,
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const raw = await response.text();
    let result: unknown;
    try {
      result = raw ? JSON.parse(raw) : null;
    } catch {
      result = { message: raw || "Unexpected backend response" };
    }

    const contentLang = response.headers.get("content-language");
    return NextResponse.json(result, {
      status: response.status,
      headers: contentLang ? { "Content-Language": contentLang } : undefined,
    });
  } catch (error: unknown) {
    console.error(`[vendor-sourcing-proxy] ${method} error:`, error);
    return NextResponse.json({ message: (error as Error)?.message || "Failed to reach backend service" }, { status: 502 });
  }
}

export async function POST(request: NextRequest, context: RouteParams) {
  return forwardMutation("POST", request, context);
}

export async function PATCH(request: NextRequest, context: RouteParams) {
  return forwardMutation("PATCH", request, context);
}

export async function DELETE(request: NextRequest, context: RouteParams) {
  return forwardMutation("DELETE", request, context);
}
