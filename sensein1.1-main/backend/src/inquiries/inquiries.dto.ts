import { IsArray, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export const ALLOWED_INQUIRY_STATUSES = [
  'RECEIVED',
  'New Inquiry',
  'Contacted',
  'Quoted',
  'In Contract',
  'Closed',
] as const;

export class UpdateInquiryStatusDto {
  @ApiProperty({ example: 'Contacted', enum: ALLOWED_INQUIRY_STATUSES })
  @IsString()
  @IsNotEmpty()
  @IsIn(ALLOWED_INQUIRY_STATUSES, {
    message: `status must be one of: ${ALLOWED_INQUIRY_STATUSES.join(', ')}`,
  })
  status: string;
}

export class CreateBulkInquiryDto {
  @ApiProperty({ example: 'Salon & Spa Chain' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  distributionType: string;

  @ApiProperty({ example: 'Luxe Hair & Wellness Atelier' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  organizationName: string;

  @ApiProperty({ example: '07AAAAA0000A1Z5', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  gstin?: string;

  @ApiProperty({ example: 'Vikramaditya Mehta' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  contactPerson: string;

  @ApiProperty({ example: 'concierge@luxeatelier.in' })
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(200)
  email: string;

  @ApiProperty({ example: '+91 98110 22334' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;

  @ApiProperty({ example: '200-500 units' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  estimatedQuantity: string;

  @ApiProperty({ example: '2026-10-15' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  expectedDeliveryDate: string;

  @ApiProperty({ example: ['Haircare', 'Scalp Therapy', 'Amenities'] })
  @IsArray()
  @IsString({ each: true })
  productLines: string[];

  @ApiProperty({ example: 'Looking to stock SENSEIN in 8 flagship salons across Delhi and Mumbai.', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
