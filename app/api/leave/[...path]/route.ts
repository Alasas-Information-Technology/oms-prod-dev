
import {
  NextRequest,
  NextResponse,
} from "next/server";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ path: string[] }>;
};

const BACKEND = (
  process.env.BACKEND_BASE_URL ??
  "http://127.0.0.1:4000"
).replace(/\/+$/, "").replace("://localhost:", "://127.0.0.1:");

function targetPath(path: string[]): string | null {
  if (path.length === 1 && path[0] === "types") {
    return "/api/v1/leave-setup/types";
  }

  if (path[0] === "plans" && path.length === 1) {
    return "/api/v1/leave-plans";
  }

  if (
    path[0] === "plans" &&
    path.length === 2 &&
    /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(path[1])
  ) {
    return `/api/v1/leave-plans/${path[1]}`;
  }

  return null;
}

async function forward(
  request: NextRequest,
  context: Context
) {
  const { path } = await context.params;
  const backendPath = targetPath(path);

  if (!backendPath) {
    return NextResponse.json(
      { message: "Leave API route not found" },
      { status: 404 }
    );
  }

  if (
    path[0] === "types" &&
    request.method !== "GET"
  ) {
    return NextResponse.json(
      { message: "Leave Types are currently read-only" },
      { status: 405 }
    );
  }

  const token =
    request.cookies.get("oms_access_token")?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Please sign in to OMS" },
      { status: 401 }
    );
  }

  const headers = new Headers({
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  });

  if (request.method !== "GET") {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  const query = request.nextUrl.search;

  try {
    const response = await fetch(
      `${BACKEND}${backendPath}${query}`,
      {
        method: request.method,
        headers,
        cache: "no-store",
        ...(request.method !== "GET"
          ? { body: await request.text() }
          : {}),
      }
    );

    if (response.status === 204) {
      return new NextResponse(null, {
        status: 204,
      });
    }

    const raw = await response.text();

    let result: unknown;

    try {
      result = raw ? JSON.parse(raw) : null;
    } catch {
      result = {
        message: raw || "Unexpected backend response",
      };
    }

    return NextResponse.json(result, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "OMS backend is unavailable" },
      { status: 502 }
    );
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
