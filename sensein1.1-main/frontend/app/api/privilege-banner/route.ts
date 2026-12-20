import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { DEFAULT_PRIVILEGE_BANNER } from '@/lib/api';
import { getBackendBaseUrl, verifyAdminRequest } from '@/lib/server-api-auth';

let cachedPrivilegeBanner: any = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

export async function GET() {
  if (cachedPrivilegeBanner && cachedPrivilegeBanner.title && Date.now() - cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(cachedPrivilegeBanner, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${getBackendBaseUrl()}/content/privilege-banner`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.title) {
        cachedPrivilegeBanner = data;
        cachedAt = Date.now();
        return NextResponse.json(data, {
          headers: {
            'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
          },
        });
      }
    }
  } catch {
    // Fallback
  }

  if (cachedPrivilegeBanner) {
    return NextResponse.json(cachedPrivilegeBanner);
  }

  return NextResponse.json(DEFAULT_PRIVILEGE_BANNER);
}

export async function PUT(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/content/privilege-banner`, {
      method: 'PUT',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: data?.message || 'Failed to update privilege banner' },
        { status: res.status },
      );
    }

    cachedPrivilegeBanner = data;
    cachedAt = Date.now();
    try {
      revalidatePath('/');
      revalidateTag('privilege-banner');
    } catch {
      // Ignore
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Backend content service unreachable' },
      { status: 503 },
    );
  }
}
