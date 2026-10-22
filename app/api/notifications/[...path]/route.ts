import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/notifications/${safePath}`;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  return proxyToBackend(request, getBackendPath(path));
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  return proxyToBackend(request, getBackendPath(path));
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  return proxyToBackend(request, getBackendPath(path));
}

export async function PUT(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  return proxyToBackend(request, getBackendPath(path));
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  return proxyToBackend(request, getBackendPath(path));
}
