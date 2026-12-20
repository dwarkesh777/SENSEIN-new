'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Package, ExternalLink, Truck, CheckCircle2, Copy, Check, X, Loader2, MapPin, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { fetchUserOrders, fetchOrderShipmentApi } from '@/lib/api';
import { sanitizeHref } from '@/lib/sanitize-url';

const resolveOrderAwb = (order: any): string => {
  const awb = (order?.awbNumber || order?.shipment?.awb || '').toString().trim();
  if (!awb || awb === 'BD-PENDING' || awb.startsWith('PENDING')) return '';
  return awb;
};

const formatOrderStatus = (raw?: string): string => {
  const s = (raw || 'PENDING_CONFIRMATION').toString().trim().toUpperCase().replace(/\s+/g, '_');
  if (s === 'PENDING_CONFIRMATION' || s === 'PENDING') return 'Pending Confirmation';
  if (s === 'CONFIRMED') return 'Confirmed';
  if (s === 'SHIPPED' || s === 'DISPATCHED') return 'Shipped';
  if (s === 'DELIVERED') return 'Delivered';
  if (s === 'CANCELLED' || s === 'CANCELED') return 'Cancelled';
  return raw || 'Pending Confirmation';
};

const getOrderStatusBadgeClass = (raw?: string): string => {
  const label = formatOrderStatus(raw);
  if (label === 'Delivered') return 'bg-emerald-light text-emerald-accent';
  if (label === 'Shipped') return 'bg-blue-50 text-blue-700';
  if (label === 'Cancelled') return 'bg-red-50 text-red-700';
  if (label === 'Confirmed') return 'bg-plum/10 text-plum';
  return 'bg-amber-50 text-amber-800 border border-amber-200';
};

const formatScanTime = (value?: string): string => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const dedupeTrackingEvents = (events: any[] = []) => {
  const seen = new Set<string>();
  return events.filter((ev) => {
    const status = String(ev?.status || '').trim().toLowerCase();
    const location = String(ev?.location || '').trim().toLowerCase();
    const formattedTime = formatScanTime(ev?.timestamp || ev?.time).trim().toLowerCase();
    const key = `${status}|${location}|${formattedTime}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export default function OrdersPage() {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [selectedTracking, setSelectedTracking] = useState<any | null>(null);
  const [trackingData, setTrackingData] = useState<any | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [copiedAWB, setCopiedAWB] = useState<string | null>(null);
  const autoTrackOpenedRef = useRef(false);

  const loadOrders = useCallback(async (silent = false) => {
    if (!user) {
      setLoading(false);
      return;
    }
    if (!silent) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const userIdentifier = user.email || user.id;
      const data = await fetchUserOrders(userIdentifier);
      setOrders(data || []);
      setLoadError(null);
    } catch (err: any) {
      console.error('Failed to load user orders:', err);
      if (!silent) {
        setLoadError(err?.message || 'Unable to load your order history right now.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders(false);
  }, [loadOrders]);

  useEffect(() => {
    if (typeof window === 'undefined' || !user) return;
    const handleFocusRefresh = () => {
      if (document.visibilityState === 'visible') {
        loadOrders(true);
      }
    };
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadOrders(true);
    }, 30000);
    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleFocusRefresh);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleFocusRefresh);
    };
  }, [user, loadOrders]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAWB(text);
    setTimeout(() => setCopiedAWB(null), 2000);
  };

  const handleOpenTracking = useCallback(async (order: any) => {
    setSelectedTracking(order);
    setTrackingLoading(true);
    setTrackingData(null);
    try {
      const ship = await fetchOrderShipmentApi(order.orderNumber || order.id);
      if (ship) {
        setTrackingData(ship);
        if (ship.awb) {
          const syncedFields = {
            awbNumber: ship.awb,
            trackingUrl:
              ship.trackingUrl || `https://www.delhivery.com/track/package/${ship.awb}`,
            carrier: ship.courier || order.carrier || 'Delhivery Express Priority',
            shipment: {
              ...(order.shipment || {}),
              awb: ship.awb,
              status: ship.status,
              currentLocation: ship.currentLocation,
              estimatedDelivery: ship.estimatedDelivery,
              trackingUrl: ship.trackingUrl,
              events: ship.events || [],
            },
          };
          setSelectedTracking((prev: any) =>
            prev ? { ...prev, ...syncedFields } : prev,
          );
          setOrders((prev) =>
            prev.map((o) =>
              o.orderNumber === order.orderNumber || o.id === order.id
                ? { ...o, ...syncedFields }
                : o,
            ),
          );
        }
      }
    } catch (e) {
      console.warn('Tracking fetch error:', e);
    } finally {
      setTrackingLoading(false);
    }
  }, []);

  // Auto-open tracking modal if navigated with ?track=ORDER_NUMBER
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      loading ||
      autoTrackOpenedRef.current ||
      orders.length === 0
    ) {
      return;
    }
    const trackOrderNumber = new URLSearchParams(window.location.search).get('track');
    if (!trackOrderNumber) return;

    const matched = orders.find(
      (o) =>
        o.orderNumber === trackOrderNumber ||
        o.id === trackOrderNumber ||
        resolveOrderAwb(o) === trackOrderNumber,
    );
    if (matched) {
      autoTrackOpenedRef.current = true;
      if (resolveOrderAwb(matched)) {
        handleOpenTracking(matched);
      }
      window.history.replaceState({}, '', '/dashboard/orders');
    }
  }, [loading, orders, handleOpenTracking]);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal tracking-tight">Order History</h1>
          <p className="text-sm text-charcoal-muted mt-1">
            Live orders synchronized directly from SENSEIN secure database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadOrders(false)}
          disabled={loading}
          className="self-start sm:self-auto px-3.5 py-2 bg-white hover:bg-[#FAF7F5] border border-border hover:border-plum text-charcoal text-xs font-semibold rounded-lg inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-plum ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Tracking</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white border border-border rounded-xl p-6 animate-pulse space-y-4 shadow-sm">
              <div className="h-6 bg-alabaster rounded w-1/3"></div>
              <div className="h-16 bg-alabaster rounded w-full"></div>
              <div className="h-10 bg-alabaster rounded w-1/4"></div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-4 shadow-xs">
          <p className="text-sm font-semibold text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={() => loadOrders(false)}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-plum hover:bg-plum-dark text-white text-xs uppercase tracking-widest font-bold rounded-sm transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-border rounded-xl p-8 sm:p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-full bg-plum/5 text-plum flex items-center justify-center mx-auto">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="font-sans font-bold text-xl text-charcoal">No Ritual Orders Yet</h3>
          <p className="text-xs sm:text-sm text-charcoal-muted max-w-md mx-auto">
            Your sacred formulation journey awaits. Discover our bio-active botanical haircare and luxury skincare archives.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-block px-8 py-3 bg-plum hover:bg-plum-dark text-white text-xs uppercase tracking-widest font-bold rounded-sm transition shadow-xs"
            >
              Explore Formulations
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {orders.map((order) => {
            const orderAwb = resolveOrderAwb(order);
            const trackingPortalUrl =
              order.trackingUrl ||
              order.shipment?.trackingUrl ||
              (orderAwb ? `https://www.delhivery.com/track/package/${orderAwb}` : '');
            const dateStr = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Recent Order';

            return (
              <div
                key={order.id || order.orderNumber}
                className="bg-white border border-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                {/* Header Bar */}
                <div className="bg-[#FAF7F5] border-b border-border px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                    <div>
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-charcoal-muted">
                        Order Placed
                      </p>
                      <p className="text-sm font-semibold text-charcoal mt-0.5">{dateStr}</p>
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-charcoal-muted">
                        Total Amount
                      </p>
                      <p className="text-sm font-bold text-plum mt-0.5">
                        ₹{(order.total || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-charcoal-muted">
                        Payment Status
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border mt-0.5 ${
                          String(order.paymentStatus || '').toUpperCase() === 'FAILED'
                            ? 'text-red-700 bg-red-50 border-red-200'
                            : String(order.paymentStatus || '').toUpperCase() === 'PENDING'
                            ? 'text-amber-700 bg-amber-50 border-amber-200'
                            : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" /> {order.paymentStatus || 'PAID'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-charcoal-muted mb-0.5">
                        Order Reference
                      </p>
                      <p className="text-sm font-mono font-bold text-charcoal">{order.orderNumber}</p>
                    </div>
                    <button
                      onClick={() => setSelectedInvoice(order)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-plum hover:text-plum-hover transition-colors px-3 py-1.5 rounded bg-plum/5 hover:bg-plum/10"
                    >
                      Invoice <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-4 sm:p-6 space-y-4">
                  {/* Status Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${getOrderStatusBadgeClass(order.orderStatus)}`}>
                      <Package className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-wider">
                        {formatOrderStatus(order.orderStatus)}
                      </span>
                    </div>

                    {orderAwb ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
                        <span className="text-[11px] font-semibold uppercase tracking-wider">Tracking ID (AWB):</span>
                        <code className="font-mono bg-alabaster px-2.5 py-0.5 rounded border border-border text-charcoal font-bold">
                          {orderAwb}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(orderAwb)}
                          className="p-1 hover:text-plum transition cursor-pointer"
                          title="Copy Tracking ID"
                        >
                          {copiedAWB === orderAwb ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {trackingPortalUrl && (
                          <a
                            href={sanitizeHref(trackingPortalUrl, '#')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-plum hover:underline"
                          >
                            <span>Delhivery</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-charcoal-muted">
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[#FAF7F5] border border-border text-charcoal-subtle">
                          {formatOrderStatus(order.orderStatus) === 'Pending Confirmation'
                            ? 'Awaiting Admin Confirmation'
                            : formatOrderStatus(order.orderStatus) === 'Cancelled'
                              ? 'Order Cancelled'
                              : 'Confirmed • AWB Pending Dispatch'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Items list */}
                  <div className="space-y-4 pt-1">
                    {(order.items || []).map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-4">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#FAF7F5] rounded-md border border-border flex items-center justify-center flex-shrink-0 p-2 overflow-hidden">
                          <img
                            src={item.image || 'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/bxsjmi3kfmsq7jigqkfv.png'}
                            alt={item.name}
                            className="w-full h-full object-contain mix-blend-multiply"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm sm:text-base font-semibold text-charcoal truncate">
                            {item.name}
                          </h4>
                          <p className="text-xs text-charcoal-muted mt-1">
                            Qty: {item.quantity || 1} {item.size ? `• ${item.size}` : ''} • ₹
                            {(item.price || 0).toLocaleString('en-IN')}
                          </p>
                          {(order.cashfreePaymentId || order.razorpayPaymentId) && (
                            <p className="text-[10px] text-charcoal-subtle font-mono mt-0.5">
                              Payment ID: {order.cashfreePaymentId || order.razorpayPaymentId}
                            </p>
                          )}
                        </div>
                        <div className="text-right font-bold text-sm text-charcoal">
                          ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}

                    {/* Free gifts banner if present */}
                    {order.freeGifts && order.freeGifts.length > 0 && (
                      <div className="mt-2 p-3 bg-plum/5 rounded border border-plum/15 flex items-center gap-2.5 text-xs text-plum">
                        <span className="px-1.5 py-0.5 bg-plum text-white text-[10px] font-bold rounded uppercase">
                          Privilege Gift
                        </span>
                        <span>{order.freeGifts.join(' • ')}</span>
                      </div>
                    )}
                  </div>

                  {/* Delivery destination */}
                  {order.customer && (
                    <div className="text-xs text-charcoal-muted bg-[#FDFBF9] p-3 rounded border border-border space-y-0.5">
                      <strong className="text-charcoal font-semibold block">Delivery Address:</strong>
                      <p>
                        {[
                          order.customer.name,
                          order.customer.address,
                          [order.customer.city, order.customer.state].filter(Boolean).join(', '),
                          order.customer.pincode,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                      <p>
                        Carrier: {order.carrier || 'Delhivery Express Priority'}
                        {orderAwb ? ` • Tracking ID: ${orderAwb}` : ''}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-6 pt-4 border-t border-border flex flex-wrap gap-3 items-center">
                    {orderAwb ? (
                      <button
                        type="button"
                        onClick={() => handleOpenTracking(order)}
                        className="flex-1 sm:flex-none text-center px-6 py-2.5 bg-plum hover:bg-plum-hover text-white text-xs font-bold uppercase tracking-widest rounded-sm transition-colors shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Track Order</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-charcoal-muted italic">
                        {formatOrderStatus(order.orderStatus) === 'Cancelled'
                          ? 'Order was cancelled'
                          : 'Tracking will be enabled once the order is confirmed and AWB is generated.'}
                      </span>
                    )}
                    <Link
                      href="/shop"
                      className="flex-1 sm:flex-none text-center px-6 py-2.5 bg-white border border-charcoal text-charcoal hover:bg-[#FAF7F5] text-xs font-bold uppercase tracking-widest rounded-sm transition-colors"
                    >
                      Order Again
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TRACKING MODAL */}
      {selectedTracking && (() => {
        const modalAwb = trackingData?.awb || resolveOrderAwb(selectedTracking);
        const modalTrackingUrl =
          trackingData?.trackingUrl ||
          selectedTracking.trackingUrl ||
          selectedTracking.shipment?.trackingUrl ||
          (modalAwb ? `https://www.delhivery.com/track/package/${modalAwb}` : '');

        return (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-xl border border-border shadow-luxury overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border flex items-center justify-between bg-[#FAF7F5]">
              <div>
                <h3 className="font-sans font-bold text-lg text-charcoal">Airway Bill Tracking</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-xs text-charcoal-muted font-mono">
                    {modalAwb ? `Tracking ID: ${modalAwb}` : 'Pending Allocation'}
                  </p>
                  {modalAwb && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(modalAwb)}
                      className="p-0.5 text-charcoal-muted hover:text-plum transition cursor-pointer"
                      title="Copy Tracking ID"
                    >
                      {copiedAWB === modalAwb ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedTracking(null);
                  setTrackingData(null);
                }}
                className="p-1 text-charcoal-muted hover:text-charcoal transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 bg-plum/5 rounded-lg border border-plum/20 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-plum block">Carrier Logistics Partner</span>
                  <strong className="text-sm text-charcoal">Delhivery Express Priority</strong>
                </div>
                <Truck className="w-6 h-6 text-plum" />
              </div>

              {trackingLoading ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-charcoal-muted">
                  <Loader2 className="w-6 h-6 animate-spin text-plum" />
                  <p className="text-xs">Querying Delhivery logistics network...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="text-charcoal-muted">Shipment Status:</span>
                    <span className={`font-bold uppercase tracking-wider px-2.5 py-0.5 rounded ${getOrderStatusBadgeClass(trackingData?.status || selectedTracking.orderStatus)}`}>
                      {trackingData?.status || formatOrderStatus(selectedTracking.orderStatus)}
                    </span>
                  </div>

                  {trackingData?.currentLocation && (
                    <div className="flex items-center justify-between text-xs px-1">
                      <span className="text-charcoal-muted">Current Hub:</span>
                      <span className="font-semibold text-charcoal flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-plum" />
                        {trackingData.currentLocation}
                      </span>
                    </div>
                  )}

                  {trackingData?.estimatedDelivery && (
                    <div className="flex items-center justify-between text-xs px-1">
                      <span className="text-charcoal-muted">Estimated Delivery:</span>
                      <span className="font-semibold text-plum">{trackingData.estimatedDelivery}</span>
                    </div>
                  )}

                  {/* Real carrier scan milestones */}
                  <div className="pt-2 border-t border-border">
                    <p className="text-[10px] text-charcoal-muted uppercase font-bold tracking-wider mb-2">
                      Carrier Scans & Events
                    </p>
                    {(() => {
                      const trackingEvents = dedupeTrackingEvents(trackingData?.events || []);
                      return trackingEvents.length > 0 ? (
                      <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                        {trackingEvents.map((ev: any, idx: number) => (
                          <div key={idx} className="text-xs flex items-start gap-2.5 p-2.5 bg-[#FAF7F5] rounded-lg border border-border/60">
                            <CheckCircle2 className="w-3.5 h-3.5 text-plum flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <p className="font-semibold text-charcoal text-[11px]">{ev.status}</p>
                              <p className="text-[10px] text-charcoal-muted mt-0.5">
                                {formatScanTime(ev.timestamp || ev.time)} {ev.location ? `• ${ev.location}` : ''}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 bg-[#FAF7F5] rounded-lg border border-border text-xs text-charcoal-muted text-center">
                        <p className="font-medium text-charcoal">
                          {modalAwb
                            ? 'Shipment created. Tracking updates will appear after the first scan.'
                            : 'Shipment tracking is not available yet. We are preparing your order for dispatch.'}
                        </p>
                      </div>
                    );
                    })()}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-border flex items-center justify-between">
                {modalAwb && modalTrackingUrl ? (
                  <a
                    href={modalTrackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-plum hover:text-plum-hover font-semibold flex items-center gap-1.5"
                  >
                    <span>Open Delhivery Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-[11px] text-charcoal-muted">Manifest in preparation</span>
                )}
                <button
                  onClick={() => {
                    setSelectedTracking(null);
                    setTrackingData(null);
                  }}
                  className="px-5 py-2 bg-charcoal text-white text-xs uppercase tracking-widest font-semibold rounded-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* INVOICE MODAL */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-xl w-full rounded-xl border border-border shadow-luxury overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between bg-[#FAF7F5]">
              <div>
                <h3 className="font-serif font-bold text-xl text-plum">SENSEIN PROFESSIONAL</h3>
                <p className="text-[11px] text-charcoal-muted uppercase tracking-widest">Official Tax Invoice</p>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-1 text-charcoal-muted hover:text-charcoal transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-border">
                <div>
                  <span className="text-charcoal-muted text-[11px] block">Invoice No:</span>
                  <strong className="font-mono text-charcoal">{selectedInvoice.orderNumber}</strong>
                  <span className="text-charcoal-muted text-[11px] block mt-2">Order Date:</span>
                  <span className="text-charcoal">
                    {new Date(selectedInvoice.createdAt || Date.now()).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  {resolveOrderAwb(selectedInvoice) && (
                    <>
                      <span className="text-charcoal-muted text-[11px] block mt-2">Tracking ID (AWB):</span>
                      <strong className="font-mono text-charcoal">{resolveOrderAwb(selectedInvoice)}</strong>
                    </>
                  )}
                </div>
                <div>
                  <span className="text-charcoal-muted text-[11px] block">Billed To:</span>
                  <strong className="text-charcoal">{selectedInvoice.customer?.name}</strong>
                  <p className="text-charcoal-muted mt-0.5">{selectedInvoice.customer?.email}</p>
                  <p className="text-charcoal-muted">{selectedInvoice.customer?.phone}</p>
                </div>
              </div>

              {/* Items table */}
              <div className="space-y-3">
                <div className="flex justify-between font-bold text-charcoal-muted uppercase text-[10px] pb-1 border-b border-border">
                  <span>Item</span>
                  <span>Amount</span>
                </div>
                {(selectedInvoice.items || []).map((it: any, i: number) => (
                  <div key={i} className="flex justify-between items-center py-1">
                    <div>
                      <strong className="text-charcoal block">{it.name}</strong>
                      <span className="text-[11px] text-charcoal-muted">Qty: {it.quantity || 1} • {it.size || ''}</span>
                    </div>
                    <span className="font-bold text-charcoal">
                      ₹{((it.price || 0) * (it.quantity || 1)).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              {/* Financial summary */}
              <div className="pt-4 border-t border-border space-y-1.5 text-xs">
                <div className="flex justify-between text-charcoal-muted">
                  <span>Subtotal</span>
                  <span>₹{Number(selectedInvoice.subtotal ?? selectedInvoice.total ?? 0).toLocaleString('en-IN')}</span>
                </div>
                {Number(selectedInvoice.discount || 0) > 0 && (
                  <div className="flex justify-between text-emerald">
                    <span>Privilege Discount{selectedInvoice.couponCode ? ` (${selectedInvoice.couponCode})` : ''}</span>
                    <span>-₹{Number(selectedInvoice.discount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-charcoal-muted">
                  <span>Shipping & Handling</span>
                  <span>₹{Number(selectedInvoice.shippingFee || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold text-charcoal text-sm pt-2 border-t border-border">
                  <span>Total Paid (Cashfree)</span>
                  <span className="text-plum">₹{Number(selectedInvoice.total || 0).toLocaleString('en-IN')}</span>
                </div>
                {(selectedInvoice.cashfreePaymentId || selectedInvoice.razorpayPaymentId) && (
                  <p className="text-[11px] text-charcoal-subtle font-mono pt-1">
                    Payment Ref: {selectedInvoice.cashfreePaymentId || selectedInvoice.razorpayPaymentId}
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-border flex justify-end gap-3">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 border border-charcoal text-charcoal text-xs uppercase tracking-wider font-semibold rounded-sm hover:bg-[#FAF7F5] transition"
                >
                  Print Invoice
                </button>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="px-5 py-2 bg-plum text-white text-xs uppercase tracking-widest font-semibold rounded-sm hover:bg-plum-dark transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
