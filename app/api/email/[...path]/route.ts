import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const HR_EMAIL_CONFIG = {
  allowedMethods: ["GET", "POST", "PATCH", "PUT"],
  allowedPathPrefixes: ["map", "versions", "variants", "brand", "brands", "templates", "announcements", "log"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `/api/v1/email/${safePath}`;
}

async function forward(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  const validation = validateForwarder(request.method, path, HR_EMAIL_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT };
