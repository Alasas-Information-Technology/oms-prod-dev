import { proxyToBackend } from "@/lib/api/backend-proxy";
import type { NextRequest } from "next/server";

export function POST(request: NextRequest) {
  return proxyToBackend(request, "/api/v1/auth/change-password");
}
