import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Clock, CreditCard, Mail, MapPin, Phone, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy — SENSEIN PROFESSIONAL',
  description:
    'Read the SENSEIN PROFESSIONAL Refund & Cancellation Policy, including pre-dispatch order cancellation, 48-hour damaged item reporting, and 5–7 business day refund timelines.',
};

export default function RefundAndCancellationPolicyPage() {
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
            <RotateCcw className="w-5 h-5 text-[#5A3859]" />
            <span className="text-xs uppercase tracking-widest font-bold">Customer Assurance</span>
          </div>
          <h1 className="font-sans tracking-tight text-3xl sm:text-4xl font-bold text-neutral-900 mb-3">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500">
            Last Updated: November 2026 • Applicable to purchases made on sensein.in (Olive Enterprises / Sitaram Cosmetics)
          </p>
        </div>

        {/* Policy Body */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8 text-neutral-700 text-sm leading-relaxed">

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-[#5A3859]" /> 1. Order Cancellation Policy
            </h2>
            <p>
              We begin processing orders promptly so your hair care and grooming essentials reach you
              without delay.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Pre-Dispatch Cancellations:</strong> You may request to cancel an order at any
                time <strong>before it is dispatched</strong> (before the Airway Bill / AWB tracking
                number is generated). To cancel, contact our customer care immediately at{' '}
                <a href="mailto:senseinindia2024@gmail.com" className="text-[#5A3859] font-medium hover:underline">
                  senseinindia2024@gmail.com
                </a>{' '}
                or call{' '}
                <a href="tel:18008910710" className="text-[#5A3859] font-medium hover:underline">
                  1800 891 0710
                </a>{' '}
                with your Order ID.
              </li>
              <li>
                <strong>Post-Dispatch Cancellations:</strong> Once an order has been handed over to
                our courier partner and shipped, it cannot be cancelled or intercepted in transit.
              </li>
              <li>
                <strong>Seller Cancellations:</strong> In rare situations such as unexpected stock
                unavailability, pin-code non-serviceability, or payment verification anomalies, we may
                cancel the order and initiate a 100% refund immediately.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#5A3859]" /> 2. Return &amp; Replacement Eligibility
            </h2>
            <p>
              Because our offerings are personal care and cosmetic formulations, opened, unsealed, or
              used bottles cannot be returned for hygiene and safety reasons. However, we offer hassle-free
              replacements or refunds in the following genuine situations:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Damaged or Leaked Product:</strong> Item arrived physically damaged or leaking
                in transit.
              </li>
              <li>
                <strong>Wrong or Missing Item:</strong> You received an incorrect product/variant or an
                item from your order was missing.
              </li>
              <li>
                <strong>Defective or Expired Product:</strong> Item delivered with a manufacturing defect
                or past its stated shelf life.
              </li>
              <li>
                <strong>48-Hour Reporting Window:</strong> Any claim must be raised within{' '}
                <strong>48 hours of delivery</strong> by emailing{' '}
                <a href="mailto:senseinindia2024@gmail.com" className="text-[#5A3859] font-medium hover:underline">
                  senseinindia2024@gmail.com
                </a>{' '}
                with your Order ID, clear photographs/unboxing video of the outer parcel, shipping label,
                and product condition.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#5A3859]" /> 3. Refund Processing &amp; Timelines
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Approval &amp; Initiation:</strong> Once your cancellation or return/damage claim
                is verified and approved (or once an eligible returned parcel is received and inspected),
                your refund is initiated within <strong>2 to 3 business days</strong>.
              </li>
              <li>
                <strong>Credit Timeline:</strong> Approved refunds are credited back to your{' '}
                <strong>original mode of payment</strong> within <strong>5 to 7 business days</strong>{' '}
                from initiation, depending on your bank or card issuer&apos;s settlement timeline.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#5A3859]" /> 4. Refund Method &amp; Failed Payments
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-neutral-600">
              <li>
                <strong>Prepaid Orders (UPI / Cards / NetBanking / Wallets):</strong> All orders are
                placed via prepaid online payment methods (Cash on Delivery is not offered). Approved
                refunds are processed automatically back to the original payment source used during
                checkout via our RBI-compliant payment gateway partners within{' '}
                <strong>5 to 7 business days</strong>.
              </li>
              <li>
                <strong>Failed or Duplicate Deductions:</strong> If an amount is debited from your
                account during an unsuccessful transaction, it is typically auto-reversed by your bank or
                payment gateway within <strong>5 to 7 business days</strong>. If it has not reflected after
                that window, write to us with your transaction reference ID.
              </li>
            </ul>
          </section>

          <section className="pt-6 border-t border-neutral-200">
            <h2 className="font-sans tracking-tight text-xl font-bold text-neutral-900 mb-4">
              5. Refund &amp; Cancellation Support Desk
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
