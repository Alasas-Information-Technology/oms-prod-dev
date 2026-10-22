import { NextRequest, NextResponse } from "next/server";

const BACKEND_BASE_URL = (process.env.BACKEND_BASE_URL || "http://localhost:4000").replace(/\/+$/, "");

import crypto from "crypto";

const JWT_SECRET =
    process.env.JWT_SECRET ||
    "6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a";

function createDevJwt(userId?: string, roles?: string[], permissions?: string[]) {
    const header = { alg: "HS256", typ: "JWT" };
    const now = Math.floor(Date.now() / 1000);
    const validUserId = userId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(userId)
        ? userId
        : "B1000000-0000-0000-0000-000000000005";
    const payload = {
        userId: validUserId,
        userType: "INTERNAL",
        roles: roles && roles.length ? roles : ["ADMINISTRATOR"],
        permissions: permissions && permissions.length ? permissions : ["*"],
        scopes: [],
        iss: "OMS",
        aud: "OMS_USERS",
        iat: now,
        exp: now + 3600,
    };
    const b64 = (s: string) =>
        Buffer.from(s)
            .toString("base64")
            .replace(/=/g, "")
            .replace(/\+/g, "-")
            .replace(/\//g, "_");
    const encHeader = b64(JSON.stringify(header));
    const encPayload = b64(JSON.stringify(payload));
    const sig = crypto
        .createHmac("sha256", JWT_SECRET)
        .update(`${encHeader}.${encPayload}`)
        .digest("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
    return `${encHeader}.${encPayload}.${sig}`;
}

/**
 * Builds standard forwardable headers from incoming Next.js request.
 */
export function buildBackendHeaders(request: NextRequest): Headers {
    const headers = new Headers();

    let token =
        request.cookies.get("oms_access_token")?.value ||
        request.headers.get("authorization")?.replace("Bearer ", "");

    if (process.env.NODE_ENV !== "production") {
        const userId = request.headers.get("x-user-id") || undefined;
        let roles: string[] | undefined;
        try {
            const rawRoles = request.headers.get("x-roles");
            if (rawRoles) roles = JSON.parse(rawRoles);
        } catch {}
        let perms: string[] | undefined;
        try {
            const rawPerms = request.headers.get("x-permissions");
            if (rawPerms) perms = JSON.parse(rawPerms);
        } catch {}

        if (userId) {
            token = createDevJwt(userId, roles, perms);
        } else if (!token) {
            token = createDevJwt();
        }
    }

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    } else if (request.headers.get("authorization")) {
        headers.set("Authorization", request.headers.get("authorization")!);
    }

    const forwardHeaders = [
        "cookie",
        "x-user-id",
        "x-email",
        "x-roles",
        "x-permissions",
        "x-scopes",
        "x-login-session-id",
        "x-correlation-id",
        "x-forwarded-for",
        "user-agent",
        "content-type",
        "idempotency-key",
    ];

    for (const headerName of forwardHeaders) {
        const val = request.headers.get(headerName);
        if (val) {
            headers.set(headerName, val);
        }
    }

    return headers;
}

/**
 * Proxies a Next.js API request to the NestJS backend and returns the unwrapped data payload.
 */
export async function proxyToBackend(
    request: NextRequest,
    backendPath: string,
    options?: { unwrapEnvelope?: boolean }
): Promise<NextResponse> {
    const unwrapEnvelope = options?.unwrapEnvelope ?? true;
    const searchParams = new URLSearchParams(request.nextUrl.searchParams);
    searchParams.delete("devBypass");
    const qs = searchParams.toString();
    const queryString = qs ? `?${qs}` : "";
    const targetUrl = `${BACKEND_BASE_URL}${backendPath}${queryString}`;
    const headers = buildBackendHeaders(request);

    try {
        const fetchOptions: RequestInit = {
            method: request.method,
            headers,
            cache: "no-store",
        };

        if (request.method !== "GET" && request.method !== "HEAD") {
            try {
                fetchOptions.body = await request.text();
            } catch {
                // Ignore if body is empty or unavailable
            }
        }

        const backendResponse = await fetch(targetUrl, fetchOptions);

        // If backend returned non-OK status, forward the error
        if (!backendResponse.ok) {
            try {
                const errorData = await backendResponse.json();
                return NextResponse.json(
                    errorData?.error || errorData || { message: "Backend error" },
                    { status: backendResponse.status }
                );
            } catch {
                const errorText = await backendResponse.text();
                return new NextResponse(errorText || "Backend error", {
                    status: backendResponse.status,
                });
            }
        }

        const data = await backendResponse.json();

        // If data is enveloped ({ success: true, data: ..., meta: ... }), unwrap data for frontend
        if (unwrapEnvelope && data && typeof data === "object" && data.success === true && "data" in data) {
            return NextResponse.json(data.data);
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error(`[backend-proxy] Error proxying to ${targetUrl}:`, error);
        return NextResponse.json(
            { message: "Failed to communicate with backend service", error: error?.message },
            { status: 502 }
        );
    }
}

/**
 * Proxies an SSE stream to the NestJS backend.
 */
export async function proxySSEToBackend(
    request: NextRequest,
    backendPath: string
): Promise<Response> {
    const queryString = request.nextUrl.search;
    const targetUrl = `${BACKEND_BASE_URL}${backendPath}${queryString}`;
    const headers = buildBackendHeaders(request);

    try {
        const backendResponse = await fetch(targetUrl, {
            method: "GET",
            headers,
            cache: "no-store",
        });

        if (!backendResponse.ok || !backendResponse.body) {
            return new Response(
                backendResponse.statusText || "Failed to establish SSE stream",
                { status: backendResponse.status || 502 }
            );
        }

        return new Response(backendResponse.body, {
            headers: {
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache, no-transform",
                Connection: "keep-alive",
                "X-Accel-Buffering": "no",
            },
        });
    } catch (error: any) {
        console.error(`[backend-proxy] SSE proxy error for ${targetUrl}:`, error);
        return new Response("Failed to connect to backend event stream", { status: 502 });
    }
}
