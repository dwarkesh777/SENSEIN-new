import type { MetadataRoute } from 'next';
import { SEED_PRODUCTS } from '@/lib/seed-products';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://sensein.in'
  )
    .trim()
    .replace(/\/+$/, '');

  const staticRoutes = [
    '/',
    '/shop',
    '/about-us',
    '/contact-us',
    '/wholesale',
    '/privacy-policy',
    '/terms-and-conditions',
    '/shipping-and-delivery-policy',
    '/refund-and-cancellation-policy',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '/' ? 1 : 0.8,
  }));

  const productRoutes = (SEED_PRODUCTS || []).map((p) => ({
    url: `${baseUrl}/product/${encodeURIComponent(p.slug || p.id)}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes];
}
