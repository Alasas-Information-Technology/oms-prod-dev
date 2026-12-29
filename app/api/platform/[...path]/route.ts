import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const target = `/api/v1/platform/${path.join("/")}${request.nextUrl.search}`;
  return proxyToBackend(request, target);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
