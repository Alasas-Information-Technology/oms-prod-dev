import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const sub = path && path.length > 0 ? `/${path.join("/")}` : "";
  return proxyToBackend(request, `/api/v1/administration/identity-integrity${sub}`);
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const sub = path && path.length > 0 ? `/${path.join("/")}` : "";
  return proxyToBackend(request, `/api/v1/administration/identity-integrity${sub}`);
}

