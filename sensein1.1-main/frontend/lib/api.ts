import { isComboCategory, matchesCategory as matchesCanonicalCategory } from './categories';

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  category: string;
  productType?: 'single' | 'combo';
  comboItems?: Array<{
    name: string;
    quantity?: string;
    description?: string;
  }>;
  curatedCollection: string;
  price: number;
  mrp: number;
  discountPercentage: number;
  netVolume: string;
  variants: Array<{
    size: string;
    price: number;
    mrp: number;
    inStock: boolean;
  }>;
  rating: number;
  reviewCount: number;
  images: string[];
  badges: string[];
  inStock: boolean;
  stock?: number;
  ingredients: {
    keyActives: any[];
    fullList: string;
  };
  overview: string;
  howToUse: Array<{
    step: number;
    title: string;
    instruction: string;
  }>;
  usageAdvice?: string;
  productDetails?: Record<string, any>;
  benefits?: string[];
  faqs?: Array<{
    question: string;
    answer: string;
  }>;
  additionalInfo?: Record<string, any>;
  reviews: Array<{
    id: string;
    author: string;
    rating: number;
    title: string;
    content: string;
    date: string;
    verifiedBuyer: boolean;
  }>;
}

export interface HeroBannerSlide {
  id: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  imageUrl: string;
  mobileImageUrl?: string;
  overlayDarkness?: number;
  textAlign?: 'center' | 'left' | 'right';
  showContent?: boolean;
  showCta?: boolean;
  isActive?: boolean;
}

export interface HeroBannerConfig {
  key?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  imageUrl: string;
  mobileImageUrl?: string;
  overlayDarkness?: number;
  textAlign?: 'center' | 'left' | 'right';
  showContent?: boolean;
  showCta?: boolean;
  showArc?: boolean;
  isActive?: boolean;
  slides?: HeroBannerSlide[];
  autoplay?: boolean;
  autoplayIntervalSeconds?: number;
}

export interface PrivilegeBannerConfig {
  key?: string;
  badge?: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  backgroundColor?: string;
  textColor?: string;
  isActive?: boolean;
}

export interface CartMilestoneTier {
  id: string;
  threshold: number;
  itemsRequired?: number;
  subtitle: string;
  cardLabel: string;
  reward: string;
  rewardValue: number;
}

export interface CartMilestonesConfig {
  key?: string;
  title?: string;
  isActive?: boolean;
  tiers: CartMilestoneTier[];
  updatedAt?: string;
}

export interface ShowcaseCard {
  id: string;
  mediaType?: 'image' | 'video';
  mediaUrl?: string;
  image: string;
  videoUrl?: string;
  tag?: string;
  rating?: number;
  name?: string;
  price?: number;
  mrp?: number;
  href?: string;
  productId?: string;
  productSlug?: string;
}

export interface ShowcaseConfig {
  badge: string;
  title: string;
  subtitle: string;
  mode: 'single-product' | 'multi-product' | 'custom';
  selectedProductId?: string;
  cards: ShowcaseCard[];
  autoRotate?: boolean;
  rotationIntervalMs?: number;
}

export interface BeforeAfterItem {
  id: string;
  beforeImage: string;
  afterImage: string;
  initialPos?: number;
}

export interface BeforeAfterConfig {
  title: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  stat3Value: string;
  stat3Label: string;
  disclaimer: string;
  items: BeforeAfterItem[];
  isActive?: boolean;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  isTag?: boolean;
  link?: string;
}

export interface AnnouncementBarConfig {
  key?: string;
  isActive: boolean;
  speedSeconds?: number;
  separator?: string;
  backgroundColor?: string;
  textColor?: string;
  items: AnnouncementItem[];
}

export const DEFAULT_HERO_BANNER: HeroBannerConfig = {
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
      subtitle:
        'Meet the refreshed Damage Hair Repair range for your hair-care routine.',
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

export const DEFAULT_PRIVILEGE_BANNER: PrivilegeBannerConfig = {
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

export const DEFAULT_CART_MILESTONES: CartMilestonesConfig = {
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

export const DEFAULT_SHOWCASE_CONFIG: ShowcaseConfig = {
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

export const DEFAULT_BEFORE_AFTER_CONFIG: BeforeAfterConfig = {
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

export const DEFAULT_ANNOUNCEMENT_CONFIG: AnnouncementBarConfig = {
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
    { id: 'ticker-6', text: 'PARISIAN BOTANICAL CELLULAR HAIR ARCHITECTURE', isTag: false, link: '' },
    { id: 'ticker-7', text: '✨ PAN-INDIA EXPRESS DISPATCH ON ORDERS ABOVE ₹999', isTag: false, link: '' },
  ],
};

const CONFIGURED_API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
function resolveApiBaseUrl(): string {
  if (CONFIGURED_API_BASE_URL) return CONFIGURED_API_BASE_URL;
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return 'http://localhost:4000';
  }
  return 'http://localhost:4000';
}
const LEGACY_CUSTOM_PRODUCTS_KEY = 'sensein_custom_products';
const LEGACY_DELETED_PRODUCTS_KEY = 'sensein_deleted_products';
export const PRODUCTS_SYNC_TS_KEY = 'sensein_products_sync_ts';
export const PRODUCTS_SYNC_CHANNEL = 'sensein_products_sync';
const HERO_BANNER_STORAGE_KEY = 'sensein_hero_banner';
const PRIVILEGE_BANNER_STORAGE_KEY = 'sensein_privilege_banner';
export const CART_MILESTONES_STORAGE_KEY = 'sensein_cart_milestones_config';
const SHOWCASE_STORAGE_KEY = 'sensein_showcase_deck';
const BEFORE_AFTER_STORAGE_KEY = 'sensein_before_after';
const ANNOUNCEMENT_STORAGE_KEY = 'sensein_announcement_bar';

export function getAnnouncementBarFromStorage(): AnnouncementBarConfig {
  if (typeof window === 'undefined') return DEFAULT_ANNOUNCEMENT_CONFIG;
  try {
    const raw = localStorage.getItem(ANNOUNCEMENT_STORAGE_KEY);
    if (!raw) return DEFAULT_ANNOUNCEMENT_CONFIG;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
      return { ...DEFAULT_ANNOUNCEMENT_CONFIG, ...parsed };
    }
    return DEFAULT_ANNOUNCEMENT_CONFIG;
  } catch (e) {
    return DEFAULT_ANNOUNCEMENT_CONFIG;
  }
}

export function saveAnnouncementBarToStorage(config: AnnouncementBarConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('sensein-announcements-updated', { detail: config }));
  } catch (e) {
    console.warn('Failed to save Announcement Bar in local storage:', e);
  }
}

export async function fetchAnnouncementBarConfig(): Promise<AnnouncementBarConfig> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    let res: Response | null = null;
    try {
      res = await fetch(`${resolveApiBaseUrl()}/content/announcements`, {
        cache: 'no-store',
        signal: controller.signal,
      });
    } catch (e) {
      if (typeof window !== 'undefined') {
        try {
          res = await fetch('/api/announcements', { cache: 'no-store' });
        } catch (_) { }
      }
    }
    clearTimeout(timeoutId);

    if (res && res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.items)) {
        const merged: AnnouncementBarConfig = {
          key: data.key || DEFAULT_ANNOUNCEMENT_CONFIG.key,
          isActive: data.isActive !== undefined ? data.isActive : true,
          speedSeconds: data.speedSeconds || DEFAULT_ANNOUNCEMENT_CONFIG.speedSeconds,
          separator: data.separator || DEFAULT_ANNOUNCEMENT_CONFIG.separator,
          backgroundColor: data.backgroundColor || DEFAULT_ANNOUNCEMENT_CONFIG.backgroundColor,
          textColor: data.textColor || DEFAULT_ANNOUNCEMENT_CONFIG.textColor,
          items: data.items.length > 0 ? data.items : DEFAULT_ANNOUNCEMENT_CONFIG.items,
        };
        saveAnnouncementBarToStorage(merged);
        return merged;
      }
    }
  } catch (err) {
    // Fallback
  }

  return getAnnouncementBarFromStorage();
}

export async function updateAnnouncementBarConfigApi(config: AnnouncementBarConfig): Promise<AnnouncementBarConfig> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  let res: Response | null = null;
  try {
    res = await fetch(`${resolveApiBaseUrl()}/content/announcements`, {
      method: 'PUT',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(config),
    });
  } catch {
    if (typeof window !== 'undefined') {
      res = await fetch('/api/announcements', {
        method: 'PUT',
        headers: getAdminAuthHeaders(true),
        body: JSON.stringify(config),
      });
    }
  }

  if (!res || !res.ok) {
    if (res?.status === 401) handleUnauthorizedAdmin();
    const errData = res ? await res.json().catch(() => ({})) : {};
    throw new Error(errData?.message || errData?.error || 'Failed to save announcement bar to server.');
  }

  const saved = await res.json();
  if (typeof window !== 'undefined') {
    fetch('/api/announcements', {
      method: 'PUT',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(saved),
    }).catch(() => undefined);
  }
  saveAnnouncementBarToStorage(saved);
  return saved;
}

function migrateLegacyBeforeAfterStats(raw: BeforeAfterConfig): BeforeAfterConfig {
  if (raw.stat1Value === '98%' && raw.stat1Label === 'Frizz Control Index') {
    return {
      ...raw,
      stat1Value: DEFAULT_BEFORE_AFTER_CONFIG.stat1Value,
      stat1Label: DEFAULT_BEFORE_AFTER_CONFIG.stat1Label,
      stat2Value: DEFAULT_BEFORE_AFTER_CONFIG.stat2Value,
      stat2Label: DEFAULT_BEFORE_AFTER_CONFIG.stat2Label,
      stat3Value: DEFAULT_BEFORE_AFTER_CONFIG.stat3Value,
      stat3Label: DEFAULT_BEFORE_AFTER_CONFIG.stat3Label,
      ...(raw.disclaimer === '*based on Independent Clinical Studies, 2026'
        ? { disclaimer: DEFAULT_BEFORE_AFTER_CONFIG.disclaimer }
        : {}),
    };
  }
  return raw;
}

export function getBeforeAfterFromStorage(): BeforeAfterConfig {
  if (typeof window === 'undefined') return DEFAULT_BEFORE_AFTER_CONFIG;
  try {
    const raw = localStorage.getItem(BEFORE_AFTER_STORAGE_KEY);
    if (!raw) return DEFAULT_BEFORE_AFTER_CONFIG;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
      return migrateLegacyBeforeAfterStats({ ...DEFAULT_BEFORE_AFTER_CONFIG, ...parsed });
    }
    return DEFAULT_BEFORE_AFTER_CONFIG;
  } catch (e) {
    return DEFAULT_BEFORE_AFTER_CONFIG;
  }
}

export function saveBeforeAfterToStorage(config: BeforeAfterConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BEFORE_AFTER_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('sensein-before-after-updated', { detail: config }));
  } catch (e) {
    console.warn('Failed to save Before & After in local storage:', e);
  }
}

export async function fetchBeforeAfterConfig(): Promise<BeforeAfterConfig> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${resolveApiBaseUrl()}/content/before-after`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        const merged: BeforeAfterConfig = migrateLegacyBeforeAfterStats({
          title: data.title || DEFAULT_BEFORE_AFTER_CONFIG.title,
          stat1Value: data.stat1Value || DEFAULT_BEFORE_AFTER_CONFIG.stat1Value,
          stat1Label: data.stat1Label || DEFAULT_BEFORE_AFTER_CONFIG.stat1Label,
          stat2Value: data.stat2Value || DEFAULT_BEFORE_AFTER_CONFIG.stat2Value,
          stat2Label: data.stat2Label || DEFAULT_BEFORE_AFTER_CONFIG.stat2Label,
          stat3Value: data.stat3Value || DEFAULT_BEFORE_AFTER_CONFIG.stat3Value,
          stat3Label: data.stat3Label || DEFAULT_BEFORE_AFTER_CONFIG.stat3Label,
          disclaimer: data.disclaimer || DEFAULT_BEFORE_AFTER_CONFIG.disclaimer,
          items: data.items,
          isActive: data.isActive !== undefined ? data.isActive : true,
        });
        saveBeforeAfterToStorage(merged);
        return merged;
      }
    }
  } catch (err) {
    // Backend offline fallback
  }

  return getBeforeAfterFromStorage();
}

export async function updateBeforeAfterConfigApi(config: BeforeAfterConfig): Promise<BeforeAfterConfig> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  const res = await fetch(`${resolveApiBaseUrl()}/content/before-after`, {
    method: 'PUT',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(config),
  });

  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || errData?.error || 'Failed to save Before & After config to server.');
  }

  const saved = await res.json();
  saveBeforeAfterToStorage(saved);
  return saved;
}

export function getShowcaseFromStorage(): ShowcaseConfig {
  if (typeof window === 'undefined') return DEFAULT_SHOWCASE_CONFIG;
  try {
    const raw = localStorage.getItem(SHOWCASE_STORAGE_KEY);
    if (!raw) return DEFAULT_SHOWCASE_CONFIG;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.cards) && parsed.cards.length > 0) {
      return { ...DEFAULT_SHOWCASE_CONFIG, ...parsed, cards: parsed.cards };
    }
    return DEFAULT_SHOWCASE_CONFIG;
  } catch {
    return DEFAULT_SHOWCASE_CONFIG;
  }
}

export function saveShowcaseToStorage(config: ShowcaseConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('sensein-showcase-updated', { detail: config }));
  } catch (e) {
    console.warn('Failed to save showcase in local storage:', e);
  }
}

export async function fetchShowcaseConfig(): Promise<ShowcaseConfig> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${resolveApiBaseUrl()}/content/showcase`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.cards) && data.cards.length > 0) {
        const merged: ShowcaseConfig = {
          badge: data.badge || DEFAULT_SHOWCASE_CONFIG.badge,
          title: data.title || DEFAULT_SHOWCASE_CONFIG.title,
          subtitle: data.subtitle || DEFAULT_SHOWCASE_CONFIG.subtitle,
          mode: data.mode || DEFAULT_SHOWCASE_CONFIG.mode,
          selectedProductId: data.selectedProductId || DEFAULT_SHOWCASE_CONFIG.selectedProductId,
          cards: data.cards,
          autoRotate: data.autoRotate !== undefined ? data.autoRotate : true,
          rotationIntervalMs: data.rotationIntervalMs || 2000,
        };
        saveShowcaseToStorage(merged);
        return merged;
      }
    }
  } catch (err) {
    // Backend offline fallback
  }

  return getShowcaseFromStorage();
}

export async function updateShowcaseConfigApi(config: ShowcaseConfig): Promise<ShowcaseConfig> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  const res = await fetch(`${resolveApiBaseUrl()}/content/showcase`, {
    method: 'PUT',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(config),
  });

  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || errData?.error || 'Failed to save showcase config to server.');
  }

  const saved = await res.json();
  saveShowcaseToStorage(saved);
  return saved;
}

export function getHeroBannerFromStorage(): HeroBannerConfig {
  if (typeof window === 'undefined') return DEFAULT_HERO_BANNER;
  try {
    const raw = localStorage.getItem(HERO_BANNER_STORAGE_KEY);
    if (!raw) return DEFAULT_HERO_BANNER;
    const parsed = JSON.parse(raw);
    const result: HeroBannerConfig = { ...DEFAULT_HERO_BANNER, ...parsed };
    if (!result.slides || !Array.isArray(result.slides) || result.slides.length === 0) {
      result.slides = [
        {
          id: 'slide-1',
          badge: result.badge ?? '',
          title: result.title ?? DEFAULT_HERO_BANNER.title,
          subtitle: result.subtitle ?? DEFAULT_HERO_BANNER.subtitle,
          ctaText: result.ctaText ?? DEFAULT_HERO_BANNER.ctaText,
          ctaLink: result.ctaLink ?? DEFAULT_HERO_BANNER.ctaLink,
          showContent: result.showContent !== undefined ? result.showContent : true,
          showCta: result.showCta !== undefined ? result.showCta : true,
          imageUrl: result.imageUrl || DEFAULT_HERO_BANNER.imageUrl,
          overlayDarkness: result.overlayDarkness !== undefined ? result.overlayDarkness : 40,
          textAlign: result.textAlign || 'center',
          isActive: true,
        },
      ];
    }
    return result;
  } catch (e) {
    return DEFAULT_HERO_BANNER;
  }
}

export function saveHeroBannerToStorage(banner: HeroBannerConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HERO_BANNER_STORAGE_KEY, JSON.stringify(banner));
    window.dispatchEvent(new CustomEvent('sensein-banner-updated', { detail: banner }));
  } catch (e) {
    console.warn('Failed to save hero banner in local storage:', e);
  }
}

export async function fetchHeroBanner(): Promise<HeroBannerConfig> {
  // 1. In browser, try fast local Next.js edge route first, then backend API
  const endpoints: string[] = [];
  if (typeof window !== 'undefined') {
    endpoints.push('/api/banner');
  }
  endpoints.push(`${resolveApiBaseUrl()}/content/banner`);

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && (data.imageUrl || (Array.isArray(data.slides) && data.slides.length > 0))) {
          const imageUrl = data.imageUrl || DEFAULT_HERO_BANNER.imageUrl;

          let slides = Array.isArray(data.slides) && data.slides.length > 0 ? data.slides : null;
          if (!slides) {
            slides = [
              {
                id: 'slide-1',
                badge: data.badge ?? DEFAULT_HERO_BANNER.badge,
                title: data.title ?? DEFAULT_HERO_BANNER.title,
                subtitle: data.subtitle ?? DEFAULT_HERO_BANNER.subtitle,
                ctaText: data.ctaText ?? DEFAULT_HERO_BANNER.ctaText,
                ctaLink: data.ctaLink ?? DEFAULT_HERO_BANNER.ctaLink,
                showContent: data.showContent !== undefined ? data.showContent : true,
                showCta: data.showCta !== undefined ? data.showCta : true,
                imageUrl,
                mobileImageUrl: data.mobileImageUrl || '',
                overlayDarkness: data.overlayDarkness !== undefined ? data.overlayDarkness : DEFAULT_HERO_BANNER.overlayDarkness,
                textAlign: data.textAlign || DEFAULT_HERO_BANNER.textAlign,
                isActive: true,
              },
            ];
          }

          const merged: HeroBannerConfig = {
            badge: data.badge ?? DEFAULT_HERO_BANNER.badge,
            title: data.title ?? DEFAULT_HERO_BANNER.title,
            subtitle: data.subtitle ?? DEFAULT_HERO_BANNER.subtitle,
            ctaText: data.ctaText ?? DEFAULT_HERO_BANNER.ctaText,
            ctaLink: data.ctaLink ?? DEFAULT_HERO_BANNER.ctaLink,
            imageUrl,
            mobileImageUrl: data.mobileImageUrl || '',
            overlayDarkness: data.overlayDarkness !== undefined ? data.overlayDarkness : DEFAULT_HERO_BANNER.overlayDarkness,
            textAlign: data.textAlign || DEFAULT_HERO_BANNER.textAlign,
            showContent: data.showContent !== undefined ? data.showContent : true,
            showCta: data.showCta !== undefined ? data.showCta : true,
            showArc: data.showArc !== undefined ? data.showArc : DEFAULT_HERO_BANNER.showArc,
            isActive: data.isActive !== undefined ? data.isActive : true,
            slides,
            autoplay: data.autoplay !== undefined ? data.autoplay : true,
            autoplayIntervalSeconds: data.autoplayIntervalSeconds || 5,
          };
          saveHeroBannerToStorage(merged);
          return merged;
        }
      }
    } catch (err) {
      // Continue to next endpoint fallback
    }
  }

  return getHeroBannerFromStorage();
}

export async function updateHeroBannerApi(config: HeroBannerConfig): Promise<HeroBannerConfig> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  const res = await fetch(`${resolveApiBaseUrl()}/content/banner`, {
    method: 'PUT',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(config),
  });

  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || errData?.error || 'Failed to save hero banner to server.');
  }

  const saved = await res.json();
  saveHeroBannerToStorage(saved);

  if (typeof window !== 'undefined') {
    fetch('/api/banner', {
      method: 'PUT',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(saved),
    }).catch(() => undefined);
  }
  return saved;
}

export function getPrivilegeBannerFromStorage(): PrivilegeBannerConfig {
  if (typeof window === 'undefined') return DEFAULT_PRIVILEGE_BANNER;
  try {
    const raw = localStorage.getItem(PRIVILEGE_BANNER_STORAGE_KEY);
    if (!raw) return DEFAULT_PRIVILEGE_BANNER;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PRIVILEGE_BANNER, ...parsed };
  } catch (e) {
    return DEFAULT_PRIVILEGE_BANNER;
  }
}

export function savePrivilegeBannerToStorage(banner: PrivilegeBannerConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PRIVILEGE_BANNER_STORAGE_KEY, JSON.stringify(banner));
    window.dispatchEvent(new CustomEvent('sensein-privilege-banner-updated', { detail: banner }));
  } catch (e) {
    console.warn('Failed to save privilege banner in local storage:', e);
  }
}

export async function fetchPrivilegeBanner(): Promise<PrivilegeBannerConfig> {
  const endpoints: string[] = [];
  if (typeof window !== 'undefined') {
    endpoints.push('/api/privilege-banner');
  }
  endpoints.push(`${resolveApiBaseUrl()}/content/privilege-banner`);

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && data.title) {
          const merged: PrivilegeBannerConfig = {
            badge: data.badge ?? DEFAULT_PRIVILEGE_BANNER.badge,
            title: data.title || DEFAULT_PRIVILEGE_BANNER.title,
            subtitle: data.subtitle || DEFAULT_PRIVILEGE_BANNER.subtitle,
            ctaText: data.ctaText || DEFAULT_PRIVILEGE_BANNER.ctaText,
            ctaLink: data.ctaLink || DEFAULT_PRIVILEGE_BANNER.ctaLink,
            backgroundColor: data.backgroundColor || DEFAULT_PRIVILEGE_BANNER.backgroundColor,
            textColor: data.textColor || DEFAULT_PRIVILEGE_BANNER.textColor,
            isActive: data.isActive !== undefined ? data.isActive : true,
          };
          savePrivilegeBannerToStorage(merged);
          return merged;
        }
      }
    } catch (err) {
      // Fallback to next endpoint
    }
  }

  return getPrivilegeBannerFromStorage();
}

export async function updatePrivilegeBannerApi(config: PrivilegeBannerConfig): Promise<PrivilegeBannerConfig> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  const res = await fetch(`${resolveApiBaseUrl()}/content/privilege-banner`, {
    method: 'PUT',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(config),
  });

  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || errData?.error || 'Failed to save privilege banner to server.');
  }

  const saved = await res.json();
  savePrivilegeBannerToStorage(saved);

  if (typeof window !== 'undefined') {
    fetch('/api/privilege-banner', {
      method: 'PUT',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(saved),
    }).catch(() => undefined);
  }
  return saved;
}

export function getCartMilestonesFromStorage(): CartMilestonesConfig {
  if (typeof window === 'undefined') return DEFAULT_CART_MILESTONES;
  try {
    const raw = localStorage.getItem(CART_MILESTONES_STORAGE_KEY);
    if (!raw) return DEFAULT_CART_MILESTONES;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.tiers) && parsed.tiers.length > 0) {
      return { ...DEFAULT_CART_MILESTONES, ...parsed };
    }
    return DEFAULT_CART_MILESTONES;
  } catch (e) {
    return DEFAULT_CART_MILESTONES;
  }
}

export function saveCartMilestonesToStorage(config: CartMilestonesConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CART_MILESTONES_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('sensein-cart-milestones-updated', { detail: config }));
  } catch (e) {
    console.warn('Failed to save cart milestones in local storage:', e);
  }
}

export async function fetchCartMilestones(): Promise<CartMilestonesConfig> {
  const endpoints: string[] = [];
  if (typeof window !== 'undefined') {
    endpoints.push('/api/cart-milestones');
  }
  endpoints.push(`${resolveApiBaseUrl()}/content/cart-milestones`);

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.tiers) && data.tiers.length > 0) {
          const merged: CartMilestonesConfig = {
            key: 'cart-milestones',
            title: data.title || DEFAULT_CART_MILESTONES.title,
            isActive: data.isActive !== undefined ? data.isActive : true,
            tiers: data.tiers.map((t: any, i: number) => ({
              id: t.id || `tier-${i + 1}`,
              threshold: Number(t.threshold) || DEFAULT_CART_MILESTONES.tiers[i]?.threshold || 999,
              subtitle: t.subtitle || DEFAULT_CART_MILESTONES.tiers[i]?.subtitle || `${i + 1} Products`,
              cardLabel: t.cardLabel || DEFAULT_CART_MILESTONES.tiers[i]?.cardLabel || 'Gift',
              reward: t.reward || DEFAULT_CART_MILESTONES.tiers[i]?.reward || '',
              rewardValue: Number(t.rewardValue) || DEFAULT_CART_MILESTONES.tiers[i]?.rewardValue || 299,
            })),
          };
          saveCartMilestonesToStorage(merged);
          return merged;
        }
      }
    } catch (err) {
      // Fallback to next endpoint
    }
  }

  return getCartMilestonesFromStorage();
}

export async function updateCartMilestonesApi(config: CartMilestonesConfig): Promise<CartMilestonesConfig> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Admin session expired. Please sign in again.');
  }

  const res = await fetch(`${resolveApiBaseUrl()}/content/cart-milestones`, {
    method: 'PUT',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(config),
  });

  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || errData?.error || 'Failed to save cart milestones to server.');
  }

  const saved = await res.json();
  saveCartMilestonesToStorage(saved);

  if (typeof window !== 'undefined') {
    fetch('/api/cart-milestones', {
      method: 'PUT',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(saved),
    }).catch(() => undefined);
  }
  return saved;
}

export function clearLegacyProductStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(LEGACY_CUSTOM_PRODUCTS_KEY);
    localStorage.removeItem(LEGACY_DELETED_PRODUCTS_KEY);
  } catch (e) {
    // Ignore storage cleanup errors
  }
}

export function broadcastProductsSync(detail?: any): void {
  if (typeof window === 'undefined') return;
  try {
    clearLegacyProductStorage();
    window.dispatchEvent(new CustomEvent('sensein-products-updated', { detail }));
    localStorage.setItem(PRODUCTS_SYNC_TS_KEY, String(Date.now()));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(PRODUCTS_SYNC_CHANNEL);
      ch.postMessage({ type: 'products-updated', ts: Date.now() });
      ch.close();
    }
  } catch (e) {
    // Ignore broadcast errors
  }
}

function matchesCategory(itemCategory: string = '', productType?: string, target: string = ''): boolean {
  return matchesCanonicalCategory(itemCategory, productType, target);
}

function matchesCollection(itemCol: string = '', target: string = ''): boolean {
  if (!target || target === 'All' || target.toLowerCase() === 'all') return true;
  const t = target.toLowerCase().trim();
  const c = itemCol.toLowerCase().trim();
  if (t.includes('bestseller') || t.includes('best seller')) {
    return c.includes('best') || c.includes('seller') || c === 'bestsellers';
  }
  return c.includes(t) || t.includes(c);
}

export async function fetchProducts(params?: {
  category?: string;
  collection?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  search?: string;
  sort?: string;
}): Promise<{ products: ProductItem[]; total: number }> {
  clearLegacyProductStorage();

  const query = new URLSearchParams();
  if (params?.category) query.set('category', params.category);
  if (params?.collection) query.set('collection', params.collection);
  if (params?.minPrice !== undefined) query.set('minPrice', params.minPrice.toString());
  if (params?.maxPrice !== undefined) query.set('maxPrice', params.maxPrice.toString());
  if (params?.minRating !== undefined) query.set('minRating', params.minRating.toString());
  if (params?.search) query.set('search', params.search);
  if (params?.sort) query.set('sort', params.sort);

  const isBrowser = typeof window !== 'undefined';
  if (isBrowser) {
    query.set('_t', String(Date.now()));
  }

  const endpoint = isBrowser
    ? `/api/products?${query.toString()}`
    : `${resolveApiBaseUrl()}/products?${query.toString()}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(endpoint, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.message || errBody?.error || `Failed to load inventory (HTTP ${res.status})`);
    }

    const data = await res.json();
    const products: ProductItem[] = Array.isArray(data?.products) ? data.products : [];
    return { products, total: Number(data?.total ?? products.length) };
  } catch (err: any) {
    clearTimeout(timeoutId);
    throw new Error(err?.message || 'Unable to synchronize inventory from database');
  }
}

function decodeIdentifierSafely(value: string): string {
  let current = String(value || '');
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

export async function fetchProduct(idOrSlug: string): Promise<ProductItem> {
  clearLegacyProductStorage();

  const decodedIdentifier = decodeIdentifierSafely(idOrSlug);
  const isBrowser = typeof window !== 'undefined';
  const endpoint = isBrowser
    ? `/api/products/${encodeURIComponent(decodedIdentifier)}?_t=${Date.now()}`
    : `${resolveApiBaseUrl()}/products/${encodeURIComponent(decodedIdentifier)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(endpoint, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && (data.id || data._id || data.slug)) {
        return data;
      }
    }
    throw new Error(`Product not found in catalog: ${idOrSlug}`);
  } catch (err: any) {
    clearTimeout(timeoutId);
    throw new Error(err?.message || `Product not found in catalog: ${idOrSlug}`);
  }
}

export async function fetchCategories(): Promise<Array<{ name: string; count: number; slug: string }>> {
  const isBrowser = typeof window !== 'undefined';
  const endpoint = isBrowser
    ? `/api/products/categories?_t=${Date.now()}`
    : `${resolveApiBaseUrl()}/products/categories`;

  const res = await fetch(endpoint, { cache: 'no-store' });
  if (res.ok) {
    const cats = await res.json();
    if (Array.isArray(cats)) return cats;
  }

  const { products } = await fetchProducts();
  const map = new Map<string, number>();
  products.forEach((p) => {
    const c = p.category || 'Other';
    map.set(c, (map.get(c) || 0) + 1);
  });

  return [
    { name: 'All Products', count: products.length, slug: 'all' },
    ...Array.from(map.entries()).map(([name, count]) => ({
      name,
      count,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    })),
  ];
}

export async function sendOtp(email: string) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(`${resolveApiBaseUrl()}/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return await res.json();
    }

    const errData = await res.json().catch(() => null);
    throw new Error(errData?.message || 'Failed to dispatch verification email. Please try again.');
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err?.name === 'AbortError') {
      throw new Error('Email service timed out while sending code. Please try again.');
    }
    throw new Error(err?.message || 'Failed to dispatch verification email. Please check the address.');
  }
}

export async function verifyOtp(email: string, otp: string) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanOtp = (otp || '').trim();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${resolveApiBaseUrl()}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return await res.json();
    }

    const errData = await res.json().catch(() => null);
    throw new Error(errData?.message || 'Invalid 6-digit verification code. Please check your email and try again.');
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err?.name === 'AbortError') {
      throw new Error('Verification request timed out. Please try again.');
    }
    throw new Error(err?.message || 'Invalid 6-digit verification code. Please check your email and try again.');
  }
}

export async function checkPincodeServiceability(pincode: string) {
  const cleanPin = pincode.trim();
  const res = await fetch(`${resolveApiBaseUrl()}/shipping/serviceability/${encodeURIComponent(cleanPin)}`);
  if (res.ok) {
    return await res.json();
  }
  const errData = await res.json().catch(() => ({}));
  throw new Error(errData?.message || 'Unable to verify delivery serviceability for this PIN code.');
}

function getCustomerAuthHeaders(contentType: boolean = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (contentType) {
    headers['Content-Type'] = 'application/json';
  }
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('sensein_token');
    if (token && token !== 'null' && token !== 'undefined') {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

export async function createCashfreeOrder(payload: {
  amount: number;
  currency?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerId?: string;
  returnUrl?: string;
  notes?: Record<string, any>;
  orderDraft?: Record<string, any>;
}) {
  const res = await fetch(`${resolveApiBaseUrl()}/payments/create-order`, {
    method: 'POST',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    return await res.json();
  }
  const errData = await res.json().catch(() => ({}));
  throw new Error(errData.message || 'Payment order generation failed on server');
}

export async function verifyCashfreePayment(data: {
  order_id: string;
  cf_payment_id?: string;
  orderDraft?: Record<string, any>;
}) {
  const res = await fetch(`${resolveApiBaseUrl()}/payments/verify`, {
    method: 'POST',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || 'Payment verification failed');
  }
  return await res.json();
}

export async function placeOrder(orderData: any) {
  const res = await fetch(`${resolveApiBaseUrl()}/orders`, {
    method: 'POST',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(orderData),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || `Failed to persist order on server (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export async function fetchUserOrders(userIdOrEmail: string): Promise<any[]> {
  const headers = getCustomerAuthHeaders(false);
  if (!headers['Authorization']) {
    return [];
  }
  const res = await fetch(`${resolveApiBaseUrl()}/orders/user/${encodeURIComponent(userIdOrEmail)}`, {
    cache: 'no-store',
    headers,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || `Unable to fetch orders (HTTP ${res.status})`);
  }
  return await res.json();
}

export async function submitWholesaleInquiry(inquiryData: any) {
  const res = await fetch(`${resolveApiBaseUrl()}/inquiries/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inquiryData),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || 'Failed to submit wholesale inquiry. Please try again.';
    throw new Error(msg);
  }
  return data;
}

import { getAdminToken, useAdminStore } from '@/store/admin-store';

function handleUnauthorizedAdmin(): void {
  if (typeof window !== 'undefined') {
    try {
      useAdminStore.getState().logout();
    } catch {
      localStorage.removeItem('sensein_admin_jwt');
      localStorage.removeItem('sensein_admin_session');
    }
  }
}

function getAdminAuthHeaders(contentType: boolean = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (contentType) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAdminToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchAllOrders(params?: {
  search?: string;
  status?: string;
  includeHidden?: boolean;
}): Promise<any[]> {
  try {
    const query = new URLSearchParams();
    if (params?.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params?.status && params.status !== 'All' && params.status !== 'ALL') {
      query.set('status', params.status);
    }
    if (params?.includeHidden) {
      query.set('includeHidden', 'true');
    }

    const qs = query.toString();
    const url = `${resolveApiBaseUrl()}/orders${qs ? `?${qs}` : ''}`;

    const res = await fetch(url, {
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return [];
    }

    if (res.ok) {
      return await res.json();
    } else {
      console.warn(`Failed to fetch orders from MongoDB: HTTP ${res.status}`);
    }
  } catch (err) {
    console.warn('Failed to fetch all orders from MongoDB:', err);
  }
  return [];
}

export async function updateOrderStatusApi(orderId: string, status: string): Promise<any> {
  try {
    const normalizedStatus = status.trim().toUpperCase().replace(/\s+/g, '_');
    const url = `${resolveApiBaseUrl()}/orders/${encodeURIComponent(orderId)}/status`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ status: normalizedStatus }),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, order: data };
    return { success: false, error: data?.message || `Update failed with status ${res.status}` };
  } catch (err: any) {
    console.warn('Failed to update order status in MongoDB:', err);
    return { success: false, error: err.message || 'Network connection failed' };
  }
}

export async function updateOrdersAdminVisibilityApi(
  ids: string[],
  hidden: boolean,
): Promise<any> {
  try {
    const url = `${resolveApiBaseUrl()}/orders/admin-visibility`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ ids, hidden }),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, status: 401, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, ...data };
    return {
      success: false,
      status: res.status,
      error: data?.message || `Update failed with status ${res.status}`,
    };
  } catch (err: any) {
    console.warn('Failed to update order history visibility:', err);
    return { success: false, error: err?.message || 'Network connection failed' };
  }
}

export async function updateOrderDetailsApi(
  orderId: string,
  payload: {
    customer: {
      name: string;
      email: string;
      phone: string;
      address: string;
      landmark?: string;
      pincode: string;
      city: string;
      state: string;
      userId?: string;
    };
    items?: Array<{
      id: string;
      name: string;
      price: number;
      quantity: number;
      size?: string;
      image?: string;
    }>;
  },
): Promise<any> {
  try {
    const url = `${resolveApiBaseUrl()}/orders/${encodeURIComponent(orderId)}/details`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, order: data };
    return {
      success: false,
      error: Array.isArray(data?.message)
        ? data.message.join(', ')
        : data?.message || `Update failed with status ${res.status}`,
    };
  } catch (err: any) {
    console.warn('Failed to update order customer details:', err);
    return { success: false, error: err?.message || 'Network connection failed' };
  }
}

export async function recoverCashfreeOrderApi(
  cashfreeOrderId: string,
  overrideDraft?: Record<string, any>,
): Promise<any> {
  try {
    const url = `${resolveApiBaseUrl()}/payments/recover`;
    const res = await fetch(url, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ cashfreeOrderId: cashfreeOrderId.trim(), overrideDraft }),
    });
    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: data?.message || `HTTP ${res.status}` };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Recovery request failed' };
  }
}

export async function reconcileCashfreeOrdersApi(days = 14): Promise<any> {
  try {
    const url = `${resolveApiBaseUrl()}/payments/reconcile-settled`;
    const res = await fetch(url, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ days }),
    });
    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: data?.message || `HTTP ${res.status}` };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Reconciliation request failed' };
  }
}

export async function generateOrderAwbApi(orderId: string): Promise<any> {
  try {
    const url = `${resolveApiBaseUrl()}/orders/${encodeURIComponent(orderId)}/generate-awb`;
    const res = await fetch(url, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json().catch(() => null);
    if (res.ok && data) return data;
    return {
      success: false,
      error: data?.message || data?.error || `AWB generation failed with HTTP ${res.status}`,
      ...(data?.order ? { order: data.order } : {}),
    };
  } catch (err: any) {
    console.warn('Failed to generate AWB via backend:', err);
    return {
      success: false,
      error: err?.message || 'Network connection failed while generating AWB',
    };
  }
}

export async function fetchWholesaleInquiries(): Promise<any[]> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/inquiries/bulk`, {
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });
    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return [];
    }
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Failed to fetch inquiries from MongoDB:', err);
  }
  return [];
}

export async function updateInquiryStatusApi(idOrRef: string, status: string): Promise<any> {
  const res = await fetch(`${resolveApiBaseUrl()}/inquiries/bulk/${encodeURIComponent(idOrRef)}/status`, {
    method: 'PATCH',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify({ status }),
  });
  if (res.status === 401) {
    handleUnauthorizedAdmin();
    throw new Error('Admin session expired. Please sign in again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to update inquiry status.');
  }
  return data;
}

export async function uploadProductImageToR2(
  image: string,
  productSlug?: string
): Promise<{ success: boolean; url: string; publicId: string; error?: string }> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/r2/upload-product-image`, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ image, productSlug }),
    });
    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, url: '', publicId: '', error: 'Admin session expired. Please sign in again.' };
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      return { success: true, url: data.url, publicId: data.publicId };
    }
    return { success: false, url: '', publicId: '', error: data?.message || 'Cloudflare R2 upload failed' };
  } catch (err: any) {
    console.error('Cloudflare R2 upload error:', err);
    return { success: false, url: '', publicId: '', error: err.message || 'Network error during upload' };
  }
}

export const uploadProductImageToCloudinary = uploadProductImageToR2;

export type UploadProgressCallback = (progress: {
  percent: number;
  message: string;
  stage: 'compressing' | 'uploading' | 'finishing';
}) => void;

/**
 * Fast client-side video compressor using HTML5 Video + Canvas + MediaRecorder.
 * Downscales 4K/1080p high-bitrate videos (e.g. 150 MB) to web-optimized 720p/1080p reels (~10-15 MB).
 * Reduces upload time by up to 90% without visible quality loss on mobile devices.
 */
export async function compressVideoForWeb(
  file: File,
  onProgress?: (percent: number) => void
): Promise<File | Blob> {
  // Cloudinary supports chunked upload up to 100 MB untouched (preserves 100% original speed & audio)
  if (file.size <= 98 * 1024 * 1024) {
    return file;
  }

  if (typeof window === 'undefined' || !window.MediaRecorder) {
    return file;
  }

  return new Promise((resolve) => {
    let resolved = false;
    let audioCtx: AudioContext | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      try { video.pause(); } catch (_) {}
      try { audioCtx?.close(); } catch (_) {}
      URL.revokeObjectURL(objectUrl);
    };

    const safeResolve = (result: File | Blob) => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(result);
      }
    };

    const video = document.createElement('video');
    // Keep video unmuted so AudioContext / captureStream captures real audio (we route audio off speakers via AudioContext)
    video.muted = false;
    video.volume = 1;
    video.defaultPlaybackRate = 1.0;
    video.playbackRate = 1.0;
    video.playsInline = true;
    video.autoplay = false;
    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;

    // Initial safety timeout before metadata loads
    timeoutId = setTimeout(() => {
      safeResolve(file);
    }, 120000);

    video.onloadedmetadata = async () => {
      try {
        const sourceDuration = Number(video.duration) || 0;
        // Real-time encoding runs at 1.0x speed so audio & timing stay completely natural
        if (timeoutId) clearTimeout(timeoutId);
        const estimatedMs = Math.max(120000, Math.ceil((sourceDuration || 60) * 1000) + 45000);
        timeoutId = setTimeout(() => {
          safeResolve(file);
        }, estimatedMs);

        // High quality web reel dimensions (target 720p vertical or horizontal)
        const maxDim = 1080;
        let w = video.videoWidth || 720;
        let h = video.videoHeight || 1280;

        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        w = w % 2 === 0 ? w : w - 1;
        h = h % 2 === 0 ? h : h - 1;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return safeResolve(file);

        const stream = canvas.captureStream ? canvas.captureStream(30) : null;
        if (!stream) return safeResolve(file);

        // Route original audio silently into MediaStreamAudioDestinationNode without playing through speakers
        let attachedAudio = false;
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            audioCtx = new AudioCtx();
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume().catch(() => undefined);
            }
            const source = audioCtx.createMediaElementSource(video);
            const dest = audioCtx.createMediaStreamDestination();
            source.connect(dest);
            const tracks = dest.stream.getAudioTracks();
            if (tracks && tracks.length > 0) {
              tracks.forEach((track) => stream.addTrack(track));
              attachedAudio = true;
            }
          }
        } catch (_) {}

        if (!attachedAudio) {
          try {
            const videoWithStream = video as any;
            const capturedStream = videoWithStream.captureStream
              ? videoWithStream.captureStream()
              : (videoWithStream.mozCaptureStream ? videoWithStream.mozCaptureStream() : null);
            if (capturedStream) {
              const audioTracks = capturedStream.getAudioTracks();
              if (audioTracks && audioTracks.length > 0) {
                stream.addTrack(audioTracks[0]);
              }
            }
          } catch (_) {}
        }

        let mimeType = 'video/webm;codecs=vp8,opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'video/mp4';
          }
        }

        const recorder = new MediaRecorder(stream, {
          mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
          videoBitsPerSecond: 2_000_000,
          audioBitsPerSecond: 128_000,
        });

        const chunks: Blob[] = [];
        let recordStartedAt = 0;
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          const elapsedSec = recordStartedAt > 0 ? (Date.now() - recordStartedAt) / 1000 : sourceDuration;
          // Reject encode if playback timing drifted (e.g., sped-up / dropped encode >15% off source duration)
          const timingDriftTooHigh =
            sourceDuration > 2 && elapsedSec < sourceDuration * 0.85;
          const compressedBlob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
          if (!timingDriftTooHigh && compressedBlob.size > 0 && compressedBlob.size < file.size * 0.9) {
            const ext = recorder.mimeType.includes('mp4') ? '.mp4' : '.webm';
            const compressedFile = new File([compressedBlob], file.name.replace(/\.[^.]+$/, ext), {
              type: recorder.mimeType || 'video/webm',
            });
            safeResolve(compressedFile);
          } else {
            safeResolve(file);
          }
        };

        video.currentTime = 0;
        let animationFrameId: number;

        const drawFrame = () => {
          if (video.paused || video.ended) return;
          if (video.playbackRate !== 1.0) {
            video.playbackRate = 1.0;
          }
          ctx.drawImage(video, 0, 0, w, h);
          if (onProgress && video.duration > 0) {
            onProgress(Math.min(99, Math.round((video.currentTime / video.duration) * 100)));
          }
          animationFrameId = requestAnimationFrame(drawFrame);
        };

        video.onended = () => {
          cancelAnimationFrame(animationFrameId);
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        };

        // Normal 1.0x playback speed preserves authentic pace and synced audio
        video.defaultPlaybackRate = 1.0;
        video.playbackRate = 1.0;
        recordStartedAt = Date.now();
        recorder.start(250);
        video.play().then(() => {
          drawFrame();
        }).catch(() => {
          safeResolve(file);
        });
      } catch (_) {
        safeResolve(file);
      }
    };

    video.onerror = () => safeResolve(file);
  });
}

function inferMediaContentType(file: File | Blob, isVideo: boolean): string {
  const rawType = (file.type || '').split(';')[0].trim().toLowerCase();
  if (rawType && rawType !== 'application/octet-stream') return rawType;
  if (file instanceof File) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.webp')) return 'image/webp';
    if (lower.endsWith('.gif')) return 'image/gif';
    if (lower.endsWith('.avif')) return 'image/avif';
    if (lower.endsWith('.mp4')) return 'video/mp4';
    if (lower.endsWith('.webm')) return 'video/webm';
    if (lower.endsWith('.mov')) return 'video/quicktime';
    if (lower.endsWith('.m4v')) return 'video/x-m4v';
  }
  return isVideo ? 'video/mp4' : 'image/jpeg';
}

function uploadFileDirectToR2Presigned(
  uploadUrl: string,
  file: File | Blob,
  contentType: string,
  basePercent: number,
  onProgress?: UploadProgressCallback
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);

    const mbTotal = (file.size / (1024 * 1024)).toFixed(1);
    const percentRange = 100 - basePercent - 2;

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        const fraction = ev.total > 0 ? ev.loaded / ev.total : 0;
        const percent = Math.min(98, Math.max(1, Math.round(basePercent + fraction * percentRange)));
        const mbUploaded = (ev.loaded / (1024 * 1024)).toFixed(1);
        onProgress({
          percent,
          message: `Uploading to Cloudflare R2: ${mbUploaded} / ${mbTotal} MB (${percent}%)`,
          stage: 'uploading',
        });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Cloudflare R2 upload failed (HTTP ${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Direct Cloudflare R2 upload blocked or network interrupted (check bucket CORS policy)'));
    };

    xhr.send(file);
  });
}

export async function uploadShowcaseMediaToR2(
  media: File | Blob | string,
  tags?: string[],
  onProgress?: UploadProgressCallback,
  skipCompression: boolean = false
): Promise<{ success: boolean; url: string; publicId: string; resourceType?: 'image' | 'video'; error?: string }> {
  let fileToUpload: File | Blob | string = media;

  const isVideo =
    (media instanceof File && (media.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(media.name))) ||
    (typeof media === 'string' && (media.startsWith('data:video') || /\.(mp4|webm|mov|m4v|ogv)/i.test(media)));

  let lastErrorMessage = '';

  // 1. Optional in-browser optimization for oversized videos > 98 MB
  if (isVideo && fileToUpload instanceof File && fileToUpload.size > 98 * 1024 * 1024 && !skipCompression) {
    const originalMb = (fileToUpload.size / (1024 * 1024)).toFixed(1);
    try {
      if (onProgress) {
        onProgress({
          percent: 5,
          message: `⚡ Optimizing ${originalMb} MB video for web streaming (5%)...`,
          stage: 'compressing',
        });
      }
      const compressed = await compressVideoForWeb(fileToUpload, (compPercent) => {
        if (onProgress) {
          const scaledPercent = Math.min(45, Math.max(5, Math.round(compPercent * 0.45)));
          onProgress({
            percent: scaledPercent,
            message: `⚡ Optimizing ${originalMb} MB video for web (${scaledPercent}%)...`,
            stage: 'compressing',
          });
        }
      });
      if (compressed && compressed.size < fileToUpload.size) {
        const compressedMb = (compressed.size / (1024 * 1024)).toFixed(1);
        fileToUpload = compressed;
        if (onProgress) {
          onProgress({
            percent: 45,
            message: `Optimized: ${originalMb} MB → ${compressedMb} MB! Uploading to Cloudflare R2 (45%)...`,
            stage: 'uploading',
          });
        }
      }
    } catch (_) {
      // Continue with original file
    }
  }

  const targetFolder = tags?.includes('before-after') ? 'sensein/transformations' : 'sensein/showcase';

  // 2. STRATEGY 1: Direct Cloudflare R2 Presigned PUT Upload (supports large videos bypassing serverless size limits)
  if (fileToUpload instanceof File || fileToUpload instanceof Blob) {
    try {
      const contentType = inferMediaContentType(fileToUpload, isVideo);
      const fileName = fileToUpload instanceof File ? fileToUpload.name : (isVideo ? 'reel.mp4' : 'media.jpg');
      const basePercent = fileToUpload !== media ? 45 : 5;

      if (onProgress) {
        onProgress({
          percent: basePercent,
          message: 'Requesting secure Cloudflare R2 upload link...',
          stage: 'uploading',
        });
      }

      let presignRes = await fetch('/api/r2-presign', {
        method: 'POST',
        cache: 'no-store',
        headers: getAdminAuthHeaders(true),
        body: JSON.stringify({ folder: targetFolder, fileName, contentType }),
      });

      if (!presignRes.ok) {
        presignRes = await fetch(`${resolveApiBaseUrl()}/r2/presign`, {
          method: 'POST',
          cache: 'no-store',
          headers: getAdminAuthHeaders(true),
          body: JSON.stringify({ folder: targetFolder, fileName, contentType }),
        });
      }

      if (presignRes.ok) {
        const presignData = await presignRes.json();
        if (presignData.uploadUrl && presignData.publicUrl) {
          await uploadFileDirectToR2Presigned(
            presignData.uploadUrl,
            fileToUpload,
            presignData.contentType || contentType,
            basePercent,
            onProgress
          );
          if (onProgress) {
            onProgress({
              percent: 100,
              message: 'Complete! Media published to Cloudflare R2.',
              stage: 'finishing',
            });
          }
          return {
            success: true,
            url: presignData.publicUrl,
            publicId: presignData.key || '',
            resourceType: isVideo || contentType.startsWith('video/') ? 'video' : 'image',
          };
        }
      }
    } catch (err: any) {
      lastErrorMessage = err?.message || 'Direct R2 upload failed';
      console.warn('Direct R2 presigned upload notice, trying server fallback...', err);
    }
  }

  // 3. STRATEGY 2: Next.js Route Handler (/api/upload-showcase-media) for smaller files or URL strings
  try {
    let reqBody: any;
    let headers: Record<string, string> = {};

    if (fileToUpload instanceof File || fileToUpload instanceof Blob) {
      if (fileToUpload.size < 4 * 1024 * 1024) {
        const fd = new FormData();
        fd.append('file', fileToUpload);
        fd.append('folder', targetFolder);
        reqBody = fd;
        const authHdr = getAdminAuthHeaders(false);
        if (authHdr['Authorization']) headers['Authorization'] = authHdr['Authorization'];
      }
    } else {
      headers = getAdminAuthHeaders(true);
      reqBody = JSON.stringify({ media: fileToUpload, tags });
    }

    if (reqBody) {
      if (onProgress) {
        onProgress({ percent: 40, message: 'Uploading via API to Cloudflare R2...', stage: 'uploading' });
      }
      const localRes = await fetch('/api/upload-showcase-media', {
        method: 'POST',
        headers,
        body: reqBody,
      });
      if (localRes.ok) {
        const data = await localRes.json();
        if (data.url) {
          if (onProgress) {
            onProgress({ percent: 100, message: 'Complete! Media published to Cloudflare R2.', stage: 'finishing' });
          }
          return {
            success: true,
            url: data.url,
            publicId: data.publicId || '',
            resourceType: data.resourceType === 'video' || isVideo ? 'video' : 'image',
          };
        }
      }
    }
  } catch (err) {
    console.warn('Next.js route R2 upload notice, trying NestJS backend fallback...', err);
  }

  // 4. STRATEGY 3: Fallback to NestJS backend for smaller files or URL strings
  try {
    let payloadMedia: string = '';
    if (typeof fileToUpload === 'string') {
      payloadMedia = fileToUpload;
    } else if (fileToUpload instanceof File || fileToUpload instanceof Blob) {
      if (fileToUpload.size < 11 * 1024 * 1024) {
        payloadMedia = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(fileToUpload as Blob);
        });
      }
    }

    if (payloadMedia) {
      const res = await fetch(`${resolveApiBaseUrl()}/r2/upload-showcase-media`, {
        method: 'POST',
        headers: getAdminAuthHeaders(true),
        body: JSON.stringify({ media: payloadMedia, tags }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          if (onProgress) {
            onProgress({ percent: 100, message: 'Complete! Media published to Cloudflare R2.', stage: 'finishing' });
          }
          return {
            success: true,
            url: data.url,
            publicId: data.publicId,
            resourceType: data.resourceType === 'video' || isVideo ? 'video' : 'image',
          };
        }
      }
    }
  } catch (err: any) {
    console.warn('Backend R2 fallback notice:', err);
  }

  return {
    success: false,
    url: '',
    publicId: '',
    error: lastErrorMessage || 'Failed to upload media to Cloudflare R2. Please check file size or bucket CORS settings.',
  };
}

export const uploadShowcaseMediaToCloudinary = uploadShowcaseMediaToR2;

export async function createProductApi(productData: any): Promise<any> {
  const { _id, ...rest } = productData || {};
  const baseSlug = (rest.slug || rest.name || 'formulation')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug = baseSlug || `product-${Date.now()}`;
  const id = rest.id || `sensein-${slug}-${Date.now().toString().slice(-4)}`;

  const normalizedStock =
    rest.stock !== undefined && rest.stock !== '' && !isNaN(Number(rest.stock))
      ? Math.max(0, Math.floor(Number(rest.stock)))
      : 50;
  const effectiveInStock = normalizedStock > 0;

  const payload = {
    rating: 5.0,
    reviewCount: 1,
    curatedCollection: rest.curatedCollection !== undefined ? rest.curatedCollection : 'NEW ARRIVAL',
    productType: rest.productType || (isComboCategory(rest.category) ? 'combo' : 'single'),
    comboItems: rest.comboItems || [],
    badges:
      rest.badges && rest.badges.length > 0
        ? rest.badges
        : ['Official SENSEIN®', 'Salon Exclusive'],
    images:
      rest.images && rest.images.length > 0
        ? rest.images
        : [
            'https://res.cloudinary.com/dqddawu42/image/upload/v1792492874/sensein/products/media_1792492512087.jpg',
          ],
    variants:
      rest.variants && rest.variants.length > 0
        ? rest.variants.map((v: any) => ({ ...v, inStock: effectiveInStock }))
        : [
            {
              size: rest.netVolume || 'Standard Size',
              price: Number(rest.price) || 0,
              mrp: Number(rest.mrp) || Number(rest.price) || 0,
              inStock: effectiveInStock,
            },
          ],
    ...rest,
    stock: normalizedStock,
    inStock: effectiveInStock,
    id,
    slug,
  };

  const res = await fetch('/api/products', {
    method: 'POST',
    cache: 'no-store',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    throw new Error(data?.message || data?.error || `Failed to create product (HTTP ${res.status})`);
  }

  broadcastProductsSync(data);
  return data;
}

export async function deleteProductApi(productId: string): Promise<any> {
  const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
    cache: 'no-store',
    headers: getAdminAuthHeaders(false),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    throw new Error(data?.message || data?.error || `Failed to delete product (HTTP ${res.status})`);
  }

  broadcastProductsSync(productId);
  return data;
}

export async function updateProductApi(productId: string, productData: any): Promise<any> {
  const { _id, id: _ignoreId, ...rawData } = productData || {};
  const cleanData: any = { ...rawData };
  if (cleanData.stock !== undefined && cleanData.stock !== '' && !isNaN(Number(cleanData.stock))) {
    cleanData.stock = Math.max(0, Math.floor(Number(cleanData.stock)));
    cleanData.inStock = cleanData.stock > 0;
    if (Array.isArray(cleanData.variants)) {
      cleanData.variants = cleanData.variants.map((v: any) => ({
        ...v,
        inStock: cleanData.inStock,
      }));
    }
  }

  const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    cache: 'no-store',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(cleanData),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    throw new Error(data?.message || data?.error || `Failed to update product (HTTP ${res.status})`);
  }

  broadcastProductsSync(data);
  return data;
}

export async function updateProductStockApi(productId: string, delta: number): Promise<any> {
  const res = await fetch(`/api/products/${encodeURIComponent(productId)}/stock`, {
    method: 'PATCH',
    cache: 'no-store',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify({ delta }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) handleUnauthorizedAdmin();
    throw new Error(data?.message || data?.error || `Failed to update stock (HTTP ${res.status})`);
  }

  broadcastProductsSync(data);
  return data;
}

export async function createDelhiveryShipmentApi(payload: any): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/shipping/create-shipment`, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    return { success: false, error: data?.message || data?.error || 'Delhivery shipment request failed' };
  } catch (err: any) {
    console.warn('Failed to create Delhivery shipment:', err);
    return { success: false, error: err.message || 'Delhivery gateway unreachable' };
  }
}

export async function requestDelhiveryPickupApi(expectedCount?: number): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/shipping/request-pickup`, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ expectedCount }),
    });
    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    return { success: false, error: data?.message || 'Pickup scheduling failed on server' };
  } catch (err: any) {
    console.warn('Failed to request Delhivery pickup:', err);
    return { success: false, error: err?.message || 'Unable to reach shipping service' };
  }
}

export async function trackDelhiveryAwbApi(awb: string): Promise<any> {
  try {
    const adminHdr = getAdminAuthHeaders(false);
    const headers = adminHdr['Authorization'] ? adminHdr : getCustomerAuthHeaders(false);
    const res = await fetch(`${resolveApiBaseUrl()}/shipping/delhivery/track/${encodeURIComponent(awb)}`, {
      cache: 'no-store',
      headers,
    });
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('Failed to track Delhivery AWB:', err);
  }
}

export async function fetchOrderShipmentApi(idOrNumber: string): Promise<any> {
  try {
    const adminHdr = getAdminAuthHeaders(false);
    const headers = adminHdr['Authorization'] ? adminHdr : getCustomerAuthHeaders(false);
    const res = await fetch(`${resolveApiBaseUrl()}/orders/${encodeURIComponent(idOrNumber)}/shipment`, {
      cache: 'no-store',
      headers,
    });
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('Failed to fetch order shipment:', err);
  }
}

export async function fetchPaymentDetailsApi(paymentId: string): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/payments/${encodeURIComponent(paymentId)}/details`, {
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('Failed to fetch payment details:', err);
  }
  return null;
}

export interface CouponItem {
  _id: string;
  id?: string;
  code: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount?: number | null;
  status: 'ACTIVE' | 'PAUSED' | 'EXPIRED';
  validUntil?: string | null;
  usageLimit?: number;
  usageCount?: number;
  perUserLimit?: number;
  isPublic?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchCouponsApi(params?: { search?: string; status?: string }): Promise<CouponItem[]> {
  try {
    const query = new URLSearchParams();
    if (params?.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params?.status && params.status !== 'All' && params.status !== 'ALL') {
      query.set('status', params.status);
    }

    const qs = query.toString();
    const url = `${resolveApiBaseUrl()}/coupons${qs ? `?${qs}` : ''}`;

    const res = await fetch(url, {
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return [];
    }

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Failed to fetch coupons from MongoDB:', err);
  }
  return [];
}

export async function createCouponApi(payload: Partial<CouponItem>): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/coupons`, {
      method: 'POST',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json();
    if (res.ok) return { success: true, coupon: data };
    return { success: false, error: data?.message || 'Failed to create coupon' };
  } catch (err: any) {
    console.warn('Failed to create coupon:', err);
    return { success: false, error: err.message || 'Network error while creating coupon' };
  }
}

export async function updateCouponApi(id: string, payload: Partial<CouponItem>): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/coupons/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json();
    if (res.ok) return { success: true, coupon: data };
    return { success: false, error: data?.message || 'Failed to update coupon' };
  } catch (err: any) {
    console.warn('Failed to update coupon:', err);
    return { success: false, error: err.message || 'Network error while updating coupon' };
  }
}

export async function toggleCouponStatusApi(id: string, status?: 'ACTIVE' | 'PAUSED'): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/coupons/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(status ? { status } : {}),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json();
    if (res.ok) return { success: true, coupon: data };
    return { success: false, error: data?.message || 'Failed to toggle coupon status' };
  } catch (err: any) {
    console.warn('Failed to toggle coupon status:', err);
    return { success: false, error: err.message || 'Network error while toggling coupon' };
  }
}

export async function deleteCouponApi(id: string): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders(false),
    });

    if (res.status === 401) {
      handleUnauthorizedAdmin();
      return { success: false, error: 'Admin session expired. Please sign in again.' };
    }

    const data = await res.json();
    if (res.ok) return { success: true, message: data?.message };
    return { success: false, error: data?.message || 'Failed to delete coupon' };
  } catch (err: any) {
    console.warn('Failed to delete coupon:', err);
    return { success: false, error: err.message || 'Network error while deleting coupon' };
  }
}

export async function validateCouponApi(code: string, subtotal: number): Promise<any> {
  try {
    const res = await fetch(`${resolveApiBaseUrl()}/coupons/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal }),
    });

    const data = await res.json();
    if (res.ok) return { success: true, ...data };
    return { success: false, error: data?.message || 'Invalid coupon code' };
  } catch (err: any) {
    console.warn('Failed to validate coupon:', err);
    return { success: false, error: 'Could not connect to coupon verification server' };
  }
}



