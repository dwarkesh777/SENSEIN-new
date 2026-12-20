'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Truck,
  CreditCard,
  CheckCircle,
  Tag,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  Lock,
  UserCheck,
  LogIn,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { useAuthStore } from '@/store/auth-store';
import {
  checkPincodeServiceability,
  createCashfreeOrder,
  verifyCashfreePayment,
  fetchProducts,
} from '@/lib/api';
import { sanitizeHref } from '@/lib/sanitize-url';

declare global {
  interface Window {
    Cashfree: any;
  }
}

function loadCashfreeScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.Cashfree === 'function') {
      return resolve(true);
    }
    const existing = document.getElementById('cashfree-checkout-script') as HTMLScriptElement | null;
    if (existing) {
      if (typeof window.Cashfree === 'function') return resolve(true);
      existing.remove();
    }
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 10000);
    const script = document.createElement('script');
    script.id = 'cashfree-checkout-script';
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      finish(typeof window.Cashfree === 'function');
    };
    script.onerror = () => {
      clearTimeout(timer);
      finish(false);
    };
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, openAuthModal, logout } = useAuthStore();
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const {
    items,
    getSubtotal,
    getTotalDiscount,
    getShippingFee,
    getFinalTotal,
    getMilestones,
    couponCode,
    applyCoupon,
    applyCouponAsync,
    removeCoupon,
    couponError,
    clearCart,
    syncCartStock,
    removeItem,
    setItemExactQuantity,
  } = useCartStore();

  useEffect(() => {
    fetchProducts()
      .then(({ products }) => {
        if (Array.isArray(products)) syncCartStock(products);
      })
      .catch(() => undefined);
  }, [syncCartStock]);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    landmark: '',
    pincode: '',
    city: '',
    state: '',
  });

  const [paymentMethod] = useState<'cashfree'>('cashfree');
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [verifyingReturn, setVerifyingReturn] = useState(false);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<any | null>(null);
  const [copiedTrackingId, setCopiedTrackingId] = useState(false);
  const [inputCoupon, setInputCoupon] = useState('');
  const returnHandledRef = useRef(false);

  const subtotal = getSubtotal();
  const discount = getTotalDiscount();
  const shipping = getShippingFee();
  const finalTotal = getFinalTotal();
  const { milestones } = getMilestones();
  const unlockedGifts = milestones.filter((m) => m.unlocked).map((m) => m.reward);

  // Sync user info from auth store when logged in
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name || prev.name,
        email: user.email || prev.email,
      }));
      setAuthNotice(null);
    }
  }, [user]);

  // Handle redirect return from Cashfree checkout (mobile / in-app browser fallback)
  useEffect(() => {
    if (typeof window === 'undefined' || returnHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const cfOrderId = params.get('cf_order_id');
    if (!cfOrderId) return;

    returnHandledRef.current = true;
    setVerifyingReturn(true);

    (async () => {
      const readStoredDraft = () => {
        try {
          const s =
            sessionStorage.getItem('sensein_pending_cf_order') ||
            localStorage.getItem('sensein_pending_cf_order');
          return s ? JSON.parse(s) : null;
        } catch {
          return null;
        }
      };

      const clearStoredDraft = () => {
        try {
          sessionStorage.removeItem('sensein_pending_cf_order');
          localStorage.removeItem('sensein_pending_cf_order');
        } catch {
          // Ignore storage error
        }
      };

      try {
        const stored = readStoredDraft();
        const matchingDraft =
          stored && (!stored.orderId || stored.orderId === cfOrderId) ? stored : null;

        const verified = await verifyCashfreePayment({
          order_id: cfOrderId,
          orderDraft: matchingDraft || undefined,
        });

        const orderRecord = verified?.order;
        if (orderRecord) {
          clearStoredDraft();
          setOrderConfirmed(orderRecord);
          clearCart();
          window.history.replaceState({}, '', '/checkout');
        } else {
          setCheckoutError(
            `Payment verified (Cashfree Order: ${cfOrderId}), but confirmation details are still syncing. Please check My Orders.`,
          );
        }
      } catch (err: any) {
        console.error('Cashfree redirect verification error:', err);
        setCheckoutError(
          err?.message || 'Payment could not be verified yet. Refresh this page to retry verification.',
        );
      } finally {
        setVerifyingReturn(false);
      }
    })();
  }, [clearCart]);

  // Auto pincode check when length is 6
  useEffect(() => {
    if (/^\d{6}$/.test(formData.pincode)) {
      lookupPincode(formData.pincode);
    }
  }, [formData.pincode]);

  const lookupPincode = async (code: string) => {
    setPincodeLoading(true);
    try {
      const res = await checkPincodeServiceability(code);
      if (res && res.isServiceable === false) {
        setCheckoutError(`Delivery is currently unavailable for PIN code ${code}.`);
        return;
      }
      if (res?.city || res?.state) {
        setFormData((prev) => ({
          ...prev,
          ...(res.city ? { city: res.city.split('(')[0].trim() } : {}),
          ...(res.state ? { state: res.state } : {}),
        }));
      }
    } catch {
      // Keep existing city/state
    } finally {
      setPincodeLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (checkoutError) setCheckoutError(null);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePayButtonClick = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      e.stopPropagation();
      setAuthNotice('Authentication required: Please log in with your email to proceed with payment.');
      openAuthModal();
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!user) {
      setAuthNotice('Authentication required: Please log in with your email to proceed with checkout.');
      openAuthModal();
      return;
    }

    const cleanName = formData.name.trim();
    const cleanEmail = formData.email.trim();
    const cleanPhone = formData.phone.replace(/\D/g, '');
    const cleanAddress = formData.address.trim();
    const cleanLandmark = formData.landmark.trim();
    const cleanPincode = formData.pincode.trim();
    const cleanCity = formData.city.trim();
    const cleanState = formData.state.trim();

    if (cleanName.length < 2) {
      setCheckoutError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setCheckoutError('Please enter a valid email address for invoices and tracking.');
      return;
    }
    if (cleanPhone.length < 10) {
      setCheckoutError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanAddress.length < 5) {
      setCheckoutError('Please enter your complete street address, flat/house number, and area.');
      return;
    }
    if (!/^\d{6}$/.test(cleanPincode)) {
      setCheckoutError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (cleanCity.length < 2 || cleanState.length < 2) {
      setCheckoutError('Please enter your delivery City and State.');
      return;
    }

    setCheckoutError(null);
    setLoading(true);

    // Cashfree Online Payment Flow
    try {
      // 0. Live-verify stock before initializing Cashfree payment
      const latestCatalog = await fetchProducts().catch(() => null);
      if (latestCatalog?.products) {
        syncCartStock(latestCatalog.products);
        const currentBag = useCartStore.getState().items;
        const demandedById = currentBag.reduce<Record<string, number>>((acc, item) => {
          acc[item.id] = (acc[item.id] || 0) + item.quantity;
          return acc;
        }, {});
        for (const item of currentBag) {
          const liveMax = item.maxStock;
          const totalReq = demandedById[item.id] || item.quantity;
          if (typeof liveMax === 'number' && (liveMax <= 0 || totalReq > liveMax)) {
            setCheckoutError(
              liveMax <= 0
                ? `"${item.name}" is currently Out of Stock. Please remove it from your bag before paying.`
                : `Only ${liveMax} unit(s) of "${item.name}" available in stock (currently ${totalReq} in your bag). Please adjust your quantity.`,
            );
            setLoading(false);
            return;
          }
        }
      }

      // 1. Ensure Cashfree JS SDK v3 is loaded
      const scriptReady = await loadCashfreeScript();
      if (!scriptReady || typeof window === 'undefined' || typeof window.Cashfree !== 'function') {
        alert('Could not initialize Cashfree payment gateway. Please check your internet connection and try again.');
        setLoading(false);
        return;
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const returnUrl = origin.startsWith('https://')
        ? `${origin}/checkout?cf_order_id={order_id}`
        : undefined;

      const cleanCustomer = {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone.slice(-10),
        address: cleanAddress,
        ...(cleanLandmark ? { landmark: cleanLandmark } : {}),
        pincode: cleanPincode,
        city: cleanCity,
        state: cleanState,
        userId: user?.id,
      };

      const orderDraft = {
        userId: user?.id,
        customer: cleanCustomer,
        items,
        subtotal,
        discount,
        couponCode: couponCode || undefined,
        shippingFee: shipping,
        total: finalTotal,
        freeGifts: unlockedGifts,
      };

      // 2. Create Cashfree order & payment session + persist checkout draft in MongoDB
      const orderRes = await createCashfreeOrder({
        amount: finalTotal,
        currency: 'INR',
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: cleanPhone.slice(-10),
        customerId: user?.id,
        returnUrl,
        notes: {
          customerName: cleanName,
          email: cleanEmail,
          phone: cleanPhone.slice(-10),
          userId: user?.id,
          address: cleanAddress,
          city: cleanCity,
          state: cleanState,
          pincode: cleanPincode,
        },
        orderDraft,
      });

      if (!orderRes || !orderRes.paymentSessionId || !orderRes.orderId) {
        alert('Failed to initialize Cashfree payment session. Please try again.');
        setLoading(false);
        return;
      }

      const serializedDraft = JSON.stringify({
        orderId: orderRes.orderId,
        ...orderDraft,
      });
      const clearStoredDraft = () => {
        try {
          sessionStorage.removeItem('sensein_pending_cf_order');
          localStorage.removeItem('sensein_pending_cf_order');
        } catch {
          // Ignore storage error
        }
      };

      // Persist pending order details in both sessionStorage & localStorage for redirect fallback
      try {
        sessionStorage.setItem('sensein_pending_cf_order', serializedDraft);
        localStorage.setItem('sensein_pending_cf_order', serializedDraft);
      } catch {
        // Ignore storage quota issues
      }

      const finalizePaidCheckout = async (cfOrderIdToVerify: string) => {
        const verified = await verifyCashfreePayment({
          order_id: cfOrderIdToVerify,
          orderDraft,
        });
        const orderRecord = verified?.order;
        if (!orderRecord) {
          throw new Error(
            'Payment received, but order synchronization is still completing. Please refresh your Orders page shortly or contact support.',
          );
        }
        clearStoredDraft();
        setOrderConfirmed(orderRecord);
        clearCart();
      };

      // 3. Initialize & launch Cashfree Checkout modal
      const cfMode =
        (orderRes.environment || process.env.NEXT_PUBLIC_CASHFREE_ENV || 'production') === 'sandbox'
          ? 'sandbox'
          : 'production';
      const cashfree = window.Cashfree({ mode: cfMode });

      const result = await cashfree.checkout({
        paymentSessionId: orderRes.paymentSessionId,
        redirectTarget: '_modal',
      });

      if (result?.redirect) {
        // Browser will navigate via Cashfree redirect flow
        return;
      }

      if (result?.paymentDetails) {
        await finalizePaidCheckout(orderRes.orderId);
      } else if (result?.error?.code === 'payment_aborted') {
        // Explicit user cancellation / modal dismissal
        return;
      } else {
        try {
          await finalizePaidCheckout(orderRes.orderId);
        } catch {
          if (result?.error) {
            alert(result.error?.message || 'Payment could not be completed. Please try again.');
          }
        }
      }
    } catch (err: any) {
      setLoading(false);
      console.error('Cashfree checkout failed:', err);
      alert(err?.message || 'Unable to process Cashfree payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ORDER SUCCESS CONFIRMATION SCREEN
  if (orderConfirmed) {
    const isCod = (orderConfirmed.paymentMethod || '').toLowerCase() === 'cod';
    const trackingId =
      orderConfirmed.awbNumber || orderConfirmed.shipment?.awb || '';
    const courierTrackingUrl =
      orderConfirmed.trackingUrl ||
      (trackingId ? `https://www.delhivery.com/track/package/${trackingId}` : '');

    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-light flex items-center justify-center mx-auto mb-6 text-emerald">
          <CheckCircle className="w-10 h-10" />
        </div>
        <span className="text-xs uppercase tracking-widest text-plum font-bold block mb-1">
          {trackingId
            ? isCod
              ? 'Order Confirmed (Cash on Delivery)'
              : 'Payment Confirmed'
            : isCod
              ? 'Order Received • Pending Confirmation'
              : 'Payment Received • Pending Order Confirmation'}
        </span>
        <h1 className="font-sans text-3xl sm:text-4xl font-bold text-charcoal tracking-tight">
          Thank you for choosing SENSEIN
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-muted mt-2 max-w-md mx-auto">
          {trackingId
            ? isCod
              ? 'Your ritual formulations are scheduled for priority dispatch. Please keep cash or UPI ready upon delivery.'
              : 'Your ritual formulations are being prepared for priority dispatch.'
            : 'Your order has been sent to our team for confirmation. Once confirmed and dispatched, live tracking will appear in My Orders.'}
        </p>

        <div className="my-8 p-6 bg-white border border-border rounded-sm text-left space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-border">
            <div>
              <span className="text-[11px] text-charcoal-muted uppercase tracking-wider block">Order Reference</span>
              <strong className="font-mono text-base text-plum font-bold">{orderConfirmed.orderNumber}</strong>
            </div>
            <div className="sm:text-right">
              <span className="text-[11px] text-charcoal-muted uppercase tracking-wider block">
                {trackingId ? 'Tracking ID (AWB)' : 'Order Status'}
              </span>
              {trackingId ? (
                <div className="inline-flex items-center gap-2 mt-0.5">
                  <strong className="font-mono text-sm text-charcoal bg-[#FAF7F5] px-2.5 py-1 rounded border border-border">
                    {trackingId}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(trackingId);
                      setCopiedTrackingId(true);
                      setTimeout(() => setCopiedTrackingId(false), 2000);
                    }}
                    className="p-1.5 rounded border border-border hover:border-plum text-charcoal-muted hover:text-plum transition cursor-pointer"
                    title="Copy Tracking ID"
                  >
                    {copiedTrackingId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-xs mt-0.5">
                  Pending Confirmation
                </span>
              )}
            </div>
          </div>

          <div className="text-xs space-y-1">
            <div className="font-semibold text-charcoal">Delivery Address:</div>
            <p className="text-charcoal-muted">
              {orderConfirmed.customer?.name || 'Patron'}
              {orderConfirmed.customer?.address ? `, ${orderConfirmed.customer.address}` : ''}
              {orderConfirmed.customer?.city ? `, ${orderConfirmed.customer.city}` : ''}
              {orderConfirmed.customer?.pincode ? ` - ${orderConfirmed.customer.pincode}` : ''}
            </p>
            <p className="text-charcoal-muted">
              Contact: {orderConfirmed.customer?.phone || 'N/A'} • Carrier: {orderConfirmed.carrier || 'Delhivery Express Priority'}
            </p>
          </div>

          <div className="pt-2 border-t border-border flex justify-between items-baseline">
            <span className="text-xs font-semibold text-charcoal">
              {isCod ? 'Payable on Delivery' : 'Total Amount Paid'}
            </span>
            <span className="text-lg font-bold text-plum">₹{Number(orderConfirmed.total || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {trackingId ? (
            <>
              <Link
                href={`/dashboard/orders?track=${encodeURIComponent(orderConfirmed.orderNumber || '')}`}
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-plum hover:bg-plum-dark text-white text-xs uppercase tracking-widest font-semibold rounded-sm transition"
              >
                <Truck className="w-4 h-4" /> Track Order
              </Link>
              {courierTrackingUrl && (
                <a
                  href={sanitizeHref(courierTrackingUrl, '#')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-6 py-3.5 bg-white border border-plum text-plum hover:bg-plum/5 text-xs uppercase tracking-widest font-semibold rounded-sm transition"
                >
                  <span>Delhivery Live</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </>
          ) : (
            <Link
              href="/dashboard/orders"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-plum hover:bg-plum-dark text-white text-xs uppercase tracking-widest font-semibold rounded-sm transition"
            >
              View My Orders
            </Link>
          )}
          <Link
            href="/shop"
            className="inline-block px-7 py-3.5 bg-white border border-border hover:border-charcoal text-charcoal text-xs uppercase tracking-widest font-semibold rounded-sm transition"
          >
            Continue Exploring
          </Link>
        </div>
      </div>
    );
  }

  if (verifyingReturn) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 rounded-full border-4 border-plum/20 border-t-plum animate-spin mx-auto mb-4" />
        <h2 className="font-sans text-2xl font-bold text-charcoal tracking-tight">Verifying Payment...</h2>
        <p className="text-xs text-charcoal-muted mt-2">
          Confirming your Cashfree payment status securely. Please wait a moment.
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-16 h-16 text-charcoal-muted mx-auto mb-4 opacity-40" />
        <h2 className="font-sans text-2xl font-bold text-charcoal tracking-tight">Your Bag is Empty</h2>
        <p className="text-xs text-charcoal-muted mt-2 mb-6">
          Add items to your bag before proceeding to luxury checkout.
        </p>
        <Link
          href="/shop"
          className="px-6 py-3 bg-plum text-white text-xs uppercase tracking-widest font-semibold rounded"
        >
          Explore Formulations
        </Link>
      </div>
    );
  }

  return (
    <>
      <Script id="cashfree-checkout-script" src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="afterInteractive" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-8">
          <span className="text-[11px] uppercase tracking-widest text-plum font-bold">Frictionless Checkout</span>
          <h1 className="font-sans text-3xl font-bold text-charcoal mt-1 tracking-tight">Delivery & Payment Details</h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* LEFT COLUMN: CONTACT, ADDRESS & PAYMENT SELECTION */}
          <div className="lg:col-span-7 space-y-8">
            {/* Step 1: Customer Contact */}
            <div className="bg-white p-6 rounded-sm border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-sans text-lg font-bold text-charcoal tracking-tight">
                  1. Customer Contact & Identification
                </h3>
                {user ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald bg-emerald/10 px-2.5 py-1 rounded-full">
                    <CheckCircle className="w-3.5 h-3.5" /> Authenticated Patron
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-plum hover:text-plum-dark underline"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Sign In with OTP
                  </button>
                )}
              </div>

              {/* Patron Authentication Banner */}
              {user ? (
                <div className="p-3 bg-emerald-light/40 border border-emerald/20 rounded-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-plum text-white text-xs font-sans font-bold flex items-center justify-center shadow-xs shrink-0">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-charcoal">
                        {user.name} <span className="font-normal text-charcoal-muted">({user.email})</span>
                      </p>
                      <p className="text-[11px] text-charcoal-muted">SENSEIN VIP Patron • Order tracking will be linked to your account</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="text-xs text-charcoal-muted hover:text-red-600 underline shrink-0"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="p-3.5 bg-plum/5 border border-plum/20 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-plum/10 text-plum flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-charcoal">Client Login Required Before Payment</p>
                      <p className="text-[11px] text-charcoal-muted">Sign in to authenticate your order, access VIP benefits, and pay securely.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="px-3.5 py-1.5 bg-plum hover:bg-plum-dark text-white text-xs font-bold uppercase tracking-wider rounded-sm transition shrink-0"
                  >
                    Log In Now
                  </button>
                </div>
              )}

              {checkoutError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-sm flex items-start gap-2 text-xs text-red-700 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{checkoutError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    Email for Dispatch Notifications & Invoices *
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Delivery Address with Pincode lookup */}
            <div className="bg-white p-6 rounded-sm border border-border space-y-4">
              <h3 className="font-sans text-lg font-bold text-charcoal border-b border-border pb-3 flex items-center justify-between tracking-tight">
                <span>2. Delivery Address (Pan-India)</span>
                {pincodeLoading && <span className="text-[10px] text-plum font-sans font-normal animate-pulse">Detecting Zone...</span>}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    Street Address / Flat / Building *
                  </label>
                  <input
                    type="text"
                    name="address"
                    required
                    placeholder="House / Flat No., Building, Street, Area"
                    value={formData.address}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    name="landmark"
                    placeholder="Near school, temple, circle"
                    value={formData.landmark}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    6-Digit Postal PIN Code *
                  </label>
                  <input
                    type="text"
                    name="pincode"
                    maxLength={6}
                    required
                    placeholder="e.g. 380006"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    name="city"
                    required
                    placeholder="City / District"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    name="state"
                    required
                    placeholder="State"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 bg-[#FAF7F5] border border-border rounded-sm focus:outline-none focus:border-plum"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Payment Method Selection */}
            <div className="bg-white p-6 rounded-sm border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-sans text-lg font-bold text-charcoal tracking-tight">
                  3. Payment Method
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald/10 text-emerald border border-emerald/20">
                  DISPATCH READY
                </span>
              </div>

              <div className="space-y-3 text-xs">
                {/* Cashfree Secure Online Payment */}
                <div className="p-4 rounded border border-plum bg-plum/5 ring-1 ring-plum flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold mt-0.5 bg-plum text-white shadow-2xs">
                      ✓
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-charcoal block text-sm">
                          Cashfree Secure Online Payment (Prepaid)
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-plum/10 text-plum border border-plum/20">
                          PRIORITY AIR
                        </span>
                      </div>
                      <span className="text-[11px] text-charcoal-muted block mt-0.5">
                        Instant priority dispatch via Delhivery Express Air
                      </span>
                      <div className="flex flex-wrap gap-2 mt-2 text-[10px] text-charcoal-subtle font-medium">
                        <span className="px-2 py-0.5 bg-white border border-border rounded">UPI (GPay / PhonePe / Paytm)</span>
                        <span className="px-2 py-0.5 bg-white border border-border rounded">Credit / Debit Cards</span>
                        <span className="px-2 py-0.5 bg-white border border-border rounded">NetBanking</span>
                        <span className="px-2 py-0.5 bg-white border border-border rounded">Cred</span>
                      </div>
                    </div>
                  </div>
                  <CreditCard className="w-6 h-6 shrink-0 text-plum" />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: STICKY ORDER SUMMARY */}
          <div className="lg:col-span-5 sticky top-24 space-y-6">
            <div className="bg-white p-6 rounded-sm border border-border space-y-6 shadow-xs">
              <h3 className="font-sans text-lg font-bold text-charcoal border-b border-border pb-3 tracking-tight">
                Order Summary ({items.length} Items)
              </h3>

              {/* Items preview */}
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {items.map((item) => {
                  const totalForProd = items
                    .filter((i) => i.id === item.id)
                    .reduce((s, i) => s + i.quantity, 0);
                  const maxAllowed = item.maxStock;
                  const itemOos = typeof maxAllowed === 'number' && maxAllowed <= 0;
                  const itemOver = typeof maxAllowed === 'number' && maxAllowed > 0 && totalForProd > maxAllowed;

                  return (
                  <div key={`${item.id}-${item.size}`} className="flex items-center gap-3 text-xs">
                    <img
                      src={item.image}
                      alt={item.name}
                      className={`w-12 h-12 object-contain bg-alabaster rounded p-1 border border-border ${itemOos ? 'opacity-50 grayscale' : ''}`}
                    />
                    <div className="flex-1 min-w-0">
                      <h5 className="font-sans font-semibold text-charcoal truncate tracking-tight">{item.name}</h5>
                      <span className="text-charcoal-muted text-[11px]">
                        Qty: {item.quantity} • {item.size}
                      </span>
                      {(itemOos || itemOver) && (
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] font-semibold text-red-600">
                          <span>{itemOos ? 'Out of Stock' : `Only ${maxAllowed} available`}</span>
                          <button
                            type="button"
                            onClick={() =>
                              itemOos
                                ? removeItem(item.id, item.size)
                                : setItemExactQuantity(item.id, maxAllowed!, item.size)
                            }
                            className="underline uppercase cursor-pointer"
                          >
                            {itemOos ? 'Remove' : `Adjust to ${maxAllowed}`}
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="font-bold text-charcoal">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                  );
                })}
              </div>

              {/* Free Gifts Banner */}
              {unlockedGifts.length > 0 && (
                <div className="p-3 bg-emerald-light/40 border border-emerald/20 rounded text-xs text-emerald space-y-1">
                  <span className="font-bold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Unlocked Tier Gifts:
                  </span>
                  {unlockedGifts.map((gift, i) => (
                    <div key={i} className="text-[11px] text-emerald-accent">
                      ✓ {gift}
                    </div>
                  ))}
                </div>
              )}

              {/* Coupon Field */}
              <div>
                {couponCode ? (
                  <div className="flex items-center justify-between bg-emerald-light/40 border border-emerald/30 p-2.5 rounded text-xs">
                    <span className="text-emerald font-semibold flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5" /> Code: {couponCode} (-₹{discount})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-charcoal-muted hover:text-red-600 underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={inputCoupon}
                        onChange={(e) => setInputCoupon(e.target.value)}
                        placeholder="Coupon (e.g. LUXE10)"
                        className="flex-1 px-3 py-2 bg-[#FAF7F5] border border-border text-xs rounded uppercase tracking-wider"
                      />
                      <button
                        type="button"
                        onClick={() => applyCouponAsync(inputCoupon)}
                        className="px-4 py-2 bg-charcoal hover:bg-plum text-white text-xs font-semibold uppercase tracking-wider rounded"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] text-red-600 mt-1.5">{couponError}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Financial Breakdown */}
              <div className="space-y-2 text-xs pt-3 border-t border-border">
                <div className="flex justify-between text-charcoal">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald font-medium">
                    <span>Discount Privilege</span>
                    <span>-₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-charcoal">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? <strong className="text-emerald">FREE</strong> : `₹${shipping}`}</span>
                </div>

                <div className="pt-3 border-t border-border flex justify-between items-baseline">
                  <span className="font-sans text-lg font-bold text-charcoal tracking-tight">Total Amount</span>
                  <span className="text-2xl font-bold text-plum">
                    ₹{finalTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Authentication Status / Requirement Notice */}
              {!user ? (
                <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-sm text-xs text-amber-950 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span className="font-medium text-[11px]">Account login required before payment</span>
                  </div>
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="font-bold text-plum hover:underline text-[11px] uppercase tracking-wider shrink-0"
                  >
                    Log In
                  </button>
                </div>
              ) : (
                <div className="p-2.5 bg-emerald/5 border border-emerald/20 rounded-sm flex items-center justify-between text-xs text-charcoal">
                  <div className="flex items-center gap-2 truncate">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald shrink-0" />
                    <span className="truncate text-[11px]">Paying as <strong>{user.name}</strong></span>
                  </div>
                  <span className="text-[10px] text-emerald bg-emerald/10 font-semibold px-2 py-0.5 rounded-full shrink-0">
                    VIP Patron
                  </span>
                </div>
              )}

              {authNotice && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{authNotice}</span>
                </div>
              )}

              {/* Submit CTA */}
              {items.some((item) => {
                const maxAllowed = item.maxStock;
                const totalForProd = items
                  .filter((i) => i.id === item.id)
                  .reduce((s, i) => s + i.quantity, 0);
                return typeof maxAllowed === 'number' && (maxAllowed <= 0 || totalForProd > maxAllowed);
              }) && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-700 font-medium">
                  One or more items in your bag are Out of Stock or exceed available units. Please adjust or remove them to continue.
                </div>
              )}

              <button
                type="submit"
                onClick={handlePayButtonClick}
                disabled={
                  loading ||
                  items.some((item) => {
                    const maxAllowed = item.maxStock;
                    const totalForProd = items
                      .filter((i) => i.id === item.id)
                      .reduce((s, i) => s + i.quantity, 0);
                    return typeof maxAllowed === 'number' && (maxAllowed <= 0 || totalForProd > maxAllowed);
                  })
                }
                className="w-full py-4 bg-plum hover:bg-plum-dark text-white text-xs font-bold uppercase tracking-[0.18em] rounded-sm transition shadow flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading
                  ? 'Processing Order...'
                  : !user
                  ? 'Log In & Pay with Cashfree'
                  : `Pay with Cashfree • ₹${finalTotal.toLocaleString('en-IN')}`}
                {!user ? <Lock className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-charcoal-muted">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald" />
                <span>Encrypted 256-Bit SSL • Authorized Cashfree Gateway</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
