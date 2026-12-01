"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, ShoppingCart, Heart, Check, Sparkles, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product, isWishlist = false }) {
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const isWish = isInWishlist(product._id || product.id);

  const primaryImage = product.images && product.images.length > 0 
    ? product.images[0] 
    : (product.image || '/logo.png');

  const secondaryImage = (product.images && product.images.length > 1 && product.images[1] && product.images[1] !== primaryImage)
    ? product.images[1]
    : (product.secondaryImage && product.secondaryImage !== primaryImage ? product.secondaryImage : null);

  const origPrice = Number(product.originalPrice) || 0;
  const currentPrice = Number(product.price) || origPrice;
  const discountPct = Number(product.discountPercent) || (origPrice > currentPrice ? Math.round(((origPrice - currentPrice) / origPrice) * 100) : 0);
  const savings = origPrice > currentPrice ? origPrice - currentPrice : 0;
  const packSize = product.unit || product.weight || 'Standard Pack';
  const hasSaleBadge = product.isSale || (product.badge && product.badge.toUpperCase().includes('SALE')) || discountPct >= 15;
  const isOutOfStock = product.inStock === false || Number(product.stock) <= 0 || product.stockStatus === 'Out of Stock';

  return (
    <div className="group bg-white rounded-2xl border border-agri-cream-dark/80 hover:border-agri-green/40 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden relative">
      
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

      {/* Image container - compact aspect-square with full object-cover and smooth secondary image hover */}
      <Link href={`/products/${product._id || product.id || product.slug}`} className="block relative w-full aspect-square bg-[#ece8e0] overflow-hidden">
        {/* Primary Product Image */}
        <Image
          src={primaryImage}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className={`object-cover object-center w-full h-full transition-all duration-500 ${
            secondaryImage ? 'group-hover:opacity-0 group-hover:scale-105' : 'group-hover:scale-105'
          } ${isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''}`}
        />

        {/* Secondary Product Image (Swaps seamlessly on pointer hover without layout shifts) */}
        {secondaryImage && (
          <Image
            src={secondaryImage}
            alt={`${product.name} alternate view`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={`absolute inset-0 object-cover object-center w-full h-full opacity-0 group-hover:opacity-100 transition-all duration-500 group-hover:scale-105 ${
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

      {/* Product Information - Compact height */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-1 gap-1">
            <span className="text-agri-green/80 font-semibold uppercase tracking-wider text-[9px] sm:text-[10px] truncate" title={product.subCategory ? `${product.category} • ${product.subCategory}` : product.category}>
              {product.category}{product.subCategory ? ` • ${product.subCategory}` : ''}
            </span>
            <div className="flex items-center gap-0.5 sm:gap-1 text-amber-500 font-bold flex-shrink-0">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-amber-400 text-amber-400" />
              <span>{product.rating || 4.9}</span>
              <span className="text-gray-400 text-[9px] sm:text-[10px]">({product.numReviews || 98})</span>
            </div>
          </div>

          {/* Product Name */}
          <Link
            href={`/products/${product._id || product.id || product.slug}`}
            className="block font-serif font-bold text-xs sm:text-sm text-gray-900 hover:text-agri-green line-clamp-2 transition-colors mb-1 leading-snug"
          >
            {product.name}
          </Link>

          {/* Unit / Pack Size */}
          <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium mb-1.5 sm:mb-2 truncate">
            {Array.isArray(product.variants) && product.variants.length > 1 ? (
              <>
                <span className="text-gray-500 font-medium">Packs: </span>
                <span className="text-emerald-800 font-bold">
                  {product.variants.map((v) => v.label || `${v.weight} ${v.unit}`.trim()).filter(Boolean).join(', ')}
                </span>
              </>
            ) : (
              <>
                <span className="text-gray-500 font-medium">Pack: </span>
                <span className="text-gray-700 font-semibold">{packSize}</span>
              </>
            )}
          </p>
        </div>

        <div>
          {/* Price & Discount Section */}
          <div className="flex items-baseline gap-1 sm:gap-2 mb-2 sm:mb-2.5 flex-wrap">
            <span className="text-sm sm:text-base font-bold text-agri-green">
              ₹{currentPrice}
            </span>
            {origPrice > currentPrice && (
              <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                ₹{origPrice}
              </span>
            )}
            {savings > 0 && (
              <span className="text-[9px] sm:text-[11px] font-semibold text-emerald-700">
                Save ₹{savings}
              </span>
            )}
          </div>

          {/* Action Button (Add to Cart vs Move to Cart) */}
          <button
            onClick={() => {
              if (isWishlist) {
                const added = addToCart(product, 1);
                if (added !== false) {
                  toggleWishlist(product);
                }
              } else {
                addToCart(product, 1);
              }
            }}
            disabled={isOutOfStock}
            className="relative overflow-hidden group w-full py-2 px-1.5 sm:px-3 bg-agri-gold md:bg-amber-50 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] rounded-xl md:rounded-none text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap active:scale-[0.98]"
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
