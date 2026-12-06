import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const SOURCING_CONFIG = {
  allowedMethods: ["GET", "POST", "PUT", "DELETE"],
  allowedPathPrefixes: ["cases", "lookup", "settings", "candidates", "overview"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/sourcing/${safePath}`;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("GET", path, SOURCING_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("POST", path, SOURCING_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("PUT", path, SOURCING_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("DELETE", path, SOURCING_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}
