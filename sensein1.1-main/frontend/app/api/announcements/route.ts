import { NextRequest, NextResponse } from 'next/server';
import { getBackendBaseUrl, verifyAdminRequest } from '@/lib/server-api-auth';

const DEFAULT_ANNOUNCEMENT_DATA = {
  key: 'announcement-bar',
  isActive: true,
  speedSeconds: 30,
  separator: '✦',
  backgroundColor: '#432542',
  textColor: '#FFFFFF',
  items: [
    { id: 'ticker-1', text: 'FIRST ORDER', isTag: true, link: '' },
    { id: 'ticker-2', text: 'COMPLIMENTARY LUXURY TRAVEL SERUM ON ORDERS ABOVE ₹1,999', isTag: false, link: '' },
    { id: 'ticker-3', text: '🌿 100% CLEAN FORMULATION DERMATOLOGICALLY TESTED FREE PAN-INDIA SHIPPING', isTag: false, link: '' },
    { id: 'ticker-4', text: '⚡ USE CODE: LUXE10 FOR EXTRA PRIVILEGE DISCOUNT', isTag: false, link: '' },
    { id: 'ticker-6', text: 'PARISIAN BOTANICAL CELLULAR HAIR ARCHITECTURE', isTag: false, link: '' },
    { id: 'ticker-7', text: '✨ PAN-INDIA EXPRESS DISPATCH ON ORDERS ABOVE ₹999', isTag: false, link: '' },
  ],
};

let cachedAnnouncement: any = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

export async function GET() {
  if (cachedAnnouncement && Date.now() - cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(cachedAnnouncement);
  }

  try {
    const res = await fetch(`${getBackendBaseUrl()}/content/announcements`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      cachedAnnouncement = data;
      cachedAt = Date.now();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback
  }

  if (cachedAnnouncement) {
    return NextResponse.json(cachedAnnouncement);
  }

  return NextResponse.json(DEFAULT_ANNOUNCEMENT_DATA);
}

export async function PUT(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const res = await fetch(`${getBackendBaseUrl()}/content/announcements`, {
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
        { success: false, error: data?.message || 'Failed to update announcements' },
        { status: res.status },
      );
    }

    cachedAnnouncement = data;
    cachedAt = Date.now();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Backend content service unreachable' },
      { status: 503 },
    );
  }
}
