import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  return NextResponse.json(
    {
      statusCode: 422,
      error: 'Unprocessable Entity',
      code: 'USE_EMPLOYEE_CREATE',
      message: 'Bulk user import is retired for internal accounts. Use employee bulk import.',
    },
    { status: 422 }
  );
}
