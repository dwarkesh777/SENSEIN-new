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

function decodeSegmentSafely(segment: string): string {
  let current = String(segment || '');
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

function validateAndBuildTargetUrl(slugSegments: string[], req: NextRequest): string | null {
  if (!Array.isArray(slugSegments) || slugSegments.length === 0 || slugSegments.length > 2) {
    return null;
  }

  const cleanSegments: string[] = [];
  for (let i = 0; i < slugSegments.length; i++) {
    const decoded = decodeSegmentSafely(slugSegments[i]).trim();
    if (
      !decoded ||
      decoded === '.' ||
      decoded === '..' ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      decoded.includes('%') ||
      !/^[a-zA-Z0-9._-]+$/.test(decoded)
    ) {
      return null;
    }
    if (i === 1 && decoded !== 'stock') {
      return null;
    }
    cleanSegments.push(encodeURIComponent(decoded));
  }

  const searchParams = new URLSearchParams(req.nextUrl.searchParams);
  searchParams.delete('_t');
  const qs = searchParams.toString();
  return `${getBackendBaseUrl()}/products/${cleanSegments.join('/')}${qs ? `?${qs}` : ''}`;
}

function purgeCatalogCache() {
  try {
    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath('/admin');
  } catch {
    // Ignore revalidate errors
  }
}

export async function GET(
  req: NextRequest,
  context: { params: { slug: string[] } },
) {
  const targetUrl = validateAndBuildTargetUrl(context.params.slug || [], req);
  if (!targetUrl) {
    return NextResponse.json(
      { error: 'Invalid product identifier path.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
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

export async function PATCH(
  req: NextRequest,
  context: { params: { slug: string[] } },
) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  const targetUrl = validateAndBuildTargetUrl(context.params.slug || [], req);
  if (!targetUrl) {
    return NextResponse.json(
      { error: 'Invalid product identifier path.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const body = await req.json();
    const res = await fetch(targetUrl, {
      method: 'PATCH',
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
      purgeCatalogCache();
    }

    return NextResponse.json(data, {
      status: res.status,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update product in inventory backend' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: { slug: string[] } },
) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  const targetUrl = validateAndBuildTargetUrl(context.params.slug || [], req);
  if (!targetUrl) {
    return NextResponse.json(
      { error: 'Invalid product identifier path.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const res = await fetch(targetUrl, {
      method: 'DELETE',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${auth.token}`,
      },
    });

    const text = await res.text();
    let data: any;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text };
    }

    if (res.ok) {
      purgeCatalogCache();
    }

    return NextResponse.json(data, {
      status: res.status,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete product in inventory backend' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
