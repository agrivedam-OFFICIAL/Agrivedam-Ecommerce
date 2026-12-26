"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, ShoppingCart, Heart, Sparkles, Trash2, ChevronDown } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { computeProductPricing, formatRupee } from '../lib/pricing';

function formatCompactPackLabel(rawLabel) {
  return String(rawLabel || '')
    .replace(/kilograms?\s*\(\s*kg\s*\)/gi, 'kg')
    .replace(/\bkilograms?\b/gi, 'kg')
    .replace(/millilit(?:er|re)s?\s*\(\s*ml\s*\)/gi, 'ml')
    .replace(/\bmillilit(?:er|re)s?\b/gi, 'ml')
    .replace(/grams?\s*\(\s*g\s*\)/gi, 'gm')
    .replace(/\bgrams?\b/gi, 'gm')
    .replace(/lit(?:er|re)s?\s*\(\s*l\s*\)/gi, 'L')
    .replace(/\blit(?:er|re)s?\b/gi, 'L')
    .replace(/(\d+)\s*kg\b/gi, '$1 kg')
    .replace(/(\d+)\s*ml\b/gi, '$1 ml')
    .replace(/(\d+)\s*g\b/gi, '$1 gm')
    .replace(/(\d+)\s*gm\b/gi, '$1 gm')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function ProductCard({ product, isWishlist = false, headingTag = null }) {
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const isWish = isInWishlist(product._id || product.id);

  const variantsList = Array.isArray(product.variants) ? product.variants.filter(Boolean) : [];
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const activeVariant = variantsList.length > 0 ? (variantsList[selectedVariantIdx] || variantsList[0]) : null;

  const primaryImage = product.primaryImage?.url
    || (product.images && product.images.length > 0 ? product.images[0] : null)
    || product.image
    || '/logo.png';

  const secondaryImage = (product.hoverImage?.url && product.hoverImage.url !== primaryImage)
    ? product.hoverImage.url
    : (product.secondaryImage && product.secondaryImage !== primaryImage ? product.secondaryImage : null);

  const primaryFitClass = product.primaryImage?.fitMode === 'contain' ? 'object-contain p-1.5 bg-white' : 'object-cover';
  const hoverFitClass = product.hoverImage?.fitMode === 'contain' ? 'object-contain p-1.5 bg-white' : 'object-cover';
  const primaryAlt = product.primaryImage?.alt || product.seo?.imageAlt || product.name;
  const hoverAlt = product.hoverImage?.alt || `${product.name} alternate view`;
  const productHref = `/products/${product.slug || product._id || product.id}`;

  const {
    currentPrice,
    origPrice,
    savings,
    discountPct,
    hasDiscount
  } = computeProductPricing({
    price: activeVariant ? (activeVariant.price ?? product.price) : product.price,
    originalPrice: activeVariant ? (activeVariant.originalPrice ?? product.originalPrice) : product.originalPrice,
    discountPercent: activeVariant && activeVariant.discountPercent !== undefined
      ? activeVariant.discountPercent
      : product.discountPercent
  });
  const packSize = product.unit || product.weight || 'Standard Pack';
  const activeVariantLabel = activeVariant
    ? (activeVariant.label || `${activeVariant.weight || ''} ${activeVariant.unit || ''}`.trim() || packSize)
    : packSize;
  const activeSku = activeVariant?.sku || product.sku || '';
  const activeStock = activeVariant && activeVariant.stock !== undefined
    ? Number(activeVariant.stock)
    : Number(product.stock || 0);
  const hasSaleBadge = product.isSale || (product.badge && product.badge.toUpperCase().includes('SALE')) || discountPct >= 15;
  const isOutOfStock = product.inStock === false || activeStock <= 0 || product.stockStatus === 'Out of Stock';

  return (
    <div className="group bg-white rounded-2xl border border-agri-cream-dark/80 hover:border-agri-green/40 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col h-full overflow-hidden relative w-full">
      
      {/* Top Promotional & Sale Badges */}
      <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 flex flex-col gap-1 items-start max-w-[70%]">
        {/* SALE TAG - Yellow background per user specification */}
        {hasSaleBadge && (
          <span className="bg-yellow-400 text-slate-950 text-[9px] sm:text-[10px] font-black px-2 sm:px-2.5 py-0.5 rounded-md shadow-md uppercase tracking-wider flex items-center gap-1 border border-yellow-500/60">
            <span>⚡ SALE</span>
          </span>
        )}

        {/* DISCOUNT TAG - Green background per request */}
        {discountPct > 0 && (
          <span className="bg-emerald-600 text-white text-[8px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md shadow-xs uppercase tracking-wider">
            {discountPct}% OFF
          </span>
        )}

        {/* CUSTOM SUPER-ADMIN BADGE */}
        {product.badge && !product.badge.toUpperCase().includes('SALE') && (
          <span className="bg-agri-gold text-[#01422e] text-[8px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md shadow-xs uppercase tracking-wider flex items-center gap-0.5 sm:gap-1 border border-agri-gold-dark/20 truncate max-w-full">
            <Sparkles className="w-2.5 h-2.5 flex-shrink-0" />
            <span className="truncate">{product.badge}</span>
          </span>
        )}
      </div>

      {/* Wishlist toggle / Remove button (Top Right) */}
      <button
        onClick={() => toggleWishlist(product)}
        className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 p-1.5 sm:p-2 rounded-full bg-white/95 backdrop-blur-xs border shadow-2xs transition cursor-pointer ${
          isWishlist
            ? 'text-red-500 hover:text-red-700 hover:bg-red-50 border-[#dfcbba] hover:border-red-300'
            : 'text-gray-400 hover:text-red-500 hover:bg-white border-[#dfcbba] hover:border-agri-gold'
        }`}
        title={isWishlist ? 'Remove from Wishlist' : (isWish ? 'Remove from Wishlist' : 'Add to Wishlist')}
      >
        {isWishlist ? (
          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500" />
        ) : (
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWish ? 'fill-red-500 text-red-500' : ''}`} />
        )}
      </button>

      {/* Image container - slightly compact height */}
      <Link href={productHref} className="block relative w-full aspect-[10/9] flex-shrink-0 bg-[#ece8e0] overflow-hidden">
        {/* Primary Product Image */}
        <Image
          src={primaryImage}
          alt={primaryAlt}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className={`${primaryFitClass} object-center w-full h-full transition-all duration-500 ${
            secondaryImage ? 'sm:group-hover:opacity-0 sm:group-hover:scale-105' : 'group-hover:scale-105'
          } ${isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''}`}
        />

        {/* Secondary Product Image (Swaps seamlessly on pointer hover without layout shifts) */}
        {secondaryImage && (
          <Image
            src={secondaryImage}
            alt={hoverAlt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`hidden sm:block absolute inset-0 ${hoverFitClass} object-center w-full h-full opacity-0 group-hover:opacity-100 transition-all duration-500 group-hover:scale-105 ${
              isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''
            }`}
          />
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/25 flex items-center justify-center p-2 pointer-events-none z-10">
            <span className="bg-red-600 text-white text-[10px] sm:text-xs font-extrabold px-3 py-1.5 rounded-full shadow-lg uppercase tracking-wider border border-white/40">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Product Information - Product name directly below image, compact height on mobile */}
      <div className="p-1.5 sm:p-2.5 flex-1 flex flex-col justify-between">
        <div>
          {/* Product Name immediately under image */}
          {headingTag === 'h3' ? (
            <h3 className="m-0 p-0 text-xs sm:text-sm leading-tight sm:leading-snug mb-0.5 sm:mb-1">
              <Link
                href={productHref}
                className="block font-heading font-bold text-xs sm:text-sm text-gray-900 hover:text-agri-green line-clamp-2 min-h-0 sm:min-h-[2.45rem] transition-colors leading-tight sm:leading-snug"
              >
                {product.name}
              </Link>
            </h3>
          ) : (
            <Link
              href={productHref}
              className="block font-serif font-bold text-xs sm:text-sm text-gray-900 hover:text-agri-green line-clamp-2 min-h-0 sm:min-h-[2.45rem] transition-colors mb-0.5 sm:mb-1 leading-tight sm:leading-snug"
            >
              {product.name}
            </Link>
          )}

          {/* Category & Rating */}
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-0.5 sm:mb-1 gap-1">
            <span className="text-agri-green/80 font-semibold uppercase tracking-wider text-[9px] sm:text-[10px] truncate" title={product.subCategory ? `${product.category} • ${product.subCategory}` : product.category}>
              {product.category}{product.subCategory ? ` • ${product.subCategory}` : ''}
            </span>
            {Number(product.numReviews) > 0 && Number(product.rating) > 0 && (
              <div className="flex items-center gap-0.5 sm:gap-1 text-amber-500 font-bold flex-shrink-0">
                <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-amber-400 text-amber-400" />
                <span>{Number(product.rating).toFixed(1).replace(/\.0$/, '')}</span>
                <span className="text-gray-400 text-[9px] sm:text-[10px]">({product.numReviews})</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-auto pt-0.5 sm:pt-1">
          {/* Price & Discount Section (updates dynamically with selected pack variant, 1-paise exact) */}
          <div className="flex items-baseline gap-1 sm:gap-2 mb-1 sm:mb-1.5 flex-wrap min-h-0 sm:min-h-[1.75rem] content-start">
            <span className="text-sm sm:text-base font-bold text-agri-green">
              ₹{formatRupee(currentPrice)}
            </span>
            {hasDiscount && origPrice > currentPrice && (
              <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                ₹{formatRupee(origPrice)}
              </span>
            )}
            {hasDiscount && savings > 0 && (
              <span className="text-[9px] sm:text-[11px] font-semibold text-emerald-700">
                Save ₹{formatRupee(savings)}
              </span>
            )}
          </div>

          {/* Pack Selector Dropdown (Uniform across single and multi-pack products) */}
          <div className="mb-1 sm:mb-1.5">
            {(() => {
              const dropdownVariants = variantsList.length > 0
                ? variantsList
                : [{
                    _id: 'default_pack',
                    label: activeVariantLabel,
                    price: currentPrice,
                    originalPrice: origPrice,
                    discountPercent: discountPct
                  }];
              return (
                <div className="relative">
                  <select
                    value={variantsList.length > 0 ? selectedVariantIdx : 0}
                    onChange={(e) => {
                      if (variantsList.length > 0) {
                        setSelectedVariantIdx(Number(e.target.value));
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Select Pack Size"
                    className="w-full h-[28px] sm:h-[34px] appearance-none bg-white border border-[#d8cbb8] hover:border-[#01422e] focus:border-[#01422e] rounded-lg px-2 sm:px-2.5 pr-6 sm:pr-7 text-[10.5px] sm:text-xs font-semibold text-gray-800 cursor-pointer focus:outline-none transition shadow-2xs truncate"
                  >
                    {dropdownVariants.map((v, idx) => {
                      const rawLabel = v.label || `${v.weight || ''} ${v.unit || ''}`.trim() || `Pack ${idx + 1}`;
                      const vLabel = formatCompactPackLabel(rawLabel);
                      const vPricing = computeProductPricing({
                        price: v.price ?? product.price,
                        originalPrice: v.originalPrice ?? product.originalPrice,
                        discountPercent: v.discountPercent !== undefined ? v.discountPercent : product.discountPercent
                      });
                      return (
                        <option key={v._id || idx} value={idx}>
                          {vLabel}{vPricing.currentPrice > 0 ? ` — ₹${formatRupee(vPricing.currentPrice)}` : ''}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              );
            })()}
          </div>

          {/* Action Button (Add to Cart vs Move to Cart) */}
          <button
            onClick={() => {
              const itemToAdd = {
                ...product,
                price: currentPrice,
                originalPrice: origPrice,
                discountPercent: discountPct,
                sku: activeSku,
                weight: activeVariantLabel,
                unit: activeVariantLabel,
                ...(activeVariant ? { selectedVariant: activeVariantLabel } : {})
              };
              if (isWishlist) {
                const added = addToCart(itemToAdd, 1);
                if (added !== false) {
                  toggleWishlist(product);
                }
              } else {
                addToCart(itemToAdd, 1);
              }
            }}
            disabled={isOutOfStock}
            className="relative overflow-hidden group w-full py-1.5 px-1.5 sm:px-3 bg-agri-gold md:bg-amber-50 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] rounded-xl text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap active:scale-[0.98]"
          >
            <span className="hidden md:block absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
            <ShoppingCart className="move-to-cart-icon relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#01422e] dark:group-hover:!text-black transition-colors flex-shrink-0" />
            <span className="move-to-cart-text relative z-10 font-bold text-[#01422e] dark:group-hover:!text-black transition-colors">
              {!isOutOfStock ? (isWishlist ? 'Move to Cart' : 'Add To Cart') : 'Out of Stock'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
