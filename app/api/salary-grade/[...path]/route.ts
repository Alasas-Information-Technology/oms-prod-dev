import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend, validateForwarder } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{
    path: string[];
  }>;
}

const SALARY_GRADE_CONFIG = {
  allowedMethods: ["GET"],
  allowedPathPrefixes: ["grades", "categories", "steps", "levels"],
};

function getBackendPath(path: string[]) {
  const safePath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/api/v1/salary-grade/${safePath}`;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("GET", path, SALARY_GRADE_CONFIG);
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: validation.status! });
  }
  return proxyToBackend(request, getBackendPath(path));
}

export async function POST(
  _request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("POST", path, SALARY_GRADE_CONFIG);
  return NextResponse.json({ message: validation.message }, { status: validation.status || 405 });
}

export async function PATCH(
  _request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("PATCH", path, SALARY_GRADE_CONFIG);
  return NextResponse.json({ message: validation.message }, { status: validation.status || 405 });
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams,
) {
  const { path } = await params;
  const validation = validateForwarder("DELETE", path, SALARY_GRADE_CONFIG);
  return NextResponse.json({ message: validation.message }, { status: validation.status || 405 });
}
