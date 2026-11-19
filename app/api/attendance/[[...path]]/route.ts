
import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  proxyToBackend,
} from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    path?: string[];
  }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function allowed(
  method: string,
  path: string[],
): boolean {
  if (method === "GET") {
    if (
      path.length === 1 &&
      ["me", "reports"].includes(path[0])
    ) {
      return true;
    }

    if (
      path.length === 2 &&
      path[0] === "corrections" &&
      [
        "mine",
        "pending",
        "assigned",
      ].includes(path[1])
    ) {
      return true;
    }
  }

  if (method === "POST") {
    if (
      path.length === 1 &&
      [
        "clock-in",
        "clock-out",
        "manual",
        "corrections",
      ].includes(path[0])
    ) {
      return true;
    }

    if (
      path.length === 2 &&
      path[0] === "corrections" &&
      path[1] === "decision"
    ) {
      return true;
    }
  }

  if (
    method === "PATCH" &&
    path.length === 3 &&
    path[0] === "corrections" &&
    UUID_PATTERN.test(path[1]) &&
    path[2] === "decision"
  ) {
    return true;
  }

  return false;
}

async function forward(
  request: NextRequest,
  context: RouteContext,
) {
  const { path = [] } = await context.params;

  if (!allowed(request.method, path)) {
    return NextResponse.json(
      {
        message:
          "Attendance endpoint not supported.",
      },
      {
        status: 404,
      },
    );
  }

  const token =
    request.cookies.get(
      "oms_access_token",
    )?.value ||
    request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return NextResponse.json(
      {
        message: "Please sign in to OMS.",
      },
      {
        status: 401,
      },
    );
  }

  const safePath = path
    .map(encodeURIComponent)
    .join("/");

  return proxyToBackend(
    request,
    `/api/v1/attendance/${safePath}`,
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

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(request, context);
}
