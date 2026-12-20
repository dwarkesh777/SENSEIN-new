import React from 'react';
import { HomePageClient } from '@/components/home-page-client';
import {
  DEFAULT_HERO_BANNER,
  DEFAULT_PRIVILEGE_BANNER,
  HeroBannerConfig,
  PrivilegeBannerConfig,
} from '@/lib/api';

const API_BASE_URL = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:4000'
).replace(/\/+$/, '');

// Force dynamic SSR so inventory deletions, additions, and edits reflect immediately across all devices
export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getHeroBannerServer(): Promise<HeroBannerConfig> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`${API_BASE_URL}/content/banner`, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (res.ok) {
      const data = await res.json();
      if (data && (data.imageUrl || (Array.isArray(data.slides) && data.slides.length > 0))) {
        if (
          (data.imageUrl && data.imageUrl.includes('sensein-hair-wax-1.jpg')) ||
          (data.title && data.title.includes('HAUTE SALON')) ||
          (data.ctaText && data.ctaText.includes('STYLING WAX'))
        ) {
          return DEFAULT_HERO_BANNER;
        }
        const imageUrl = data.imageUrl || DEFAULT_HERO_BANNER.imageUrl;
        const slides = Array.isArray(data.slides) && data.slides.length > 0 ? data.slides : [
          {
            id: 'slide-1',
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
            isActive: true,
          },
        ];

        return {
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
      }
    }
  } catch (err) {
    // Timeout or serverless cold start fallback
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
  return DEFAULT_HERO_BANNER;
}

async function getFeaturedProductsServer(): Promise<any[]> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${API_BASE_URL}/products?sort=featured`, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (res.ok) {
      const data = await res.json();
      return data.products || [];
    }
  } catch (err) {
    // Fallback
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
  return [];
}

async function getPrivilegeBannerServer(): Promise<PrivilegeBannerConfig> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`${API_BASE_URL}/content/privilege-banner`, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (res.ok) {
      const data = await res.json();
      if (data && data.title) {
        return {
          badge: data.badge ?? DEFAULT_PRIVILEGE_BANNER.badge,
          title: data.title || DEFAULT_PRIVILEGE_BANNER.title,
          subtitle: data.subtitle || DEFAULT_PRIVILEGE_BANNER.subtitle,
          ctaText: data.ctaText || DEFAULT_PRIVILEGE_BANNER.ctaText,
          ctaLink: data.ctaLink || DEFAULT_PRIVILEGE_BANNER.ctaLink,
          backgroundColor: data.backgroundColor || DEFAULT_PRIVILEGE_BANNER.backgroundColor,
          textColor: data.textColor || DEFAULT_PRIVILEGE_BANNER.textColor,
          isActive: data.isActive !== undefined ? data.isActive : true,
        };
      }
    }
  } catch (err) {
    // Timeout fallback
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
  return DEFAULT_PRIVILEGE_BANNER;
}

export default async function HomePage() {
  const [initialBanner, initialProducts, initialPrivilegeBanner] = await Promise.all([
    getHeroBannerServer(),
    getFeaturedProductsServer(),
    getPrivilegeBannerServer(),
  ]);

  const activeImageUrl = initialBanner.imageUrl || DEFAULT_HERO_BANNER.imageUrl;

  return (
    <>
      <link rel="preload" as="image" href={activeImageUrl} fetchPriority="high" />
      <HomePageClient
        initialBanner={initialBanner}
        initialProducts={initialProducts}
        initialPrivilegeBanner={initialPrivilegeBanner}
      />
    </>
  );
}
