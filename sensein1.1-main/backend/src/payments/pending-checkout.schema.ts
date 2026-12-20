import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PendingCheckoutDocument = PendingCheckout & Document;

@Schema({ timestamps: true, strict: false, collection: 'pending_checkouts' })
export class PendingCheckout {
  @Prop({ required: true, unique: true, index: true })
  cashfreeOrderId: string;

  @Prop({ index: true })
  cfOrderId?: string;

  @Prop({ index: true })
  userId?: string;

  @Prop({ default: 'PENDING', index: true })
  status: string;

  @Prop({ type: Object })
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    landmark?: string;
    city?: string;
    state?: string;
    pincode?: string;
    userId?: string;
  };

  @Prop({ type: Array, default: [] })
  items: Array<any>;

  @Prop({ default: 0 })
  subtotal: number;

  @Prop({ default: 0 })
  discount: number;

  @Prop()
  couponCode?: string;

  @Prop({ default: 0 })
  shippingFee: number;

  @Prop({ required: true })
  total: number;

  @Prop({ type: [String], default: [] })
  freeGifts: string[];

  @Prop()
  completedOrderId?: string;

  @Prop()
  completedOrderNumber?: string;

  @Prop({ type: [String], default: [] })
  processedWebhookKeys?: string[];

  @Prop()
  lastWebhookEvent?: string;

  @Prop()
  failureReason?: string;
}

export const PendingCheckoutSchema = SchemaFactory.createForClass(PendingCheckout);

// Auto-expire abandoned pending checkouts after 30 days
PendingCheckoutSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
