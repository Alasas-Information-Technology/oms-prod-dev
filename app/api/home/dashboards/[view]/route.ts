import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

const ALLOWED_VIEWS = new Set([
  "requestor",
  "section-head",
  "department-head",
  "hr",
]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ view: string }> },
) {
  const { view } = await context.params;
  if (!ALLOWED_VIEWS.has(view)) {
    return NextResponse.json(
      { message: `Unknown dashboard view: ${view}` },
      { status: 404 },
    );
  }

  return proxyToBackend(request, `/api/v1/home/dashboards/${view}`);
}
