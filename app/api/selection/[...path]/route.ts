import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

const allowedReads = [
  /^(?:search|fairness)$/,
  /^cases\/[^/]+\/candidates$/,
  /^candidates\/[^/]+\/(?:evidence|similar)$/,
  /^lines\/[^/]+\/export$/,
];

type SelectionContext = { params: Promise<{ path: string[] }> };
const allowedRoutes: Record<string, RegExp[]> = {
  GET: allowedReads,
  POST: [/^candidates\/[^/]+\/score-again$/],
  PUT: [/^evaluations\/[^/]+\/pillars\/[^/]+$/, /^experience\/[^/]+$/],
};

async function forward(request: NextRequest, context: SelectionContext) {
  const { path } = await context.params;
  const destination = path.map(encodeURIComponent).join("/");
  if (!allowedRoutes[request.method]?.some(pattern => pattern.test(destination))) {
    return NextResponse.json({ message: "Selection route not found" }, { status: 404 });
  }
  return proxyToBackend(request, `/api/v1/selection/${destination}`);
}

export { forward as GET, forward as POST, forward as PUT };
