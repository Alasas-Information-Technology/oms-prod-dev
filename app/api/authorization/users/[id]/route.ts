import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/backend-proxy';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToBackend(request, `/api/v1/authorization/users/${id}`);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyToBackend(request, `/api/v1/authorization/users/${id}`);
}

export async function DELETE() {
  return Response.json(
    {
      statusCode: 405,
      error: 'Method Not Allowed',
      message: 'Deleting users is not allowed. Disable the account instead.',
    },
    { status: 405 }
  );
}
