'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, Shield, Award, Sparkles, Heart } from 'lucide-react';
import { BrandLogo } from '@/components/brand-logo';
import { STOREFRONT_CATEGORIES } from '@/lib/categories';

export function Footer() {
  return (
    <footer className="bg-[#5A3859] text-white pt-12 sm:pt-16 pb-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Feature Badges */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 pb-10 sm:pb-12 border-b border-white/10 text-left">
          <div className="flex items-center justify-start gap-3 sm:gap-4">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center text-gold flex-shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold text-white">
                Salon Formulations
              </h4>
              <p className="text-[10px] sm:text-[11px] text-white/60 mt-0.5">Bio-Active French Actives</p>
            </div>
          </div>

          <div className="flex items-center justify-start gap-3 sm:gap-4">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center text-gold flex-shrink-0">
              <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold text-white">
                100% Authentic
              </h4>
              <p className="text-[10px] sm:text-[11px] text-white/60 mt-0.5">Direct from Clinical Lab</p>
            </div>
          </div>

          <div className="flex items-center justify-start gap-3 sm:gap-4">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center text-gold flex-shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold text-white">
                Pan-India Express
              </h4>
              <p className="text-[10px] sm:text-[11px] text-white/60 mt-0.5">Free Shipping ₹999+</p>
            </div>
          </div>

          <div className="flex items-center justify-start gap-3 sm:gap-4">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 flex items-center justify-center text-gold flex-shrink-0">
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-semibold text-white">
                Cruelty-Free Clean
              </h4>
              <p className="text-[10px] sm:text-[11px] text-white/60 mt-0.5">No Parabens or Sulfates</p>
            </div>
          </div>
        </div>

        {/* Middle Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 py-10 sm:py-12 border-b border-white/10">
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-4">
            <div className="mb-2">
              <BrandLogo
                variant="light"
                width={200}
                height={55}
                imgClassName="h-10 sm:h-12 w-auto"
              />
            </div>
            <p className="text-xs text-white/70 max-w-sm leading-relaxed font-light">
              Pioneering cellular trichology and high-luxury cosmetic rituals. Engineered in Parisian laboratories, crafted for discerning connoisseurs worldwide.
            </p>
            <div className="pt-2">
              <span className="text-[11px] uppercase tracking-widest text-gold font-medium block mb-1.5">
                Concierge Assistance
              </span>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-x-3 sm:gap-y-1 text-xs text-white/85">
                <a
                  href="tel:18008910710"
                  className="inline-flex items-center gap-1.5 hover:text-white transition whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-gold flex-shrink-0" />
                  <span>1800 891 0710</span>
                </a>
                <span className="hidden sm:inline text-white/40" aria-hidden="true">•</span>
                <a
                  href="mailto:senseinindia2024@gmail.com"
                  className="inline-flex items-center gap-1.5 hover:text-white transition"
                >
                  <Mail className="w-3.5 h-3.5 text-gold flex-shrink-0" />
                  <span>senseinindia2024@gmail.com</span>
                </a>
              </div>
            </div>
          </div>

          {/* Links 1 */}
          <div>
            <h5 className="text-xs uppercase tracking-widest font-semibold text-gold mb-4">
              Product Categories
            </h5>
            <ul className="grid grid-cols-1 gap-2 text-xs text-white/70">
              {STOREFRONT_CATEGORIES.map((cat) => (
                <li key={cat.name}>
                  <Link href={cat.href} className="hover:text-white transition">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Links 2 */}
          <div>
            <h5 className="text-xs uppercase tracking-widest font-semibold text-gold mb-4">
              Wholesale & Lab
            </h5>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li>
                <Link href="/wholesale" className="hover:text-white transition">
                  Corporate & Wholesale
                </Link>
              </li>
              <li>
                <Link href="/wholesale" className="hover:text-white transition">
                  Salon Distribution
                </Link>
              </li>
              <li>
                <Link href="/wholesale" className="hover:text-white transition">
                  Luxury Hotel Amenities
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-white transition">
                  Formulation Philosophy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright, Links & Powered By */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-white/60 border-t border-white/10 mt-2">
          <div className="flex flex-col items-center md:items-start gap-2.5 text-center md:text-left">
            <p>© {new Date().getFullYear()} SENSEIN PROFESSIONAL. All Rights Reserved.</p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-white/70">
              <Link href="/about-us" className="hover:text-white transition">About Us</Link>
              <Link href="/contact-us" className="hover:text-white transition">Contact Us</Link>
              <Link href="/refund-and-cancellation-policy" className="hover:text-white transition">Refund &amp; Cancellation Policy</Link>
              <Link href="/shipping-and-delivery-policy" className="hover:text-white transition">Shipping &amp; Delivery Policy</Link>
              <Link href="/privacy-policy" className="hover:text-white transition">Privacy Policy</Link>
              <Link href="/terms-and-conditions" className="hover:text-white transition">Terms &amp; Conditions</Link>
              <Link href="/wholesale" className="hover:text-white transition">Wholesale Inquiry</Link>
            </div>
          </div>

          {/* Credits: Powered By */}
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-6 pt-2 md:pt-0">
            {/* Powered By Vision Craft Media */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-[11px] uppercase tracking-widest text-white/60 font-medium">
                Powered by
              </span>
              <a
                href="https://visioncraftmedia.co.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center group transition"
                title="Vision Craft Media - Social Media Agency"
              >
                <img
                  src="https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/brand/vision-craft-media-white.png"
                  alt="Vision Craft Media"
                  className="h-6 sm:h-7 w-auto object-contain opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-200"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
