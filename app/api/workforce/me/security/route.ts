
import {
  NextRequest,
} from "next/server";

import {
  proxyToBackend,
} from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  request: NextRequest,
) {
  return proxyToBackend(
    request,
    "/api/v1/workforce/me/security",
  );
}
