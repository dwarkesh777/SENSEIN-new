import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { DEFAULT_CART_MILESTONES } from '@/lib/api';
import { getBackendBaseUrl, verifyAdminRequest } from '@/lib/server-api-auth';

let cachedCartMilestones: any = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

export async function GET() {
  if (
    cachedCartMilestones &&
    Date.now() - cachedAt < CACHE_TTL_MS &&
    Array.isArray(cachedCartMilestones.tiers) &&
    cachedCartMilestones.tiers.length > 0
  ) {
    return NextResponse.json(cachedCartMilestones, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${getBackendBaseUrl()}/content/cart-milestones`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.tiers) && data.tiers.length > 0) {
        cachedCartMilestones = data;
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

  if (cachedCartMilestones) {
    return NextResponse.json(cachedCartMilestones);
  }

  return NextResponse.json(DEFAULT_CART_MILESTONES);
}

export async function PUT(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/content/cart-milestones`, {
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
        { success: false, error: data?.message || 'Failed to update cart milestones' },
        { status: res.status },
      );
    }

    cachedCartMilestones = data;
    cachedAt = Date.now();
    try {
      revalidatePath('/');
      revalidatePath('/checkout');
      revalidateTag('cart-milestones');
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
