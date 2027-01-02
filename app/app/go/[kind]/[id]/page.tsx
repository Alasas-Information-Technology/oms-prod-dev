import { headers } from "next/headers";
import { notFound, redirect, RedirectType } from "next/navigation";
import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export default async function ResolvePage({ params }: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  if (!["case", "candidate", "interview", "onboarding"].includes(kind)) notFound();
  const request = new NextRequest("http://localhost/?" + new URLSearchParams({ kind, id }), { headers: await headers() });
  const response = await proxyToBackend(request, "/api/v1/navigation/resolve");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Could not open this record.");
  const { href } = await response.json();
  if (typeof href !== "string" || !href.startsWith("/app/requests/")) notFound();
  redirect(href, RedirectType.replace);
}
