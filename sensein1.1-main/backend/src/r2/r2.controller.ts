import { Controller, Post, Body, BadRequestException, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { R2Service } from './r2.service';
import { AdminGuard } from '../auth/admin.guard';
import { UserGuard } from '../auth/user.guard';

@ApiTags('Cloudflare R2 Media Storage')
@Controller(['r2', 'cloudinary'])
export class R2Controller {
  constructor(private readonly r2Service: R2Service) {}

  @Post('presign')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate a presigned Cloudflare R2 PUT URL for direct upload (Admin)' })
  @ApiResponse({ status: 200, description: 'Presigned R2 upload URL generated' })
  async presignUpload(
    @Body() body: { folder?: string; fileName?: string; contentType?: string },
  ) {
    const signed = await this.r2Service.createPresignedUploadUrl({
      folder: body?.folder,
      fileName: body?.fileName,
      contentType: body?.contentType,
    });
    return {
      success: true,
      ...signed,
    };
  }

  @Post('upload-showcase-media')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a photo or video to Cloudflare R2 for showcase/transformations (Admin)' })
  @ApiResponse({ status: 200, description: 'Showcase media uploaded successfully' })
  async uploadShowcaseMedia(@Body() body: { media: string; tags?: string[] }) {
    if (!body?.media) {
      throw new BadRequestException('Media data (base64 data URI) or HTTPS URL is required');
    }
    const safeTags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).replace(/[^a-z0-9_-]/gi, '')).filter(Boolean).slice(0, 10)
      : undefined;
    const uploaded = await this.r2Service.uploadMedia(
      body.media,
      'sensein/showcase',
      safeTags && safeTags.length > 0 ? safeTags : ['sensein', 'showcase'],
    );
    return {
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
      format: uploaded.format,
      resourceType: uploaded.resourceType,
    };
  }

  @Post('upload-product-image')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a product or banner image to Cloudflare R2 and return public URL (Admin)' })
  @ApiResponse({ status: 200, description: 'Product image uploaded to Cloudflare R2' })
  async uploadProductImage(@Body() body: { image: string; productSlug?: string }) {
    if (!body?.image) {
      throw new BadRequestException('Image data (base64 data URI) or HTTPS URL is required');
    }
    const uploaded = await this.r2Service.uploadProductImage(body.image, body.productSlug);
    return {
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }

  @Post('upload-user-avatar')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload an authenticated user avatar to Cloudflare R2' })
  @ApiResponse({ status: 200, description: 'User avatar uploaded to Cloudflare R2' })
  async uploadUserAvatar(
    @Body() body: { image: string },
    @Req() req: any,
  ) {
    if (!body?.image) {
      throw new BadRequestException('Avatar image data (base64 data URI) or HTTPS URL is required');
    }
    const userId = String(req?.authUser?.sub || 'patron');
    const uploaded = await this.r2Service.uploadUserAvatar(body.image, userId);
    return {
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }
}

