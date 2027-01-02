import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

const ALLOWED_CHARTS = new Set([
    "failed-logins",
    "security-events-by-type",
    "sessions-by-device",
    "sessions-by-role",
    "login-trend",
    "replay-events",
    "locked-accounts",
    "sessions-created-per-day",
]);

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ chart: string }> }
) {
    const { chart } = await params;
    if (!ALLOWED_CHARTS.has(chart)) {
        return NextResponse.json({ message: "Unknown chart endpoint" }, { status: 404 });
    }
    return proxyToBackend(request, `/api/v1/internal/security/charts/${chart}`);
}
