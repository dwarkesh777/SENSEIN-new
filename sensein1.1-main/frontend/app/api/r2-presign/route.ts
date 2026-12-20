import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { verifyAdminRequest } from '@/lib/server-api-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-m4v': 'm4v',
};

function getR2Config() {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucketName = (process.env.R2_BUCKET_NAME || '').trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '')
    .trim()
    .replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
    return null;
  }

  const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  return { s3, bucketName, publicUrl };
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return auth.response;

  const cfg = getR2Config();
  if (!cfg) {
    return NextResponse.json(
      { success: false, error: 'Cloudflare R2 credentials are not configured.' },
      { status: 500 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const rawContentType = String(body?.contentType || 'application/octet-stream')
      .split(';')[0]
      .trim()
      .toLowerCase();

    const ext = MIME_TO_EXT[rawContentType];
    if (!ext) {
      return NextResponse.json(
        { success: false, error: `Unsupported media content type: ${rawContentType}` },
        { status: 400 },
      );
    }

    const folder = String(body?.folder || 'sensein/showcase')
      .replace(/[^a-z0-9/_-]/gi, '')
      .replace(/^\/+|\/+$/g, '') || 'sensein/showcase';

    const rawBase = String(body?.fileName || 'media')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9_-]/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'media';

    const key = `${folder}/${rawBase}-${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: cfg.bucketName,
      Key: key,
      ContentType: rawContentType,
      CacheControl: 'public, max-age=31536000, immutable',
    });

    const uploadUrl = await getSignedUrl(cfg.s3, command, { expiresIn: 900 });

    return NextResponse.json(
      {
        success: true,
        uploadUrl,
        publicUrl: `${cfg.publicUrl}/${key}`,
        key,
        contentType: rawContentType,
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
    console.error('Error generating R2 presigned upload URL:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to generate R2 upload URL.' },
      { status: 500 },
    );
  }
}

