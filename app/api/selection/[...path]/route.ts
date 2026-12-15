import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

const allowedReads = [
  /^cases\/[^/]+\/candidates$/,
  /^candidates\/[^/]+\/(?:evidence|similar)$/,
  /^lines\/[^/]+\/export$/,
];

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const destination = path.map(encodeURIComponent).join("/");
  if (!allowedReads.some(pattern => pattern.test(destination))) {
    return NextResponse.json({ message: "Selection route not found" }, { status: 404 });
  }
  return proxyToBackend(request, `/api/v1/selection/${destination}`);
}
