import { festivalPageDenial } from './lib/festival/access';
import { errors, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || '6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a'
);

const JWT_ISSUER = process.env.JWT_ISSUER || 'OMS';
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'OMS_USERS';

// Portal protection route patterns
const INTERNAL_ROUTES = ['/api/vendors', '/api/vendor-compliance', '/api/vendor-groups', '/api/internal', '/api/security', '/app', '/api/organization'];
const VENDOR_ROUTES = ['/api/vendor', '/vendor'];

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const employee = pathname.match(/^\/app\/employees\/([^/]+)\/edit$/);
    const query = request.nextUrl.searchParams;
    const processId = query.get('processId')?.trim();
    if (employee) {
        const url = new URL('/app/employees/' + employee[1], request.url);
        url.searchParams.set('edit', query.get('edit') || query.get('tab') || 'personal');
        if (query.has('field')) url.searchParams.set('field', query.get('field')!);
        return NextResponse.redirect(url, 308);
    }
    if (pathname === '/app/settings/approvals' && processId && !['.', '..'].includes(processId)) {
        const url = new URL('/app/settings/approvals/' + encodeURIComponent(processId), request.url);
        const tab = query.get('tab');
        if (tab && ['versions', 'history', 'rules', 'used-for'].includes(tab)) {
            url.searchParams.set('tab', tab === 'versions' ? 'history' : tab);
        }
        if (query.has('step')) url.searchParams.set('step', query.get('step')!);
        return NextResponse.redirect(url, 308);
    }

    // V14: /api/internal/* is reachable ONLY with internal key; browser sessions get 403
    if (pathname.startsWith('/api/internal')) {
        const configuredKey = process.env.INTERNAL_JOB_KEY || process.env.FILES_INTERNAL_KEY || process.env.INTERNAL_API_KEY || 'default-internal-job-key';
        const key = request.headers.get('x-internal-job-key') || request.headers.get('x-internal-key') || request.headers.get('x-job-key');
        const hasBrowserCookie = request.cookies.has('oms_access_token');
        if (hasBrowserCookie || !key || key !== configuredKey) {
            return NextResponse.json(
                { code: 'INTERNAL_KEY_REQUIRED', message: 'Internal API key required; browser sessions forbidden.' },
                { status: 403 }
            );
        }
        return NextResponse.next();
    }

    // Public / static asset bypass (V15: all non-public bypasses removed)
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/favicon.ico') ||
        pathname.startsWith('/public') ||
        pathname.startsWith('/c/') ||
        pathname === '/api/authorization/invitations/accept' ||
        pathname === '/api/authorization/invitations/validate' ||
        pathname === '/api/auth/login' ||
        pathname === '/api/auth/refresh' ||
        pathname === '/api/auth/logout' ||
        pathname.startsWith('/intake/') ||
        pathname === '/api/v1/public/festival/active' ||
        pathname.startsWith('/api/intake/link/') ||
        pathname.startsWith('/api/intake/vendor/')
    ) {
        return NextResponse.next();
    }

    const token =
        request.cookies.get('oms_access_token')?.value ||
        request.headers.get('authorization')?.replace('Bearer ', '');

    const isApiRoute = pathname.startsWith('/api/');

    if (!token) {
        if (isApiRoute) {
            return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
        }

        if (pathname !== '/login') {
            return NextResponse.redirect(new URL('/login', request.url));
        }
        return NextResponse.next();
    }

    try {
        // Validate JWT signature, expiration, issuer, and audience in-memory
        const { payload } = await jwtVerify(token, JWT_SECRET, {
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
        });

        const userId = (payload.userId || payload.sub) as string;
        const loginSessionId = payload.loginSessionId as string;
        const userType = (payload.userType as string) || 'INTERNAL';
        const email = (payload.email as string) || '';
        const roles = Array.isArray(payload.roles) ? payload.roles : [];
        const permissions = Array.isArray(payload.permissions) ? payload.permissions : [];
        const scopes = Array.isArray(payload.scopes) ? payload.scopes : [];

        const username = (payload.username as string) || '';
        const isSuperAdmin =
            username.toLowerCase() === 'admin' ||
            roles.includes('SUPER_ADMIN') ||
            roles.includes('SUPERADMIN');

        if (!userId) {
            throw new Error('Invalid JWT payload: missing userId');
        }

        if ((payload.must_change_password || payload.mustChangePassword) &&
            !["/choose-password", "/api/auth/change-password", "/api/auth/password-policy"].includes(pathname)) {
            return isApiRoute
                ? NextResponse.json({code: "PASSWORD_CHANGE_REQUIRED"}, {status: 403})
                : NextResponse.redirect(new URL("/choose-password", request.url));
        }

        const festivalDenial = festivalPageDenial(pathname, permissions);
        if (festivalDenial) return festivalDenial;

        // If logged in and accessing login page, redirect to main application portal
        if (pathname === '/login') {
            return NextResponse.redirect(new URL(userType === 'VENDOR' ? '/vendor' : '/app', request.url));
        }

        // Internal Portal Protection
        if (INTERNAL_ROUTES.some((route) => pathname.startsWith(route))) {
            if (userType !== 'INTERNAL' && !isSuperAdmin) {
                if (isApiRoute) {
                    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
                }
                return NextResponse.redirect(new URL('/vendor', request.url));
            }
        }

        // Vendor Portal Protection
        if (VENDOR_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/"))) {
            if (userType !== 'VENDOR' && !isSuperAdmin) {
                if (isApiRoute) {
                    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
                }
                return NextResponse.redirect(new URL('/app', request.url));
            }
        }

        // Inject User Context Headers for downstream BFF proxy handlers
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-user-id', String(userId));
        requestHeaders.set('x-user-type', String(userType));
        requestHeaders.set('x-email', String(email));
        if (loginSessionId) {
            requestHeaders.set('x-login-session-id', String(loginSessionId));
        }
        requestHeaders.set('x-roles', JSON.stringify(roles));
        requestHeaders.set('x-permissions', JSON.stringify(permissions));
        requestHeaders.set('x-scopes', JSON.stringify(scopes));

        return NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
    } catch (error) {
        if (error instanceof errors.JWTExpired) {
            if (isApiRoute) {
                return NextResponse.json(
                    { code: 'TOKEN_EXPIRED', message: 'Access token expired' },
                    { status: 401 }
                );
            }

            const response = NextResponse.next();
            response.headers.set('x-token-expired', 'true');
            return response;
        }

        if (
            error instanceof errors.JWTInvalid ||
            error instanceof errors.JWSSignatureVerificationFailed
        ) {
            if (isApiRoute) {
                return NextResponse.json(
                    { code: 'INVALID_TOKEN', message: 'Invalid token' },
                    { status: 401 }
                );
            }

            const response = NextResponse.redirect(new URL('/login', request.url));
            response.cookies.delete('oms_access_token');
            response.cookies.delete('oms_refresh_token');
            return response;
        }

        console.error('[Proxy Authentication Error]:', error);

        if (isApiRoute) {
            return NextResponse.json(
                { code: 'AUTH_ERROR', message: 'Authentication failed' },
                { status: 401 }
            );
        }

        const response = NextResponse.redirect(new URL('/login', request.url));
        response.cookies.delete('oms_access_token');
        response.cookies.delete('oms_refresh_token');
        return response;
    }
}

export const config = {
    matcher: ['/api/:path*', '/app/:path*', '/vendor/:path*', '/choose-password', '/login'],
};