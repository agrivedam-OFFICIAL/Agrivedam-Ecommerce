"use client";

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import ProductCard from './ProductCard';
import { safeHref } from '../lib/homeLayout';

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

/**
 * Shared 2.5-card horizontal scrollable product catalogue used across Mobile, Tablet, and Desktop.
 * - Shows 2 complete product cards and 50% of the 3rd card at every viewport width.
 * - Smooth horizontal swipe with scroll snapping and hidden scrollbar.
 * - Prev/Next navigation arrows on desktop when items overflow.
 * - Section heading (H2) on the left and View All -> on the right.
 * - Preserves existing ProductCard design and functionality (H3 product titles).
 * - Zero hardcoded content — headings, links, and products come from the admin dashboard.
 */
export default function ScrollableCatalogueSection({
  id,
  secKey,
  heading = '',
  description = '',
  viewAllText = '',
  viewAllLink = '',
  items = [],
  bgColor = '',
  textColor = '',
  accentColor = '#01422E',
  headingFont,
  bodyFont,
  className = '',
  containerClassName = 'max-w-[1320px] mx-auto px-3 md:px-6 lg:px-8',
  spacingClassName = 'py-5 md:py-6 lg:py-7',
  cardRadius = 12,
  style,
  isPreview = false,
  previewDevice = 'responsive', // 'responsive' | 'mobile' | 'desktop'
}) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const isMobPrev = previewDevice === 'mobile';
  const isDeskPrev = previewDevice === 'desktop';
  const showArrows = items.length > 2 && !isMobPrev;
  const itemsKey = items.map((p) => String(p?._id || p?.id || '')).join('|');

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
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollButtons);
      ro.observe(el);
    }
    return () => {
      window.removeEventListener('resize', updateScrollButtons);
      if (ro) ro.disconnect();
    };
  }, [itemsKey]);

  if (items.length === 0 && !isPreview) return null;

  const scrollByCard = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild;
    const computed = typeof window !== 'undefined' ? window.getComputedStyle(el) : null;
    const gap = parseFloat(computed?.columnGap || computed?.gap || '0') || 0;
    const cardW = firstCard ? firstCard.getBoundingClientRect().width : 0;
    // Scroll exactly one card + gap so scroll-snap always lands cleanly on the next/prev card
    const step = cardW > 0 ? Math.round(cardW + gap) : Math.max(220, Math.round(el.clientWidth * 0.4));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const href = safeHref(viewAllLink);
  const mergedStyle = {
    ...(style || {}),
    ...(bgColor ? { backgroundColor: bgColor } : {}),
    ...(textColor ? { color: textColor } : {}),
  };

  // Mobile & Tablet: exact 2.5-card width formula.
  // Desktop (>=1024px): 4.5-card horizontal scroll, 16px gap, 260-300px card width.
  const gapCls = isMobPrev
    ? 'gap-[10px]'
    : isDeskPrev
    ? 'gap-4'
    : 'gap-[10px] md:gap-4 lg:gap-4';

  const cardWidthCls = isMobPrev
    ? 'w-[calc((100%-20px)/2.5)]'
    : isDeskPrev
    ? 'w-[clamp(260px,calc((100%-64px)/4.5),300px)]'
    : 'w-[calc((100%-20px)/2.5)] md:w-[calc((100%-32px)/2.5)] lg:w-[clamp(260px,calc((100%-64px)/4.5),300px)]';

  const headingSizeCls = isMobPrev
    ? 'text-[17px]'
    : isDeskPrev
    ? 'text-[1.6rem]'
    : 'text-[17px] md:text-[1.35rem] lg:text-[1.6rem]';

  const hasCustomBand = /\b(home-alt-band|home-std-band|bg-)\b/.test(className || '');
  const baseBgCls = hasCustomBand ? '' : 'bg-white dark:bg-[#0C1410]';

  return (
    <section
      id={heading ? undefined : id}
      data-catalogue-key={secKey}
      aria-labelledby={heading ? id : undefined}
      className={`${baseBgCls} ${spacingClassName} ${className}`.trim()}
      style={mergedStyle}
    >
      <div className={containerClassName}>
        {/* Header row: H2 left, arrows + View All right */}
        {(heading || description || (viewAllText && href) || showArrows || isPreview) && (
          <div className="flex items-end justify-between gap-3 mb-3 md:mb-4">
            <div className="min-w-0 max-w-2xl space-y-0.5">
              {heading ? (
                <h2
                  id={id}
                  className={`font-heading font-bold ${headingSizeCls} leading-tight tracking-tight text-[#01422E] dark:text-[#EEDCCD] scroll-mt-24`}
                  style={{
                    ...(headingFont ? { fontFamily: headingFont } : {}),
                    ...(textColor ? { color: textColor } : {}),
                  }}
                >
                  {heading}
                </h2>
              ) : isPreview ? (
                <p className="text-[11px] font-semibold italic text-[#01422E]/45">
                  Heading (H2) — configure in dashboard
                </p>
              ) : null}
              {description && (
                <p
                  className="home-muted-copy text-xs md:text-sm leading-snug text-[#01422E]/78 dark:text-[#EEDCCD]/75 line-clamp-2"
                  style={{
                    ...(bodyFont ? { fontFamily: bodyFont } : {}),
                    ...(textColor ? { color: textColor, opacity: 0.85 } : {}),
                  }}
                >
                  {description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {showArrows && (
                <div className={`${isDeskPrev ? 'flex' : 'hidden lg:flex'} items-center gap-1.5`}>
                  <button
                    type="button"
                    onClick={() => scrollByCard(-1)}
                    disabled={!canPrev}
                    aria-label={`Scroll ${heading || 'catalogue'} left`}
                    className="w-8 h-8 rounded-full border border-[#01422E]/25 bg-white text-[#01422E] hover:bg-[#01422E] hover:text-[#EEDCCD] disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-[#01422E] flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollByCard(1)}
                    disabled={!canNext}
                    aria-label={`Scroll ${heading || 'catalogue'} right`}
                    className="w-8 h-8 rounded-full border border-[#01422E]/25 bg-white text-[#01422E] hover:bg-[#01422E] hover:text-[#EEDCCD] disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-[#01422E] flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {viewAllText && href && (
                isPreview ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] md:text-xs font-bold whitespace-nowrap"
                    style={{ color: textColor || accentColor }}
                  >
                    <span>{viewAllText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <SmartLink
                    href={href}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-lg text-[11px] md:text-xs font-bold border border-[#01422E]/20 text-[#01422E] dark:text-[#EEDCCD] dark:border-[#EEDCCD]/25 hover:bg-[#01422E] hover:text-[#EEDCCD] transition whitespace-nowrap"
                    style={textColor ? { color: textColor, borderColor: textColor } : undefined}
                  >
                    <span>{viewAllText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </SmartLink>
                )
              )}
            </div>
          </div>
        )}

        {/* Horizontal 2.5-card track */}
        {items.length === 0 ? (
          <div
            className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 no-scrollbar ${gapCls}`}
            style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                aria-hidden="true"
                className={`${cardWidthCls} flex-shrink-0 snap-start aspect-[4/5] rounded-[12px] border border-dashed border-[#01422E]/25 bg-[#EEDCCD]/35 flex flex-col items-center justify-center gap-1 text-[#01422E]/35`}
              >
                <ImageIcon className="w-6 h-6" strokeWidth={1.5} />
                {isPreview && i === 0 && (
                  <span className="text-[10px] font-medium px-2 text-center">Select category or products</span>
                )}
              </div>
            ))}
          </div>
        ) : isPreview ? (
          <div
            ref={trackRef}
            onScroll={updateScrollButtons}
            className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 no-scrollbar ${gapCls}`}
            style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}
          >
            {items.map((product) => {
              const pid = product._id || product.id;
              const img = product.primaryImage?.url || product.images?.[0] || product.image || '';
              return (
                <div
                  key={`${secKey}-prev-${pid}`}
                  className={`${cardWidthCls} flex-shrink-0 min-w-0 snap-start home-surface-card overflow-hidden border border-[#01422E]/12 bg-white dark:bg-[#121D17] flex flex-col`}
                  style={{ borderRadius: `${cardRadius}px` }}
                >
                  <div className={`${isDeskPrev ? 'h-[230px] bg-white p-2' : isMobPrev ? 'aspect-square bg-white p-1.5' : 'aspect-square bg-[#EEDCCD]/40'} overflow-hidden flex items-center justify-center`}>
                    {img ? (
                      <img src={img} alt={product.name || ''} loading="lazy" className={`w-full h-full ${isDeskPrev || isMobPrev ? 'object-contain object-center' : 'object-cover'}`} />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-[#01422E]/30" />
                    )}
                  </div>
                  <div className={`${isDeskPrev ? 'p-3' : isMobPrev ? 'p-2' : 'p-2.5'} space-y-1`}>
                    <h3
                      className={`font-heading font-bold ${isDeskPrev ? 'text-[16px] leading-snug' : isMobPrev ? 'text-[12px] leading-snug min-h-[2.5em]' : 'text-xs md:text-sm'} text-[#01422E] dark:text-[#EEDCCD] line-clamp-2`}
                      style={headingFont ? { fontFamily: headingFont } : undefined}
                    >
                      {product.name}
                    </h3>
                    <p
                      className={`${isDeskPrev ? 'text-[17px]' : isMobPrev ? 'text-[13px]' : 'text-[11px] md:text-xs'} font-bold text-[#01422E] dark:text-[#EEDCCD]`}
                      style={bodyFont ? { fontFamily: bodyFont } : undefined}
                    >
                      ₹{product.price}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            ref={trackRef}
            onScroll={updateScrollButtons}
            className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 no-scrollbar mobile-products-grid mobile-catalogue-row desktop-catalogue-cards ${gapCls}`}
            style={{
              scrollbarWidth: 'none',
              WebkitOverflowScrolling: 'touch',
              ['--mobile-card-radius']: `${cardRadius}px`,
            }}
          >
            {items.map((product) => {
              const pid = product._id || product.id;
              return (
                <div
                  key={`scat-${secKey}-${pid}`}
                  className={`${cardWidthCls} flex-shrink-0 min-w-0 snap-start flex`}
                >
                  <ProductCard product={product} headingTag="h3" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
