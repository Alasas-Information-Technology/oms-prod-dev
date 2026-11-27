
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

const DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}$/;

function validDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const parsed = new Date(
    `${value}T00:00:00.000Z`,
  );

  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function allowed(
  method: string,
  path: string[],
): boolean {
  if (path.length === 1 && path[0] === "me") {
    return method === "GET" || method === "POST";
  }

  if (
    path.length === 2 &&
    path[0] === "me" &&
    validDate(path[1])
  ) {
    return (
      method === "GET" ||
      method === "PATCH" ||
      method === "DELETE"
    );
  }

  if (
    path.length === 3 &&
    path[0] === "me" &&
    validDate(path[1]) &&
    path[2] === "history"
  ) {
    return method === "GET";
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
          "Work Management endpoint not supported.",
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
        message:
          "Please sign in to OMS to access Work Management.",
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
    `/api/v1/work-management/${safePath}`,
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

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  return forward(request, context);
}
