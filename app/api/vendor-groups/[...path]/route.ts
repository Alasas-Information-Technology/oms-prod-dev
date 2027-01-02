import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const validation = validateForwarder(request.method, path, {
    allowedMethods: ["GET", "PUT"],
    allowedPathPrefixes: ["departments"],
  });
  if (!validation.ok) return NextResponse.json({ message: validation.message }, { status: validation.status });
  return proxyToBackend(request, `/api/v1/vendor-groups/${path.map(encodeURIComponent).join("/")}`);
}

export { forward as GET, forward as PUT };
