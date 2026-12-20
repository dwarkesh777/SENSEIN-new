'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, Heart, Plus, Minus, Check, ShoppingBag } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { useFlyToCart } from '@/components/fly-to-cart';
import { getProductTagBadge } from '@/lib/product-tags';

export interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    subtitle?: string;
    category: string;
    curatedCollection?: string;
    price: number;
    mrp: number;
    discountPercentage?: number;
    netVolume?: string;
    rating: number;
    reviewCount: number;
    images: string[];
    badges?: string[];
    stock?: number;
    inStock?: boolean;
    variants?: Array<{
      size: string;
      price: number;
      mrp: number;
      inStock: boolean;
    }>;
  };
  layout?: 'grid' | 'list';
}

export function ProductCard({ product, layout = 'grid' }: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [limitNotice, setLimitNotice] = useState(false);
  const { items, addItem, updateQuantity } = useCartStore();
  const { flyToCart } = useFlyToCart();

  const rawStock =
    typeof product.stock === 'number' && !isNaN(product.stock)
      ? Math.max(0, Math.floor(product.stock))
      : 50;
  const availableStock = rawStock;
  const isOutOfStock = availableStock <= 0;

  const productSize = product.netVolume || 'Standard Size';
  const cartItem = items.find((item) => item.id === product.id);
  const quantityInCart = cartItem ? cartItem.quantity : 0;
  const totalProductQtyInCart = items
    .filter((item) => item.id === product.id)
    .reduce((sum, item) => sum + item.quantity, 0);
  const remainingToAdd = Math.max(0, availableStock - totalProductQtyInCart);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock || remainingToAdd <= 0) {
      setLimitNotice(true);
      setTimeout(() => setLimitNotice(false), 2000);
      return;
    }
    const productImage = product.images[0] || 'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/sensein-hair-wax-1.jpg';
    const result = addItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      mrp: product.mrp,
      size: cartItem?.size || productSize,
      image: productImage,
      category: product.category,
      stock: availableStock,
      inStock: !isOutOfStock,
    });
    if (result?.ok) {
      flyToCart(e, productImage);
    } else {
      setLimitNotice(true);
      setTimeout(() => setLimitNotice(false), 2000);
    }
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (remainingToAdd <= 0) {
      setLimitNotice(true);
      setTimeout(() => setLimitNotice(false), 2000);
      return;
    }
    updateQuantity(product.id, 1, cartItem?.size || productSize);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setLimitNotice(false);
    updateQuantity(product.id, -1, cartItem?.size || productSize);
  };

  const discountPercent =
    product.discountPercentage ||
    Math.round(((product.mrp - product.price) / product.mrp) * 100);
  const tagBadge = getProductTagBadge(product.curatedCollection);
  const productHref = `/product/${encodeURIComponent(product.slug || product.id)}`;

  if (layout === 'list') {
    return (
      <div data-product-card className="bg-white rounded-sm border border-border hover:border-plum/40 transition-all duration-300 p-4 flex flex-col sm:flex-row gap-6 items-center group">
        <Link
          href={productHref}
          className="relative w-full sm:w-48 h-48 bg-[#F8F5F2] flex-shrink-0 overflow-hidden flex items-center justify-center"
        >
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              className={`object-contain w-full h-full p-2 group-hover:scale-105 transition-transform duration-500 ${
                isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-charcoal-muted">SENSEIN</div>
          )}
          {/* Top Left Stock / Discount Badge */}
          {isOutOfStock ? (
            <div className="absolute top-2 left-2 z-10 pointer-events-none">
              <span className="bg-red-600 text-white text-[9px] font-bold px-2 py-0.5 tracking-wider uppercase rounded-[2px] shadow-xs whitespace-nowrap block">
                Out of Stock
              </span>
            </div>
          ) : discountPercent > 0 ? (
            <div className="absolute top-2 left-2 z-10 pointer-events-none">
              <span className="bg-plum text-white text-[9px] font-bold px-1.5 py-0.5 tracking-wider uppercase rounded-[2px] shadow-xs whitespace-nowrap block">
                -{discountPercent}% OFF
              </span>
            </div>
          ) : null}
          {/* Top Right Tag Badge */}
          {tagBadge && (
            <div className="absolute top-2 right-2 z-10 pointer-events-none">
              <span
                className={`text-[8px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full shadow-xs whitespace-nowrap block ${tagBadge.badgeClassName}`}
              >
                {tagBadge.label}
              </span>
            </div>
          )}
        </Link>

        <div className="flex-1 flex flex-col justify-between w-full">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] uppercase tracking-widest text-charcoal-muted font-medium">
                {product.category}
              </span>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setIsWishlisted(!isWishlisted);
                }}
                className={`p-1.5 transition ${isWishlisted ? 'text-plum' : 'text-charcoal-muted hover:text-plum'}`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-plum' : ''}`} />
              </button>
            </div>

            <Link href={productHref}>
              <h3 className="font-sans text-lg font-bold text-charcoal group-hover:text-plum transition-colors line-clamp-1 tracking-tight">
                {product.name}
              </h3>
            </Link>

            {product.subtitle && (
              <p className="text-xs text-charcoal-muted line-clamp-1 mt-0.5 font-light">
                {product.subtitle}
              </p>
            )}

            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center text-gold text-xs">
                <Star className="w-3.5 h-3.5 fill-gold" />
                <span className="ml-1 font-semibold text-charcoal text-xs">{product.rating}</span>
              </div>
              <span className="text-charcoal-muted text-[11px]">({product.reviewCount} reviews)</span>
              {product.netVolume && (
                <span className="text-[11px] bg-alabaster px-2 py-0.5 rounded text-charcoal-muted border border-border">
                  {product.netVolume}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/50">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-charcoal">₹{product.price.toLocaleString('en-IN')}</span>
              {product.mrp > product.price && (
                <span className="text-xs text-charcoal-muted line-through">₹{product.mrp.toLocaleString('en-IN')}</span>
              )}
            </div>

            {isOutOfStock ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="px-4 py-2 bg-neutral-200 text-neutral-600 text-xs font-semibold uppercase tracking-wider rounded-sm cursor-not-allowed"
              >
                Out of Stock
              </button>
            ) : quantityInCart > 0 ? (
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center border border-plum rounded bg-plum/5 px-2 py-1 space-x-3">
                  <button
                    onClick={handleDecrement}
                    className="w-6 h-6 rounded flex items-center justify-center text-plum hover:bg-plum hover:text-white transition"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-bold text-plum">{quantityInCart}</span>
                  <button
                    onClick={handleIncrement}
                    disabled={remainingToAdd <= 0}
                    title={remainingToAdd <= 0 ? `Only ${availableStock} in stock` : 'Add one more'}
                    className={`w-6 h-6 rounded flex items-center justify-center transition ${
                      remainingToAdd <= 0
                        ? 'text-charcoal-muted/40 cursor-not-allowed'
                        : 'text-plum hover:bg-plum hover:text-white'
                    }`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                {(limitNotice || remainingToAdd <= 0) && (
                  <span className="text-[10px] font-semibold text-amber-700">
                    Max {availableStock} in stock
                  </span>
                )}
              </div>
            ) : (
              <button
                onClick={handleAddToCart}
                className="px-4 py-2 bg-plum hover:bg-plum-dark text-white text-xs font-semibold uppercase tracking-wider transition rounded-sm flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Add to Bag
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-product-card
      className="bg-white rounded-md border border-border hover:border-plum/40 hover:shadow-luxury transition-all duration-300 flex flex-col group relative overflow-hidden h-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image Stage */}
      <Link
        href={productHref}
        className="relative aspect-square w-full bg-[#FAF7F5] overflow-hidden flex items-center justify-center p-2.5 sm:p-4 block"
      >
        <img
          src={isHovered && product.images[1] ? product.images[1] : product.images[0]}
          alt={product.name}
          className={`object-contain w-full h-full transform group-hover:scale-105 transition-transform duration-500 ease-out ${
            isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''
          }`}
        />

        {/* Top Left Stock / Discount Badge */}
        {isOutOfStock ? (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 pointer-events-none">
            <span className="bg-red-600 text-white text-[8px] sm:text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-[2px] shadow-xs whitespace-nowrap block">
              Out of Stock
            </span>
          </div>
        ) : discountPercent > 0 ? (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 pointer-events-none">
            <span className="bg-plum text-white text-[8px] sm:text-[9px] font-bold tracking-wider uppercase px-1.5 sm:px-2 py-0.5 rounded-[2px] shadow-xs whitespace-nowrap block">
              -{discountPercent}% OFF
            </span>
          </div>
        ) : null}

        {/* Top Right Tag Badge */}
        {isOutOfStock ? null : availableStock <= 5 ? (
          <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 pointer-events-none">
            <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[8px] sm:text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full shadow-xs whitespace-nowrap block">
              Only {availableStock} left
            </span>
          </div>
        ) : tagBadge ? (
          <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 pointer-events-none">
            <span
              className={`text-[8px] sm:text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full shadow-xs whitespace-nowrap block ${tagBadge.badgeClassName}`}
            >
              {tagBadge.label}
            </span>
          </div>
        ) : null}

        {/* Net Volume Tag overlay bottom right */}
        {product.netVolume && (
          <span className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-xs text-[9px] sm:text-[10px] text-charcoal font-medium px-1.5 py-0.5 rounded-[2px] border border-border/80">
            {product.netVolume}
          </span>
        )}
      </Link>

      {/* Card Content Details */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category Tag & Wishlist */}
          <div className="flex items-center justify-between mb-0.5 sm:mb-1">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-charcoal-muted font-semibold">
              {product.category}
            </span>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsWishlisted(!isWishlisted);
              }}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all duration-200 -mr-1 ${
                isWishlisted
                  ? 'text-plum bg-plum/10 shadow-xs'
                  : 'text-charcoal-muted hover:text-plum hover:bg-neutral-100'
              }`}
              aria-label="Wishlist toggle"
            >
              <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-plum text-plum' : ''}`} />
            </button>
          </div>

          {/* Product Title */}
          <Link href={productHref} className="block group-hover:text-plum transition-colors">
            <h3 className="font-sans text-xs sm:text-sm md:text-[15px] font-bold text-charcoal leading-snug line-clamp-2 min-h-[32px] sm:min-h-[40px] tracking-tight">
              {product.name}
            </h3>
          </Link>

          {/* Ratings & Volume & Reviews */}
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <div className="flex items-center text-gold">
              <Star className="w-3 h-3 fill-gold text-gold" />
              <span className="text-[11px] sm:text-xs font-bold text-charcoal ml-0.5">{product.rating}</span>
            </div>
            {product.netVolume && (
              <span className="text-[9px] sm:text-[10px] bg-neutral-100 text-charcoal-muted px-1.5 py-0.2 rounded border border-neutral-200">
                {product.netVolume}
              </span>
            )}
            <span className="text-charcoal-subtle text-[10px] sm:text-[11px]">({product.reviewCount})</span>
          </div>
        </div>

        {/* Pricing & Interactive Add to Cart / Counter */}
        <div className="mt-2.5 sm:mt-3 pt-2 sm:pt-2.5 border-t border-border/60">
          <div className="flex items-baseline justify-between mb-2 sm:mb-2.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-bold text-charcoal tracking-tight">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.mrp > product.price && (
                <span className="text-[10px] sm:text-xs text-charcoal-muted line-through">
                  ₹{product.mrp.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            {discountPercent > 0 && (
              <span className="text-[9px] sm:text-[10px] text-emerald-accent font-semibold hidden xs:inline">
                Save ₹{(product.mrp - product.price).toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {/* Interactive Stepper or Button */}
          {isOutOfStock ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="w-full py-2 px-3 bg-neutral-200 text-neutral-600 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] rounded-sm flex items-center justify-center gap-1.5 cursor-not-allowed"
            >
              Out of Stock
            </button>
          ) : quantityInCart > 0 ? (
            <div className="space-y-1">
              <div className="w-full flex items-center justify-between bg-plum text-white rounded-sm py-1.5 px-2.5 shadow-sm">
                <button
                  onClick={handleDecrement}
                  className="w-6 h-6 flex items-center justify-center text-white/90 hover:text-white hover:bg-white/20 rounded transition active:scale-90 font-bold"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-white tracking-wider">
                  {quantityInCart}
                </span>
                <button
                  onClick={handleIncrement}
                  disabled={remainingToAdd <= 0}
                  title={remainingToAdd <= 0 ? `Only ${availableStock} in stock` : 'Increase quantity'}
                  className={`w-6 h-6 flex items-center justify-center rounded transition font-bold ${
                    remainingToAdd <= 0
                      ? 'text-white/35 cursor-not-allowed'
                      : 'text-white/90 hover:text-white hover:bg-white/20 active:scale-90'
                  }`}
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {(limitNotice || remainingToAdd <= 0) && (
                <p className="text-[10px] text-center font-semibold text-amber-700">
                  Max {availableStock} available in stock
                </p>
              )}
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              className="w-full py-2 px-3 bg-plum hover:bg-plum-dark text-white text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] transition-all duration-200 rounded-sm flex items-center justify-center gap-1.5 shadow-sm hover:shadow active:scale-[0.99]"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Add to Bag
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
