"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import {
  DESKTOP_CATALOGUE_KEYS,
  LEGACY_TABLET_SECTION_ORDER,
  cropStyle,
  desktopSpacingClass,
  mergeHomeLayout,
  resolveCatalogueProducts,
  safeHref,
  sortProductsByPriority,
} from '../lib/homeLayout';

function SmartLink({ href, className, style, children }) {
  const safe = safeHref(href);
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

function EmptySlot({ className = '', iconSize = 'w-7 h-7', label = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`home-empty-slot flex flex-col items-center justify-center gap-1 border border-dashed border-[#01422E]/25 bg-[#EEDCCD]/40 text-[#01422E]/35 ${className}`}
    >
      <ImageIcon className={iconSize} strokeWidth={1.5} />
      {label && <span className="text-[10px] font-medium">{label}</span>}
    </div>
  );
}

function SectionTitle({ id, eyebrow, heading, subtitle, align = 'center', textColor, compactDesktop = false }) {
  if (!eyebrow && !heading && !subtitle) return null;
  const alignCls =
    align === 'left'
      ? 'text-left'
      : align === 'right'
      ? 'text-right'
      : 'text-center mx-auto';
  return (
    <div className={`max-w-3xl mb-8 sm:mb-10 space-y-2 ${compactDesktop ? 'lg:mb-3 lg:space-y-0.5' : ''} ${alignCls}`}>
      {eyebrow && (
        <p className={`text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#B8862D] ${compactDesktop ? 'lg:text-[10.5px]' : ''}`}>
          {eyebrow}
        </p>
      )}
      {heading && (
        <h2
          id={id}
          className={`font-heading font-bold text-2xl sm:text-3xl ${compactDesktop ? 'lg:text-[1.45rem]' : 'lg:text-[2.15rem]'} leading-[1.24] tracking-tight text-[#01422E]`}
          style={textColor ? { color: textColor } : undefined}
        >
          {heading}
        </h2>
      )}
      {subtitle && (
        <p
          className={`home-muted-copy text-sm sm:text-[15px] ${compactDesktop ? 'lg:text-[13px]' : ''} leading-relaxed text-[#01422E]/78`}
          style={textColor ? { color: textColor, opacity: 0.85 } : undefined}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

function ResponsiveMedia({
  desktopUrl,
  mobileUrl,
  alt = '',
  crop,
  eager = false,
  className = '',
  emptyClassName = 'w-full h-full',
  emptyLabel = '',
}) {
  const hasDesktop = Boolean(String(desktopUrl || '').trim());
  const hasMobile = Boolean(String(mobileUrl || '').trim());
  if (!hasDesktop && !hasMobile) {
    return <EmptySlot className={emptyClassName} label={emptyLabel} />;
  }
  const style = cropStyle(crop);
  const loadProps = eager
    ? { fetchPriority: 'high', decoding: 'async' }
    : { loading: 'lazy', decoding: 'async' };

  return (
    <>
      {hasMobile && (
        <img
          src={mobileUrl}
          alt={alt}
          style={style}
          {...loadProps}
          className={`sm:hidden w-full h-full object-cover ${className}`}
        />
      )}
      <img
        src={hasDesktop ? desktopUrl : mobileUrl}
        alt={alt}
        style={style}
        {...loadProps}
        className={`${hasMobile ? 'hidden sm:block' : 'block'} w-full h-full object-cover ${className}`}
      />
    </>
  );
}

export default function HomePageSections({
  layout: rawLayout,
  mobileLayout = null,
  categories = [],
  products = [],
  reviews = [],
  videoReviews = [],
  heroSlides: apiHeroSlides = [],
  isPreview = false,
  previewMode = 'desktop', // 'desktop' | 'mobile'
}) {
  const layout = useMemo(() => mergeHomeLayout(rawLayout), [rawLayout]);
  const { sectionOrder, theme } = layout;
  const isMobilePreview = isPreview && previewMode === 'mobile';
  const isDesktopPreview = isPreview && previewMode === 'desktop';
  const orderCls = isDesktopPreview ? 'home-ordered-section-desk-preview' : 'home-ordered-section';

  const getOrderStyle = (key) => {
    const deskIdx = sectionOrder.indexOf(key);
    const tabIdx = LEGACY_TABLET_SECTION_ORDER.indexOf(key);
    return {
      '--desk-order': deskIdx >= 0 ? deskIdx : 99,
      '--tab-order': tabIdx >= 0 ? tabIdx : 99,
    };
  };

  const primaryGreen = theme.primaryGreen || '#01422E';
  const brandCream = theme.brandCream || '#EEDCCD';
  const ctaGold = theme.ctaGold || '#F5B91E';

  // Hero slides: STRICTLY managed under Hero Slider (/api/hero) — 1. Desktop banner, 2. Mobile banner
  const heroSlides = useMemo(() => {
    const list = Array.isArray(apiHeroSlides) ? apiHeroSlides : [];
    return list
      .filter((s) => s && s.isActive !== false)
      .map((s, idx) => {
        const deskUrl = String(s.mediaUrl || '').trim();
        const mobUrl = String(s.mobileMediaUrl || '').trim();
        const dl = s.desktopLayout && typeof s.desktopLayout === 'object' ? s.desktopLayout : {};
        return {
          id: String(s._id || s.slideNumber || idx),
          slideNumber: Number(s.slideNumber || idx + 1),
          desktopMediaType:
            s.mediaType === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(deskUrl) ? 'video' : 'image',
          mobileMediaType:
            s.mobileMediaType === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(mobUrl) ? 'video' : 'image',
          desktopImageUrl: deskUrl,
          mobileImageUrl: mobUrl,
          imageAlt: String(s.heading || '').trim(),
          eyebrow: String(s.subheading || '').trim(),
          heading: String(s.heading || '').trim(),
          description: String(s.description || '').trim(),
          ctaText: String(s.buttonText || '').trim(),
          ctaLink: String(s.buttonLink || '').trim(),
          desktopLayout: {
            showBadge: dl.showBadge !== false,
            showHeading: dl.showHeading !== false,
            showDescription: dl.showDescription !== false,
            showButton: dl.showButton !== false,
            badgeLeft: Number.isFinite(Number(dl.badgeLeft)) ? Number(dl.badgeLeft) : 5,
            badgeTop: Number.isFinite(Number(dl.badgeTop)) ? Number(dl.badgeTop) : 14,
            headingLeft: Number.isFinite(Number(dl.headingLeft)) ? Number(dl.headingLeft) : 5,
            headingTop: Number.isFinite(Number(dl.headingTop)) ? Number(dl.headingTop) : 23,
            descriptionLeft: Number.isFinite(Number(dl.descriptionLeft)) ? Number(dl.descriptionLeft) : 5,
            descriptionTop: Number.isFinite(Number(dl.descriptionTop)) ? Number(dl.descriptionTop) : 52,
            buttonLeft: Number.isFinite(Number(dl.buttonLeft)) ? Number(dl.buttonLeft) : 5,
            buttonTop: Number.isFinite(Number(dl.buttonTop)) ? Number(dl.buttonTop) : 72,
            maxWidthPct: Number.isFinite(Number(dl.maxWidthPct)) ? Number(dl.maxWidthPct) : 29,
            textColor: dl.textColor || '#01422E',
            buttonBgColor: dl.buttonBgColor || '#01422E',
            buttonTextColor: dl.buttonTextColor || '#FFFFFF',
            buttonWidth: Number.isFinite(Number(dl.buttonWidth)) ? Number(dl.buttonWidth) : 150,
            buttonHeight: Number.isFinite(Number(dl.buttonHeight)) ? Number(dl.buttonHeight) : 44,
            buttonRadius: Number.isFinite(Number(dl.buttonRadius)) ? Number(dl.buttonRadius) : 10,
          },
          overlayOpacity: 0.4,
          cropConfig: { posX: 50, posY: 50, zoom: 1, align: 'left' },
        };
      });
  }, [apiHeroSlides]);

  const [slideIdx, setSlideIdx] = useState(0);
  const safeSlideIdx = heroSlides.length > 0 ? slideIdx % heroSlides.length : 0;

  useEffect(() => {
    if (isPreview || heroSlides.length <= 1) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(t);
  }, [heroSlides.length, isPreview]);

  // Reviews carousel index
  const [reviewIdx, setReviewIdx] = useState(0);

  // Priority-sorted products
  const prioritizedProducts = useMemo(() => {
    const sorted = sortProductsByPriority(
      products,
      layout.allProducts.priorityProductIds,
      layout.allProducts.priorityKeywords
    );
    return sorted.slice(0, Number(layout.allProducts.maxItems || 12));
  }, [products, layout.allProducts.priorityProductIds, layout.allProducts.priorityKeywords, layout.allProducts.maxItems]);

  const containerCls = isMobilePreview
    ? 'px-4'
    : 'max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8';

  const sectionBgStyle = (sec, key) => {
    const st = getOrderStyle(key);
    if (sec?.bgColor) st.backgroundColor = sec.bgColor;
    if (sec?.textColor) st.color = sec.textColor;
    return st;
  };

  const renderSection = (key, orderIdx) => {
    const isAltBand = orderIdx % 2 === 1;
    const bandCls = isAltBand ? 'home-alt-band bg-[#EEDCCD]/45' : 'home-std-band bg-[#FBF6F1]';

    // Independent 2.5-card scrollable product catalogues (01..06) across all devices
    if (DESKTOP_CATALOGUE_KEYS.includes(key)) {
      const homeSec = layout[key] || {};
      if (homeSec.visible === false) return null;
      const mobSec = mobileLayout?.[key] || {};
      const homeHasOwnConfig = Boolean(
        String(homeSec.heading || '').trim() ||
        String(homeSec.categoryName || '').trim() ||
        (Array.isArray(homeSec.selectedProductIds) && homeSec.selectedProductIds.length > 0) ||
        homeSec.mode === 'manual'
      );
      const mobHasConfig = Boolean(
        String(mobSec.heading || '').trim() ||
        String(mobSec.categoryName || '').trim() ||
        (Array.isArray(mobSec.selectedProductIds) && mobSec.selectedProductIds.length > 0)
      );
      const effectiveSec = !homeHasOwnConfig && mobHasConfig ? { ...homeSec, ...mobSec, visible: homeSec.visible, bgColor: homeSec.bgColor, textColor: homeSec.textColor, spacingY: homeSec.spacingY } : homeSec;
      const catItems = resolveCatalogueProducts(effectiveSec, products);
      const viewAllHref = safeHref(
        effectiveSec.viewAllLink ||
        (effectiveSec.mode === 'all'
          ? '/products'
          : effectiveSec.categoryName
          ? `/products?category=${encodeURIComponent(effectiveSec.categoryName)}`
          : '/products')
      );
      const spacingCls = desktopSpacingClass(homeSec.spacingY, 'lg:py-7');
      return (
        <ScrollableCatalogueSection
          key={`sec-${key}`}
          id={`home-${key}-heading`}
          secKey={key}
          heading={effectiveSec.heading}
          description={effectiveSec.description || effectiveSec.subtitle}
          viewAllText={effectiveSec.viewAllText}
          viewAllLink={viewAllHref}
          items={catItems}
          bgColor={homeSec.bgColor}
          textColor={homeSec.textColor}
          accentColor={primaryGreen}
          className={`${orderCls} ${bandCls}`}
          containerClassName={containerCls}
          spacingClassName={`py-5 md:py-6 ${spacingCls}`}
          style={getOrderStyle(key)}
          isPreview={isPreview}
          previewDevice={isMobilePreview ? 'mobile' : isDesktopPreview ? 'desktop' : 'responsive'}
        />
      );
    }

    // 03. HERO BANNER CAROUSEL (Single H1 on slide 0; empty layout slot until uploaded in Hero Slider)
    if (key === 'hero') {
      if (layout.hero.visible === false) return null;
      const slide = heroSlides[safeSlideIdx] || {
        id: 'empty_hero',
        desktopImageUrl: '',
        mobileImageUrl: '',
        imageAlt: '',
        eyebrow: '',
        heading: '',
        description: '',
        ctaText: '',
        ctaLink: '',
        overlayOpacity: 0.4,
        cropConfig: { posX: 50, posY: 50, zoom: 1, align: 'left' },
      };

      const alignCls =
        slide.cropConfig?.align === 'center'
          ? 'items-center text-center mx-auto'
          : slide.cropConfig?.align === 'right'
          ? 'items-end text-right ml-auto'
          : 'items-start text-left';
      const ctaHref = safeHref(slide.ctaLink);
      const desktopMaxH = Number(layout.hero.desktopMaxHeight) || 380;
      const isDesktopSlide1 = (slide.slideNumber === 1 || safeSlideIdx === 0) && !isMobilePreview;
      const dl = slide.desktopLayout || {};
      const desktopVisCls = isMobilePreview ? 'hidden' : isDesktopPreview ? 'block' : 'hidden sm:block';
      const desktopFlexCls = isMobilePreview ? 'hidden' : isDesktopPreview ? 'flex' : 'hidden sm:flex';
      const mobileVisCls = isMobilePreview ? 'block' : isDesktopPreview ? 'hidden' : 'sm:hidden block';
      const mobileFlexCls = isMobilePreview ? 'flex' : isDesktopPreview ? 'hidden' : 'sm:hidden flex';

      return (
        <section
          key="sec-hero"
          aria-label="Featured banner"
          className={`relative w-full overflow-hidden ${orderCls}`}
          style={{
            ...getOrderStyle(key),
            backgroundColor: layout.hero.bgColor || 'transparent',
          }}
        >
          <div
            className={`relative w-full ${
              isDesktopSlide1
                ? 'aspect-[4/3] sm:aspect-[1600/384]'
                : isMobilePreview
                ? 'aspect-[4/3]'
                : isDesktopPreview
                ? 'home-hero-desk-preview'
                : 'aspect-[4/3] sm:aspect-[16/7] max-h-[540px] home-hero-media-frame'
            }`}
            style={{
              ...(isDesktopSlide1 ? { containerType: 'inline-size' } : { '--hero-desk-max-h': `${desktopMaxH}px` }),
            }}
          >
            {slide.desktopImageUrl ? (
              slide.desktopMediaType === 'video' ? (
                <video
                  src={slide.desktopImageUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-label={slide.imageAlt || slide.heading || 'Hero banner video'}
                  className={`${desktopVisCls} absolute inset-0 w-full h-full ${isDesktopSlide1 ? 'object-contain object-center' : 'object-cover'}`}
                />
              ) : (
                <img
                  src={slide.desktopImageUrl}
                  alt={slide.imageAlt || slide.heading || ''}
                  style={isDesktopSlide1 ? undefined : cropStyle(slide.cropConfig)}
                  fetchPriority="high"
                  decoding="async"
                  className={`${desktopVisCls} absolute inset-0 w-full h-full ${isDesktopSlide1 ? 'object-contain object-center' : 'object-cover'}`}
                />
              )
            ) : (
              <EmptySlot
                className={`${desktopFlexCls} absolute inset-0 !border-0 !bg-transparent !text-white/25`}
                label={isPreview ? '1. Desktop Hero Banner (Upload in Hero Slider)' : ''}
              />
            )}
            {slide.mobileImageUrl ? (
              slide.mobileMediaType === 'video' ? (
                <video
                  src={slide.mobileImageUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`${mobileVisCls} absolute inset-0 w-full h-full object-cover`}
                />
              ) : (
                <img
                  src={slide.mobileImageUrl}
                  alt={slide.imageAlt || slide.heading || ''}
                  style={cropStyle(slide.cropConfig)}
                  fetchPriority="high"
                  decoding="async"
                  className={`${mobileVisCls} absolute inset-0 w-full h-full object-cover`}
                />
              )
            ) : (
              <EmptySlot
                className={`${mobileFlexCls} absolute inset-0 !border-0 !bg-transparent !text-white/25`}
                label={isPreview ? '2. Mobile Hero Banner (Upload in Hero Slider)' : ''}
              />
            )}

            {/* Transparent overlay so uploaded hero posters/videos display at original colours */}

            {isDesktopSlide1 ? (
              <>
                {/* Desktop Slide 1 — Stationary Left Empty-Space Overlay (1600×384 proportional cqw coordinates) */}
                <div className={`${desktopVisCls} pointer-events-none absolute inset-0 z-10`}>
                  {dl.showBadge !== false && slide.eyebrow && (
                    <p
                      className="absolute text-left font-sans font-semibold uppercase tracking-[0.14em] truncate"
                      style={{
                        left: `${dl.badgeLeft ?? 5}%`,
                        top: `${dl.badgeTop ?? 14}%`,
                        maxWidth: `${dl.maxWidthPct ?? 29}%`,
                        fontSize: 'clamp(9px, 0.8125cqw, 13px)',
                        lineHeight: 1.2,
                        color: dl.textColor || '#01422E',
                        fontFamily: "'Source Sans 3', sans-serif",
                      }}
                    >
                      {slide.eyebrow}
                    </p>
                  )}

                  {dl.showHeading !== false && slide.heading && (
                    <h1
                      className="absolute text-left font-heading font-bold line-clamp-2"
                      style={{
                        left: `${dl.headingLeft ?? 5}%`,
                        top: `${dl.headingTop ?? 23}%`,
                        maxWidth: `${dl.maxWidthPct ?? 29}%`,
                        fontSize: 'clamp(18px, 2.5cqw, 40px)',
                        lineHeight: 1.15,
                        color: dl.textColor || '#01422E',
                      }}
                    >
                      {slide.heading}
                    </h1>
                  )}

                  {dl.showDescription !== false && slide.description && (
                    <p
                      className="absolute text-left font-sans font-normal line-clamp-2"
                      style={{
                        left: `${dl.descriptionLeft ?? 5}%`,
                        top: `${dl.descriptionTop ?? 52}%`,
                        maxWidth: `${dl.maxWidthPct ?? 29}%`,
                        fontSize: 'clamp(10px, 1cqw, 16px)',
                        lineHeight: 1.35,
                        color: dl.textColor || '#01422E',
                        fontFamily: "'Source Sans 3', sans-serif",
                      }}
                    >
                      {slide.description}
                    </p>
                  )}

                  {dl.showButton !== false && slide.ctaText && ctaHref && (
                    isPreview ? (
                      <span
                        className="pointer-events-auto absolute inline-flex items-center justify-center font-sans font-semibold shadow-sm whitespace-nowrap"
                        style={{
                          left: `${dl.buttonLeft ?? 5}%`,
                          top: `${dl.buttonTop ?? 72}%`,
                          width: `${((dl.buttonWidth ?? 150) / 16).toFixed(3)}cqw`,
                          maxWidth: `${dl.buttonWidth ?? 150}px`,
                          minWidth: '88px',
                          height: `${((dl.buttonHeight ?? 44) / 16).toFixed(3)}cqw`,
                          maxHeight: `${dl.buttonHeight ?? 44}px`,
                          minHeight: '28px',
                          borderRadius: `${((dl.buttonRadius ?? 10) / 16).toFixed(3)}cqw`,
                          fontSize: 'clamp(10px, 1cqw, 16px)',
                          backgroundColor: dl.buttonBgColor || '#01422E',
                          color: dl.buttonTextColor || '#FFFFFF',
                          fontFamily: "'Source Sans 3', sans-serif",
                        }}
                      >
                        {slide.ctaText}
                      </span>
                    ) : (
                      <SmartLink
                        href={ctaHref}
                        className="pointer-events-auto absolute inline-flex items-center justify-center font-sans font-semibold shadow-sm hover:brightness-110 transition whitespace-nowrap"
                        style={{
                          left: `${dl.buttonLeft ?? 5}%`,
                          top: `${dl.buttonTop ?? 72}%`,
                          width: `${((dl.buttonWidth ?? 150) / 16).toFixed(3)}cqw`,
                          maxWidth: `${dl.buttonWidth ?? 150}px`,
                          minWidth: '88px',
                          height: `${((dl.buttonHeight ?? 44) / 16).toFixed(3)}cqw`,
                          maxHeight: `${dl.buttonHeight ?? 44}px`,
                          minHeight: '28px',
                          borderRadius: `${((dl.buttonRadius ?? 10) / 16).toFixed(3)}cqw`,
                          fontSize: 'clamp(10px, 1cqw, 16px)',
                          backgroundColor: dl.buttonBgColor || '#01422E',
                          color: dl.buttonTextColor || '#FFFFFF',
                          fontFamily: "'Source Sans 3', sans-serif",
                        }}
                      >
                        {slide.ctaText}
                      </SmartLink>
                    )
                  )}
                </div>

                {/* Keep existing mobile text rendering untouched when viewed on < 640px */}
                <div className={`${mobileFlexCls} relative z-10 h-full items-center ${containerCls}`}>
                  <div className={`max-w-xl flex flex-col ${alignCls} space-y-3 py-8`}>
                    {slide.eyebrow && (
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#F5B91E]">
                        {slide.eyebrow}
                      </p>
                    )}
                    {slide.heading && (
                      <p className="font-heading font-bold text-2xl leading-[1.18] tracking-tight text-white drop-shadow-sm">
                        {slide.heading}
                      </p>
                    )}
                    {slide.description && (
                      <p className="text-sm text-[#EEDCCD]/92 leading-relaxed max-w-md">
                        {slide.description}
                      </p>
                    )}
                    {slide.ctaText && ctaHref && !isPreview && (
                      <div className="pt-1">
                        <SmartLink
                          href={ctaHref}
                          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold shadow-md hover:brightness-105 transition"
                          style={{ backgroundColor: ctaGold, color: primaryGreen }}
                        >
                          <span>{slide.ctaText}</span>
                          <ArrowRight className="w-4 h-4" />
                        </SmartLink>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
            <div className={`relative z-10 h-full flex items-center ${containerCls}`}>
              <div className={`max-w-xl flex flex-col ${alignCls} space-y-3 sm:space-y-4 lg:space-y-2.5 py-8 lg:py-4`}>
                {slide.eyebrow && (
                  <p className="text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#F5B91E]">
                    {slide.eyebrow}
                  </p>
                )}

                {slide.heading &&
                  (safeSlideIdx === 0 ? (
                    <h1 className="font-heading font-bold text-2xl sm:text-4xl lg:text-[2.85rem] leading-[1.18] tracking-tight text-white drop-shadow-sm">
                      {slide.heading}
                    </h1>
                  ) : (
                    <p className="font-heading font-bold text-2xl sm:text-4xl lg:text-[2.85rem] leading-[1.18] tracking-tight text-white drop-shadow-sm">
                      {slide.heading}
                    </p>
                  ))}

                {slide.description && (
                  <p className="text-sm sm:text-base lg:text-lg text-[#EEDCCD]/92 leading-relaxed max-w-md">
                    {slide.description}
                  </p>
                )}

                {slide.ctaText && ctaHref && (
                  <div className="pt-1">
                    {isPreview ? (
                      <span
                        className="inline-flex items-center gap-2 px-6 py-2.5 sm:py-3 rounded-lg text-sm font-bold shadow-md"
                        style={{ backgroundColor: ctaGold, color: primaryGreen }}
                      >
                        <span>{slide.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    ) : (
                      <SmartLink
                        href={ctaHref}
                        className="inline-flex items-center gap-2 px-6 py-2.5 sm:py-3 rounded-lg text-sm font-bold shadow-md hover:brightness-105 transition"
                        style={{ backgroundColor: ctaGold, color: primaryGreen }}
                      >
                        <span>{slide.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </SmartLink>
                    )}
                  </div>
                )}
              </div>
            </div>
            )}

            {heroSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p - 1 + heroSlides.length) % heroSlides.length)}
                  aria-label="Previous slide"
                  className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-[#F5B91E] text-white hover:text-[#01422E] items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((p) => (p + 1) % heroSlides.length)}
                  aria-label="Next slide"
                  className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-[#F5B91E] text-white hover:text-[#01422E] items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id || idx}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === safeSlideIdx ? 'w-6 bg-[#F5B91E]' : 'w-2 bg-white/55 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      );
    }

    // 04. OUR SIGNATURE PRODUCTS (Desktop 3/row, Mobile horizontal swipe carousel)
    if (key === 'signatureProducts') {
      const sec = layout.signatureProducts;
      if (sec.visible === false) return null;
      const cards = sec.cards || [];
      return (
        <section
          key="sec-signature"
          aria-labelledby={sec.heading ? 'home-signature-heading' : undefined}
          className={`${orderCls} ${bandCls} py-10 sm:py-14`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={containerCls}>
            <SectionTitle
              id="home-signature-heading"
              eyebrow={sec.eyebrow}
              heading={sec.heading}
              textColor={sec.textColor}
            />

            <div
              className={
                isMobilePreview
                  ? 'flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-none'
                  : 'flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0'
              }
              style={{ scrollbarWidth: 'none' }}
            >
              {cards.map((card, idx) => {
                const href = safeHref(card.ctaLink);
                return (
                  <article
                    key={card.id || idx}
                    className={`home-surface-card rounded-2xl overflow-hidden border border-[#01422E]/12 bg-[#F2EAE0] flex items-stretch ${
                      isMobilePreview
                        ? 'min-w-[82%] snap-start flex-shrink-0'
                        : 'min-w-[82%] sm:min-w-[58%] md:min-w-0 snap-start flex-shrink-0 md:flex-shrink'
                    }`}
                  >
                    <div className="w-[46%] relative aspect-[4/4.2] bg-[#EEDCCD]/50 overflow-hidden flex-shrink-0">
                      <ResponsiveMedia
                        desktopUrl={card.desktopImageUrl}
                        mobileUrl={card.mobileImageUrl}
                        alt={card.imageAlt || card.title || ''}
                        crop={card.cropConfig}
                        emptyClassName="w-full h-full border-0"
                      />
                    </div>
                    <div className="w-[54%] p-4 sm:p-5 flex flex-col justify-center space-y-2.5">
                      {card.title ? (
                        <h3
                          className="font-heading font-bold text-base sm:text-lg leading-snug text-[#01422E]"
                          style={sec.textColor ? { color: sec.textColor } : undefined}
                        >
                          {card.title}
                        </h3>
                      ) : (
                        <div aria-hidden="true" className="h-4 w-3/4 rounded bg-current opacity-15" />
                      )}

                      {card.description && (
                        <p className="home-muted-copy text-xs sm:text-[13px] leading-snug text-[#01422E]/78 line-clamp-3">
                          {card.description}
                        </p>
                      )}

                      {card.ctaText && href && (
                        <div className="pt-0.5">
                          {isPreview ? (
                            <span
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#EEDCCD]"
                              style={{ backgroundColor: primaryGreen }}
                            >
                              <span>{card.ctaText}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <SmartLink
                              href={href}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#EEDCCD] hover:opacity-90 transition"
                              style={{ backgroundColor: primaryGreen }}
                            >
                              <span>{card.ctaText}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </SmartLink>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    // 05. WHY CHOOSE AGRIVEDAM (4 Feature Icons with Descriptions)
    if (key === 'whyChoose') {
      const sec = layout.whyChoose;
      if (sec.visible === false) return null;
      const items = sec.items || [];
      return (
        <section
          key="sec-why"
          aria-labelledby={sec.heading ? 'home-why-heading' : undefined}
          className={`${orderCls} ${bandCls} border-y border-[#01422E]/10 py-8 sm:py-12`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={containerCls}>
            <SectionTitle
              id="home-why-heading"
              eyebrow={sec.eyebrow}
              heading={sec.heading}
              textColor={sec.textColor}
            />

            <div className={`grid gap-5 ${isMobilePreview ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'} lg:divide-x divide-[#01422E]/15`}>
              {items.map((item, idx) => (
                <div key={item.id || idx} className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3 lg:px-5 first:lg:pl-0 last:lg:pr-0">
                  <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center">
                    {item.iconUrl ? (
                      <img
                        src={item.iconUrl}
                        alt={item.iconAlt || item.title || ''}
                        loading="lazy"
                        decoding="async"
                        className="w-11 h-11 object-contain"
                      />
                    ) : (
                      <EmptySlot className="w-11 h-11 rounded-xl" iconSize="w-4 h-4" />
                    )}
                  </div>
                  <div className="space-y-1 min-w-0">
                    {item.title ? (
                      <h3 className="font-heading font-bold text-sm sm:text-[15px] text-[#01422E]">
                        {item.title}
                      </h3>
                    ) : (
                      <div aria-hidden="true" className="h-3.5 w-24 rounded bg-current opacity-15 mx-auto sm:mx-0" />
                    )}
                    {item.description && (
                      <p className="home-muted-copy text-xs sm:text-[13px] leading-snug text-[#01422E]/78">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 06. SHOP BY CATEGORY — Shared single component across Mobile (3.5), Tablet (4.5, 70px), Desktop (6, 90px)
    // Automatically reuses common categories managed in Mobile Layout Builder (no double uploading)
    if (key === 'categories') {
      const sec = layout.categories;
      if (sec.visible === false) return null;
      const sharedCat = mobileLayout?.categories;
      const sharedItems =
        Array.isArray(sharedCat?.customItems) && sharedCat.customItems.length > 0
          ? sharedCat.customItems
          : Array.isArray(sec.customItems)
          ? sec.customItems
          : [];
      const catHeading = String(sec.heading || '').trim() || String(sharedCat?.heading || '').trim();
      const catalogueTargets = [
        ...(layout.allProducts?.visible !== false
          ? [{
              key: 'allProducts',
              heading: layout.allProducts?.heading || '',
              categoryName: '',
              mode: 'all',
              elementId: 'home-products-heading',
            }]
          : []),
        ...DESKTOP_CATALOGUE_KEYS.filter((ck) => layout[ck]?.visible !== false).map((ck) => {
          const homeSec = layout[ck] || {};
          const mobSec = mobileLayout?.[ck] || {};
          const homeHasOwn = Boolean(
            String(homeSec.heading || '').trim() ||
            String(homeSec.categoryName || '').trim() ||
            (Array.isArray(homeSec.selectedProductIds) && homeSec.selectedProductIds.length > 0) ||
            homeSec.mode === 'manual'
          );
          const eff = !homeHasOwn && (String(mobSec.heading || '').trim() || String(mobSec.categoryName || '').trim())
            ? { ...homeSec, ...mobSec }
            : homeSec;
          return {
            key: ck,
            heading: eff.heading || '',
            categoryName: eff.categoryName || '',
            mode: eff.mode || 'auto',
            elementId: `home-${ck}-heading`,
          };
        }),
      ];
      return (
        <ShopByCategorySection
          key="sec-categories"
          id="home-cat-heading"
          eyebrow={sec.eyebrow}
          heading={catHeading}
          subtitle={sec.subtitle}
          items={sharedItems}
          catalogueTargets={catalogueTargets}
          tabletIconSize={sharedCat?.tabletIconSize ?? 70}
          desktopIconSize={sharedCat?.desktopIconSize ?? 90}
          bgColor={sec.bgColor}
          textColor={sec.textColor}
          className={orderCls}
          style={getOrderStyle(key)}
          isPreview={isPreview}
          previewDevice={isMobilePreview ? 'mobile' : isDesktopPreview ? 'desktop' : 'responsive'}
        />
      );
    }

    // 07. DEDICATED SPOTLIGHT (e.g. A2 Bilona Cow Ghee) & 10. KNOW YOUR FARMER
    if (key === 'featuredSpotlight' || key === 'knowYourFarmer') {
      const sec = layout[key];
      if (sec.visible === false) return null;
      const href = safeHref(sec.ctaLink);
      const imageLeft = sec.imageSide === 'left';
      return (
        <section
          key={`sec-${key}`}
          aria-labelledby={sec.heading ? `home-${key}-heading` : undefined}
          className={`${orderCls} ${bandCls} py-12 sm:py-16`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={containerCls}>
            <div className={`grid grid-cols-1 ${isMobilePreview ? '' : 'lg:grid-cols-12'} gap-6 lg:gap-12 items-center`}>
              <div className={`${isMobilePreview ? '' : 'lg:col-span-6'} ${imageLeft ? 'lg:order-1' : 'lg:order-2'}`}>
                <figure className="w-full aspect-[4/3] rounded-2xl overflow-hidden border border-[#01422E]/12">
                  <ResponsiveMedia
                    desktopUrl={sec.desktopImageUrl}
                    mobileUrl={sec.mobileImageUrl}
                    alt={sec.imageAlt || sec.heading || ''}
                    crop={sec.cropConfig}
                    emptyClassName="w-full h-full border-0"
                  />
                </figure>
              </div>

              <div className={`${isMobilePreview ? '' : 'lg:col-span-6'} ${imageLeft ? 'lg:order-2' : 'lg:order-1'} space-y-4`}>
                {sec.eyebrow && (
                  <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#B8862D]">
                    {sec.eyebrow}
                  </p>
                )}
                {sec.heading ? (
                  <h2
                    id={`home-${key}-heading`}
                    className="font-heading font-bold text-2xl sm:text-3xl lg:text-[2.15rem] leading-[1.25] text-[#01422E]"
                    style={sec.textColor ? { color: sec.textColor } : undefined}
                  >
                    {sec.heading}
                  </h2>
                ) : (
                  <div aria-hidden="true" className="h-6 w-2/3 rounded bg-current opacity-15" />
                )}
                {sec.description && (
                  <p className="home-muted-copy text-sm sm:text-base leading-relaxed text-[#01422E]/82 whitespace-pre-line">
                    {sec.description}
                  </p>
                )}
                {sec.ctaText && href && (
                  <div className="pt-1">
                    {isPreview ? (
                      <span
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold shadow-xs"
                        style={{ backgroundColor: primaryGreen, color: brandCream }}
                      >
                        <span>{sec.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    ) : (
                      <SmartLink
                        href={href}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold hover:opacity-90 transition shadow-xs"
                        style={{ backgroundColor: primaryGreen, color: brandCream }}
                      >
                        <span>{sec.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </SmartLink>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // 08. EXPLORE OUR ATTA RANGE (Two Side-by-Side Product Cards)
    if (key === 'attaRange') {
      const sec = layout.attaRange;
      if (sec.visible === false) return null;
      return (
        <section
          key="sec-atta-range"
          aria-labelledby={sec.heading ? 'home-atta-heading' : undefined}
          className={`${orderCls} ${bandCls} py-12 sm:py-16`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={containerCls}>
            <SectionTitle
              id="home-atta-heading"
              eyebrow={sec.eyebrow}
              heading={sec.heading}
              textColor={sec.textColor}
            />

            <div className={`grid grid-cols-1 ${isMobilePreview ? '' : 'md:grid-cols-2'} gap-6 lg:gap-8`}>
              {(sec.cards || []).map((card, idx) => {
                const href = safeHref(card.ctaLink);
                return (
                  <article
                    key={card.id || idx}
                    className="home-surface-card rounded-2xl overflow-hidden border border-[#01422E]/14 bg-white flex flex-col"
                  >
                    <figure className="w-full aspect-[4/3] overflow-hidden bg-[#EEDCCD]/40">
                      <ResponsiveMedia
                        desktopUrl={card.desktopImageUrl}
                        mobileUrl={card.mobileImageUrl}
                        alt={card.imageAlt || card.title || ''}
                        crop={card.cropConfig}
                        emptyClassName="w-full h-full border-0"
                      />
                    </figure>
                    <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        {card.title ? (
                          <h3 className="font-heading font-bold text-xl sm:text-2xl text-[#01422E]">
                            {card.title}
                          </h3>
                        ) : (
                          <div aria-hidden="true" className="h-5 w-1/2 rounded bg-current opacity-15" />
                        )}
                        {card.description && (
                          <p className="home-muted-copy text-sm sm:text-[15px] leading-relaxed text-[#01422E]/80 whitespace-pre-line">
                            {card.description}
                          </p>
                        )}
                      </div>
                      {card.ctaText && href && (
                        <div className="pt-1">
                          {isPreview ? (
                            <span
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold text-[#01422E]"
                              style={{ backgroundColor: ctaGold }}
                            >
                              <span>{card.ctaText}</span>
                              <ArrowRight className="w-4 h-4" />
                            </span>
                          ) : (
                            <SmartLink
                              href={href}
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold text-[#01422E] hover:brightness-105 transition"
                              style={{ backgroundColor: ctaGold }}
                            >
                              <span>{card.ctaText}</span>
                              <ArrowRight className="w-4 h-4" />
                            </SmartLink>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    // 09. ALL PRODUCTS (Priority-based: Desktop 4/row, Mobile 2/row)
    if (key === 'allProducts') {
      const sec = layout.allProducts;
      if (sec.visible === false) return null;
      const viewAllHref = safeHref(sec.viewAllLink || '/products');
      return (
        <section
          key="sec-all-products"
          aria-labelledby={sec.heading ? 'home-products-heading' : undefined}
          className={`${orderCls} ${bandCls} py-12 sm:py-16`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={containerCls}>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-7 sm:mb-9">
              <div className="space-y-1.5">
                {sec.eyebrow && (
                  <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#B8862D]">
                    {sec.eyebrow}
                  </p>
                )}
                {sec.heading && (
                  <h2
                    id="home-products-heading"
                    className="font-heading font-bold text-2xl sm:text-3xl lg:text-[2.15rem] leading-tight text-[#01422E]"
                    style={sec.textColor ? { color: sec.textColor } : undefined}
                  >
                    {sec.heading}
                  </h2>
                )}
                {sec.subtitle && (
                  <p className="home-muted-copy text-sm text-[#01422E]/78">{sec.subtitle}</p>
                )}
              </div>

              {sec.viewAllText && viewAllHref && !isPreview && (
                <SmartLink
                  href={viewAllHref}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold border border-[#01422E]/25 text-[#01422E] hover:bg-[#01422E] hover:text-[#EEDCCD] transition"
                >
                  <span>{sec.viewAllText}</span>
                  <ArrowRight className="w-4 h-4" />
                </SmartLink>
              )}
            </div>

            {prioritizedProducts.length === 0 ? (
              <div className={`grid gap-4 ${isMobilePreview ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
                {[0, 1, 2, 3].map((i) => (
                  <EmptySlot key={i} className="aspect-[4/5] rounded-2xl" />
                ))}
              </div>
            ) : isPreview ? (
              <div className={`grid gap-4 ${isMobilePreview ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
                {prioritizedProducts.slice(0, isMobilePreview ? 4 : 8).map((prod) => {
                  const img = prod.primaryImage?.url || prod.images?.[0] || prod.image || '';
                  return (
                    <div key={prod._id || prod.id} className="home-surface-card rounded-2xl overflow-hidden border border-[#01422E]/12 bg-white">
                      <div className="aspect-square bg-[#EEDCCD]/40 overflow-hidden flex items-center justify-center">
                        {img ? (
                          <img src={img} alt={prod.name || ''} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-[#01422E]/30" />
                        )}
                      </div>
                      <div className="p-3 space-y-1">
                        <h3 className="font-heading font-bold text-xs sm:text-sm text-[#01422E] line-clamp-1">{prod.name}</h3>
                        <p className="text-xs font-bold text-[#01422E]">₹{prod.price}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-4 desktop-catalogue-cards">
                {prioritizedProducts.map((product) => (
                  <div key={`hp-${product._id || product.id}`} className="flex min-w-0">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    // 11. CUSTOMER REVIEWS & VIDEO CAROUSEL
    if (key === 'reviews') {
      const sec = layout.reviews;
      if (sec.visible === false) return null;
      const hasReviews = Array.isArray(reviews) && reviews.length > 0;
      const hasVideos = Array.isArray(videoReviews) && videoReviews.length > 0;
      if (!hasReviews && !hasVideos && !isPreview && !sec.heading) return null;

      return (
        <section
          key="sec-reviews"
          aria-labelledby={sec.heading ? 'home-reviews-heading' : undefined}
          className={`${orderCls} ${bandCls} py-12 sm:py-16`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={containerCls}>
            <SectionTitle
              id="home-reviews-heading"
              eyebrow={sec.eyebrow}
              heading={sec.heading}
              subtitle={sec.subtitle}
              textColor={sec.textColor}
            />

            {hasVideos && (
              <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 mb-6 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
                {videoReviews.map((vid, idx) => (
                  <div
                    key={vid._id || idx}
                    className="w-[240px] sm:w-[270px] flex-shrink-0 snap-start rounded-2xl overflow-hidden border border-[#01422E]/15 bg-[#0C1410] relative aspect-[9/14]"
                  >
                    {vid.videoUrl ? (
                      <video
                        src={vid.videoUrl}
                        poster={vid.thumbnailUrl || undefined}
                        controls
                        preload="none"
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/40">
                        <Play className="w-8 h-8" />
                      </div>
                    )}
                    {vid.title && (
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                        <p className="text-xs font-semibold text-white line-clamp-2">{vid.title}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {hasReviews ? (
              <div className="relative">
                <div className={`grid gap-4 ${isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
                  {reviews.slice(reviewIdx, reviewIdx + (isMobilePreview ? 1 : 3)).map((rev, idx) => (
                    <article
                      key={rev._id || idx}
                      className="home-surface-card rounded-2xl border border-[#01422E]/12 bg-white p-5 sm:p-6 space-y-3"
                    >
                      <div className="flex items-center gap-0.5 text-[#F5B91E]">
                        {Array.from({ length: Math.min(5, Math.max(1, Number(rev.rating || 5))) }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      {(rev.comment || rev.review) && (
                        <p className="home-muted-copy text-sm leading-relaxed text-[#01422E]/85 line-clamp-4">
                          &ldquo;{rev.comment || rev.review}&rdquo;
                        </p>
                      )}
                      <p className="text-xs font-bold text-[#01422E]">
                        {rev.userName || rev.name || ''}
                      </p>
                    </article>
                  ))}
                </div>

                {reviews.length > (isMobilePreview ? 1 : 3) && (
                  <div className="flex items-center justify-center gap-3 mt-6">
                    <button
                      type="button"
                      onClick={() => setReviewIdx((p) => Math.max(0, p - 1))}
                      disabled={reviewIdx === 0}
                      aria-label="Previous reviews"
                      className="w-9 h-9 rounded-full border border-[#01422E]/25 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setReviewIdx((p) =>
                          p + (isMobilePreview ? 1 : 3) >= reviews.length ? 0 : p + 1
                        )
                      }
                      aria-label="Next reviews"
                      className="w-9 h-9 rounded-full border border-[#01422E]/25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : !hasVideos && isPreview ? (
              <div className="rounded-2xl border border-dashed border-[#01422E]/25 p-6 text-center text-xs text-[#01422E]/50">
                Customer Reviews &amp; Videos pull dynamically from Customer Feedback manager.
              </div>
            ) : null}
          </div>
        </section>
      );
    }

    // 12. FAQ ACCORDION (Crawlable semantic <details> + H3)
    if (key === 'faq') {
      const sec = layout.faq;
      if (sec.visible === false) return null;
      const items = (sec.items || []).filter((it) => it.question || it.answer);
      if (items.length === 0 && !isPreview && !sec.heading) return null;

      return (
        <section
          key="sec-faq"
          aria-labelledby={sec.heading ? 'home-faq-heading' : undefined}
          className={`${orderCls} ${bandCls} py-12 sm:py-16`}
          style={sectionBgStyle(sec, key)}
        >
          <div className={`${containerCls} max-w-3xl`}>
            <SectionTitle
              id="home-faq-heading"
              eyebrow={sec.eyebrow}
              heading={sec.heading}
              textColor={sec.textColor}
            />

            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#01422E]/25 p-6 text-center text-xs text-[#01422E]/50">
                Add FAQ items from the Homepage Layout Builder.
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <details
                    key={item.id || idx}
                    className="home-faq-item group rounded-2xl border border-[#01422E]/15 bg-white overflow-hidden"
                  >
                    <summary className="list-none flex items-center justify-between gap-4 px-5 py-4 cursor-pointer select-none">
                      <h3 className="font-heading font-bold text-sm sm:text-base text-[#01422E]">
                        {item.question}
                      </h3>
                      <ChevronDown className="w-4 h-4 flex-shrink-0 text-[#01422E] transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    {item.answer && (
                      <div className="px-5 pb-4 text-sm leading-relaxed home-muted-copy text-[#01422E]/82 whitespace-pre-line border-t border-[#01422E]/10 pt-3">
                        {item.answer}
                      </div>
                    )}
                  </details>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="w-full font-body flex flex-col">
      {sectionOrder.map((key, idx) => renderSection(key, idx))}
    </div>
  );
}
