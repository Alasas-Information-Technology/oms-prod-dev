import { proxyToBackend } from "@/lib/api/backend-proxy";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_BASE_URL = (
  process.env.BACKEND_BASE_URL ?? "http://127.0.0.1:4000"
)
  .replace(/\/+$/, "")
  .replace("://localhost:", "://127.0.0.1:");

const id = "[a-zA-Z0-9_-]+";
const hrAllowed: Record<string, RegExp> = {
  GET: new RegExp(
    `^(vendor-picker|rounds(/${id}(/export\\.xlsx)?)?|submissions(/counts|/${id}(/files/${id})?)?|imports(/${id})?)$`,
  ),
  POST: new RegExp(
    `^(rounds(/${id}/(open|close|vendors))?|round-vendors/${id}/(send-link|revoke)|submissions(/${id}/(decision|files/${id}/sighted)|/bulk-decision)|import)$`,
  ),
  PUT: new RegExp(`^(rounds/${id}|submissions/${id}(/hr)?)$`),
  DELETE: new RegExp(`^rounds/${id}(/vendors/${id})?$`),
};

async function proxyVendorPath(request: NextRequest, suffix: string) {
  const target =
    `${BACKEND_BASE_URL}/api/v1/intake/${suffix}` +
    (request.nextUrl.search || "");
  const headers = new Headers();
  for (const h of ["content-type", "accept", "cookie"]) {
    const val = request.headers.get(h);
    if (val) headers.set(h, val);
  }
  const isBodyMethod = request.method !== "GET" && request.method !== "HEAD";
  const body = isBodyMethod ? await request.arrayBuffer() : undefined;

  const res = await fetch(target, {
    method: request.method,
    headers,
    body,
    cache: "no-store",
  });

  const outHeaders = new Headers();
  const ct = res.headers.get("content-type");
  const cd = res.headers.get("content-disposition");
  if (ct) outHeaders.set("content-type", ct);
  if (cd) outHeaders.set("content-disposition", cd);
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    outHeaders.set(
      "set-cookie",
      setCookie.replace(/Path=\/api\/v1\/intake/i, "Path=/api/intake"),
    );
  }

  if (ct?.includes("application/json")) {
    const json = await res.json();
    const unwrapped = json?.success === true && "data" in json ? json.data : json;
    return NextResponse.json(unwrapped, { status: res.status, headers: outHeaders });
  }
  return new NextResponse(await res.arrayBuffer(), { status: res.status, headers: outHeaders });
}

async function intake(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  const suffix = path.join("/");

  // Vendor link & session cookie routes
  if (suffix.startsWith("link/") || suffix.startsWith("vendor/")) {
    return proxyVendorPath(request, suffix);
  }

  // Authenticated HR routes
  if (!hrAllowed[request.method]?.test(suffix)) {
    return new Response(null, { status: 404 });
  }
  return proxyToBackend(
    request,
    "/api/v1/intake" + (suffix ? "/" + suffix : ""),
  );
}

export { intake as GET, intake as POST, intake as PUT, intake as DELETE };
