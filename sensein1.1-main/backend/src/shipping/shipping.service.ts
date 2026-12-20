import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { Order, OrderDocument } from '../orders/order.schema';
import { Product, ProductDocument } from '../products/product.schema';
import { restoreInventoryForCancelledOrder } from '../products/stock.util';

export interface PincodeServiceabilityResult {
  pincode: string;
  city: string;
  state: string;
  isServiceable: boolean;
  courierPartner: string;
  estimatedDays: number;
  estimatedDeliveryDate: string;
  codAvailable: boolean;
  prepaidAvailable: boolean;
  expressDeliveryAvailable: boolean;
  shippingCharge: number;
  freeShippingThreshold: number;
  source: 'delhivery-live' | 'directory-fallback';
}

export interface DelhiveryShipmentPayload {
  orderNumber: string;
  customerName: string;
  address: string;
  pincode: string;
  city: string;
  state: string;
  phone: string;
  totalAmount: number;
  paymentMode?: 'Prepaid' | 'COD' | string;
  codAmount?: number;
  items?: Array<{ name: string; quantity: number; price: number }>;
  weightGrams?: number;
}

@Injectable()
export class ShippingService implements OnModuleInit {
  private readonly logger = new Logger(ShippingService.name);
  private apiToken: string;
  private baseUrl: string;
  private clientName: string;
  private pickupLocation: string;
  private activeAwbGenerations = new Set<string>();

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @Optional()
    @InjectModel(Product.name)
    private readonly productModel?: Model<ProductDocument>,
  ) {}

  onModuleInit() {
    this.apiToken = process.env.DELHIVERY_API_TOKEN || '';
    const env = process.env.DELHIVERY_ENV || 'production';
    this.baseUrl =
      env === 'staging'
        ? 'https://staging-express.delhivery.com'
        : 'https://track.delhivery.com';
    this.clientName = process.env.DELHIVERY_CLIENT_NAME || 'SENSEIN';
    this.pickupLocation =
      process.env.DELHIVERY_PICKUP_LOCATION || 'SENSEIN Central Warehouse';

    if (this.apiToken) {
      this.logger.log(`Delhivery Express Logistics API configured (${env} mode)`);
    } else {
      this.logger.warn(
        'DELHIVERY_API_TOKEN is not yet set in .env. Running in simulated live mode. Add your Delhivery token to enable live gateway sync.',
      );
    }
  }

  // Postal code directory fallback for high speed & reliability
  private pincodeDirectory: Record<string, { city: string; state: string; metro: boolean }> = {
    '110001': { city: 'New Delhi (Connaught Place)', state: 'Delhi', metro: true },
    '110016': { city: 'South Delhi (Hauz Khas)', state: 'Delhi', metro: true },
    '110020': { city: 'New Delhi (Okhla)', state: 'Delhi', metro: true },
    '122001': { city: 'Gurugram', state: 'Haryana', metro: true },
    '201301': { city: 'Noida', state: 'Uttar Pradesh', metro: true },
    '400001': { city: 'Mumbai (Fort / Colaba)', state: 'Maharashtra', metro: true },
    '400050': { city: 'Mumbai (Bandra West)', state: 'Maharashtra', metro: true },
    '400076': { city: 'Mumbai (Powai)', state: 'Maharashtra', metro: true },
    '411001': { city: 'Pune (Camp)', state: 'Maharashtra', metro: true },
    '560001': { city: 'Bengaluru (MG Road)', state: 'Karnataka', metro: true },
    '560034': { city: 'Bengaluru (Koramangala)', state: 'Karnataka', metro: true },
    '560038': { city: 'Bengaluru (Indiranagar)', state: 'Karnataka', metro: true },
    '560066': { city: 'Bengaluru (Whitefield)', state: 'Karnataka', metro: true },
    '500001': { city: 'Hyderabad (Abids)', state: 'Telangana', metro: true },
    '500034': { city: 'Hyderabad (Banjara Hills)', state: 'Telangana', metro: true },
    '500081': { city: 'Hyderabad (Hitec City)', state: 'Telangana', metro: true },
    '600001': { city: 'Chennai (George Town)', state: 'Tamil Nadu', metro: true },
    '600028': { city: 'Chennai (R.A. Puram)', state: 'Tamil Nadu', metro: true },
    '700001': { city: 'Kolkata (BBD Bagh)', state: 'West Bengal', metro: true },
    '700019': { city: 'Kolkata (Ballygunge)', state: 'West Bengal', metro: true },
    '380001': { city: 'Ahmedabad', state: 'Gujarat', metro: true },
    '302001': { city: 'Jaipur', state: 'Rajasthan', metro: false },
    '682001': { city: 'Kochi', state: 'Kerala', metro: false },
    '160017': { city: 'Chandigarh', state: 'Punjab & Haryana', metro: false },
  };

  /**
   * Check Pincode Serviceability via Delhivery API (with automatic smart fallback)
   */
  async checkServiceability(pincode: string): Promise<PincodeServiceabilityResult> {
    const cleanPin = (pincode || '').trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      throw new BadRequestException('Please provide a valid 6-digit Indian PIN code');
    }

    // Attempt live query to Delhivery Pincode API
    if (this.apiToken) {
      try {
        const url = `${this.baseUrl}/c/api/pin-codes/json/?filter_codes=${cleanPin}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        const res = await fetch(url, {
          headers: {
            Authorization: `Token ${this.apiToken}`,
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          const deliveryData = data?.delivery_codes?.[0]?.postal_code;
          if (!deliveryData && Array.isArray(data?.delivery_codes) && data.delivery_codes.length === 0) {
            return {
              pincode: cleanPin,
              city: '',
              state: '',
              isServiceable: false,
              courierPartner: 'Delhivery Express',
              estimatedDays: 0,
              estimatedDeliveryDate: 'Unavailable',
              codAvailable: false,
              prepaidAvailable: false,
              expressDeliveryAvailable: false,
              shippingCharge: 0,
              freeShippingThreshold: 999,
              source: 'delhivery-live',
            };
          }
          if (deliveryData) {
            const isPrepaid = deliveryData.pre_paid === 'Y';
            const isCod = deliveryData.cod === 'Y';
            const estimatedDays = deliveryData.is_oda === 'Y' ? 4 : 2;
            const deliveryDate = new Date();
            deliveryDate.setDate(deliveryDate.getDate() + estimatedDays);

            return {
              pincode: cleanPin,
              city: deliveryData.district || deliveryData.city || 'District Zone',
              state: deliveryData.state_code || this.inferState(cleanPin),
              isServiceable: isPrepaid,
              courierPartner: 'Delhivery Surface & Express Air',
              estimatedDays,
              estimatedDeliveryDate: deliveryDate.toLocaleDateString('en-IN', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              }),
              codAvailable: isCod,
              prepaidAvailable: isPrepaid,
              expressDeliveryAvailable: true,
              shippingCharge: 0, // Free Pan-India Luxury Shipping
              freeShippingThreshold: 999,
              source: 'delhivery-live',
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`Delhivery Live Pincode API fallback: ${err.message}`);
      }
    }

    // Directory fallback
    const info = this.pincodeDirectory[cleanPin];
    const isMetro = info ? info.metro : ['11', '12', '40', '56', '50', '60', '70'].includes(cleanPin.substring(0, 2));
    const city = info ? info.city : `District Zone (${cleanPin.substring(0, 3)})`;
    const state = info ? info.state : this.inferState(cleanPin);

    const estimatedDays = isMetro ? 2 : 4;
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + estimatedDays);

    return {
      pincode: cleanPin,
      city,
      state,
      isServiceable: true,
      courierPartner: isMetro ? 'Delhivery Express Priority Air' : 'Delhivery Express Surface',
      estimatedDays,
      estimatedDeliveryDate: deliveryDate.toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      codAvailable: true,
      prepaidAvailable: true,
      expressDeliveryAvailable: isMetro,
      shippingCharge: 0,
      freeShippingThreshold: 999,
      source: 'directory-fallback',
    };
  }

  /**
   * Recover an existing active Delhivery shipment by client order reference (ref_ids)
   * so retries after network/gateway ambiguity never create duplicate shipments.
   */
  private async findExistingWaybillByOrderRef(orderNumber: string): Promise<string | null> {
    const cleanRef = (orderNumber || '').trim();
    if (!this.apiToken || !cleanRef) return null;

    try {
      const url = `${this.baseUrl}/api/v1/packages/json/?ref_ids=${encodeURIComponent(cleanRef)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        headers: {
          Authorization: `Token ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      const shipments = Array.isArray(data?.ShipmentData) ? data.ShipmentData : [];
      for (const entry of shipments) {
        const pkg = entry?.Shipment;
        const waybill = String(pkg?.AWB || '').trim();
        const statusText = String(pkg?.Status?.Status || '').toLowerCase();
        if (waybill && !statusText.includes('cancel')) {
          return waybill;
        }
      }
    } catch (err: any) {
      this.logger.warn(`Delhivery ref_ids lookup error for ${cleanRef}: ${err.message}`);
    }
    return null;
  }

  private async persistShipmentFailure(orderNumber: string, errorMessage: string) {
    try {
      const query: any = { $or: [{ orderNumber }, { id: orderNumber }] };
      if (/^[0-9a-fA-F]{24}$/.test(orderNumber)) {
        query.$or.push({ _id: orderNumber });
      }
      await this.orderModel.findOneAndUpdate(query, {
        $set: {
          awbLockUntil: null,
          shipment: {
            provider: 'Delhivery',
            status: 'Pending Manifest',
            error: errorMessage,
            lastSyncedAt: new Date(),
            events: [],
          },
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed persisting shipment error for ${orderNumber}: ${err.message}`);
    }
  }

  /**
   * Create Shipment / Generate Waybill (AWB) with Delhivery API
   * Enforces admin confirmation, single-flight locking, and duplicate prevention.
   */
  async createShipment(
    payload: DelhiveryShipmentPayload,
    markShipped: boolean = true,
  ): Promise<any> {
    const requestedOrderNumber = (payload.orderNumber || '').trim();
    if (!requestedOrderNumber) {
      return {
        success: false,
        error: 'Order number is required to generate an AWB.',
      };
    }

    const orderQuery: any = {
      $or: [{ orderNumber: requestedOrderNumber }, { id: requestedOrderNumber }],
    };
    if (/^[0-9a-fA-F]{24}$/.test(requestedOrderNumber)) {
      orderQuery.$or.push({ _id: requestedOrderNumber });
    }

    const existingOrder: any = await this.orderModel.findOne(orderQuery).lean().catch(() => null);
    const resolvedOrderNumber = existingOrder?.orderNumber || requestedOrderNumber;

    if (existingOrder) {
      const currentStatus = String(existingOrder.orderStatus || '').trim().toUpperCase().replace(/\s+/g, '_');
      if (currentStatus === 'PENDING_CONFIRMATION' || currentStatus === 'PENDING') {
        return {
          success: false,
          error: 'Order is Pending Confirmation. Please confirm the order before generating an AWB.',
        };
      }
      if (currentStatus === 'CANCELLED' || currentStatus === 'CANCELED') {
        return {
          success: false,
          error: 'Cannot generate an AWB for a cancelled order.',
        };
      }
      const orderIsCod = (existingOrder.paymentMethod || '').toLowerCase().includes('cod');
      if (!orderIsCod && String(existingOrder.paymentStatus || '').toUpperCase() !== 'PAID') {
        return {
          success: false,
          error: 'Prepaid order payment is not confirmed as PAID.',
        };
      }

      const existingAwb = String(existingOrder.awbNumber || existingOrder.shipment?.awb || '').trim();
      if (existingAwb && existingAwb !== 'BD-PENDING' && !existingAwb.startsWith('PENDING')) {
        const trackingUrl =
          existingOrder.trackingUrl ||
          existingOrder.shipment?.trackingUrl ||
          `https://www.delhivery.com/track/package/${existingAwb}`;
        return {
          success: true,
          alreadyExists: true,
          waybill: existingAwb,
          carrier: existingOrder.carrier || 'Delhivery Express Priority',
          status: existingOrder.shipment?.status || 'Shipment Created',
          orderStatus: existingOrder.orderStatus || 'SHIPPED',
          packingSlipUrl: `${this.baseUrl}/api/p/packing_slip?wbns=${existingAwb}&pdf=true`,
          trackingUrl,
        };
      }
    }

    if (!this.apiToken) {
      return {
        success: false,
        error: 'Delhivery integration is not configured.',
      };
    }

    if (this.activeAwbGenerations.has(resolvedOrderNumber)) {
      return {
        success: false,
        inProgress: true,
        error: 'AWB generation is already in progress for this order. Please wait a moment.',
      };
    }

    this.activeAwbGenerations.add(resolvedOrderNumber);
    let acquiredDbLock = false;

    try {
      if (existingOrder?._id) {
        const now = new Date();
        const lockUntil = new Date(now.getTime() + 45000);
        const lockedOrder = await this.orderModel.findOneAndUpdate(
          {
            _id: existingOrder._id,
            $and: [
              { $or: [{ awbNumber: { $exists: false } }, { awbNumber: null }, { awbNumber: '' }] },
              { $or: [{ 'shipment.awb': { $exists: false } }, { 'shipment.awb': null }, { 'shipment.awb': '' }] },
              { $or: [{ awbLockUntil: { $exists: false } }, { awbLockUntil: null }, { awbLockUntil: { $lt: now } }] },
            ],
          },
          { $set: { awbLockUntil: lockUntil } },
          { new: true },
        );

        if (!lockedOrder) {
          const refreshed: any = await this.orderModel.findById(existingOrder._id).lean().catch(() => null);
          const refreshedAwb = String(refreshed?.awbNumber || refreshed?.shipment?.awb || '').trim();
          if (refreshedAwb && refreshedAwb !== 'BD-PENDING' && !refreshedAwb.startsWith('PENDING')) {
            return {
              success: true,
              alreadyExists: true,
              waybill: refreshedAwb,
              carrier: refreshed?.carrier || 'Delhivery Express Priority',
              status: refreshed?.shipment?.status || 'Shipment Created',
              orderStatus: refreshed?.orderStatus || 'SHIPPED',
              packingSlipUrl: `${this.baseUrl}/api/p/packing_slip?wbns=${refreshedAwb}&pdf=true`,
              trackingUrl: refreshed?.trackingUrl || `https://www.delhivery.com/track/package/${refreshedAwb}`,
            };
          }
          return {
            success: false,
            inProgress: true,
            error: 'AWB generation is already in progress for this order. Please wait a moment.',
          };
        }
        acquiredDbLock = true;
      }

      // If a previous attempt failed/timed out, check Delhivery by order reference before creating again
      if (existingOrder?.shipment?.error || existingOrder?.shipment?.status === 'Pending Manifest') {
        const recoveredAwb = await this.findExistingWaybillByOrderRef(resolvedOrderNumber);
        if (recoveredAwb) {
          this.logger.log(`Recovered existing Delhivery AWB ${recoveredAwb} for order ${resolvedOrderNumber}`);
          const trackingUrl = `https://www.delhivery.com/track/package/${recoveredAwb}`;
          await this.syncOrderAwb(resolvedOrderNumber, recoveredAwb, markShipped);
          return {
            success: true,
            recovered: true,
            waybill: recoveredAwb,
            carrier: 'Delhivery Express Priority',
            status: 'Shipment Created',
            orderStatus: markShipped ? 'SHIPPED' : existingOrder?.orderStatus || 'CONFIRMED',
            packingSlipUrl: `${this.baseUrl}/api/p/packing_slip?wbns=${recoveredAwb}&pdf=true`,
            trackingUrl,
          };
        }
      }

      const cleanAddr = String(payload.address || '').trim();
      const cleanPin = String(payload.pincode || '').trim();
      const cleanCity = String(payload.city || '').trim();
      const cleanState = String(payload.state || '').trim();
      const cleanPhoneDigits = String(payload.phone || '').replace(/\D/g, '');
      const cleanPhone = cleanPhoneDigits.length >= 10 ? cleanPhoneDigits.slice(-10) : '';

      if (
        !cleanAddr ||
        cleanAddr === 'Address Missing - Confirm with Customer' ||
        !/^\d{6}$/.test(cleanPin) ||
        !cleanCity ||
        !cleanState ||
        !cleanPhone
      ) {
        return {
          success: false,
          error:
            'Incomplete shipping address, city, state, 6-digit pincode, or 10-digit phone number. Confirm customer details before generating AWB.',
        };
      }

      const isCod = (payload.paymentMode || '').toUpperCase() === 'COD';
      const payment_mode = isCod ? 'COD' : 'Prepaid';
      const cod_amount = isCod ? String(payload.codAmount ?? payload.totalAmount) : '0';

      const shipmentData = {
        name: String(payload.customerName || 'Patron').trim(),
        add: cleanAddr,
        pin: cleanPin,
        city: cleanCity,
        state: cleanState,
        country: 'India',
        phone: cleanPhone,
        order: resolvedOrderNumber,
        payment_mode,
        return_pin: '',
        return_city: '',
        return_phone: '',
        return_add: '',
        return_state: '',
        return_country: '',
        products_desc: 'SENSEIN Luxury Haircare Formulations',
        hsn_code: '33059040',
        cod_amount,
        order_date: new Date().toISOString().replace('T', ' ').substring(0, 19),
        total_amount: String(payload.totalAmount),
        seller_add:
          (process.env.DELHIVERY_SELLER_ADDRESS || '').trim() ||
          'Olive Enterprises, Mota Varachha, Surat, Gujarat - 394101',
        seller_name: this.clientName || 'OLIVE ENTERPRISE B2C',
        seller_inv: `INV-${resolvedOrderNumber}`,
        quantity: String((payload.items || []).reduce((s, i) => s + (i.quantity || 1), 0) || 1),
        waybill: '', // Delhivery auto-assigns official waybill from client pool
        shipment_width: 12,
        shipment_height: 10,
        weight: payload.weightGrams || 500,
        seller_gst_tin: (process.env.DELHIVERY_SELLER_GST || '').trim(),
        shipping_mode: 'Express',
        address_type: 'home',
      };

      const url = `${this.baseUrl}/api/cmu/create.json`;
      const bodyData = new URLSearchParams();
      bodyData.append('format', 'json');
      bodyData.append(
        'data',
        JSON.stringify({
          shipments: [shipmentData],
          pickup_location: { name: this.pickupLocation },
        }),
      );

      this.logger.log(`Dispatching Delhivery CMU create request for order ${resolvedOrderNumber} (pickup: ${this.pickupLocation})`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Token ${this.apiToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: bodyData.toString(),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);

      if (res.ok && data) {
        const pkg = data?.packages?.[0];
        const isSuccess = data?.success === true || (pkg && pkg.status !== 'Fail');
        const liveWaybill = pkg?.waybill || data?.waybill;

        if (!isSuccess || !liveWaybill) {
          // Check if Delhivery already holds a shipment for this order reference
          const recoveredAwb = await this.findExistingWaybillByOrderRef(resolvedOrderNumber);
          if (recoveredAwb) {
            this.logger.log(`Recovered existing Delhivery AWB ${recoveredAwb} after CMU response for ${resolvedOrderNumber}`);
            const trackingUrl = `https://www.delhivery.com/track/package/${recoveredAwb}`;
            await this.syncOrderAwb(resolvedOrderNumber, recoveredAwb, markShipped);
            return {
              success: true,
              recovered: true,
              waybill: recoveredAwb,
              carrier: 'Delhivery Express Priority',
              status: 'Shipment Created',
              orderStatus: markShipped ? 'SHIPPED' : existingOrder?.orderStatus || 'CONFIRMED',
              packingSlipUrl: `${this.baseUrl}/api/p/packing_slip?wbns=${recoveredAwb}&pdf=true`,
              trackingUrl,
            };
          }

          const errMsg = pkg?.remarks?.[0] || data?.rmk || 'Delhivery CMU manifest creation was rejected.';
          this.logger.warn(`Delhivery shipment rejected for order ${resolvedOrderNumber}: ${errMsg}`);
          await this.persistShipmentFailure(resolvedOrderNumber, errMsg);

          return {
            success: false,
            error: errMsg,
            raw: data,
          };
        }

        // Real AWB successfully allocated by Delhivery
        this.logger.log(`Delhivery live AWB allocated for order ${resolvedOrderNumber}: ${liveWaybill}`);
        const trackingUrl = `https://www.delhivery.com/track/package/${liveWaybill}`;
        await this.syncOrderAwb(resolvedOrderNumber, liveWaybill, markShipped);

        return {
          success: true,
          waybill: liveWaybill,
          carrier: 'Delhivery Express Priority',
          status: pkg?.status || 'Shipment Created',
          orderStatus: markShipped ? 'SHIPPED' : existingOrder?.orderStatus || 'CONFIRMED',
          packingSlipUrl: `${this.baseUrl}/api/p/packing_slip?wbns=${liveWaybill}&pdf=true`,
          trackingUrl,
          raw: data,
        };
      } else {
        const errMsg = data?.rmk || data?.message || `Delhivery API HTTP ${res.status}`;
        this.logger.warn(`Delhivery Create Shipment API error: ${errMsg}`);
        await this.persistShipmentFailure(resolvedOrderNumber, errMsg);
        return {
          success: false,
          error: errMsg,
        };
      }
    } catch (err: any) {
      // Recover waybill if request timed out after Delhivery accepted it
      const recoveredAwb = await this.findExistingWaybillByOrderRef(resolvedOrderNumber);
      if (recoveredAwb) {
        this.logger.log(`Recovered existing Delhivery AWB ${recoveredAwb} after network interruption for ${resolvedOrderNumber}`);
        const trackingUrl = `https://www.delhivery.com/track/package/${recoveredAwb}`;
        await this.syncOrderAwb(resolvedOrderNumber, recoveredAwb, markShipped);
        return {
          success: true,
          recovered: true,
          waybill: recoveredAwb,
          carrier: 'Delhivery Express Priority',
          status: 'Shipment Created',
          orderStatus: markShipped ? 'SHIPPED' : existingOrder?.orderStatus || 'CONFIRMED',
          packingSlipUrl: `${this.baseUrl}/api/p/packing_slip?wbns=${recoveredAwb}&pdf=true`,
          trackingUrl,
        };
      }

      const errMsg = `Delhivery API connection failure: ${err.message}`;
      this.logger.error(`Delhivery Live Create Shipment connection failure: ${err.message}`);
      await this.persistShipmentFailure(resolvedOrderNumber, errMsg);
      return {
        success: false,
        error: errMsg,
      };
    } finally {
      this.activeAwbGenerations.delete(resolvedOrderNumber);
      if (acquiredDbLock && existingOrder?._id) {
        await this.orderModel
          .updateOne({ _id: existingOrder._id }, { $set: { awbLockUntil: null } })
          .catch(() => undefined);
      }
    }
  }

  private normalizeEventTimeKey(timestamp?: string | Date): string {
    if (!timestamp) return '';
    const str = String(timestamp).trim();
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 16);
    }
    return str.toLowerCase();
  }

  private deduplicateEvents(
    rawEvents: Array<{
      status?: string;
      description?: string;
      location?: string;
      timestamp?: string | Date;
      time?: string;
    }>,
  ) {
    const seen = new Map<string, number>();
    const deduped: Array<{
      status: string;
      description: string;
      location: string;
      timestamp: string | Date;
    }> = [];

    for (const ev of rawEvents) {
      const status = String(ev.status || '').trim();
      const description = String(ev.description || '').trim();
      const location = String(ev.location || '').trim();
      const timestamp = ev.timestamp || ev.time || '';

      const key = [
        status.toLowerCase(),
        location.toLowerCase(),
        this.normalizeEventTimeKey(timestamp),
      ].join('|');

      const existingIdx = seen.get(key);
      if (existingIdx !== undefined) {
        if (description.length > deduped[existingIdx].description.length) {
          deduped[existingIdx].description = description;
        }
        continue;
      }

      seen.set(key, deduped.length);
      deduped.push({ status, description, location, timestamp });
    }

    return deduped;
  }

  private mapDelhiveryStatusToOrderStatus(rawStatus: string, currentOrderStatus?: string): string {
    const lowerStatus = String(rawStatus || '').trim().toLowerCase();
    const prevUpper = String(currentOrderStatus || '').trim().toUpperCase();

    const isDelivered =
      !lowerStatus.includes('undeliver') &&
      (lowerStatus === 'delivered' ||
        /\bdelivered\b/.test(lowerStatus) ||
        lowerStatus === 'dlvd');

    if (isDelivered || prevUpper === 'DELIVERED') {
      return 'DELIVERED';
    }
    if (
      lowerStatus.includes('cancel') ||
      /\brto\b/.test(lowerStatus) ||
      lowerStatus.includes('return to origin')
    ) {
      return 'CANCELLED';
    }
    if (prevUpper === 'CANCELLED') {
      return 'CANCELLED';
    }
    return 'SHIPPED';
  }

  /**
   * Track Shipment by Delhivery Waybill / AWB Number (Official Real-Time API)
   */
  async trackShipment(awbOrWaybill: string) {
    const cleanAwb = (awbOrWaybill || '').trim();

    if (!cleanAwb) {
      return {
        success: false,
        awb: null,
        courier: 'Delhivery Express Priority',
        status: 'Not Shipped',
        message: 'Shipment tracking is not available yet.',
        events: [],
      };
    }

    if (!this.apiToken) {
      return {
        success: false,
        awb: cleanAwb,
        courier: 'Delhivery Express Priority',
        status: 'Unconfigured',
        message: 'Delhivery integration is not configured.',
        events: [],
      };
    }

    try {
      const url = `${this.baseUrl}/api/v1/packages/json/?waybill=${encodeURIComponent(cleanAwb)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          Authorization: `Token ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      }).finally(() => clearTimeout(timeoutId));

      if (res.ok) {
        const data = await res.json();
        const pkg = data?.ShipmentData?.[0]?.Shipment;

        if (pkg) {
          const events = this.deduplicateEvents(
            (pkg.Scans || []).map((s: any) => ({
              status: s.ScanDetail?.Scan || s.ScanDetail?.Instructions || 'Scanned',
              description: s.ScanDetail?.Instructions || s.ScanDetail?.Scan || '',
              location: s.ScanDetail?.ScannedLocation || '',
              timestamp: s.ScanDetail?.ScanDateTime || '',
            })),
          );

          const trackingUrl = `https://www.delhivery.com/track/package/${pkg.AWB || cleanAwb}`;
          const normalizedStatus = pkg.Status?.Status || 'In Transit';
          const existingDoc: any = await this.orderModel
            .findOne({ $or: [{ awbNumber: cleanAwb }, { 'shipment.awb': cleanAwb }] })
            .lean()
            .catch(() => null);
          const mappedOrderStatus = this.mapDelhiveryStatusToOrderStatus(
            normalizedStatus,
            existingDoc?.orderStatus,
          );

          if (
            mappedOrderStatus === 'CANCELLED' &&
            existingDoc?._id &&
            String(existingDoc.orderStatus || '').toUpperCase() !== 'CANCELLED'
          ) {
            await restoreInventoryForCancelledOrder(
              this.productModel,
              this.orderModel,
              existingDoc._id,
              existingDoc.items || [],
              this.logger,
            ).catch(() => undefined);
          }

          // Synchronize real Delhivery status to MongoDB
          this.orderModel.findOneAndUpdate(
            { $or: [{ awbNumber: cleanAwb }, { 'shipment.awb': cleanAwb }] },
            {
              carrier: 'Delhivery Express Priority',
              trackingUrl,
              shipment: {
                provider: 'Delhivery',
                awb: cleanAwb,
                status: normalizedStatus,
                currentLocation: pkg.Status?.StatusLocation || null,
                estimatedDelivery: pkg.ExpectedDeliveryDate || null,
                trackingUrl,
                lastSyncedAt: new Date(),
                events,
              },
              orderStatus: mappedOrderStatus,
            },
          ).catch((e) => this.logger.warn(`Could not sync Delhivery tracking to MongoDB: ${e.message}`));

          return {
            success: true,
            awb: pkg.AWB || cleanAwb,
            courier: 'Delhivery Express Priority',
            status: normalizedStatus,
            currentLocation: pkg.Status?.StatusLocation || null,
            estimatedDelivery: pkg.ExpectedDeliveryDate || null,
            origin: pkg.Origin || null,
            destination: pkg.Destination || null,
            trackingUrl,
            events,
          };
        }

        // Package was created/manifested but has no scans yet, or waybill not yet indexed
        return {
          success: true,
          awb: cleanAwb,
          courier: 'Delhivery Express Priority',
          status: 'Shipment Created',
          currentLocation: 'Pending carrier pickup / first scan',
          estimatedDelivery: null,
          trackingUrl: `https://www.delhivery.com/track/package/${cleanAwb}`,
          message: 'Shipment created. Tracking updates will appear after the first scan.',
          events: [],
        };
      }
    } catch (err: any) {
      this.logger.warn(`Delhivery Live Tracking query error: ${err.message}`);
    }

    // Fallback on network failure: Check last synchronized tracking in MongoDB
    try {
      const order = await this.orderModel
        .findOne({ $or: [{ awbNumber: cleanAwb }, { 'shipment.awb': cleanAwb }] })
        .lean();
      if (order && order.shipment) {
        return {
          success: true,
          awb: cleanAwb,
          courier: 'Delhivery Express Priority',
          status: order.shipment.status || 'Shipment Created',
          currentLocation: order.shipment.currentLocation || null,
          estimatedDelivery: order.shipment.estimatedDelivery || null,
          trackingUrl: order.shipment.trackingUrl || `https://www.delhivery.com/track/package/${cleanAwb}`,
          message: 'Real-time tracking service temporarily busy. Displaying last synchronized tracking data.',
          events: this.deduplicateEvents(order.shipment.events || []),
        };
      }
    } catch (e: any) {
      this.logger.warn(`Failed reading last known tracking from MongoDB: ${e.message}`);
    }

    return {
      success: false,
      awb: cleanAwb,
      courier: 'Delhivery Express Priority',
      status: 'Unknown',
      message: 'Unable to reach Delhivery tracking service. Please try again later.',
      events: [],
    };
  }

  /**
   * Cancel an active Delhivery shipment by Waybill / AWB before pickup/delivery
   */
  async cancelShipment(
    awbOrWaybill: string,
  ): Promise<{ success: boolean; message: string; raw?: any }> {
    const cleanAwb = (awbOrWaybill || '').trim();
    if (!cleanAwb) {
      return { success: false, message: 'No AWB present to cancel with Delhivery.' };
    }

    if (!this.apiToken) {
      return {
        success: false,
        message: 'Delhivery API token not configured; cancelled in store database only.',
      };
    }

    try {
      const url = `${this.baseUrl}/api/p/edit`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Token ${this.apiToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          waybill: cleanAwb,
          cancellation: 'true',
        }),
      }).finally(() => clearTimeout(timeoutId));

      const data = await res.json().catch(() => null);
      if (res.ok && (data?.status === true || data?.Status === true || data?.success === true)) {
        this.logger.log(`Delhivery shipment ${cleanAwb} cancelled via /api/p/edit.`);
        return {
          success: true,
          message: `Delhivery shipment ${cleanAwb} cancelled.`,
          raw: data,
        };
      }

      const reason = data?.rmk || data?.error || data?.message || `Delhivery HTTP ${res.status}`;
      this.logger.warn(`Delhivery cancellation notice for ${cleanAwb}: ${reason}`);
      return {
        success: false,
        message: `Delhivery notice: ${reason}`,
        raw: data,
      };
    } catch (err: any) {
      this.logger.warn(`Delhivery cancelShipment network error for ${cleanAwb}: ${err.message}`);
      return {
        success: false,
        message: `Delhivery cancellation unreachable: ${err.message}`,
      };
    }
  }

  /**
   * Request Pickup Dispatch from Delhivery
   */
  async requestPickup(pickupDate?: string, expectedCount: number = 5) {
    const pickupDateStr = pickupDate || new Date().toISOString().substring(0, 10);

    if (!this.apiToken) {
      throw new BadRequestException(
        'Delhivery API token is not configured on the server; cannot request pickup.',
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const url = `${this.baseUrl}/fm/request/new/`;
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Token ${this.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        pickup_location: this.pickupLocation,
        expected_package_count: Math.max(1, Number(expectedCount) || 1),
        pickup_date: pickupDateStr,
        pickup_time: '14:00:00',
      }),
    }).finally(() => clearTimeout(timeoutId));

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new BadRequestException(
        data?.error || data?.message || `Delhivery pickup request failed (HTTP ${res.status}).`,
      );
    }
    return { success: true, ...data };
  }

  /**
   * Webhook listener for Delhivery Automated Status Updates (Authenticated or Live-Verified)
   */
  async handleWebhook(body: any, providedSecret?: string) {
    const configuredSecret = (process.env.DELHIVERY_WEBHOOK_SECRET || '').trim();
    if (configuredSecret) {
      const provided = String(providedSecret || '').replace(/^Bearer\s+/i, '').trim();
      const a = crypto.createHash('sha256').update(configuredSecret).digest();
      const b = crypto.createHash('sha256').update(provided).digest();
      if (!provided || !crypto.timingSafeEqual(a, b)) {
        throw new UnauthorizedException('Invalid Delhivery webhook secret.');
      }
    }

    const waybill = String(
      body?.waybill || body?.awb || body?.ShipmentData?.[0]?.Shipment?.AWB || '',
    ).trim();
    const rawStatus = String(
      body?.status || body?.ShipmentData?.[0]?.Shipment?.Status?.Status || '',
    ).trim();

    if (!waybill) {
      return { received: true, ignored: true };
    }

    // If no dedicated webhook secret is configured, NEVER blindly trust raw status in body;
    // instead trigger an authoritative live Delhivery API sync via our private apiToken!
    if (!configuredSecret) {
      if (!this.apiToken) {
        throw new UnauthorizedException(
          'Delhivery webhook rejected: configure DELHIVERY_WEBHOOK_SECRET or DELHIVERY_API_TOKEN.',
        );
      }
      const synced = await this.trackShipment(waybill);
      return { received: true, liveVerified: true, status: synced?.status || 'Synced' };
    }

    if (rawStatus) {
      const existingDoc: any = await this.orderModel
        .findOne({ $or: [{ awbNumber: waybill }, { 'shipment.awb': waybill }] })
        .lean()
        .catch(() => null);
      const mappedStatus = this.mapDelhiveryStatusToOrderStatus(
        rawStatus,
        existingDoc?.orderStatus,
      );
      if (
        mappedStatus === 'CANCELLED' &&
        existingDoc?._id &&
        String(existingDoc.orderStatus || '').toUpperCase() !== 'CANCELLED'
      ) {
        await restoreInventoryForCancelledOrder(
          this.productModel,
          this.orderModel,
          existingDoc._id,
          existingDoc.items || [],
          this.logger,
        ).catch(() => undefined);
      }
      await this.orderModel.findOneAndUpdate(
        { $or: [{ awbNumber: waybill }, { 'shipment.awb': waybill }] },
        {
          $set: {
            orderStatus: mappedStatus,
            'shipment.status': rawStatus,
            'shipment.lastSyncedAt': new Date(),
          },
        },
      );
      this.logger.log(`Order with waybill ${waybill} updated to ${mappedStatus} (Delhivery status: ${rawStatus})`);
    }
    return { received: true };
  }

  /**
   * Internal helper: Sync AWB and Carrier to MongoDB Atlas order
   */
  private async syncOrderAwb(
    orderNumber: string,
    awb: string,
    markShipped: boolean = true,
  ) {
    try {
      const trackingUrl = `https://www.delhivery.com/track/package/${awb}`;
      const query: any = { $or: [{ orderNumber }, { id: orderNumber }] };
      if (orderNumber && orderNumber.match(/^[0-9a-fA-F]{24}$/)) {
        query.$or.push({ _id: orderNumber });
      }

      const updateFields: Record<string, any> = {
        awbNumber: awb,
        carrier: 'Delhivery Express Priority',
        trackingUrl,
        awbLockUntil: null,
        shipment: {
          provider: 'Delhivery',
          awb,
          status: 'Shipment Created',
          currentLocation: 'Origin Logistics Facility',
          trackingUrl,
          lastSyncedAt: new Date(),
          events: [
            {
              status: 'Shipment Created',
              description: 'Official Delhivery Waybill Manifested',
              location: this.pickupLocation,
              timestamp: new Date().toISOString(),
            },
          ],
        },
      };
      if (markShipped) {
        updateFields.orderStatus = 'SHIPPED';
      }

      await this.orderModel.findOneAndUpdate(query, { $set: updateFields });
    } catch (e: any) {
      this.logger.warn(`Could not sync AWB to MongoDB order: ${e.message}`);
    }
  }

  private inferState(pin: string): string {
    const prefix = pin.substring(0, 2);
    const map: Record<string, string> = {
      '11': 'Delhi',
      '12': 'Haryana',
      '13': 'Haryana',
      '14': 'Punjab',
      '15': 'Punjab',
      '16': 'Chandigarh',
      '17': 'Himachal Pradesh',
      '18': 'Jammu & Kashmir',
      '20': 'Uttar Pradesh',
      '30': 'Rajasthan',
      '38': 'Gujarat',
      '40': 'Maharashtra',
      '41': 'Maharashtra',
      '50': 'Telangana',
      '56': 'Karnataka',
      '60': 'Tamil Nadu',
      '68': 'Kerala',
      '70': 'West Bengal',
    };
    return map[prefix] || 'India';
  }
}
