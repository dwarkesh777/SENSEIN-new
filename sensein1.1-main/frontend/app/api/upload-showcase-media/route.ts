import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { verifyAdminRequest } from '@/lib/server-api-auth';

const MAX_PROXY_BYTES = 10 * 1024 * 1024;
const DATA_URI_RE = /^data:(image\/(?:png|jpeg|jpg|webp|gif|avif)|video\/(?:mp4|webm|quicktime|x-m4v));base64,([A-Za-z0-9+/=]+)$/i;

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

const ALLOWED_MIME_PREFIXES = Object.keys(MIME_TO_EXT);

function isPublicHttpsUrl(val: string): boolean {
  if (!/^https:\/\//i.test(val)) return false;
  try {
    const u = new URL(val);
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '::1' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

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
    const contentTypeHeader = req.headers.get('content-type') || '';
    let buffer: Buffer;
    let contentType = 'application/octet-stream';
    let ext = 'bin';
    let folder = 'sensein/showcase';

    if (contentTypeHeader.includes('multipart/form-data')) {
      const incomingFormData = await req.formData();
      const candidate = incomingFormData.get('file');
      const requestedFolder = incomingFormData.get('folder');
      if (typeof requestedFolder === 'string' && requestedFolder.trim()) {
        folder = requestedFolder.replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '') || folder;
      }

      if (!(candidate instanceof File)) {
        return NextResponse.json({ success: false, error: 'Media file is required.' }, { status: 400 });
      }
      if (candidate.size > MAX_PROXY_BYTES) {
        return NextResponse.json(
          { success: false, error: 'File exceeds 10 MB proxy upload limit.' },
          { status: 413 },
        );
      }
      let normalizedType = candidate.type.split(';')[0].trim().toLowerCase();
      if (!normalizedType || !ALLOWED_MIME_PREFIXES.includes(normalizedType)) {
        const lowerName = (candidate.name || '').toLowerCase();
        if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) normalizedType = 'image/jpeg';
        else if (lowerName.endsWith('.png')) normalizedType = 'image/png';
        else if (lowerName.endsWith('.webp')) normalizedType = 'image/webp';
        else if (lowerName.endsWith('.gif')) normalizedType = 'image/gif';
        else if (lowerName.endsWith('.avif')) normalizedType = 'image/avif';
        else if (lowerName.endsWith('.mp4')) normalizedType = 'video/mp4';
        else if (lowerName.endsWith('.webm')) normalizedType = 'video/webm';
        else if (lowerName.endsWith('.mov')) normalizedType = 'video/quicktime';
        else if (lowerName.endsWith('.m4v')) normalizedType = 'video/x-m4v';
      }
      const mimeOk = ALLOWED_MIME_PREFIXES.some((m) => normalizedType === m);
      if (!mimeOk) {
        return NextResponse.json(
          { success: false, error: 'Unsupported media file type.' },
          { status: 400 },
        );
      }
      contentType = normalizedType;
      ext = MIME_TO_EXT[normalizedType] || 'bin';
      buffer = Buffer.from(await candidate.arrayBuffer());
    } else {
      const body = await req.json();
      const raw = String(body?.media || '').trim();
      const tags: string[] = Array.isArray(body?.tags) ? body.tags : [];
      if (tags.includes('before-after')) {
        folder = 'sensein/transformations';
      }

      const dataMatch = raw.match(DATA_URI_RE);
      if (dataMatch) {
        contentType = dataMatch[1].toLowerCase();
        ext = MIME_TO_EXT[contentType] || 'bin';
        buffer = Buffer.from(dataMatch[2], 'base64');
      } else if (isPublicHttpsUrl(raw)) {
        const remoteRes = await fetch(raw);
        if (!remoteRes.ok) {
          return NextResponse.json(
            { success: false, error: `Failed to fetch remote media URL (HTTP ${remoteRes.status}).` },
            { status: 400 },
          );
        }
        const remoteMime = (remoteRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (!MIME_TO_EXT[remoteMime]) {
          return NextResponse.json(
            { success: false, error: 'Unsupported remote media content type.' },
            { status: 400 },
          );
        }
        contentType = remoteMime;
        ext = MIME_TO_EXT[remoteMime];
        buffer = Buffer.from(await remoteRes.arrayBuffer());
      } else {
        return NextResponse.json(
          { success: false, error: 'Media must be a valid image/video data URI or public HTTPS URL.' },
          { status: 400 },
        );
      }
    }

    const key = `${folder}/media-${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    await cfg.s3.send(
      new PutObjectCommand({
        Bucket: cfg.bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return NextResponse.json({
      success: true,
      url: `${cfg.publicUrl}/${key}`,
      publicId: key,
      format: ext,
      resourceType: contentType.startsWith('video/') ? 'video' : 'image',
    });
  } catch (err: any) {
    console.error('Next.js Cloudflare R2 media upload error:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error during upload' },
      { status: 500 },
    );
  }
}
