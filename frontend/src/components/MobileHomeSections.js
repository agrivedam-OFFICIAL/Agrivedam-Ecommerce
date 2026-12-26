"use client";

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Image as ImageIcon } from 'lucide-react';
import ProductCard from './ProductCard';
import {
  heroCropStyle,
  mergeMobileLayout,
  resolveFontStack,
  safeMobileHref,
} from '../lib/mobileLayout';

export default function MobileHomeSections({
  layout: rawLayout,
  heroSlide = null,
  sectionHeadings = {},
  categories = [],
  products = [],
  allCategoryTitle = '',
  selectedCategory = '',
  onSelectCategory = null,
  isPreview = false,
}) {
  const layout = mergeMobileLayout(rawLayout);
  const { theme, visibility, sectionOrder, hero, welcome, categories: catCfg, products: prodCfg } = layout;

  const headingFont = resolveFontStack(theme.headingFont, 'Merriweather');
  const bodyFont = resolveFontStack(theme.bodyFont, 'Source Sans 3');
  const spacingPx = Number(theme.sectionSpacing ?? 18);
  const radiusPx = Number(theme.cardRadius ?? 14);

  // Hero resolution: Admin mobileLayout overrides > Active HeroSlide from /api/hero (zero hardcoded copy/images)
  const heroBgUrl =
    String(hero.mobileImageUrl || '').trim() ||
    String(heroSlide?.mobileMediaUrl || '').trim() ||
    String(heroSlide?.mediaUrl || '').trim();
  const isHeroVideo =
    !hero.mobileImageUrl &&
    ((heroSlide?.mobileMediaUrl && heroSlide?.mobileMediaType === 'video') ||
      (!heroSlide?.mobileMediaUrl && heroSlide?.mediaType === 'video'));
  const heroBadge = String(hero.badge || '').trim() || String(heroSlide?.subheading || '').trim();
  const heroHeading = String(hero.heading || '').trim() || String(heroSlide?.heading || '').trim();
  const heroDesc = String(hero.description || '').trim() || String(heroSlide?.description || '').trim();
  const heroCtaText = String(hero.ctaText || '').trim() || String(heroSlide?.buttonText || '').trim();
  const heroCtaLink = safeMobileHref(String(hero.ctaLink || '').trim() || String(heroSlide?.buttonLink || '').trim());
  const overlayAlpha = Number.isFinite(Number(hero.overlayOpacity)) ? Number(hero.overlayOpacity) : 0.35;

  // Welcome resolution: Admin mobileLayout overrides > OfferSettings homeIntro* (zero hardcoded copy)
  const welcomeSubtitle = String(welcome.subtitle || '').trim() || String(sectionHeadings.homeIntroTag || '').trim();
  const welcomeHeading = String(welcome.heading || '').trim() || String(sectionHeadings.homeIntroTitle || '').trim();
  const welcomeDesc = String(welcome.description || '').trim() || String(sectionHeadings.homeIntroSubtitle || '').trim();

  // Categories resolution: Custom mobile category items > Active /api/categories sorted by order
  const activeMobileCategories =
    Array.isArray(catCfg.customItems) && catCfg.customItems.length > 0
      ? catCfg.customItems
          .filter((c) => c && c.visible !== false)
          .slice()
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
          .map((c, idx) => ({
            id: c.id || c.categoryId || `mcat_${idx}`,
            name: c.name || '',
            imageUrl: c.imageUrl || '',
            link: safeMobileHref(c.link),
          }))
      : (Array.isArray(categories) ? categories : [])
          .filter((c) => c && c.isActive !== false)
          .slice()
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
          .map((c, idx) => ({
            id: String(c._id || c.id || c.name || idx),
            name: c.name || '',
            imageUrl: c.image || '',
            link: '',
          }));

  const categoriesHeading =
    String(catCfg.heading || '').trim() || String(sectionHeadings.categoriesTitle || '').trim();
  const itemsPerRow = Math.min(6, Math.max(3, Number(catCfg.itemsPerRow || 5)));

  // Products resolution: Selected & ordered IDs > Passed catalog list
  const maxProducts = Math.min(24, Math.max(2, Number(prodCfg.maxItems || 6)));
  const productMap = new Map(
    (Array.isArray(products) ? products : []).map((p) => [String(p._id || p.id), p])
  );
  const selectedIds = Array.isArray(prodCfg.selectedProductIds) ? prodCfg.selectedProductIds : [];
  const curatedProducts =
    selectedIds.length > 0
      ? selectedIds.map((id) => productMap.get(String(id))).filter(Boolean)
      : Array.isArray(products)
      ? products
      : [];
  const visibleProducts = curatedProducts.slice(0, maxProducts);

  const isFilteredByCat =
    selectedCategory &&
    selectedCategory.toLowerCase() !== 'all products' &&
    selectedCategory.toLowerCase() !== String(allCategoryTitle || '').toLowerCase();

  const productsHeading = isFilteredByCat
    ? selectedCategory
    : String(prodCfg.heading || '').trim() || String(allCategoryTitle || '').trim();
  const viewAllText = String(prodCfg.viewAllText || '').trim();
  const viewAllHref = safeMobileHref(
    isFilteredByCat
      ? `/products?category=${encodeURIComponent(selectedCategory)}`
      : prodCfg.viewAllLink || '/products'
  );

  const gridColsStyle = {
    gridTemplateColumns: `repeat(${itemsPerRow}, minmax(0, 1fr))`,
  };

  const renderSection = (key) => {
    if (visibility[key] === false) return null;

    if (key === 'hero') {
      const hasAnyHeroText = heroBadge || heroHeading || heroDesc || (heroCtaText && heroCtaLink);
      if (!heroBgUrl && !hasAnyHeroText && !isPreview) return null;

      return (
        <section
          key="mobile-hero"
          className="relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center text-center"
          style={{ backgroundColor: theme.accentColor || '#01422E' }}
        >
          {heroBgUrl ? (
            isHeroVideo ? (
              <video
                src={heroBgUrl}
                autoPlay
                loop
                muted
                playsInline
                style={heroCropStyle(hero.cropConfig)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <img
                src={heroBgUrl}
                alt={hero.imageAlt || heroHeading || ''}
                style={heroCropStyle(hero.cropConfig)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )
          ) : isPreview ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/30 gap-1 pointer-events-none">
              <ImageIcon className="w-8 h-8" strokeWidth={1.5} />
              <span className="text-[10px] font-medium">1080 × 810 px</span>
            </div>
          ) : null}

          {/* Subtle contrast overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(180deg, rgba(1,45,32,${overlayAlpha}) 0%, rgba(1,45,32,${Math.min(
                0.85,
                overlayAlpha + 0.15
              )}) 55%, rgba(0,0,0,${Math.min(0.75, overlayAlpha + 0.25)}) 100%)`,
            }}
          />

          <div className="relative z-10 px-5 py-6 max-w-sm mx-auto flex flex-col items-center space-y-2.5">
            {heroBadge && (
              <span
                className="inline-block px-3.5 py-1 rounded-full text-[9.5px] font-bold uppercase tracking-[0.14em] shadow-sm"
                style={{ backgroundColor: theme.ctaBg || '#ECAC10', color: theme.ctaText || '#01422E' }}
              >
                {heroBadge}
              </span>
            )}

            {heroHeading && (
              <h1
                className="font-bold text-[1.6rem] leading-[1.18] tracking-tight text-white drop-shadow-md"
                style={{ fontFamily: headingFont }}
              >
                {heroHeading}
              </h1>
            )}

            {heroDesc && (
              <p
                className="text-[12.5px] leading-snug text-white/90 drop-shadow-sm max-w-[290px]"
                style={{ fontFamily: bodyFont }}
              >
                {heroDesc}
              </p>
            )}

            {heroCtaText && heroCtaLink && (
              <div className="pt-1">
                {isPreview ? (
                  <span
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold shadow-lg"
                    style={{ backgroundColor: theme.ctaBg || '#ECAC10', color: theme.ctaText || '#01422E' }}
                  >
                    <span>{heroCtaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <Link
                    href={heroCtaLink}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold shadow-lg active:scale-[0.98] transition"
                    style={{ backgroundColor: theme.ctaBg || '#ECAC10', color: theme.ctaText || '#01422E' }}
                  >
                    <span>{heroCtaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (key === 'welcome') {
      if (!welcomeSubtitle && !welcomeHeading && !welcomeDesc && !isPreview) return null;
      return (
        <section
          key="mobile-welcome"
          className="px-4 text-center"
          style={{ paddingTop: `${Math.max(8, spacingPx)}px`, paddingBottom: `${Math.max(4, Math.round(spacingPx * 0.5))}px` }}
        >
          <div className="max-w-sm mx-auto space-y-2">
            {welcomeSubtitle && (
              <span
                className="inline-block px-3 py-1 rounded-full text-[9.5px] font-bold uppercase tracking-[0.14em]"
                style={{
                  backgroundColor: welcome.badgeBg || '#EEDCCD',
                  color: theme.headingColor || '#01422E',
                }}
              >
                {welcomeSubtitle}
              </span>
            )}
            {welcomeHeading && (
              <h2
                className="font-bold text-[1.2rem] leading-snug tracking-tight"
                style={{ fontFamily: headingFont, color: theme.headingColor || '#01422E' }}
              >
                {welcomeHeading}
              </h2>
            )}
            {welcomeDesc && (
              <p
                className="text-xs leading-relaxed"
                style={{ fontFamily: bodyFont, color: theme.bodyColor || '#374151' }}
              >
                {welcomeDesc}
              </p>
            )}
            {!welcomeSubtitle && !welcomeHeading && !welcomeDesc && isPreview && (
              <div className="py-3 border border-dashed border-stone-300 rounded-xl text-[10px] text-stone-400">
                Welcome Section
              </div>
            )}
          </div>
        </section>
      );
    }

    if (key === 'categories') {
      if (activeMobileCategories.length === 0 && !isPreview) return null;
      return (
        <section
          key="mobile-categories"
          className="px-3.5"
          style={{ paddingTop: `${Math.max(8, Math.round(spacingPx * 0.75))}px`, paddingBottom: `${Math.max(4, Math.round(spacingPx * 0.5))}px` }}
        >
          {categoriesHeading && (
            <h2
              className="font-bold text-[1.05rem] leading-tight mb-3"
              style={{ fontFamily: headingFont, color: theme.headingColor || '#01422E' }}
            >
              {categoriesHeading}
            </h2>
          )}

          {activeMobileCategories.length === 0 ? (
            <div className="py-4 border border-dashed border-stone-300 rounded-xl text-center text-[10px] text-stone-400">
              Shop by Category ({itemsPerRow} per row)
            </div>
          ) : (
            <div className="grid gap-x-2 gap-y-3" style={gridColsStyle}>
              {activeMobileCategories.map((cat) => {
                const isSelected =
                  !cat.link &&
                  selectedCategory &&
                  cat.name &&
                  selectedCategory.toLowerCase() === cat.name.toLowerCase();

                const inner = (
                  <>
                    <div
                      className={`w-full aspect-square rounded-full overflow-hidden flex items-center justify-center border transition ${
                        isSelected ? 'ring-2 ring-offset-1' : ''
                      }`}
                      style={{
                        backgroundColor: theme.surfaceBg || '#FFFFFF',
                        borderColor: isSelected ? theme.accentColor || '#01422E' : 'rgba(1,66,46,0.14)',
                        ['--tw-ring-color']: theme.accentColor || '#01422E',
                      }}
                    >
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name || ''}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-stone-300" strokeWidth={1.5} />
                      )}
                    </div>
                    {cat.name && (
                      <span
                        className="mt-1.5 text-[10.5px] font-semibold leading-tight text-center line-clamp-1 w-full"
                        style={{
                          fontFamily: bodyFont,
                          color: isSelected ? theme.accentColor || '#01422E' : theme.bodyColor || '#1F2937',
                        }}
                      >
                        {cat.name}
                      </span>
                    )}
                  </>
                );

                if (cat.link && !isPreview) {
                  return (
                    <Link
                      key={cat.id}
                      href={cat.link}
                      className="flex flex-col items-center text-center focus:outline-none"
                    >
                      {inner}
                    </Link>
                  );
                }

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      if (!isPreview && onSelectCategory && cat.name) {
                        onSelectCategory(isSelected ? 'All Products' : cat.name);
                      }
                    }}
                    className="flex flex-col items-center text-center cursor-pointer focus:outline-none"
                  >
                    {inner}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    if (key === 'products') {
      if (visibleProducts.length === 0 && !isPreview) return null;
      return (
        <section
          key="mobile-products"
          className="px-3.5"
          style={{ paddingTop: `${Math.max(8, Math.round(spacingPx * 0.75))}px`, paddingBottom: `${Math.max(12, spacingPx)}px` }}
        >
          {(productsHeading || (viewAllText && viewAllHref)) && (
            <div className="flex items-center justify-between gap-2 mb-3">
              {productsHeading ? (
                <h2
                  className="font-bold text-[1.05rem] leading-tight truncate"
                  style={{ fontFamily: headingFont, color: theme.headingColor || '#01422E' }}
                >
                  {productsHeading}
                </h2>
              ) : (
                <span />
              )}

              {viewAllText && viewAllHref &&
                (isPreview ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-bold flex-shrink-0"
                    style={{ color: theme.accentColor || '#01422E' }}
                  >
                    <span>{viewAllText}</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                ) : (
                  <Link
                    href={viewAllHref}
                    className="inline-flex items-center gap-1 text-[11px] font-bold flex-shrink-0"
                    style={{ color: theme.accentColor || '#01422E' }}
                  >
                    <span>{viewAllText}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                ))}
            </div>
          )}

          {visibleProducts.length === 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {[0, 1].map((slot) => (
                <div
                  key={slot}
                  className="aspect-square border border-dashed border-stone-300 flex items-center justify-center text-stone-300"
                  style={{ borderRadius: `${radiusPx}px` }}
                >
                  <ImageIcon className="w-6 h-6" strokeWidth={1.5} />
                </div>
              ))}
            </div>
          ) : isPreview ? (
            <div className="grid grid-cols-2 gap-3">
              {visibleProducts.slice(0, 4).map((prod) => {
                const imgUrl = prod.primaryImage?.url || prod.images?.[0] || prod.image || '';
                return (
                  <div
                    key={prod._id || prod.id}
                    className="overflow-hidden border border-[#dfcbba]/70 flex flex-col"
                    style={{
                      backgroundColor: theme.surfaceBg || '#FFFFFF',
                      borderRadius: `${radiusPx}px`,
                    }}
                  >
                    <div className="aspect-square bg-[#ece8e0] overflow-hidden flex items-center justify-center">
                      {imgUrl ? (
                        <img src={imgUrl} alt={prod.name || ''} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-stone-400" />
                      )}
                    </div>
                    <div className="p-2 space-y-0.5">
                      <p
                        className="text-[11px] font-bold line-clamp-1"
                        style={{ fontFamily: headingFont, color: theme.headingColor || '#01422E' }}
                      >
                        {prod.name}
                      </p>
                      <p
                        className="text-[11px] font-bold"
                        style={{ fontFamily: bodyFont, color: theme.accentColor || '#01422E' }}
                      >
                        ₹{prod.price}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className="grid grid-cols-2 gap-3 mobile-products-grid"
              style={{ ['--mobile-card-radius']: `${radiusPx}px` }}
            >
              {visibleProducts.map((product) => (
                <div key={`mprod-${product._id || product.id}`} className="flex">
                  <ProductCard product={product} />
                </div>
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
      className="w-full"
      style={{
        backgroundColor: theme.pageBg || '#FDFBF9',
        fontFamily: bodyFont,
      }}
    >
      {sectionOrder.map((key) => renderSection(key))}
    </div>
  );
}
