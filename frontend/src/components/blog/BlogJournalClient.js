"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, X, Clock, BookOpen, Video, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { normalizeBlogLayout } from '../../lib/blogLayout';

function normalizeSlug(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatDate(d) {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function isPublishedBlog(blog) {
  if (!blog) return false;
  if (blog.status === 'draft' || blog.status === 'unpublished') return false;
  if (blog.status === 'scheduled' && blog.scheduledAt && new Date(blog.scheduledAt) > new Date()) return false;
  return blog.isPublished !== false;
}

function blogMatchesCategory(blog, slug) {
  const target = normalizeSlug(slug);
  if (!target || target === 'all-posts' || target === 'all-products' || target === 'all') return true;
  const contentList = Array.isArray(blog.contentCategories)
    ? blog.contentCategories.map(normalizeSlug)
    : [];
  const productList = Array.isArray(blog.productCategories)
    ? blog.productCategories.map(normalizeSlug)
    : [];
  const sectionList = Array.isArray(blog.sectionKeys)
    ? blog.sectionKeys.map(normalizeSlug)
    : [];
  const legacy = normalizeSlug(blog.category || '');
  return (
    contentList.includes(target) ||
    productList.includes(target) ||
    sectionList.includes(target) ||
    (legacy && legacy === target)
  );
}

function isVideoUrl(url) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(url || '').trim());
}

function getDeviceVisibilityClass(section) {
  const showM = section.showOnMobile !== false;
  const showT = section.showOnTablet !== false;
  const showD = section.showOnDesktop !== false;
  if (showM && showT && showD) return '';
  if (!showM && !showT && !showD) return 'hidden';
  return `${showM ? 'block' : 'hidden'} ${showT ? 'sm:block' : 'sm:hidden'} ${showD ? 'lg:block' : 'lg:hidden'}`;
}

function isVisibleOnDevice(section, device) {
  if (device === 'mobile') return section.showOnMobile !== false;
  if (device === 'tablet') return section.showOnTablet !== false;
  return section.showOnDesktop !== false;
}

function applyCardOverride(blog, section) {
  if (!blog || !section || !section.cardOverrides || typeof section.cardOverrides !== 'object') {
    return blog;
  }
  const bid = String(blog._id || blog.id || '');
  const ov = bid ? section.cardOverrides[bid] : null;
  if (!ov || typeof ov !== 'object') return blog;

  const hasImgOverride = ov.imageUrl !== undefined;
  const nextMediaUrl = hasImgOverride ? String(ov.imageUrl || '') : blog.mediaUrl;
  const nextMediaType = hasImgOverride
    ? (isVideoUrl(nextMediaUrl) ? 'video' : 'image')
    : blog.mediaType;

  return {
    ...blog,
    mediaUrl: nextMediaUrl,
    mediaType: nextMediaType,
    mobileMediaUrl: hasImgOverride ? '' : blog.mobileMediaUrl,
    imageAlt: ov.imageAlt !== undefined ? String(ov.imageAlt) : blog.imageAlt,
    title: ov.title !== undefined && String(ov.title).trim() !== '' ? String(ov.title) : blog.title,
    excerpt: ov.excerpt !== undefined ? String(ov.excerpt) : blog.excerpt,
    _customLink: ov.link !== undefined && String(ov.link).trim() !== '' ? String(ov.link).trim() : '',
    _myth: ov.myth !== undefined ? String(ov.myth).trim() : '',
    _fact: ov.fact !== undefined ? String(ov.fact).trim() : '',
  };
}

function BlogCardMedia({ blog, className = '', priority = false, aspectStyle = {} }) {
  const deskUrl = String(blog.mediaUrl || '').trim();
  const mobUrl = String(blog.mobileMediaUrl || '').trim();
  const isVideo = blog.mediaType === 'video' || isVideoUrl(deskUrl);

  if (!deskUrl && !mobUrl) {
    return (
      <div
        className={`w-full h-full bg-[#01422E]/8 dark:bg-white/5 flex items-center justify-center ${className}`}
        style={aspectStyle}
      >
        <BookOpen className="w-7 h-7 text-[#01422E]/25 dark:text-[#EEDCCD]/25" />
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`} style={aspectStyle}>
        <video
          src={deskUrl || mobUrl}
          preload="metadata"
          muted
          playsInline
          className="w-full h-full object-cover"
        />
        <span className="absolute inset-0 bg-black/20 flex items-center justify-center pointer-events-none">
          <span className="w-9 h-9 rounded-full bg-white/90 text-[#01422E] flex items-center justify-center shadow">
            <Video className="w-4 h-4" />
          </span>
        </span>
      </div>
    );
  }

  return (
    <picture className={`block w-full h-full overflow-hidden ${className}`} style={aspectStyle}>
      {mobUrl && <source media="(max-width: 639px)" srcSet={mobUrl} />}
      <img
        src={deskUrl || mobUrl}
        alt={blog.imageAlt || blog.title || ''}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
    </picture>
  );
}

function ArticleCard({ blog, devCfg, isDark, isPreview, cardBg, textColor, sectionKey = '' }) {
  const href = blog._customLink || `/blogs/${encodeURIComponent(blog.slug || blog._id || blog.id)}`;
  const isMythCard = sectionKey === 'myths' && (blog._myth || blog._fact);
  const layout = devCfg?.layout || 'grid3';
  const imagePos = devCfg?.imagePosition || (layout === 'image-right' ? 'right' : layout === 'image-left' || layout === 'horizontal' ? 'left' : 'top');
  const ratio = devCfg?.imageRatio || '16/10';
  const radius = Number.isFinite(Number(devCfg?.cardRadius)) ? Number(devCfg.cardRadius) : 16;
  const isSideBySide =
    layout === 'horizontal' ||
    layout === 'image-left' ||
    layout === 'image-right' ||
    (layout === 'full-editorial' && (imagePos === 'left' || imagePos === 'right'));
  const reverse = layout === 'image-right' || (isSideBySide && imagePos === 'right');

  const Wrapper = isPreview ? 'div' : Link;
  const wrapProps = isPreview ? {} : { href };

  const containerStyle = {
    borderRadius: `${radius}px`,
    backgroundColor: cardBg || (isDark ? '#EEDCCD' : undefined),
    color: textColor || (isDark ? '#01422E' : undefined),
    ...(Number(devCfg?.minHeight) > 0 && isSideBySide ? { minHeight: `${Number(devCfg.minHeight)}px` } : {}),
  };

  if (isSideBySide) {
    return (
      <article
        style={containerStyle}
        className={`group overflow-hidden border grid grid-cols-1 sm:grid-cols-12 items-stretch transition hover:shadow-md ${
          isDark
            ? 'border-transparent'
            : 'bg-white/85 dark:bg-[#132019] border-[#01422E]/20 dark:border-white/10'
        }`}
      >
        <Wrapper
          {...wrapProps}
          className={`block sm:col-span-5 overflow-hidden ${reverse ? 'sm:order-2' : 'sm:order-1'}`}
        >
          <BlogCardMedia blog={blog} aspectStyle={{ aspectRatio: ratio }} />
        </Wrapper>
        <Wrapper
          {...wrapProps}
          className={`sm:col-span-7 p-4 sm:p-6 flex items-center justify-between gap-4 ${reverse ? 'sm:order-1' : 'sm:order-2'}`}
        >
          <div className="space-y-1.5 min-w-0">
            <h3 className="font-heading font-bold text-base sm:text-lg leading-snug line-clamp-2">
              {blog.title}
            </h3>
            {isMythCard ? (
              <div className="space-y-1 pt-0.5 text-xs sm:text-sm leading-snug">
                {blog._myth && (
                  <p className="line-clamp-2">
                    <span className="font-bold text-rose-700 mr-1">Myth:</span>
                    <span className="opacity-85">{blog._myth}</span>
                  </p>
                )}
                {blog._fact && (
                  <p className="line-clamp-2">
                    <span className="font-bold text-emerald-700 mr-1">Fact:</span>
                    <span className="opacity-90">{blog._fact}</span>
                  </p>
                )}
              </div>
            ) : (
              blog.excerpt && (
                <p className="text-xs sm:text-sm opacity-80 line-clamp-2 leading-relaxed">
                  {blog.excerpt}
                </p>
              )
            )}
            <div className="flex items-center gap-2 text-[11px] opacity-65 pt-0.5">
              <span>{blog.readTime || '3 min read'}</span>
              <span>•</span>
              <span>{formatDate(blog.publishDate || blog.createdAt)}</span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
        </Wrapper>
      </article>
    );
  }

  return (
    <article
      style={containerStyle}
      className={`group overflow-hidden border flex flex-col hover:shadow-md transition ${
        isDark
          ? 'border-transparent'
          : 'bg-white/85 dark:bg-[#132019] border-[#01422E]/20 dark:border-white/10'
      }`}
    >
      <Wrapper {...wrapProps} className="block w-full overflow-hidden">
        <BlogCardMedia blog={blog} aspectStyle={{ aspectRatio: ratio }} />
      </Wrapper>
      <Wrapper {...wrapProps} className="p-3 sm:p-4 flex-1 flex items-center justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <h3 className="font-heading font-bold text-xs sm:text-sm lg:text-base leading-snug line-clamp-2">
            {blog.title}
          </h3>
          {isMythCard ? (
            <div className="space-y-0.5 text-[11px] sm:text-xs leading-snug">
              {blog._myth && (
                <p className="line-clamp-2">
                  <span className="font-bold text-rose-700 mr-1">Myth:</span>
                  <span className="opacity-85">{blog._myth}</span>
                </p>
              )}
              {blog._fact && (
                <p className="line-clamp-2">
                  <span className="font-bold text-emerald-700 mr-1">Fact:</span>
                  <span className="opacity-90">{blog._fact}</span>
                </p>
              )}
            </div>
          ) : (
            layout === 'full-editorial' && blog.excerpt && (
              <p className="text-xs sm:text-sm opacity-80 line-clamp-2 leading-relaxed">
                {blog.excerpt}
              </p>
            )
          )}
        </div>
        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
      </Wrapper>
    </article>
  );
}

export default function BlogJournalClient({
  initialBlogs = [],
  initialConfig = null,
  initialLayout = null,
  isPreview = false,
  previewDevice = 'desktop', // 'desktop' | 'tablet' | 'mobile'
}) {
  const publishedBlogs = useMemo(
    () => (Array.isArray(initialBlogs) ? initialBlogs.filter(isPublishedBlog) : []),
    [initialBlogs]
  );

  const config = initialConfig || {};
  const hero = config.hero || {};
  const farmBanner = config.farmBanner || {};
  const allCategories = Array.isArray(config.categories) ? config.categories : [];
  const featuredIds = Array.isArray(config.featuredBlogIds) ? config.featuredBlogIds.map(String) : [];
  const layout = useMemo(() => normalizeBlogLayout(initialLayout), [initialLayout]);

  const contentCategories = useMemo(
    () =>
      allCategories
        .filter((c) => c && c.type !== 'product' && c.visible !== false)
        .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [allCategories]
  );

  const productCategories = useMemo(
    () =>
      allCategories
        .filter((c) => c && c.type === 'product' && c.visible !== false)
        .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [allCategories]
  );

  const [selectedContentCat, setSelectedContentCat] = useState('all-posts');
  const [selectedProductCat, setSelectedProductCat] = useState('all-products');
  const [searchQuery, setSearchQuery] = useState('');

  // Newsletter state
  const [newsEmail, setNewsEmail] = useState('');
  const [newsStatus, setNewsStatus] = useState({ text: '', type: '' });
  const [newsBusy, setNewsBusy] = useState(false);

  const activeDevice = isPreview ? previewDevice : 'desktop';
  const getDevCfg = (sec) => {
    if (isPreview) return sec[previewDevice] || sec.desktop || {};
    return sec.desktop || {};
  };

  const isFiltered =
    !isPreview &&
    ((selectedContentCat && selectedContentCat !== 'all-posts') ||
      (selectedProductCat && selectedProductCat !== 'all-products') ||
      searchQuery.trim().length > 0);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedBlogs.filter((b) => {
      if (selectedContentCat && selectedContentCat !== 'all-posts' && !blogMatchesCategory(b, selectedContentCat)) {
        return false;
      }
      if (selectedProductCat && selectedProductCat !== 'all-products' && !blogMatchesCategory(b, selectedProductCat)) {
        return false;
      }
      if (q) {
        const hay = `${b.title || ''} ${b.headingLine || ''} ${b.excerpt || ''} ${b.description || ''} ${(b.contentCategories || []).join(' ')} ${(b.productCategories || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publishedBlogs, selectedContentCat, selectedProductCat, searchQuery]);

  const featuredBlogs = useMemo(() => {
    if (featuredIds.length > 0) {
      const byId = new Map(publishedBlogs.map((b) => [String(b._id || b.id), b]));
      const ordered = featuredIds.map((id) => byId.get(id)).filter(Boolean);
      if (ordered.length > 0) return ordered;
    }
    return publishedBlogs.filter((b) => Boolean(b.isFeatured));
  }, [publishedBlogs, featuredIds]);

  const resolveSectionBlogs = (section) => {
    const max = Math.max(1, Number(section.maxItems) || 3);
    if (section.sourceMode === 'manual' && Array.isArray(section.manualBlogIds) && section.manualBlogIds.length > 0) {
      const byId = new Map(publishedBlogs.map((b) => [String(b._id || b.id), b]));
      return section.manualBlogIds.map((id) => byId.get(String(id))).filter(Boolean).slice(0, max);
    }
    const secKey = normalizeSlug(section.key);
    const catSlug = normalizeSlug(section.categorySlug);

    if (secKey === 'latest' && !catSlug) {
      const base = featuredBlogs.length > 0
        ? [...featuredBlogs, ...publishedBlogs.filter((b) => !featuredBlogs.includes(b))]
        : publishedBlogs;
      return base.slice(0, max);
    }
    const explicit = publishedBlogs.filter((b) =>
      Array.isArray(b.sectionKeys) && b.sectionKeys.map(normalizeSlug).includes(secKey)
    );
    const byCat = catSlug ? publishedBlogs.filter((b) => blogMatchesCategory(b, catSlug)) : [];
    const seen = new Set();
    const merged = [];
    for (const b of [...explicit, ...byCat]) {
      const k = String(b._id || b.slug);
      if (!seen.has(k)) {
        seen.add(k);
        merged.push(b);
      }
    }
    return merged.slice(0, max);
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (isPreview) return;
    if (!newsEmail.trim()) return;
    setNewsBusy(true);
    setNewsStatus({ text: '', type: '' });
    try {
      const res = await api.subscribeNewsletter(newsEmail.trim());
      if (res?.success) {
        setNewsEmail('');
        setNewsStatus({ text: res.message || 'Subscribed successfully!', type: 'success' });
      } else {
        setNewsStatus({ text: res?.message || 'Subscription failed.', type: 'error' });
      }
    } catch {
      setNewsStatus({ text: 'Unable to subscribe right now.', type: 'error' });
    } finally {
      setNewsBusy(false);
    }
  };

  const clearFilters = () => {
    setSelectedContentCat('all-posts');
    setSelectedProductCat('all-products');
    setSearchQuery('');
  };

  const hasHeroData = Boolean(
    hero.heading || hero.description || hero.desktopImageUrl || hero.mobileImageUrl
  );
  const heroVisible = layout.sections.some(
    (s) =>
      s.kind === 'hero' &&
      s.visible !== false &&
      (isPreview
        ? isVisibleOnDevice(s, activeDevice)
        : s.showOnDesktop !== false || s.showOnTablet !== false || s.showOnMobile !== false)
  );

  return (
    <div className="min-h-screen bg-[#EEDCCD] dark:bg-[#0C1410] text-[#01422E] dark:text-[#EEDCCD] font-sans transition-colors">
      {/* Fallback H1 when Hero Banner has no heading configured yet */}
      {(!heroVisible || !hasHeroData || !hero.heading) && (
        <h1 className="sr-only">Blog</h1>
      )}

      {layout.sections
        .filter((s) => s.visible !== false)
        .filter((s) => (isPreview ? isVisibleOnDevice(s, activeDevice) : true))
        .map((section) => {
          const visCls = isPreview ? '' : getDeviceVisibilityClass(section);
          if (!isPreview && visCls === 'hidden' && !(section.kind === 'search_nav' && isFiltered)) {
            return null;
          }
          const dev = getDevCfg(section);
          const isDark = section.theme === 'dark';
          const isFullWidth = section.containerWidth === 'full' || isDark;
          const sectionStyle = {
            ...(section.bgColor ? { backgroundColor: section.bgColor } : {}),
            ...(section.textColor ? { color: section.textColor } : {}),
            paddingTop: `${Number(dev.padTop ?? 0)}px`,
            paddingBottom: `${Number(dev.padBottom ?? 0)}px`,
          };
          const headingStyle = section.headingColor ? { color: section.headingColor } : undefined;
          const innerCls = isFullWidth
            ? 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8'
            : 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8';

          // 1. HERO BANNER
          if (section.kind === 'hero') {
            if (!hasHeroData && !isPreview) return null;
            const isStacked = (isPreview && activeDevice === 'mobile') || dev.layout === 'full-editorial' || dev.imagePosition === 'top';
            const heroReverse = dev.imagePosition === 'left';
            const heroMediaUrl = activeDevice === 'mobile'
              ? (hero.mobileImageUrl || hero.desktopImageUrl)
              : (hero.desktopImageUrl || hero.mobileImageUrl);
            const heroIsVideo = isVideoUrl(heroMediaUrl);
            return (
              <section
                key={section.id}
                style={sectionStyle}
                className={`w-full border-b border-[#01422E]/10 dark:border-white/10 ${visCls}`}
              >
                <div className={`max-w-[1440px] mx-auto grid ${isStacked ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} items-center`}>
                  <div className={`px-5 sm:px-8 lg:px-14 py-8 md:py-12 space-y-3 ${isStacked ? 'order-2' : heroReverse ? 'md:order-2 order-2' : 'md:order-1 order-2'}`}>
                    {hero.badge && (
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-75">
                        {hero.badge}
                      </p>
                    )}
                    {hero.heading ? (
                      <h1
                        style={headingStyle}
                        className="font-heading font-bold text-2xl sm:text-4xl lg:text-5xl leading-[1.15] tracking-tight"
                      >
                        {hero.heading}
                      </h1>
                    ) : isPreview ? (
                      <h1 className="font-heading font-bold text-2xl opacity-40">
                        {section.title || 'Hero Banner'} (upload in Content &amp; Images)
                      </h1>
                    ) : null}
                    {hero.description && (
                      <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-lg">
                        {hero.description}
                      </p>
                    )}
                    <div className="w-12 h-[2px] bg-[#01422E] dark:bg-[#EEDCCD]" />
                    {hero.ctaText && hero.ctaLink && (
                      <div className="pt-1">
                        {isPreview ? (
                          <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#01422E] text-[#EEDCCD] font-semibold text-xs">
                            {hero.ctaText} <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <Link
                            href={hero.ctaLink}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#01422E] text-[#EEDCCD] dark:bg-[#EEDCCD] dark:text-[#01422E] font-semibold text-sm hover:opacity-90 transition"
                          >
                            <span>{hero.ctaText}</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  <div
                    className={`relative w-full overflow-hidden bg-[#01422E]/8 ${isStacked ? 'order-1 aspect-[16/10]' : heroReverse ? 'md:order-1 order-1 aspect-[16/10] md:aspect-auto' : 'md:order-2 order-1 aspect-[16/10] md:aspect-auto'}`}
                    style={Number(dev.minHeight) > 0 && !isStacked ? { minHeight: `${Number(dev.minHeight)}px` } : undefined}
                  >
                    {heroMediaUrl ? (
                      heroIsVideo ? (
                        <video
                          src={heroMediaUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover block"
                        />
                      ) : (
                        <picture className="block w-full h-full">
                          {hero.mobileImageUrl && (
                            <source media="(max-width: 767px)" srcSet={hero.mobileImageUrl} />
                          )}
                          <img
                            src={heroMediaUrl}
                            alt={hero.imageAlt || hero.heading || ''}
                            fetchPriority="high"
                            loading="eager"
                            className="w-full h-full object-cover block"
                          />
                        </picture>
                      )
                    ) : isPreview ? (
                      <div className="w-full h-full min-h-[160px] flex items-center justify-center text-xs opacity-45 border border-dashed border-[#01422E]/25">
                        Hero image slot
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>
            );
          }

          // 2. SEARCH & CATEGORY NAVIGATION
          if (section.kind === 'search_nav') {
            const showSearch = section.showSearch !== false;
            const searchPlaceholder = section.searchPlaceholder || 'Search articles, topics, or ingredients...';
            const allowedSlugs = Array.isArray(section.selectedCategorySlugs)
              ? section.selectedCategorySlugs.map(normalizeSlug).filter(Boolean)
              : [];
            const visibleContentCats = allowedSlugs.length > 0
              ? contentCategories.filter((c) => allowedSlugs.includes(normalizeSlug(c.slug)))
              : contentCategories;
            const visibleProductCats = allowedSlugs.length > 0
              ? productCategories.filter((c) => allowedSlugs.includes(normalizeSlug(c.slug)))
              : productCategories;

            return (
              <section key={section.id} style={sectionStyle} className={`${innerCls} ${isFiltered ? '' : visCls}`}>
                <div className={`space-y-3.5 ${isFiltered ? visCls : ''}`}>
                  {showSearch && (
                    <div className="max-w-xl mx-auto relative">
                      <Search className="w-4 h-4 opacity-55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        disabled={isPreview}
                        placeholder={searchPlaceholder}
                        aria-label="Search blog articles"
                        className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white/85 dark:bg-[#132019] border border-[#01422E]/25 dark:border-white/15 text-sm text-[#01422E] dark:text-[#EEDCCD] focus:outline-none focus:ring-2 focus:ring-[#01422E]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}

                  {visibleContentCats.length > 0 && (
                    <nav
                      aria-label="Blog content categories"
                      className={`flex items-center gap-2 py-1 ${
                        activeDevice === 'mobile' || dev.horizontalScroll
                          ? 'overflow-x-auto no-scrollbar justify-start'
                          : 'md:justify-center overflow-x-auto no-scrollbar flex-wrap'
                      }`}
                    >
                      {visibleContentCats.map((cat) => {
                        const active = selectedContentCat === cat.slug;
                        return (
                          <button
                            key={cat.id || cat.slug}
                            type="button"
                            onClick={() => !isPreview && setSelectedContentCat(cat.slug)}
                            className={`shrink-0 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer border ${
                              active
                                ? 'bg-[#01422E] text-[#EEDCCD] border-[#01422E] dark:bg-[#EEDCCD] dark:text-[#01422E]'
                                : 'bg-transparent text-[#01422E] dark:text-[#EEDCCD] border-[#01422E]/20 dark:border-white/15 hover:border-[#01422E]'
                            }`}
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </nav>
                  )}

                  {visibleProductCats.length > 0 && (
                    <nav
                      aria-label="Blog product categories"
                      className={`flex items-center gap-1.5 pb-1 ${
                        activeDevice === 'mobile' || dev.horizontalScroll
                          ? 'overflow-x-auto no-scrollbar justify-start'
                          : 'md:justify-center overflow-x-auto no-scrollbar flex-wrap'
                      }`}
                    >
                      {visibleProductCats.map((cat) => {
                        const active = selectedProductCat === cat.slug;
                        return (
                          <button
                            key={cat.id || cat.slug}
                            type="button"
                            onClick={() => !isPreview && setSelectedProductCat(cat.slug)}
                            className={`shrink-0 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold transition cursor-pointer border ${
                              active
                                ? 'bg-[#01422E]/15 text-[#01422E] border-[#01422E] dark:bg-[#EEDCCD]/20 dark:text-[#EEDCCD]'
                                : 'bg-white/50 dark:bg-white/5 opacity-85 border-[#01422E]/15 dark:border-white/10'
                            }`}
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </nav>
                  )}
                </div>

                {/* Active Filter Results (live mode only) */}
                {isFiltered && (
                  <div className="pt-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#01422E]/15 dark:border-white/10 pb-3">
                      <h2 className="font-heading font-bold text-xl">
                        Showing {filteredBlogs.length} {filteredBlogs.length === 1 ? 'article' : 'articles'}
                      </h2>
                      <button type="button" onClick={clearFilters} className="text-xs font-bold underline cursor-pointer">
                        Reset filters
                      </button>
                    </div>
                    {filteredBlogs.length === 0 ? (
                      <div className="rounded-2xl bg-white/75 dark:bg-[#132019] border border-[#01422E]/15 p-8 text-center">
                        <p className="text-sm font-semibold">No articles match your current filter.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
                        {filteredBlogs.map((blog) => (
                          <ArticleCard key={blog._id || blog.slug} blog={blog} devCfg={{ layout: 'grid3', imageRatio: '16/10', cardRadius: 16 }} isDark={false} isPreview={false} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          }

          // When filtering live, skip individual editorial sections below Search & Nav
          if (isFiltered) return null;

          // 3. FARM TO KITCHEN BANNER
          if (section.kind === 'farm_banner') {
            const hasFarmData = Boolean(
              farmBanner.heading || farmBanner.description || farmBanner.desktopImageUrl || farmBanner.mobileImageUrl
            );
            if (!hasFarmData && !isPreview) return null;
            const isStacked = (isPreview && activeDevice === 'mobile') || dev.layout === 'full-editorial' || dev.imagePosition === 'top';
            const reverse = dev.imagePosition === 'right';
            const farmMediaUrl = activeDevice === 'mobile'
              ? (farmBanner.mobileImageUrl || farmBanner.desktopImageUrl)
              : (farmBanner.desktopImageUrl || farmBanner.mobileImageUrl);
            const farmIsVideo = isVideoUrl(farmMediaUrl);
            return (
              <section key={section.id} style={sectionStyle} className={`w-full border-t border-[#01422E]/10 dark:border-white/10 ${visCls}`}>
                <div className={`max-w-[1440px] mx-auto grid ${isStacked ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} items-center`}>
                  <div
                    className={`relative w-full overflow-hidden bg-[#01422E]/8 ${isStacked ? 'order-1 aspect-[16/9]' : reverse ? 'md:order-2' : 'md:order-1'}`}
                    style={Number(dev.minHeight) > 0 && !isStacked ? { minHeight: `${Number(dev.minHeight)}px` } : { aspectRatio: dev.imageRatio || '16/9' }}
                  >
                    {farmMediaUrl ? (
                      farmIsVideo ? (
                        <video
                          src={farmMediaUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover block"
                        />
                      ) : (
                        <img
                          src={farmMediaUrl}
                          alt={farmBanner.imageAlt || farmBanner.heading || ''}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover block"
                        />
                      )
                    ) : isPreview ? (
                      <div className="w-full h-full min-h-[140px] flex items-center justify-center text-xs opacity-45 border border-dashed border-[#01422E]/25">
                        Farm banner image slot
                      </div>
                    ) : null}
                  </div>
                  <div className={`px-6 sm:px-10 lg:px-14 py-8 space-y-3 ${isStacked ? 'order-2' : reverse ? 'md:order-1' : 'md:order-2'}`}>
                    {(section.title || farmBanner.heading) && (
                      <h2 style={headingStyle} className="font-heading font-bold text-2xl sm:text-3xl">
                        {farmBanner.heading || section.title}
                      </h2>
                    )}
                    {(section.subtitle || farmBanner.description) && (
                      <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-lg">
                        {farmBanner.description || section.subtitle}
                      </p>
                    )}
                    {(farmBanner.ctaText || section.viewAllLabel) && farmBanner.ctaLink && (
                      <div className="pt-1">
                        {isPreview ? (
                          <span className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#01422E] text-[#EEDCCD] text-xs font-bold">
                            {farmBanner.ctaText || section.viewAllLabel} <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <Link href={farmBanner.ctaLink} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#01422E] text-[#EEDCCD] dark:bg-[#EEDCCD] dark:text-[#01422E] text-xs font-bold hover:opacity-90 transition">
                            <span>{farmBanner.ctaText || section.viewAllLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          // 4. NEWSLETTER
          if (section.kind === 'newsletter') {
            const isStacked = (isPreview && activeDevice === 'mobile') || dev.layout === 'full-editorial';
            return (
              <section
                key={section.id}
                style={{
                  backgroundColor: section.bgColor || '#01422E',
                  color: section.textColor || '#EEDCCD',
                  paddingTop: `${Number(dev.padTop ?? 28)}px`,
                  paddingBottom: `${Number(dev.padBottom ?? 28)}px`,
                }}
                className={`w-full ${visCls}`}
              >
                <div className={`${innerCls} flex ${isStacked ? 'flex-col items-stretch text-center' : 'flex-col md:flex-row md:items-center justify-between'} gap-5`}>
                  <div className="space-y-1 max-w-lg">
                    <h2 style={headingStyle} className="font-heading font-bold text-xl sm:text-2xl">
                      {section.title || 'Newsletter'}
                    </h2>
                    {section.subtitle && (
                      <p className="text-xs sm:text-sm opacity-85">{section.subtitle}</p>
                    )}
                  </div>
                  <form onSubmit={handleSubscribe} className={`flex ${isStacked ? 'flex-col' : 'flex-col sm:flex-row'} gap-2 w-full md:max-w-md`}>
                    <input
                      type="email"
                      required
                      disabled={isPreview}
                      value={newsEmail}
                      onChange={(e) => setNewsEmail(e.target.value)}
                      placeholder={section.newsletterPlaceholder || 'Enter your email address'}
                      className="flex-1 px-4 py-2.5 rounded-lg bg-white text-[#01422E] text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F5B91E]"
                    />
                    <button
                      type="submit"
                      disabled={isPreview || newsBusy}
                      className="px-5 py-2.5 rounded-lg bg-[#EEDCCD] text-[#01422E] font-bold text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-70 shrink-0"
                    >
                      {newsBusy ? '...' : section.newsletterButtonText || 'Subscribe'}
                    </button>
                  </form>
                </div>
                {newsStatus.text && (
                  <p className={`${innerCls} text-xs font-semibold mt-2 flex items-center gap-1.5 ${newsStatus.type === 'success' ? 'text-emerald-200' : 'text-rose-200'}`}>
                    {newsStatus.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{newsStatus.text}</span>
                  </p>
                )}
              </section>
            );
          }

          // 5. ARTICLES SECTION
          const items = resolveSectionBlogs(section).map((b) => applyCardOverride(b, section));
          if (items.length === 0 && !isPreview) return null;

          const cols = Math.min(4, Math.max(1, Number(dev.columns) || (dev.layout === 'grid3' ? 3 : dev.layout === 'grid2' ? 2 : 1)));
          const gapPx = Number.isFinite(Number(dev.cardGap)) ? Number(dev.cardGap) : 16;
          const useScroll = Boolean(dev.horizontalScroll) || (isPreview && activeDevice === 'mobile' && section.mobile?.horizontalScroll);

          const gridColsCls = isPreview
            ? cols === 1
              ? 'grid-cols-1'
              : cols === 2
              ? 'grid-cols-2'
              : cols === 3
              ? 'grid-cols-3'
              : 'grid-cols-4'
            : cols === 1
            ? 'grid-cols-1'
            : cols === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : cols === 3
            ? 'grid-cols-2 md:grid-cols-3'
            : 'grid-cols-2 md:grid-cols-4';

          return (
            <section
              key={section.id}
              style={{
                ...(section.bgColor ? { backgroundColor: section.bgColor } : isDark ? { backgroundColor: '#01422E' } : {}),
                ...(section.textColor ? { color: section.textColor } : isDark ? { color: '#EEDCCD' } : {}),
                paddingTop: `${Number(dev.padTop ?? 24)}px`,
                paddingBottom: `${Number(dev.padBottom ?? 24)}px`,
              }}
              className={`w-full ${visCls}`}
            >
              <div className={`${isFullWidth ? 'max-w-[1440px]' : 'max-w-[1280px]'} mx-auto px-4 sm:px-6 lg:px-8 space-y-4`}>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 style={headingStyle} className="font-heading font-bold text-xl sm:text-2xl lg:text-3xl tracking-tight">
                      {section.title}
                    </h2>
                    {section.subtitle && (
                      <p className="text-xs sm:text-sm opacity-80 mt-1">{section.subtitle}</p>
                    )}
                  </div>
                  {section.showViewAll && section.categorySlug && (
                    <button
                      type="button"
                      onClick={() => !isPreview && setSelectedContentCat(section.categorySlug)}
                      className="shrink-0 text-xs font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>{section.viewAllLabel || 'View All'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {items.length === 0 ? (
                  <div className={`rounded-2xl border border-dashed p-6 text-center text-xs opacity-65 ${isDark ? 'border-white/30' : 'border-[#01422E]/30'}`}>
                    No published articles assigned to &ldquo;{section.title}&rdquo; yet — assign via Manage Blogs or pick articles manually.
                  </div>
                ) : useScroll ? (
                  <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1" style={{ gap: `${gapPx}px` }}>
                    {items.map((blog) => (
                      <div key={blog._id || blog.slug} className="shrink-0 snap-start w-[66%] sm:w-[46%]">
                        <ArticleCard blog={blog} devCfg={dev} isDark={isDark} isPreview={isPreview} sectionKey={section.key} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`grid ${gridColsCls}`} style={{ gap: `${gapPx}px` }}>
                    {items.map((blog) => (
                      <ArticleCard key={blog._id || blog.slug} blog={blog} devCfg={dev} isDark={isDark} isPreview={isPreview} sectionKey={section.key} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
    </div>
  );
}
