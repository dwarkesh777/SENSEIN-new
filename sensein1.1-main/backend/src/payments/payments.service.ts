import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
  Optional,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import {
  CreateOrderDto,
  ReconcileSettledDto,
  RecoverOrderDto,
  VerifyPaymentDto,
} from './payments.dto';
import { Order, OrderDocument } from '../orders/order.schema';
import {
  PendingCheckout,
  PendingCheckoutDocument,
} from './pending-checkout.schema';
import { Product, ProductDocument } from '../products/product.schema';
import { MailService } from '../mail/mail.service';
import {
  verifyAndComputeOrderPricing,
  deductInventoryForOrder,
  VerifiedOrderPricing,
} from '../products/stock.util';
import {
  escapeHtml,
  normalizeSafeFrontendRedirect,
} from '../common/http-security';

@Injectable()
export class PaymentsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly apiVersion = '2023-08-01';

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(PendingCheckout.name)
    private readonly pendingCheckoutModel: Model<PendingCheckoutDocument>,
    @Optional()
    @InjectModel(Product.name)
    private readonly productModel?: Model<ProductDocument>,
    @Optional() private readonly mailService?: MailService,
  ) {
    const { appId, secretKey, env } = this.getCashfreeConfig();
    if (appId && secretKey) {
      this.logger.log(`Cashfree ${env} gateway configured for App ID: ${appId}`);
    } else {
      this.logger.warn(
        'Cashfree credentials (CASHFREE_APP_ID / CASHFREE_SECRET_KEY) are not configured in environment.',
      );
    }
  }

  async onModuleInit() {
    try {
      const col = this.orderModel.db.collection('processed_webhooks');
      await col.createIndex({ key: 1 }, { unique: true });
      await col.createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
    } catch {
      // Non-fatal index creation notice
    }
  }

  private getCashfreeConfig() {
    const appId = (
      process.env.CASHFREE_APP_ID ||
      process.env.CASHFREE_CLIENT_ID ||
      ''
    ).trim();
    const secretKey = (
      process.env.CASHFREE_SECRET_KEY ||
      process.env.CASHFREE_CLIENT_SECRET ||
      ''
    ).trim();
    const envRaw = (process.env.CASHFREE_ENV || '').trim().toLowerCase();
    const env: 'production' | 'sandbox' =
      envRaw === 'sandbox'
        ? 'sandbox'
        : envRaw === 'production' || secretKey.startsWith('cfsk_ma_prod_')
        ? 'production'
        : 'sandbox';
    const baseUrl =
      env === 'production'
        ? 'https://api.cashfree.com/pg'
        : 'https://sandbox.cashfree.com/pg';

    return { appId, secretKey, env, baseUrl };
  }

  private async cashfreeRequest<T = any>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const { appId, secretKey, baseUrl } = this.getCashfreeConfig();
    if (!appId || !secretKey) {
      this.logger.error(
        'Missing Cashfree backend env vars. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in Vercel/server Environment Variables.',
      );
      throw new InternalServerErrorException(
        'Cashfree payment gateway credentials (CASHFREE_APP_ID / CASHFREE_SECRET_KEY) are not configured on the backend server.',
      );
    }

    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': this.apiVersion,
        'x-client-id': appId,
        'x-client-secret': secretKey,
        ...(init.headers || {}),
      },
    });

    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        data?.message || data?.error?.message || `Cashfree API error (${res.status})`;
      this.logger.error(`Cashfree API failure [${path}]: ${msg}`);
      throw new BadRequestException(msg);
    }

    return data as T;
  }

  async createOrder(dto: CreateOrderDto, authUser?: any) {
    const { env } = this.getCashfreeConfig();
    const orderCurrency = (dto.currency || 'INR').toUpperCase();
    if (orderCurrency !== 'INR') {
      throw new BadRequestException('Only INR currency is supported.');
    }
    const orderId = `SEN_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const draft =
      dto.orderDraft && typeof dto.orderDraft === 'object' ? dto.orderDraft : {};
    const draftCustomer =
      draft.customer && typeof draft.customer === 'object' ? draft.customer : {};
    const notes =
      dto.notes && typeof dto.notes === 'object' ? dto.notes : {};

    const resolvedAddress = String(
      draftCustomer.address || notes.address || '',
    ).trim();
    const resolvedCity = String(draftCustomer.city || notes.city || '').trim();
    const resolvedState = String(draftCustomer.state || notes.state || '').trim();
    const resolvedPincode = String(
      draftCustomer.pincode || notes.pincode || '',
    ).trim();

    if (
      !resolvedAddress ||
      resolvedAddress.length < 5 ||
      resolvedAddress === 'Address Missing - Confirm with Customer' ||
      !resolvedCity ||
      !resolvedState ||
      !/^\d{6}$/.test(resolvedPincode)
    ) {
      throw new BadRequestException(
        'Complete shipping address, city, state, and a valid 6-digit PIN code are required before initiating payment.',
      );
    }

    if (!Array.isArray(draft.items) || draft.items.length === 0) {
      throw new BadRequestException(
        'Your bag items must be attached before initiating payment.',
      );
    }

    const customerEmailPre = String(
      authUser?.email || dto.customerEmail || draftCustomer.email || notes.email || '',
    ).trim().toLowerCase();
    const userIdPre = String(
      authUser?.sub || dto.customerId || draft.userId || draftCustomer.userId || '',
    ).trim() || undefined;

    const verifiedPricing: VerifiedOrderPricing = await verifyAndComputeOrderPricing(
      this.productModel,
      draft.items,
      draft.couponCode,
      this.orderModel.db,
      customerEmailPre,
      userIdPre,
    );

    const requestedAmount = Number(dto.amount);
    if (
      Number.isFinite(requestedAmount) &&
      Math.abs(requestedAmount - verifiedPricing.total) > 1
    ) {
      throw new BadRequestException(
        `Order total mismatch detected (expected ₹${verifiedPricing.total.toLocaleString('en-IN')}). Please refresh your bag and try again.`,
      );
    }

    const orderAmount = verifiedPricing.total;

    const phoneDigits = String(
      dto.customerPhone || draftCustomer.phone || notes.phone || '',
    ).replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      throw new BadRequestException(
        'A valid 10-digit mobile number is required before initiating payment.',
      );
    }
    const customerPhone = phoneDigits.slice(-10);

    const rawCustomerId = String(
      dto.customerId ||
        draft.userId ||
        draftCustomer.userId ||
        notes.userId ||
        dto.customerEmail ||
        draftCustomer.email ||
        notes.email ||
        `cust_${Date.now()}`,
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 45);

    const customerName = String(
      dto.customerName || draftCustomer.name || notes.customerName || '',
    )
      .trim()
      .slice(0, 100);
    if (customerName.length < 2) {
      throw new BadRequestException(
        'Customer full name is required before initiating payment.',
      );
    }

    const customerEmail = String(
      dto.customerEmail || draftCustomer.email || notes.email || '',
    ).trim();
    if (!customerEmail || !customerEmail.includes('@')) {
      throw new BadRequestException(
        'A valid customer email address is required before initiating payment.',
      );
    }

    const backendUrl = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
    const returnUrl = normalizeSafeFrontendRedirect(
      dto.returnUrl,
      '/checkout?cf_order_id={order_id}',
    );

    const notifyUrl = backendUrl.startsWith('https://')
      ? `${backendUrl}/payments/webhook`
      : undefined;

    const orderMeta: Record<string, string> = {};
    if (returnUrl && returnUrl.startsWith('https://')) orderMeta.return_url = returnUrl;
    if (notifyUrl) orderMeta.notify_url = notifyUrl;

    // Persist server-verified checkout draft in MongoDB BEFORE creating Cashfree session
    try {
      await this.persistPendingCheckoutDraft({
        cashfreeOrderId: orderId,
        orderAmount,
        customerName,
        customerEmail,
        customerPhone,
        rawCustomerId,
        dto,
        verifiedPricing,
      });
    } catch (draftErr: any) {
      this.logger.error(
        `Aborting Cashfree session because pending_checkout persistence failed for ${orderId}: ${draftErr?.message}`,
      );
      throw new InternalServerErrorException(
        'Unable to securely store delivery details before payment. Please try again.',
      );
    }

    const payload: Record<string, any> = {
      order_id: orderId,
      order_amount: orderAmount,
      order_currency: orderCurrency,
      customer_details: {
        customer_id: rawCustomerId || `cust_${Date.now()}`,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
      },
      order_note: dto.receipt || 'SENSEIN PROFESSIONAL Order',
    };

    if (Object.keys(orderMeta).length > 0) {
      payload.order_meta = orderMeta;
    }

    let data: any;
    try {
      data = await this.cashfreeRequest<any>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (cfErr: any) {
      await this.pendingCheckoutModel
        .updateOne(
          { cashfreeOrderId: orderId },
          { $set: { status: 'EXPIRED', failureReason: cfErr?.message || 'Cashfree session init failed' } },
        )
        .catch(() => undefined);
      throw cfErr;
    }

    const resolvedCfOrderId = String(data?.order_id || orderId).trim();
    if (data?.cf_order_id || resolvedCfOrderId !== orderId) {
      await this.pendingCheckoutModel
        .updateOne(
          { cashfreeOrderId: orderId },
          {
            $set: {
              cashfreeOrderId: resolvedCfOrderId,
              ...(data?.cf_order_id ? { cfOrderId: String(data.cf_order_id) } : {}),
            },
          },
        )
        .catch(() => undefined);
    }

    return {
      success: true,
      environment: env,
      orderId: data.order_id,
      cfOrderId: data.cf_order_id,
      paymentSessionId: data.payment_session_id,
      orderStatus: data.order_status,
      order: data,
    };
  }

  private cleanOptionalString(val: any): string | undefined {
    if (typeof val !== 'string') return undefined;
    const trimmed = val.trim();
    return trimmed ? trimmed : undefined;
  }

  private isPlaceholderCustomer(customer: any): boolean {
    if (!customer || typeof customer !== 'object') return true;
    const addr = String(customer.address || '').trim();
    const pincode = String(customer.pincode || '').trim();
    return (
      !addr ||
      addr === 'Address Missing - Confirm with Customer' ||
      !pincode
    );
  }

  private isPlaceholderItems(items: any): boolean {
    if (!Array.isArray(items) || items.length === 0) return true;
    return items.some((item: any) => Boolean(item?.isRecoveryPlaceholder));
  }

  private generateOrderNumber(): string {
    return `SEN-${new Date().getFullYear()}-${crypto.randomInt(10000, 100000)}`;
  }

  private formatOrderDocument(doc: any): Record<string, any> {
    if (!doc) return doc;
    return {
      id: doc._id?.toString() || doc.id || doc.orderNumber,
      orderNumber: doc.orderNumber,
      userId: doc.userId,
      customer: doc.customer,
      items: Array.isArray(doc.items) ? doc.items : [],
      subtotal: Number(doc.subtotal ?? doc.total ?? 0),
      discount: Number(doc.discount ?? 0),
      couponCode: doc.couponCode || undefined,
      shippingFee: Number(doc.shippingFee ?? 0),
      total: Number(doc.total ?? 0),
      paymentMethod: doc.paymentMethod || 'cashfree',
      paymentStatus: doc.paymentStatus || 'PAID',
      orderStatus: doc.orderStatus || 'PENDING_CONFIRMATION',
      cashfreeOrderId: doc.cashfreeOrderId || undefined,
      cashfreePaymentId: doc.cashfreePaymentId || undefined,
      cfOrderId: doc.cfOrderId || undefined,
      cashfreeBankReference: doc.cashfreeBankReference || undefined,
      awbNumber: doc.awbNumber || doc.shipment?.awb || undefined,
      carrier: doc.carrier || 'Delhivery Express Priority',
      trackingUrl: doc.trackingUrl || doc.shipment?.trackingUrl || undefined,
      needsAddressConfirmation: Boolean(doc.needsAddressConfirmation),
      recoveryNote: doc.recoveryNote || undefined,
      recoveredFromCashfree: Boolean(doc.recoveredFromCashfree),
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : doc.createdAt || new Date().toISOString(),
      freeGifts: Array.isArray(doc.freeGifts) ? doc.freeGifts : [],
    };
  }

  private async persistPendingCheckoutDraft(params: {
    cashfreeOrderId: string;
    cfOrderId?: string;
    orderAmount: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    rawCustomerId?: string;
    dto: CreateOrderDto;
    verifiedPricing?: VerifiedOrderPricing;
  }): Promise<void> {
    const draft =
      params.dto?.orderDraft && typeof params.dto.orderDraft === 'object'
        ? params.dto.orderDraft
        : {};
    const draftCustomer =
      draft.customer && typeof draft.customer === 'object' ? draft.customer : {};
    const notes =
      params.dto?.notes && typeof params.dto.notes === 'object'
        ? params.dto.notes
        : {};

    const resolvedUserId =
      this.cleanOptionalString(draft.userId) ||
      this.cleanOptionalString(draftCustomer.userId) ||
      this.cleanOptionalString(params.dto?.customerId) ||
      this.cleanOptionalString(notes.userId) ||
      this.cleanOptionalString(params.rawCustomerId) ||
      this.cleanOptionalString(params.customerEmail)?.toLowerCase();

    const landmark = this.cleanOptionalString(draftCustomer.landmark);
    const couponCode =
      params.verifiedPricing?.couponCode || this.cleanOptionalString(draft.couponCode);

    const cleanCustomer: Record<string, any> = {
      name: this.cleanOptionalString(draftCustomer.name) || params.customerName,
      email: this.cleanOptionalString(draftCustomer.email) || params.customerEmail,
      phone: this.cleanOptionalString(draftCustomer.phone) || params.customerPhone,
      address:
        this.cleanOptionalString(draftCustomer.address) ||
        this.cleanOptionalString(notes.address) ||
        '',
      city:
        this.cleanOptionalString(draftCustomer.city) ||
        this.cleanOptionalString(notes.city) ||
        '',
      state:
        this.cleanOptionalString(draftCustomer.state) ||
        this.cleanOptionalString(notes.state) ||
        '',
      pincode:
        this.cleanOptionalString(draftCustomer.pincode) ||
        this.cleanOptionalString(notes.pincode) ||
        '',
    };
    if (landmark) cleanCustomer.landmark = landmark;
    if (resolvedUserId) cleanCustomer.userId = resolvedUserId;

    const cleanItems = params.verifiedPricing
      ? params.verifiedPricing.verifiedItems
      : Array.isArray(draft.items)
      ? draft.items
      : [];
    const total = params.verifiedPricing
      ? params.verifiedPricing.total
      : Number(draft.total ?? params.orderAmount) || params.orderAmount;
    const subtotal = params.verifiedPricing
      ? params.verifiedPricing.subtotal
      : Number(draft.subtotal ?? total) || total;
    const discount = params.verifiedPricing
      ? params.verifiedPricing.discount
      : Number(draft.discount ?? 0) || 0;
    const shippingFee = params.verifiedPricing
      ? params.verifiedPricing.shippingFee
      : Number(draft.shippingFee ?? 0) || 0;
    const freeGifts = Array.isArray(draft.freeGifts)
      ? draft.freeGifts.map((g: any) => String(g)).filter(Boolean)
      : [];

    const updateDoc: Record<string, any> = {
      cashfreeOrderId: params.cashfreeOrderId,
      status: 'PENDING',
      customer: cleanCustomer,
      items: cleanItems,
      subtotal,
      discount,
      shippingFee,
      total,
      freeGifts,
    };
    if (params.cfOrderId) updateDoc.cfOrderId = params.cfOrderId;
    if (resolvedUserId) updateDoc.userId = resolvedUserId;
    if (couponCode) updateDoc.couponCode = couponCode;

    await this.pendingCheckoutModel.findOneAndUpdate(
      { cashfreeOrderId: params.cashfreeOrderId },
      { $set: updateDoc },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  async ensurePaidOrderSaved(params: {
    cashfreeOrderId: string;
    cfOrderId?: string;
    cfPaymentId?: string;
    paymentMethod?: string;
    orderAmount?: number;
    cashfreeCustomer?: any;
    draftOverride?: any;
    paymentTime?: string;
    source?: 'verify' | 'webhook' | 'recovery';
    bankReference?: string;
  }): Promise<{ order: Record<string, any>; created: boolean }> {
    const cleanCfOrderId = String(params.cashfreeOrderId || '').trim();
    if (!cleanCfOrderId) {
      throw new BadRequestException('cashfreeOrderId is required to persist paid order.');
    }

    const cfPaymentId = params.cfPaymentId ? String(params.cfPaymentId).trim() : undefined;
    const pendingDraft: any = await this.pendingCheckoutModel
      .findOne({ cashfreeOrderId: cleanCfOrderId })
      .lean()
      .catch(() => null);

    const override =
      params.draftOverride && typeof params.draftOverride === 'object'
        ? params.draftOverride
        : null;

    const draftSource =
      override && (!this.isPlaceholderCustomer(override.customer) || !this.isPlaceholderItems(override.items))
        ? override
        : pendingDraft || override || null;

    let existingOrder: any = await this.orderModel.findOne({
      $or: [
        { cashfreeOrderId: cleanCfOrderId },
        ...(cfPaymentId ? [{ cashfreePaymentId: cfPaymentId }] : []),
      ],
    });

    if (existingOrder) {
      const updates: Record<string, any> = {
        paymentStatus: 'PAID',
        cashfreeOrderId: cleanCfOrderId,
      };
      if (cfPaymentId) updates.cashfreePaymentId = cfPaymentId;
      if (params.cfOrderId) updates.cfOrderId = String(params.cfOrderId);
      if (params.bankReference) updates.cashfreeBankReference = String(params.bankReference);

      if (draftSource) {
        if (
          this.isPlaceholderCustomer(existingOrder.customer) &&
          draftSource.customer &&
          !this.isPlaceholderCustomer(draftSource.customer)
        ) {
          updates.customer = draftSource.customer;
          updates.needsAddressConfirmation = false;
          updates.recoveryNote = undefined;
        }
        if (
          this.isPlaceholderItems(existingOrder.items) &&
          !this.isPlaceholderItems(draftSource.items)
        ) {
          updates.items = draftSource.items;
          if (draftSource.subtotal !== undefined) updates.subtotal = Number(draftSource.subtotal);
          if (draftSource.discount !== undefined) updates.discount = Number(draftSource.discount);
          if (draftSource.shippingFee !== undefined) updates.shippingFee = Number(draftSource.shippingFee);
          if (draftSource.couponCode) updates.couponCode = String(draftSource.couponCode);
          if (Array.isArray(draftSource.freeGifts)) updates.freeGifts = draftSource.freeGifts;
        }
      }

      const updated = await this.orderModel.findByIdAndUpdate(
        existingOrder._id,
        { $set: updates },
        { new: true },
      );

      if (updates.items && !this.isPlaceholderItems(updates.items)) {
        await deductInventoryForOrder(
          this.productModel,
          this.orderModel,
          existingOrder._id,
          updates.items,
          this.logger,
        );
      }

      await this.recordCouponAndConfirmation(updated || existingOrder);

      await this.pendingCheckoutModel
        .updateOne(
          { cashfreeOrderId: cleanCfOrderId },
          {
            $set: {
              status: 'COMPLETED',
              completedOrderId: existingOrder._id.toString(),
              completedOrderNumber: existingOrder.orderNumber,
              completedAt: new Date(),
            },
          },
        )
        .catch(() => undefined);

      return {
        order: this.formatOrderDocument(updated || existingOrder),
        created: false,
      };
    }

    const cfCust = params.cashfreeCustomer || {};
    const draftCustomer = draftSource?.customer || {};
    const amount = Number(params.orderAmount ?? draftSource?.total ?? 0) || 0;

    const resolvedUserId =
      this.cleanOptionalString(draftSource?.userId) ||
      this.cleanOptionalString(draftCustomer?.userId) ||
      this.cleanOptionalString(cfCust?.customer_id) ||
      this.cleanOptionalString(draftCustomer?.email || cfCust?.customer_email)?.toLowerCase();

    const hasValidDraftAddress = !this.isPlaceholderCustomer(draftCustomer);
    const hasValidDraftItems = !this.isPlaceholderItems(draftSource?.items);
    const missingDetails = !hasValidDraftAddress || !hasValidDraftItems;

    const customer: Record<string, any> = {
      name:
        this.cleanOptionalString(draftCustomer.name) ||
        this.cleanOptionalString(cfCust.customer_name) ||
        'SENSEIN Customer',
      email:
        this.cleanOptionalString(draftCustomer.email) ||
        this.cleanOptionalString(cfCust.customer_email) ||
        '',
      phone:
        this.cleanOptionalString(draftCustomer.phone) ||
        this.cleanOptionalString(cfCust.customer_phone) ||
        '',
      address: hasValidDraftAddress
        ? String(draftCustomer.address).trim()
        : this.cleanOptionalString(draftCustomer.address) ||
          'Address Missing - Confirm with Customer',
      city: this.cleanOptionalString(draftCustomer.city) || '',
      state: this.cleanOptionalString(draftCustomer.state) || '',
      pincode: this.cleanOptionalString(draftCustomer.pincode) || '',
    };
    const draftLandmark = this.cleanOptionalString(draftCustomer.landmark);
    if (draftLandmark) customer.landmark = draftLandmark;
    if (resolvedUserId) customer.userId = resolvedUserId;

    const items = hasValidDraftItems
      ? draftSource.items
      : [
          {
            id: 'cf-recovered-item',
            name: 'Paid Cashfree Order (Confirm Items with Customer)',
            price: amount,
            quantity: 1,
            isRecoveryPlaceholder: true,
          },
        ];

    const missingParts: string[] = [];
    if (!hasValidDraftAddress) missingParts.push('shipping address/city/state/pincode');
    if (!hasValidDraftItems) missingParts.push('product items & coupon breakdown');

    const baseDoc: Record<string, any> = {
      userId: resolvedUserId,
      customer,
      items,
      subtotal: Number(draftSource?.subtotal ?? amount) || amount,
      discount: Number(draftSource?.discount ?? 0) || 0,
      ...(this.cleanOptionalString(draftSource?.couponCode)
        ? { couponCode: this.cleanOptionalString(draftSource?.couponCode) }
        : {}),
      shippingFee: Number(draftSource?.shippingFee ?? 0) || 0,
      total: amount,
      paymentMethod: params.paymentMethod
        ? `Prepaid (Cashfree - ${params.paymentMethod})`
        : 'cashfree',
      paymentStatus: 'PAID',
      orderStatus: 'PENDING_CONFIRMATION',
      cashfreeOrderId: cleanCfOrderId,
      ...(cfPaymentId ? { cashfreePaymentId: cfPaymentId } : {}),
      ...(params.cfOrderId ? { cfOrderId: String(params.cfOrderId) } : {}),
      ...(params.bankReference
        ? { cashfreeBankReference: String(params.bankReference) }
        : {}),
      carrier: 'Delhivery Express Priority',
      freeGifts: Array.isArray(draftSource?.freeGifts) ? draftSource.freeGifts : [],
      needsAddressConfirmation: missingDetails,
      recoveredFromCashfree: params.source === 'recovery',
      ...(missingDetails
        ? {
            recoveryNote: `Created from verified Cashfree payment (${cleanCfOrderId}) without checkout draft. Missing ${missingParts.join(' and ')}; please confirm with customer before dispatching.`,
          }
        : {}),
    };

    if (params.source === 'recovery' && params.paymentTime) {
      const parsedTime = new Date(params.paymentTime);
      if (!Number.isNaN(parsedTime.getTime())) {
        baseDoc.createdAt = parsedTime;
      }
    }

    let savedDoc: any = null;
    const insertToken = crypto.randomUUID();
    for (let attempt = 0; attempt < 3; attempt++) {
      const candidateOrderNumber = this.generateOrderNumber();
      try {
        savedDoc = await this.orderModel.findOneAndUpdate(
          { cashfreeOrderId: cleanCfOrderId },
          {
            $setOnInsert: {
              ...baseDoc,
              orderNumber: candidateOrderNumber,
              insertNonce: insertToken,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        );
        break;
      } catch (err: any) {
        if (err?.code === 11000) {
          const raceExisting = await this.orderModel.findOne({
            cashfreeOrderId: cleanCfOrderId,
          });
          if (raceExisting) {
            savedDoc = raceExisting;
            break;
          }
          if (err?.keyPattern?.orderNumber && attempt < 2) {
            continue;
          }
        }
        throw new InternalServerErrorException(
          `Failed to persist verified Cashfree order ${cleanCfOrderId}: ${err?.message}`,
        );
      }
    }

    if (!savedDoc) {
      throw new InternalServerErrorException(
        `Could not create or locate verified Cashfree order ${cleanCfOrderId}.`,
      );
    }

    const actuallyCreated = Boolean(
      (savedDoc as any)?.insertNonce && (savedDoc as any).insertNonce === insertToken,
    );

    await deductInventoryForOrder(
      this.productModel,
      this.orderModel,
      savedDoc._id,
      savedDoc.items || [],
      this.logger,
    );

    await this.recordCouponAndConfirmation(savedDoc);

    await this.pendingCheckoutModel
      .updateOne(
        { cashfreeOrderId: cleanCfOrderId },
        {
          $set: {
            status: 'COMPLETED',
            completedOrderId: savedDoc._id.toString(),
            completedOrderNumber: savedDoc.orderNumber,
            completedAt: new Date(),
          },
        },
      )
      .catch(() => undefined);

    this.logger.log(
      `Verified Cashfree order persisted in MongoDB Atlas: ${savedDoc.orderNumber} (CF Order: ${cleanCfOrderId}, source=${params.source || 'verify'}, created=${actuallyCreated})`,
    );

    return {
      order: this.formatOrderDocument(savedDoc),
      created: actuallyCreated,
    };
  }

  private async recordCouponAndConfirmation(orderDoc: any): Promise<void> {
    if (!orderDoc || !orderDoc._id) return;

    const cleanCode = this.cleanOptionalString(orderDoc.couponCode)?.toUpperCase();
    if (cleanCode) {
      const couponClaim = await this.orderModel
        .findOneAndUpdate(
          { _id: orderDoc._id, couponUsageRecorded: { $ne: true } },
          { $set: { couponUsageRecorded: true } },
          { new: false },
        )
        .catch(() => null);
      if (couponClaim) {
        await this.orderModel.db
          .collection('coupons')
          .updateOne({ code: cleanCode }, { $inc: { usageCount: 1 } })
          .catch(() => undefined);
      }
    }

    const recipientEmail = String(orderDoc?.customer?.email || '').trim();
    if (
      recipientEmail &&
      this.mailService &&
      typeof this.mailService.isConfigured === 'function' &&
      this.mailService.isConfigured()
    ) {
      const mailClaim = await this.orderModel
        .findOneAndUpdate(
          { _id: orderDoc._id, confirmationEmailSent: { $ne: true } },
          { $set: { confirmationEmailSent: true } },
          { new: false },
        )
        .catch(() => null);

      if (mailClaim) {
        const safeName = escapeHtml(orderDoc.customer?.name || 'Valued Patron');
        const safeOrderNum = escapeHtml(orderDoc.orderNumber || '');
        const itemRows = (Array.isArray(orderDoc.items) ? orderDoc.items : [])
          .filter((i: any) => !i?.isRecoveryPlaceholder)
          .map(
            (i: any) =>
              `<li>${escapeHtml(i.quantity || 1)}× ${escapeHtml(i.name || 'SENSEIN Formulation')} — ₹${Number(i.price || 0).toLocaleString('en-IN')}</li>`,
          )
          .join('');

        await this.mailService
          .sendMail({
            to: recipientEmail,
            subject: `Order Received (${orderDoc.orderNumber}) — SENSEIN PROFESSIONAL`,
            html: `
              <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #EAE5E0;border-radius:8px;color:#1A1A1A;">
                <p style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5A3859;font-weight:bold;margin:0 0 8px;">SENSEIN PROFESSIONAL</p>
                <h2 style="margin:0 0 12px;color:#1A1A1A;">Order Received — Pending Confirmation</h2>
                <p>Dear ${safeName},</p>
                <p>Thank you for your order <strong>${safeOrderNum}</strong> of <strong>₹${Number(orderDoc.total || 0).toLocaleString('en-IN')}</strong>.</p>
                ${itemRows ? `<ul>${itemRows}</ul>` : ''}
                <p>Our concierge team will confirm your order and notify you once your parcel is dispatched.</p>
                <hr style="border:none;border-top:1px solid #EAE5E0;margin:20px 0;" />
                <p style="font-size:12px;color:#666;">Olive Enterprises / Sitaram Cosmetics • Mota Varachha, Surat, Gujarat – 394101</p>
              </div>
            `,
          })
          .catch((err: any) => {
            this.logger.warn(
              `Order confirmation email failed for ${orderDoc.orderNumber}: ${err?.message}`,
            );
          });
      }
    }
  }

  private redactOrderForUnauthenticatedVerify(order: Record<string, any>): Record<string, any> {
    if (!order) return order;
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      couponCode: order.couponCode,
      shippingFee: order.shippingFee,
      total: order.total,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      createdAt: order.createdAt,
      freeGifts: order.freeGifts,
    };
  }

  async verifyPayment(
    dto: VerifyPaymentDto,
    authContext?: { user: any | null; isAdmin: boolean },
  ) {
    const cleanOrderId = (dto.order_id || '').trim();
    if (!cleanOrderId) {
      throw new BadRequestException('Cashfree order_id is required.');
    }

    const [orderData, paymentsData] = await Promise.all([
      this.cashfreeRequest<any>(`/orders/${encodeURIComponent(cleanOrderId)}`, {
        method: 'GET',
      }),
      this.cashfreeRequest<any>(
        `/orders/${encodeURIComponent(cleanOrderId)}/payments`,
        { method: 'GET' },
      ).catch(() => []),
    ]);

    const paymentsList = Array.isArray(paymentsData) ? paymentsData : [];
    const successPayment = paymentsList.find(
      (p: any) => String(p?.payment_status || '').toUpperCase() === 'SUCCESS',
    );
    const latestPayment = successPayment || paymentsList[0];

    const isPaid =
      String(orderData?.order_status || '').toUpperCase() === 'PAID' ||
      Boolean(successPayment);

    if (!isPaid) {
      const reason =
        latestPayment?.payment_message ||
        `Payment not completed (status: ${orderData?.order_status || 'PENDING'})`;
      await this.pendingCheckoutModel
        .updateOne(
          { cashfreeOrderId: cleanOrderId, status: { $ne: 'COMPLETED' } },
          {
            $set: {
              status:
                String(latestPayment?.payment_status || '').toUpperCase() === 'USER_DROPPED'
                  ? 'USER_DROPPED'
                  : 'FAILED',
              failureReason: reason,
            },
          },
        )
        .catch(() => undefined);
      throw new BadRequestException(reason);
    }

    const currency = String(
      orderData?.order_currency || successPayment?.payment_currency || 'INR',
    ).toUpperCase();
    if (currency !== 'INR') {
      throw new BadRequestException(`Unsupported payment currency: ${currency}`);
    }

    const paidAmount = Number(
      orderData?.order_amount ?? successPayment?.payment_amount ?? 0,
    );
    const pendingDraft: any = await this.pendingCheckoutModel
      .findOne({ cashfreeOrderId: cleanOrderId })
      .lean()
      .catch(() => null);
    if (pendingDraft && paidAmount + 0.5 < Number(pendingDraft.total || 0)) {
      throw new BadRequestException(
        'Cashfree payment amount does not match expected order total.',
      );
    }

    const cfPaymentId = String(
      successPayment?.cf_payment_id ||
        dto.cf_payment_id ||
        orderData?.cf_order_id ||
        cleanOrderId,
    );

    const { order: savedOrder } = await this.ensurePaidOrderSaved({
      cashfreeOrderId: cleanOrderId,
      cfOrderId: orderData?.cf_order_id ? String(orderData.cf_order_id) : undefined,
      cfPaymentId,
      paymentMethod: successPayment?.payment_group || 'cashfree',
      orderAmount: paidAmount,
      cashfreeCustomer: orderData?.customer_details,
      paymentTime: successPayment?.payment_completion_time || successPayment?.payment_time,
      source: 'verify',
      bankReference: successPayment?.bank_reference,
    });

    const callerEmail = String(authContext?.user?.email || '').trim().toLowerCase();
    const callerSub = String(authContext?.user?.sub || '').trim();
    const orderEmail = String(savedOrder?.customer?.email || '').trim().toLowerCase();
    const orderUserId = String(savedOrder?.userId || '').trim();
    const canViewFullOrder = Boolean(
      authContext?.isAdmin ||
        (callerEmail && orderEmail && callerEmail === orderEmail) ||
        (callerSub && orderUserId && callerSub === orderUserId),
    );

    return {
      success: true,
      verified: true,
      message: 'Payment verified successfully. Order received and pending admin confirmation.',
      orderId: cleanOrderId,
      cfOrderId: orderData?.cf_order_id,
      paymentId: cfPaymentId,
      orderStatus: orderData?.order_status || 'PAID',
      paymentMethod: successPayment?.payment_group || 'cashfree',
      amount: orderData?.order_amount,
      currency,
      verifiedAt: new Date().toISOString(),
      order: canViewFullOrder
        ? savedOrder
        : this.redactOrderForUnauthenticatedVerify(savedOrder),
    };
  }

  async getPaymentDetails(orderOrPaymentId: string): Promise<any> {
    const cleanId = (orderOrPaymentId || '').trim();
    if (!cleanId) {
      throw new BadRequestException('Order or payment reference ID is required.');
    }

    try {
      const payments = await this.cashfreeRequest<any[]>(
        `/orders/${encodeURIComponent(cleanId)}/payments`,
        { method: 'GET' },
      );
      const list = Array.isArray(payments) ? payments : [];
      const chosen =
        list.find((p) => p?.payment_status === 'SUCCESS') || list[0];
      if (chosen) {
        return {
          success: true,
          payment: {
            id: String(chosen.cf_payment_id || cleanId),
            orderId: chosen.order_id || cleanId,
            amount: chosen.payment_amount,
            currency: chosen.payment_currency || 'INR',
            status: chosen.payment_status,
            method: chosen.payment_group || 'prepaid',
            bankReference: chosen.bank_reference,
            createdAt: chosen.payment_time,
          },
        };
      }
    } catch (err: any) {
      this.logger.warn(`Cashfree payment fetch notice for ${cleanId}: ${err.message}`);
    }

    const dbOrder = await this.orderModel
      .findOne({
        $or: [{ cashfreePaymentId: cleanId }, { cashfreeOrderId: cleanId }],
      })
      .lean();

    if (!dbOrder) {
      throw new NotFoundException(`No Cashfree or order payment record found for '${cleanId}'.`);
    }

    return {
      success: true,
      payment: {
        id: cleanId,
        orderId: dbOrder.cashfreeOrderId || cleanId,
        amount: dbOrder.total,
        currency: 'INR',
        status: dbOrder.paymentStatus || 'PAID',
        method: dbOrder.paymentMethod || 'prepaid',
      },
    };
  }

  async handleWebhook(
    rawBody: string,
    payload: any,
    signature: string,
    timestamp: string,
  ): Promise<any> {
    const { secretKey } = this.getCashfreeConfig();
    if (!secretKey) {
      throw new InternalServerErrorException('Cashfree secret key not configured.');
    }

    if (!signature || !timestamp || !rawBody) {
      throw new BadRequestException('Missing Cashfree webhook signature headers or body');
    }

    const tsRawNum = Number(String(timestamp).trim());
    if (!Number.isFinite(tsRawNum) || tsRawNum <= 0) {
      throw new BadRequestException('Invalid webhook timestamp');
    }
    const tsMs = tsRawNum < 1e12 ? tsRawNum * 1000 : tsRawNum;
    const ageMs = Date.now() - tsMs;
    if (ageMs > 24 * 60 * 60 * 1000 || ageMs < -5 * 60 * 1000) {
      throw new BadRequestException('Expired or invalid Cashfree webhook timestamp');
    }

    const signedPayload = `${timestamp}${rawBody}`;
    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(signedPayload)
      .digest('base64');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      this.logger.warn('Cashfree webhook signature mismatch.');
      throw new BadRequestException('Invalid webhook signature');
    }

    const eventType = String(payload?.type || payload?.event || '').trim().toUpperCase();
    const orderInfo = payload?.data?.order || {};
    const payment = payload?.data?.payment || {};
    const customerDetails =
      payload?.data?.customer_details || orderInfo?.customer_details || {};
    const orderId = orderInfo?.order_id ? String(orderInfo.order_id).trim() : '';
    const cfPaymentId = payment?.cf_payment_id ? String(payment.cf_payment_id).trim() : undefined;
    const paymentStatus = String(payment?.payment_status || '').trim().toUpperCase();
    const eventKey = `${eventType || 'EVENT'}:${orderId}:${cfPaymentId || ''}:${paymentStatus}`;

    this.logger.log(
      `Verified Cashfree webhook: event=${eventType}, orderId=${orderId || 'N/A'}, paymentStatus=${paymentStatus || 'N/A'}`,
    );

    if (!orderId) {
      return { received: true, ignored: true };
    }

    const isSuccessEvent =
      eventType === 'PAYMENT_SUCCESS_WEBHOOK' &&
      (!paymentStatus || paymentStatus === 'SUCCESS');

    const isFailureEvent =
      eventType === 'PAYMENT_FAILED_WEBHOOK' ||
      eventType === 'PAYMENT_USER_DROPPED_WEBHOOK' ||
      paymentStatus === 'FAILED' ||
      paymentStatus === 'USER_DROPPED' ||
      paymentStatus === 'CANCELLED';

    if (isSuccessEvent) {
      const processedCol = this.orderModel.db.collection('processed_webhooks');
      let claimedLock = false;
      try {
        await processedCol.insertOne({
          key: eventKey,
          orderId,
          eventType: eventType || 'PAYMENT_SUCCESS_WEBHOOK',
          createdAt: new Date(),
        });
        claimedLock = true;
      } catch (dupErr: any) {
        if (dupErr?.code === 11000) {
          const existingPaid = await this.orderModel
            .findOne({ cashfreeOrderId: orderId, paymentStatus: 'PAID' })
            .lean()
            .catch(() => null);
          this.logger.log(`Ignoring duplicate Cashfree success webhook ${eventKey}`);
          return {
            received: true,
            duplicate: true,
            orderId,
            orderNumber: existingPaid?.orderNumber,
          };
        }
      }

      try {
        const [liveOrder, pendingDraft] = await Promise.all([
          this.cashfreeRequest<any>(`/orders/${encodeURIComponent(orderId)}`, {
            method: 'GET',
          }),
          this.pendingCheckoutModel
            .findOne({ cashfreeOrderId: orderId })
            .lean()
            .catch(() => null),
        ]);

        const livePaid = String(liveOrder?.order_status || '').toUpperCase() === 'PAID';
        if (!livePaid) {
          throw new BadRequestException(
            `Cashfree live order status is ${liveOrder?.order_status || 'UNKNOWN'}, not PAID.`,
          );
        }

        const currency = String(liveOrder?.order_currency || 'INR').toUpperCase();
        if (currency !== 'INR') {
          throw new BadRequestException(`Unsupported currency on webhook: ${currency}`);
        }

        const paidAmount = Number(liveOrder?.order_amount ?? payment?.payment_amount ?? 0);
        if (pendingDraft && paidAmount + 0.5 < Number(pendingDraft.total || 0)) {
          throw new BadRequestException(
            'Paid amount does not match expected checkout draft total.',
          );
        }

        const { order, created } = await this.ensurePaidOrderSaved({
          cashfreeOrderId: orderId,
          cfOrderId:
            liveOrder?.cf_order_id || orderInfo?.cf_order_id
              ? String(liveOrder?.cf_order_id || orderInfo?.cf_order_id)
              : undefined,
          cfPaymentId,
          paymentMethod: payment?.payment_group || 'cashfree',
          orderAmount: paidAmount,
          cashfreeCustomer: liveOrder?.customer_details || customerDetails,
          paymentTime: payment?.payment_time || payload?.event_time,
          source: 'webhook',
          bankReference: payment?.bank_reference,
        });

        await this.pendingCheckoutModel
          .updateOne(
            { cashfreeOrderId: orderId },
            {
              $addToSet: { processedWebhookKeys: eventKey },
              $set: { lastWebhookEvent: eventType || 'PAYMENT_SUCCESS_WEBHOOK' },
            },
          )
          .catch(() => undefined);

        this.logger.log(
          `Webhook ensured PAID order in MongoDB: ${order?.orderNumber} (CF: ${orderId}, created=${created})`,
        );
        return {
          received: true,
          orderId,
          orderNumber: order?.orderNumber,
          created,
        };
      } catch (err) {
        if (claimedLock) {
          await processedCol.deleteOne({ key: eventKey }).catch(() => undefined);
        }
        throw err;
      }
    }

    if (isFailureEvent) {
      await this.pendingCheckoutModel
        .updateOne(
          { cashfreeOrderId: orderId, status: { $ne: 'COMPLETED' } },
          {
            $addToSet: { processedWebhookKeys: eventKey },
            $set: {
              status: paymentStatus === 'USER_DROPPED' ? 'USER_DROPPED' : 'FAILED',
              lastWebhookEvent: eventType,
              failureReason: payment?.payment_message || paymentStatus || eventType,
            },
          },
        )
        .catch(() => undefined);

      // Only update an existing non-PAID order; never overwrite a PAID order and never create an order for failed/dropped payments.
      await this.orderModel
        .findOneAndUpdate(
          { cashfreeOrderId: orderId, paymentStatus: { $ne: 'PAID' } },
          { $set: { paymentStatus: 'FAILED' } },
        )
        .catch(() => undefined);

      return { received: true, ignoredOrderCreation: true, status: paymentStatus || eventType };
    }

    await this.pendingCheckoutModel
      .updateOne(
        { cashfreeOrderId: orderId },
        {
          $addToSet: { processedWebhookKeys: eventKey },
          $set: { lastWebhookEvent: eventType },
        },
      )
      .catch(() => undefined);

    return { received: true };
  }

  async recoverOrderByCashfreeId(
    cashfreeOrderId: string,
    overrideDraft?: any,
  ): Promise<any> {
    const cleanOrderId = String(cashfreeOrderId || '').trim();
    if (!cleanOrderId) {
      throw new BadRequestException('cashfreeOrderId is required.');
    }

    const [orderData, paymentsData] = await Promise.all([
      this.cashfreeRequest<any>(`/orders/${encodeURIComponent(cleanOrderId)}`, {
        method: 'GET',
      }),
      this.cashfreeRequest<any>(
        `/orders/${encodeURIComponent(cleanOrderId)}/payments`,
        { method: 'GET' },
      ).catch(() => []),
    ]);

    const paymentsList = Array.isArray(paymentsData) ? paymentsData : [];
    const successPayment = paymentsList.find(
      (p: any) => String(p?.payment_status || '').toUpperCase() === 'SUCCESS',
    );

    const isPaid =
      String(orderData?.order_status || '').toUpperCase() === 'PAID' ||
      Boolean(successPayment);

    if (!isPaid) {
      const cfOrderStatus = String(orderData?.order_status || 'UNKNOWN').toUpperCase();
      if (cfOrderStatus === 'EXPIRED' || cfOrderStatus === 'TERMINATED' || cfOrderStatus === 'CANCELLED') {
        await this.pendingCheckoutModel
          .updateOne(
            { cashfreeOrderId: cleanOrderId, status: { $ne: 'COMPLETED' } },
            { $set: { status: 'EXPIRED', lastAutoCheckedAt: new Date() } },
          )
          .catch(() => undefined);
      } else {
        await this.pendingCheckoutModel
          .updateOne(
            { cashfreeOrderId: cleanOrderId, status: { $ne: 'COMPLETED' } },
            { $set: { lastAutoCheckedAt: new Date() } },
          )
          .catch(() => undefined);
      }
      return {
        success: false,
        recovered: false,
        cashfreeOrderId: cleanOrderId,
        cashfreeOrderStatus: cfOrderStatus,
        reason: `Cashfree order ${cleanOrderId} is not PAID (current status: ${cfOrderStatus}).`,
      };
    }

    const cfPaymentId = String(
      successPayment?.cf_payment_id || orderData?.cf_order_id || cleanOrderId,
    );

    const { order, created } = await this.ensurePaidOrderSaved({
      cashfreeOrderId: cleanOrderId,
      cfOrderId: orderData?.cf_order_id ? String(orderData.cf_order_id) : undefined,
      cfPaymentId,
      paymentMethod: successPayment?.payment_group || 'cashfree',
      orderAmount: Number(orderData?.order_amount ?? successPayment?.payment_amount ?? 0),
      cashfreeCustomer: orderData?.customer_details,
      draftOverride: overrideDraft,
      paymentTime:
        successPayment?.payment_completion_time ||
        successPayment?.payment_time ||
        orderData?.created_at,
      source: 'recovery',
      bankReference: successPayment?.bank_reference,
    });

    return {
      success: true,
      recovered: created,
      alreadyExisted: !created,
      cashfreeOrderId: cleanOrderId,
      order,
    };
  }

  async reconcileSettledOrders(days = 14): Promise<any> {
    const windowDays = Math.min(Math.max(Number(days) || 14, 1), 60);
    const isoNoMs = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    const end = new Date(Date.now() - 10000);
    const start = new Date(Date.now() - windowDays * 86400000);

    const candidateOrderIds = new Set<string>();

    // 1) Check any uncompleted checkout drafts created in our window
    const pendingDrafts = await this.pendingCheckoutModel
      .find({
        status: { $in: ['PENDING', 'USER_DROPPED', 'FAILED'] },
        createdAt: { $gte: start },
      })
      .select({ cashfreeOrderId: 1 })
      .lean()
      .catch(() => []);

    for (const draft of pendingDrafts) {
      if (draft?.cashfreeOrderId) candidateOrderIds.add(String(draft.cashfreeOrderId));
    }

    // 2) Scan Cashfree PG Reconciliation API for all SUCCESS payments in the date window
    let cursor: string | null = null;
    for (let page = 0; page < 10; page++) {
      try {
        const recon = await this.cashfreeRequest<any>('/recon', {
          method: 'POST',
          body: JSON.stringify({
            pagination: { limit: 100, cursor },
            filters: {
              start_date: isoNoMs(start),
              end_date: isoNoMs(end),
            },
          }),
        });
        const rows = Array.isArray(recon?.data) ? recon.data : [];
        for (const row of rows) {
          if (
            String(row?.event_type || '').toUpperCase() === 'PAYMENT' &&
            String(row?.event_status || '').toUpperCase() === 'SUCCESS' &&
            row?.order_id
          ) {
            candidateOrderIds.add(String(row.order_id).trim());
          }
        }
        cursor = recon?.cursor ? String(recon.cursor) : null;
        if (!cursor || rows.length === 0) break;
      } catch (err: any) {
        this.logger.warn(`Cashfree /recon notice during reconciliation: ${err?.message}`);
        break;
      }
    }

    const ids = Array.from(candidateOrderIds);
    const existingDocs = ids.length
      ? await this.orderModel
          .find({ cashfreeOrderId: { $in: ids }, paymentStatus: 'PAID' })
          .select({ cashfreeOrderId: 1 })
          .lean()
      : [];
    const existingSet = new Set(existingDocs.map((d: any) => String(d.cashfreeOrderId)));

    const missingIds = ids.filter((id) => !existingSet.has(id));
    const recovered: any[] = [];
    const skipped: any[] = [];

    for (const cfId of missingIds) {
      try {
        const res = await this.recoverOrderByCashfreeId(cfId);
        if (res?.recovered || res?.alreadyExisted) {
          recovered.push({
            cashfreeOrderId: cfId,
            orderNumber: res.order?.orderNumber,
            total: res.order?.total,
            needsAddressConfirmation: res.order?.needsAddressConfirmation,
          });
        } else {
          skipped.push({ cashfreeOrderId: cfId, reason: res?.reason || 'Not PAID' });
        }
      } catch (err: any) {
        skipped.push({ cashfreeOrderId: cfId, reason: err?.message });
      }
    }

    return {
      success: true,
      windowDays,
      scannedCount: ids.length,
      alreadySyncedCount: existingSet.size,
      recoveredCount: recovered.length,
      recovered,
      skipped,
    };
  }

  private async tryAcquireSyncLock(lockKey: string, ttlMs: number): Promise<boolean> {
    const now = Date.now();
    const nowDate = new Date(now);
    const nextEligibleAt = new Date(now + ttlMs);
    try {
      const acquired = await this.pendingCheckoutModel.findOneAndUpdate(
        {
          cashfreeOrderId: lockKey,
          $or: [
            { nextEligibleAt: { $lte: nowDate } },
            { nextEligibleAt: { $exists: false } },
          ],
        },
        {
          $set: {
            status: 'SYSTEM_LOCK',
            total: 0,
            lastRunAt: nowDate,
            nextEligibleAt,
          },
        },
        { new: true },
      );
      if (acquired) return true;

      const exists = await this.pendingCheckoutModel.exists({ cashfreeOrderId: lockKey });
      if (!exists) {
        await this.pendingCheckoutModel.create({
          cashfreeOrderId: lockKey,
          status: 'SYSTEM_LOCK',
          total: 0,
          lastRunAt: nowDate,
          nextEligibleAt,
        });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async syncPendingForUser(userIdOrEmail: string): Promise<void> {
    const raw = String(userIdOrEmail || '').trim();
    if (!raw) return;

    const normalizedEmail = raw.toLowerCase();
    const cutoffRecent = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const checkStaleBefore = new Date(Date.now() - 20 * 1000);

    try {
      const drafts = await this.pendingCheckoutModel
        .find({
          status: { $in: ['PENDING', 'USER_DROPPED', 'FAILED'] },
          createdAt: { $gte: cutoffRecent },
          $or: [
            { userId: raw },
            { 'customer.email': normalizedEmail },
            { 'customer.email': raw },
          ],
          $and: [
            {
              $or: [
                { lastAutoCheckedAt: { $exists: false } },
                { lastAutoCheckedAt: { $lte: checkStaleBefore } },
              ],
            },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(5)
        .select({ cashfreeOrderId: 1 })
        .lean();

      for (const draft of drafts) {
        if (!draft?.cashfreeOrderId) continue;
        await this.recoverOrderByCashfreeId(String(draft.cashfreeOrderId)).catch(() => undefined);
      }
    } catch (err: any) {
      this.logger.warn(`User pending checkout sync notice: ${err?.message}`);
    }
  }

  async runAutoReconcileIfDue(options?: { timeoutMs?: number }): Promise<void> {
    const timeoutMs = options?.timeoutMs ?? 3500;
    const execute = async () => {
      const now = Date.now();
      const pendingLock = await this.tryAcquireSyncLock('__SYSTEM_LOCK_PENDING_CHECK__', 30 * 1000);
      if (pendingLock) {
        const minAge = new Date(now - 15 * 1000);
        const maxAge = new Date(now - 24 * 60 * 60 * 1000);
        const staleBefore = new Date(now - 45 * 1000);

        const openDrafts = await this.pendingCheckoutModel
          .find({
            status: { $in: ['PENDING', 'USER_DROPPED', 'FAILED'] },
            createdAt: { $gte: maxAge, $lte: minAge },
            $or: [
              { lastAutoCheckedAt: { $exists: false } },
              { lastAutoCheckedAt: { $lte: staleBefore } },
            ],
          })
          .sort({ createdAt: -1 })
          .limit(15)
          .select({ cashfreeOrderId: 1 })
          .lean()
          .catch(() => []);

        if (openDrafts.length > 0) {
          const cfIds = openDrafts.map((d: any) => String(d.cashfreeOrderId)).filter(Boolean);
          const existingPaid = await this.orderModel
            .find({ cashfreeOrderId: { $in: cfIds }, paymentStatus: 'PAID' })
            .select({ cashfreeOrderId: 1 })
            .lean()
            .catch(() => []);
          const paidSet = new Set(existingPaid.map((d: any) => String(d.cashfreeOrderId)));

          for (const cfId of cfIds) {
            if (paidSet.has(cfId)) {
              await this.pendingCheckoutModel
                .updateOne({ cashfreeOrderId: cfId }, { $set: { status: 'COMPLETED' } })
                .catch(() => undefined);
              continue;
            }
            await this.recoverOrderByCashfreeId(cfId).catch(() => undefined);
          }
        }
      }

      const fullReconLock = await this.tryAcquireSyncLock('__SYSTEM_LOCK_FULL_RECON__', 3 * 60 * 1000);
      if (fullReconLock) {
        const res = await this.reconcileSettledOrders(7).catch(() => null);
        if (res?.recoveredCount > 0) {
          this.logger.log(
            `Auto-reconcile recovered ${res.recoveredCount} Cashfree order(s) automatically in background.`,
          );
        }
      }
    };

    try {
      await Promise.race([
        execute(),
        new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
      ]);
    } catch (err: any) {
      this.logger.warn(`Auto-reconcile notice: ${err?.message}`);
    }
  }
}
