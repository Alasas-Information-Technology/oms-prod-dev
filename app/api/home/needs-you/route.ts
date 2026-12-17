import type { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export function GET(request: NextRequest) {
  return proxyToBackend(request, "/api/v1/home/needs-you");
}
