import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const KSCR_CONFIG = {
  allowedMethods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  allowedPathPrefixes: ["owner-units", "job-families", "job-profiles"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/kscr/${safePath}`;
}

async function forward(method: string, request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder(method, path, KSCR_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export const GET = (request: NextRequest, ctx: RouteParams) => forward("GET", request, ctx);
export const POST = (request: NextRequest, ctx: RouteParams) => forward("POST", request, ctx);
export const PATCH = (request: NextRequest, ctx: RouteParams) => forward("PATCH", request, ctx);
export const PUT = (request: NextRequest, ctx: RouteParams) => forward("PUT", request, ctx);
export const DELETE = (request: NextRequest, ctx: RouteParams) => forward("DELETE", request, ctx);
