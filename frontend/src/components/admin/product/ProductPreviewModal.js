"use client";

import React, { useState } from 'react';
import { X, Monitor, Smartphone, ShoppingCart, Star, Video, CheckCircle2 } from 'lucide-react';

export default function ProductPreviewModal({ isOpen, onClose, previewData }) {
  const [device, setDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [hovered, setHovered] = useState(false);

  if (!isOpen || !previewData) return null;

  const {
    name,
    category,
    price,
    originalPrice,
    discountPercent,
    description,
    primaryImage,
    hoverImage,
    galleryImages = [],
    productVideo,
    slug,
    seo,
    status,
    stock,
    unit,
    benefits = [],
  } = previewData;

  const primaryUrl = primaryImage?.url || '/logo.png';
  const hoverUrl = hoverImage?.url || '';
  const shownCardImg = hovered && hoverUrl ? hoverUrl : primaryUrl;
  const shownFit = hovered && hoverUrl ? (hoverImage?.fitMode || 'contain') : (primaryImage?.fitMode || 'contain');

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs">
      <div className="bg-[#fcfaf7] rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba]">
        {/* Header */}
        <div className="bg-[#01422e] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-base text-agri-gold">
              Storefront Preview ({status === 'draft' ? 'DRAFT' : 'PUBLISHED'})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white/10 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  device === 'desktop' ? 'bg-agri-gold text-[#01422e]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  device === 'mobile' ? 'bg-agri-gold text-[#01422e]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-white/80 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="flex-1 overflow-y-auto p-5 flex justify-center">
          <div
            className={`transition-all duration-300 bg-white rounded-3xl border border-[#dfcbba] shadow-md p-5 space-y-6 ${
              device === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
            }`}
          >
            {/* 1. Product Card Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <span>Product Card Preview ({device === 'desktop' ? 'Hover card to test secondary image' : 'Mobile touch view'})</span>
              </div>
              <div
                onMouseEnter={() => device === 'desktop' && setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                className="w-[220px] bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs"
              >
                <div className="relative aspect-[10/9] bg-[#ece8e0] flex items-center justify-center overflow-hidden">
                  <img
                    src={shownCardImg}
                    alt={seo?.imageAlt || name || 'Product preview'}
                    className={`w-full h-full transition-all duration-300 ${shownFit === 'cover' ? 'object-cover' : 'object-contain p-1.5'}`}
                  />
                  {Number(discountPercent) > 0 && (
                    <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
                <div className="p-2.5 space-y-1">
                  <div className="text-[10px] font-semibold uppercase text-agri-green/80">{category || 'Category'}</div>
                  <div className="font-serif font-bold text-xs text-gray-900 line-clamp-2">{name || 'Product Title'}</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-sm text-[#01422e]">₹{price || originalPrice || 0}</span>
                    {Number(originalPrice) > Number(price) && (
                      <span className="text-[10px] text-gray-400 line-through">₹{originalPrice}</span>
                    )}
                  </div>
                  <div className="text-[10px] text-gray-500">Pack: {unit || '500g'}</div>
                  <div className="mt-1 py-1.5 bg-agri-gold text-[#01422e] text-center text-[10px] font-bold rounded flex items-center justify-center gap-1">
                    <ShoppingCart className="w-3 h-3" />
                    <span>{Number(stock) > 0 ? 'Add To Cart' : 'Out of Stock'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Product Detail Page Preview */}
            <div className="pt-4 border-t border-gray-100 space-y-3">
              <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                Product Detail Page Preview
              </div>
              <div className={`grid gap-5 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-12'}`}>
                <div className={device === 'mobile' ? 'space-y-2' : 'col-span-5 space-y-2'}>
                  <div className="aspect-square rounded-2xl border border-[#dfcbba] bg-white overflow-hidden flex items-center justify-center">
                    <img
                      src={primaryUrl}
                      alt={seo?.imageAlt || name || 'Primary'}
                      className={`w-full h-full ${primaryImage?.fitMode === 'cover' ? 'object-cover' : 'object-contain p-2'}`}
                    />
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <img src={primaryUrl} alt="Primary thumb" className="w-12 h-12 rounded-lg border-2 border-[#01422e] object-contain bg-white" />
                    {galleryImages.map((g, i) => (
                      <img key={i} src={g.url} alt={`Gallery ${i + 1}`} className="w-12 h-12 rounded-lg border border-gray-200 object-contain bg-white" />
                    ))}
                    {(productVideo?.url || productVideo?.embedUrl) && (
                      <div className="w-12 h-12 rounded-lg border border-agri-gold bg-[#01422e] text-agri-gold flex items-center justify-center shrink-0">
                        <Video className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                </div>

                <div className={device === 'mobile' ? 'space-y-2.5' : 'col-span-7 space-y-2.5'}>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#f5efe6] text-[#01422e] border border-[#dfcbba]">
                    {category || 'Organic'}
                  </span>
                  <h2 className="font-serif text-xl font-bold text-gray-900">{name || 'Product Name'}</h2>
                  <div className="text-2xl font-extrabold text-[#01422e]">
                    ₹{price || originalPrice || 0}{' '}
                    {Number(originalPrice) > Number(price) && (
                      <span className="text-sm text-gray-400 line-through font-normal">₹{originalPrice}</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{description || 'Product description preview.'}</p>
                  {benefits.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {benefits.slice(0, 4).map((b, i) => (
                        <div key={i} className="text-[11px] text-gray-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. SEO Snippet Preview */}
            <div className="pt-4 border-t border-gray-100 space-y-1.5">
              <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">SEO Search Snippet</div>
              <div className="p-3 rounded-xl bg-[#fcfbf9] border border-gray-200">
                <div className="text-[11px] font-mono text-emerald-800">agrivedam.com/products/{slug || 'product-slug'}</div>
                <div className="text-sm font-semibold text-[#1a0dab]">{seo?.title || `${name || 'Product'} | Shop Online`}</div>
                <div className="text-xs text-gray-600 line-clamp-2">{seo?.metaDescription || description || 'Product meta description.'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
