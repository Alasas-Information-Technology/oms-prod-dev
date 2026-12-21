import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const VENDOR_COMPLIANCE_CONFIG = {
  allowedMethods: ["GET", "POST", "PUT"],
  allowedPathPrefixes: ["requirements", "review"],
};

function getBackendPath(path: string[]) {
  const safePath = path.map((s) => encodeURIComponent(s)).join("/");
  if (path[0] === "requirements" && path[2] === "impact") return "/api/v1/vendor-compliance/" + safePath;
  // Backend controllers live under /vendor-documents/{requirements,review} rather than /vendor-compliance/*
  return `/api/v1/vendor-documents/${safePath}`;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("GET", path, VENDOR_COMPLIANCE_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("POST", path, VENDOR_COMPLIANCE_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder("PUT", path, VENDOR_COMPLIANCE_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}
