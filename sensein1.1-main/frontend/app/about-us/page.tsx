import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Award, Building2, ShieldCheck, Sparkles, MapPin, Mail, Phone } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us — SENSEIN PROFESSIONAL',
  description:
    'Learn about SENSEIN PROFESSIONAL (Olive Enterprises / Sitaram Cosmetics), our salon-grade hair care, scalp care, and grooming formulations crafted for professionals and everyday rituals.',
};

export default function AboutUsPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F5] py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Navigation Breadcrumb */}
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-600 hover:text-[#5A3859] transition uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
        </div>

        {/* Header Title Card */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 shadow-xs mb-8">
          <div className="flex items-center gap-3 text-[#5A3859] mb-3">
            <Sparkles className="w-5 h-5 text-[#5A3859]" />
            <span className="text-xs uppercase tracking-widest font-bold">Brand Heritage &amp; Story</span>
          </div>
          <h1 className="font-sans tracking-tight text-3xl sm:text-4xl font-bold text-neutral-900 mb-3">
            About Us
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            SENSEIN PROFESSIONAL • Operated by Olive Enterprises / Sitaram Cosmetics, Surat, Gujarat, India
          </p>
        </div>

        {/* Main Content Body */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8 text-neutral-700 text-sm leading-relaxed">

          <section>
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#5A3859]" /> 1. Who We Are
            </h2>
            <p>
              <strong>SENSEIN PROFESSIONAL</strong> is an Indian personal care and salon beauty brand
              committed to delivering targeted hair care, scalp therapy, skin care, and men&apos;s
              grooming products. Owned and operated by{' '}
              <strong>Olive Enterprises / Sitaram Cosmetics</strong> in Surat, Gujarat, we formulate
              and distribute salon-grade care products designed for both professional stylists and
              everyday home rituals across India via{' '}
              <span className="text-[#5A3859] font-medium">sensein.in</span>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#5A3859]" /> 2. What We Offer
            </h2>
            <p>
              Our formulations are thoughtfully crafted to address diverse hair, scalp, and grooming
              needs across Indian climates and hair types:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Hair &amp; Scalp Essentials:</strong> Nourishing Shampoos, reparative Hair
                Masks &amp; Conditioners, lightweight Hair Serums, and delicate Hair Perfumes.
              </li>
              <li>
                <strong>Styling &amp; Grooming:</strong> Professional Hair Styling &amp; Treatment
                products, refreshing Face Washes, and dedicated Man&apos;s Grooming care.
              </li>
              <li>
                <strong>Travel &amp; Value Kits:</strong> Convenient Travelling sizes, curated
                Combo&apos;s Zone sets, and wholesale/salon distribution packs.
              </li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#5A3859]" /> 3. Our Quality &amp; Service Standards
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="rounded-xl border border-neutral-200 bg-[#FAF7F5] p-4 space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  100% Authentic
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Genuine beauty products fulfilled directly from authorized brand inventory with
                  transparent MRP and batch details.
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-[#FAF7F5] p-4 space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  Quality Assured
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Carefully inspected formulations, tamper-safe packaging, and consistent salon-grade
                  performance.
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-[#FAF7F5] p-4 space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  Secure Checkout
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Safe and reliable digital payments along with responsive Pan-India shipping and
                  customer concierge support.
                </p>
              </div>
            </div>
          </section>

          <section className="pt-6 border-t border-neutral-200">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 mb-4">
              4. Registered Business Information
            </h2>
            <div className="bg-[#FAF7F5] p-5 rounded-xl space-y-2 text-xs sm:text-sm text-neutral-700">
              <p className="font-semibold text-neutral-900">
                SENSEIN PROFESSIONAL (Olive Enterprises / Sitaram Cosmetics)
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                Mota Varachha, Surat, Gujarat, India – 394101
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <a href="mailto:senseinindia2024@gmail.com" className="text-[#5A3859] hover:underline font-medium">
                  senseinindia2024@gmail.com
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <a href="tel:18008910710" className="text-[#5A3859] hover:underline font-medium">
                  1800 891 0710
                </a>{' '}
                (Mon – Sat, 10:00 AM – 7:00 PM IST)
              </p>
            </div>
          </section>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center justify-center rounded-lg bg-[#5A3859] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#492c48] transition"
            >
              Explore Our Collection
            </Link>
            <Link
              href="/contact-us"
              className="inline-flex items-center justify-center rounded-lg border border-neutral-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-neutral-800 hover:border-[#5A3859] hover:text-[#5A3859] transition"
            >
              Contact Us
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
