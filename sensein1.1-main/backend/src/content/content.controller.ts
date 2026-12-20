import {
  Controller,
  Get,
  Put,
  Patch,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ContentService } from './content.service';
import {
  UpdateBannerDto,
  UpdatePrivilegeBannerDto,
  UpdateCartMilestonesDto,
  UpdateShowcaseDto,
  UpdateBeforeAfterDto,
  UpdateAnnouncementDto,
} from './content.dto';
import { AdminGuard } from '../auth/admin.guard';

@ApiTags('Content & Banners')
@Controller(['content', 'api/content'])
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  // --- HERO BANNER ---
  @Get(['banner', 'hero-banner'])
  @ApiOperation({ summary: 'Get active storefront hero banner configuration' })
  @ApiResponse({ status: 200, description: 'Active hero banner configuration returned' })
  async getHeroBanner() {
    return this.contentService.getHeroBanner();
  }

  @Put(['banner', 'hero-banner'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update storefront hero banner (Admin Authorized)' })
  @ApiResponse({ status: 200, description: 'Hero banner updated in MongoDB Atlas' })
  async updateHeroBanner(@Body() dto: UpdateBannerDto) {
    return this.contentService.updateHeroBanner(dto);
  }

  @Patch(['banner', 'hero-banner'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Patch storefront hero banner (Admin Authorized)' })
  async patchHeroBanner(@Body() dto: UpdateBannerDto) {
    return this.contentService.updateHeroBanner(dto);
  }

  // --- PRIVILEGE MILESTONE CALLOUT BANNER ---
  @Get(['privilege-banner', 'milestone-banner'])
  @ApiOperation({ summary: 'Get active storefront privilege milestone callout banner configuration' })
  @ApiResponse({ status: 200, description: 'Active privilege milestone banner configuration returned' })
  async getPrivilegeBanner() {
    return this.contentService.getPrivilegeBanner();
  }

  @Put(['privilege-banner', 'milestone-banner'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update storefront privilege milestone callout banner (Admin Authorized)' })
  @ApiResponse({ status: 200, description: 'Privilege banner updated in MongoDB Atlas' })
  async updatePrivilegeBanner(@Body() dto: UpdatePrivilegeBannerDto) {
    return this.contentService.updatePrivilegeBanner(dto);
  }

  @Patch(['privilege-banner', 'milestone-banner'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Patch storefront privilege milestone callout banner (Admin Authorized)' })
  async patchPrivilegeBanner(@Body() dto: UpdatePrivilegeBannerDto) {
    return this.contentService.updatePrivilegeBanner(dto);
  }

  // --- CART REWARD MILESTONE TIERS ---
  @Get(['cart-milestones', 'milestones'])
  @ApiOperation({ summary: 'Get active cart reward milestone tiers configuration' })
  @ApiResponse({ status: 200, description: 'Cart reward milestone tiers returned' })
  async getCartMilestones() {
    return this.contentService.getCartMilestones();
  }

  @Put(['cart-milestones', 'milestones'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update cart reward milestone tiers (Admin Authorized)' })
  @ApiResponse({ status: 200, description: 'Cart milestones updated in MongoDB Atlas' })
  async updateCartMilestones(@Body() dto: UpdateCartMilestonesDto) {
    return this.contentService.updateCartMilestones(dto);
  }

  @Patch(['cart-milestones', 'milestones'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Patch cart reward milestone tiers (Admin Authorized)' })
  async patchCartMilestones(@Body() dto: UpdateCartMilestonesDto) {
    return this.contentService.updateCartMilestones(dto);
  }

  // --- 3D PRODUCT SHOWCASE CAROUSEL ---
  @Get(['showcase', 'deck', 'real-results'])
  @ApiOperation({ summary: 'Get active 3D product showcase carousel configuration' })
  @ApiResponse({ status: 200, description: 'Showcase card deck returned' })
  async getShowcase() {
    return this.contentService.getShowcase();
  }

  @Put(['showcase', 'deck', 'real-results'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update 3D product showcase deck (Admin Authorized)' })
  @ApiResponse({ status: 200, description: 'Showcase deck updated in MongoDB Atlas' })
  async updateShowcase(@Body() dto: UpdateShowcaseDto) {
    return this.contentService.updateShowcase(dto);
  }

  @Patch(['showcase', 'deck', 'real-results'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Patch 3D product showcase deck (Admin Authorized)' })
  async patchShowcase(@Body() dto: UpdateShowcaseDto) {
    return this.contentService.updateShowcase(dto);
  }

  // --- BEFORE & AFTER TRANSFORMATIONS ---
  @Get(['before-after', 'transformations'])
  @ApiOperation({ summary: 'Get active storefront Before & After comparisons configuration' })
  @ApiResponse({ status: 200, description: 'Before & After comparison cards returned' })
  async getBeforeAfter() {
    return this.contentService.getBeforeAfter();
  }

  @Put(['before-after', 'transformations'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update Before & After comparisons (Admin Authorized)' })
  @ApiResponse({ status: 200, description: 'Before & After section updated in MongoDB Atlas' })
  async updateBeforeAfter(@Body() dto: UpdateBeforeAfterDto) {
    return this.contentService.updateBeforeAfter(dto);
  }

  @Patch(['before-after', 'transformations'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Patch Before & After comparisons (Admin Authorized)' })
  async patchBeforeAfter(@Body() dto: UpdateBeforeAfterDto) {
    return this.contentService.updateBeforeAfter(dto);
  }

  // --- ANNOUNCEMENT BAR TICKER ---
  @Get(['announcements', 'ticker', 'announcement-bar'])
  @ApiOperation({ summary: 'Get active storefront announcement ticker bar configuration' })
  @ApiResponse({ status: 200, description: 'Announcement bar config and ticker messages returned' })
  async getAnnouncements() {
    return this.contentService.getAnnouncements();
  }

  @Put(['announcements', 'ticker', 'announcement-bar'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Update storefront announcement ticker bar (Admin Authorized)' })
  @ApiResponse({ status: 200, description: 'Announcement bar updated in MongoDB Atlas' })
  async updateAnnouncements(@Body() dto: UpdateAnnouncementDto) {
    return this.contentService.updateAnnouncements(dto);
  }

  @Patch(['announcements', 'ticker', 'announcement-bar'])
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Patch storefront announcement ticker bar (Admin Authorized)' })
  async patchAnnouncements(@Body() dto: UpdateAnnouncementDto) {
    return this.contentService.updateAnnouncements(dto);
  }
}
