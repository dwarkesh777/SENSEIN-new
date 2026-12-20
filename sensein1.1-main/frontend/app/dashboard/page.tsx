'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Package, CreditCard, Heart, MapPin, Truck, Copy, Check } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { fetchUserOrders } from '@/lib/api';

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

export default function DashboardOverview() {
  const { user } = useAuthStore();
  const [latestOrder, setLatestOrder] = useState<any | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [copiedAwb, setCopiedAwb] = useState(false);

  useEffect(() => {
    async function loadLatest() {
      if (!user) {
        setLoadingOrder(false);
        return;
      }
      try {
        const orders = await fetchUserOrders(user.email || user.id);
        if (orders && orders.length > 0) {
          setLatestOrder(orders[0]);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingOrder(false);
      }
    }
    loadLatest();
  }, [user]);

  if (!user) return null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-charcoal tracking-tight">Overview</h1>
        <p className="text-sm text-charcoal-muted mt-1">Manage your account settings and track your orders.</p>
      </div>

      {/* Recent Order Summary from MongoDB Atlas */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-border shadow-sm flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between sm:justify-start gap-3 mb-4">
            <h3 className="font-sans font-bold text-lg text-charcoal">Latest Order</h3>
            {latestOrder && (
              <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-sm ${getOrderStatusBadgeClass(latestOrder.orderStatus)}`}>
                {formatOrderStatus(latestOrder.orderStatus)}
              </span>
            )}
          </div>

          {loadingOrder ? (
            <div className="space-y-2 animate-pulse py-2">
              <div className="h-4 bg-alabaster rounded w-1/2"></div>
              <div className="h-5 bg-alabaster rounded w-3/4"></div>
            </div>
          ) : latestOrder ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-charcoal-muted uppercase tracking-wider">
                Order #{latestOrder.orderNumber}
              </p>
              <p className="text-sm text-charcoal font-medium line-clamp-1">
                {latestOrder.items?.[0]?.name || 'Luxury Formulation'}
                {latestOrder.items?.length > 1 ? ` & ${latestOrder.items.length - 1} more item` : ''}
              </p>
              <p className="text-xs text-charcoal-subtle">
                Placed on{' '}
                {latestOrder.createdAt
                  ? new Date(latestOrder.createdAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recently'}{' '}
                • <strong className="text-plum">₹{(latestOrder.total || 0).toLocaleString('en-IN')}</strong>
              </p>
              {(() => {
                const latestAwb = resolveOrderAwb(latestOrder);
                return (
                  <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] text-charcoal-muted font-medium">
                      <Truck className="w-3.5 h-3.5 text-plum" /> Tracking ID:
                    </span>
                    {latestAwb ? (
                      <span className="inline-flex items-center gap-1.5">
                        <code className="font-mono text-xs font-bold text-charcoal bg-[#FAF7F5] px-2 py-0.5 rounded border border-border">
                          {latestAwb}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(latestAwb);
                            setCopiedAwb(true);
                            setTimeout(() => setCopiedAwb(false), 2000);
                          }}
                          className="p-1 text-charcoal-muted hover:text-plum transition cursor-pointer"
                          title="Copy Tracking ID"
                        >
                          {copiedAwb ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono text-charcoal-muted">
                        {formatOrderStatus(latestOrder.orderStatus) === 'Pending Confirmation'
                          ? 'Awaiting confirmation'
                          : 'Awaiting AWB generation'}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs text-charcoal-muted">No orders placed yet.</p>
              <p className="text-sm text-charcoal">Begin your luxury ritual experience today.</p>
            </div>
          )}
        </div>

        {(() => {
          const latestAwb = latestOrder ? resolveOrderAwb(latestOrder) : '';
          return (
            <Link
              href={
                latestOrder && latestAwb
                  ? `/dashboard/orders?track=${encodeURIComponent(latestOrder.orderNumber)}`
                  : latestOrder
                    ? '/dashboard/orders'
                    : '/shop'
              }
              className="inline-flex items-center justify-center w-full sm:w-auto sm:shrink-0 px-5 py-2.5 border border-[#5A3859] text-[#5A3859] hover:bg-[#5A3859] hover:text-white transition-colors text-xs font-bold uppercase tracking-widest rounded-sm"
            >
              {latestOrder
                ? latestAwb
                  ? 'Track Order'
                  : 'View Order'
                : 'Explore Formulations'}
            </Link>
          );
        })()}
      </div>

      {/* Quick Links Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-2">
        <Link href="/dashboard/orders" className="bg-white p-5 rounded-xl border border-border hover:border-plum/50 hover:shadow-md transition-all group">
          <div className="w-10 h-10 rounded-full bg-plum/5 flex items-center justify-center mb-3 group-hover:bg-plum/10 transition-colors">
            <Package className="w-5 h-5 text-plum" />
          </div>
          <h4 className="text-sm font-bold text-charcoal mb-1">Order History</h4>
          <p className="text-xs text-charcoal-muted line-clamp-2">View past orders and tracking.</p>
        </Link>

        <Link href="/dashboard/settings" className="bg-white p-5 rounded-xl border border-border hover:border-plum/50 hover:shadow-md transition-all group">
          <div className="w-10 h-10 rounded-full bg-plum/5 flex items-center justify-center mb-3 group-hover:bg-plum/10 transition-colors">
            <MapPin className="w-5 h-5 text-plum" />
          </div>
          <h4 className="text-sm font-bold text-charcoal mb-1">Addresses</h4>
          <p className="text-xs text-charcoal-muted line-clamp-2">Manage shipping destinations.</p>
        </Link>

        <Link href="/dashboard/settings" className="bg-white p-5 rounded-xl border border-border hover:border-plum/50 hover:shadow-md transition-all group">
          <div className="w-10 h-10 rounded-full bg-plum/5 flex items-center justify-center mb-3 group-hover:bg-plum/10 transition-colors">
            <CreditCard className="w-5 h-5 text-plum" />
          </div>
          <h4 className="text-sm font-bold text-charcoal mb-1">Payment Methods</h4>
          <p className="text-xs text-charcoal-muted line-clamp-2">Securely saved cards.</p>
        </Link>

        <Link href="/shop" className="bg-[#FAF7F5] p-5 rounded-xl border border-border hover:border-plum/50 hover:shadow-md transition-all group relative overflow-hidden">
          <div className="w-10 h-10 rounded-full bg-plum/10 flex items-center justify-center mb-3 group-hover:bg-plum/20 transition-colors relative z-10">
            <Heart className="w-5 h-5 text-plum" />
          </div>
          <h4 className="text-sm font-bold text-charcoal mb-1 relative z-10">Continue Shopping</h4>
          <p className="text-xs text-charcoal-muted line-clamp-2 relative z-10">Explore new collections.</p>
          <ArrowRight className="absolute bottom-5 right-5 w-5 h-5 text-plum opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
        </Link>
      </div>
    </div>
  );
}
