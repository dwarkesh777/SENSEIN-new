import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getBackendBaseUrl, verifyAdminRequest } from '@/lib/server-api-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET(req: NextRequest) {
  try {
    const searchParams = new URLSearchParams(req.nextUrl.searchParams);
    searchParams.delete('_t');
    const qs = searchParams.toString();
    const targetUrl = `${getBackendBaseUrl()}/products${qs ? `?${qs}` : ''}`;

    const res = await fetch(targetUrl, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const text = await res.text();
    let data: any;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text };
    }

    return NextResponse.json(data, {
      status: res.status,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to connect to inventory backend' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/products`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    let data: any;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text };
    }

    if (res.ok) {
      try {
        revalidatePath('/');
        revalidatePath('/shop');
        revalidatePath('/admin');
      } catch {
        // Ignore revalidate errors
      }
    }

    return NextResponse.json(data, {
      status: res.status,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create product in inventory backend' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
