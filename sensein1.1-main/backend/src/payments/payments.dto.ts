import { IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({ example: 2498, description: 'Amount in INR' })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ example: 'INR', default: 'INR' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ example: 'receipt_order_001', required: false })
  @IsOptional()
  @IsString()
  receipt?: string;

  @ApiProperty({ example: 'Aditi Sharma', required: false })
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiProperty({ example: 'customer@example.com', required: false })
  @IsOptional()
  @IsString()
  customerEmail?: string;

  @ApiProperty({ example: '9811022334', required: false })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({ example: 'cust_12345', required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ example: 'https://sensein.in/checkout?cf_order_id={order_id}', required: false })
  @IsOptional()
  @IsString()
  returnUrl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  notes?: Record<string, any>;

  @ApiProperty({ required: false, description: 'Full checkout order draft persisted before payment redirect' })
  @IsOptional()
  @IsObject()
  orderDraft?: Record<string, any>;
}

export class VerifyPaymentDto {
  @ApiProperty({ example: 'SEN_1730000000_ab12c' })
  @IsString()
  @IsNotEmpty()
  order_id: string;

  @ApiProperty({ example: '1234567890', required: false })
  @IsOptional()
  @IsString()
  cf_payment_id?: string;

  @ApiProperty({ required: false, description: 'Ignored for pricing/items on public verify' })
  @IsOptional()
  @IsObject()
  orderDraft?: Record<string, any>;
}

export class RecoverOrderDto {
  @ApiProperty({ example: 'SEN_1796553382169_29ysx' })
  @IsString()
  @IsNotEmpty()
  cashfreeOrderId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  overrideDraft?: Record<string, any>;
}

export class ReconcileSettledDto {
  @ApiProperty({ required: false, default: 14 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  days?: number;
}
