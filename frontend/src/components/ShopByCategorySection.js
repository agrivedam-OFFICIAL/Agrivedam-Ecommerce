"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { safeHref } from '../lib/homeLayout';

/**
 * Shared Shop by Category component used across Mobile, Tablet, and Desktop.
 * - Mobile (<768px):  3.5 visible, existing reduced icon (50% of card width, 1:1), 12px section spacing, swipe + snap
 * - Tablet (768-1023px): 4.5 visible, 70x70px icon (overridable), 16px section spacing, swipe + snap
 * - Desktop (>=1024px): 6 visible, 90x90px icon (overridable), 20px section spacing, Prev/Next arrows if > 6 items
 * Zero hardcoded content — all categories, headings, images, ALT text & links come from the dashboard.
 */
export default function ShopByCategorySection({
  id = 'shop-by-category-heading',
  heading = '',
  eyebrow = '',
  subtitle = '',
  items = [],
  tabletIconSize = 70,
  desktopIconSize = 90,
  bgColor = '',
  textColor = '',
  headingFont,
  bodyFont,
  className = '',
  containerClassName = 'max-w-[1320px] mx-auto px-3 md:px-5 lg:px-8',
  isPreview = false,
  previewDevice = 'responsive', // 'responsive' | 'mobile' | 'desktop'
  style,
}) {
  const trackRef = useRef(null);
  const [brokenIds, setBrokenIds] = useState({});
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const visibleItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    return items
      .filter((c) => c && c.visible !== false)
      .slice()
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
      .map((c, idx) => ({
        id: c.id || `scat_${idx}`,
        name: String(c.name || '').trim(),
        imageUrl: String(c.imageUrl || '').trim(),
        tabletImageUrl: String(c.tabletImageUrl || '').trim(),
        desktopImageUrl: String(c.desktopImageUrl || '').trim(),
        imageAlt: String(c.imageAlt || c.name || '').trim(),
        href:
          safeHref(c.link) ||
          (c.name ? `/products?category=${encodeURIComponent(c.name)}` : '/products'),
      }));
  }, [items]);

  const tabPx = Math.min(120, Math.max(40, Number(tabletIconSize) || 70));
  const deskPx = Math.min(140, Math.max(50, Number(desktopIconSize) || 90));
  const hasOverflowDesktop = visibleItems.length > 6;

  const updateScrollButtons = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollButtons();
    const el = trackRef.current;
    if (!el) return;
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [visibleItems.length]);

  if (visibleItems.length === 0 && !isPreview) return null;

  const scrollTrack = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const isMobPrev = previewDevice === 'mobile';
  const isDeskPrev = previewDevice === 'desktop';

  // Exact card width classes so Mobile=3.5, Tablet=4.5, Desktop=6 visible
  const cardWidthCls = isMobPrev
    ? 'w-[calc((100%-24px)/3.5)]'
    : isDeskPrev
    ? 'w-[calc((100%-80px)/6)]'
    : 'w-[calc((100%-24px)/3.5)] md:w-[calc((100%-40px)/4.5)] lg:w-[calc((100%-80px)/6)]';

  const trackGapCls = isMobPrev
    ? 'gap-2'
    : isDeskPrev
    ? 'gap-4'
    : 'gap-2 md:gap-2.5 lg:gap-4';

  const sectionPadCls = isMobPrev
    ? 'py-3'
    : isDeskPrev
    ? 'py-5'
    : 'py-3 md:py-4 lg:py-5';

  const iconSizeCls = isMobPrev
    ? 'w-[50%] aspect-square rounded-[10px]'
    : isDeskPrev
    ? 'shop-cat-icon-desk rounded-[14px]'
    : 'w-[50%] aspect-square rounded-[10px] md:rounded-[12px] lg:rounded-[14px] shop-cat-icon-responsive';

  const headingCls = isMobPrev
    ? 'text-[16px] mb-1.5'
    : isDeskPrev
    ? 'text-[22px] mb-3.5 text-center'
    : 'text-[16px] mb-1.5 md:text-[19px] md:mb-2.5 lg:text-[22px] lg:mb-3.5 lg:text-center';

  const labelCls = isMobPrev
    ? 'text-[11.5px] mt-1'
    : isDeskPrev
    ? 'text-[13.5px] mt-2'
    : 'text-[11.5px] mt-1 md:text-[12.5px] md:mt-1.5 lg:text-[13.5px] lg:mt-2';

  const mergedStyle = {
    ...(style || {}),
    ...(bgColor ? { backgroundColor: bgColor } : {}),
    ...(textColor ? { color: textColor } : {}),
    '--cat-tab-icon': `${tabPx}px`,
    '--cat-desk-icon': `${deskPx}px`,
  };

  return (
    <section
      aria-labelledby={heading ? id : undefined}
      aria-label={heading ? undefined : 'Shop by Category'}
      className={`bg-white dark:bg-[#0C1410] ${sectionPadCls} ${className}`}
      style={mergedStyle}
    >
      <div className={containerClassName}>
        {(eyebrow || heading || subtitle) && (
          <div className={`${isDeskPrev ? 'text-center mb-3.5' : 'mb-1.5 md:mb-2.5 lg:mb-3.5 lg:text-center'}`}>
            {eyebrow && (
              <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B8862D] mb-0.5">
                {eyebrow}
              </p>
            )}
            <div className={`flex items-center ${isDeskPrev ? 'justify-center' : 'justify-between lg:justify-center'} gap-2`}>
              {heading && (
                <h2
                  id={id}
                  className={`font-heading font-bold leading-tight text-[#01422E] dark:text-[#EEDCCD] ${headingCls.replace(/mb-[^\s]+/g, '')}`}
                  style={{
                    ...(headingFont ? { fontFamily: headingFont } : {}),
                    ...(textColor ? { color: textColor } : {}),
                  }}
                >
                  {heading}
                </h2>
              )}
            </div>
            {subtitle && (
              <p
                className="home-muted-copy text-xs md:text-[13px] text-[#01422E]/75 dark:text-[#EEDCCD]/75 mt-0.5"
                style={bodyFont ? { fontFamily: bodyFont } : undefined}
              >
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className="relative">
          {/* Desktop Prev / Next scroll arrows (shown when > 6 categories) */}
          {hasOverflowDesktop && !isMobPrev && (
            <>
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                disabled={!canPrev}
                aria-label="Scroll categories left"
                className={`${isDeskPrev ? 'flex' : 'hidden lg:flex'} absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full border border-[#01422E]/25 bg-white text-[#01422E] shadow-sm hover:bg-[#01422E] hover:text-[#EEDCCD] disabled:opacity-30 items-center justify-center transition cursor-pointer`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                disabled={!canNext}
                aria-label="Scroll categories right"
                className={`${isDeskPrev ? 'flex' : 'hidden lg:flex'} absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full border border-[#01422E]/25 bg-white text-[#01422E] shadow-sm hover:bg-[#01422E] hover:text-[#EEDCCD] disabled:opacity-30 items-center justify-center transition cursor-pointer`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {visibleItems.length === 0 ? (
            <div
              className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth pb-0.5 ${trackGapCls} ${
                isDeskPrev ? 'justify-center' : 'lg:justify-center'
              }`}
              style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={`${cardWidthCls} flex-shrink-0 snap-start flex flex-col items-center`}>
                  <div
                    aria-hidden="true"
                    className={`${iconSizeCls} border border-dashed border-[#01422E]/20 bg-[#EEDCCD]/25 mx-auto`}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div
              ref={trackRef}
              onScroll={updateScrollButtons}
              className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth pb-0.5 ${trackGapCls} ${
                !hasOverflowDesktop ? (isDeskPrev ? 'justify-center' : 'lg:justify-center') : ''
              }`}
              style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}
            >
              {visibleItems.map((cat) => {
                const defaultSrc = isDeskPrev
                  ? cat.desktopImageUrl || cat.tabletImageUrl || cat.imageUrl
                  : cat.imageUrl || cat.tabletImageUrl || cat.desktopImageUrl;
                const showImg = Boolean(defaultSrc) && !brokenIds[cat.id];

                const inner = (
                  <>
                    <div
                      className={`mobile-card-surface home-surface-card ${iconSizeCls} overflow-hidden border border-[#01422E]/10 bg-[#F8F3ED] flex items-center justify-center mx-auto`}
                    >
                      {showImg ? (
                        <picture className="w-full h-full block">
                          {cat.desktopImageUrl && (
                            <source media="(min-width: 1024px)" srcSet={cat.desktopImageUrl} />
                          )}
                          {cat.tabletImageUrl && (
                            <source media="(min-width: 768px)" srcSet={cat.tabletImageUrl} />
                          )}
                          <img
                            src={defaultSrc}
                            alt={cat.imageAlt}
                            loading="lazy"
                            decoding="async"
                            onError={() => setBrokenIds((prev) => ({ ...prev, [cat.id]: true }))}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </picture>
                      ) : null}
                    </div>
                    {cat.name && (
                      <span
                        className={`font-semibold leading-tight text-center line-clamp-1 w-full text-[#01422E] dark:text-[#EEDCCD] group-hover:underline underline-offset-4 ${labelCls}`}
                        style={{
                          ...(bodyFont ? { fontFamily: bodyFont } : {}),
                          ...(textColor ? { color: textColor } : {}),
                        }}
                      >
                        {cat.name}
                      </span>
                    )}
                  </>
                );

                return isPreview ? (
                  <div key={cat.id} className={`group ${cardWidthCls} flex-shrink-0 snap-start flex flex-col items-center text-center`}>
                    {inner}
                  </div>
                ) : (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    className={`group ${cardWidthCls} flex-shrink-0 snap-start flex flex-col items-center text-center min-h-[44px] focus:outline-none active:scale-[0.98] transition`}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
