import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { DEFAULT_HERO_BANNER } from '@/lib/api';
import { getBackendBaseUrl, verifyAdminRequest } from '@/lib/server-api-auth';

let cachedHeroBanner: any = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

export async function GET() {
  if (
    cachedHeroBanner &&
    Date.now() - cachedAt < CACHE_TTL_MS &&
    (cachedHeroBanner.imageUrl ||
      (Array.isArray(cachedHeroBanner.slides) && cachedHeroBanner.slides.length > 0))
  ) {
    return NextResponse.json(cachedHeroBanner, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${getBackendBaseUrl()}/content/banner`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && (data.imageUrl || (Array.isArray(data.slides) && data.slides.length > 0))) {
        cachedHeroBanner = data;
        cachedAt = Date.now();
        return NextResponse.json(data, {
          headers: {
            'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
          },
        });
      }
    }
  } catch {
    // Fallback to last known cache or default
  }

  if (cachedHeroBanner) {
    return NextResponse.json(cachedHeroBanner);
  }

  return NextResponse.json(DEFAULT_HERO_BANNER);
}

export async function PUT(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/content/banner`, {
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
        { success: false, error: data?.message || 'Failed to update hero banner' },
        { status: res.status },
      );
    }

    cachedHeroBanner = data;
    cachedAt = Date.now();
    try {
      revalidatePath('/');
      revalidateTag('hero-banner');
    } catch {
      // Ignore non-ISR context errors
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Backend content service unreachable' },
      { status: 503 },
    );
  }
}
