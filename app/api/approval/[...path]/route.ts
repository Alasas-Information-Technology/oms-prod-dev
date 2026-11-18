import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const APPROVAL_CONFIG = {
  allowedMethods: ["GET", "POST", "PATCH"],
  allowedPathPrefixes: ["tasks", "instances", "history", "actions", "delegations", "clarifications", "matrix", "inbox", "subjects"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/approval/${safePath}`;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("GET", path, APPROVAL_CONFIG);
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
  const validation = validateForwarder("POST", path, APPROVAL_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("PATCH", path, APPROVAL_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function PUT(
  _request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("PUT", path, APPROVAL_CONFIG);
  return NextResponse.json({ message: validation.message }, { status: validation.status || 405 });
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("DELETE", path, APPROVAL_CONFIG);
  return NextResponse.json({ message: validation.message }, { status: validation.status || 405 });
}
