import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { Order, OrderDocument } from './order.schema';
import { CreateOrderDto, UpdateOrderDetailsDto } from './orders.dto';
import { ShippingService } from '../shipping/shipping.service';
import { MailService } from '../mail/mail.service';
import { Product, ProductDocument } from '../products/product.schema';
import {
  validateOrderItemsStock,
  deductInventoryForOrder,
  restoreInventoryForCancelledOrder,
} from '../products/stock.util';
import { escapeHtml, escapeRegex } from '../common/http-security';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customer: any;
  items: any[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: 'PAID' | 'PENDING' | 'FAILED';
  orderStatus: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  cashfreeOrderId?: string;
  cashfreePaymentId?: string;
  awbNumber?: string;
  carrier?: string;
  trackingUrl?: string;
  shipment?: any;
  needsAddressConfirmation?: boolean;
  recoveryNote?: string;
  recoveredFromCashfree?: boolean;
  hiddenFromAdmin?: boolean;
  createdAt: string;
  freeGifts: string[];
}

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);
  private ordersStore = new Map<string, OrderRecord>();

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    private readonly shippingService: ShippingService,
    private readonly mailService: MailService,
    @Optional()
    @InjectModel(Product.name)
    private readonly productModel?: Model<ProductDocument>,
  ) {}

  async onModuleInit() {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEEDS !== 'true') {
      return;
    }
    try {
      const count = await this.orderModel.countDocuments();
      if (count === 0) {
        const seedOrders = [
          {
            orderNumber: 'SEN-2026-89021',
            userId: 'aarav.singhania@gmail.com',
            customer: {
              name: 'Aarav Singhania',
              email: 'aarav.singhania@gmail.com',
              phone: '+91 98201 44552',
              address: 'Penthouse 4B, Imperial Towers, Tardeo',
              city: 'Mumbai',
              state: 'Maharashtra',
              pincode: '400034',
            },
            items: [
              {
                id: 'sensein-serum-01',
                name: 'French Plum Ente Super-Gloss Hair Serum',
                price: 1499,
                quantity: 1,
                image: 'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/serum-1.jpg',
              },
              {
                id: 'sensein-mask-01',
                name: 'Keratin Bond Intense Restorative Hair Mask',
                price: 1999,
                quantity: 1,
                image: 'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/mask-1.jpg',
              },
            ],
            subtotal: 3498,
            discount: 0,
            shippingFee: 0,
            total: 3498,
            paymentMethod: 'Prepaid (Cashfree)',
            paymentStatus: 'PAID',
            orderStatus: 'CONFIRMED',
            carrier: 'Delhivery Express Priority',
            freeGifts: ['Silk Hair Wrap (Complimentary)'],
          },
          {
            orderNumber: 'SEN-2026-77341',
            userId: 'meera.kapoor@outlook.com',
            customer: {
              name: 'Meera Kapoor',
              email: 'meera.kapoor@outlook.com',
              phone: '+91 98110 33214',
              address: 'A-14 Friends Colony East',
              city: 'New Delhi',
              state: 'Delhi',
              pincode: '110065',
            },
            items: [
              {
                id: 'sensein-shampoo-01',
                name: 'Biomimetic Cellular Hair Growth Shampoo',
                price: 1299,
                quantity: 2,
                image: 'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/shampoo-1.jpg',
              },
            ],
            subtotal: 2598,
            discount: 0,
            shippingFee: 0,
            total: 2598,
            paymentMethod: 'Prepaid (Cashfree)',
            paymentStatus: 'PAID',
            orderStatus: 'CONFIRMED',
            carrier: 'Delhivery Express Priority',
            freeGifts: [],
          },
        ];
        await this.orderModel.insertMany(seedOrders);
        this.logger.log('Initial orders seeded into MongoDB Atlas.');
      }
    } catch (err: any) {
      this.logger.warn(`Failed to seed orders: ${err.message}`);
    }
  }

  private formatSavedOrder(doc: any): OrderRecord {
    const awb = doc.awbNumber || doc.shipment?.awb;
    return {
      id: doc._id?.toString() || doc.id || doc.orderNumber,
      orderNumber: doc.orderNumber,
      customer: doc.customer,
      items: doc.items || [],
      subtotal: doc.subtotal,
      discount: doc.discount,
      couponCode: doc.couponCode,
      shippingFee: doc.shippingFee,
      total: doc.total,
      paymentMethod: doc.paymentMethod,
      paymentStatus: doc.paymentStatus as any,
      orderStatus: (doc.orderStatus || 'PENDING_CONFIRMATION') as any,
      cashfreeOrderId: doc.cashfreeOrderId,
      cashfreePaymentId: doc.cashfreePaymentId,
      awbNumber: awb,
      carrier: doc.carrier,
      trackingUrl:
        doc.trackingUrl ||
        doc.shipment?.trackingUrl ||
        (awb ? `https://www.delhivery.com/track/package/${awb}` : undefined),
      needsAddressConfirmation: Boolean(doc.needsAddressConfirmation),
      recoveryNote: doc.recoveryNote,
      recoveredFromCashfree: Boolean(doc.recoveredFromCashfree),
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : doc.createdAt || new Date().toISOString(),
      freeGifts: doc.freeGifts || [],
    };
  }

  async create(dto: CreateOrderDto): Promise<OrderRecord> {
    const cleanCfOrderId = dto.cashfreeOrderId ? String(dto.cashfreeOrderId).trim() || undefined : undefined;
    const cleanCfPaymentId = dto.cashfreePaymentId ? String(dto.cashfreePaymentId).trim() || undefined : undefined;
    const explicitPaymentStatus = String(dto.paymentStatus || '').trim().toUpperCase();

    if (['FAILED', 'USER_DROPPED', 'CANCELLED'].includes(explicitPaymentStatus)) {
      throw new BadRequestException(`Cannot create order for ${explicitPaymentStatus} payment.`);
    }

    const finalUserId =
      dto.userId ||
      dto.customer?.userId ||
      (dto.customer?.email ? String(dto.customer.email).toLowerCase().trim() : undefined);

    const isPlaceholderCust = (cust: any) =>
      !cust?.address || cust.address === 'Address Missing - Confirm with Customer' || !cust.pincode;
    const isPlaceholderItems = (items: any) =>
      !Array.isArray(items) || items.length === 0 || items.some((i: any) => Boolean(i?.isRecoveryPlaceholder));

    const dedupOrConditions: any[] = [];
    if (cleanCfOrderId) dedupOrConditions.push({ cashfreeOrderId: cleanCfOrderId });
    if (cleanCfPaymentId) dedupOrConditions.push({ cashfreePaymentId: cleanCfPaymentId });

    if (dedupOrConditions.length > 0) {
      const existing: any = await this.orderModel.findOne({ $or: dedupOrConditions });
      if (existing) {
        const patch: Record<string, any> = {};
        if (cleanCfOrderId && !existing.cashfreeOrderId) patch.cashfreeOrderId = cleanCfOrderId;
        if (cleanCfPaymentId && !existing.cashfreePaymentId) patch.cashfreePaymentId = cleanCfPaymentId;
        if (explicitPaymentStatus === 'PAID' && existing.paymentStatus !== 'PAID') {
          patch.paymentStatus = 'PAID';
        }
        if (isPlaceholderCust(existing.customer) && dto.customer && !isPlaceholderCust(dto.customer)) {
          patch.customer = { ...dto.customer, userId: finalUserId };
          patch.needsAddressConfirmation = false;
          patch.recoveryNote = undefined;
        }
        if (isPlaceholderItems(existing.items) && !isPlaceholderItems(dto.items)) {
          patch.items = dto.items;
          patch.subtotal = dto.subtotal;
          patch.discount = dto.discount;
          patch.shippingFee = dto.shippingFee;
          if (dto.couponCode) patch.couponCode = dto.couponCode;
          if (Array.isArray(dto.freeGifts)) patch.freeGifts = dto.freeGifts;
        }

        const merged =
          Object.keys(patch).length > 0
            ? await this.orderModel.findByIdAndUpdate(existing._id, { $set: patch }, { new: true })
            : existing;

        const record = this.formatSavedOrder(merged || existing);
        this.ordersStore.set(record.id, record);
        this.ordersStore.set(record.orderNumber, record);
        return record;
      }
    }

    const paymentStatusResolved =
      explicitPaymentStatus || ((dto.paymentMethod || '').toLowerCase() === 'cod' ? 'PENDING' : 'PAID');

    await validateOrderItemsStock(this.productModel, dto.items);

    const baseOrderData: any = {
      userId: finalUserId,
      customer: {
        ...dto.customer,
        userId: finalUserId,
      },
      items: dto.items,
      subtotal: dto.subtotal,
      discount: dto.discount,
      ...(dto.couponCode ? { couponCode: dto.couponCode } : {}),
      shippingFee: dto.shippingFee,
      total: dto.total,
      paymentMethod: dto.paymentMethod || 'cashfree',
      paymentStatus: paymentStatusResolved,
      orderStatus: 'PENDING_CONFIRMATION',
      ...(cleanCfOrderId ? { cashfreeOrderId: cleanCfOrderId } : {}),
      ...(cleanCfPaymentId ? { cashfreePaymentId: cleanCfPaymentId } : {}),
      carrier: 'Delhivery Express Priority',
      freeGifts: dto.freeGifts || [],
      needsAddressConfirmation: false,
    };

    let createdOrder: any = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const orderNumber = `SEN-${new Date().getFullYear()}-${crypto.randomInt(10000, 100000)}`;
      try {
        createdOrder = await this.orderModel.create({
          ...baseOrderData,
          orderNumber,
        });
        break;
      } catch (err: any) {
        if (err?.code === 11000 && cleanCfOrderId) {
          const raceExisting = await this.orderModel.findOne({ cashfreeOrderId: cleanCfOrderId });
          if (raceExisting) {
            const record = this.formatSavedOrder(raceExisting);
            this.ordersStore.set(record.id, record);
            this.ordersStore.set(record.orderNumber, record);
            return record;
          }
        }
        if (err?.code === 11000 && err?.keyPattern?.orderNumber && attempt < 2) {
          continue;
        }
        this.logger.error(`MongoDB order storage failed: ${err?.message}`);
        throw new InternalServerErrorException(
          `Failed to save order in database: ${err?.message || 'unknown error'}`,
        );
      }
    }

    if (!createdOrder) {
      throw new InternalServerErrorException('Failed to allocate unique order number.');
    }

    await deductInventoryForOrder(
      this.productModel,
      this.orderModel,
      createdOrder._id,
      createdOrder.items || [],
      this.logger,
    );

    const savedId = createdOrder._id.toString();
    this.logger.log(
      `Order successfully stored in MongoDB Atlas: ${createdOrder.orderNumber} (ID: ${savedId}) [PENDING_CONFIRMATION]`,
    );

    const orderRecord = this.formatSavedOrder(createdOrder);
    this.ordersStore.set(savedId, orderRecord);
    this.ordersStore.set(orderRecord.orderNumber, orderRecord);

    return orderRecord;
  }

  async getShipmentForActor(
    idOrNumber: string,
    authUser: any,
    isAdmin: boolean,
  ): Promise<any> {
    const isObjectId = idOrNumber && /^[0-9a-fA-F]{24}$/.test(idOrNumber);
    const query: any = { $or: [{ orderNumber: idOrNumber }, { id: idOrNumber }] };
    if (isObjectId) query.$or.push({ _id: idOrNumber });

    const order: any = await this.orderModel.findOne(query).lean();
    if (!order) {
      throw new NotFoundException(`Order ${idOrNumber} not found.`);
    }

    if (!isAdmin) {
      const callerEmail = String(authUser?.email || '').trim().toLowerCase();
      const callerSub = String(authUser?.sub || '').trim();
      const orderEmail = String(order.customer?.email || '').trim().toLowerCase();
      const orderUserId = String(order.userId || order.customer?.userId || '').trim();
      const isOwner =
        (callerEmail && orderEmail && callerEmail === orderEmail) ||
        (callerSub && orderUserId && callerSub === orderUserId);
      if (!isOwner) {
        throw new ForbiddenException('You do not have permission to view this order shipment.');
      }
    }

    return this.getShipment(idOrNumber);
  }

  /**
   * Get complete real-time shipment information for an order
   */
  async getShipment(idOrNumber: string): Promise<any> {
    const isObjectId = idOrNumber && idOrNumber.match(/^[0-9a-fA-F]{24}$/);
    const query: any = { $or: [{ orderNumber: idOrNumber }, { id: idOrNumber }] };
    if (isObjectId) query.$or.push({ _id: idOrNumber });

    const order = await this.orderModel.findOne(query).lean();
    if (!order) {
      throw new NotFoundException(`Order ${idOrNumber} not found.`);
    }

    const resolvedAwb = order.awbNumber || order.shipment?.awb;
    if (resolvedAwb) {
      const tracking = await this.shippingService.trackShipment(resolvedAwb);
      return {
        orderId: order.orderNumber,
        awb: resolvedAwb,
        courier: tracking.courier || order.carrier || 'Delhivery Express Priority',
        status: tracking.status || order.orderStatus || 'In Transit',
        trackingUrl: tracking.trackingUrl || `https://www.delhivery.com/track/package/${resolvedAwb}`,
        currentLocation: tracking.currentLocation || null,
        estimatedDelivery: tracking.estimatedDelivery || null,
        origin: tracking.origin || null,
        destination: tracking.destination || null,
        message: tracking.message || (tracking.events?.length ? 'In Transit' : 'Shipment created. Tracking updates will appear after the first scan.'),
        events: tracking.events || [],
        lastSyncedAt: new Date(),
      };
    }

    const rawStatus = String(order.orderStatus || '').toUpperCase();
    return {
      orderId: order.orderNumber,
      awb: null,
      courier: order.carrier || 'Delhivery Express Priority',
      status:
        rawStatus === 'PENDING_CONFIRMATION' || rawStatus === 'PENDING'
          ? 'Pending Confirmation'
          : order.orderStatus || 'Confirmed',
      trackingUrl: null,
      currentLocation: null,
      estimatedDelivery: null,
      message: 'Shipment tracking will be available after the order is confirmed and an AWB is generated.',
      events: [],
    };
  }

  async findOne(idOrNumber: string): Promise<OrderRecord> {
    try {
      const isObjectId = idOrNumber.match(/^[0-9a-fA-F]{24}$/);
      const query: any = { $or: [{ orderNumber: idOrNumber }] };
      if (isObjectId) query.$or.push({ _id: idOrNumber });

      const dbOrder = await this.orderModel.findOne(query).lean();
      if (dbOrder) {
        return {
          ...(dbOrder as any),
          id: (dbOrder as any)._id?.toString() || idOrNumber,
        };
      }
    } catch (e) {}

    const localOrder = this.ordersStore.get(idOrNumber);
    if (!localOrder) {
      throw new NotFoundException(`Order not found: ${idOrNumber}`);
    }
    return localOrder;
  }

  async findAll(filter?: {
    search?: string;
    status?: string;
    includeHidden?: boolean;
  }): Promise<any[]> {
    try {
      const query: any = {};

      if (!filter?.includeHidden) {
        query.hiddenFromAdmin = { $ne: true };
      }

      if (filter?.status && filter.status.toUpperCase() !== 'ALL') {
        const s = escapeRegex(filter.status.trim().toUpperCase().replace(/\s+/g, '_'));
        if (s === 'SHIPPED') {
          query.orderStatus = { $in: ['SHIPPED', 'DISPATCHED', 'shipped', 'dispatched'] };
        } else if (s === 'PENDING_CONFIRMATION' || s === 'PENDING') {
          query.orderStatus = {
            $in: [/^PENDING_CONFIRMATION$/i, /^PENDING CONFIRMATION$/i, /^PENDING$/i],
          };
        } else {
          query.orderStatus = { $regex: new RegExp(`^${s}$`, 'i') };
        }
      }

      if (filter?.search && filter.search.trim() !== '') {
        const term = escapeRegex(filter.search.trim());
        const regex = { $regex: term, $options: 'i' };
        const searchConditions: any[] = [
          { orderNumber: regex },
          { awbNumber: regex },
          { 'customer.name': regex },
          { 'customer.phone': regex },
          { 'customer.city': regex },
          { 'customer.email': regex },
        ];
        if (term.match(/^[0-9a-fA-F]{24}$/)) {
          searchConditions.push({ _id: term });
        }
        query.$or = searchConditions;
      }

      const list = await this.orderModel.find(query).sort({ createdAt: -1 }).lean();
      if (list && list.length > 0) {
        return list.map((ord: any) => {
          const awb = ord.awbNumber || ord.shipment?.awb;
          return {
            ...ord,
            id: ord._id?.toString() || ord.orderNumber,
            hiddenFromAdmin: Boolean(ord.hiddenFromAdmin),
            ...(awb
              ? {
                  awbNumber: awb,
                  trackingUrl:
                    ord.trackingUrl ||
                    ord.shipment?.trackingUrl ||
                    `https://www.delhivery.com/track/package/${awb}`,
                }
              : {}),
          };
        });
      } else if (Object.keys(query).length > 0) {
        return [];
      }
    } catch (e: any) {
      this.logger.warn(`Error querying orders from MongoDB Atlas: ${e.message}`);
    }

    // Fallback to in-memory store if DB is unreachable
    let result = Array.from(this.ordersStore.values());
    if (!filter?.includeHidden) {
      result = result.filter((o) => !o.hiddenFromAdmin);
    }
    if (filter?.status && filter.status.toUpperCase() !== 'ALL') {
      const s = filter.status.trim().toUpperCase().replace(/\s+/g, '_');
      result = result.filter((o) => {
        const ordStatus = (o.orderStatus || '').toUpperCase().replace(/\s+/g, '_');
        if (s === 'SHIPPED') {
          return ordStatus === 'SHIPPED' || ordStatus === 'DISPATCHED';
        }
        if (s === 'PENDING_CONFIRMATION' || s === 'PENDING') {
          return ordStatus === 'PENDING_CONFIRMATION' || ordStatus === 'PENDING';
        }
        return ordStatus === s;
      });
    }
    if (filter?.search && filter.search.trim() !== '') {
      const term = filter.search.trim().toLowerCase();
      result = result.filter(
        (o) =>
          (o.orderNumber || '').toLowerCase().includes(term) ||
          (o.awbNumber || '').toLowerCase().includes(term) ||
          (o.customer?.name || '').toLowerCase().includes(term) ||
          (o.customer?.phone || '').toLowerCase().includes(term) ||
          (o.customer?.city || '').toLowerCase().includes(term),
      );
    }
    return result;
  }

  async setAdminVisibility(ids: string[], hidden: boolean): Promise<any> {
    const cleanIds = Array.from(
      new Set((Array.isArray(ids) ? ids : []).map((id) => String(id || '').trim()).filter(Boolean)),
    );
    if (cleanIds.length === 0) {
      throw new BadRequestException('Please select at least one order.');
    }

    const objectIds = cleanIds.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
    const conditions: any[] = [{ orderNumber: { $in: cleanIds } }];
    if (objectIds.length > 0) {
      conditions.push({ _id: { $in: objectIds } });
    }

    const hideFlag = Boolean(hidden);
    const result = await this.orderModel.updateMany(
      { $or: conditions },
      {
        $set: {
          hiddenFromAdmin: hideFlag,
          hiddenFromAdminAt: hideFlag ? new Date() : null,
        },
      },
    );

    for (const [key, rec] of this.ordersStore.entries()) {
      if (cleanIds.includes(key) || cleanIds.includes(rec.id) || cleanIds.includes(rec.orderNumber)) {
        rec.hiddenFromAdmin = hideFlag;
      }
    }

    this.logger.log(
      `Admin visibility updated (${hideFlag ? 'hidden' : 'restored'}) for ${result.modifiedCount ?? cleanIds.length} order(s) without deleting from MongoDB.`,
    );

    return {
      success: true,
      hidden: hideFlag,
      matchedCount: result.matchedCount ?? 0,
      modifiedCount: result.modifiedCount ?? 0,
      deletedFromDatabase: false,
    };
  }

  async findByUser(userIdOrEmail: string): Promise<any[]> {
    try {
      const cleanRaw = String(userIdOrEmail || '').trim();
      const normalized = cleanRaw.toLowerCase();
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(cleanRaw);

      const escapedEmail = escapeRegex(normalized);
      const conditions: any[] = [
        { 'customer.email': normalized },
        { 'customer.email': new RegExp(`^${escapedEmail}$`, 'i') },
        { userId: cleanRaw },
        { 'customer.userId': cleanRaw },
      ];
      if (isObjectId) {
        conditions.push({ userId: cleanRaw });
      }

      const list = await this.orderModel
        .find({ $or: conditions })
        .sort({ createdAt: -1 })
        .lean();

      if (list && list.length > 0) {
        return list.map((ord: any) => {
          const awb = ord.awbNumber || ord.shipment?.awb;
          return {
            ...ord,
            id: ord._id?.toString() || ord.orderNumber,
            ...(awb
              ? {
                  awbNumber: awb,
                  trackingUrl:
                    ord.trackingUrl ||
                    ord.shipment?.trackingUrl ||
                    `https://www.delhivery.com/track/package/${awb}`,
                }
              : {}),
          };
        });
      }
    } catch (e: any) {
      this.logger.warn(`Error querying user orders from MongoDB: ${e.message}`);
    }

    const normalized = userIdOrEmail.toLowerCase().trim();
    return Array.from(this.ordersStore.values())
      .filter(
        (ord) =>
          ord.customer?.email?.toLowerCase() === normalized ||
          ord.customer?.userId === userIdOrEmail,
      )
      .reverse();
  }

  private async sendOrderStatusEmail(
    order: any,
    newStatus: 'SHIPPED' | 'DELIVERED' | 'CANCELLED',
  ): Promise<boolean> {
    const recipientEmail = (order?.customer?.email || '').trim();
    if (!recipientEmail || !this.mailService.isConfigured()) return false;

    const orderNumber = escapeHtml(order.orderNumber || order.id);
    const customerName = escapeHtml(order.customer?.name || 'Valued Patron');
    const safeCarrier = escapeHtml(order.carrier || 'Delhivery Express Priority');
    const awbRaw = String(order.awbNumber || order.shipment?.awb || '').trim();
    const awb = escapeHtml(awbRaw);
    const rawTrackingUrl = String(
      order.trackingUrl ||
        order.shipment?.trackingUrl ||
        (awbRaw ? `https://www.delhivery.com/track/package/${awbRaw}` : ''),
    ).trim();
    const trackingUrl = /^https:\/\//i.test(rawTrackingUrl) ? escapeHtml(rawTrackingUrl) : '';

    let subject = `Order Update (${order.orderNumber || order.id}) — SENSEIN PROFESSIONAL`;
    let headline = `Your order ${orderNumber} status is updated`;
    let detailHtml = '';

    if (newStatus === 'SHIPPED') {
      subject = `Dispatched: Order ${order.orderNumber || order.id} is on the way — SENSEIN PROFESSIONAL`;
      headline = `Your Order Has Been Dispatched`;
      detailHtml = `
        <p>Great news! Your order <strong>${orderNumber}</strong> has been handed over to <strong>${safeCarrier}</strong>.</p>
        ${awb ? `<p><strong>Tracking ID (AWB):</strong> <code style="background:#FAF7F5;padding:3px 8px;border:1px solid #EAE5E0;border-radius:4px;">${awb}</code></p>` : ''}
        ${trackingUrl ? `<p><a href="${trackingUrl}" style="display:inline-block;padding:10px 18px;background:#5A3859;color:#ffffff;text-decoration:none;border-radius:4px;font-weight:bold;">Track Package Live</a></p>` : ''}
      `;
    } else if (newStatus === 'DELIVERED') {
      subject = `Delivered: Order ${order.orderNumber || order.id} — SENSEIN PROFESSIONAL`;
      headline = `Your Order Has Been Delivered`;
      detailHtml = `
        <p>Your order <strong>${orderNumber}</strong> has been delivered${awb ? ` (AWB: <strong>${awb}</strong>)` : ''}. We hope you enjoy your SENSEIN PROFESSIONAL formulations!</p>
        <p>Need assistance? Reply to <a href="mailto:senseinindia2024@gmail.com">senseinindia2024@gmail.com</a> or call <strong>1800 891 0710</strong>.</p>
      `;
    } else if (newStatus === 'CANCELLED') {
      subject = `Order Cancelled (${order.orderNumber || order.id}) — SENSEIN PROFESSIONAL`;
      headline = `Order Cancellation Confirmation`;
      const isPaid = String(order.paymentStatus || '').toUpperCase() === 'PAID';
      detailHtml = `
        <p>Your order <strong>${orderNumber}</strong> has been marked as <strong>Cancelled</strong>.</p>
        ${isPaid ? `<p>For your prepaid order of <strong>₹${Number(order.total || 0).toLocaleString('en-IN')}</strong>, eligible refunds are processed back to your original payment method after verification (typically 5–7 business days).</p>` : ''}
        <p>Questions? Contact us at <a href="mailto:senseinindia2024@gmail.com">senseinindia2024@gmail.com</a> or <strong>1800 891 0710</strong>.</p>
      `;
    }

    try {
      await this.mailService.sendMail({
        to: recipientEmail,
        subject,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #EAE5E0;border-radius:8px;color:#1A1A1A;">
            <p style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5A3859;font-weight:bold;margin:0 0 8px;">SENSEIN PROFESSIONAL</p>
            <h2 style="margin:0 0 12px;color:#1A1A1A;">${headline}</h2>
            <p>Dear ${customerName},</p>
            ${detailHtml}
            <hr style="border:none;border-top:1px solid #EAE5E0;margin:20px 0;" />
            <p style="font-size:12px;color:#666;">Olive Enterprises / Sitaram Cosmetics • Mota Varachha, Surat, Gujarat – 394101</p>
          </div>
        `,
      });
      return true;
    } catch (err: any) {
      this.logger.warn(`Failed sending order status email for ${orderNumber}: ${err.message}`);
      return false;
    }
  }

  async updateStatus(idOrNumber: string, status: string): Promise<any> {
    if (!status || typeof status !== 'string') {
      throw new BadRequestException('Order status is required.');
    }
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrNumber);
    const query: any = { $or: [{ orderNumber: idOrNumber }] };
    if (isObjectId) query.$or.push({ _id: idOrNumber });

    const normalizedStatusRaw = status.trim().toUpperCase().replace(/\s+/g, '_');
    const normalizedStatus =
      normalizedStatusRaw === 'PENDING' ? 'PENDING_CONFIRMATION' : normalizedStatusRaw;

    if (
      !['PENDING_CONFIRMATION', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].includes(
        normalizedStatus,
      )
    ) {
      throw new BadRequestException(`Unsupported order status: ${normalizedStatus}`);
    }

    const existingDb: any = await this.orderModel.findOne(query).lean().catch(() => null);
    const existing = existingDb || this.ordersStore.get(idOrNumber);

    if (!existing) {
      throw new NotFoundException(`Order not found: ${idOrNumber}`);
    }

    const actions: string[] = [];
    const existingAwb = String(existing.awbNumber || existing.shipment?.awb || '').trim();
    const prevStatus = String(existing.orderStatus || '').trim().toUpperCase().replace(/\s+/g, '_');
    const isCod = (existing.paymentMethod || '').toLowerCase().includes('cod');

    if (normalizedStatus === 'PENDING_CONFIRMATION' && existingAwb) {
      throw new BadRequestException(
        `Cannot revert order ${existing.orderNumber || idOrNumber} to Pending Confirmation after AWB ${existingAwb} is generated.`,
      );
    }

    if (
      (normalizedStatus === 'CONFIRMED' || normalizedStatus === 'SHIPPED') &&
      !isCod &&
      String(existing.paymentStatus || '').toUpperCase() !== 'PAID'
    ) {
      throw new BadRequestException(
        `Prepaid order ${existing.orderNumber || idOrNumber} cannot move to ${normalizedStatus} while paymentStatus is ${existing.paymentStatus || 'PENDING'}.`,
      );
    }

    // Re-opening a cancelled order must re-validate and re-deduct stock if stock was restored
    if (prevStatus === 'CANCELLED' && normalizedStatus !== 'CANCELLED' && existing.stockRestored) {
      await validateOrderItemsStock(this.productModel, existing.items || [], true);
      await this.orderModel
        .updateOne(
          { _id: existing._id },
          { $set: { stockDeducted: false, stockRestored: false } },
        )
        .catch(() => undefined);
      await deductInventoryForOrder(
        this.productModel,
        this.orderModel,
        existing._id,
        existing.items || [],
        this.logger,
      );
      actions.push('Stock re-allocated');
    }

    if (normalizedStatus === 'CANCELLED') {
      if (existingAwb && prevStatus !== 'DELIVERED') {
        const cancelRes = await this.shippingService.cancelShipment(existingAwb);
        actions.push(cancelRes.message);
      }
      if (prevStatus !== 'CANCELLED' && prevStatus !== 'DELIVERED') {
        const restored = await restoreInventoryForCancelledOrder(
          this.productModel,
          this.orderModel,
          existing._id,
          existing.items || [],
          this.logger,
        );
        if (restored) {
          actions.push('Stock restored');
        }
      }
    }

    const updateSet: Record<string, any> = { orderStatus: normalizedStatus };
    if (existing.shipment && (normalizedStatus === 'DELIVERED' || normalizedStatus === 'CANCELLED')) {
      updateSet['shipment.status'] =
        normalizedStatus === 'DELIVERED' ? 'Delivered' : 'Cancelled';
      updateSet['shipment.lastSyncedAt'] = new Date();
    }

    const updated = await this.orderModel
      .findOneAndUpdate(query, { $set: updateSet }, { new: true })
      .lean();

    if (updated && prevStatus !== normalizedStatus) {
      if (normalizedStatus === 'CONFIRMED') {
        actions.push(existingAwb ? `AWB ${existingAwb} active` : 'Confirmed by Admin — ready for AWB generation');
      } else if (normalizedStatus === 'SHIPPED') {
        if (existingAwb) actions.push(`AWB ${existingAwb} active`);
        const emailed = await this.sendOrderStatusEmail(updated, 'SHIPPED');
        actions.push(emailed ? 'Dispatch email sent' : 'Dispatch status saved');
      } else if (normalizedStatus === 'DELIVERED') {
        const emailed = await this.sendOrderStatusEmail(updated, 'DELIVERED');
        actions.push(emailed ? 'Delivery email sent' : 'Marked Delivered');
      } else if (normalizedStatus === 'CANCELLED') {
        const emailed = await this.sendOrderStatusEmail(updated, 'CANCELLED');
        if (emailed) actions.push('Cancellation email sent');
      }
    }

    const actionMessage =
      actions.length > 0
        ? `Order ${existing.orderNumber || idOrNumber} -> ${normalizedStatus.replace(/_/g, ' ')} (${actions.join(' • ')})`
        : `Order ${existing.orderNumber || idOrNumber} updated to ${normalizedStatus.replace(/_/g, ' ')}`;

    if (updated) {
      this.logger.log(`Order status updated in MongoDB Atlas: ${actionMessage}`);
      return {
        ...updated,
        id: (updated as any)._id?.toString() || (updated as any).orderNumber,
        actionMessage,
      };
    }

    throw new NotFoundException(`Order not found: ${idOrNumber}`);
  }

  async updateOrderDetails(
    idOrNumber: string,
    dto: UpdateOrderDetailsDto,
  ): Promise<any> {
    const isObjectId = idOrNumber.match(/^[0-9a-fA-F]{24}$/);
    const query: any = { $or: [{ orderNumber: idOrNumber }] };
    if (isObjectId) query.$or.push({ _id: idOrNumber });

    const existing: any = await this.orderModel.findOne(query).lean().catch(() => null);
    if (!existing) {
      throw new NotFoundException(`Order not found: ${idOrNumber}`);
    }

    const existingAwb = String(existing.awbNumber || existing.shipment?.awb || '').trim();
    if (existingAwb && existingAwb !== 'BD-PENDING' && !existingAwb.startsWith('PENDING')) {
      throw new BadRequestException(
        `Cannot overwrite shipping details after AWB ${existingAwb} is already generated.`,
      );
    }

    const cleanAddr = String(dto.customer?.address || '').trim();
    const cleanCity = String(dto.customer?.city || '').trim();
    const cleanState = String(dto.customer?.state || '').trim();
    const cleanPin = String(dto.customer?.pincode || '').trim();
    const cleanPhoneDigits = String(dto.customer?.phone || '').replace(/\D/g, '');

    if (
      cleanAddr.length < 5 ||
      cleanAddr === 'Address Missing - Confirm with Customer' ||
      cleanCity.length < 2 ||
      cleanState.length < 2 ||
      !/^\d{6}$/.test(cleanPin) ||
      cleanPhoneDigits.length < 10
    ) {
      throw new BadRequestException(
        'Please enter a complete street address, city, state, 6-digit PIN code, and 10-digit phone number.',
      );
    }

    const cleanCustomer: Record<string, any> = {
      ...(existing.customer || {}),
      name: String(dto.customer.name || existing.customer?.name || 'Patron').trim(),
      email: String(dto.customer.email || existing.customer?.email || '').trim(),
      phone: cleanPhoneDigits.slice(-10),
      address: cleanAddr,
      city: cleanCity,
      state: cleanState,
      pincode: cleanPin,
      ...(dto.customer.landmark && dto.customer.landmark.trim()
        ? { landmark: dto.customer.landmark.trim() }
        : {}),
    };
    if (existing.userId || dto.customer.userId) {
      cleanCustomer.userId = dto.customer.userId || existing.userId;
    }

    const updateSet: Record<string, any> = {
      customer: cleanCustomer,
      needsAddressConfirmation: false,
      recoveryNote: null,
    };

    if (Array.isArray(dto.items) && dto.items.length > 0) {
      updateSet.items = dto.items.map((item) => ({
        id: String(item.id || 'sensein-item').trim(),
        name: String(item.name || '').trim(),
        price: Number(item.price || 0),
        quantity: Number(item.quantity || 1),
        ...(item.size ? { size: String(item.size).trim() } : {}),
        ...(item.image ? { image: String(item.image).trim() } : {}),
      }));
    }

    const updated = await this.orderModel
      .findOneAndUpdate(query, { $set: updateSet }, { new: true })
      .lean();

    const formatted = this.formatSavedOrder(updated || { ...existing, ...updateSet });
    this.ordersStore.set(formatted.id, formatted);
    this.ordersStore.set(formatted.orderNumber, formatted);

    this.logger.log(
      `Customer shipping details updated for order ${formatted.orderNumber} by Admin.`,
    );

    return formatted;
  }

  async generateAwb(idOrNumber: string): Promise<any> {
    const isObjectId = idOrNumber.match(/^[0-9a-fA-F]{24}$/);
    const query: any = { $or: [{ orderNumber: idOrNumber }] };
    if (isObjectId) query.$or.push({ _id: idOrNumber });

    const existingDb: any = await this.orderModel.findOne(query).lean().catch(() => null);
    const existing = existingDb || this.ordersStore.get(idOrNumber);

    if (!existing) {
      throw new NotFoundException(`Order not found: ${idOrNumber}`);
    }

    const currentStatus = String(existing.orderStatus || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '_');

    if (currentStatus === 'PENDING_CONFIRMATION' || currentStatus === 'PENDING') {
      throw new BadRequestException(
        'Order is Pending Confirmation. Please confirm the order before generating an AWB.',
      );
    }
    if (currentStatus === 'CANCELLED' || currentStatus === 'CANCELED') {
      throw new BadRequestException('Cannot generate an AWB for a cancelled order.');
    }

    const existingAwb = String(existing.awbNumber || existing.shipment?.awb || '').trim();
    if (existingAwb && existingAwb !== 'BD-PENDING' && !existingAwb.startsWith('PENDING')) {
      const trackingUrl =
        existing.trackingUrl ||
        existing.shipment?.trackingUrl ||
        `https://www.delhivery.com/track/package/${existingAwb}`;
      return {
        success: true,
        alreadyExists: true,
        waybill: existingAwb,
        carrier: existing.carrier || 'Delhivery Express Priority',
        trackingUrl,
        orderStatus: existing.orderStatus || 'SHIPPED',
        order: {
          ...existing,
          id: existing._id?.toString() || existing.id || existing.orderNumber,
          awbNumber: existingAwb,
          trackingUrl,
        },
        message: `AWB ${existingAwb} is already generated for order ${existing.orderNumber || idOrNumber}.`,
      };
    }

    const addr = String(existing.customer?.address || '').trim();
    const city = String(existing.customer?.city || '').trim();
    const state = String(existing.customer?.state || '').trim();
    const pin = String(existing.customer?.pincode || '').trim();
    const phoneDigits = String(existing.customer?.phone || '').replace(/\D/g, '');
    if (
      existing.needsAddressConfirmation ||
      !addr ||
      addr === 'Address Missing - Confirm with Customer' ||
      city.length < 2 ||
      state.length < 2 ||
      phoneDigits.length < 10 ||
      !/^\d{6}$/.test(pin)
    ) {
      throw new BadRequestException(
        'Order is missing complete shipping address, city, state, phone, or 6-digit pincode. Please confirm customer shipping details before generating an AWB.',
      );
    }

    const orderNumber = existing.orderNumber || idOrNumber;
    const isCod = (existing.paymentMethod || '').toLowerCase().includes('cod');
    if (!isCod && String(existing.paymentStatus || '').toUpperCase() !== 'PAID') {
      throw new BadRequestException(
        'Prepaid order payment has not been confirmed as PAID yet. Cannot generate an AWB.',
      );
    }

    const shipRes = await this.shippingService.createShipment(
      {
        orderNumber,
        customerName: existing.customer?.name || 'Patron',
        address: addr,
        pincode: pin,
        city,
        state,
        phone: phoneDigits.slice(-10),
        totalAmount: existing.total || 0,
        paymentMode: isCod ? 'COD' : 'Prepaid',
        codAmount: isCod ? existing.total || 0 : 0,
        items: existing.items || [],
      },
      true,
    );

    const updatedDb: any = await this.orderModel.findOne(query).lean().catch(() => null);
    const updatedOrder = updatedDb
      ? {
          ...updatedDb,
          id: updatedDb._id?.toString() || updatedDb.orderNumber,
        }
      : null;

    if (shipRes?.success && shipRes.waybill) {
      const targetOrder = updatedOrder || {
        ...existing,
        id: existing._id?.toString() || existing.id || orderNumber,
        awbNumber: shipRes.waybill,
        carrier: shipRes.carrier || 'Delhivery Express Priority',
        trackingUrl: shipRes.trackingUrl,
        orderStatus: shipRes.orderStatus || 'SHIPPED',
      };

      const local = this.ordersStore.get(idOrNumber) || this.ordersStore.get(orderNumber);
      if (local) {
        local.awbNumber = shipRes.waybill;
        local.trackingUrl = shipRes.trackingUrl;
        local.carrier = shipRes.carrier || local.carrier;
        local.orderStatus = (shipRes.orderStatus || 'SHIPPED') as any;
        this.ordersStore.set(orderNumber, local);
      }

      if (!shipRes.alreadyExists) {
        await this.sendOrderStatusEmail(targetOrder, 'SHIPPED').catch(() => false);
      }

      return {
        ...shipRes,
        order: targetOrder,
      };
    }

    return {
      ...shipRes,
      order: updatedOrder,
    };
  }
}
