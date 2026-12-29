import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export async function GET(request: NextRequest) {
  const qs = request.nextUrl.search || "";
  return proxyToBackend(request, `/api/v1/public/festival/active${qs}`, {
    unwrapEnvelope: true,
  });
}
