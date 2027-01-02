"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, X, Clock, BookOpen, Video } from 'lucide-react';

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

function BlogCardMedia({ blog, className = '', priority = false }) {
  const deskUrl = String(blog.mediaUrl || '').trim();
  const mobUrl = String(blog.mobileMediaUrl || '').trim();
  const isVideo = blog.mediaType === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(deskUrl);

  if (!deskUrl && !mobUrl) {
    return (
      <div className={`w-full h-full bg-[#01422E]/8 dark:bg-white/5 flex items-center justify-center ${className}`}>
        <BookOpen className="w-7 h-7 text-[#01422E]/25 dark:text-[#EEDCCD]/25" />
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className={`relative w-full h-full ${className}`}>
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
    <picture className={`block w-full h-full ${className}`}>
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

export default function BlogJournalClient({ initialBlogs = [], initialConfig = null }) {
  const config = initialConfig || {};
  const hero = config.hero || {};
  const farmBanner = config.farmBanner || {};
  const allCategories = Array.isArray(config.categories) ? config.categories : [];
  const allSections = Array.isArray(config.sections) ? config.sections : [];
  const featuredIds = Array.isArray(config.featuredBlogIds) ? config.featuredBlogIds.map(String) : [];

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

  const visibleSections = useMemo(
    () =>
      allSections
        .filter((s) => s && s.visible !== false)
        .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [allSections]
  );

  const [selectedContentCat, setSelectedContentCat] = useState('all-posts');
  const [selectedProductCat, setSelectedProductCat] = useState('all-products');
  const [searchQuery, setSearchQuery] = useState('');

  const isFiltered =
    (selectedContentCat && selectedContentCat !== 'all-posts') ||
    (selectedProductCat && selectedProductCat !== 'all-products') ||
    searchQuery.trim().length > 0;

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialBlogs.filter((b) => {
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
  }, [initialBlogs, selectedContentCat, selectedProductCat, searchQuery]);

  const featuredBlogs = useMemo(() => {
    if (featuredIds.length > 0) {
      const byId = new Map(initialBlogs.map((b) => [String(b._id || b.id), b]));
      const ordered = featuredIds.map((id) => byId.get(id)).filter(Boolean);
      if (ordered.length > 0) return ordered;
    }
    return initialBlogs.filter((b) => Boolean(b.isFeatured));
  }, [initialBlogs, featuredIds]);

  const getSectionBlogs = (section) => {
    const max = Math.max(1, Number(section.maxItems) || 3);
    const secKey = normalizeSlug(section.key);
    const catSlug = normalizeSlug(section.categorySlug);

    if (secKey === 'latest' && !catSlug) {
      const base = featuredBlogs.length > 0 ? [...featuredBlogs, ...initialBlogs.filter((b) => !featuredBlogs.includes(b))] : initialBlogs;
      return base.slice(0, max);
    }

    const explicitlyAssigned = initialBlogs.filter((b) =>
      Array.isArray(b.sectionKeys) && b.sectionKeys.map(normalizeSlug).includes(secKey)
    );
    const byCategory = catSlug ? initialBlogs.filter((b) => blogMatchesCategory(b, catSlug)) : [];
    const seen = new Set();
    const merged = [];
    for (const b of [...explicitlyAssigned, ...byCategory]) {
      const k = String(b._id || b.slug);
      if (!seen.has(k)) {
        seen.add(k);
        merged.push(b);
      }
    }
    return merged.slice(0, max);
  };

  const hasHeroContent = Boolean(
    hero.heading || hero.description || hero.desktopImageUrl || hero.mobileImageUrl
  );

  const hasFarmBannerContent =
    farmBanner.visible &&
    Boolean(farmBanner.heading || farmBanner.description || farmBanner.desktopImageUrl || farmBanner.mobileImageUrl);

  const clearFilters = () => {
    setSelectedContentCat('all-posts');
    setSelectedProductCat('all-products');
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen bg-[#EEDCCD] dark:bg-[#0C1410] text-[#01422E] dark:text-[#EEDCCD] font-sans transition-colors">
      {/* 1. HERO BANNER — Desktop 50:50 split, Mobile stacked */}
      {hasHeroContent && (
        <section className="w-full border-b border-[#01422E]/10 dark:border-white/10">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-2 items-center">
            <div className="px-5 sm:px-8 lg:px-14 py-10 md:py-16 space-y-4 order-2 md:order-1">
              {hero.badge && (
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#01422E]/75 dark:text-[#EEDCCD]/75">
                  {hero.badge}
                </p>
              )}
              {hero.heading && (
                <h1 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl leading-[1.15] tracking-tight text-[#01422E] dark:text-[#EEDCCD]">
                  {hero.heading}
                </h1>
              )}
              {hero.description && (
                <p className="text-sm sm:text-base lg:text-lg text-[#01422E]/85 dark:text-[#EEDCCD]/85 leading-relaxed max-w-lg">
                  {hero.description}
                </p>
              )}
              <div className="w-12 h-[2px] bg-[#01422E] dark:bg-[#EEDCCD]" />
              {hero.ctaText && hero.ctaLink && (
                <div className="pt-2">
                  <Link
                    href={hero.ctaLink}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#01422E] text-[#EEDCCD] dark:bg-[#EEDCCD] dark:text-[#01422E] font-semibold text-sm hover:opacity-90 transition"
                  >
                    <span>{hero.ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>

            <div className="relative w-full aspect-[16/10] md:aspect-auto md:min-h-[340px] lg:min-h-[400px] overflow-hidden order-1 md:order-2 bg-[#01422E]/10">
              {hero.desktopImageUrl || hero.mobileImageUrl ? (
                <picture className="block w-full h-full">
                  {hero.mobileImageUrl && (
                    <source media="(max-width: 767px)" srcSet={hero.mobileImageUrl} />
                  )}
                  <img
                    src={hero.desktopImageUrl || hero.mobileImageUrl}
                    alt={hero.imageAlt || hero.heading || ''}
                    fetchPriority="high"
                    loading="eager"
                    className="w-full h-full object-cover block"
                  />
                </picture>
              ) : null}
            </div>
          </div>
        </section>
      )}

      {/* SEO fallback H1 when hero has not yet been populated from admin */}
      {!hasHeroContent && (
        <h1 className="sr-only">Blog</h1>
      )}

      {/* 2. SEARCH BAR & DUAL CATEGORY NAVIGATION */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-4">
        {/* Search */}
        <div className="max-w-xl mx-auto relative">
          <Search className="w-4 h-4 text-[#01422E]/60 dark:text-[#EEDCCD]/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles, topics, or ingredients..."
            aria-label="Search blog articles"
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white/85 dark:bg-[#132019] border border-[#01422E]/25 dark:border-white/15 text-sm text-[#01422E] dark:text-[#EEDCCD] placeholder:text-[#01422E]/50 dark:placeholder:text-[#EEDCCD]/50 focus:outline-none focus:ring-2 focus:ring-[#01422E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#01422E]/60 hover:text-[#01422E] dark:text-[#EEDCCD]/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Content Categories Navigation */}
        {contentCategories.length > 0 && (
          <nav
            aria-label="Blog content categories"
            className="flex items-center md:justify-center gap-2 overflow-x-auto no-scrollbar py-1"
          >
            {contentCategories.map((cat) => {
              const active = selectedContentCat === cat.slug;
              return (
                <button
                  key={cat.id || cat.slug}
                  type="button"
                  onClick={() => setSelectedContentCat(cat.slug)}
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

        {/* Product Categories Navigation */}
        {productCategories.length > 0 && (
          <nav
            aria-label="Blog product categories"
            className="flex items-center md:justify-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
          >
            {productCategories.map((cat) => {
              const active = selectedProductCat === cat.slug;
              return (
                <button
                  key={cat.id || cat.slug}
                  type="button"
                  onClick={() => setSelectedProductCat(cat.slug)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold transition cursor-pointer border ${
                    active
                      ? 'bg-[#01422E]/15 text-[#01422E] border-[#01422E] dark:bg-[#EEDCCD]/20 dark:text-[#EEDCCD] dark:border-[#EEDCCD]'
                      : 'bg-white/50 dark:bg-white/5 text-[#01422E]/80 dark:text-[#EEDCCD]/80 border-[#01422E]/15 dark:border-white/10 hover:border-[#01422E]/50'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </nav>
        )}
      </section>

      {/* 3. FILTERED VIEW OR EDITORIAL SECTIONS */}
      {isFiltered ? (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#01422E]/15 dark:border-white/10 pb-3">
            <h2 className="font-heading font-bold text-xl sm:text-2xl">
              Showing {filteredBlogs.length} {filteredBlogs.length === 1 ? 'article' : 'articles'}
            </h2>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-bold underline cursor-pointer text-[#01422E] dark:text-[#EEDCCD]"
            >
              Reset filters
            </button>
          </div>

          {filteredBlogs.length === 0 ? (
            <div className="rounded-2xl bg-white/70 dark:bg-[#132019] border border-[#01422E]/15 dark:border-white/10 p-10 text-center space-y-3">
              <p className="text-sm font-semibold">No articles match your current search or categories.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-5 py-2 rounded-lg bg-[#01422E] text-[#EEDCCD] text-xs font-bold cursor-pointer"
              >
                View All Articles
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {filteredBlogs.map((blog) => {
                const href = `/blogs/${encodeURIComponent(blog.slug || blog._id || blog.id)}`;
                return (
                  <article
                    key={blog._id || blog.slug}
                    className="group bg-white/80 dark:bg-[#132019] rounded-2xl border border-[#01422E]/15 dark:border-white/10 overflow-hidden flex flex-col hover:shadow-md transition"
                  >
                    <Link href={href} className="block aspect-[16/10] w-full overflow-hidden">
                      <BlogCardMedia blog={blog} />
                    </Link>
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                      <div className="space-y-1.5">
                        <Link href={href}>
                          <h3 className="font-heading font-bold text-sm sm:text-base leading-snug line-clamp-2 text-[#01422E] dark:text-[#EEDCCD]">
                            {blog.title}
                          </h3>
                        </Link>
                        {blog.excerpt && (
                          <p className="text-xs text-[#01422E]/75 dark:text-[#EEDCCD]/75 line-clamp-2 hidden sm:block">
                            {blog.excerpt}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#01422E]/10 dark:border-white/10 text-[11px] text-[#01422E]/65 dark:text-[#EEDCCD]/65">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {blog.readTime || '3 min read'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#01422E] dark:text-[#EEDCCD] group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : initialBlogs.length === 0 ? (
        <section className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="rounded-3xl bg-white/75 dark:bg-[#132019] border border-[#01422E]/15 dark:border-white/10 p-10 space-y-4">
            <BookOpen className="w-10 h-10 mx-auto text-[#01422E]/50 dark:text-[#EEDCCD]/50" />
            <h2 className="font-heading font-bold text-xl sm:text-2xl">
              Articles coming soon
            </h2>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/products" className="px-5 py-2.5 rounded-lg bg-[#01422E] text-[#EEDCCD] text-xs font-bold">
                Explore Products
              </Link>
              <Link href="/about" className="px-5 py-2.5 rounded-lg border border-[#01422E] text-[#01422E] dark:border-[#EEDCCD] dark:text-[#EEDCCD] text-xs font-bold">
                About Us
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-4 pb-10">
          {visibleSections.map((section) => {
            const items = getSectionBlogs(section);
            if (items.length === 0) return null;
            const isDark = section.theme === 'dark';

            const wrapperCls = isDark
              ? 'w-full bg-[#01422E] text-[#EEDCCD] py-10 sm:py-12 my-4'
              : 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8';

            const innerCls = isDark ? 'max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8' : '';

            return (
              <section key={section.id || section.key} className={wrapperCls}>
                <div className={`${innerCls} space-y-5`}>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h2 className={`font-heading font-bold text-xl sm:text-2xl lg:text-3xl tracking-tight ${isDark ? 'text-[#EEDCCD]' : 'text-[#01422E] dark:text-[#EEDCCD]'}`}>
                        {section.title}
                      </h2>
                      {section.subtitle && (
                        <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-[#EEDCCD]/80' : 'text-[#01422E]/75 dark:text-[#EEDCCD]/75'}`}>
                          {section.subtitle}
                        </p>
                      )}
                    </div>
                    {section.categorySlug && (
                      <button
                        type="button"
                        onClick={() => setSelectedContentCat(section.categorySlug)}
                        className={`shrink-0 text-xs font-bold inline-flex items-center gap-1 hover:underline cursor-pointer ${isDark ? 'text-[#EEDCCD]' : 'text-[#01422E] dark:text-[#EEDCCD]'}`}
                      >
                        <span>View all</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Layout 1: Alternating horizontal (desktop) / single column (mobile) */}
                  {section.layout === 'alternating' && (
                    <div className="space-y-4">
                      {items.map((blog, idx) => {
                        const href = `/blogs/${encodeURIComponent(blog.slug || blog._id || blog.id)}`;
                        const reverse = idx % 2 === 1;
                        return (
                          <article
                            key={blog._id || blog.slug}
                            className={`group rounded-2xl overflow-hidden border grid grid-cols-1 md:grid-cols-12 items-stretch transition hover:shadow-md ${
                              isDark
                                ? 'bg-[#EEDCCD] text-[#01422E] border-white/10'
                                : 'bg-white/80 dark:bg-[#132019] border-[#01422E]/20 dark:border-white/10'
                            }`}
                          >
                            <Link
                              href={href}
                              className={`block md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[200px] overflow-hidden ${reverse ? 'md:order-2' : 'md:order-1'}`}
                            >
                              <BlogCardMedia blog={blog} />
                            </Link>
                            <Link
                              href={href}
                              className={`md:col-span-7 p-5 sm:p-6 flex items-center justify-between gap-4 ${reverse ? 'md:order-1' : 'md:order-2'}`}
                            >
                              <div className="space-y-2 min-w-0">
                                <h3 className="font-heading font-bold text-lg sm:text-xl leading-snug line-clamp-2">
                                  {blog.title}
                                </h3>
                                {blog.excerpt && (
                                  <p className="text-xs sm:text-sm opacity-80 line-clamp-2 leading-relaxed">
                                    {blog.excerpt}
                                  </p>
                                )}
                                <div className="flex items-center gap-2 text-[11px] opacity-65 pt-1">
                                  <span>{blog.readTime || '3 min read'}</span>
                                  <span>•</span>
                                  <span>{formatDate(blog.publishDate || blog.createdAt)}</span>
                                </div>
                              </div>
                              <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
                            </Link>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Layout 2: 3-column desktop / 1.5-card horizontal scroll mobile (Myths & Facts) */}
                  {section.layout === 'carousel' && (
                    <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1">
                      {items.map((blog) => {
                        const href = `/blogs/${encodeURIComponent(blog.slug || blog._id || blog.id)}`;
                        return (
                          <article
                            key={blog._id || blog.slug}
                            className={`group shrink-0 snap-start w-[66%] sm:w-[48%] md:w-auto rounded-2xl overflow-hidden border flex flex-col hover:shadow-md transition ${
                              isDark
                                ? 'bg-[#EEDCCD] text-[#01422E] border-transparent'
                                : 'bg-white/80 dark:bg-[#132019] border-[#01422E]/20 dark:border-white/10'
                            }`}
                          >
                            <Link href={href} className="block aspect-[16/10] w-full overflow-hidden">
                              <BlogCardMedia blog={blog} />
                            </Link>
                            <Link href={href} className="p-4 flex-1 flex items-center justify-between gap-3">
                              <h3 className="font-heading font-bold text-sm sm:text-base leading-snug line-clamp-2">
                                {blog.title}
                              </h3>
                              <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                            </Link>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Layout 3: Wide editorial cards desktop / single column mobile (Farm Stories) */}
                  {section.layout === 'wide' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {items.map((blog) => {
                        const href = `/blogs/${encodeURIComponent(blog.slug || blog._id || blog.id)}`;
                        return (
                          <article
                            key={blog._id || blog.slug}
                            className={`group rounded-2xl overflow-hidden border flex flex-col hover:shadow-md transition ${
                              isDark
                                ? 'bg-[#EEDCCD] text-[#01422E] border-transparent'
                                : 'bg-white/85 dark:bg-[#132019] border-[#01422E]/20 dark:border-white/10'
                            }`}
                          >
                            <Link href={href} className="block aspect-[16/9] w-full overflow-hidden">
                              <BlogCardMedia blog={blog} />
                            </Link>
                            <Link href={href} className="p-5 flex-1 flex items-start justify-between gap-4">
                              <div className="space-y-1.5">
                                <h3 className="font-heading font-bold text-lg leading-snug line-clamp-2">
                                  {blog.title}
                                </h3>
                                {blog.excerpt && (
                                  <p className="text-xs sm:text-sm opacity-80 line-clamp-2 leading-relaxed">
                                    {blog.excerpt}
                                  </p>
                                )}
                              </div>
                              <ArrowRight className="w-5 h-5 shrink-0 mt-1 group-hover:translate-x-1 transition-transform" />
                            </Link>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Layout 4: 3-column desktop / 2-column mobile (Benefits, Comparisons, Recipes) */}
                  {(section.layout === 'grid3' || section.layout === 'comparison') && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
                      {items.map((blog) => {
                        const href = `/blogs/${encodeURIComponent(blog.slug || blog._id || blog.id)}`;
                        return (
                          <article
                            key={blog._id || blog.slug}
                            className={`group rounded-2xl overflow-hidden border flex flex-col hover:shadow-md transition ${
                              isDark
                                ? 'bg-[#EEDCCD] text-[#01422E] border-transparent'
                                : 'bg-white/85 dark:bg-[#132019] border-[#01422E]/20 dark:border-white/10'
                            }`}
                          >
                            <Link href={href} className="block aspect-[16/10] w-full overflow-hidden">
                              <BlogCardMedia blog={blog} />
                            </Link>
                            <Link href={href} className="p-3 sm:p-4 flex-1 flex items-center justify-between gap-2">
                              <h3 className="font-heading font-bold text-xs sm:text-sm lg:text-base leading-snug line-clamp-2">
                                {blog.title}
                              </h3>
                              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                            </Link>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 4. OPTIONAL EDITORIAL FARM BANNER (only shown when configured in Admin) */}
      {hasFarmBannerContent && (
        <section className="w-full border-t border-[#01422E]/10 dark:border-white/10 mt-6">
          <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-2 items-center">
            <div className="relative w-full aspect-[16/9] md:min-h-[300px] overflow-hidden bg-[#01422E]/10">
              {farmBanner.desktopImageUrl || farmBanner.mobileImageUrl ? (
                <picture className="block w-full h-full">
                  {farmBanner.mobileImageUrl && (
                    <source media="(max-width: 767px)" srcSet={farmBanner.mobileImageUrl} />
                  )}
                  <img
                    src={farmBanner.desktopImageUrl || farmBanner.mobileImageUrl}
                    alt={farmBanner.imageAlt || farmBanner.heading || ''}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover block"
                  />
                </picture>
              ) : null}
            </div>
            <div className="px-6 sm:px-10 lg:px-14 py-10 space-y-3">
              {farmBanner.heading && (
                <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#01422E] dark:text-[#EEDCCD]">
                  {farmBanner.heading}
                </h2>
              )}
              {farmBanner.description && (
                <p className="text-sm sm:text-base text-[#01422E]/85 dark:text-[#EEDCCD]/85 leading-relaxed max-w-lg">
                  {farmBanner.description}
                </p>
              )}
              {farmBanner.ctaText && farmBanner.ctaLink && (
                <div className="pt-2">
                  <Link
                    href={farmBanner.ctaLink}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#01422E] text-[#EEDCCD] dark:bg-[#EEDCCD] dark:text-[#01422E] text-xs font-bold hover:opacity-90 transition"
                  >
                    <span>{farmBanner.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
