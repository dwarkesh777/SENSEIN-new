import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Outfit, Cinzel, Playfair_Display } from 'next/font/google';
import './globals.css';
import { StoreLayoutWrapper } from '@/components/store-layout-wrapper';
import { FlyToCartProvider } from '@/components/fly-to-cart';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const cinzel = Cinzel({
  subsets: ['latin'],
  variable: '--font-luxury',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const siteUrl =
  (process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://sensein.in').trim().replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'SENSEIN PROFESSIONAL — Luxury Cosmetics & Bio-Active Haircare',
  description: 'Pioneering cellular trichology, restorative keratin complexes, and pure French plum formulations. Salon grade luxury hair and skincare engineered for radiant perfection.',
  keywords: ['luxury haircare', 'SENSEIN PROFESSIONAL', 'keratin mask', 'hair serum', 'sulfate free shampoo'],
  openGraph: {
    type: 'website',
    siteName: 'SENSEIN PROFESSIONAL',
    title: 'SENSEIN PROFESSIONAL — Luxury Cosmetics & Bio-Active Haircare',
    description: 'Salon-grade bio-active botanical haircare engineered for Indian hair textures.',
    url: siteUrl,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SENSEIN PROFESSIONAL — Luxury Haircare',
    description: 'Salon-grade bio-active botanical haircare engineered for Indian hair textures.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${outfit.variable} ${cinzel.variable} ${playfair.variable}`}
    >
      <body className="antialiased">
        <FlyToCartProvider>
          <StoreLayoutWrapper>{children}</StoreLayoutWrapper>
        </FlyToCartProvider>
      </body>
    </html>
  );
}
