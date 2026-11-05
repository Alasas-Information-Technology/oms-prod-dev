
import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  proxyToBackend,
} from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface RouteContext {
  params: Promise<{
    path?: string[];
  }>;
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PERMISSION_CODE =
  /^[A-Za-z0-9_.-]{1,150}$/;

function allowed(
  path: string[],
  method: string,
): boolean {
  // List roles
  if (
    path.length === 1 &&
    path[0] === "roles"
  ) {
    return method === "GET";
  }

  // Read and save role permissions
  if (
    path.length === 2 &&
    path[0] === "roles" &&
    UUID.test(path[1])
  ) {
    return (
      method === "GET" ||
      method === "PUT"
    );
  }

  // History
  if (
    path.length === 3 &&
    path[0] === "roles" &&
    UUID.test(path[1]) &&
    path[2] === "history"
  ) {
    return method === "GET";
  }

  // Change preview
  if (
    path.length === 3 &&
    path[0] === "roles" &&
    UUID.test(path[1]) &&
    path[2] === "preview"
  ) {
    return method === "POST";
  }

  // Permission holders
  if (
    path.length === 3 &&
    path[0] === "permissions" &&
    PERMISSION_CODE.test(path[1]) &&
    path[2] === "holders"
  ) {
    return method === "GET";
  }

  return false;
}

async function forward(
  request: NextRequest,
  context: RouteContext,
): Promise<Response> {
  const { path = [] } =
    await context.params;

  if (!allowed(path, request.method)) {
    return NextResponse.json(
      {
        message:
          "Roles and permissions endpoint not supported.",
      },
      { status: 404 },
    );
  }

  const backendPath =
    "/api/v1/administration/role-permissions/" +
    path.map(encodeURIComponent).join("/");

  return proxyToBackend(
    request,
    backendPath,
  );
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(request, context);
}

export async function POST(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(request, context);
}

export async function PUT(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(request, context);
}
