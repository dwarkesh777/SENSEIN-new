import { NextRequest, NextResponse } from 'next/server';
import { getBackendBaseUrl, verifyAdminRequest } from '@/lib/server-api-auth';

let cachedBeforeAfter: any = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

export async function GET() {
  if (cachedBeforeAfter && Date.now() - cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(cachedBeforeAfter);
  }

  try {
    const res = await fetch(`${getBackendBaseUrl()}/content/before-after`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      cachedBeforeAfter = data;
      cachedAt = Date.now();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback
  }

  if (cachedBeforeAfter) {
    return NextResponse.json(cachedBeforeAfter);
  }

  return NextResponse.json({
    title: "DIGITS DON'T LIE",
    stat1Value: '15k+',
    stat1Label: 'Happy Customers',
    stat2Value: '20k+',
    stat2Label: 'Products Delivered',
    stat3Value: '100%',
    stat3Label: 'Quality Assured',
    disclaimer: '*based on Verified Brand Milestones & Customer Records, 2026',
    items: [
      {
        id: 'frizz-defense',
        beforeImage:
          'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/frizz-before.jpg',
        afterImage:
          'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/frizz-after.jpg',
        initialPos: 50,
      },
      {
        id: 'curl-moisture',
        beforeImage:
          'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/curls-before.jpg',
        afterImage:
          'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/curls-after.jpg',
        initialPos: 45,
      },
      {
        id: 'bond-repair',
        beforeImage:
          'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/men-before.jpg',
        afterImage:
          'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/men-after.jpg',
        initialPos: 50,
      },
    ],
    isActive: true,
  });
}

export async function PUT(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/content/before-after`, {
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
        { success: false, error: data?.message || 'Failed to update Before & After section' },
        { status: res.status },
      );
    }

    cachedBeforeAfter = data;
    cachedAt = Date.now();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Backend content service unreachable' },
      { status: 503 },
    );
  }
}
