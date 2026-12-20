'use client';

import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';

export function ContactUsForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    const subjectText = orderId.trim()
      ? `Customer Inquiry (Order ${orderId.trim()}) — ${name.trim()}`
      : `Customer Inquiry — ${name.trim()}`;
    const bodyLines = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      phone.trim() ? `Phone: ${phone.trim()}` : null,
      orderId.trim() ? `Order ID: ${orderId.trim()}` : null,
      '',
      'Message:',
      message.trim(),
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    setSubmitted(true);
    const mailtoUrl = `mailto:senseinindia2024@gmail.com?subject=${encodeURIComponent(
      subjectText,
    )}&body=${encodeURIComponent(bodyLines)}`;
    window.location.href = mailtoUrl;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitted && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Your inquiry is ready in your email client.</p>
            <p className="mt-0.5 text-emerald-700">
              If your mail app did not open automatically, please email us directly at{' '}
              <a href="mailto:senseinindia2024@gmail.com" className="underline font-medium">
                senseinindia2024@gmail.com
              </a>{' '}
              or call{' '}
              <a href="tel:18008910710" className="underline font-medium">
                1800 891 0710
              </a>
              .
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#5A3859] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Email Address *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#5A3859] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Phone Number
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#5A3859] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-order" className="block text-xs font-semibold text-neutral-700 mb-1.5">
            Order ID (Optional)
          </label>
          <input
            id="contact-order"
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="e.g., ORD-1024"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#5A3859] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold text-neutral-700 mb-1.5">
          Message *
        </label>
        <textarea
          id="contact-message"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us how we can assist you with orders, products, shipping, or refunds..."
          className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#5A3859] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-lg bg-[#5A3859] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#492c48] transition cursor-pointer"
      >
        <Send className="w-3.5 h-3.5" /> Send Message
      </button>
    </form>
  );
}
