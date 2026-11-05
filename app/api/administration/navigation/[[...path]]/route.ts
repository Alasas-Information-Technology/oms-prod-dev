
import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  proxyToBackend,
} from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = {
  params: Promise<{
    path?: string[];
  }>;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isAllowed(
  path: string[],
  method: string,
): boolean {
  if (
    path.length === 1 &&
    path[0] === "roles"
  ) {
    return method === "GET";
  }

  if (
    path.length === 1 &&
    path[0] === "history"
  ) {
    return method === "GET";
  }

  if (
    path.length === 1 &&
    path[0] === "preview"
  ) {
    return method === "POST";
  }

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

  return false;
}

async function forward(
  request: NextRequest,
  context: RouteContext,
) {
  const { path = [] } =
    await context.params;

  if (!isAllowed(path, request.method)) {
    return NextResponse.json(
      {
        message:
          "Navigation endpoint not supported.",
      },
      { status: 404 },
    );
  }

  const backendPath =
    "/api/v1/administration/navigation/" +
    path
      .map(encodeURIComponent)
      .join("/");

  return proxyToBackend(
    request,
    backendPath,
  );
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(
    request,
    context,
  );
}

export async function POST(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(
    request,
    context,
  );
}

export async function PUT(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(
    request,
    context,
  );
}
