import { proxyToBackend } from "@/lib/api/backend-proxy";
import { NextRequest } from "next/server";

const id = "[a-zA-Z0-9_-]+";
const allowed: Record<string, RegExp> = {
  GET: new RegExp(
    `^(vendor-picker|rounds(/${id}(/export\\.xlsx)?)?|submissions(/counts|/${id}(/files/${id})?)?|imports(/${id})?)$`,
  ),
  POST: new RegExp(
    `^(rounds(/${id}/(open|close|vendors))?|round-vendors/${id}/(send-link|revoke)|submissions(/${id}/(decision|files/${id}/sighted)|/bulk-decision)|import)$`,
  ),
  PUT: new RegExp(`^(rounds/${id}|submissions/${id}(/hr)?)$`),
  DELETE: new RegExp(`^rounds/${id}(/vendors/${id})?$`),
};

async function intake(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  const suffix = path.join("/");
  if (!allowed[request.method]?.test(suffix)) {
    return new Response(null, { status: 404 });
  }
  return proxyToBackend(
    request,
    "/api/v1/intake" + (suffix ? "/" + suffix : ""),
  );
}

export { intake as GET, intake as POST, intake as PUT, intake as DELETE };
