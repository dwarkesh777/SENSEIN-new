import { BadRequestException, Logger } from '@nestjs/common';
import { Model } from 'mongoose';
import { ProductDocument } from './product.schema';

export interface RequestedOrderItem {
  id?: string;
  productId?: string;
  slug?: string;
  name?: string;
  size?: string;
  price?: number;
  mrp?: number;
  image?: string;
  quantity?: number;
  qty?: number;
  isRecoveryPlaceholder?: boolean;
}

export interface VerifiedOrderPricing {
  verifiedItems: Array<{
    id: string;
    productId: string;
    slug: string;
    name: string;
    size?: string;
    image?: string;
    price: number;
    mrp: number;
    quantity: number;
  }>;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
}

interface AggregatedDemand {
  product: any;
  requestedQty: number;
  requestedSizes: Set<string>;
}

export async function findMatchingCatalogProduct(
  productModel: Model<ProductDocument>,
  item: RequestedOrderItem,
): Promise<any | null> {
  const candidates = [item?.id, item?.productId, item?.slug]
    .map((v) => String(v || '').trim())
    .filter(Boolean);

  if (candidates.length > 0) {
    const orConditions: any[] = [
      { id: { $in: candidates } },
      { slug: { $in: candidates } },
    ];
    for (const c of candidates) {
      if (/^[0-9a-fA-F]{24}$/.test(c)) {
        orConditions.push({ _id: c });
      }
    }
    const matched = await productModel.findOne({ $or: orConditions }).lean().catch(() => null);
    if (matched) return matched;
  }

  const name = String(item?.name || '').trim();
  if (name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matched = await productModel
      .findOne({ name: { $regex: new RegExp(`^${escaped}$`, 'i') } })
      .lean()
      .catch(() => null);
    if (matched) return matched;
  }

  return null;
}

export function getEffectiveProductStock(
  productDoc: any,
  _requestedSizes?: Set<string> | string,
): { availableStock: number; isOutOfStock: boolean; reason?: string } {
  if (!productDoc) {
    return { availableStock: 0, isOutOfStock: true, reason: 'Product not found' };
  }

  const rawStock =
    typeof productDoc.stock === 'number' && !isNaN(productDoc.stock)
      ? Math.max(0, Math.floor(productDoc.stock))
      : 50;

  if (rawStock <= 0) {
    return {
      availableStock: 0,
      isOutOfStock: true,
      reason: `"${productDoc.name}" is currently Out of Stock.`,
    };
  }

  return {
    availableStock: rawStock,
    isOutOfStock: false,
  };
}

function parsePositiveIntegerQty(item: RequestedOrderItem, strictValidation: boolean): number {
  const raw = item.quantity ?? item.qty;
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num <= 0) {
    if (strictValidation) {
      throw new BadRequestException(
        `Invalid quantity for "${item?.name || item?.id || 'product'}". Quantity must be a positive whole number.`,
      );
    }
    return 0;
  }
  return num;
}

async function aggregateCatalogDemand(
  productModel: Model<ProductDocument>,
  items: RequestedOrderItem[],
  strictValidation: boolean = false,
): Promise<Map<string, AggregatedDemand>> {
  const demandMap = new Map<string, AggregatedDemand>();

  for (const item of items || []) {
    if (!item || item.isRecoveryPlaceholder) continue;
    const qty = parsePositiveIntegerQty(item, strictValidation);
    if (qty <= 0) continue;

    const matched = await findMatchingCatalogProduct(productModel, item);
    if (!matched || !matched._id) {
      if (strictValidation) {
        throw new BadRequestException(
          `Product "${item?.name || item?.id || 'item'}" was not found in our live catalog.`,
        );
      }
      continue;
    }

    const key = matched._id.toString();
    const existing = demandMap.get(key);
    const sizeStr = String(item.size || '').trim();

    if (existing) {
      existing.requestedQty += qty;
      if (sizeStr) existing.requestedSizes.add(sizeStr);
    } else {
      demandMap.set(key, {
        product: matched,
        requestedQty: qty,
        requestedSizes: sizeStr ? new Set([sizeStr]) : new Set<string>(),
      });
    }
  }

  return demandMap;
}

export async function verifyAndComputeOrderPricing(
  productModel: Model<ProductDocument> | undefined,
  items: RequestedOrderItem[],
  rawCouponCode?: string,
  db?: any,
  customerEmail?: string,
  userId?: string,
): Promise<VerifiedOrderPricing> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new BadRequestException('Order must contain at least one product.');
  }

  if (!productModel) {
    throw new BadRequestException('Catalog service unavailable to verify product pricing.');
  }

  const verifiedItems: VerifiedOrderPricing['verifiedItems'] = [];

  for (const item of items) {
    if (!item || item.isRecoveryPlaceholder) {
      throw new BadRequestException('Invalid item entry in order.');
    }
    const qty = parsePositiveIntegerQty(item, true);
    const matched = await findMatchingCatalogProduct(productModel, item);
    if (!matched || !matched._id) {
      throw new BadRequestException(
        `Product "${item?.name || item?.id || 'item'}" is no longer available in our catalog.`,
      );
    }

    const reqSize = String(item.size || '').trim();
    let unitPrice = Number(matched.price);
    let unitMrp = Number(matched.mrp ?? matched.price);

    if (reqSize && Array.isArray(matched.variants)) {
      const matchedVariant = matched.variants.find(
        (v: any) => String(v?.size || '').trim().toLowerCase() === reqSize.toLowerCase(),
      );
      if (matchedVariant && Number(matchedVariant.price) > 0) {
        unitPrice = Number(matchedVariant.price);
        unitMrp = Number(matchedVariant.mrp ?? matchedVariant.price);
      }
    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new BadRequestException(`Invalid catalog price configuration for "${matched.name}".`);
    }

    verifiedItems.push({
      id: String(matched.id || matched._id),
      productId: matched._id.toString(),
      slug: String(matched.slug || ''),
      name: String(matched.name || item.name || 'SENSEIN Product'),
      ...(reqSize || matched.netVolume ? { size: reqSize || String(matched.netVolume) } : {}),
      ...(Array.isArray(matched.images) && matched.images[0]
        ? { image: String(matched.images[0]) }
        : item.image
        ? { image: String(item.image) }
        : {}),
      price: Number(unitPrice.toFixed(2)),
      mrp: Number((Number.isFinite(unitMrp) && unitMrp > 0 ? unitMrp : unitPrice).toFixed(2)),
      quantity: qty,
    });
  }

  const subtotal = Number(
    verifiedItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2),
  );

  // Validate stock across all verified line items (combined across variants per product)
  await validateOrderItemsStock(productModel, verifiedItems, true);

  let discount = 0;
  let couponCode: string | undefined;
  const cleanCode = String(rawCouponCode || '').trim().toUpperCase();

  if (cleanCode) {
    if (!db) {
      throw new BadRequestException('Unable to validate coupon code at this time.');
    }
    const coupon = await db.collection('coupons').findOne({ code: cleanCode });
    if (!coupon) {
      throw new BadRequestException(`Coupon code '${cleanCode}' is invalid.`);
    }
    const now = new Date();
    if (String(coupon.status || '').toUpperCase() !== 'ACTIVE') {
      throw new BadRequestException(`Coupon code '${cleanCode}' is not active.`);
    }
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      throw new BadRequestException(`Coupon code '${cleanCode}' is not yet active.`);
    }
    if (coupon.validUntil && now > new Date(coupon.validUntil)) {
      throw new BadRequestException(`Coupon code '${cleanCode}' has expired.`);
    }
    if (Number(coupon.usageLimit || 0) > 0 && Number(coupon.usageCount || 0) >= Number(coupon.usageLimit)) {
      throw new BadRequestException(`Coupon code '${cleanCode}' redemption limit has been reached.`);
    }
    if (Number(coupon.minOrderValue || 0) > 0 && subtotal < Number(coupon.minOrderValue)) {
      throw new BadRequestException(
        `Coupon '${cleanCode}' requires a minimum cart value of ₹${Number(coupon.minOrderValue).toLocaleString('en-IN')}.`,
      );
    }

    const perUserLimit = Number(coupon.perUserLimit || 0);
    if (perUserLimit > 0 && (customerEmail || userId)) {
      const userOrCond: any[] = [];
      if (customerEmail) {
        const cleanEmail = customerEmail.trim().toLowerCase();
        userOrCond.push({ 'customer.email': cleanEmail });
      }
      if (userId) {
        userOrCond.push({ userId });
      }
      if (userOrCond.length > 0) {
        const userRedemptions = await db.collection('orders').countDocuments({
          $or: userOrCond,
          couponCode: cleanCode,
          paymentStatus: 'PAID',
          orderStatus: { $ne: 'CANCELLED' },
        });
        if (userRedemptions >= perUserLimit) {
          throw new BadRequestException(
            `You have already reached the per-customer redemption limit for coupon '${cleanCode}'.`,
          );
        }
      }
    }

    if (String(coupon.discountType || '').toUpperCase() === 'PERCENTAGE') {
      const pct = Math.min(100, Math.max(0, Number(coupon.discountValue || 0)));
      discount = Math.round((subtotal * pct) / 100);
      if (Number(coupon.maxDiscountAmount || 0) > 0) {
        discount = Math.min(discount, Number(coupon.maxDiscountAmount));
      }
    } else {
      discount = Math.min(Math.max(0, Number(coupon.discountValue || 0)), subtotal);
    }
    couponCode = cleanCode;
  }

  const shippingFee = subtotal >= 999 ? 0 : 99;
  const total = Math.max(1, Number((subtotal - discount + shippingFee).toFixed(2)));

  return {
    verifiedItems,
    subtotal,
    discount,
    ...(couponCode ? { couponCode } : {}),
    shippingFee,
    total,
  };
}

export async function validateOrderItemsStock(
  productModel: Model<ProductDocument> | undefined,
  items: RequestedOrderItem[],
  strictValidation: boolean = true,
): Promise<void> {
  if (!productModel || !Array.isArray(items) || items.length === 0) return;

  const demandMap = await aggregateCatalogDemand(productModel, items, strictValidation);
  for (const demand of demandMap.values()) {
    const { availableStock, isOutOfStock, reason } = getEffectiveProductStock(
      demand.product,
      demand.requestedSizes,
    );

    if (isOutOfStock || availableStock <= 0) {
      throw new BadRequestException(
        reason || `"${demand.product.name}" is currently Out of Stock.`,
      );
    }

    if (demand.requestedQty > availableStock) {
      throw new BadRequestException(
        `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} of "${demand.product.name}" available in stock (you requested ${demand.requestedQty}).`,
      );
    }
  }
}

export async function deductInventoryForOrder(
  productModel: Model<ProductDocument> | undefined,
  orderModel: Model<any>,
  orderId: any,
  items: RequestedOrderItem[],
  logger?: Logger,
): Promise<boolean> {
  if (!productModel || !orderModel || !orderId || !Array.isArray(items) || items.length === 0) {
    return false;
  }

  const demandMap = await aggregateCatalogDemand(productModel, items, false);
  if (demandMap.size === 0) {
    return false;
  }

  // Atomic one-time lock on Order document so webhooks + client verify never double-deduct stock
  const lockDoc = await orderModel
    .findOneAndUpdate(
      { _id: orderId, stockDeducted: { $ne: true } },
      { $set: { stockDeducted: true } },
      { new: false },
    )
    .catch(() => null);

  if (!lockDoc) {
    return false;
  }

  for (const [productId, demand] of demandMap.entries()) {
    const qty = demand.requestedQty;
    if (qty <= 0) continue;

    // Decrement when enough stock exists; clamp to 0 cleanly if an async edge case exhausted stock
    const decremented: any = await productModel
      .findOneAndUpdate(
        { _id: productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true },
      )
      .lean()
      .catch(() => null);

    if (decremented) {
      const nextStock = Math.max(0, Number(decremented.stock ?? 0));
      if (nextStock <= 0) {
        await productModel
          .updateOne({ _id: productId }, { $set: { stock: 0, inStock: false } })
          .catch(() => undefined);
      } else if (decremented.inStock === false) {
        await productModel
          .updateOne({ _id: productId }, { $set: { inStock: true } })
          .catch(() => undefined);
      }
      logger?.log(
        `Stock deducted: "${demand.product.name}" -${qty} -> ${nextStock} remaining`,
      );
    } else {
      await productModel
        .updateOne({ _id: productId }, { $set: { stock: 0, inStock: false } })
        .catch(() => undefined);
      logger?.warn(
        `Stock clamped to 0 (Out of Stock) after purchase of "${demand.product.name}" (qty=${qty})`,
      );
    }
  }

  return true;
}

export async function restoreInventoryForCancelledOrder(
  productModel: Model<ProductDocument> | undefined,
  orderModel: Model<any>,
  orderId: any,
  items: RequestedOrderItem[],
  logger?: Logger,
): Promise<boolean> {
  if (!productModel || !orderModel || !orderId || !Array.isArray(items) || items.length === 0) {
    return false;
  }

  const lockDoc = await orderModel
    .findOneAndUpdate(
      { _id: orderId, stockDeducted: true, stockRestored: { $ne: true } },
      { $set: { stockRestored: true } },
      { new: false },
    )
    .catch(() => null);

  if (!lockDoc) {
    return false;
  }

  const demandMap = await aggregateCatalogDemand(productModel, items, false);
  for (const [productId, demand] of demandMap.entries()) {
    const qty = demand.requestedQty;
    if (qty <= 0) continue;

    if (typeof demand.product?.stock === 'number' && !isNaN(demand.product.stock)) {
      await productModel
        .findOneAndUpdate(
          { _id: productId },
          { $inc: { stock: qty }, $set: { inStock: true } },
          { new: true },
        )
        .catch(() => undefined);
    } else {
      const nextStock = 50 + qty;
      await productModel
        .findOneAndUpdate(
          { _id: productId },
          { $set: { stock: nextStock, inStock: true } },
          { new: true },
        )
        .catch(() => undefined);
    }

    logger?.log(`Stock restored on cancellation: "${demand.product.name}" +${qty}`);
  }

  return true;
}
