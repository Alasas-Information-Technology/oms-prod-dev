import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/api/backend-proxy';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return proxyToBackend(request, '/api/v1/authorization/users');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.clone().json().catch(() => null);
    if (!body?.userType || String(body.userType).toUpperCase() === 'INTERNAL') {
      return NextResponse.json(
        {
          statusCode: 422,
          error: 'Unprocessable Entity',
          code: 'USE_EMPLOYEE_CREATE',
          message: 'Create this account from the employee record.',
        },
        { status: 422 }
      );
    }
  } catch {
    // continue to backend
  }
  return proxyToBackend(request, '/api/v1/authorization/users');
}
