import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Banner, BannerDocument } from './banner.schema';
import { Showcase, ShowcaseDocument } from './showcase.schema';
import { BeforeAfter, BeforeAfterDocument } from './before-after.schema';
import { Announcement, AnnouncementDocument } from './announcement.schema';
import { UpdateBannerDto, UpdateShowcaseDto, UpdateBeforeAfterDto, UpdateAnnouncementDto } from './content.dto';

export const DEFAULT_ANNOUNCEMENT_CONFIG = {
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
    { id: 'ticker-5', text: '🧪 LIVE PAYMENT VERIFICATION: ₹1 TEST ITEM AVAILABLE IN CATALOG', isTag: false, link: '' },
    { id: 'ticker-6', text: 'PARISIAN BOTANICAL CELLULAR HAIR ARCHITECTURE', isTag: false, link: '' },
    { id: 'ticker-7', text: '✨ PAN-INDIA EXPRESS DISPATCH ON ORDERS ABOVE ₹999', isTag: false, link: '' },
  ],
};

export const DEFAULT_HERO_BANNER = {
  key: 'hero-banner',
  badge: 'INTRODUCING THE NEW PACKAGING',
  title: 'REPAIR. RESTORE. REVEAL.',
  subtitle:
    'Meet the refreshed Damage Hair Repair range for your hair-care routine.',
  ctaText: 'MEET YOUR NEW HAIR CARE',
  ctaLink: '/shop',
  imageUrl:
    'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/hero/sensein-perfume-bottle.jpg',
  overlayDarkness: 40,
  textAlign: 'center',
  showArc: true,
  isActive: true,
  autoplay: true,
  autoplayIntervalSeconds: 5,
  slides: [
    {
      id: 'slide-1',
      badge: 'INTRODUCING THE NEW PACKAGING',
      title: 'REPAIR. RESTORE. REVEAL.',
      subtitle: 'Meet the refreshed Damage Hair Repair range for your hair-care routine.',
      ctaText: 'MEET YOUR NEW HAIR CARE',
      ctaLink: '/shop',
      imageUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/hero/sensein-perfume-bottle.jpg',
      overlayDarkness: 40,
      textAlign: 'center',
      isActive: true,
    },
    {
      id: 'slide-2',
      badge: 'OFFICIAL SENSEIN® PARIS',
      title: 'SALON LUXURY RE-ENGINEERED',
      subtitle:
        'High-performance botanical formulas crafted with clean ingredients for Indian hair textures.',
      ctaText: 'EXPLORE COLLECTION',
      ctaLink: '/shop',
      imageUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/hero/sensein-perfume-bottle.jpg',
      overlayDarkness: 40,
      textAlign: 'center',
      isActive: true,
    },
  ],
};

export const DEFAULT_PRIVILEGE_BANNER = {
  key: 'privilege-banner',
  badge: 'Privilege Unlocks',
  title: 'Luxury Tier Gifts with Every Order',
  subtitle:
    'Unlock complimentary deluxe samples at ₹999, our Rosewood & Velvet Travel Pouch at ₹1,999, and a Full-Size French Plum Elixir (₹1,499 value) at ₹2,999.',
  ctaText: 'Start Curating Your Bag',
  ctaLink: '/shop',
  backgroundColor: '#5A3859',
  textColor: '#FFFFFF',
  isActive: true,
};

export const DEFAULT_CART_MILESTONES = {
  key: 'cart-milestones',
  title: 'Complimentary Gifts Included:',
  isActive: true,
  tiers: [
    {
      id: 'tier-1',
      threshold: 999,
      subtitle: '1 Product',
      cardLabel: 'Sample Vial',
      reward: 'Complimentary Botanical Sample Vial (15ml)',
      rewardValue: 299,
    },
    {
      id: 'tier-2',
      threshold: 1399,
      subtitle: '2 Products',
      cardLabel: 'Travel Kit',
      reward: 'Velvet Travel Pouch & Rosewood Styling Comb',
      rewardValue: 599,
    },
    {
      id: 'tier-3',
      threshold: 2999,
      subtitle: '3+ Products',
      cardLabel: 'Luxury Elixir',
      reward: 'Full-Size Luxury French Plum Hair Elixir',
      rewardValue: 1499,
    },
  ],
};

export const DEFAULT_SHOWCASE_CONFIG = {
  key: 'real-results-showcase',
  badge: 'REAL PEOPLE REAL RESULTS',
  title: 'REAL PEOPLE. REAL RESULTS.',
  subtitle: 'Experience salon-grade transformations verified by clinical hair specialists.',
  mode: 'custom',
  autoRotate: true,
  rotationIntervalMs: 2500,
  cards: [
    {
      id: 'media-card-1',
      mediaType: 'image',
      image:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-1.jpg',
      mediaUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-1.jpg',
    },
    {
      id: 'media-card-2',
      mediaType: 'image',
      image:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-2.jpg',
      mediaUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-2.jpg',
    },
    {
      id: 'media-card-3',
      mediaType: 'image',
      image:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-3.jpg',
      mediaUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-3.jpg',
    },
    {
      id: 'media-card-4',
      mediaType: 'image',
      image:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-4.jpg',
      mediaUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-4.jpg',
    },
    {
      id: 'media-card-5',
      mediaType: 'image',
      image:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-1.jpg',
      mediaUrl:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-1.jpg',
    },
  ],
};

export const DEFAULT_BEFORE_AFTER_CONFIG = {
  key: 'before-after-section',
  title: "DIGITS DON'T LIE",
  stat1Value: '15k+',
  stat1Label: 'Happy Customers',
  stat2Value: '20k+',
  stat2Label: 'Products Delivered',
  stat3Value: '100%',
  stat3Label: 'Quality Assured',
  disclaimer: '*based on Verified Brand Milestones & Customer Records, 2026',
  items: [
    {
      id: 'frizz-defense',
      beforeImage:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/frizz-before.jpg',
      afterImage:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/frizz-after.jpg',
      initialPos: 50,
    },
    {
      id: 'curl-moisture',
      beforeImage:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/curls-before.jpg',
      afterImage:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/curls-after.jpg',
      initialPos: 45,
    },
    {
      id: 'bond-repair',
      beforeImage:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/men-before.jpg',
      afterImage:
        'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/transformations/men-after.jpg',
      initialPos: 50,
    },
  ],
  isActive: true,
};

@Injectable()
export class ContentService implements OnModuleInit {
  private readonly logger = new Logger(ContentService.name);
  private cachedHeroBanner: any = { ...DEFAULT_HERO_BANNER };
  private cachedPrivilegeBanner: any = { ...DEFAULT_PRIVILEGE_BANNER };
  private cachedCartMilestones: any = { ...DEFAULT_CART_MILESTONES };
  private cachedShowcase: any = { ...DEFAULT_SHOWCASE_CONFIG };
  private cachedBeforeAfter: any = { ...DEFAULT_BEFORE_AFTER_CONFIG };
  private cachedAnnouncement: any = { ...DEFAULT_ANNOUNCEMENT_CONFIG };

  constructor(
    @InjectModel(Banner.name)
    private readonly bannerModel: Model<BannerDocument>,
    @InjectModel(Showcase.name)
    private readonly showcaseModel: Model<ShowcaseDocument>,
    @InjectModel(BeforeAfter.name)
    private readonly beforeAfterModel: Model<BeforeAfterDocument>,
    @InjectModel(Announcement.name)
    private readonly announcementModel: Model<AnnouncementDocument>,
  ) {}

  async onModuleInit() {
    // 1. Seed or sanitize hero banner
    try {
      const existingBanner = await this.bannerModel.findOne({ key: 'hero-banner' });
      if (!existingBanner) {
        this.logger.log('Seeding initial SENSEIN luxury hero banner in MongoDB...');
        await this.bannerModel.create(DEFAULT_HERO_BANNER);
      } else {
        if (
          (existingBanner.imageUrl && existingBanner.imageUrl.includes('sensein-hair-wax-1.jpg')) ||
          (existingBanner.title && existingBanner.title.includes('HAUTE SALON')) ||
          (existingBanner.ctaText && existingBanner.ctaText.includes('STYLING WAX'))
        ) {
          Object.assign(existingBanner, DEFAULT_HERO_BANNER);
          await existingBanner.save();
        }
        this.cachedHeroBanner = existingBanner.toObject ? existingBanner.toObject() : existingBanner;
      }
    } catch (err: any) {
      this.logger.warn(`Hero banner initialization notice: ${err.message}`);
    }

    // 2. Seed showcase deck
    try {
      const existingShowcase = await this.showcaseModel.findOne({ key: 'real-results-showcase' });
      if (!existingShowcase) {
        this.logger.log('Seeding initial 3D Real Results Showcase deck in MongoDB...');
        await this.showcaseModel.create(DEFAULT_SHOWCASE_CONFIG);
      } else {
        this.cachedShowcase = existingShowcase.toObject ? existingShowcase.toObject() : existingShowcase;
      }
    } catch (err: any) {
      this.logger.warn(`Showcase deck initialization notice: ${err.message}`);
    }

    // 3. Seed or migrate Before & After transformations section
    try {
      const existingBeforeAfter = await this.beforeAfterModel.findOne({ key: 'before-after-section' });
      if (!existingBeforeAfter) {
        this.logger.log('Seeding initial Before & After Transformations in MongoDB...');
        await this.beforeAfterModel.create(DEFAULT_BEFORE_AFTER_CONFIG);
      } else {
        if (
          existingBeforeAfter.stat1Value === '98%' &&
          existingBeforeAfter.stat1Label === 'Frizz Control Index'
        ) {
          existingBeforeAfter.stat1Value = DEFAULT_BEFORE_AFTER_CONFIG.stat1Value;
          existingBeforeAfter.stat1Label = DEFAULT_BEFORE_AFTER_CONFIG.stat1Label;
          existingBeforeAfter.stat2Value = DEFAULT_BEFORE_AFTER_CONFIG.stat2Value;
          existingBeforeAfter.stat2Label = DEFAULT_BEFORE_AFTER_CONFIG.stat2Label;
          existingBeforeAfter.stat3Value = DEFAULT_BEFORE_AFTER_CONFIG.stat3Value;
          existingBeforeAfter.stat3Label = DEFAULT_BEFORE_AFTER_CONFIG.stat3Label;
          if (existingBeforeAfter.disclaimer === '*based on Independent Clinical Studies, 2026') {
            existingBeforeAfter.disclaimer = DEFAULT_BEFORE_AFTER_CONFIG.disclaimer;
          }
          await existingBeforeAfter.save();
          this.logger.log('Updated legacy Before & After clinical stats to 15k+/20k+/100% defaults in MongoDB.');
        }
        this.cachedBeforeAfter = existingBeforeAfter.toObject ? existingBeforeAfter.toObject() : existingBeforeAfter;
      }
    } catch (err: any) {
      this.logger.warn(`Before & After section initialization notice: ${err.message}`);
    }

    // 4. Seed Announcement bar ticker in MongoDB
    try {
      const existingAnnouncement = await this.announcementModel.findOne({ key: 'announcement-bar' });
      if (!existingAnnouncement) {
        this.logger.log('Seeding initial Announcement Bar Ticker in MongoDB...');
        await this.announcementModel.create(DEFAULT_ANNOUNCEMENT_CONFIG);
      } else {
        this.cachedAnnouncement = existingAnnouncement.toObject ? existingAnnouncement.toObject() : existingAnnouncement;
      }
    } catch (err: any) {
      this.logger.warn(`Announcement bar initialization notice: ${err.message}`);
    }

    // 5. Seed Privilege Callout Banner in MongoDB
    try {
      const existingPrivilege = await this.bannerModel.findOne({ key: 'privilege-banner' });
      if (!existingPrivilege) {
        this.logger.log('Seeding initial Privilege Milestone Callout Banner in MongoDB...');
        await this.bannerModel.create(DEFAULT_PRIVILEGE_BANNER);
      } else {
        this.cachedPrivilegeBanner = existingPrivilege.toObject ? existingPrivilege.toObject() : existingPrivilege;
      }
    } catch (err: any) {
      this.logger.warn(`Privilege banner initialization notice: ${err.message}`);
    }

    // 6. Seed Cart Reward Milestones in MongoDB
    try {
      const existingMilestones = await this.bannerModel.findOne({ key: 'cart-milestones' });
      if (!existingMilestones) {
        this.logger.log('Seeding initial Cart Reward Milestones in MongoDB...');
        await this.bannerModel.create(DEFAULT_CART_MILESTONES);
      } else {
        this.cachedCartMilestones = existingMilestones.toObject ? existingMilestones.toObject() : existingMilestones;
      }
    } catch (err: any) {
      this.logger.warn(`Cart milestones initialization notice: ${err.message}`);
    }
  }

  // --- HERO BANNER ---
  async getHeroBanner(): Promise<any> {
    try {
      const found = await this.bannerModel.findOne({ key: 'hero-banner' }).lean();
      if (found) {
        const bannerData = found as any;
        if (!bannerData.slides || !Array.isArray(bannerData.slides) || bannerData.slides.length === 0) {
          bannerData.slides = [
            {
              id: 'slide-1',
              badge: bannerData.badge ?? '',
              title: bannerData.title ?? DEFAULT_HERO_BANNER.title,
              subtitle: bannerData.subtitle ?? DEFAULT_HERO_BANNER.subtitle,
              ctaText: bannerData.ctaText ?? DEFAULT_HERO_BANNER.ctaText,
              ctaLink: bannerData.ctaLink ?? DEFAULT_HERO_BANNER.ctaLink,
              imageUrl: bannerData.imageUrl || DEFAULT_HERO_BANNER.imageUrl,
              mobileImageUrl: bannerData.mobileImageUrl || '',
              overlayDarkness: bannerData.overlayDarkness !== undefined ? bannerData.overlayDarkness : 40,
              textAlign: bannerData.textAlign || 'center',
              showContent: bannerData.showContent !== undefined ? bannerData.showContent : true,
              showCta: bannerData.showCta !== undefined ? bannerData.showCta : true,
              isActive: true,
            },
          ];
        }
        if (bannerData.autoplay === undefined) bannerData.autoplay = true;
        if (bannerData.autoplayIntervalSeconds === undefined) bannerData.autoplayIntervalSeconds = 5;

        this.cachedHeroBanner = bannerData;
        return bannerData;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch hero banner from MongoDB, returning fallback: ${err.message}`);
    }
    return this.cachedHeroBanner;
  }

  async updateHeroBanner(dto: UpdateBannerDto): Promise<any> {
    const payload: any = {
      ...dto,
      key: 'hero-banner',
    };

    // If slides are provided, synchronize top-level fields with the first slide for backwards compatibility
    if (dto.slides && Array.isArray(dto.slides) && dto.slides.length > 0) {
      const first = dto.slides[0];
      payload.title = first.title ?? payload.title ?? '';
      payload.subtitle = first.subtitle ?? payload.subtitle ?? '';
      payload.imageUrl = first.imageUrl || payload.imageUrl || DEFAULT_HERO_BANNER.imageUrl;
      if (first.mobileImageUrl !== undefined) payload.mobileImageUrl = first.mobileImageUrl;
      if (first.badge !== undefined) payload.badge = first.badge;
      if (first.ctaText !== undefined) payload.ctaText = first.ctaText;
      if (first.ctaLink !== undefined) payload.ctaLink = first.ctaLink;
      if (first.overlayDarkness !== undefined) payload.overlayDarkness = first.overlayDarkness;
      if (first.textAlign) payload.textAlign = first.textAlign;
      if (first.showContent !== undefined) payload.showContent = first.showContent;
      if (first.showCta !== undefined) payload.showCta = first.showCta;
    }

    try {
      const updated = await this.bannerModel
        .findOneAndUpdate(
          { key: 'hero-banner' },
          { $set: payload },
          { new: true, upsert: true }
        )
        .lean();

      if (updated) {
        this.cachedHeroBanner = updated as any;
        this.logger.log('Hero banner slideshow updated successfully in MongoDB Atlas');
        return updated;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to update hero banner in MongoDB: ${err.message}`);
    }

    this.cachedHeroBanner = {
      ...this.cachedHeroBanner,
      ...payload,
    };
    return this.cachedHeroBanner;
  }

  // --- PRIVILEGE MILESTONE CALLOUT BANNER ---
  async getPrivilegeBanner(): Promise<any> {
    try {
      const found = await this.bannerModel.findOne({ key: 'privilege-banner' }).lean();
      if (found) {
        this.cachedPrivilegeBanner = found as any;
        return found;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch privilege banner from MongoDB: ${err.message}`);
    }
    return this.cachedPrivilegeBanner;
  }

  async updatePrivilegeBanner(dto: any): Promise<any> {
    const payload = {
      ...dto,
      key: 'privilege-banner',
    };

    try {
      const updated = await this.bannerModel
        .findOneAndUpdate(
          { key: 'privilege-banner' },
          { $set: payload },
          { new: true, upsert: true }
        )
        .lean();

      if (updated) {
        this.cachedPrivilegeBanner = updated as any;
        this.logger.log('Privilege callout banner updated successfully in MongoDB Atlas');
        return updated;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to update privilege banner in MongoDB: ${err.message}`);
    }

    this.cachedPrivilegeBanner = {
      ...this.cachedPrivilegeBanner,
      ...payload,
    };
    return this.cachedPrivilegeBanner;
  }

  // --- CART REWARD MILESTONE TIERS ---
  async getCartMilestones(): Promise<any> {
    try {
      const found = await this.bannerModel.findOne({ key: 'cart-milestones' }).lean();
      if (found && Array.isArray((found as any).tiers) && (found as any).tiers.length > 0) {
        this.cachedCartMilestones = found as any;
        return found;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch cart milestones from MongoDB: ${err.message}`);
    }
    return this.cachedCartMilestones;
  }

  async updateCartMilestones(dto: any): Promise<any> {
    const payload = {
      ...dto,
      key: 'cart-milestones',
    };

    try {
      const updated = await this.bannerModel
        .findOneAndUpdate(
          { key: 'cart-milestones' },
          { $set: payload },
          { new: true, upsert: true }
        )
        .lean();

      if (updated) {
        this.cachedCartMilestones = updated as any;
        this.logger.log('Cart reward milestones updated successfully in MongoDB Atlas');
        return updated;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to update cart milestones in MongoDB: ${err.message}`);
    }

    this.cachedCartMilestones = {
      ...this.cachedCartMilestones,
      ...payload,
    };
    return this.cachedCartMilestones;
  }

  // --- 3D PRODUCT SHOWCASE DECK ---
  async getShowcase(): Promise<any> {
    try {
      const found = await this.showcaseModel.findOne({ key: 'real-results-showcase' }).lean();
      if (found && Array.isArray((found as any).cards) && (found as any).cards.length > 0) {
        this.cachedShowcase = found as any;
        return found;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch 3D showcase from MongoDB, returning fallback: ${err.message}`);
    }
    return this.cachedShowcase;
  }

  async updateShowcase(dto: UpdateShowcaseDto): Promise<any> {
    const payload = {
      ...dto,
      key: 'real-results-showcase',
    };

    try {
      const updated = await this.showcaseModel
        .findOneAndUpdate(
          { key: 'real-results-showcase' },
          { $set: payload },
          { new: true, upsert: true }
        )
        .lean();

      if (updated) {
        this.cachedShowcase = updated as any;
        this.logger.log('3D Showcase deck updated successfully in MongoDB Atlas');
        return updated;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to update 3D showcase in MongoDB: ${err.message}`);
    }

    this.cachedShowcase = {
      ...this.cachedShowcase,
      ...payload,
    };
    return this.cachedShowcase;
  }

  // --- BEFORE & AFTER TRANSFORMATIONS ---
  async getBeforeAfter(): Promise<any> {
    try {
      const found: any = await this.beforeAfterModel
        .findOne({ key: 'before-after-section' })
        .lean();
      if (found) {
        if (found.stat1Value === '98%' && found.stat1Label === 'Frizz Control Index') {
          const migrated = {
            ...found,
            stat1Value: DEFAULT_BEFORE_AFTER_CONFIG.stat1Value,
            stat1Label: DEFAULT_BEFORE_AFTER_CONFIG.stat1Label,
            stat2Value: DEFAULT_BEFORE_AFTER_CONFIG.stat2Value,
            stat2Label: DEFAULT_BEFORE_AFTER_CONFIG.stat2Label,
            stat3Value: DEFAULT_BEFORE_AFTER_CONFIG.stat3Value,
            stat3Label: DEFAULT_BEFORE_AFTER_CONFIG.stat3Label,
            ...(found.disclaimer === '*based on Independent Clinical Studies, 2026'
              ? { disclaimer: DEFAULT_BEFORE_AFTER_CONFIG.disclaimer }
              : {}),
          };
          this.beforeAfterModel
            .updateOne({ key: 'before-after-section' }, { $set: migrated })
            .catch(() => {});
          this.cachedBeforeAfter = migrated;
          return migrated;
        }
        this.cachedBeforeAfter = found as any;
        return found;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch Before & After from MongoDB: ${err.message}`);
    }
    return this.cachedBeforeAfter;
  }

  async updateBeforeAfter(dto: UpdateBeforeAfterDto): Promise<any> {
    const payload = {
      ...dto,
      key: 'before-after-section',
    };

    try {
      const updated = await this.beforeAfterModel
        .findOneAndUpdate(
          { key: 'before-after-section' },
          { $set: payload },
          { new: true, upsert: true }
        )
        .lean();

      if (updated) {
        this.cachedBeforeAfter = updated as any;
        this.logger.log('Before & After section updated successfully in MongoDB Atlas');
        return updated;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to update Before & After in MongoDB: ${err.message}`);
    }

    this.cachedBeforeAfter = {
      ...this.cachedBeforeAfter,
      ...payload,
    };
    return this.cachedBeforeAfter;
  }

  // --- ANNOUNCEMENT BAR TICKER ---
  async getAnnouncements(): Promise<any> {
    try {
      const found = await this.announcementModel
        .findOne({ key: 'announcement-bar' })
        .lean();
      if (found) {
        this.cachedAnnouncement = found as any;
        return found;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch Announcements from MongoDB: ${err.message}`);
    }
    return this.cachedAnnouncement;
  }

  async updateAnnouncements(dto: UpdateAnnouncementDto): Promise<any> {
    const payload = {
      ...dto,
      key: 'announcement-bar',
    };

    try {
      const updated = await this.announcementModel
        .findOneAndUpdate(
          { key: 'announcement-bar' },
          { $set: payload },
          { new: true, upsert: true }
        )
        .lean();

      if (updated) {
        this.cachedAnnouncement = updated as any;
        this.logger.log('Announcement Bar Ticker updated successfully in MongoDB Atlas');
        return updated;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to update Announcement Bar in MongoDB: ${err.message}`);
    }

    this.cachedAnnouncement = {
      ...this.cachedAnnouncement,
      ...payload,
    };
    return this.cachedAnnouncement;
  }
}
