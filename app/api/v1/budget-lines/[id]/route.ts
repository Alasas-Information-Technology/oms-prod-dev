import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, buildBackendHeaders } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

const BACKEND_BASE_URL = (process.env.BACKEND_BASE_URL || "http://127.0.0.1:4000")
  .replace(/\/+$/, "")
  .replace("://localhost:", "://127.0.0.1:");

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  return proxyToBackend(request, `/api/v1/budget-lines/${id}`);
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  return proxyToBackend(request, `/api/v1/budget-lines/${id}`);
}

/**
 * Handle PUT by forwarding as PATCH to backend since NestJS controller uses @Patch(':id')
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const targetUrl = `${BACKEND_BASE_URL}/api/v1/budget-lines/${id}`;
  const headers = buildBackendHeaders(request);

  try {
    const body = await request.text();
    const backendResponse = await fetch(targetUrl, {
      method: "PATCH",
      headers,
      body,
      cache: "no-store",
    });

    const data = await backendResponse.json();
    if (!backendResponse.ok) {
      return NextResponse.json(data?.error || data || { message: "Backend error" }, {
        status: backendResponse.status,
      });
    }

    if (data && typeof data === "object" && data.success === true && "data" in data) {
      return NextResponse.json(data.data);
    }
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { message: "Failed to communicate with backend service", error: error?.message },
      { status: 502 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  return proxyToBackend(request, `/api/v1/budget-lines/${id}`);
}
