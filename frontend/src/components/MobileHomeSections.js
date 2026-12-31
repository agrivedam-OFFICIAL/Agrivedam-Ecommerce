"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Play,
  Star,
} from 'lucide-react';
import ProductCard from './ProductCard';
import ScrollableCatalogueSection from './ScrollableCatalogueSection';
import ShopByCategorySection from './ShopByCategorySection';
import { resolveCatalogueProducts, sortProductsByPriority } from '../lib/homeLayout';
import {
  MOBILE_CATALOGUE_KEYS,
  heroCropStyle,
  mergeMobileLayout,
  resolveFontStack,
  safeMobileHref,
} from '../lib/mobileLayout';

function SmartLink({ href, className, style, children }) {
  const safe = safeMobileHref(href);
  if (!safe) return null;
  if (safe.startsWith('/') || safe.startsWith('#')) {
    return (
      <Link href={safe} className={className} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      {children}
    </a>
  );
}

function EmptySlot({ className = '', iconCls = 'w-5 h-5', label = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`mobile-empty-slot flex flex-col items-center justify-center gap-1 border border-dashed border-[#01422E]/25 bg-[#EEDCCD]/35 text-[#01422E]/35 ${className}`}
    >
      <ImageIcon className={iconCls} strokeWidth={1.5} />
      {label && <span className="text-[9.5px] font-medium">{label}</span>}
    </div>
  );
}

function MobileSectionHeader({ id, heading, subtitle, viewAllText, viewAllHref, accentColor, headingColor, bodyColor, headingFont, bodyFont, isPreview }) {
  if (!heading && !subtitle && !viewAllText) return null;
  return (
    <div className="flex items-start justify-between gap-2 mb-3">
      <div className="min-w-0 space-y-0.5">
        {heading && (
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-1 h-5 rounded-full flex-shrink-0"
              style={{ backgroundColor: accentColor || '#01422E' }}
            />
            <h2
              id={id}
              className="font-bold text-[1.15rem] sm:text-[1.3rem] leading-tight tracking-tight"
              style={{ fontFamily: headingFont, color: headingColor || '#01422E' }}
            >
              {heading}
            </h2>
          </div>
        )}
        {subtitle && (
          <p
            className="text-[12.5px] leading-snug pl-3"
            style={{ fontFamily: bodyFont, color: bodyColor || '#4B5563' }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {viewAllText && viewAllHref && (
        isPreview ? (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#01422E]/30 text-[10.5px] font-bold whitespace-nowrap flex-shrink-0"
            style={{ color: accentColor || '#01422E' }}
          >
            <span>{viewAllText}</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        ) : (
          <SmartLink
            href={viewAllHref}
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-full border border-[#01422E]/30 text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 active:scale-95 transition"
            style={{ color: accentColor || '#01422E' }}
          >
            <span>{viewAllText}</span>
            <ArrowRight className="w-3 h-3" />
          </SmartLink>
        )
      )}
    </div>
  );
}

function PreviewMiniCard({ product, radiusPx, surfaceBg, headingFont, bodyFont, headingColor, accentColor }) {
  const img = product.primaryImage?.url || product.images?.[0] || product.image || '';
  return (
    <div
      className="mobile-card-surface border border-[#01422E]/12 overflow-hidden flex flex-col h-full"
      style={{ backgroundColor: surfaceBg || '#FFFFFF', borderRadius: `${radiusPx}px` }}
    >
      <div className="aspect-square bg-[#EEDCCD]/30 overflow-hidden flex items-center justify-center">
        {img ? (
          <img src={img} alt={product.name || ''} className="w-full h-full object-cover" />
        ) : (
          <ImageIcon className="w-5 h-5 text-stone-400" />
        )}
      </div>
      <div className="p-2 space-y-1 flex-1 flex flex-col justify-between">
        <h3
          className="text-[11px] font-bold leading-snug line-clamp-2"
          style={{ fontFamily: headingFont, color: headingColor || '#01422E' }}
        >
          {product.name}
        </h3>
        <div className="space-y-1">
          <p className="text-xs font-bold" style={{ fontFamily: bodyFont, color: accentColor || '#01422E' }}>
            ₹{product.price}
          </p>
          <span
            className="block w-full py-1 rounded-lg text-center text-[10px] font-bold text-white"
            style={{ backgroundColor: accentColor || '#01422E' }}
          >
            Add to Cart
          </span>
        </div>
      </div>
    </div>
  );
}

export default function MobileHomeSections({
  layout: rawLayout,
  homeLayout = null,
  heroSlides: fallbackHeroSlides = [],
  categories = [],
  products = [],
  reviews = [],
  videoReviews = [],
  isPreview = false,
}) {
  const layout = useMemo(() => mergeMobileLayout(rawLayout), [rawLayout]);
  const { theme, visibility, sectionOrder } = layout;

  const headingFont = resolveFontStack(theme.headingFont, 'Merriweather');
  const bodyFont = resolveFontStack(theme.bodyFont, 'Source Sans 3');
  const accentColor = theme.accentColor || '#01422E';
  const headingColor = theme.headingColor || '#01422E';
  const bodyColor = theme.bodyColor || '#374151';
  const surfaceBg = theme.surfaceBg || '#FFFFFF';
  const radiusPx = Number(theme.cardRadius ?? 12);
  const spacingPx = Number(theme.sectionSpacing ?? 22);

  // Hero slides: STRICTLY managed under Hero Slider (/api/hero) — uses Section 2 Mobile Banner only
  const slides = useMemo(() => {
    const list = Array.isArray(fallbackHeroSlides) ? fallbackHeroSlides : [];
    return list
      .filter((s) => s && s.isActive !== false)
      .map((s, idx) => {
        const mobUrl = String(s.mobileMediaUrl || '').trim();
        const ml = s.mobileLayout && typeof s.mobileLayout === 'object' ? s.mobileLayout : {};
        return {
          id: String(s._id || s.slideNumber || idx),
          slideNumber: Number(s.slideNumber) || idx + 1,
          mobileImageUrl: mobUrl,
          mobileMediaType:
            s.mobileMediaType === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(mobUrl) ? 'video' : 'image',
          imageAlt: String(s.mobileImageAlt || ml.heading || s.heading || '').trim(),
          mobileHotspot: {
            enabled: s.mobileHotspot?.enabled !== false,
            left: Number.isFinite(Number(s.mobileHotspot?.left)) ? Number(s.mobileHotspot.left) : 3.8,
            top: Number.isFinite(Number(s.mobileHotspot?.top)) ? Number(s.mobileHotspot.top) : 60.7,
            width: Number.isFinite(Number(s.mobileHotspot?.width)) ? Number(s.mobileHotspot.width) : 16.8,
            height: Number.isFinite(Number(s.mobileHotspot?.height)) ? Number(s.mobileHotspot.height) : 7,
            link: String(s.mobileHotspot?.link || '/products').trim() || '/products',
            ariaLabel: String(s.mobileHotspot?.ariaLabel || 'Shop Now').trim() || 'Shop Now',
          },
          mobileLayout: {
            heading: String(ml.heading || '').trim(),
            description: String(ml.description || '').trim(),
            buttonText: String(ml.buttonText || '').trim(),
            buttonLink: String(ml.buttonLink || '').trim(),
            showHeading: ml.showHeading !== false,
            showDescription: ml.showDescription !== false,
            showButton: ml.showButton !== false,
            headingFontSize: Number.isFinite(Number(ml.headingFontSize)) ? Number(ml.headingFontSize) : 22,
            descriptionFontSize: Number.isFinite(Number(ml.descriptionFontSize)) ? Number(ml.descriptionFontSize) : 13,
            buttonFontSize: Number.isFinite(Number(ml.buttonFontSize)) ? Number(ml.buttonFontSize) : 13,
            textColor: ml.textColor || '#01422E',
            textAlign: ['left', 'center', 'right'].includes(ml.textAlign) ? ml.textAlign : 'left',
            buttonBgColor: ml.buttonBgColor || '#01422E',
            buttonTextColor: ml.buttonTextColor || '#FFFFFF',
            headingLeft: Number.isFinite(Number(ml.headingLeft)) ? Number(ml.headingLeft) : 5,
            headingTop: Number.isFinite(Number(ml.headingTop)) ? Number(ml.headingTop) : 18,
            descriptionLeft: Number.isFinite(Number(ml.descriptionLeft)) ? Number(ml.descriptionLeft) : 5,
            descriptionTop: Number.isFinite(Number(ml.descriptionTop)) ? Number(ml.descriptionTop) : 44,
            buttonLeft: Number.isFinite(Number(ml.buttonLeft)) ? Number(ml.buttonLeft) : 5,
            buttonTop: Number.isFinite(Number(ml.buttonTop)) ? Number(ml.buttonTop) : 68,
            maxWidthPct: Number.isFinite(Number(ml.maxWidthPct)) ? Number(ml.maxWidthPct) : 58,
          },
          badge: String(s.subheading || '').trim(),
          heading: String(ml.heading || '').trim(),
          description: String(ml.description || '').trim(),
          ctaText: String(ml.buttonText || '').trim(),
          ctaLink: String(ml.buttonLink || '').trim(),
          overlayOpacity: 0,
          cropConfig: { posX: 50, posY: 50, zoom: 1 },
        };
      });
  }, [fallbackHeroSlides]);

  const [slideIdx, setSlideIdx] = useState(0);
  const safeSlideIdx = slides.length > 0 ? slideIdx % slides.length : 0;

  useEffect(() => {
    if (isPreview || slides.length <= 1) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(t);
  }, [slides.length, isPreview]);

  // Reviews carousel
  const [revIdx, setRevIdx] = useState(0);

  // Priority-sorted product pool (default: A2 Bilona Cow Ghee -> High Protein Atta -> Multigrain Atta -> remaining)
  const prioritizedPool = useMemo(
    () =>
      sortProductsByPriority(
        products,
        layout.products.selectedProductIds,
        layout.products.priorityKeywords
      ),
    [products, layout.products.selectedProductIds, layout.products.priorityKeywords]
  );

  const productById = useMemo(
    () => new Map((products || []).map((p) => [String(p._id || p.id), p])),
    [products]
  );

  // Featured products (3 priority items by default)
  const featuredProducts = useMemo(() => {
    const sel = layout.featured.selectedProductIds || [];
    if (sel.length > 0) {
      return sel.map((id) => productById.get(String(id))).filter(Boolean).slice(0, 3);
    }
    return prioritizedPool.slice(0, 3);
  }, [layout.featured.selectedProductIds, productById, prioritizedPool]);

  // New arrivals (horizontal scroll)
  const newArrivalProducts = useMemo(() => {
    const sel = layout.newArrivals.selectedProductIds || [];
    if (sel.length > 0) {
      return sel.map((id) => productById.get(String(id))).filter(Boolean);
    }
    const tagged = (products || []).filter(
      (p) => p.section === 'new_arrival' || p.section === 'new' || p.section === 'both' || p.isNewArrival
    );
    return (tagged.length > 0 ? tagged : [...(products || [])].reverse()).slice(
      0,
      Number(layout.newArrivals.maxItems || 8)
    );
  }, [layout.newArrivals.selectedProductIds, layout.newArrivals.maxItems, productById, products]);

  const allProductsList = useMemo(
    () => prioritizedPool.slice(0, Number(layout.products.maxItems || 12)),
    [prioritizedPool, layout.products.maxItems]
  );

  const renderSection = (key) => {
    if (visibility[key] === false) return null;

    // SIX INDEPENDENT SCROLLABLE PRODUCT CATALOGUES (01..06) — 2.5 product cards visible horizontally across all devices
    if (MOBILE_CATALOGUE_KEYS.includes(key)) {
      const mobSec = layout[key] || {};
      const homeSec = homeLayout?.[key] || {};
      const mobHasConfig = Boolean(
        String(mobSec.heading || '').trim() ||
        String(mobSec.categoryName || '').trim() ||
        (Array.isArray(mobSec.selectedProductIds) && mobSec.selectedProductIds.length > 0)
      );
      const homeHasConfig = Boolean(
        String(homeSec.heading || '').trim() ||
        String(homeSec.categoryName || '').trim() ||
        (Array.isArray(homeSec.selectedProductIds) && homeSec.selectedProductIds.length > 0)
      );
      const sec = !mobHasConfig && homeHasConfig ? { ...mobSec, ...homeSec } : mobSec;
      const items =
        sec.mode === 'all'
          ? sortProductsByPriority(
              products,
              sec.selectedProductIds || [],
              sec.priorityKeywords || ['a2 bilona cow ghee', 'high protein atta', 'multigrain atta']
            ).slice(0, Number(sec.maxItems || 10))
          : resolveCatalogueProducts(sec, products);

      const viewAllHref =
        safeMobileHref(sec.viewAllLink) ||
        (sec.mode === 'all'
          ? '/products'
          : sec.categoryName
          ? `/products?category=${encodeURIComponent(sec.categoryName)}`
          : '/products');

      return (
        <ScrollableCatalogueSection
          key={`m-${key}`}
          id={`m-${key}-heading`}
          secKey={`m-${key}`}
          heading={sec.heading}
          description={sec.description || sec.subtitle}
          viewAllText={sec.viewAllText}
          viewAllLink={viewAllHref}
          items={items}
          accentColor={accentColor}
          textColor={headingColor}
          headingFont={headingFont}
          bodyFont={bodyFont}
          containerClassName="px-3"
          spacingClassName="pb-1"
          cardRadius={radiusPx}
          style={{ paddingTop: `${spacingPx}px` }}
          isPreview={isPreview}
          previewDevice="mobile"
        />
      );
    }

    // 06. SHOP BY CATEGORY — Shared single component across Mobile (4.5), Tablet (4.5, 70px), Desktop (6, 90px)
    if (key === 'categories') {
      const catalogueTargets = [
        ...(visibility.allProducts !== false
          ? [{
              key: 'allProducts',
              heading: layout.products?.heading || '',
              categoryName: '',
              mode: 'all',
              elementId: 'm-all-products-heading',
            }]
          : []),
        ...MOBILE_CATALOGUE_KEYS.filter((ck) => visibility[ck] !== false).map((ck) => {
          const mobSec = layout[ck] || {};
          const homeSec = homeLayout?.[ck] || {};
          const mobHasOwn = Boolean(
            String(mobSec.heading || '').trim() ||
            String(mobSec.categoryName || '').trim() ||
            (Array.isArray(mobSec.selectedProductIds) && mobSec.selectedProductIds.length > 0)
          );
          const eff = !mobHasOwn && (String(homeSec.heading || '').trim() || String(homeSec.categoryName || '').trim())
            ? { ...mobSec, ...homeSec }
            : mobSec;
          return {
            key: ck,
            heading: eff.heading || '',
            categoryName: eff.categoryName || '',
            mode: eff.mode || 'auto',
            elementId: `m-${ck}-heading`,
          };
        }),
      ];
      return (
        <ShopByCategorySection
          key="m-categories"
          id="m-categories-heading"
          heading={layout.categories.heading}
          items={layout.categories.customItems}
          catalogueTargets={catalogueTargets}
          tabletIconSize={layout.categories.tabletIconSize ?? 70}
          desktopIconSize={layout.categories.desktopIconSize ?? 90}
          textColor={headingColor}
          headingFont={headingFont}
          bodyFont={bodyFont}
          containerClassName="px-3"
          isPreview={isPreview}
          previewDevice="mobile"
        />
      );
    }

    // 05. HERO BANNER CAROUSEL (Managed in Hero Slider; Slide 1 mobile is clean 5:3 image + transparent clickable hotspot)
    if (key === 'hero') {
      const slide = slides[safeSlideIdx] || {
        id: 'empty_mhero',
        slideNumber: 1,
        mobileImageUrl: '',
        imageAlt: '',
        mobileHotspot: {
          enabled: true,
          left: 3.8,
          top: 60.7,
          width: 16.8,
          height: 7,
          link: '/products',
          ariaLabel: 'Shop Now',
        },
        badge: '',
        heading: '',
        description: '',
        ctaText: '',
        ctaLink: '',
        overlayOpacity: 0.35,
        cropConfig: { posX: 50, posY: 50, zoom: 1 },
      };
      const ml = slide.mobileLayout || {};
      const mHeading = ml.showHeading !== false ? String(ml.heading || '').trim() : '';
      const mDesc = ml.showDescription !== false ? String(ml.description || '').trim() : '';
      const mBtnText = ml.showButton !== false ? String(ml.buttonText || '').trim() : '';
      const mBtnHref = safeMobileHref(ml.buttonLink || '');
      const showVisibleH1 = safeSlideIdx === 0 && Boolean(mHeading);
      const srOnlyH1Text = !showVisibleH1 && safeSlideIdx === 0 ? String(slide.imageAlt || '').trim() : '';
      const align = ml.textAlign || 'left';
      const hs = slide.mobileHotspot || null;
      const hotspotHref = hs ? safeMobileHref(hs.link || '/products') : '';
      const renderHotspot =
        Number(slide.slideNumber) === 1 &&
        hs &&
        hs.enabled !== false &&
        hotspotHref &&
        (slide.mobileImageUrl || isPreview);

      return (
        <section key="m-hero" className="px-3 pt-1.5" style={{ paddingBottom: '8px' }}>
          {srOnlyH1Text && <h1 className="sr-only">{srOnlyH1Text}</h1>}
          <div
            className="relative w-full aspect-[5/3] overflow-hidden"
            style={{
              backgroundColor: 'transparent',
              borderRadius: `${radiusPx}px`,
              containerType: 'inline-size',
            }}
          >
            {slide.mobileImageUrl ? (
              slide.mobileMediaType === 'video' ? (
                <video
                  src={slide.mobileImageUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-label={slide.imageAlt || mHeading || 'Mobile hero banner video'}
                  className="absolute inset-0 w-full h-full object-contain object-center block"
                />
              ) : (
                <img
                  src={slide.mobileImageUrl}
                  alt={slide.imageAlt || mHeading || ''}
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-contain object-center block"
                />
              )
            ) : isPreview ? (
              <div className="absolute inset-0 border border-dashed border-[#01422E]/25 bg-[#EEDCCD]/25 flex flex-col items-center justify-center text-[#01422E]/45 gap-1 pointer-events-none">
                <ImageIcon className="w-7 h-7" strokeWidth={1.5} />
                <span className="text-[10px] font-semibold">800 × 480 px (5:3)</span>
              </div>
            ) : null}

            {/* Optional transparent hotspot for Slide 1 pre-printed CTA images */}
            {renderHotspot && (
              isPreview ? (
                <span
                  aria-hidden="true"
                  className="absolute z-10 border-2 border-dashed border-amber-400 bg-amber-300/20 rounded-md pointer-events-none"
                  style={{
                    left: `${hs.left}%`,
                    top: `${hs.top}%`,
                    width: `${hs.width}%`,
                    height: `${hs.height}%`,
                  }}
                />
              ) : (
                <SmartLink
                  href={hotspotHref}
                  aria-label={hs.ariaLabel || 'Shop Now'}
                  className="absolute z-10 bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#01422E]"
                  style={{
                    left: `${hs.left}%`,
                    top: `${hs.top}%`,
                    width: `${hs.width}%`,
                    height: `${hs.height}%`,
                    background: 'transparent',
                    border: 'none',
                  }}
                />
              )
            )}

            {/* Independent Mobile Text & CTA Overlay (auto-hides empty fields with zero extra space) */}
            {(mHeading || mDesc || (mBtnText && mBtnHref)) && (
              <div className="pointer-events-none absolute inset-0 z-20">
                {mHeading &&
                  (safeSlideIdx === 0 ? (
                    <h1
                      className="absolute font-bold leading-[1.16]"
                      style={{
                        left: `${ml.headingLeft ?? 5}%`,
                        top: `${ml.headingTop ?? 18}%`,
                        maxWidth: `${ml.maxWidthPct ?? 58}%`,
                        fontSize: `${((ml.headingFontSize ?? 22) / 4).toFixed(3)}cqw`,
                        color: ml.textColor || '#01422E',
                        textAlign: align,
                        fontFamily: headingFont,
                      }}
                    >
                      {mHeading}
                    </h1>
                  ) : (
                    <p
                      className="absolute font-bold leading-[1.16]"
                      style={{
                        left: `${ml.headingLeft ?? 5}%`,
                        top: `${ml.headingTop ?? 18}%`,
                        maxWidth: `${ml.maxWidthPct ?? 58}%`,
                        fontSize: `${((ml.headingFontSize ?? 22) / 4).toFixed(3)}cqw`,
                        color: ml.textColor || '#01422E',
                        textAlign: align,
                        fontFamily: headingFont,
                      }}
                    >
                      {mHeading}
                    </p>
                  ))}

                {mDesc && (
                  <p
                    className="absolute leading-snug"
                    style={{
                      left: `${ml.descriptionLeft ?? 5}%`,
                      top: `${ml.descriptionTop ?? 44}%`,
                      maxWidth: `${ml.maxWidthPct ?? 58}%`,
                      fontSize: `${((ml.descriptionFontSize ?? 13) / 4).toFixed(3)}cqw`,
                      color: ml.textColor || '#01422E',
                      textAlign: align,
                      fontFamily: bodyFont,
                    }}
                  >
                    {mDesc}
                  </p>
                )}

                {mBtnText && mBtnHref && (
                  isPreview ? (
                    <span
                      className="pointer-events-auto absolute inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-lg font-bold shadow whitespace-nowrap"
                      style={{
                        left: `${ml.buttonLeft ?? 5}%`,
                        top: `${ml.buttonTop ?? 68}%`,
                        fontSize: `${((ml.buttonFontSize ?? 13) / 4).toFixed(3)}cqw`,
                        backgroundColor: ml.buttonBgColor || '#01422E',
                        color: ml.buttonTextColor || '#FFFFFF',
                        fontFamily: bodyFont,
                      }}
                    >
                      <span>{mBtnText}</span>
                    </span>
                  ) : (
                    <SmartLink
                      href={mBtnHref}
                      className="pointer-events-auto absolute inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-lg font-bold shadow active:scale-95 transition whitespace-nowrap"
                      style={{
                        left: `${ml.buttonLeft ?? 5}%`,
                        top: `${ml.buttonTop ?? 68}%`,
                        fontSize: `${((ml.buttonFontSize ?? 13) / 4).toFixed(3)}cqw`,
                        backgroundColor: ml.buttonBgColor || '#01422E',
                        color: ml.buttonTextColor || '#FFFFFF',
                        fontFamily: bodyFont,
                      }}
                    >
                      <span>{mBtnText}</span>
                    </SmartLink>
                  )
                )}
              </div>
            )}

            {slides.length > 1 && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 bg-black/30 px-2.5 py-1 rounded-full">
                {slides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeSlideIdx ? 'w-4 bg-[#EEDCCD]' : 'w-1.5 bg-white/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    // 06. TRUST STRIP (4 compact icons with descriptions)
    if (key === 'trust') {
      const items = (layout.trust?.items || []).slice(0, 4);
      const hasAny = items.some((it) => it.iconUrl || it.text);
      if (!hasAny && !isPreview) return null;
      return (
        <section key="m-trust" className="px-3 py-1.5">
          <div
            className="mobile-trust-strip grid grid-cols-4 divide-x divide-[#01422E]/12 border border-[#01422E]/10 px-1 py-2.5"
            style={{
              backgroundColor: layout.trust?.bgColor || '#F6F4EF',
              borderRadius: `${radiusPx}px`,
            }}
          >
            {items.map((it, idx) => (
              <div key={it.id || idx} className="flex flex-col items-center text-center px-1 gap-1">
                {it.iconUrl ? (
                  <img
                    src={it.iconUrl}
                    alt={it.iconAlt || it.text || ''}
                    loading="lazy"
                    decoding="async"
                    className="w-7 h-7 object-contain"
                  />
                ) : (
                  <EmptySlot className="w-7 h-7 rounded-full" iconCls="w-3.5 h-3.5" />
                )}
                {it.text && (
                  <span
                    className="text-[9.5px] font-semibold leading-tight line-clamp-2"
                    style={{ fontFamily: bodyFont, color: headingColor }}
                  >
                    {it.text}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    // 07. FEATURED PRODUCTS (3 priority products + View All)
    if (key === 'featured') {
      if (featuredProducts.length === 0 && !isPreview) return null;
      return (
        <section
          key="m-featured"
          className="px-3"
          style={{ paddingTop: `${spacingPx}px` }}
        >
          <MobileSectionHeader
            id="m-featured-heading"
            heading={layout.featured.heading}
            subtitle={layout.featured.subtitle}
            viewAllText={layout.featured.viewAllText}
            viewAllHref={layout.featured.viewAllLink || '/products'}
            accentColor={accentColor}
            headingColor={headingColor}
            bodyColor={bodyColor}
            headingFont={headingFont}
            bodyFont={bodyFont}
            isPreview={isPreview}
          />
          {featuredProducts.length === 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => <EmptySlot key={i} className="aspect-[3/4] rounded-xl" />)}
            </div>
          ) : isPreview ? (
            <div className="grid grid-cols-3 gap-2">
              {featuredProducts.map((p) => (
                <PreviewMiniCard
                  key={p._id || p.id}
                  product={p}
                  radiusPx={radiusPx}
                  surfaceBg={surfaceBg}
                  headingFont={headingFont}
                  bodyFont={bodyFont}
                  headingColor={headingColor}
                  accentColor={accentColor}
                />
              ))}
            </div>
          ) : (
            <div className="mobile-featured-list mobile-products-grid" style={{ ['--mobile-card-radius']: `${radiusPx}px` }}>
              {featuredProducts.map((product) => (
                <div key={`mfeat-${product._id || product.id}`} className="flex">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    // 08. NEW ARRIVALS (Horizontally scrollable product cards)
    if (key === 'newArrivals') {
      if (newArrivalProducts.length === 0 && !isPreview) return null;
      return (
        <section
          key="m-new-arrivals"
          className="px-3"
          style={{ paddingTop: `${spacingPx}px` }}
        >
          <MobileSectionHeader
            id="m-new-heading"
            heading={layout.newArrivals.heading}
            subtitle={layout.newArrivals.subtitle}
            viewAllText={layout.newArrivals.viewAllText}
            viewAllHref={layout.newArrivals.viewAllLink || '/products?section=new_arrival'}
            accentColor={accentColor}
            headingColor={headingColor}
            bodyColor={bodyColor}
            headingFont={headingFont}
            bodyFont={bodyFont}
            isPreview={isPreview}
          />
          {newArrivalProducts.length === 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {[0, 1].map((i) => <EmptySlot key={i} className="aspect-[3/4] rounded-xl" />)}
            </div>
          ) : isPreview ? (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
              {newArrivalProducts.slice(0, 4).map((p) => (
                <div key={p._id || p.id} className="w-[46%] flex-shrink-0">
                  <PreviewMiniCard
                    product={p}
                    radiusPx={radiusPx}
                    surfaceBg={surfaceBg}
                    headingFont={headingFont}
                    bodyFont={bodyFont}
                    headingColor={headingColor}
                    accentColor={accentColor}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div
              className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-none mobile-products-grid"
              style={{ scrollbarWidth: 'none', ['--mobile-card-radius']: `${radiusPx}px` }}
            >
              {newArrivalProducts.map((product) => (
                <div key={`mnew-${product._id || product.id}`} className="w-[46.5%] flex-shrink-0 snap-start flex">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    // 09. GHEE PROMOTIONAL BANNER & 12. KNOW YOUR FARMER
    if (key === 'gheeBanner' || key === 'knowYourFarmer') {
      const sec = layout[key];
      if (!sec?.mobileImageUrl && !sec?.heading && !sec?.description && !isPreview) return null;
      const href = safeMobileHref(sec.ctaLink);
      return (
        <section
          key={`m-${key}`}
          className="px-3"
          style={{ paddingTop: `${spacingPx}px` }}
        >
          <article
            className="mobile-card-surface overflow-hidden border border-[#01422E]/12 bg-[#F8F3ED]"
            style={{ borderRadius: `${radiusPx}px` }}
          >
            <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#01422E]/10">
              {sec.mobileImageUrl ? (
                <img
                  src={sec.mobileImageUrl}
                  alt={sec.imageAlt || sec.heading || ''}
                  style={heroCropStyle(sec.cropConfig)}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                <EmptySlot className="w-full h-full border-0" label="1080 × 810 px" />
              )}
            </div>
            {(sec.badge || sec.heading || sec.description || (sec.ctaText && href)) && (
              <div className="p-4 space-y-2">
                {sec.badge && (
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B8862D]">
                    {sec.badge}
                  </p>
                )}
                {sec.heading && (
                  <h2
                    className="font-bold text-[1.2rem] leading-snug"
                    style={{ fontFamily: headingFont, color: headingColor }}
                  >
                    {sec.heading}
                  </h2>
                )}
                {sec.description && (
                  <p
                    className="text-[13.5px] leading-relaxed"
                    style={{ fontFamily: bodyFont, color: bodyColor }}
                  >
                    {sec.description}
                  </p>
                )}
                {sec.ctaText && href && (
                  <div className="pt-1">
                    {isPreview ? (
                      <span
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#EEDCCD]"
                        style={{ backgroundColor: accentColor }}
                      >
                        <span>{sec.ctaText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <SmartLink
                        href={href}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold text-[#EEDCCD]"
                        style={{ backgroundColor: accentColor }}
                      >
                        <span>{sec.ctaText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </SmartLink>
                    )}
                  </div>
                )}
              </div>
            )}
          </article>
        </section>
      );
    }

    // 10. SPECIALITY ATTA RANGE (Two promotional cards)
    if (key === 'attaRange') {
      const cards = layout.attaRange?.cards || [];
      const hasAny = layout.attaRange?.heading || cards.some((c) => c.mobileImageUrl || c.title || c.description);
      if (!hasAny && !isPreview) return null;
      return (
        <section
          key="m-atta-range"
          className="px-3"
          style={{ paddingTop: `${spacingPx}px` }}
        >
          <MobileSectionHeader
            id="m-atta-heading"
            heading={layout.attaRange.heading}
            subtitle={layout.attaRange.subtitle}
            accentColor={accentColor}
            headingColor={headingColor}
            bodyColor={bodyColor}
            headingFont={headingFont}
            bodyFont={bodyFont}
            isPreview={isPreview}
          />
          <div className="grid grid-cols-2 gap-2.5">
            {cards.map((card, idx) => {
              const href = safeMobileHref(card.ctaLink);
              return (
                <article
                  key={card.id || idx}
                  className="mobile-card-surface border border-[#01422E]/12 bg-white overflow-hidden flex flex-col"
                  style={{ borderRadius: `${radiusPx}px` }}
                >
                  <div className="aspect-[4/3] bg-[#EEDCCD]/35 overflow-hidden">
                    {card.mobileImageUrl ? (
                      <img
                        src={card.mobileImageUrl}
                        alt={card.imageAlt || card.title || ''}
                        style={heroCropStyle(card.cropConfig)}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <EmptySlot className="w-full h-full border-0" label="800×600" />
                    )}
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                    <div className="space-y-1">
                      {card.title && (
                        <h3
                          className="font-bold text-[13.5px] leading-snug"
                          style={{ fontFamily: headingFont, color: headingColor }}
                        >
                          {card.title}
                        </h3>
                      )}
                      {card.description && (
                        <p
                          className="text-[11.5px] leading-snug line-clamp-2"
                          style={{ fontFamily: bodyFont, color: bodyColor }}
                        >
                          {card.description}
                        </p>
                      )}
                    </div>
                    {card.ctaText && href && (
                      isPreview ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: accentColor }}>
                          <span>{card.ctaText}</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      ) : (
                        <SmartLink
                          href={href}
                          className="inline-flex items-center gap-1 min-h-[36px] text-[11.5px] font-bold"
                          style={{ color: accentColor }}
                        >
                          <span>{card.ctaText}</span>
                          <ArrowRight className="w-3 h-3" />
                        </SmartLink>
                      )
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      );
    }

    // 11. ALL PRODUCTS (Adaptive responsive grid with priority sorting)
    if (key === 'allProducts') {
      if (allProductsList.length === 0 && !isPreview) return null;
      return (
        <section
          key="m-all-products"
          className="px-3"
          style={{ paddingTop: `${spacingPx}px` }}
        >
          <MobileSectionHeader
            id="m-all-products-heading"
            heading={layout.products.heading}
            subtitle={layout.products.subtitle}
            viewAllText={layout.products.viewAllText}
            viewAllHref={layout.products.viewAllLink || '/products'}
            accentColor={accentColor}
            headingColor={headingColor}
            bodyColor={bodyColor}
            headingFont={headingFont}
            bodyFont={bodyFont}
            isPreview={isPreview}
          />
          {allProductsList.length === 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {[0, 1].map((i) => <EmptySlot key={i} className="aspect-[3/4] rounded-xl" />)}
            </div>
          ) : isPreview ? (
            <div className="grid grid-cols-2 gap-2.5">
              {allProductsList.slice(0, 4).map((p) => (
                <PreviewMiniCard
                  key={p._id || p.id}
                  product={p}
                  radiusPx={radiusPx}
                  surfaceBg={surfaceBg}
                  headingFont={headingFont}
                  bodyFont={bodyFont}
                  headingColor={headingColor}
                  accentColor={accentColor}
                />
              ))}
            </div>
          ) : (
            <div className="mobile-adaptive-grid mobile-products-grid" style={{ ['--mobile-card-radius']: `${radiusPx}px` }}>
              {allProductsList.map((product) => (
                <div key={`mall-${product._id || product.id}`} className="flex">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    // 13. CUSTOMER REVIEWS (Swipeable video & review carousel)
    if (key === 'reviews') {
      const hasReviews = Array.isArray(reviews) && reviews.length > 0;
      const hasVideos = Array.isArray(videoReviews) && videoReviews.length > 0;
      if (!hasReviews && !hasVideos && !isPreview) return null;
      return (
        <section
          key="m-reviews"
          className="px-3"
          style={{ paddingTop: `${spacingPx}px` }}
        >
          <MobileSectionHeader
            id="m-reviews-heading"
            heading={layout.reviews.heading}
            subtitle={layout.reviews.subtitle}
            accentColor={accentColor}
            headingColor={headingColor}
            bodyColor={bodyColor}
            headingFont={headingFont}
            bodyFont={bodyFont}
            isPreview={isPreview}
          />
          {hasVideos && (
            <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-3 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
              {videoReviews.map((vid, idx) => (
                <div
                  key={vid._id || idx}
                  className="w-[180px] flex-shrink-0 snap-start overflow-hidden bg-[#0C1410] relative aspect-[9/14]"
                  style={{ borderRadius: `${radiusPx}px` }}
                >
                  {vid.videoUrl ? (
                    <video src={vid.videoUrl} poster={vid.thumbnailUrl || undefined} controls preload="none" playsInline className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/40"><Play className="w-6 h-6" /></div>
                  )}
                </div>
              ))}
            </div>
          )}
          {hasReviews ? (
            <div className="space-y-2.5">
              <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
                {reviews.slice(revIdx, revIdx + 6).map((rev, idx) => (
                  <article
                    key={rev._id || idx}
                    className="mobile-card-surface w-[84%] flex-shrink-0 snap-start border border-[#01422E]/12 bg-white p-4 space-y-2"
                    style={{ borderRadius: `${radiusPx}px` }}
                  >
                    <div className="flex items-center gap-0.5 text-[#F5B91E]">
                      {Array.from({ length: Math.min(5, Math.max(1, Number(rev.rating || 5))) }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    {(rev.comment || rev.review) && (
                      <p className="text-[13px] leading-relaxed line-clamp-4" style={{ fontFamily: bodyFont, color: bodyColor }}>
                        &ldquo;{rev.comment || rev.review}&rdquo;
                      </p>
                    )}
                    <p className="text-xs font-bold" style={{ color: headingColor }}>
                      {rev.userName || rev.name || ''}
                    </p>
                  </article>
                ))}
              </div>
              {reviews.length > 1 && (
                <div className="flex justify-center gap-2">
                  <button type="button" onClick={() => setRevIdx((p) => Math.max(0, p - 1))} aria-label="Previous review" className="w-10 h-10 rounded-full border border-[#01422E]/20 flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setRevIdx((p) => (p + 1 >= reviews.length ? 0 : p + 1))} aria-label="Next review" className="w-10 h-10 rounded-full border border-[#01422E]/20 flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          ) : !hasVideos && isPreview ? (
            <EmptySlot className="py-6 rounded-xl" label="Reviews & Videos from Feedback Manager" />
          ) : null}
        </section>
      );
    }

    // 14. FAQs (Expandable accordion)
    if (key === 'faq') {
      const items = (layout.faq?.items || []).filter((it) => it.question || it.answer);
      if (items.length === 0 && !isPreview) return null;
      return (
        <section
          key="m-faq"
          className="px-3"
          style={{ paddingTop: `${spacingPx}px`, paddingBottom: `${spacingPx}px` }}
        >
          <MobileSectionHeader
            id="m-faq-heading"
            heading={layout.faq.heading}
            accentColor={accentColor}
            headingColor={headingColor}
            bodyColor={bodyColor}
            headingFont={headingFont}
            bodyFont={bodyFont}
            isPreview={isPreview}
          />
          {items.length === 0 ? (
            <EmptySlot className="py-5 rounded-xl" label="Add Mobile FAQs in Admin" />
          ) : (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <details
                  key={item.id || idx}
                  className="mobile-card-surface group border border-[#01422E]/14 bg-white overflow-hidden"
                  style={{ borderRadius: `${radiusPx}px` }}
                >
                  <summary className="list-none flex items-center justify-between gap-3 px-3.5 py-3 min-h-[44px] cursor-pointer">
                    <h3
                      className="font-bold text-[14px] leading-snug"
                      style={{ fontFamily: headingFont, color: headingColor }}
                    >
                      {item.question}
                    </h3>
                    <ChevronDown className="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  {item.answer && (
                    <div
                      className="px-3.5 pb-3 pt-2 text-[13px] leading-relaxed border-t border-[#01422E]/10"
                      style={{ fontFamily: bodyFont, color: bodyColor }}
                    >
                      {item.answer}
                    </div>
                  )}
                </details>
              ))}
            </div>
          )}
        </section>
      );
    }

    return null;
  };

  return (
    <div
      className="mobile-home-root w-full pb-4"
      style={{
        backgroundColor: theme.pageBg || '#FFFFFF',
        fontFamily: bodyFont,
      }}
    >
      {sectionOrder.map((key) => renderSection(key))}
    </div>
  );
}
