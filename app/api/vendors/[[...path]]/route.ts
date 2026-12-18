import { proxyToBackend } from "@/lib/api/backend-proxy";
import { NextRequest } from "next/server";

const id = "[a-zA-Z0-9_-]+";
const allowed: Record<string, RegExp> = {
  GET: new RegExp(`^(${id}(/(history|open-work))?)?$`),
  POST: new RegExp(`^(${id}/(deactivate|reactivate))?$`),
  PUT: new RegExp(`^${id}$`),
};

async function vendors(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  const suffix = path.join("/");
  if (!allowed[request.method]?.test(suffix))
    return new Response(null, { status: 404 });
  return proxyToBackend(
    request,
    "/api/v1/vendors" + (suffix ? "/" + suffix : ""),
  );
}

export { vendors as GET, vendors as POST, vendors as PUT };
