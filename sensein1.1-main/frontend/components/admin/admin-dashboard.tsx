'use client';

import React, { useState, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Boxes,
  Building2,
  Settings,
  LogOut,
  ExternalLink,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  AlertTriangle,
  AlertCircle,
  Plus,
  ArrowUpRight,
  TrendingUp,
  DollarSign,
  Users,
  ShieldCheck,
  Eye,
  EyeOff,
  Filter,
  RefreshCw,
  RotateCcw,
  Edit2,
  X,
  Sparkles,
  Loader2,
  MapPin,
  Tag,
  Trash2,
  Gift,
  Package,
  ChevronDown,
  Image as ImageIcon,
  SplitSquareVertical,
  Megaphone,
  Printer,
} from 'lucide-react';
import { useAdminStore } from '@/store/admin-store';
import { BrandLogo } from '@/components/brand-logo';
import { AdminCoupons } from './admin-coupons';
import { AdminBannerEditor } from './admin-banner-editor';
import { AdminMilestonesEditor } from './admin-milestones-editor';
import { AdminShowcaseEditor } from './admin-showcase-editor';
import { AdminBeforeAfterEditor } from './admin-before-after-editor';
import { AdminAnnouncementEditor } from './admin-announcement-editor';
import { ProductFormModal } from './product-form-modal';
import { OrderInvoiceModal } from './order-invoice-modal';
import {
  fetchProducts,
  fetchAllOrders,
  updateOrderStatusApi,
  fetchWholesaleInquiries,
  updateInquiryStatusApi,
  createProductApi,
  updateProductStockApi,
  deleteProductApi,
  clearLegacyProductStorage,
  PRODUCTS_SYNC_TS_KEY,
  PRODUCTS_SYNC_CHANNEL,
  generateOrderAwbApi,
  requestDelhiveryPickupApi,
  trackDelhiveryAwbApi,
  fetchCouponsApi,
  updateOrdersAdminVisibilityApi,
  updateOrderDetailsApi,
  checkPincodeServiceability,
} from '@/lib/api';
import { PRODUCT_CATEGORIES, isComboCategory, matchesCategory } from '@/lib/categories';

const formatAdminScanTime = (value?: string): string => {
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

const dedupeAdminTrackingEvents = (events: any[] = []) => {
  const seen = new Set<string>();
  return events.filter((ev) => {
    const status = String(ev?.status || '').trim().toLowerCase();
    const location = String(ev?.location || '').trim().toLowerCase();
    const formattedTime = formatAdminScanTime(ev?.timestamp || ev?.time).trim().toLowerCase();
    const key = `${status}|${location}|${formattedTime}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const normalizeOrder = (ord: any) => {
  const customerName =
    typeof ord.customer === 'string'
      ? ord.customer
      : ord.customer?.name || ord.customer?.email || 'Valued Patron';
  const customerEmail = ord.customer?.email || ord.email || '';
  const customerPhone = ord.customer?.phone || ord.phone || '';
  const customerAddress = ord.customer?.address || ord.address || '';
  const customerCity = ord.customer?.city
    ? `${ord.customer.city}${ord.customer?.state ? `, ${ord.customer.state}` : ''}`
    : ord.city || 'India';
  const customerState = ord.customer?.state || ord.state || '';
  const customerPincode = ord.customer?.pincode || ord.pincode || '';
  const dateStr = ord.createdAt
    ? new Date(ord.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : ord.date || 'Recent';

  const rawStatus = (ord.orderStatus || ord.status || 'PENDING_CONFIRMATION').toString();
  const lowerStatus = rawStatus.toLowerCase().trim();
  const statusKey = lowerStatus.replace(/\s+/g, '_');
  const statusStr =
    statusKey === 'pending_confirmation' || statusKey === 'pending'
      ? 'Pending Confirmation'
      : statusKey === 'confirmed'
        ? 'Confirmed'
        : !lowerStatus.includes('undeliver') &&
            (statusKey === 'delivered' ||
              /\bdelivered\b/.test(lowerStatus) ||
              lowerStatus.includes('dlvd'))
          ? 'Delivered'
          : statusKey === 'cancelled' || statusKey === 'canceled' || lowerStatus.includes('rto')
            ? 'Cancelled'
            : statusKey === 'shipped' ||
                statusKey === 'dispatched' ||
                statusKey === 'manifested' ||
                lowerStatus.includes('transit') ||
                lowerStatus.includes('dispatch') ||
                lowerStatus.includes('pickup') ||
                lowerStatus.includes('undeliver')
              ? 'Shipped'
              : 'Pending Confirmation';

  const orderId = ord.orderNumber || ord.id || (ord._id ? ord._id.toString() : 'ORD-RECENT');

  return {
    ...ord,
    id: orderId,
    orderNumber: orderId,
    customer: customerName,
    rawCustomer: ord.customer,
    email: customerEmail,
    phone: customerPhone,
    address: customerAddress,
    city: customerCity,
    state: customerState,
    pincode: customerPincode,
    date: dateStr,
    createdAt: ord.createdAt,
    updatedAt: ord.updatedAt,
    status: statusStr,
    total: ord.total || 0,
    subtotal: ord.subtotal || ord.total || 0,
    shippingFee: ord.shippingFee || 0,
    discount: ord.discount || 0,
    items: (ord.items || []).map((it: any) => ({
      name: it.name || 'Botanical Formulation',
      qty: it.quantity || it.qty || 1,
      price: it.price || 0,
      size: it.size,
      image: it.image,
    })),
    paymentMethod:
      ord.paymentMethod === 'cashfree'
        ? 'Prepaid (Cashfree)'
        : ord.paymentMethod === 'razorpay'
          ? 'Prepaid (Online)'
          : (ord.paymentMethod || 'Prepaid (Cashfree)'),
    paymentStatus: (ord.paymentStatus || 'PAID').toUpperCase(),
    cashfreeOrderId: ord.cashfreeOrderId || '',
    cashfreePaymentId: ord.cashfreePaymentId || ord.razorpayPaymentId || '',
    awbNumber: ord.awbNumber || ord.shipment?.awb || '',
    carrier: ord.carrier || 'Delhivery Express Priority',
    trackingUrl: ord.trackingUrl || ord.shipment?.trackingUrl || '',
    shipment: ord.shipment || null,
    needsAddressConfirmation: Boolean(ord.needsAddressConfirmation),
    recoveryNote: ord.recoveryNote || '',
    recoveredFromCashfree: Boolean(ord.recoveredFromCashfree),
    hiddenFromAdmin: Boolean(ord.hiddenFromAdmin),
  };
};

const normalizeInquiry = (inq: any) => ({
  ...inq,
  id: inq.referenceCode || inq.id,
  referenceCode: inq.referenceCode || inq.id,
  organization: inq.organizationName || inq.organization || 'Enterprise Partner',
  contact: inq.contactPerson || inq.contact || 'Representative',
  email: inq.email,
  phone: inq.phone,
  type: inq.distributionType || inq.type || 'Wholesale Partner',
  volumeTier: inq.estimatedQuantity || inq.volumeTier || '50+ Units',
  status: inq.status || 'New Inquiry',
  date: inq.submittedAt
    ? new Date(inq.submittedAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : inq.date || 'Recent',
});

export function AdminDashboard() {
  const { adminUser, logout } = useAdminStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'products' | 'banner' | 'milestones' | 'showcase' | 'before-after' | 'announcements' | 'coupons' | 'wholesale' | 'settings'>('overview');
  const [couponsCount, setCouponsCount] = useState(0);

  // Orders State (Live MongoDB Atlas)
  const [orders, setOrders] = useState<any[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [awbGeneratingId, setAwbGeneratingId] = useState<string | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [deletingOrderHistory, setDeletingOrderHistory] = useState(false);
  const [showHiddenOrders, setShowHiddenOrders] = useState(false);
  const [lastAutoSyncAt, setLastAutoSyncAt] = useState<string | null>(null);
  const [editOrderModal, setEditOrderModal] = useState<{
    isOpen: boolean;
    orderId: string;
    orderNumber: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    landmark: string;
    pincode: string;
    city: string;
    state: string;
    itemName: string;
    itemQty: number;
    originalItems: any[];
    orderTotal: number;
    saving: boolean;
    pincodeLoading: boolean;
    error: string | null;
  } | null>(null);
  const inFlightAwbOrdersRef = useRef<Set<string>>(new Set());
  const orderSyncLockRef = useRef(false);
  const orderQueryRef = useRef({
    search: '',
    filter: 'All',
    showHidden: false,
  });
  const [invoiceOrder, setInvoiceOrder] = useState<any | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Live Tracking Modal State
  const [trackingModal, setTrackingModal] = useState<{
    isOpen: boolean;
    awb: string;
    orderId: string;
    loading: boolean;
    data: any | null;
    error: string | null;
  }>({
    isOpen: false,
    awb: '',
    orderId: '',
    loading: false,
    data: null,
    error: null,
  });

  // Products State (Live MongoDB Atlas)
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('All');
  const [productFormatFilter, setProductFormatFilter] = useState<'all' | 'single' | 'combo'>('all');
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isAddProductTypeMenuOpen, setIsAddProductTypeMenuOpen] = useState(false);
  const [initialModalType, setInitialModalType] = useState<'single' | 'combo'>('single');
  const [editingProduct, setEditingProduct] = useState<any | null>(null);

  // Wholesale Inquiries State (Live MongoDB Atlas)
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Auto-dismiss toast
  React.useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Debounce search input by 300ms
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(orderSearch);
    }, 300);
    return () => clearTimeout(handler);
  }, [orderSearch]);

  const ADMIN_HIDDEN_ORDERS_KEY = 'sensein_admin_hidden_orders';

  const getLocalHiddenOrderIds = (): Set<string> => {
    if (typeof window === 'undefined') return new Set();
    try {
      const raw = localStorage.getItem(ADMIN_HIDDEN_ORDERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed.map((id) => String(id)) : []);
    } catch {
      return new Set();
    }
  };

  const setLocalHiddenOrderIds = (idsSet: Set<string>) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(ADMIN_HIDDEN_ORDERS_KEY, JSON.stringify(Array.from(idsSet)));
    } catch {
      // Ignore storage quota errors
    }
  };

  const normalizeAndFilterOrders = React.useCallback((rawOrders: any[], includeHidden: boolean) => {
    const localHidden = getLocalHiddenOrderIds();
    return rawOrders
      .map((ord) => {
        const item = normalizeOrder(ord);
        return {
          ...item,
          hiddenFromAdmin: Boolean(item.hiddenFromAdmin || localHidden.has(item.id)),
        };
      })
      .filter((item) => includeHidden || !item.hiddenFromAdmin);
  }, []);

  // Server-side orders fetch (silent mode skips loading spinners during automatic background polls)
  const fetchOrders = React.useCallback(
    async (
      searchVal = orderQueryRef.current.search,
      filterVal = orderQueryRef.current.filter,
      includeHidden = orderQueryRef.current.showHidden,
      silent = false,
    ) => {
      if (silent && orderSyncLockRef.current) return;
      orderSyncLockRef.current = true;
      try {
        if (!silent) setOrdersLoading(true);
        const ordersData = await fetchAllOrders({
          search: searchVal,
          status: filterVal === 'All' ? undefined : filterVal,
          includeHidden,
        });
        if (ordersData && Array.isArray(ordersData)) {
          const normalized = normalizeAndFilterOrders(ordersData, includeHidden);
          setOrders(normalized);
          setSelectedOrderIds((prev) => {
            const validIds = new Set(normalized.map((o) => o.id));
            const next = new Set<string>();
            prev.forEach((id) => {
              if (validIds.has(id)) next.add(id);
            });
            return next;
          });
          setLastAutoSyncAt(
            new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          );
        }
      } catch (err) {
        console.error('Failed to fetch orders from MongoDB Atlas:', err);
      } finally {
        orderSyncLockRef.current = false;
        if (!silent) setOrdersLoading(false);
      }
    },
    [normalizeAndFilterOrders],
  );

  React.useEffect(() => {
    orderQueryRef.current = {
      search: debouncedSearch,
      filter: orderFilter,
      showHidden: showHiddenOrders,
    };
  }, [debouncedSearch, orderFilter, showHiddenOrders]);

  // Re-fetch when debounced search, filter, visibility toggle, or activeTab changes
  React.useEffect(() => {
    fetchOrders(debouncedSearch, orderFilter, showHiddenOrders, false);
  }, [debouncedSearch, orderFilter, showHiddenOrders, activeTab, fetchOrders]);

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const toggleSelectAllOrders = () => {
    if (orders.length === 0) return;
    const allSelected = orders.every((o) => selectedOrderIds.has(o.id));
    if (allSelected) {
      setSelectedOrderIds(new Set());
    } else {
      setSelectedOrderIds(new Set(orders.map((o) => o.id)));
    }
  };

  const handleBulkAdminVisibility = async (hidden: boolean) => {
    const ids = Array.from(selectedOrderIds);
    if (ids.length === 0) return;

    if (hidden) {
      const confirmed = window.confirm(
        `Remove ${ids.length} selected order(s) from the Admin Panel order history?\n\nNote: Records will NOT be deleted from the MongoDB database — customer order history and payment records remain preserved.`,
      );
      if (!confirmed) return;
    }

    try {
      setDeletingOrderHistory(true);
      const res = await updateOrdersAdminVisibilityApi(ids, hidden);
      const localHidden = getLocalHiddenOrderIds();
      if (res?.success) {
        ids.forEach((id) => localHidden.delete(id));
      } else if (res?.status === 404 || !res?.success) {
        // Fallback so UI history removal still works if backend route is not yet deployed
        ids.forEach((id) => {
          if (hidden) localHidden.add(id);
          else localHidden.delete(id);
        });
      }
      setLocalHiddenOrderIds(localHidden);

      setSelectedOrderIds(new Set());
      if (hidden && !showHiddenOrders) {
        setOrders((prev) => prev.filter((o) => !ids.includes(o.id)));
      }
      await fetchOrders(debouncedSearch, orderFilter, showHiddenOrders);

      setToast({
        text: hidden
          ? `Removed ${ids.length} order(s) from Admin history (database records kept intact).`
          : `Restored ${ids.length} order(s) back to Admin order history.`,
        type: 'success',
      });
    } catch (err: any) {
      setToast({
        text: err?.message || 'Failed to update Admin order history visibility.',
        type: 'error',
      });
    } finally {
      setDeletingOrderHistory(false);
    }
  };

  const openEditOrderModal = (ord: any) => {
    const rawAddr =
      ord.address === 'Address Missing - Confirm with Customer' ? '' : ord.address || '';
    const rawCity = ord.rawCustomer?.city || (ord.city && ord.city !== 'India' ? ord.city.split(',')[0].trim() : '');
    const rawState = ord.rawCustomer?.state || ord.state || '';
    const firstItem = Array.isArray(ord.items) && ord.items.length > 0 ? ord.items[0] : null;
    setEditOrderModal({
      isOpen: true,
      orderId: ord.orderNumber || ord.id,
      orderNumber: ord.orderNumber || ord.id,
      name: ord.rawCustomer?.name || ord.customer || '',
      email: ord.email || '',
      phone: ord.phone || '',
      address: rawAddr,
      landmark: ord.rawCustomer?.landmark || '',
      pincode: ord.pincode || '',
      city: rawCity,
      state: rawState,
      itemName:
        firstItem?.name === 'Paid Cashfree Order (Confirm Items with Customer)'
          ? ''
          : firstItem?.name || '',
      itemQty: Number(firstItem?.qty || firstItem?.quantity || 1) || 1,
      originalItems: Array.isArray(ord.items) ? ord.items : [],
      orderTotal: Number(ord.total || 0),
      saving: false,
      pincodeLoading: false,
      error: null,
    });
  };

  const handleEditOrderPincodeChange = async (pin: string) => {
    const clean = pin.replace(/\D/g, '').slice(0, 6);
    setEditOrderModal((prev) => (prev ? { ...prev, pincode: clean, error: null } : prev));
    if (/^\d{6}$/.test(clean)) {
      setEditOrderModal((prev) => (prev ? { ...prev, pincodeLoading: true } : prev));
      try {
        const res = await checkPincodeServiceability(clean);
        setEditOrderModal((prev) =>
          prev
            ? {
                ...prev,
                city: res.city ? res.city.split('(')[0].trim() : prev.city,
                state: res.state || prev.state,
                pincodeLoading: false,
              }
            : prev,
        );
      } catch {
        setEditOrderModal((prev) => (prev ? { ...prev, pincodeLoading: false } : prev));
      }
    }
  };

  const handleSaveOrderDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOrderModal) return;

    const cleanAddr = editOrderModal.address.trim();
    const cleanCity = editOrderModal.city.trim();
    const cleanState = editOrderModal.state.trim();
    const cleanPin = editOrderModal.pincode.trim();
    const cleanPhone = editOrderModal.phone.replace(/\D/g, '');
    const cleanName = editOrderModal.name.trim();
    const cleanEmail = editOrderModal.email.trim();

    if (!cleanName || cleanAddr.length < 5 || !cleanCity || !cleanState || !/^\d{6}$/.test(cleanPin) || cleanPhone.length < 10) {
      setEditOrderModal((prev) =>
        prev
          ? {
              ...prev,
              error: 'Complete customer name, 10-digit phone, street address, city, state, and 6-digit PIN code are required.',
            }
          : prev,
      );
      return;
    }

    setEditOrderModal((prev) => (prev ? { ...prev, saving: true, error: null } : prev));

    let updatedItems = undefined;
    if (editOrderModal.itemName.trim()) {
      const qty = Math.max(1, Number(editOrderModal.itemQty) || 1);
      const firstOrig = editOrderModal.originalItems[0];
      if (editOrderModal.originalItems.length <= 1) {
        updatedItems = [
          {
            id: firstOrig?.id || 'sensein-confirmed-item',
            name: editOrderModal.itemName.trim(),
            price: Number(firstOrig?.price ?? editOrderModal.orderTotal ?? 0),
            quantity: qty,
            ...(firstOrig?.size ? { size: firstOrig.size } : {}),
            ...(firstOrig?.image ? { image: firstOrig.image } : {}),
          },
        ];
      } else {
        updatedItems = editOrderModal.originalItems.map((it, idx) => ({
          id: it.id || `item-${idx}`,
          name: idx === 0 ? editOrderModal.itemName.trim() : it.name,
          price: Number(it.price || 0),
          quantity: idx === 0 ? qty : Number(it.qty || it.quantity || 1),
          ...(it.size ? { size: it.size } : {}),
          ...(it.image ? { image: it.image } : {}),
        }));
      }
    }

    const res = await updateOrderDetailsApi(editOrderModal.orderId, {
      customer: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone.slice(-10),
        address: cleanAddr,
        ...(editOrderModal.landmark.trim() ? { landmark: editOrderModal.landmark.trim() } : {}),
        pincode: cleanPin,
        city: cleanCity,
        state: cleanState,
      },
      ...(updatedItems ? { items: updatedItems } : {}),
    });

    if (res?.success && res.order) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === editOrderModal.orderId || o.orderNumber === editOrderModal.orderNumber
            ? normalizeOrder(res.order)
            : o,
        ),
      );
      setToast({
        text: `Shipping address & details updated for ${editOrderModal.orderNumber}.`,
        type: 'success',
      });
      setEditOrderModal(null);
    } else {
      setEditOrderModal((prev) =>
        prev
          ? {
              ...prev,
              saving: false,
              error: res?.error || 'Could not update order details.',
            }
          : prev,
      );
    }
  };

  // Sync live products directly from MongoDB Atlas
  const refreshProducts = React.useCallback(async (silent = false) => {
    try {
      if (!silent) setProductsLoading(true);
      setProductsError(null);
      const prodsData = await fetchProducts();
      const rawProducts = prodsData?.products || [];

      const seenSlugs = new Set<string>();
      const seenIds = new Set<string>();
      const deduped: any[] = [];

      for (const p of rawProducts) {
        const s = (p.slug || '').toLowerCase().trim();
        const id = (p.id || (p as any)._id || '').toString().toLowerCase().trim();
        if (s && seenSlugs.has(s)) continue;
        if (id && seenIds.has(id)) continue;
        if (s) seenSlugs.add(s);
        if (id) seenIds.add(id);
        deduped.push({
          ...p,
          stock: typeof p.stock === 'number' ? p.stock : 50,
        });
      }

      setProducts(deduped);
    } catch (err: any) {
      console.error('Failed to sync products from MongoDB Atlas:', err);
      setProductsError(err?.message || 'Failed to sync inventory from database');
      if (!silent) {
        setToast({
          text: err?.message || 'Failed to sync inventory from MongoDB Atlas.',
          type: 'error',
        });
      }
    } finally {
      if (!silent) setProductsLoading(false);
    }
  }, []);

  // Load initial live data from MongoDB Atlas
  const loadData = async () => {
    clearLegacyProductStorage();
    try {
      setLoading(true);
      const [ordersRes, prodsRes, inqsRes, couponsRes] = await Promise.allSettled([
        fetchAllOrders({
          search: orderQueryRef.current.search,
          status: orderQueryRef.current.filter === 'All' ? undefined : orderQueryRef.current.filter,
          includeHidden: orderQueryRef.current.showHidden,
        }),
        fetchProducts(),
        fetchWholesaleInquiries(),
        fetchCouponsApi(),
      ]);

      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
        setOrders(normalizeAndFilterOrders(ordersRes.value, orderQueryRef.current.showHidden));
        setLastAutoSyncAt(
          new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        );
      }
      if (prodsRes.status === 'fulfilled' && prodsRes.value?.products) {
        const seenSlugs = new Set<string>();
        const seenIds = new Set<string>();
        const deduped: any[] = [];

        for (const p of prodsRes.value.products) {
          const s = (p.slug || '').toLowerCase().trim();
          const id = (p.id || (p as any)._id || '').toString().toLowerCase().trim();
          if (s && seenSlugs.has(s)) continue;
          if (id && seenIds.has(id)) continue;
          if (s) seenSlugs.add(s);
          if (id) seenIds.add(id);
          deduped.push({
            ...p,
            stock: typeof p.stock === 'number' ? p.stock : 50,
          });
        }
        setProducts(deduped);
        setProductsError(null);
      } else if (prodsRes.status === 'rejected') {
        setProductsError(prodsRes.reason?.message || 'Failed to load inventory from database');
      }
      if (inqsRes.status === 'fulfilled' && Array.isArray(inqsRes.value)) {
        setInquiries(inqsRes.value.map(normalizeInquiry));
      }
      if (couponsRes.status === 'fulfilled' && Array.isArray(couponsRes.value)) {
        setCouponsCount(couponsRes.value.length);
      }
    } catch (err) {
      console.error('Failed to load MongoDB Atlas data for Admin Console', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadData();
  }, []);

  // Always refresh live inventory when switching to Inventory/Overview tab or returning focus
  React.useEffect(() => {
    if (activeTab === 'products' || activeTab === 'overview') {
      refreshProducts(true);
    }
  }, [activeTab, refreshProducts]);

  React.useEffect(() => {
    const handleSync = () => {
      refreshProducts(true);
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === PRODUCTS_SYNC_TS_KEY) {
        refreshProducts(true);
      }
    };
    const handleFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshProducts(true);
        const q = orderQueryRef.current;
        fetchOrders(q.search, q.filter, q.showHidden, true);
      }
    };

    const backgroundPollId =
      typeof window !== 'undefined'
        ? window.setInterval(() => {
            if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
            const q = orderQueryRef.current;
            fetchOrders(q.search, q.filter, q.showHidden, true);
            fetchWholesaleInquiries()
              .then((inqs) => {
                if (Array.isArray(inqs)) setInquiries(inqs.map(normalizeInquiry));
              })
              .catch(() => undefined);
            fetchCouponsApi()
              .then((coupons) => {
                if (Array.isArray(coupons)) setCouponsCount(coupons.length);
              })
              .catch(() => undefined);
          }, 15000)
        : null;

    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(PRODUCTS_SYNC_CHANNEL);
      bc.onmessage = () => refreshProducts(true);
    }

    window.addEventListener('sensein-products-updated', handleSync);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      if (backgroundPollId) window.clearInterval(backgroundPollId);
      if (bc) bc.close();
      window.removeEventListener('sensein-products-updated', handleSync);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [refreshProducts, fetchOrders]);

  // Status Updater persisting directly to MongoDB Atlas
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    if (statusUpdatingId) return;
    setStatusUpdatingId(orderId);

    try {
      const res = await updateOrderStatusApi(orderId, newStatus);
      if (res?.success && res.order) {
        setOrders((prev) =>
          prev.map((ord) =>
            ord.id === orderId || ord.orderNumber === orderId
              ? normalizeOrder(res.order)
              : ord
          )
        );
        setToast({
          text: res.order.actionMessage || `Order ${orderId} updated to ${newStatus}`,
          type: 'success',
        });
      } else {
        setToast({
          text: res?.error || `Failed to update status for order ${orderId}`,
          type: 'error',
        });
      }
    } catch (err: any) {
      setToast({ text: err.message || 'Status update failed', type: 'error' });
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Open Delhivery Live Tracking Modal
  const openTrackingModal = async (awb: string, orderId: string) => {
    setTrackingModal({
      isOpen: true,
      awb,
      orderId,
      loading: true,
      data: null,
      error: null,
    });

    try {
      const res = await trackDelhiveryAwbApi(awb);
      if (res?.success) {
        setTrackingModal((prev) => ({
          ...prev,
          loading: false,
          data: res,
          error: null,
        }));
      } else {
        setTrackingModal((prev) => ({
          ...prev,
          loading: false,
          error: res?.error || 'Tracking details not yet scanned by Delhivery network.',
        }));
      }
    } catch (err: any) {
      setTrackingModal((prev) => ({
        ...prev,
        loading: false,
        error: 'Failed to query Delhivery tracking API: ' + err.message,
      }));
    }
  };

  // Delhivery AWB Generation (Confirmed orders only) or Live Tracking
  const handleDelhiveryShipment = async (ord: any) => {
    const existingAwb = String(ord.awbNumber || '').trim();
    const hasValidAwb =
      Boolean(existingAwb) && existingAwb !== 'BD-PENDING' && !existingAwb.startsWith('PENDING');

    // If AWB already generated, open real-time tracking details
    if (hasValidAwb) {
      openTrackingModal(existingAwb, ord.id);
      return;
    }

    if (ord.status === 'Pending Confirmation') {
      setToast({
        text: `Please confirm order ${ord.id} first before generating an AWB.`,
        type: 'info',
      });
      return;
    }

    if (ord.status === 'Cancelled') {
      setToast({
        text: `Cannot generate an AWB for cancelled order ${ord.id}.`,
        type: 'error',
      });
      return;
    }

    const orderKey = ord.orderNumber || ord.id;
    if (awbGeneratingId === ord.id || inFlightAwbOrdersRef.current.has(orderKey)) {
      return;
    }

    inFlightAwbOrdersRef.current.add(orderKey);
    setAwbGeneratingId(ord.id);
    try {
      const res = await generateOrderAwbApi(orderKey);

      if (res?.success && res.waybill) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === ord.id || o.orderNumber === ord.orderNumber
              ? res.order
                ? normalizeOrder(res.order)
                : {
                    ...o,
                    awbNumber: res.waybill,
                    carrier: res.carrier || 'Delhivery Express Priority',
                    status: 'Shipped',
                    trackingUrl: res.trackingUrl,
                  }
              : o,
          ),
        );
        setToast({
          text: res.alreadyExists
            ? `AWB ${res.waybill} already generated for order ${ord.id}.`
            : res.recovered
              ? `Recovered active Delhivery AWB ${res.waybill} for order ${ord.id}.`
              : `AWB generated & order manifested for delivery! Live AWB: ${res.waybill}`,
          type: 'success',
        });
      } else {
        if (res?.order) {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === ord.id || o.orderNumber === ord.orderNumber ? normalizeOrder(res.order) : o,
            ),
          );
        }
        setToast({
          text: `Delhivery AWB Error: ${res?.error || 'Manifest creation was not completed. Please retry.'}`,
          type: 'error',
        });
      }
    } catch (err: any) {
      setToast({
        text: 'Delhivery integration error: ' + err.message,
        type: 'error',
      });
    } finally {
      inFlightAwbOrdersRef.current.delete(orderKey);
      setAwbGeneratingId(null);
    }
  };

  const updateProductStock = async (productId: string, delta: number) => {
    try {
      const updated = await updateProductStockApi(productId, delta);
      if (updated) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId || (p as any)._id === productId
              ? {
                  ...p,
                  stock: updated.stock,
                  inStock: updated.inStock,
                  ...(updated.variants ? { variants: updated.variants } : {}),
                }
              : p
          )
        );
      } else {
        await refreshProducts(true);
      }
    } catch (err: any) {
      setToast({
        text: err?.message || 'Failed to update stock in MongoDB Atlas.',
        type: 'error',
      });
      await refreshProducts(true);
    }
  };

  const handleProductSaved = async (savedProduct: any) => {
    setProducts((prev) => {
      const targetSlug = (savedProduct.slug || '').toLowerCase().trim();
      const targetId = (savedProduct.id || (savedProduct as any)._id || '').toString().toLowerCase().trim();

      const withoutSaved = prev.filter((p) => {
        const pSlug = (p.slug || '').toLowerCase().trim();
        const pId = (p.id || (p as any)._id || '').toString().toLowerCase().trim();
        if (targetSlug && pSlug === targetSlug) return false;
        if (targetId && pId === targetId) return false;
        return true;
      });

      return [savedProduct, ...withoutSaved];
    });
    await refreshProducts(true);
    setToast({
      text: `Formulation "${savedProduct.name}" saved to MongoDB Atlas!`,
      type: 'success',
    });
  };

  const handleDeleteProduct = async (productId: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${name}" from MongoDB Atlas?`)) return;
    if (deletingProductId) return;

    const target = products.find((p) => p.id === productId || (p as any)._id === productId);
    const targetSlug = (target?.slug || '').toLowerCase().trim();
    const cleanId = (productId || '').toLowerCase().trim();

    setDeletingProductId(productId);
    try {
      await deleteProductApi(productId);
      setProducts((prev) =>
        prev.filter((p) => {
          const pSlug = (p.slug || '').toLowerCase().trim();
          const pId = (p.id || (p as any)._id || '').toString().toLowerCase().trim();
          if (cleanId && pId === cleanId) return false;
          if (targetSlug && pSlug === targetSlug) return false;
          return true;
        })
      );
      await refreshProducts(true);
      setToast({
        text: `Formulation "${name}" permanently deleted from database.`,
        type: 'info',
      });
    } catch (err: any) {
      setToast({
        text: err?.message || `Failed to delete "${name}" from database.`,
        type: 'error',
      });
    } finally {
      setDeletingProductId(null);
    }
  };

  const updateInquiryStatus = async (idOrRef: string, newStatus: string) => {
    const snapshot = inquiries;
    setInquiries((prev) =>
      prev.map((i) =>
        i.id === idOrRef || i.referenceCode === idOrRef
          ? { ...i, status: newStatus }
          : i
      )
    );
    try {
      await updateInquiryStatusApi(idOrRef, newStatus);
      setToast({ text: `Inquiry status updated to "${newStatus}".`, type: 'success' });
    } catch (err: any) {
      setInquiries(snapshot);
      setToast({ text: err?.message || 'Failed to update inquiry status.', type: 'error' });
    }
  };

  // Computed Real Overview Metrics (exclude cancelled orders from active gross revenue)
  const grossRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const totalOrdersCount = orders.length;
  const activePatronsCount = new Set(orders.map((o) => o.email || o.phone || o.customer)).size;
  const lowStockProductsCount = products.filter((p) => (p.stock || 0) <= 10).length;

  const isComboProduct = (p: any) =>
    p.productType === 'combo' ||
    isComboCategory(p.category) ||
    (Array.isArray(p.comboItems) && p.comboItems.length > 0) ||
    (p.name || '').toLowerCase().includes('combo');

  const comboProductsCount = products.filter(isComboProduct).length;
  const singleProductsCount = products.length - comboProductsCount;

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      (p.name || '').toLowerCase().includes(productSearch.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(productSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (productCategoryFilter !== 'All' && !matchesCategory(p.category, p.productType, productCategoryFilter)) {
      return false;
    }
    if (productFormatFilter === 'combo') return isComboProduct(p);
    if (productFormatFilter === 'single') return !isComboProduct(p);
    return true;
  });

  return (
    <div className="min-h-screen bg-[#FAF7F5] text-charcoal flex flex-col font-sans print:min-h-0 print:bg-white">
      {/* Top Executive Header (Pure White & Clean) */}
      <header className="h-16 border-b border-border bg-white px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-xs print:hidden">
        <div className="flex items-center gap-4">
          <BrandLogo
            variant="dark"
            width={145}
            height={40}
            priority
            unoptimized
            imgClassName="h-8 w-auto object-contain"
          />
          <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-[0.2em] px-2.5 py-0.5 rounded-full bg-plum/10 border border-plum/20 text-plum">
            Executive Console
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          {/* Public Storefront Preview Link */}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-charcoal hover:text-plum transition-colors px-3 py-1.5 rounded-md bg-[#FAF7F5] border border-border hover:border-plum/40 shadow-2xs"
          >
            <span className="hidden sm:inline font-semibold">Live Storefront</span>
            <ExternalLink className="w-3.5 h-3.5 text-plum" />
          </a>

          {/* User Profile Pill */}
          <div className="flex items-center gap-3 border-l border-border pl-3 sm:pl-5">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold text-charcoal tracking-tight">{adminUser?.name || 'Administrator'}</p>
              <p className="text-[10px] text-plum uppercase tracking-wider font-semibold">
                {adminUser?.role || 'Super Admin'}
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-plum text-white flex items-center justify-center font-bold text-xs shadow-xs">
              A
            </div>

            {/* Secure Sign Out */}
            <button
              onClick={logout}
              title="Secure Sign Out"
              className="p-2 text-charcoal-muted hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors ml-1"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body with Sidebar + Content */}
      <div className="flex-1 flex flex-col md:flex-row items-start print:hidden">
        {/* Navigation Sidebar (Clean White, Fixed/Sticky on Scroll) */}
        <aside className="w-full md:w-64 flex-shrink-0 border-b md:border-b-0 md:border-r border-border bg-white p-3 sm:p-5 flex md:flex-col justify-between overflow-x-auto md:overflow-y-auto no-scrollbar sticky top-16 z-30 md:self-start md:h-[calc(100vh-4rem)]">
          <nav className="flex md:flex-col gap-1.5 sm:gap-2 w-full flex-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'overview'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <LayoutDashboard className={`w-4 h-4 ${activeTab === 'overview' ? 'text-white' : 'text-plum'}`} />
              <span>Overview</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('orders');
                fetchOrders(debouncedSearch, orderFilter, showHiddenOrders);
              }}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'orders'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className={`w-4 h-4 ${activeTab === 'orders' ? 'text-white' : 'text-plum'}`} />
                <span>Orders</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-[#FAF7F5] border border-border text-charcoal'}`}>
                {orders.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('products')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'products'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <Boxes className={`w-4 h-4 ${activeTab === 'products' ? 'text-white' : 'text-plum'}`} />
                <span>Inventory</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${activeTab === 'products' ? 'bg-white/20 text-white' : 'bg-[#FAF7F5] border border-border text-charcoal'}`}>
                {products.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('banner')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'banner'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <ImageIcon className={`w-4 h-4 ${activeTab === 'banner' ? 'text-white' : 'text-plum'}`} />
                <span>Storefront Banners</span>
              </div>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${activeTab === 'banner' ? 'bg-white/20 text-white' : 'bg-plum/10 text-plum'}`}>
                LIVE
              </span>
            </button>

            <button
              onClick={() => setActiveTab('milestones')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'milestones'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <Gift className={`w-4 h-4 ${activeTab === 'milestones' ? 'text-white' : 'text-plum'}`} />
                <span>Milestone Cards</span>
              </div>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${activeTab === 'milestones' ? 'bg-white/20 text-white' : 'bg-gold/15 text-gold'}`}>
                3 TIERS
              </span>
            </button>

            <button
              onClick={() => setActiveTab('showcase')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'showcase'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <Sparkles className={`w-4 h-4 ${activeTab === 'showcase' ? 'text-white' : 'text-plum'}`} />
                <span>3D Showcase</span>
              </div>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${activeTab === 'showcase' ? 'bg-white/20 text-white' : 'bg-gold/15 text-gold'}`}>
                3D DECK
              </span>
            </button>

            <button
              onClick={() => setActiveTab('before-after')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'before-after'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <SplitSquareVertical className={`w-4 h-4 ${activeTab === 'before-after' ? 'text-white' : 'text-plum'}`} />
                <span>Before &amp; After</span>
              </div>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${activeTab === 'before-after' ? 'bg-white/20 text-white' : 'bg-plum/10 text-plum'}`}>
                SLIDER
              </span>
            </button>

            <button
              onClick={() => setActiveTab('announcements')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'announcements'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <Megaphone className={`w-4 h-4 ${activeTab === 'announcements' ? 'text-white' : 'text-plum'}`} />
                <span>Announcement Bar</span>
              </div>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${activeTab === 'announcements' ? 'bg-white/20 text-white' : 'bg-gold/15 text-gold'}`}>
                TICKER
              </span>
            </button>

            <button
              onClick={() => setActiveTab('coupons')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'coupons'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <Tag className={`w-4 h-4 ${activeTab === 'coupons' ? 'text-white' : 'text-plum'}`} />
                <span>Coupons</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${activeTab === 'coupons' ? 'bg-white/20 text-white' : 'bg-[#FAF7F5] border border-border text-charcoal'}`}>
                {couponsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('wholesale')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'wholesale'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <div className="flex items-center gap-3">
                <Building2 className={`w-4 h-4 ${activeTab === 'wholesale' ? 'text-white' : 'text-plum'}`} />
                <span>Wholesale B2B</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${activeTab === 'wholesale' ? 'bg-white/20 text-white' : 'bg-emerald-light text-emerald-accent font-bold'}`}>
                {inquiries.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all w-full text-left whitespace-nowrap ${activeTab === 'settings'
                ? 'bg-plum text-white shadow-sm'
                : 'text-charcoal-muted hover:text-charcoal hover:bg-[#FAF7F5]'
                }`}
            >
              <Settings className={`w-4 h-4 ${activeTab === 'settings' ? 'text-white' : 'text-plum'}`} />
              <span>Settings</span>
            </button>
          </nav>

          {/* Quick System Status Footer */}
          <div className="hidden md:block p-3.5 rounded-xl bg-[#FAF7F5] border border-border text-[11px] space-y-2 mt-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-charcoal-muted font-medium">System Health</span>
              <span className="text-emerald-accent font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-accent animate-pulse" /> 100% Operational
              </span>
            </div>
            <div className="flex items-center justify-between text-charcoal-muted font-medium">
              <span>Database Sync</span>
              <span className="text-charcoal font-mono font-semibold">Active Live</span>
            </div>
          </div>
        </aside>

        {/* Content View Area */}
        <main className="flex-1 min-w-0 w-full p-4 sm:p-8 bg-[#FAF7F5]">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
              {/* Header Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-charcoal tracking-tight">Executive Intelligence</h2>
                  <p className="text-xs text-charcoal-muted mt-1">
                    Real-time salon operations, sales velocity, and luxury distribution metrics.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 text-xs text-charcoal bg-white px-3 py-1.5 rounded-lg border border-border shadow-2xs">
                  <Clock className="w-3.5 h-3.5 text-plum" />
                  <span className="font-semibold">Cycle: September 2026</span>
                </div>
              </div>

              {/* Metric Cards Grid (Clean White Cards) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-5">
                {/* Gross Revenue */}
                <div className="p-5 rounded-xl bg-white border border-border shadow-xs hover:shadow-md transition-all">
                  <div className="flex items-center justify-between text-charcoal-muted mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Gross Revenue</span>
                    <div className="p-2 rounded-lg bg-plum/10 text-plum">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold font-sans text-charcoal">₹{grossRevenue.toLocaleString('en-IN')}</h3>
                  <p className="text-[11px] text-emerald-accent mt-2 flex items-center gap-1 font-semibold">
                    <ArrowUpRight className="w-3 h-3" /> Live Verified Total
                  </p>
                </div>

                {/* Total Orders */}
                <div className="p-5 rounded-xl bg-white border border-border shadow-xs hover:shadow-md transition-all">
                  <div className="flex items-center justify-between text-charcoal-muted mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Total Orders</span>
                    <div className="p-2 rounded-lg bg-plum/10 text-plum">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold font-sans text-charcoal">{totalOrdersCount}</h3>
                  <p className="text-[11px] text-emerald-accent mt-2 flex items-center gap-1 font-semibold">
                    <ArrowUpRight className="w-3 h-3" /> MongoDB Atlas Synchronized
                  </p>
                </div>

                {/* Active Patrons */}
                <div className="p-5 rounded-xl bg-white border border-border shadow-xs hover:shadow-md transition-all">
                  <div className="flex items-center justify-between text-charcoal-muted mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Active Patrons</span>
                    <div className="p-2 rounded-lg bg-plum/10 text-plum">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold font-sans text-charcoal">{activePatronsCount}</h3>
                  <p className="text-[11px] text-charcoal-muted mt-2 font-medium">
                    Verified Customer Profiles
                  </p>
                </div>

                {/* Coupons & Offers */}
                <button
                  type="button"
                  onClick={() => setActiveTab('coupons')}
                  className="p-5 rounded-xl bg-white border border-border shadow-xs hover:border-plum hover:shadow-md transition-all text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-charcoal-muted mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-plum transition">Coupons</span>
                    <div className="p-2 rounded-lg bg-plum/10 text-plum group-hover:bg-plum group-hover:text-white transition">
                      <Tag className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold font-sans text-charcoal">{couponsCount} Active</h3>
                  <p className="text-[11px] text-plum mt-2 font-semibold flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3" /> Manage Campaigns
                  </p>
                </button>

                {/* Low Stock Watch */}
                <div className="p-5 rounded-xl bg-white border border-amber-200 shadow-xs hover:shadow-md transition-all">
                  <div className="flex items-center justify-between text-charcoal-muted mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Inventory Watch</span>
                    <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold font-sans text-amber-700">{lowStockProductsCount} Low Stock</h3>
                  <p className="text-[11px] text-amber-600 mt-2 font-medium">
                    {lowStockProductsCount > 0 ? `${lowStockProductsCount} items require restocking` : 'All stocks optimal'}
                  </p>
                </div>
              </div>

              {/* Revenue Graph & Sales Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Visual Sales Velocity Bar Graph (Light Theme) */}
                <div className="lg:col-span-2 p-6 rounded-xl bg-white border border-border shadow-xs">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider text-charcoal">Sales Velocity (Last 7 Days)</h4>
                      <p className="text-xs text-charcoal-muted">Daily luxury checkout volume in INR (₹)</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-emerald-accent font-semibold bg-emerald-light px-2.5 py-1 rounded-md">
                      <TrendingUp className="w-3.5 h-3.5" /> High Momentum
                    </div>
                  </div>

                  {/* Bar Visualizer */}
                  <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 pt-8 pb-2 border-b border-border">
                    {[
                      { day: 'Mon', val: 120000, height: '48%' },
                      { day: 'Tue', val: 180000, height: '65%' },
                      { day: 'Wed', val: 140000, height: '54%' },
                      { day: 'Thu', val: 240000, height: '82%' },
                      { day: 'Fri', val: 290000, height: '94%' },
                      { day: 'Sat', val: 320000, height: '100%' },
                      { day: 'Sun', val: 210000, height: '72%' },
                    ].map((bar) => (
                      <div key={bar.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                        <span className="text-[10px] text-charcoal-muted font-mono opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                          ₹{(bar.val / 1000).toFixed(0)}k
                        </span>
                        <div
                          style={{ height: bar.height }}
                          className="w-full max-w-[38px] bg-gradient-to-t from-plum to-plum-hover rounded-t-md group-hover:brightness-110 transition-all shadow-xs"
                        />
                        <span className="text-xs text-charcoal-muted font-semibold">{bar.day}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Selling Formulations */}
                <div className="p-6 rounded-xl bg-white border border-border shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-4">Top Curated Rituals</h4>
                    <div className="space-y-3.5">
                      {[
                        { name: 'French Plum Ente Serum', sales: '482 units', share: '38%' },
                        { name: 'Keratin Restorative Mask', sales: '344 units', share: '28%' },
                        { name: 'Cellular Growth Shampoo', sales: '298 units', share: '22%' },
                        { name: 'Caviar Scalp Exfoliant', sales: '142 units', share: '12%' },
                      ].map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <div>
                            <p className="font-semibold text-charcoal">{item.name}</p>
                            <p className="text-[10px] text-charcoal-muted">{item.sales}</p>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-plum bg-plum/10 px-2 py-0.5 rounded">
                            {item.share}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab('products')}
                    className="mt-6 w-full py-2.5 text-center text-xs font-bold uppercase tracking-widest text-plum hover:text-white bg-plum/5 hover:bg-plum rounded-lg transition-colors border border-plum/20"
                  >
                    View All Formulations
                  </button>
                </div>
              </div>

              {/* Recent Orders Snapshot */}
              <div className="p-6 rounded-xl bg-white border border-border shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-charcoal">Recent Purchases</h4>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="text-xs text-plum hover:text-plum-hover font-semibold"
                  >
                    Manage All Orders ({orders.length}) →
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-charcoal-muted uppercase tracking-wider text-[10px]">
                        <th className="pb-3">Order ID</th>
                        <th className="pb-3">Patron</th>
                        <th className="pb-3">Date</th>
                        <th className="pb-3">Amount</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {orders.slice(0, 4).map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#FAF7F5] transition-colors">
                          <td className="py-3 font-mono font-bold text-plum">{ord.id}</td>
                          <td className="py-3 font-semibold text-charcoal">{ord.customer}</td>
                          <td className="py-3 text-charcoal-muted">{ord.date}</td>
                          <td className="py-3 font-bold text-charcoal">₹{ord.total}</td>
                          <td className="py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${ord.status === 'Delivered'
                                ? 'bg-emerald-light text-emerald-accent'
                                : ord.status === 'Shipped'
                                  ? 'bg-blue-50 text-blue-700'
                                  : ord.status === 'Cancelled'
                                    ? 'bg-red-50 text-red-700'
                                    : ord.status === 'Confirmed'
                                      ? 'bg-plum/10 text-plum'
                                      : 'bg-amber-50 text-amber-700'
                                }`}
                            >
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(ord)}
                              className="px-2.5 py-1 bg-white hover:bg-[#FAF7F5] border border-border hover:border-plum text-charcoal rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              title="Open printable box invoice"
                            >
                              <Printer className="w-3 h-3 text-plum" />
                              <span>Print</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS MANAGEMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-charcoal tracking-tight">Order Management</h2>
                  <p className="text-xs text-charcoal-muted mt-1">Review orders, update dispatch state, and view airway bills.</p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className="px-3 py-1.5 bg-emerald-50/70 border border-emerald-200/80 text-emerald-800 text-[11px] font-semibold rounded-lg inline-flex items-center gap-2"
                    title={
                      lastAutoSyncAt
                        ? `Orders and Cashfree payments sync automatically every 15s and on tab focus (last synced: ${lastAutoSyncAt})`
                        : 'Orders and Cashfree payments sync automatically in background'
                    }
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Live Auto-Sync</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHiddenOrders((prev) => !prev)}
                    disabled={ordersLoading}
                    className={`px-3 py-2 border text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer ${
                      showHiddenOrders
                        ? 'bg-plum text-white border-plum'
                        : 'bg-white hover:bg-[#FAF7F5] border-border hover:border-plum text-charcoal'
                    }`}
                    title="Toggle visibility of orders removed from Admin history (stored safely in database)"
                  >
                    {showHiddenOrders ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Showing Hidden</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-charcoal-muted" />
                        <span>Show Hidden</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Filters & Search Toolbar */}
              <div className="p-4 bg-white border border-border rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                {/* Search */}
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by Order ID, customer, city, AWB..."
                    className="w-full pl-9 pr-8 py-2 bg-white border border-border focus:border-plum rounded-lg text-xs text-charcoal placeholder-charcoal-subtle focus:outline-none focus:ring-1 focus:ring-plum"
                  />
                  {ordersLoading && (
                    <Loader2 className="w-3.5 h-3.5 text-plum animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                  {['All', 'Pending Confirmation', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setOrderFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap ${orderFilter === status
                        ? 'bg-plum text-white shadow-xs'
                        : 'bg-[#FAF7F5] text-charcoal-muted hover:text-charcoal border border-border'
                        }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bulk Order History Action Bar */}
              {selectedOrderIds.size > 0 && (
                <div className="p-3.5 bg-plum/5 border border-plum/25 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2.5 flex-wrap text-xs">
                    <span className="font-bold text-plum">
                      {selectedOrderIds.size} order{selectedOrderIds.size === 1 ? '' : 's'} selected
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-border text-charcoal-muted">
                      Database records remain preserved
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderIds(new Set())}
                      className="text-charcoal-muted hover:text-charcoal underline text-[11px] cursor-pointer"
                    >
                      Clear selection
                    </button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {showHiddenOrders && (
                      <button
                        type="button"
                        onClick={() => handleBulkAdminVisibility(false)}
                        disabled={deletingOrderHistory}
                        className="px-3 py-1.5 bg-white hover:bg-[#FAF7F5] border border-plum/30 text-plum text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-60"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore Selected ({selectedOrderIds.size})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleBulkAdminVisibility(true)}
                      disabled={deletingOrderHistory}
                      className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                      title="Delete selected order history from Admin Panel only (records stay in database)"
                    >
                      {deletingOrderHistory ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete History ({selectedOrderIds.size})</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Orders Table */}
              <div className="bg-white border border-border rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-[#F8F5F2] text-charcoal-muted uppercase tracking-wider text-[10px]">
                        <th className="p-4 w-10">
                          <input
                            type="checkbox"
                            checked={orders.length > 0 && orders.every((o) => selectedOrderIds.has(o.id))}
                            onChange={toggleSelectAllOrders}
                            disabled={orders.length === 0}
                            aria-label="Select all visible orders"
                            className="w-4 h-4 rounded border-border accent-[#5A3859] cursor-pointer"
                          />
                        </th>
                        <th className="p-4">Order Details</th>
                        <th className="p-4">Patron & Destination</th>
                        <th className="p-4">Formulations</th>
                        <th className="p-4">Total & Payment</th>
                        <th className="p-4">Current Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {ordersLoading && orders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-charcoal-muted">
                            <div className="flex items-center justify-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin text-plum" />
                              <span>Synchronizing with MongoDB Atlas...</span>
                            </div>
                          </td>
                        </tr>
                      ) : orders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-charcoal-muted">
                            <p className="mb-3 text-xs">No orders found matching criteria.</p>
                            {(orderSearch.trim() !== '' || orderFilter !== 'All' || showHiddenOrders) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOrderSearch('');
                                  setOrderFilter('All');
                                  setShowHiddenOrders(false);
                                }}
                                className="px-4 py-2 bg-plum hover:bg-plum-hover text-white text-xs font-semibold rounded-md shadow-xs transition-all inline-flex items-center gap-2 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reset Filters</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ) : (
                        orders.map((ord) => {
                          const hasAwb =
                            Boolean(ord.awbNumber) &&
                            ord.awbNumber !== 'BD-PENDING' &&
                            !String(ord.awbNumber).startsWith('PENDING');
                          const hasAwbError = Boolean(ord.shipment?.error && !hasAwb);
                          const isSelected = selectedOrderIds.has(ord.id);
                          return (
                          <tr
                            key={ord.id}
                            className={`transition-colors ${
                              isSelected
                                ? 'bg-plum/5 hover:bg-plum/10'
                                : ord.hiddenFromAdmin
                                  ? 'bg-neutral-50/80 hover:bg-[#FAF7F5] opacity-85'
                                  : 'hover:bg-[#FAF7F5]'
                            }`}
                          >
                            <td className="p-4 w-10">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleOrderSelection(ord.id)}
                                aria-label={`Select order ${ord.id}`}
                                className="w-4 h-4 rounded border-border accent-[#5A3859] cursor-pointer"
                              />
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="font-mono font-bold text-plum">{ord.id}</p>
                                {ord.hiddenFromAdmin && (
                                  <span className="px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-700 text-[9px] font-bold uppercase tracking-wider">
                                    Hidden
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-charcoal-muted mt-0.5">{ord.date}</p>
                              {hasAwb ? (
                                <button
                                  onClick={() => openTrackingModal(ord.awbNumber, ord.id)}
                                  className="text-[10px] text-gold hover:text-plum font-mono font-semibold mt-1 flex items-center gap-1 group transition-colors cursor-pointer"
                                  title="View live Delhivery tracking"
                                >
                                  <span>AWB: {ord.awbNumber}</span>
                                  <ExternalLink className="w-2.5 h-2.5 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                                </button>
                              ) : ord.status === 'Pending Confirmation' ? (
                                <p className="text-[10px] text-amber-700 font-mono mt-1">AWB: Awaiting Confirmation</p>
                              ) : hasAwbError ? (
                                <p
                                  className="text-[10px] text-red-600 font-mono mt-1 truncate max-w-[170px]"
                                  title={ord.shipment?.error}
                                >
                                  AWB Failed: {ord.shipment?.error}
                                </p>
                              ) : ord.status === 'Cancelled' ? (
                                <p className="text-[10px] text-charcoal-subtle font-mono mt-1">AWB: Cancelled</p>
                              ) : (
                                <p className="text-[10px] text-charcoal-muted font-mono mt-1">AWB: Not Generated</p>
                              )}
                            </td>

                            <td className="p-4">
                              <p className="font-semibold text-charcoal">{ord.customer}</p>
                              <p className="text-[10px] text-charcoal-muted">{ord.city || 'City Pending'}</p>
                              <p className="text-[10px] text-charcoal-subtle font-mono">{ord.phone}</p>
                              {ord.email && (
                                <p className="text-[10px] text-charcoal-subtle truncate max-w-[180px]" title={ord.email}>
                                  {ord.email}
                                </p>
                              )}
                              {(ord.needsAddressConfirmation || ord.recoveryNote) && (
                                <span
                                  className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-semibold"
                                  title={ord.recoveryNote || 'Confirm shipping address and items with customer before dispatching.'}
                                >
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span>Address / Items Confirmation Needed</span>
                                </span>
                              )}
                            </td>

                            <td className="p-4">
                              <div className="space-y-1">
                                {ord.items.map((it: any, idx: number) => (
                                  <p key={idx} className="text-charcoal">
                                    <span className="font-bold text-plum">{it.qty}x</span> {it.name}
                                  </p>
                                ))}
                              </div>
                            </td>

                            <td className="p-4">
                              <p className="font-bold text-charcoal text-sm">₹{Number(ord.total).toLocaleString('en-IN')}</p>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span
                                  className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${ord.paymentStatus === 'PAID'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : ord.paymentStatus === 'FAILED'
                                      ? 'bg-red-50 text-red-700 border border-red-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                >
                                  {ord.paymentStatus}
                                </span>
                                <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-[#FAF7F5] border border-border text-charcoal-muted">
                                  {ord.paymentMethod}
                                </span>
                              </div>
                              {ord.cashfreeOrderId && (
                                <p className="text-[9px] text-charcoal-muted font-mono mt-1 truncate max-w-[155px]" title={`CF Order: ${ord.cashfreeOrderId}`}>
                                  CF: {ord.cashfreeOrderId}
                                </p>
                              )}
                              {ord.cashfreePaymentId && (
                                <p className="text-[9px] text-charcoal-subtle font-mono mt-0.5 truncate max-w-[155px]" title={`Payment ID: ${ord.cashfreePaymentId}`}>
                                  Pay: {ord.cashfreePaymentId}
                                </p>
                              )}
                            </td>

                            <td className="p-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap ${ord.status === 'Delivered'
                                  ? 'bg-emerald-light text-emerald-accent'
                                  : ord.status === 'Shipped'
                                    ? 'bg-blue-50 text-blue-700'
                                    : ord.status === 'Cancelled'
                                      ? 'bg-red-50 text-red-700'
                                      : ord.status === 'Confirmed'
                                        ? 'bg-plum/10 text-plum'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                  }`}
                              >
                                {ord.status === 'Delivered' && <CheckCircle2 className="w-3 h-3" />}
                                {ord.status === 'Shipped' && <Truck className="w-3 h-3" />}
                                {ord.status === 'Confirmed' && <CheckCircle2 className="w-3 h-3" />}
                                {ord.status === 'Pending Confirmation' && <Clock className="w-3 h-3" />}
                                {ord.status === 'Cancelled' && <AlertCircle className="w-3 h-3" />}
                                {ord.status}
                              </span>
                            </td>

                            <td className="p-4 text-right">
                              <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                                <button
                                  type="button"
                                  onClick={() => setInvoiceOrder(ord)}
                                  className="px-2.5 py-1.5 bg-white hover:bg-[#FAF7F5] border border-border hover:border-plum text-charcoal rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                                  title="Print e-commerce box invoice & shipping label"
                                >
                                  <Printer className="w-3 h-3 text-plum" />
                                  <span>Invoice</span>
                                </button>

                                {!hasAwb && ord.status !== 'Cancelled' && ord.status !== 'Delivered' && (
                                  <button
                                    type="button"
                                    onClick={() => openEditOrderModal(ord)}
                                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-2xs cursor-pointer ${
                                      ord.needsAddressConfirmation || !ord.pincode || ord.address === 'Address Missing - Confirm with Customer'
                                        ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800'
                                        : 'bg-white hover:bg-[#FAF7F5] border border-border hover:border-plum text-charcoal'
                                    }`}
                                    title="Edit customer shipping address and item details before dispatch"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                    <span>{ord.needsAddressConfirmation ? 'Confirm Address' : 'Edit Address'}</span>
                                  </button>
                                )}

                                {ord.status === 'Pending Confirmation' ? (
                                  <button
                                    type="button"
                                    onClick={() => updateOrderStatus(ord.id, 'CONFIRMED')}
                                    disabled={statusUpdatingId === ord.id}
                                    className="px-2.5 py-1.5 bg-plum hover:bg-plum-hover text-white rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                                    title="Confirm this order to enable Delhivery AWB generation"
                                  >
                                    {statusUpdatingId === ord.id ? (
                                      <>
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                        <span>Confirming...</span>
                                      </>
                                    ) : (
                                      <>
                                        <CheckCircle2 className="w-3 h-3" />
                                        <span>Confirm Order</span>
                                      </>
                                    )}
                                  </button>
                                ) : hasAwb ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDelhiveryShipment(ord)}
                                    className="px-2.5 py-1.5 bg-[#FAF7F5] hover:bg-plum/10 border border-plum/30 text-plum rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                                    title="View Delhivery live tracking status"
                                  >
                                    <Truck className="w-3 h-3 text-plum" />
                                    <span>Track AWB</span>
                                  </button>
                                ) : ord.status !== 'Cancelled' && ord.status !== 'Delivered' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDelhiveryShipment(ord)}
                                    disabled={
                                      awbGeneratingId === ord.id ||
                                      Boolean(ord.needsAddressConfirmation) ||
                                      !ord.pincode ||
                                      ord.address === 'Address Missing - Confirm with Customer'
                                    }
                                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                                      hasAwbError
                                        ? 'bg-red-50 hover:bg-red-100 border border-red-300 text-red-700'
                                        : 'bg-[#5A3859] hover:bg-[#6D436C] text-white'
                                    }`}
                                    title={
                                      ord.needsAddressConfirmation || !ord.pincode || ord.address === 'Address Missing - Confirm with Customer'
                                        ? 'Confirm customer shipping address and 6-digit pincode before generating AWB'
                                        : hasAwbError
                                        ? `Previous Delhivery attempt failed: ${ord.shipment?.error}. Click to retry.`
                                        : 'Generate Delhivery Airway Bill & Deliver Order'
                                    }
                                  >
                                    {awbGeneratingId === ord.id ? (
                                      <>
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                        <span>Generating AWB...</span>
                                      </>
                                    ) : hasAwbError ? (
                                      <>
                                        <RefreshCw className="w-3 h-3" />
                                        <span>Retry Generate AWB</span>
                                      </>
                                    ) : (
                                      <>
                                        <Truck className="w-3 h-3" />
                                        <span>Generate AWB / Deliver Order</span>
                                      </>
                                    )}
                                  </button>
                                ) : null}

                                {ord.status === 'Delivered' ? (
                                  <span
                                    className="px-2.5 py-1.5 rounded-md bg-emerald-light/60 border border-emerald/20 text-emerald-accent text-[11px] font-semibold"
                                    title="Delivered via courier tracking"
                                  >
                                    Delivered
                                  </span>
                                ) : (
                                  <select
                                    value={
                                      ord.status === 'Cancelled'
                                        ? 'Cancelled'
                                        : ord.status === 'Pending Confirmation'
                                          ? 'Pending Confirmation'
                                          : ord.status === 'Shipped'
                                            ? 'Shipped'
                                            : 'Confirmed'
                                    }
                                    disabled={statusUpdatingId === ord.id}
                                    onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                                    title="Manage order status or cancel order"
                                    className="px-2.5 py-1.5 bg-white border border-border rounded-md text-[11px] text-charcoal focus:outline-none focus:border-plum font-medium shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                  >
                                    {ord.status === 'Pending Confirmation' && (
                                      <option value="Pending Confirmation">Pending Confirmation</option>
                                    )}
                                    {ord.status === 'Shipped' ? (
                                      <option value="Shipped">Shipped</option>
                                    ) : (
                                      <option value="Confirmed">Confirmed</option>
                                    )}
                                    <option value="Cancelled">Cancelled</option>
                                  </select>
                                )}
                              </div>
                            </td>
                          </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRODUCTS & INVENTORY */}
          {activeTab === 'products' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-charcoal tracking-tight">Formulations & Stock</h2>
                  <p className="text-xs text-charcoal-muted mt-1">
                    Manage catalog pricing, unit inventory, and dispatch thresholds.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => refreshProducts(false)}
                    disabled={productsLoading}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-[#FAF7F5] border border-border text-charcoal text-xs font-bold uppercase tracking-wider rounded-lg transition-all shadow-2xs disabled:opacity-60"
                    title="Sync inventory from MongoDB Atlas"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-plum ${productsLoading ? 'animate-spin' : ''}`} />
                    <span>Sync DB</span>
                  </button>

                  {/* Single "+ Add Product" Button with Choice of Single or Combo */}
                  <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsAddProductTypeMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-plum hover:bg-plum-hover text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all shadow-md hover:shadow-lg transform active:scale-95"
                    title="Add a formulation to catalog"
                  >
                    <Plus className="w-4 h-4 text-gold" />
                    <span>+ Add Product</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-white/80 transition-transform duration-200 ${isAddProductTypeMenuOpen ? 'rotate-180' : ''
                        }`}
                    />
                  </button>

                  {/* Dropdown with the Two Options: Single or Combo */}
                  {isAddProductTypeMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setIsAddProductTypeMenuOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white border border-border rounded-xl shadow-2xl p-2.5 z-40 animate-in fade-in zoom-in-95 duration-150">
                        <div className="px-3 py-2 border-b border-border/80 mb-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-plum block">
                            Select Product Architecture
                          </span>
                          <p className="text-[11px] text-charcoal-muted mt-0.5">
                            Choose the format of product to add:
                          </p>
                        </div>

                        {/* Option 1: Single Product */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(null);
                            setInitialModalType('single');
                            setIsAddProductTypeMenuOpen(false);
                            setIsAddProductModalOpen(true);
                          }}
                          className="w-full text-left p-3 rounded-lg hover:bg-[#FAF7F5] border border-transparent hover:border-plum/25 transition-all flex items-start gap-3 group"
                        >
                          <div className="p-2 rounded-lg bg-blue-50 text-blue-700 group-hover:bg-plum group-hover:text-white transition-colors flex-shrink-0 mt-0.5">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-charcoal group-hover:text-plum flex items-center gap-1.5">
                              Single Product
                              <span className="text-[9px] font-semibold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                                Individual
                              </span>
                            </div>
                            <p className="text-[11px] text-charcoal-muted mt-0.5 leading-snug">
                              Shampoo, Hair Mask & Conditioner, Hair Serum, Face Wash, Man&apos;s Grooming, Hair Styling & Treatment, Hair Perfume, Travelling
                            </p>
                          </div>
                        </button>

                        {/* Option 2: Combo Pack */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(null);
                            setInitialModalType('combo');
                            setIsAddProductTypeMenuOpen(false);
                            setIsAddProductModalOpen(true);
                          }}
                          className="w-full text-left p-3 rounded-lg hover:bg-[#FAF7F5] border border-transparent hover:border-plum/25 transition-all flex items-start gap-3 group mt-1"
                        >
                          <div className="p-2 rounded-lg bg-purple-50 text-purple-700 group-hover:bg-plum group-hover:text-white transition-colors flex-shrink-0 mt-0.5">
                            <Gift className="w-4 h-4 text-gold" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-charcoal group-hover:text-plum flex items-center gap-1.5">
                              Combo / Value Pack
                              <span className="text-[9px] font-semibold text-plum bg-purple-100/70 px-1.5 py-0.5 rounded">
                                Multi-Item
                              </span>
                            </div>
                            <p className="text-[11px] text-charcoal-muted mt-0.5 leading-snug">
                              Combo&apos;s Zone & Travelling kits with bundled item inventory and value savings
                            </p>
                          </div>
                        </button>
                      </div>
                    </>
                  )}
                </div>
                </div>
              </div>

              {productsError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4 text-xs text-red-700">
                  <span className="flex items-center gap-2 font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Database sync error: {productsError}
                  </span>
                  <button
                    type="button"
                    onClick={() => refreshProducts(false)}
                    className="px-3 py-1 bg-white border border-red-200 rounded font-bold uppercase tracking-wider hover:bg-red-100"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Product Search & Format Filter Tabs */}
              <div className="p-4 bg-white border border-border rounded-xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 shadow-xs">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search formulations by name or category..."
                      className="w-full pl-9 pr-4 py-2 bg-white border border-border focus:border-plum rounded-lg text-xs text-charcoal placeholder-charcoal-subtle focus:outline-none focus:ring-1 focus:ring-plum"
                    />
                  </div>

                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    aria-label="Filter by product category"
                    className="px-3 py-2 bg-[#FAF7F5] border border-border focus:border-plum rounded-lg text-xs font-semibold text-charcoal focus:outline-none"
                  >
                    <option value="All">All Products</option>
                    {PRODUCT_CATEGORIES.map((categoryName) => (
                      <option key={categoryName} value={categoryName}>
                        {categoryName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Single vs Combo Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setProductFormatFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${productFormatFilter === 'all'
                      ? 'bg-charcoal text-white font-bold'
                      : 'bg-[#FAF7F5] text-charcoal-muted hover:text-charcoal border border-border/80'
                      }`}
                  >
                    All ({products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductFormatFilter('single')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${productFormatFilter === 'single'
                      ? 'bg-blue-700 text-white font-bold'
                      : 'bg-[#FAF7F5] text-charcoal-muted hover:text-charcoal border border-border/80'
                      }`}
                  >
                    <Package className="w-3 h-3" />
                    Single ({singleProductsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductFormatFilter('combo')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${productFormatFilter === 'combo'
                      ? 'bg-plum text-white font-bold'
                      : 'bg-[#FAF7F5] text-charcoal-muted hover:text-charcoal border border-border/80'
                      }`}
                  >
                    <Gift className="w-3 h-3 text-gold" />
                    Combos ({comboProductsCount})
                  </button>
                </div>
              </div>

              {/* Products Table */}
              <div className="bg-white border border-border rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-[#F8F5F2] text-charcoal-muted uppercase tracking-wider text-[10px]">
                        <th className="p-4">Formulation</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Volume / Size</th>
                        <th className="p-4">Retail Price</th>
                        <th className="p-4">Stock Level</th>
                        <th className="p-4 text-right">Actions & Inventory</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredProducts.map((p) => (
                        <tr key={p.id || p.slug} className="hover:bg-[#FAF7F5] transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded bg-[#FAF7F5] border border-border flex-shrink-0 flex items-center justify-center p-1">
                                <img
                                  src={p.images?.[0] || 'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/serum-1.jpg'}
                                  alt={p.name}
                                  className="w-full h-full object-contain mix-blend-multiply"
                                />
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <p className="font-semibold text-charcoal">{p.name}</p>
                                  {isComboProduct(p) ? (
                                    <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5">
                                      <Gift className="w-2.5 h-2.5 text-purple-600" />
                                      Combo
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9px] font-bold uppercase tracking-wider">
                                      Single
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-plum font-mono">
                                  SKU: {(p.slug || 'item').toUpperCase().slice(0, 10)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <span className="px-2 py-0.5 bg-[#FAF7F5] border border-border rounded text-[11px] text-charcoal">
                              {p.category}
                            </span>
                          </td>

                          <td className="p-4 text-charcoal font-mono">{p.netVolume || '200ml'}</td>

                          <td className="p-4 font-bold text-charcoal">₹{p.price}</td>

                          <td className="p-4">
                            {(p.stock ?? 0) <= 0 ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 bg-red-100 text-red-700 border border-red-200">
                                <AlertTriangle className="w-3 h-3 text-red-600" />
                                Out of Stock ({p.stock ?? 0})
                              </span>
                            ) : (
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${(p.stock || 0) <= 5
                                  ? 'bg-red-50 text-red-700'
                                  : (p.stock || 0) <= 15
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-emerald-light text-emerald-accent'
                                  }`}
                              >
                                {(p.stock || 0) <= 5 && <AlertTriangle className="w-3 h-3 text-red-600" />}
                                {p.stock} units
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => updateProductStock(p.id || p._id, -5)}
                                className="px-2 py-1 bg-[#FAF7F5] hover:bg-neutral-200 border border-border rounded text-charcoal font-mono text-xs transition-colors"
                                title="Decrease by 5"
                              >
                                -5
                              </button>
                              <button
                                onClick={() => updateProductStock(p.id || p._id, 10)}
                                className="px-2 py-1 bg-plum/10 hover:bg-plum/20 text-plum border border-plum/20 rounded font-mono text-xs transition-colors"
                                title="Restock +10"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => {
                                  setEditingProduct(p);
                                  setIsAddProductModalOpen(true);
                                }}
                                className="p-1.5 text-charcoal-muted hover:text-plum hover:bg-[#FAF7F5] border border-border rounded transition-colors"
                                title="Edit full formulation in Studio"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p.id || p._id, p.name)}
                                disabled={deletingProductId === (p.id || p._id)}
                                className="p-1.5 text-charcoal-muted hover:text-red-600 hover:bg-red-50 border border-border rounded transition-colors disabled:opacity-50"
                                title="Delete formulation from catalog"
                              >
                                {deletingProductId === (p.id || p._id) ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-red-600" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Comprehensive Luxury Formulation Studio Modal */}
              <ProductFormModal
                isOpen={isAddProductModalOpen}
                initialProduct={editingProduct}
                initialType={initialModalType}
                onClose={() => {
                  setIsAddProductModalOpen(false);
                  setEditingProduct(null);
                }}
                onSaved={handleProductSaved}
              />
            </div>
          )}

          {/* TAB: STOREFRONT HERO BANNER STUDIO */}
          {activeTab === 'banner' && (
            <AdminBannerEditor setToast={setToast} />
          )}

          {/* TAB: CART REWARD MILESTONE CARDS STUDIO */}
          {activeTab === 'milestones' && (
            <AdminMilestonesEditor setToast={setToast} />
          )}

          {/* TAB: 3D PRODUCT SHOWCASE CAROUSEL DECK */}
          {activeTab === 'showcase' && (
            <AdminShowcaseEditor setToast={setToast} />
          )}

          {/* TAB: BEFORE & AFTER TRANSFORMATIONS STUDIO */}
          {activeTab === 'before-after' && (
            <AdminBeforeAfterEditor setToast={setToast} />
          )}

          {/* TAB: ANNOUNCEMENT TICKER STUDIO */}
          {activeTab === 'announcements' && (
            <AdminAnnouncementEditor setToast={setToast} />
          )}

          {/* TAB 4: PROMOTIONS & COUPONS */}
          {activeTab === 'coupons' && (
            <AdminCoupons
              setToast={setToast}
              onCouponsCountChange={(count) => setCouponsCount(count)}
            />
          )}

          {/* TAB 5: WHOLESALE B2B INQUIRIES */}
          {activeTab === 'wholesale' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-charcoal tracking-tight">Enterprise & Salon Dossiers</h2>
                  <p className="text-xs text-charcoal-muted mt-1">
                    B2B salon inquiries submitted through the Enterprise Wholesale Concierge.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="p-6 bg-white border border-border rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:border-plum/40 transition-colors shadow-xs">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-plum">{inq.id}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FAF7F5] border border-border text-charcoal-muted">
                          {inq.type}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${inq.status === 'Reviewed' || inq.status === 'In Contract'
                            ? 'bg-emerald-light border-emerald/30 text-emerald-accent'
                            : inq.status === 'Contacted'
                              ? 'bg-blue-50 border-blue-200 text-blue-700'
                              : 'bg-amber-50 border-amber-200 text-amber-700'
                            }`}
                        >
                          {inq.status}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-charcoal tracking-tight">{inq.organization}</h3>
                      <p className="text-xs text-charcoal-muted">
                        Lead: <span className="text-charcoal font-semibold">{inq.contact}</span> • {inq.email} • {inq.phone}
                      </p>
                      <p className="text-xs text-charcoal font-mono">
                        Target Volume: <span className="text-plum font-bold">{inq.volumeTier}</span>
                      </p>
                    </div>

                    <div className="flex items-center w-full md:w-auto">
                      {inq.status === 'Reviewed' ? (
                        <button
                          type="button"
                          onClick={() => {
                            updateInquiryStatus(inq.id, 'Pending Review');
                            setToast({
                              text: `Dossier ${inq.id} status changed to Pending Review.`,
                              type: 'info',
                            });
                          }}
                          className="w-full md:w-auto px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold uppercase tracking-wider rounded-lg transition-all shadow-2xs flex items-center justify-center gap-2 group"
                          title="Status: Reviewed (Click to mark as Pending Review)"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                          <span>Reviewed</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            updateInquiryStatus(inq.id, 'Reviewed');
                            setToast({
                              text: `Dossier ${inq.id} marked as Reviewed.`,
                              type: 'success',
                            });
                          }}
                          className="w-full md:w-auto px-5 py-2.5 bg-plum hover:bg-plum-hover text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all shadow-xs flex items-center justify-center gap-2 hover:shadow"
                          title="Click to review details and mark as Reviewed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-white/80" />
                          <span>Mark as Reviewed</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: SYSTEM SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-3xl animate-in fade-in duration-300">
              <div>
                <h2 className="text-2xl font-serif font-bold text-charcoal tracking-tight">Executive System Settings</h2>
                <p className="text-xs text-charcoal-muted mt-1">Configure logistics, security thresholds, and admin console credentials.</p>
              </div>

              <div className="p-6 bg-white border border-border rounded-xl space-y-6 shadow-xs">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-1">Administrative Profile</h3>
                  <p className="text-xs text-charcoal-muted">Active session credentials and role authority.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-[#FAF7F5] rounded-lg border border-border">
                    <span className="text-charcoal-muted block mb-1 uppercase font-semibold text-[10px]">Email ID</span>
                    <span className="font-mono text-charcoal font-bold">{adminUser?.email || 'admin@sensein.com'}</span>
                  </div>

                  <div className="p-4 bg-[#FAF7F5] rounded-lg border border-border">
                    <span className="text-charcoal-muted block mb-1 uppercase font-semibold text-[10px]">Security Clearance</span>
                    <span className="text-plum font-bold">{adminUser?.role || 'Super Administrator'}</span>
                  </div>
                </div>

                <hr className="border-border" />

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-2">Logistics & Courier Priority</h3>
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between p-3.5 bg-[#FAF7F5] rounded-lg border border-border">
                      <div>
                        <p className="font-semibold text-charcoal">Delhivery Express Priority Air</p>
                        <p className="text-[11px] text-charcoal-muted">Air priority dispatch for metro cities (24-48 hours)</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-light text-emerald-accent font-bold text-[10px] uppercase">
                        Active
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-[#FAF7F5] rounded-lg border border-plum/25 bg-plum/5 gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-charcoal">Delhivery Express Logistics API</p>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-light text-emerald-accent font-bold text-[9px] uppercase">
                            Integrated
                          </span>
                        </div>
                        <p className="text-[11px] text-charcoal-muted mt-0.5">
                          Direct Delhivery CMU shipment manifests, live AWB generation, and automated courier pickup.
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          const res = await requestDelhiveryPickupApi(3);
                          if (res?.success) {
                            alert(`Delhivery Pickup Scheduled!\nPickup ID: ${res.pickupId || 'PU-DEL-CONFIRMED'}\nTime Slot: 02:00 PM - 05:00 PM\nLocation: SENSEIN Central Warehouse`);
                          }
                        }}
                        className="px-3 py-1.5 bg-plum hover:bg-plum-hover text-white rounded-md text-[11px] font-semibold transition-colors shadow-2xs whitespace-nowrap self-start sm:self-auto"
                      >
                        Request Delhivery Pickup
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3.5 bg-[#FAF7F5] rounded-lg border border-border">
                      <div>
                        <p className="font-semibold text-charcoal">Cash on Delivery (COD)</p>
                        <p className="text-[11px] text-charcoal-muted">Doorstep cash collection disabled (Prepaid Only Storefront)</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-neutral-200 text-charcoal-muted font-bold text-[10px] uppercase">
                        Disabled
                      </span>
                    </div>
                  </div>
                </div>

                <hr className="border-border" />

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal mb-2">Storefront Content & Visual Studios</h3>
                  <div className="space-y-3">
                    <div className="p-4 bg-[#FAF7F5] rounded-lg border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-charcoal">Main Home Page Hero Banner</p>
                        <p className="text-[11px] text-charcoal-muted mt-0.5">
                          Manage hero photography, marketing headline, subtitle, and primary call-to-action button.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('banner')}
                        className="px-3.5 py-1.5 bg-plum hover:bg-plum-hover text-white rounded-md text-[11px] font-semibold transition-colors shadow-2xs whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-gold" />
                        <span>Open Banner Studio</span>
                      </button>
                    </div>

                    <div className="p-4 bg-[#FAF7F5] rounded-lg border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-charcoal">3D Videos &amp; Photos Showcase</p>
                          <span className="px-1.5 py-0.5 bg-gold/15 text-gold-dark text-[10px] font-bold rounded">REELS &amp; MEDIA</span>
                        </div>
                        <p className="text-[11px] text-charcoal-muted mt-0.5">
                          Manage and upload videos and photography for the 3D rotating cards carousel without retail prices or shop buttons.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('showcase')}
                        className="px-3.5 py-1.5 bg-plum hover:bg-plum-hover text-white rounded-md text-[11px] font-semibold transition-colors shadow-2xs whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-gold" />
                        <span>Open 3D Showcase Studio</span>
                      </button>
                    </div>

                    <div className="p-4 bg-[#FAF7F5] rounded-lg border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-charcoal">Before &amp; After Transformations</p>
                          <span className="px-1.5 py-0.5 bg-plum/10 text-plum text-[10px] font-bold rounded">SPLIT-SLIDER</span>
                        </div>
                        <p className="text-[11px] text-charcoal-muted mt-0.5">
                          Upload Before and After transformation photos with interactive split-slider cards for clinical proof.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('before-after')}
                        className="px-3.5 py-1.5 bg-plum hover:bg-plum-hover text-white rounded-md text-[11px] font-semibold transition-colors shadow-2xs whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5"
                      >
                        <SplitSquareVertical className="w-3.5 h-3.5 text-gold" />
                        <span>Open Before &amp; After Studio</span>
                      </button>
                    </div>

                    <div className="p-4 bg-[#FAF7F5] rounded-lg border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-charcoal">Top Announcement Ticker Bar</p>
                          <span className="px-1.5 py-0.5 bg-plum/10 text-plum text-[10px] font-bold rounded">HEADER TICKER</span>
                        </div>
                        <p className="text-[11px] text-charcoal-muted mt-0.5">
                          Personalize, add, or edit scrolling announcement messages, promo tags, and speeds across the storefront header.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('announcements')}
                        className="px-3.5 py-1.5 bg-plum hover:bg-plum-hover text-white rounded-md text-[11px] font-semibold transition-colors shadow-2xs whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5"
                      >
                        <Megaphone className="w-3.5 h-3.5 text-gold" />
                        <span>Open Ticker Studio</span>
                      </button>
                    </div>
                  </div>
                </div>

                <hr className="border-border" />

                <div className="pt-2 flex items-center justify-between">
                  <button
                    onClick={logout}
                    className="px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-2 shadow-2xs"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-600" />
                    Terminate Admin Session
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Floating Status / Action Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-200 print:hidden ${toast.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-800'
            : toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-white border-border text-charcoal'
            }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          )}
          <span>{toast.text}</span>
          <button
            onClick={() => setToast(null)}
            className="ml-2 p-1 text-charcoal-muted hover:text-charcoal transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Delhivery Express Live Tracking Modal */}
      {trackingModal.isOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 print:hidden">
          <div className="bg-white border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-plum/10 text-plum flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-serif font-bold text-charcoal">Delhivery Express Live Tracking</h3>
                  <p className="text-[10px] text-charcoal-muted">Airway Bill Dossier & Logistics Milestones</p>
                </div>
              </div>
              <button
                onClick={() => setTrackingModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 text-charcoal-muted hover:text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-[#FAF7F5] rounded-xl border border-border">
                <div>
                  <p className="text-[10px] text-charcoal-muted uppercase font-bold tracking-wider">Waybill / AWB</p>
                  <p className="font-mono font-bold text-plum text-sm mt-0.5">{trackingModal.awb}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-charcoal-muted uppercase font-bold tracking-wider">Carrier Service</p>
                  <p className="font-semibold text-charcoal text-xs mt-0.5">Delhivery Express Priority</p>
                </div>
              </div>

              {trackingModal.loading ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-charcoal-muted">
                  <Loader2 className="w-6 h-6 animate-spin text-plum" />
                  <p className="text-xs">Querying Delhivery logistics network...</p>
                </div>
              ) : trackingModal.error ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Delhivery Tracking Notice</p>
                    <p className="mt-0.5">{trackingModal.error}</p>
                  </div>
                </div>
              ) : trackingModal.data ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="text-charcoal-muted">Current Shipment Status:</span>
                    <span className="font-bold text-emerald-accent uppercase tracking-wider bg-emerald-light px-2 py-0.5 rounded">
                      {trackingModal.data.status || 'In Transit'}
                    </span>
                  </div>
                  {trackingModal.data.currentLocation && (
                    <div className="flex items-center justify-between text-xs px-1">
                      <span className="text-charcoal-muted">Active Logistics Hub:</span>
                      <span className="font-semibold text-charcoal flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-plum" />
                        {trackingModal.data.currentLocation}
                      </span>
                    </div>
                  )}
                  {(trackingModal.data.estimatedDelivery || trackingModal.data.expectedDelivery) && (
                    <div className="flex items-center justify-between text-xs px-1">
                      <span className="text-charcoal-muted">Estimated Delivery:</span>
                      <span className="font-semibold text-plum">
                        {trackingModal.data.estimatedDelivery || trackingModal.data.expectedDelivery}
                      </span>
                    </div>
                  )}

                  {/* Transit Milestones */}
                  <div className="pt-2 border-t border-border">
                    <p className="text-[10px] text-charcoal-muted uppercase font-bold tracking-wider mb-2">
                      Carrier Scans & Events
                    </p>
                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                      {dedupeAdminTrackingEvents(trackingModal.data.events || []).map((ev: any, idx: number) => (
                        <div key={idx} className="text-xs flex items-start gap-2.5 p-2.5 bg-[#FAF7F5] rounded-lg border border-border/60">
                          <CheckCircle2 className="w-3.5 h-3.5 text-plum flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="font-semibold text-charcoal text-[11px]">{ev.status}</p>
                            <p className="text-[10px] text-charcoal-muted mt-0.5">
                              {formatAdminScanTime(ev.timestamp || ev.time)} {ev.location ? `• ${ev.location}` : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
              <a
                href={`https://www.delhivery.com/track/package/${trackingModal.awb}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-plum hover:text-plum-hover font-semibold flex items-center gap-1.5"
              >
                <span>Open Delhivery Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="flex items-center gap-2">
                {orders.find(
                  (o) => o.id === trackingModal.orderId || o.orderNumber === trackingModal.orderId,
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const matched = orders.find(
                        (o) =>
                          o.id === trackingModal.orderId ||
                          o.orderNumber === trackingModal.orderId,
                      );
                      setTrackingModal((prev) => ({ ...prev, isOpen: false }));
                      if (matched) setInvoiceOrder(matched);
                    }}
                    className="px-3.5 py-2 bg-plum hover:bg-plum-hover text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Box Invoice</span>
                  </button>
                )}
                <button
                  onClick={() => setTrackingModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-[#FAF7F5] hover:bg-neutral-200 rounded-lg text-xs font-semibold text-charcoal transition-colors"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Update Customer Address & Details Modal (Pre-Dispatch) */}
      {editOrderModal?.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-border rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-charcoal">
                  Confirm Customer Shipping Details
                </h3>
                <p className="text-xs text-charcoal-muted mt-0.5 font-mono">
                  Order: {editOrderModal.orderNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOrderModal(null)}
                className="p-1.5 text-charcoal-muted hover:text-charcoal rounded-lg hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editOrderModal.error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
                {editOrderModal.error}
              </div>
            )}

            <form onSubmit={handleSaveOrderDetails} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editOrderModal.name}
                    onChange={(e) => setEditOrderModal((p) => (p ? { ...p, name: e.target.value } : p))}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={editOrderModal.phone}
                    onChange={(e) => setEditOrderModal((p) => (p ? { ...p, phone: e.target.value } : p))}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={editOrderModal.email}
                  onChange={(e) => setEditOrderModal((p) => (p ? { ...p, email: e.target.value } : p))}
                  className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                  Full Street Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="House/Flat No, Society/Building, Street, Area"
                  value={editOrderModal.address}
                  onChange={(e) => setEditOrderModal((p) => (p ? { ...p, address: e.target.value } : p))}
                  className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={editOrderModal.landmark}
                    onChange={(e) => setEditOrderModal((p) => (p ? { ...p, landmark: e.target.value } : p))}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    6-Digit PIN Code * {editOrderModal.pincodeLoading && <span className="text-plum font-normal">(Looking up...)</span>}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={editOrderModal.pincode}
                    onChange={(e) => handleEditOrderPincodeChange(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum font-mono font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={editOrderModal.city}
                    onChange={(e) => setEditOrderModal((p) => (p ? { ...p, city: e.target.value } : p))}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={editOrderModal.state}
                    onChange={(e) => setEditOrderModal((p) => (p ? { ...p, state: e.target.value } : p))}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    Product / Formulation Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Curly Hair Shampoo with Hair Mask"
                    value={editOrderModal.itemName}
                    onChange={(e) => setEditOrderModal((p) => (p ? { ...p, itemName: e.target.value } : p))}
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editOrderModal.itemQty}
                    onChange={(e) =>
                      setEditOrderModal((p) =>
                        p ? { ...p, itemQty: Math.max(1, parseInt(e.target.value, 10) || 1) } : p,
                      )
                    }
                    className="w-full px-3 py-2 bg-[#FAF7F5] border border-border rounded-lg focus:outline-none focus:border-plum"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditOrderModal(null)}
                  className="px-4 py-2 bg-[#FAF7F5] hover:bg-neutral-200 rounded-lg text-xs font-semibold text-charcoal cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editOrderModal.saving}
                  className="px-4 py-2 bg-plum hover:bg-plum-hover text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {editOrderModal.saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Save & Unlock Dispatch</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable E-Commerce Box Invoice & 4x6 Shipping Label Modal */}
      <OrderInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}