import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const REQUISITION_CONFIG = {
  allowedMethods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  allowedPathPrefixes: ["requisitions", "templates", "approvals", "workflow", "budget", "salary-grade", "reports", "settings", "catalog", "request-catalog", "requests", "drafts", "preview", "designations", "functional-areas", "job-descriptions"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/requisition/${safePath}`;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("GET", path, REQUISITION_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("POST", path, REQUISITION_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  if (path.length === 3 && path[0] === "requests" && path[2] === "extract") {
    const body: unknown = await request.clone().json().catch(() => null);
    if (body && typeof body === "object" && "jdAdditionalText" in body && typeof body.jdAdditionalText === "string") {
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      const { jdAdditionalText, ...fields } = body;
      const legacyBody = JSON.stringify({ ...fields, needText: jdAdditionalText });
      return proxyToBackend(new NextRequest(request.url, { method: "POST", headers, body: legacyBody }), getBackendPath(path));
    }
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("PATCH", path, REQUISITION_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function PUT(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("PUT", path, REQUISITION_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("DELETE", path, REQUISITION_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}
