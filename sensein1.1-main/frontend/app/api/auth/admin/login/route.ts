import { NextRequest, NextResponse } from 'next/server';
import { getBackendBaseUrl } from '@/lib/server-api-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/auth/admin/login`, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Authentication gateway unreachable' },
      { status: 503 },
    );
  }
}
