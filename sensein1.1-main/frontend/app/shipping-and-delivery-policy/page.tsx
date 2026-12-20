import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Clock, Mail, MapPin, PackageCheck, Phone, Truck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Shipping & Delivery Policy — SENSEIN PROFESSIONAL',
  description:
    'Review the SENSEIN PROFESSIONAL Shipping & Delivery Policy covering order dispatch SLAs, Pan-India delivery timelines, free shipping thresholds, and live AWB tracking.',
};

export default function ShippingAndDeliveryPolicyPage() {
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
            <Truck className="w-5 h-5 text-[#5A3859]" />
            <span className="text-xs uppercase tracking-widest font-bold">Fulfillment &amp; Logistics</span>
          </div>
          <h1 className="font-sans tracking-tight text-3xl sm:text-4xl font-bold text-neutral-900 mb-3">
            Shipping &amp; Delivery Policy
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            Last Updated: November 2026 • Pan-India Delivery by Olive Enterprises / Sitaram Cosmetics
          </p>
        </div>

        {/* Policy Body */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8 text-neutral-700 text-sm leading-relaxed">

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#5A3859]" /> 1. Order Processing &amp; Dispatch
            </h2>
            <p>
              All orders confirmed on <span className="text-[#5A3859] font-medium">sensein.in</span>{' '}
              are carefully packed in protective tamper-evident packaging at our fulfillment hub in
              Surat, Gujarat and dispatched within <strong>24 to 48 hours</strong> (excluding Sundays
              and statutory public holidays).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#5A3859]" /> 2. Delivery Timelines &amp; Coverage
            </h2>
            <p>
              We ship Pan-India through trusted national courier partners including{' '}
              <strong>Delhivery</strong>, <strong>BlueDart</strong>, and <strong>DTDC</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Metro &amp; Tier-1 Cities:</strong> Estimated delivery within{' '}
                <strong>2 to 5 business days</strong> from dispatch.
              </li>
              <li>
                <strong>Rest of India / Tier-2 &amp; Regional Locations:</strong> Estimated delivery
                within <strong>4 to 7 business days</strong> from dispatch.
              </li>
              <li>
                <strong>Remote or Out-of-Delivery-Area (ODA) Pin Codes:</strong> May require up to{' '}
                <strong>7 to 10 business days</strong> depending on local courier connectivity, weather,
                or regional restrictions.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#5A3859]" /> 3. Shipping Charges &amp; Order Tracking
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Complimentary Free Shipping:</strong> Orders of <strong>₹999 and above</strong>{' '}
                qualify for free Pan-India delivery across serviceable pin codes.
              </li>
              <li>
                <strong>Orders Below ₹999:</strong> Any applicable standard shipping fee is clearly
                calculated and displayed on the checkout summary before you complete your payment.
              </li>
              <li>
                <strong>Live AWB Tracking:</strong> As soon as your order is handed over to our logistics
                partner, an Airway Bill (AWB) tracking number and tracking link are sent to your
                registered email address and mobile number.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900">
              4. Delivery Attempts, Undeliverable Packages &amp; Damaged Parcels
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                Please ensure your shipping address, landmark, pin code, and reachable mobile number are
                entered accurately at checkout. Courier partners generally attempt delivery up to 2–3 times
                before returning the shipment to origin (RTO).
              </li>
              <li>
                If the outer packaging appears visibly tampered with, broken, or leaking upon arrival,
                please capture clear photos/video at the time of delivery and reach out to us within{' '}
                <strong>48 hours</strong> so we can arrange an expedited resolution per our{' '}
                <Link href="/refund-and-cancellation-policy" className="text-[#5A3859] font-medium hover:underline">
                  Refund &amp; Cancellation Policy
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="pt-6 border-t border-neutral-200">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 mb-4">
              5. Shipping Support Contact
            </h2>
            <div className="bg-[#FAF7F5] p-5 rounded-xl space-y-2 text-xs sm:text-sm text-neutral-700">
              <p className="font-semibold text-neutral-900">
                SENSEIN PROFESSIONAL — Olive Enterprises / Sitaram Cosmetics
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                Mota Varachha, Surat, Gujarat, India – 394101
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <a href="mailto:senseinindia2024@gmail.com" className="text-[#5A3859] font-medium hover:underline">
                  senseinindia2024@gmail.com
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#5A3859] shrink-0" />
                <a href="tel:18008910710" className="text-[#5A3859] font-medium hover:underline">
                  1800 891 0710
                </a>{' '}
                (Mon – Sat, 10:00 AM – 7:00 PM IST)
              </p>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
