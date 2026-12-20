import { create } from 'zustand';
import {
  validateCouponApi,
  CartMilestonesConfig,
  DEFAULT_CART_MILESTONES,
  getCartMilestonesFromStorage,
} from '@/lib/api';

export interface CartItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  quantity: number;
  size?: string;
  image?: string;
  category?: string;
  maxStock?: number;
  inStock?: boolean;
}

export interface CartActionResult {
  ok: boolean;
  reason?: string;
  addedQuantity?: number;
}

export interface Milestone {
  id?: string;
  threshold: number;
  itemsRequired?: number;
  subtitle?: string;
  cardLabel?: string;
  reward: string;
  rewardValue: number;
  unlocked: boolean;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  couponCode: string;
  discountAmount: number;
  couponError: string | null;
  stockError: string | null;
  activeUserEmail: string | null;
  milestonesConfig: CartMilestonesConfig;

  isCartBouncing: boolean;
  triggerCartBounce: () => void;
  clearStockError: () => void;

  // Actions
  addItem: (
    product: {
      id: string;
      name: string;
      slug: string;
      price: number;
      mrp: number;
      size?: string;
      image?: string;
      category?: string;
      stock?: number;
      inStock?: boolean;
    },
    quantity?: number,
    openDrawer?: boolean
  ) => CartActionResult;
  removeItem: (id: string, size?: string) => void;
  updateQuantity: (id: string, delta: number, size?: string) => CartActionResult;
  syncCartStock: (liveProducts: Array<any>) => void;
  setItemExactQuantity: (id: string, quantity: number, size?: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  applyCoupon: (code: string) => boolean;
  applyCouponAsync: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  switchUserCart: (newUserEmail: string | null) => void;
  syncWithCurrentUser: () => void;
  setMilestonesConfig: (config: CartMilestonesConfig) => void;

  // Computed Getters
  getSubtotal: () => number;
  getTotalDiscount: () => number;
  getShippingFee: () => number;
  getFinalTotal: () => number;
  getItemCount: () => number;
  getMilestones: () => {
    milestones: Milestone[];
    nextMilestone: Milestone | null;
    amountNeededForNext: number;
    productsNeededForNext: number;
    currentTierIndex: number;
    progressPercentage: number;
  };
}

// Helpers for User-Scoped Cart Storage
function getActiveEmailFromBrowser(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('sensein_user');
    if (raw) {
      const u = JSON.parse(raw);
      if (u?.email && typeof u.email === 'string') {
        return u.email.trim().toLowerCase();
      }
    }
  } catch (e) {}
  return null;
}

function getCartStorageKey(email?: string | null): string {
  const cleanEmail =
    email && typeof email === 'string' && email.trim()
      ? email.trim().toLowerCase()
      : getActiveEmailFromBrowser();

  if (cleanEmail) {
    return `sensein_cart_user_${cleanEmail}`;
  }
  return 'sensein_cart_guest';
}

interface StoredCartData {
  items: CartItem[];
  couponCode: string;
  discountAmount: number;
}

function readStoredCart(email?: string | null): StoredCartData {
  if (typeof window === 'undefined') {
    return { items: [], couponCode: '', discountAmount: 0 };
  }
  try {
    const key = getCartStorageKey(email);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        return {
          items: parsed.items,
          couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : '',
          discountAmount: typeof parsed.discountAmount === 'number' ? parsed.discountAmount : 0,
        };
      }
    }
  } catch (e) {}
  return { items: [], couponCode: '', discountAmount: 0 };
}

function persistCart(
  email: string | null | undefined,
  data: { items: CartItem[]; couponCode: string; discountAmount: number }
) {
  if (typeof window === 'undefined') return;
  try {
    const key = getCartStorageKey(email);
    localStorage.setItem(
      key,
      JSON.stringify({
        items: data.items,
        couponCode: data.couponCode,
        discountAmount: data.discountAmount,
        updatedAt: Date.now(),
      })
    );
  } catch (e) {}
}

const initialEmail = getActiveEmailFromBrowser();
const initialData = readStoredCart(initialEmail);

export const useCartStore = create<CartStore>((set, get) => ({
  items: initialData.items,
  activeUserEmail: initialEmail,
  isOpen: false,
  isCartBouncing: false,
  couponCode: initialData.couponCode,
  discountAmount: initialData.discountAmount,
  couponError: null,
  stockError: null,
  milestonesConfig: getCartMilestonesFromStorage(),

  setMilestonesConfig: (config: CartMilestonesConfig) => {
    set({ milestonesConfig: config });
  },

  clearStockError: () => set({ stockError: null }),

  triggerCartBounce: () => {
    set({ isCartBouncing: true });
    setTimeout(() => {
      set({ isCartBouncing: false });
    }, 700);
  },

  switchUserCart: (newUserEmail: string | null) => {
    const currentEmail = get().activeUserEmail;
    const currentItems = get().items || [];

    // 1. Save current active cart before switching
    if (currentEmail) {
      persistCart(currentEmail, {
        items: currentItems,
        couponCode: get().couponCode,
        discountAmount: get().discountAmount,
      });
    }

    const cleanNewEmail =
      newUserEmail && typeof newUserEmail === 'string' && newUserEmail.trim()
        ? newUserEmail.trim().toLowerCase()
        : null;

    // 2. Load the target user's cart from their specific storage key
    const targetData = readStoredCart(cleanNewEmail);

    // 3. When transitioning from Guest -> Authenticated User, merge guest bag items so checkout doesn't drop them
    if (!currentEmail && cleanNewEmail && currentItems.length > 0) {
      const mergedMap = new Map<string, CartItem>();
      for (const item of targetData.items || []) {
        mergedMap.set(`${item.id}::${item.size}`, { ...item });
      }
      for (const guestItem of currentItems) {
        const key = `${guestItem.id}::${guestItem.size}`;
        const existing = mergedMap.get(key);
        const cap =
          typeof guestItem.maxStock === 'number'
            ? guestItem.maxStock
            : typeof existing?.maxStock === 'number'
            ? existing.maxStock
            : undefined;
        if (existing) {
          const combinedQty = existing.quantity + guestItem.quantity;
          existing.quantity = typeof cap === 'number' ? Math.max(1, Math.min(cap, combinedQty)) : combinedQty;
          if (typeof cap === 'number') existing.maxStock = cap;
        } else {
          mergedMap.set(key, { ...guestItem });
        }
      }
      const mergedItems = Array.from(mergedMap.values());
      const activeCoupon = get().couponCode || targetData.couponCode || '';
      const activeDiscount = get().couponCode ? get().discountAmount : (targetData.discountAmount || 0);

      persistCart(cleanNewEmail, {
        items: mergedItems,
        couponCode: activeCoupon,
        discountAmount: activeDiscount,
      });
      // Clear guest storage once merged
      persistCart(null, { items: [], couponCode: '', discountAmount: 0 });

      set({
        activeUserEmail: cleanNewEmail,
        items: mergedItems,
        couponCode: activeCoupon,
        discountAmount: activeDiscount,
        couponError: null,
      });
      if (activeCoupon) {
        get().applyCouponAsync(activeCoupon);
      }
      return;
    }

    set({
      activeUserEmail: cleanNewEmail,
      items: targetData.items,
      couponCode: targetData.couponCode,
      discountAmount: targetData.discountAmount,
      couponError: null,
    });
  },

  syncWithCurrentUser: () => {
    const browserEmail = getActiveEmailFromBrowser();
    if (get().activeUserEmail !== browserEmail) {
      get().switchUserCart(browserEmail);
    }
  },

  addItem: (product, quantity = 1, openDrawer = false): CartActionResult => {
    const { items, activeUserEmail } = get();
    const requestedQty = Math.max(1, Math.floor(Number(quantity) || 1));
    const productSize = product.size || '250ml';

    const existingWithStock = items.find(
      (i) => i.id === product.id && typeof i.maxStock === 'number',
    );
    const rawStock =
      typeof product.stock === 'number' && !isNaN(product.stock)
        ? Math.max(0, Math.floor(product.stock))
        : existingWithStock?.maxStock;

    const effectiveMaxStock = rawStock;
    const currentTotalForProduct = items
      .filter((item) => item.id === product.id)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (typeof effectiveMaxStock === 'number') {
      if (effectiveMaxStock <= 0) {
        const msg = `"${product.name}" is currently Out of Stock.`;
        set({ stockError: msg });
        return { ok: false, reason: msg };
      }
      const remaining = Math.max(0, effectiveMaxStock - currentTotalForProduct);
      if (remaining <= 0) {
        const msg = `Only ${effectiveMaxStock} unit${effectiveMaxStock === 1 ? '' : 's'} of "${product.name}" available in stock (already in your bag).`;
        set({ stockError: msg });
        return { ok: false, reason: msg };
      }
    }

    const qtyToAdd =
      typeof effectiveMaxStock === 'number'
        ? Math.min(requestedQty, Math.max(0, effectiveMaxStock - currentTotalForProduct))
        : requestedQty;

    if (qtyToAdd <= 0) {
      const msg = `"${product.name}" cannot exceed available stock.`;
      set({ stockError: msg });
      return { ok: false, reason: msg };
    }

    const existingIndex = items.findIndex(
      (item) => item.id === product.id && item.size === productSize,
    );

    let updatedItems: CartItem[];
    if (existingIndex > -1) {
      updatedItems = items.map((item, idx) =>
        idx === existingIndex
          ? {
              ...item,
              quantity: item.quantity + qtyToAdd,
              ...(typeof effectiveMaxStock === 'number'
                ? { maxStock: effectiveMaxStock, inStock: effectiveMaxStock > 0 }
                : {}),
            }
          : item.id === product.id && typeof effectiveMaxStock === 'number'
          ? { ...item, maxStock: effectiveMaxStock, inStock: effectiveMaxStock > 0 }
          : item,
      );
    } else {
      updatedItems = [
        ...items.map((item) =>
          item.id === product.id && typeof effectiveMaxStock === 'number'
            ? { ...item, maxStock: effectiveMaxStock, inStock: effectiveMaxStock > 0 }
            : item,
        ),
        {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          mrp: product.mrp,
          quantity: qtyToAdd,
          size: productSize,
          image:
            product.image ||
            'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/mask-1.jpg',
          category: product.category,
          ...(typeof effectiveMaxStock === 'number'
            ? { maxStock: effectiveMaxStock, inStock: effectiveMaxStock > 0 }
            : {}),
        },
      ];
    }

    const cappedNotice =
      typeof effectiveMaxStock === 'number' && qtyToAdd < requestedQty
        ? `Added ${qtyToAdd} unit${qtyToAdd === 1 ? '' : 's'} (maximum ${effectiveMaxStock} available in stock).`
        : null;

    set({ items: updatedItems, isOpen: openDrawer, stockError: cappedNotice });
    persistCart(activeUserEmail, {
      items: updatedItems,
      couponCode: get().couponCode,
      discountAmount: get().discountAmount,
    });

    // Recalculate coupon if applied
    if (get().couponCode) {
      get().applyCoupon(get().couponCode);
    }

    return {
      ok: true,
      addedQuantity: qtyToAdd,
      ...(cappedNotice ? { reason: cappedNotice } : {}),
    };
  },

  removeItem: (id: string, size?: string) => {
    const updatedItems = get().items.filter(
      (item) => !(item.id === id && (!size || item.size === size)),
    );
    set({ items: updatedItems, stockError: null });
    persistCart(get().activeUserEmail, {
      items: updatedItems,
      couponCode: get().couponCode,
      discountAmount: get().discountAmount,
    });
    if (get().couponCode) {
      get().applyCoupon(get().couponCode);
    }
  },

  updateQuantity: (id: string, delta: number, size?: string): CartActionResult => {
    const { items, activeUserEmail } = get();
    const targetItem = items.find(
      (item) => item.id === id && (!size || item.size === size),
    );
    if (!targetItem) {
      return { ok: false, reason: 'Item not found in bag.' };
    }

    const siblingMax = items.find(
      (i) => i.id === id && typeof i.maxStock === 'number',
    )?.maxStock;
    const effectiveMaxStock =
      typeof targetItem.maxStock === 'number'
        ? targetItem.maxStock
        : siblingMax;

    const currentTotalForProduct = items
      .filter((item) => item.id === id)
      .reduce((sum, item) => sum + item.quantity, 0);

    let appliedDelta = delta;
    if (delta > 0 && typeof effectiveMaxStock === 'number') {
      if (effectiveMaxStock <= 0) {
        const msg = `"${targetItem.name}" is currently Out of Stock.`;
        set({ stockError: msg });
        return { ok: false, reason: msg };
      }
      const remaining = Math.max(0, effectiveMaxStock - currentTotalForProduct);
      if (remaining <= 0) {
        const msg = `Maximum ${effectiveMaxStock} unit${effectiveMaxStock === 1 ? '' : 's'} of "${targetItem.name}" available in stock.`;
        set({ stockError: msg });
        return { ok: false, reason: msg };
      }
      appliedDelta = Math.min(delta, remaining);
    }

    const updatedItems = items
      .map((item) => {
        if (item.id === id && (!size || item.size === size)) {
          const newQuantity = item.quantity + appliedDelta;
          return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    set({ items: updatedItems, stockError: null });
    persistCart(activeUserEmail, {
      items: updatedItems,
      couponCode: get().couponCode,
      discountAmount: get().discountAmount,
    });
    if (get().couponCode) {
      get().applyCoupon(get().couponCode);
    }

    return { ok: true, addedQuantity: appliedDelta };
  },

  setItemExactQuantity: (id: string, quantity: number, size?: string) => {
    const { items, activeUserEmail } = get();
    const clampedTarget = Math.max(0, Math.floor(Number(quantity) || 0));
    const updatedItems = items
      .map((item) => {
        if (item.id === id && (!size || item.size === size)) {
          return clampedTarget > 0 ? { ...item, quantity: clampedTarget } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    set({ items: updatedItems, stockError: null });
    persistCart(activeUserEmail, {
      items: updatedItems,
      couponCode: get().couponCode,
      discountAmount: get().discountAmount,
    });
    if (get().couponCode) {
      get().applyCoupon(get().couponCode);
    }
  },

  syncCartStock: (liveProducts: Array<any>) => {
    if (!Array.isArray(liveProducts) || liveProducts.length === 0) return;
    const { items, activeUserEmail } = get();
    if (items.length === 0) return;

    const findMatch = (item: CartItem) =>
      liveProducts.find((p) => {
        if (!p) return false;
        const pId = String(p.id || p._id || '').trim();
        const pSlug = String(p.slug || '').trim().toLowerCase();
        const itemSlug = String(item.slug || '').trim().toLowerCase();
        const pName = String(p.name || '').trim().toLowerCase();
        const itemName = String(item.name || '').trim().toLowerCase();
        return (
          (pId && pId === item.id) ||
          (pSlug && itemSlug && pSlug === itemSlug) ||
          (pName && itemName && pName === itemName)
        );
      });

    let changed = false;
    const updatedItems = items.map((item) => {
      const matched = findMatch(item);
      if (!matched) return item;

      const rawStock =
        typeof matched.stock === 'number' && !isNaN(matched.stock)
          ? Math.max(0, Math.floor(matched.stock))
          : 50;

      const effectiveMaxStock = rawStock;
      const effectiveInStock = effectiveMaxStock > 0;

      if (item.maxStock !== effectiveMaxStock || item.inStock !== effectiveInStock) {
        changed = true;
        return {
          ...item,
          maxStock: effectiveMaxStock,
          inStock: effectiveInStock,
        };
      }
      return item;
    });

    if (changed) {
      set({ items: updatedItems });
      persistCart(activeUserEmail, {
        items: updatedItems,
        couponCode: get().couponCode,
        discountAmount: get().discountAmount,
      });
    }
  },

  clearCart: () => {
    const currentEmail = get().activeUserEmail;
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(getCartStorageKey(currentEmail));
      } catch (e) {}
    }
    set({ items: [], couponCode: '', discountAmount: 0, couponError: null });
  },

  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

  applyCouponAsync: async (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    const subtotal = get().getSubtotal();
    const email = get().activeUserEmail;

    if (!cleanCode) {
      set({ couponError: 'Please enter a valid coupon code', couponCode: '', discountAmount: 0 });
      persistCart(email, { items: get().items, couponCode: '', discountAmount: 0 });
      return false;
    }

    try {
      const res = await validateCouponApi(cleanCode, subtotal);
      if (res && res.valid) {
        const verifiedDiscount = Math.max(0, Number(res.discountAmount || 0));
        set({
          couponCode: cleanCode,
          discountAmount: verifiedDiscount,
          couponError: null,
        });
        persistCart(email, { items: get().items, couponCode: cleanCode, discountAmount: verifiedDiscount });
        return true;
      }

      const reason = res?.error || 'Invalid coupon code or minimum order requirement not met.';
      set({
        couponError: reason,
        couponCode: '',
        discountAmount: 0,
      });
      persistCart(email, { items: get().items, couponCode: '', discountAmount: 0 });
      return false;
    } catch {
      set({
        couponError: 'Unable to validate coupon right now. Please try again.',
        couponCode: '',
        discountAmount: 0,
      });
      persistCart(email, { items: get().items, couponCode: '', discountAmount: 0 });
      return false;
    }
  },

  applyCoupon: (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      set({ couponError: 'Please enter a valid coupon code', couponCode: '', discountAmount: 0 });
      return false;
    }
    get().applyCouponAsync(cleanCode);
    return true;
  },

  removeCoupon: () => {
    set({ couponCode: '', discountAmount: 0, couponError: null });
    persistCart(get().activeUserEmail, {
      items: get().items,
      couponCode: '',
      discountAmount: 0,
    });
  },

  getSubtotal: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },

  getTotalDiscount: () => {
    return get().discountAmount;
  },

  getShippingFee: () => {
    const subtotal = get().getSubtotal();
    if (subtotal === 0) return 0;
    return subtotal >= 999 ? 0 : 99;
  },

  getFinalTotal: () => {
    const subtotal = get().getSubtotal();
    const discount = get().discountAmount;
    const shipping = get().getShippingFee();
    return Math.max(0, subtotal - discount + shipping);
  },

  getItemCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  },

  getMilestones: () => {
    const subtotal = get().getSubtotal();
    const config = get().milestonesConfig || DEFAULT_CART_MILESTONES;
    const rawTiers = config.tiers && config.tiers.length > 0 ? config.tiers : DEFAULT_CART_MILESTONES.tiers;

    // Ensure tiers are sorted by price threshold ascending
    const sortedRawTiers = [...rawTiers].sort((a, b) => Number(a.threshold) - Number(b.threshold));

    const milestones: Milestone[] = sortedRawTiers.map((t, idx) => {
      const threshold = Number(t.threshold) || DEFAULT_CART_MILESTONES.tiers[idx]?.threshold || 999;
      return {
        id: t.id || `tier-${idx + 1}`,
        threshold,
        subtitle: t.subtitle || DEFAULT_CART_MILESTONES.tiers[idx]?.subtitle || `${idx + 1} Products`,
        cardLabel: t.cardLabel || DEFAULT_CART_MILESTONES.tiers[idx]?.cardLabel || 'Gift',
        reward: t.reward || DEFAULT_CART_MILESTONES.tiers[idx]?.reward || '',
        rewardValue: Number(t.rewardValue) || DEFAULT_CART_MILESTONES.tiers[idx]?.rewardValue || 299,
        // Milestone gift card is unlocked strictly when cart total amount reaches or exceeds the threshold
        unlocked: subtotal >= threshold,
      };
    });

    let nextMilestone: Milestone | null = null;
    let amountNeededForNext = 0;
    let currentTierIndex = 0;

    for (let i = 0; i < milestones.length; i++) {
      if (subtotal < milestones[i].threshold) {
        nextMilestone = milestones[i];
        amountNeededForNext = Math.max(0, milestones[i].threshold - subtotal);
        currentTierIndex = i;
        break;
      }
    }

    if (!nextMilestone && milestones.length > 0) {
      currentTierIndex = milestones.length;
    }

    // Segmented progress bar calculation across all tier nodes
    let progressPercentage = 0;
    const N = milestones.length;
    if (N > 0 && subtotal > 0) {
      const segmentWidth = 100 / N;

      if (subtotal < milestones[0].threshold) {
        // Below the first milestone (e.g. ₹699 of ₹999)
        const ratio = subtotal / Math.max(1, milestones[0].threshold);
        progressPercentage = Math.min(Math.round(segmentWidth), Math.max(1, Math.round(ratio * segmentWidth)));
      } else if (subtotal >= milestones[N - 1].threshold) {
        // Reached or passed the highest milestone (e.g. ₹2999+)
        progressPercentage = 100;
      } else {
        // Between milestones (e.g. between ₹999 and ₹1399)
        for (let i = 0; i < N - 1; i++) {
          const currentT = milestones[i].threshold;
          const nextT = milestones[i + 1].threshold;
          if (subtotal >= currentT && subtotal < nextT) {
            const segRatio = (subtotal - currentT) / Math.max(1, nextT - currentT);
            const pct = (i + 1) * segmentWidth + segRatio * segmentWidth;
            progressPercentage = Math.min(100, Math.round(pct));
            break;
          }
        }
      }
    }

    return {
      milestones,
      nextMilestone,
      amountNeededForNext,
      productsNeededForNext: amountNeededForNext, // for backward compatibility
      currentTierIndex,
      progressPercentage,
    };
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('sensein-cart-milestones-updated', (e: any) => {
    if (e?.detail) {
      useCartStore.getState().setMilestonesConfig(e.detail);
    }
  });

  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key === 'sensein_cart_milestones_config' && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        if (parsed && Array.isArray(parsed.tiers)) {
          useCartStore.getState().setMilestonesConfig(parsed);
        }
      } catch (_) {}
    }
  });
}
