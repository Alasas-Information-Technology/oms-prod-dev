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

const DESIGN_CONFIG = {
  allowedMethods: ["GET", "POST", "PUT", "DELETE"],
  allowedPathPrefixes: ["config"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/approval/${safePath}`;
}

async function forward(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const rules = path[0] === "config" ? DESIGN_CONFIG : APPROVAL_CONFIG;
  const validation = validateForwarder(request.method, path, rules);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };
