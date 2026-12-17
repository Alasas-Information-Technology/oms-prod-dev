import { cache } from "react";
import { headers } from "next/headers";
import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export const employeeAudience = cache(async () => {
  const request = new NextRequest("http://localhost/", { headers: await headers() });
  const response = await proxyToBackend(request, "/api/v1/auth/me/context");
  if (!response.ok) return undefined;
  const { employee } = await response.json();
  return employee?.audience === "OUTSOURCED" ? "OUTSOURCED" : employee ? "INTERNAL" : null;
});
