"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Clock,
  Calendar,
  Share2,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  List,
} from 'lucide-react';

function slugifyHeading(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function parseArticleBlocks(rawText = '') {
  const lines = String(rawText || '').split('\n');
  const blocks = [];
  const toc = [];
  let listBuffer = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: 'list', items: listBuffer });
      listBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      const text = line.slice(4).trim();
      const id = `sec-${slugifyHeading(text) || toc.length + 1}`;
      toc.push({ id, text, level: 3 });
      blocks.push({ type: 'h3', id, text });
    } else if (line.startsWith('## ')) {
      flushList();
      const text = line.slice(3).trim();
      const id = `sec-${slugifyHeading(text) || toc.length + 1}`;
      toc.push({ id, text, level: 2 });
      blocks.push({ type: 'h2', id, text });
    } else if (line.startsWith('> ')) {
      flushList();
      blocks.push({ type: 'quote', text: line.slice(2).trim() });
    } else if (/^[-*•]\s+/.test(line)) {
      listBuffer.push(line.replace(/^[-*•]\s+/, '').trim());
    } else {
      flushList();
      blocks.push({ type: 'p', text: line });
    }
  }
  flushList();

  return { blocks, toc };
}

export default function BlogArticleClient({
  blog,
  relatedProducts = [],
  relatedArticles = [],
  canonicalUrl = '',
}) {
  const [copied, setCopied] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const { blocks, toc } = useMemo(
    () => parseArticleBlocks(blog?.description || ''),
    [blog?.description]
  );

  if (!blog) {
    return (
      <div className="min-h-[70vh] bg-[#EEDCCD] dark:bg-[#0C1410] text-[#01422E] dark:text-[#EEDCCD] flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-white/85 dark:bg-[#132019] border border-[#01422E]/20 dark:border-white/10 rounded-3xl p-8 text-center space-y-4">
          <h1 className="font-heading font-bold text-2xl">Article Not Found</h1>
          <p className="text-sm opacity-75">
            This article does not exist or may have been unpublished.
          </p>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#01422E] text-[#EEDCCD] text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Blog</span>
          </Link>
        </div>
      </div>
    );
  }

  const shareUrl =
    canonicalUrl || (typeof window !== 'undefined' ? window.location.href : '');
  const shareTitle = blog.title || '';

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && navigator?.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const primaryCategoryLabel =
    (Array.isArray(blog.contentCategories) && blog.contentCategories[0]) ||
    blog.category ||
    '';
  const deskMedia = String(blog.mediaUrl || '').trim();
  const mobMedia = String(blog.mobileMediaUrl || '').trim();
  const isVideo = blog.mediaType === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(deskMedia);
  const refs = Array.isArray(blog.references)
    ? blog.references.filter((r) => r && (r.title || r.url))
    : [];
  const faqs = Array.isArray(blog.faqs)
    ? blog.faqs.filter((f) => f && f.question && f.answer)
    : [];

  return (
    <div className="min-h-screen bg-[#EEDCCD] dark:bg-[#0C1410] text-[#01422E] dark:text-[#EEDCCD] font-sans transition-colors pb-16">
      {/* Breadcrumb Navigation */}
      <div className="border-b border-[#01422E]/15 dark:border-white/10 bg-white/40 dark:bg-[#101B15]">
        <nav
          aria-label="Breadcrumb"
          className="max-w-[1040px] mx-auto px-4 sm:px-6 py-3 flex items-center gap-1.5 text-xs overflow-x-auto no-scrollbar whitespace-nowrap"
        >
          <Link href="/" className="opacity-75 hover:opacity-100 hover:underline">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <Link href="/blogs" className="opacity-75 hover:opacity-100 hover:underline">
            Blog
          </Link>
          {primaryCategoryLabel && (
            <>
              <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
              <span className="opacity-75 capitalize">
                {String(primaryCategoryLabel).replace(/-/g, ' ')}
              </span>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <span className="font-semibold truncate max-w-[260px]">{blog.title}</span>
        </nav>
      </div>

      <article className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 md:pt-12 space-y-8">
        {/* Header: Categories, H1, Author, Date, Reading Time */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              ...(Array.isArray(blog.contentCategories) ? blog.contentCategories : []),
              ...(Array.isArray(blog.productCategories) ? blog.productCategories : []),
            ]
              .filter(Boolean)
              .map((cat) => (
                <span
                  key={cat}
                  className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#01422E] text-[#EEDCCD] dark:bg-[#EEDCCD] dark:text-[#01422E]"
                >
                  {String(cat).replace(/-/g, ' ')}
                </span>
              ))}
            {!(blog.contentCategories?.length || blog.productCategories?.length) && blog.category && (
              <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#01422E] text-[#EEDCCD]">
                {blog.category}
              </span>
            )}
          </div>

          {blog.headingLine && (
            <p className="text-xs font-bold uppercase tracking-[0.18em] opacity-75">
              {blog.headingLine}
            </p>
          )}

          <h1 className="font-heading font-bold text-2xl sm:text-4xl lg:text-[2.75rem] leading-[1.18] tracking-tight text-[#01422E] dark:text-[#EEDCCD]">
            {blog.title}
          </h1>

          {blog.excerpt && (
            <p className="text-sm sm:text-base lg:text-lg opacity-85 leading-relaxed max-w-3xl">
              {blog.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#01422E]/15 dark:border-white/10 text-xs">
            <div className="flex flex-wrap items-center gap-3 opacity-85">
              <span className="font-bold">{blog.author || 'Agrivedam Team'}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <time dateTime={new Date(blog.publishDate || blog.createdAt).toISOString()}>
                  {new Date(blog.publishDate || blog.createdAt).toLocaleDateString('en-IN', {
                    dateStyle: 'long',
                  })}
                </time>
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {blog.readTime || '3 min read'}
              </span>
            </div>

            {/* Social Sharing */}
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareTitle} ${shareUrl}`.trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg border border-[#01422E]/25 dark:border-white/20 text-[11px] font-bold hover:bg-[#01422E] hover:text-[#EEDCCD] transition"
              >
                WhatsApp
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg border border-[#01422E]/25 dark:border-white/20 text-[11px] font-bold hover:bg-[#01422E] hover:text-[#EEDCCD] transition"
              >
                X
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg border border-[#01422E]/25 dark:border-white/20 text-[11px] font-bold hover:bg-[#01422E] hover:text-[#EEDCCD] transition"
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#01422E] text-[#EEDCCD] dark:bg-[#EEDCCD] dark:text-[#01422E] text-[11px] font-bold cursor-pointer"
              >
                {copied ? <CheckCircle2 className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Featured Image / Video */}
        {(deskMedia || mobMedia) && (
          <div className="relative aspect-video w-full rounded-3xl overflow-hidden border border-[#01422E]/15 dark:border-white/10 shadow-sm bg-white/40 dark:bg-black/20">
            {isVideo ? (
              <video
                src={deskMedia || mobMedia}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            ) : (
              <picture className="block w-full h-full">
                {mobMedia && <source media="(max-width: 639px)" srcSet={mobMedia} />}
                <img
                  src={deskMedia || mobMedia}
                  alt={blog.imageAlt || blog.title}
                  fetchPriority="high"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </picture>
            )}
          </div>
        )}

        {/* Table of Contents (auto-generated from ## / ### headings) */}
        {toc.length > 0 && (
          <aside
            aria-label="Table of contents"
            className="rounded-2xl bg-white/75 dark:bg-[#132019] border border-[#01422E]/20 dark:border-white/10 p-5 space-y-2.5"
          >
            <h2 className="font-heading font-bold text-sm uppercase tracking-wider flex items-center gap-2">
              <List className="w-4 h-4" />
              <span>Table of Contents</span>
            </h2>
            <ul className="space-y-1.5 text-sm">
              {toc.map((item) => (
                <li key={item.id} className={item.level === 3 ? 'pl-4 text-xs opacity-85' : 'font-semibold'}>
                  <a href={`#${item.id}`} className="hover:underline">
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {/* Article Body Content */}
        <div className="bg-white/85 dark:bg-[#132019] rounded-3xl p-6 sm:p-10 md:p-12 border border-[#01422E]/15 dark:border-white/10 shadow-xs space-y-5">
          {blocks.map((blk, idx) => {
            if (blk.type === 'h2') {
              return (
                <h2
                  key={blk.id || idx}
                  id={blk.id}
                  className="font-heading font-bold text-xl sm:text-2xl text-[#01422E] dark:text-[#EEDCCD] pt-4 scroll-mt-24"
                >
                  {blk.text}
                </h2>
              );
            }
            if (blk.type === 'h3') {
              return (
                <h3
                  key={blk.id || idx}
                  id={blk.id}
                  className="font-heading font-bold text-lg sm:text-xl text-[#01422E] dark:text-[#EEDCCD] pt-2 scroll-mt-24"
                >
                  {blk.text}
                </h3>
              );
            }
            if (blk.type === 'quote') {
              return (
                <blockquote
                  key={idx}
                  className="border-l-4 border-[#01422E] dark:border-[#EEDCCD] pl-4 py-1 italic opacity-90 text-sm sm:text-base"
                >
                  {blk.text}
                </blockquote>
              );
            }
            if (blk.type === 'list') {
              return (
                <ul key={idx} className="list-disc pl-6 space-y-1.5 text-sm sm:text-base leading-relaxed">
                  {blk.items.map((it, li) => (
                    <li key={li}>{it}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={idx} className="text-sm sm:text-base leading-relaxed text-[#01422E]/90 dark:text-[#EEDCCD]/90">
                {blk.text}
              </p>
            );
          })}
        </div>

        {/* References */}
        {refs.length > 0 && (
          <section className="rounded-2xl bg-white/70 dark:bg-[#132019] border border-[#01422E]/15 dark:border-white/10 p-6 space-y-3">
            <h2 className="font-heading font-bold text-lg">References</h2>
            <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm">
              {refs.map((r, i) => (
                <li key={i}>
                  {r.url ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline font-medium"
                    >
                      <span>{r.title || r.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span>{r.title}</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-xl sm:text-2xl">Related Products</h2>
              <Link href="/products" className="text-xs font-bold inline-flex items-center gap-1 hover:underline">
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((p) => {
                const pHref = `/products/${encodeURIComponent(p.slug || p._id || p.id)}`;
                const img = p.image || (Array.isArray(p.images) ? p.images[0] : '');
                return (
                  <Link
                    key={p._id || p.id}
                    href={pHref}
                    className="group bg-white/85 dark:bg-[#132019] rounded-2xl border border-[#01422E]/15 dark:border-white/10 overflow-hidden flex flex-col hover:shadow-md transition"
                  >
                    <div className="aspect-square w-full bg-white overflow-hidden">
                      {img && (
                        <img
                          src={img}
                          alt={p.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                        />
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <h3 className="font-heading font-bold text-xs sm:text-sm line-clamp-2">{p.name}</h3>
                      {p.price !== undefined && (
                        <p className="text-xs font-bold">₹{p.price}</p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* FAQs */}
        {faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-heading font-bold text-xl sm:text-2xl">Frequently Asked Questions</h2>
            <div className="space-y-2.5">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white/85 dark:bg-[#132019] border border-[#01422E]/15 dark:border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <h3 className="font-heading font-bold text-sm sm:text-base">{faq.question}</h3>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed opacity-85 border-t border-[#01422E]/10 dark:border-white/10 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Related Articles */}
        {relatedArticles.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-heading font-bold text-xl sm:text-2xl">Related Articles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {relatedArticles.map((art) => {
                const href = `/blogs/${encodeURIComponent(art.slug || art._id || art.id)}`;
                return (
                  <Link
                    key={art._id || art.slug}
                    href={href}
                    className="group bg-white/85 dark:bg-[#132019] rounded-2xl border border-[#01422E]/15 dark:border-white/10 overflow-hidden flex flex-col hover:shadow-md transition"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#01422E]/5">
                      {art.mediaUrl && (
                        <img
                          src={art.mediaUrl}
                          alt={art.imageAlt || art.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )}
                    </div>
                    <div className="p-4 flex items-center justify-between gap-2">
                      <h3 className="font-heading font-bold text-sm line-clamp-2">{art.title}</h3>
                      <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Internal Linking Strip */}
        <div className="rounded-2xl bg-[#01422E] text-[#EEDCCD] p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="font-heading font-bold text-base sm:text-lg">
            Explore more from Agrivedam
          </p>
          <div className="flex flex-wrap gap-2.5 text-xs font-bold">
            <Link href="/products" className="px-4 py-2 rounded-lg bg-[#EEDCCD] text-[#01422E] hover:opacity-90 transition">
              Shop Products
            </Link>
            <Link href="/about" className="px-4 py-2 rounded-lg border border-[#EEDCCD]/40 hover:bg-white/10 transition">
              About Us
            </Link>
            <Link href="/farm-life" className="px-4 py-2 rounded-lg border border-[#EEDCCD]/40 hover:bg-white/10 transition">
              Know Your Farms
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
