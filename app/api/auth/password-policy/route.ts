import { proxyToBackend } from "@/lib/api/backend-proxy";
import type { NextRequest } from "next/server";

export function GET(request: NextRequest) {
  return proxyToBackend(request, "/api/v1/auth/password-policy");
}
