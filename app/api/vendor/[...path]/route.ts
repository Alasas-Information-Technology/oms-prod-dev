import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ path: string[] }>;
}

function buildTarget(path: string[]) {
  const safePath = path.map((s) => encodeURIComponent(s)).join("/");
  return `/api/v1/vendor/${safePath}`;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToBackend(request, buildTarget(path), { preserveStatus: true });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToBackend(request, buildTarget(path), { preserveStatus: true });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToBackend(request, buildTarget(path), { preserveStatus: true });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { path } = await params;
  return proxyToBackend(request, buildTarget(path), { preserveStatus: true });
}
