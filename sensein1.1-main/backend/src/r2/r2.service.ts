import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as crypto from 'crypto';

const DATA_URI_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,([A-Za-z0-9+/=]+)$/i;
const DATA_URI_VIDEO_RE = /^data:video\/(mp4|webm|quicktime|x-m4v);base64,([A-Za-z0-9+/=]+)$/i;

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

const ALLOWED_CONTENT_TYPES = new Set(Object.keys(MIME_TO_EXT));

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  if (
    h === 'localhost' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);
  private readonly s3: S3Client | null = null;
  private readonly bucketName: string;
  private readonly publicBaseUrl: string;
  private readonly isConfigured: boolean;

  constructor() {
    const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
    const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
    this.bucketName = (process.env.R2_BUCKET_NAME || '').trim();
    this.publicBaseUrl = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');

    this.isConfigured = Boolean(
      accountId && accessKeyId && secretAccessKey && this.bucketName && this.publicBaseUrl,
    );

    if (this.isConfigured) {
      this.s3 = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      this.logger.log(`Cloudflare R2 configured for bucket "${this.bucketName}"`);
    } else {
      this.logger.warn(
        'Cloudflare R2 credentials (R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_BUCKET_NAME/R2_PUBLIC_URL) are not configured.',
      );
    }
  }

  private assertConfigured(): S3Client {
    if (!this.isConfigured || !this.s3) {
      throw new InternalServerErrorException('Media upload service (Cloudflare R2) is not configured.');
    }
    return this.s3;
  }

  private validateUploadSource(fileOrUrl: string, allowVideo: boolean): string {
    const raw = String(fileOrUrl || '').trim();
    if (!raw) {
      throw new BadRequestException('Media payload is required.');
    }
    if (DATA_URI_IMAGE_RE.test(raw)) {
      return raw;
    }
    if (allowVideo && DATA_URI_VIDEO_RE.test(raw)) {
      return raw;
    }
    if (/^https:\/\//i.test(raw)) {
      let parsed: URL;
      try {
        parsed = new URL(raw);
      } catch {
        throw new BadRequestException('Invalid HTTPS media URL.');
      }
      if (isPrivateOrLoopbackHost(parsed.hostname)) {
        throw new BadRequestException('Internal or private network media URLs are not permitted.');
      }
      return parsed.toString();
    }
    throw new BadRequestException(
      allowVideo
        ? 'Only base64 image/video data URIs or public HTTPS URLs are permitted.'
        : 'Only base64 image data URIs or public HTTPS URLs are permitted.',
    );
  }

  private sanitizeFolder(folder: string): string {
    const cleaned = String(folder || 'sensein/general')
      .replace(/[^a-z0-9/_-]/gi, '')
      .replace(/^\/+|\/+$/g, '');
    return cleaned || 'sensein/general';
  }

  private inferExtensionFromUrl(urlStr: string, allowVideo: boolean): { ext: string; contentType: string } | null {
    const clean = urlStr.split('?')[0].toLowerCase();
    if (clean.endsWith('.png')) return { ext: 'png', contentType: 'image/png' };
    if (clean.endsWith('.webp')) return { ext: 'webp', contentType: 'image/webp' };
    if (clean.endsWith('.gif')) return { ext: 'gif', contentType: 'image/gif' };
    if (clean.endsWith('.avif')) return { ext: 'avif', contentType: 'image/avif' };
    if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return { ext: 'jpg', contentType: 'image/jpeg' };
    if (allowVideo && clean.endsWith('.mp4')) return { ext: 'mp4', contentType: 'video/mp4' };
    if (allowVideo && clean.endsWith('.webm')) return { ext: 'webm', contentType: 'video/webm' };
    if (allowVideo && clean.endsWith('.mov')) return { ext: 'mov', contentType: 'video/quicktime' };
    if (allowVideo && clean.endsWith('.m4v')) return { ext: 'm4v', contentType: 'video/x-m4v' };
    return null;
  }

  private async resolveUploadBuffer(
    validSource: string,
    allowVideo: boolean,
  ): Promise<{ buffer: Buffer; contentType: string; ext: string; resourceType: 'image' | 'video' }> {
    const imgMatch = validSource.match(DATA_URI_IMAGE_RE);
    if (imgMatch) {
      const sub = imgMatch[1].toLowerCase() === 'jpeg' ? 'jpg' : imgMatch[1].toLowerCase();
      const contentType = `image/${sub === 'jpg' ? 'jpeg' : sub}`;
      return {
        buffer: Buffer.from(imgMatch[2], 'base64'),
        contentType,
        ext: sub,
        resourceType: 'image',
      };
    }

    const vidMatch = allowVideo ? validSource.match(DATA_URI_VIDEO_RE) : null;
    if (vidMatch) {
      const rawSub = vidMatch[1].toLowerCase();
      const contentType = `video/${rawSub}`;
      const ext = MIME_TO_EXT[contentType] || 'mp4';
      return {
        buffer: Buffer.from(vidMatch[2], 'base64'),
        contentType,
        ext,
        resourceType: 'video',
      };
    }

    // Remote HTTPS URL
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(validSource, { signal: controller.signal });
      if (!res.ok) {
        throw new BadRequestException(`Failed to fetch remote media URL (HTTP ${res.status}).`);
      }
      const headerType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const inferred = this.inferExtensionFromUrl(validSource, allowVideo);
      const contentType = ALLOWED_CONTENT_TYPES.has(headerType)
        ? headerType
        : inferred?.contentType || '';

      if (!contentType || (!allowVideo && contentType.startsWith('video/'))) {
        throw new BadRequestException('Unsupported remote media content type.');
      }

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length === 0) {
        throw new BadRequestException('Remote media URL returned an empty payload.');
      }

      const ext = MIME_TO_EXT[contentType] || inferred?.ext || 'jpg';
      return {
        buffer,
        contentType,
        ext,
        resourceType: contentType.startsWith('video/') ? 'video' : 'image',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private async putBufferToR2(
    buffer: Buffer,
    folder: string,
    prefix: string,
    ext: string,
    contentType: string,
  ): Promise<{ url: string; key: string }> {
    const s3 = this.assertConfigured();
    const safeFolder = this.sanitizeFolder(folder);
    const safePrefix = String(prefix || 'media')
      .replace(/[^a-z0-9_-]/gi, '')
      .slice(0, 60) || 'media';
    const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const key = `${safeFolder}/${safePrefix}-${uniqueSuffix}.${ext}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return {
      key,
      url: `${this.publicBaseUrl}/${key}`,
    };
  }

  async uploadImage(
    fileOrUrl: string,
    folder: string = 'sensein/general',
    _tags: string[] = ['sensein'],
    namePrefix: string = 'image',
  ): Promise<{ url: string; publicId: string; format: string }> {
    this.assertConfigured();
    const validSource = this.validateUploadSource(fileOrUrl, false);
    const { buffer, contentType, ext } = await this.resolveUploadBuffer(validSource, false);
    const { url, key } = await this.putBufferToR2(buffer, folder, namePrefix, ext, contentType);

    return {
      url,
      publicId: key,
      format: ext,
    };
  }

  async uploadMedia(
    fileOrUrl: string,
    folder: string = 'sensein/showcase',
    tags: string[] = ['sensein', 'showcase'],
  ): Promise<{ url: string; publicId: string; format: string; resourceType: string }> {
    this.assertConfigured();
    const validSource = this.validateUploadSource(fileOrUrl, true);
    const { buffer, contentType, ext, resourceType } = await this.resolveUploadBuffer(validSource, true);
    const targetFolder = tags.includes('before-after') ? 'sensein/transformations' : folder;
    const { url, key } = await this.putBufferToR2(buffer, targetFolder, 'media', ext, contentType);

    return {
      url,
      publicId: key,
      format: ext,
      resourceType,
    };
  }

  async uploadProductImage(fileOrUrl: string, productSlug?: string) {
    const safeSlug =
      String(productSlug || 'item')
        .replace(/[^a-z0-9_-]/gi, '')
        .slice(0, 60) || 'item';
    const targetFolder = safeSlug === 'hero-banner' ? 'sensein/hero' : 'sensein/products';
    return this.uploadImage(fileOrUrl, targetFolder, ['sensein', 'product', safeSlug], safeSlug);
  }

  async uploadUserAvatar(fileOrUrl: string, userId?: string) {
    const safeUserId =
      String(userId || 'patron')
        .replace(/[^a-z0-9_-]/gi, '')
        .slice(0, 60) || 'patron';
    return this.uploadImage(fileOrUrl, 'sensein/users', ['sensein', 'user', safeUserId], safeUserId);
  }

  async createPresignedUploadUrl(options: {
    folder?: string;
    fileName?: string;
    contentType?: string;
  }): Promise<{
    uploadUrl: string;
    publicUrl: string;
    key: string;
    contentType: string;
  }> {
    const s3 = this.assertConfigured();
    const rawContentType = String(options.contentType || 'application/octet-stream')
      .split(';')[0]
      .trim()
      .toLowerCase();

    if (!ALLOWED_CONTENT_TYPES.has(rawContentType)) {
      throw new BadRequestException(`Unsupported media content type: ${rawContentType}`);
    }

    const folder = this.sanitizeFolder(options.folder || 'sensein/showcase');
    const rawBase = String(options.fileName || 'media')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9_-]/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'media';
    const ext = MIME_TO_EXT[rawContentType] || 'bin';
    const key = `${folder}/${rawBase}-${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ContentType: rawContentType,
      CacheControl: 'public, max-age=31536000, immutable',
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });
    return {
      uploadUrl,
      publicUrl: `${this.publicBaseUrl}/${key}`,
      key,
      contentType: rawContentType,
    };
  }
}

