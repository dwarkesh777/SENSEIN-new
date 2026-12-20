import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

const DATA_URI_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;
const DATA_URI_VIDEO_RE = /^data:video\/(mp4|webm|quicktime|x-m4v);base64,[A-Za-z0-9+/=]+$/i;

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
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly isConfigured: boolean;

  constructor() {
    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
    this.isConfigured = Boolean(cloudName && apiKey && apiSecret);

    if (this.isConfigured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      this.logger.log(`Cloudinary configured for cloud: ${cloudName}`);
    } else {
      this.logger.warn(
        'Cloudinary credentials (CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET) are not configured.',
      );
    }
  }

  private assertConfigured() {
    if (!this.isConfigured) {
      throw new InternalServerErrorException('Media upload service is not configured.');
    }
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

  async uploadImage(
    fileOrUrl: string,
    folder: string = 'sensein/general',
    tags: string[] = ['sensein'],
  ): Promise<{ url: string; publicId: string; format: string }> {
    this.assertConfigured();
    const validSource = this.validateUploadSource(fileOrUrl, false);
    const result: UploadApiResponse = await cloudinary.uploader.upload(validSource, {
      folder,
      tags,
      transformation: [{ quality: 'auto:best', fetch_format: 'auto' }],
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
    };
  }

  async uploadMedia(
    fileOrUrl: string,
    folder: string = 'sensein/showcase',
    tags: string[] = ['sensein', 'showcase'],
  ): Promise<{ url: string; publicId: string; format: string; resourceType: string }> {
    this.assertConfigured();
    const validSource = this.validateUploadSource(fileOrUrl, true);
    const result: UploadApiResponse = await cloudinary.uploader.upload(validSource, {
      folder,
      tags,
      resource_type: 'auto',
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      resourceType: result.resource_type,
    };
  }

  async uploadProductImage(fileOrUrl: string, productSlug?: string) {
    const safeSlug = String(productSlug || 'item')
      .replace(/[^a-z0-9_-]/gi, '')
      .slice(0, 60) || 'item';
    return this.uploadImage(fileOrUrl, 'sensein/products', ['sensein', 'product', safeSlug]);
  }

  async uploadUserAvatar(fileOrUrl: string, userId?: string) {
    const safeUserId = String(userId || 'patron')
      .replace(/[^a-z0-9_-]/gi, '')
      .slice(0, 60) || 'patron';
    return this.uploadImage(fileOrUrl, 'sensein/users', ['sensein', 'user', safeUserId]);
  }
}
