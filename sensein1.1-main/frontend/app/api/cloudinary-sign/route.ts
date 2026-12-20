import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { verifyAdminRequest } from '@/lib/server-api-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALLOWED_SIGN_KEYS = new Set(['eager', 'source', 'tags', 'upload_preset']);

function getCloudinaryCredentials() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }
  return { cloudName, apiKey, apiSecret };
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  const creds = getCloudinaryCredentials();
  if (!creds) {
    return NextResponse.json(
      { success: false, error: 'Cloudinary credentials are not configured.' },
      { status: 500 },
    );
  }

  try {
    const folder = 'sensein/showcase';
    const timestamp = Math.floor(Date.now() / 1000);
    const body = await req.json().catch(() => ({}));

    const paramsToSign: Record<string, any> = {
      folder,
      timestamp,
    };

    if (body?.params && typeof body.params === 'object') {
      for (const [k, v] of Object.entries(body.params)) {
        if (ALLOWED_SIGN_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number')) {
          paramsToSign[k] = v;
        }
      }
    }

    const sortedKeys = Object.keys(paramsToSign).sort();
    const stringToSign =
      sortedKeys.map((k) => `${k}=${paramsToSign[k]}`).join('&') + creds.apiSecret;
    const signature = crypto.createHash('sha1').update(stringToSign).digest('hex');

    return NextResponse.json(
      {
        success: true,
        cloudName: creds.cloudName,
        apiKey: creds.apiKey,
        timestamp,
        folder,
        signature,
        params: paramsToSign,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          Pragma: 'no-cache',
          Expires: '0',
        },
      },
    );
  } catch (err: any) {
    console.error('Error generating Cloudinary signature (POST):', err);
    return NextResponse.json({ success: false, error: 'Signature generation failed' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  const creds = getCloudinaryCredentials();
  if (!creds) {
    return NextResponse.json(
      { success: false, error: 'Cloudinary credentials are not configured.' },
      { status: 500 },
    );
  }

  try {
    const folder = 'sensein/showcase';
    const timestamp = Math.floor(Date.now() / 1000);
    const stringToSign = `folder=${folder}&timestamp=${timestamp}${creds.apiSecret}`;
    const signature = crypto.createHash('sha1').update(stringToSign).digest('hex');

    return NextResponse.json(
      {
        success: true,
        cloudName: creds.cloudName,
        apiKey: creds.apiKey,
        timestamp,
        folder,
        signature,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          Pragma: 'no-cache',
          Expires: '0',
        },
      },
    );
  } catch (err: any) {
    console.error('Error generating Cloudinary signature (GET):', err);
    return NextResponse.json({ success: false, error: 'Signature generation failed' }, { status: 500 });
  }
}
