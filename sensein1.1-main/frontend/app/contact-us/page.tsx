import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Building2, Clock, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { ContactUsForm } from '@/components/contact-us-form';

export const metadata: Metadata = {
  title: 'Contact Us — SENSEIN PROFESSIONAL',
  description:
    'Get in touch with SENSEIN PROFESSIONAL (Olive Enterprises / Sitaram Cosmetics) customer support for order inquiries, product guidance, returns, and wholesale assistance.',
};

export default function ContactUsPage() {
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
            <MessageSquare className="w-5 h-5 text-[#5A3859]" />
            <span className="text-xs uppercase tracking-widest font-bold">Customer Care &amp; Concierge</span>
          </div>
          <h1 className="font-sans tracking-tight text-3xl sm:text-4xl font-bold text-neutral-900 mb-3">
            Contact Us
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            We are here to assist you with order tracking, refunds, cancellations, product advice, and salon inquiries.
          </p>
        </div>

        {/* Contact Details & Form */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8 text-neutral-700 text-sm leading-relaxed">

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-neutral-200 bg-[#FAF7F5] p-5 space-y-2">
              <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
                <Building2 className="w-4 h-4 text-[#5A3859]" /> Business &amp; Registered Entity
              </div>
              <p className="text-xs sm:text-sm font-semibold text-neutral-900">
                SENSEIN PROFESSIONAL
              </p>
              <p className="text-xs text-neutral-600">
                Legal Entity: Olive Enterprises / Sitaram Cosmetics
              </p>
              <p className="flex items-start gap-2 text-xs text-neutral-600 pt-1">
                <MapPin className="w-3.5 h-3.5 text-[#5A3859] shrink-0 mt-0.5" />
                <span>Mota Varachha, Surat, Gujarat, India – 394101</span>
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#FAF7F5] p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-neutral-900 font-bold text-sm">
                <Phone className="w-4 h-4 text-[#5A3859]" /> Direct Support Channels
              </div>
              <p className="flex items-center gap-2 text-xs sm:text-sm text-neutral-700">
                <Phone className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <span>
                  Toll-Free / Helpline:{' '}
                  <a href="tel:18008910710" className="font-semibold text-[#5A3859] hover:underline">
                    1800 891 0710
                  </a>
                </span>
              </p>
              <p className="flex items-center gap-2 text-xs sm:text-sm text-neutral-700">
                <Mail className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <span>
                  Email:{' '}
                  <a
                    href="mailto:senseinindia2024@gmail.com"
                    className="font-semibold text-[#5A3859] hover:underline"
                  >
                    senseinindia2024@gmail.com
                  </a>
                </span>
              </p>
              <p className="flex items-center gap-2 text-xs text-neutral-600">
                <Clock className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <span>Support Hours: Mon – Sat, 10:00 AM – 7:00 PM IST</span>
              </p>
            </div>
          </section>

          <section className="pt-2 border-t border-neutral-200 space-y-4">
            <div>
              <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900">
                Send Us a Message
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                Our concierge team responds to email inquiries within 24 business hours.
              </p>
            </div>
            <ContactUsForm />
          </section>

          <section className="pt-4 border-t border-neutral-200 text-xs text-neutral-500 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/shipping-and-delivery-policy" className="text-[#5A3859] hover:underline font-medium">
              Shipping &amp; Delivery Policy
            </Link>
            <Link href="/refund-and-cancellation-policy" className="text-[#5A3859] hover:underline font-medium">
              Refund &amp; Cancellation Policy
            </Link>
            <Link href="/privacy-policy" className="text-[#5A3859] hover:underline font-medium">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="text-[#5A3859] hover:underline font-medium">
              Terms &amp; Conditions
            </Link>
          </section>

        </div>
      </div>
    </div>
  );
}
