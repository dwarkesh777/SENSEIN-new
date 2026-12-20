import { Controller, Post, Body, BadRequestException, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CloudinaryService } from './cloudinary.service';
import { AdminGuard } from '../auth/admin.guard';
import { UserGuard } from '../auth/user.guard';

@ApiTags('Cloudinary Media Storage')
@Controller('cloudinary')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('upload-showcase-media')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a photo or video to Cloudinary for 3D showcase deck (Admin)' })
  @ApiResponse({ status: 200, description: 'Showcase media uploaded successfully' })
  async uploadShowcaseMedia(@Body() body: { media: string; tags?: string[] }) {
    if (!body?.media) {
      throw new BadRequestException('Media data (base64 data URI) or HTTPS URL is required');
    }
    const safeTags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).replace(/[^a-z0-9_-]/gi, '')).filter(Boolean).slice(0, 10)
      : undefined;
    const uploaded = await this.cloudinaryService.uploadMedia(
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
  @ApiOperation({ summary: 'Upload a product image to Cloudinary and return secure URL (Admin)' })
  @ApiResponse({ status: 200, description: 'Product image uploaded to Cloudinary' })
  async uploadProductImage(@Body() body: { image: string; productSlug?: string }) {
    if (!body?.image) {
      throw new BadRequestException('Image data (base64 data URI) or HTTPS URL is required');
    }
    const uploaded = await this.cloudinaryService.uploadProductImage(body.image, body.productSlug);
    return {
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }

  @Post('upload-user-avatar')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload an authenticated user avatar to Cloudinary' })
  @ApiResponse({ status: 200, description: 'User avatar uploaded to Cloudinary' })
  async uploadUserAvatar(
    @Body() body: { image: string },
    @Req() req: any,
  ) {
    if (!body?.image) {
      throw new BadRequestException('Avatar image data (base64 data URI) or HTTPS URL is required');
    }
    const userId = String(req?.authUser?.sub || 'patron');
    const uploaded = await this.cloudinaryService.uploadUserAvatar(body.image, userId);
    return {
      success: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }
}
