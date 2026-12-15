import {
  NextRequest,
  NextResponse,
} from "next/server";

import { proxyToBackend } from
  "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{
    path?: string[];
  }>;
};

const ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MONTH =
  /^\d{4}-(0[1-9]|1[0-2])$/;

const DATE =
  /^\d{4}-\d{2}-\d{2}$/;

function allowed(
  method: string,
  p: string[],
): boolean {
  const [a, b, c, d, e] = p;

  if (method === "GET") {
    return (
      (
        p.length === 1 &&
        ["overview", "corrections", "leaves"].includes(a)
      ) ||
      (
        a === "employees" &&
        ID.test(b) &&
        (
          p.length === 2 ||
          (
            p.length === 3 &&
            c === "ratings"
          )
        )
      )
    );
  }

  if (method === "PUT") {
    return (
      a === "employees" &&
      ID.test(b) &&
      (
        (
          p.length === 5 &&
          c === "work" &&
          DATE.test(d) &&
          e === "decision"
        ) ||
        (
          p.length === 4 &&
          c === "ratings" &&
          MONTH.test(d)
        )
      )
    );
  }

  if (method === "PATCH") {
    return (
      p.length === 3 &&
      a === "corrections" &&
      ID.test(b) &&
      c === "decision"
    );
  }

  return false;
}

async function forward(
  request: NextRequest,
  context: Context,
) {
  const { path = [] } = await context.params;

  if (!allowed(request.method, path)) {
    return NextResponse.json(
      {
        message: "Endpoint not supported.",
      },
      {
        status: 404,
      },
    );
  }

  if (
    !request.cookies.get("oms_access_token")?.value &&
    !request.headers.get("authorization")?.startsWith("Bearer ")
  ) {
    return NextResponse.json(
      {
        message: "Please sign in.",
      },
      {
        status: 401,
      },
    );
  }

  return proxyToBackend(
    request,
    `/api/v1/outsourced-team/${path
      .map(encodeURIComponent)
      .join("/")}`,
  );
}

export const GET = forward;
export const PUT = forward;
export const PATCH = forward;