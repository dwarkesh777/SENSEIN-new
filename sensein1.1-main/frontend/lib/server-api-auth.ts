import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'super administrator',
  'executive director',
  'operations manager',
]);

export function getBackendBaseUrl(): string {
  const configured = (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (configured) return configured;

  if (process.env.NODE_ENV !== 'production') {
    return 'http://localhost:4000';
  }

  throw new Error('BACKEND_API_URL or NEXT_PUBLIC_API_URL must be configured in production.');
}

export function extractBearerToken(req: NextRequest): string | null {
  const auth = req.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token || token === 'null' || token === 'undefined') return null;
  return token;
}

export interface AdminVerifyResult {
  ok: boolean;
  token?: string;
  user?: any;
  response?: NextResponse;
}

export async function verifyAdminRequest(
  req: NextRequest,
): Promise<AdminVerifyResult> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Admin authentication required.' },
        { status: 401 },
      ),
    };
  }

  try {
    const backendUrl = getBackendBaseUrl();
    const res = await fetch(`${backendUrl}/auth/me`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: 'Invalid or expired admin session.' },
          { status: 401 },
        ),
      };
    }

    const data = await res.json().catch(() => ({}));
    const role = String(data?.user?.role || '').trim().toLowerCase();
    if (!ALLOWED_ADMIN_ROLES.has(role)) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: 'Administrative clearance required.' },
          { status: 403 },
        ),
      };
    }

    return { ok: true, token, user: data.user };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Authentication verification service unavailable.' },
        { status: 503 },
      ),
    };
  }
}
