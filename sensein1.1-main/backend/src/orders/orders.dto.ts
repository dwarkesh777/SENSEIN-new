import { ArrayMinSize, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested, IsDefined } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

const optionalString = () =>
  Transform(({ value }) => {
    if (value === null || value === undefined) return undefined;
    const str = String(value).trim();
    return str === '' ? undefined : str;
  });

export class CreateOrderCustomerDto {
  @ApiProperty({ example: 'Aditi Sharma' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'aditi.sharma@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '9876543210' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'Villa 14, Magnolia Gardens' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 'Golf Course Road' })
  @IsOptional()
  @optionalString()
  @IsString()
  landmark?: string;

  @ApiProperty({ example: '122001' })
  @IsString()
  @IsNotEmpty()
  pincode: string;

  @ApiProperty({ example: 'Gurugram' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Haryana' })
  @IsString()
  @IsNotEmpty()
  state: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  userId?: string;
}

export class OrderItemDto {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  size?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  image?: string;
}

export class CreateOrderDto {
  @ApiProperty({ type: CreateOrderCustomerDto })
  @ValidateNested()
  @Type(() => CreateOrderCustomerDto)
  @IsDefined()
  customer: CreateOrderCustomerDto;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiProperty({ example: 2598 })
  @IsNumber()
  @Min(0)
  subtotal: number;

  @ApiProperty({ example: 259 })
  @IsNumber()
  @Min(0)
  discount: number;

  @ApiProperty({ example: 'LUXE10', required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  couponCode?: string;

  @ApiProperty({ example: 0 })
  @IsNumber()
  @Min(0)
  shippingFee: number;

  @ApiProperty({ example: 2339 })
  @IsNumber()
  @Min(0)
  total: number;

  @ApiProperty({ example: 'cashfree', enum: ['cashfree'] })
  @IsString()
  paymentMethod: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  cashfreePaymentId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  cashfreeOrderId?: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  freeGifts?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @optionalString()
  @IsString()
  userId?: string;

  @ApiProperty({ required: false, enum: ['PAID', 'PENDING', 'FAILED'] })
  @IsOptional()
  @optionalString()
  @IsString()
  paymentStatus?: string;
}

export class UpdateAdminVisibilityDto {
  @ApiProperty({ type: [String], example: ['SEN-2026-12345'] })
  @IsArray()
  @IsString({ each: true })
  ids: string[];

  @ApiProperty({ example: true })
  @IsBoolean()
  hidden: boolean;
}

export const ALLOWED_ORDER_STATUSES = [
  'PENDING_CONFIRMATION',
  'PENDING',
  'CONFIRMED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const;

export class UpdateOrderStatusDto {
  @ApiProperty({ example: 'CONFIRMED', enum: ALLOWED_ORDER_STATUSES })
  @IsString()
  @IsNotEmpty()
  status: string;
}

export class UpdateOrderDetailsDto {
  @ApiProperty({ type: CreateOrderCustomerDto })
  @ValidateNested()
  @Type(() => CreateOrderCustomerDto)
  @IsDefined()
  customer: CreateOrderCustomerDto;

  @ApiProperty({ type: [OrderItemDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items?: OrderItemDto[];
}
