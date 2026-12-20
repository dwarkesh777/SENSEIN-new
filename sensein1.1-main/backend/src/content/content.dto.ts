import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class BannerSlideDto {
  @ApiPropertyOptional({ example: 'slide-1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional({ example: 'OFFICIAL SENSEIN® PARIS' })
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiPropertyOptional({ example: 'SALON LUXURY RE-ENGINEERED' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({ example: 'EXPLORE COLLECTION' })
  @IsOptional()
  @IsString()
  ctaText?: string;

  @ApiPropertyOptional({ example: '/shop' })
  @IsOptional()
  @IsString()
  ctaLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mobileImageUrl?: string;

  @ApiPropertyOptional({ example: 40 })
  @IsOptional()
  @IsNumber()
  overlayDarkness?: number;

  @ApiPropertyOptional({ example: 'center' })
  @IsOptional()
  @IsString()
  textAlign?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showContent?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showCta?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBannerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional({ example: 'OFFICIAL SENSEIN® PARIS' })
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiPropertyOptional({ example: 'SALON LUXURY RE-ENGINEERED' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({ example: 'EXPLORE COLLECTION' })
  @IsOptional()
  @IsString()
  ctaText?: string;

  @ApiPropertyOptional({ example: '/shop' })
  @IsOptional()
  @IsString()
  ctaLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mobileImageUrl?: string;

  @ApiPropertyOptional({ example: 40 })
  @IsOptional()
  @IsNumber()
  overlayDarkness?: number;

  @ApiPropertyOptional({ example: 'center' })
  @IsOptional()
  @IsString()
  textAlign?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showContent?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showCta?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showArc?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ type: [BannerSlideDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BannerSlideDto)
  slides?: BannerSlideDto[];

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  autoplay?: boolean;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsNumber()
  autoplayIntervalSeconds?: number;
}

export class UpdatePrivilegeBannerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional({ example: 'Privilege Unlocks' })
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiProperty({ example: 'Luxury Tier Gifts with Every Order' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({ example: 'Start Curating Your Bag' })
  @IsOptional()
  @IsString()
  ctaText?: string;

  @ApiPropertyOptional({ example: '/shop' })
  @IsOptional()
  @IsString()
  ctaLink?: string;

  @ApiPropertyOptional({ example: '#5A3859' })
  @IsOptional()
  @IsString()
  backgroundColor?: string;

  @ApiPropertyOptional({ example: '#FFFFFF' })
  @IsOptional()
  @IsString()
  textColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ShowcaseCardDto {
  @ApiProperty({ example: 'card-1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional({ example: 'image', enum: ['image', 'video'] })
  @IsOptional()
  @IsString()
  mediaType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  productSlug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tag?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  rating?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  mrp?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  href?: string;
}

export class UpdateShowcaseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  selectedProductId?: string;

  @ApiProperty({ type: [ShowcaseCardDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShowcaseCardDto)
  cards: ShowcaseCardDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoRotate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  rotationIntervalMs?: number;
}

export class BeforeAfterItemDto {
  @ApiProperty({ example: 'frizz-defense' })
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  beforeImage: string;

  @ApiProperty()
  @IsString()
  afterImage: string;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @IsNumber()
  initialPos?: number;
}

export class UpdateBeforeAfterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stat1Value?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stat1Label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stat2Value?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stat2Label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stat3Value?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stat3Label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  disclaimer?: string;

  @ApiProperty({ type: [BeforeAfterItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BeforeAfterItemDto)
  items: BeforeAfterItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class AnnouncementItemDto {
  @ApiProperty({ example: 'ticker-1' })
  @IsString()
  id: string;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  text: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isTag?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  link?: string;
}

export class UpdateAnnouncementDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  speedSeconds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  separator?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  backgroundColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  textColor?: string;

  @ApiProperty({ type: [AnnouncementItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnnouncementItemDto)
  items: AnnouncementItemDto[];
}

export class CartMilestoneTierDto {
  @ApiProperty({ example: 'tier-1' })
  @IsString()
  id: string;

  @ApiProperty({ example: 999 })
  @IsNumber()
  threshold: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  itemsRequired?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  cardLabel?: string;

  @ApiProperty()
  @IsString()
  reward: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  rewardValue?: number;
}

export class UpdateCartMilestonesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ type: [CartMilestoneTierDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartMilestoneTierDto)
  tiers: CartMilestoneTierDto[];
}
