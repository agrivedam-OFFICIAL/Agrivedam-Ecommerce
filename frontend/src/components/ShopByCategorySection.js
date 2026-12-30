"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { safeHref } from '../lib/homeLayout';

/**
 * Shared Shop by Category component used across Mobile, Tablet, and Desktop.
 * - Mobile (<768px):  3.5 visible, full-width 1:1 rounded icon (12px radius), swipe + snap
 * - Tablet (768-1023px): 4.5 visible, 70x70px icon (overridable), 16px section spacing, swipe + snap
 * - Desktop (>=1024px): 6 visible, 90x90px icon (overridable), 20px section spacing, Prev/Next arrows if > 6 items
 * Zero hardcoded content — all categories, headings, images, ALT text & links come from the dashboard.
 */
function normMatch(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function singularizeTerm(value) {
  const w = normMatch(value);
  if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
  return w;
}

export default function ShopByCategorySection({
  id = 'shop-by-category-heading',
  heading = '',
  eyebrow = '',
  subtitle = '',
  items = [],
  catalogueTargets = [],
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
        scrollTarget: String(c.scrollTarget || '').trim(),
        href:
          safeHref(c.link) ||
          (c.name ? `/products?category=${encodeURIComponent(c.name)}` : '/products'),
      }));
  }, [items]);

  const resolveScrollElement = (cat) => {
    if (typeof document === 'undefined') return null;
    const targets = Array.isArray(catalogueTargets) ? catalogueTargets : [];
    const byId = (domId) => (domId ? document.getElementById(domId) : null);

    // 1. Explicit dashboard-assigned homepage section target
    if (cat.scrollTarget) {
      const exact = targets.find((t) => t.key === cat.scrollTarget);
      if (exact) {
        const el = byId(exact.elementId);
        if (el) return el;
      }
      const directEl = byId(cat.scrollTarget);
      if (directEl) return directEl;
    }

    // 2. Hash anchor link (#section-id)
    if (cat.href && cat.href.startsWith('#')) {
      const hashEl = byId(cat.href.slice(1));
      if (hashEl) return hashEl;
    }

    // 3. Dynamic match against live homepage catalogue headings / category names (no hardcoded names)
    const catNorm = normMatch(cat.name);
    const catSing = singularizeTerm(cat.name);

    if (catNorm) {
      // Prefer exact categoryName/heading match on catalogue sections
      const exactMatch = targets.find((t) => {
        const tCat = normMatch(t.categoryName);
        const tHead = normMatch(t.heading);
        return (tCat && tCat === catNorm) || (tHead && tHead === catNorm);
      });
      if (exactMatch) {
        const el = byId(exactMatch.elementId);
        if (el) return el;
      }

      // Singular/plural normalized match (e.g. "Oil" <-> "Oils")
      const singMatch = targets.find((t) => {
        const tCat = singularizeTerm(t.categoryName);
        const tHead = singularizeTerm(t.heading);
        return (tCat && tCat === catSing) || (tHead && tHead === catSing);
      });
      if (singMatch) {
        const el = byId(singMatch.elementId);
        if (el) return el;
      }

      // Substring match against heading/categoryName
      if (catSing.length >= 3) {
        const subMatch = targets.find((t) => {
          const tCat = normMatch(t.categoryName);
          const tHead = normMatch(t.heading);
          return (tCat && (tCat.includes(catSing) || catSing.includes(tCat))) ||
                 (tHead && tHead.includes(catSing));
        });
        if (subMatch) {
          const el = byId(subMatch.elementId);
          if (el) return el;
        }
      }
    }

    // 4. Unfiltered "/products" link maps dynamically to the "all" mode catalogue / All Products section
    if (cat.href === '/products') {
      const allTarget = targets.find((t) => t.mode === 'all' || t.key === 'allProducts');
      if (allTarget) {
        const el = byId(allTarget.elementId);
        if (el) return el;
      }
    }

    return null;
  };

  const handleCategoryClick = (e, cat) => {
    if (isPreview) {
      e.preventDefault();
      return;
    }
    const targetEl = resolveScrollElement(cat);
    if (!targetEl) return; // Fallback gracefully to crawlable link if section is hidden/absent

    e.preventDefault();
    const headerEl = document.querySelector('header');
    const stickyOffset = (headerEl ? headerEl.getBoundingClientRect().height : 0) + 10;
    const top = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - stickyOffset);
    window.scrollTo({ top, behavior: 'smooth' });
  };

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

  // Exact card width classes so Mobile=4.5 (64-76px), Tablet=4.5, Desktop=6 visible
  const cardWidthCls = isMobPrev
    ? 'w-[calc((100%-32px)/4.5)]'
    : isDeskPrev
    ? 'w-[calc((100%-80px)/6)]'
    : 'w-[calc((100%-32px)/4.5)] md:w-[calc((100%-40px)/4.5)] lg:w-[calc((100%-80px)/6)]';

  const trackGapCls = isMobPrev
    ? 'gap-2'
    : isDeskPrev
    ? 'gap-4'
    : 'gap-2 md:gap-2.5 lg:gap-4';

  const sectionPadCls = isMobPrev
    ? 'pt-2.5 pb-1'
    : isDeskPrev
    ? 'py-5'
    : 'pt-2.5 pb-1 md:py-4 lg:py-5';

  const iconSizeCls = isMobPrev
    ? 'w-full max-w-[76px] aspect-[5/4] rounded-[10px]'
    : isDeskPrev
    ? 'shop-cat-icon-desk rounded-[14px]'
    : 'w-full max-w-[76px] aspect-[5/4] rounded-[10px] md:max-w-none md:aspect-square md:rounded-[12px] lg:rounded-[14px] shop-cat-icon-responsive';

  const headingCls = isMobPrev
    ? 'text-[17px] mb-1.5'
    : isDeskPrev
    ? 'text-[22px] mb-3.5 text-center'
    : 'text-[17px] mb-1.5 lg:text-[22px] lg:mb-3.5 lg:text-center';

  const labelCls = isMobPrev
    ? 'text-[10.5px] mt-1'
    : isDeskPrev
    ? 'text-[13.5px] mt-2'
    : 'text-[10.5px] mt-1 md:text-[12.5px] md:mt-1.5 lg:text-[13.5px] lg:mt-2';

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
              className={`flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth pb-0.5 no-scrollbar ${trackGapCls} ${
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
                        className={`inline-flex items-center justify-center gap-0.5 font-semibold leading-tight text-center max-w-full text-[#01422E] dark:text-[#EEDCCD] group-hover:underline underline-offset-4 ${labelCls}`}
                        style={{
                          ...(bodyFont ? { fontFamily: bodyFont } : {}),
                          ...(textColor ? { color: textColor } : {}),
                        }}
                      >
                        <span className="truncate">{cat.name}</span>
                        {!isDeskPrev && (
                          <ChevronRight className="w-2.5 h-2.5 shrink-0 opacity-75 md:hidden" aria-hidden="true" />
                        )}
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
                    onClick={(e) => handleCategoryClick(e, cat)}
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
