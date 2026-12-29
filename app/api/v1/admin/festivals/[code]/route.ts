import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  return proxyToBackend(
    request,
    `/api/v1/admin/festivals/${encodeURIComponent(code)}`,
    { unwrapEnvelope: true },
  );
}
