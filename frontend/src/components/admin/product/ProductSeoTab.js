"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import { Globe, CheckCircle2, AlertCircle, Share2, Info, RefreshCw } from 'lucide-react';

function normalizeSlugClient(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function ProductSeoTab({
  productName,
  productDescription,
  productId,
  originalSlug,
  slug,
  setSlug,
  seo,
  setSeo,
  availableImages = [],
  onSlugValidityChange,
}) {
  const [slugStatus, setSlugStatus] = useState({ checking: false, valid: true, available: true, reason: '' });

  const titleValue = seo?.title || '';
  const descValue = seo?.metaDescription || '';
  const defaultTitle = productName ? `${productName} | Shop Online` : 'Agrivedam Organic Product | Shop Online';
  const defaultDesc = productDescription ? productDescription.slice(0, 158) : 'Discover pure, certified organic staples from Agrivedam.';

  const previewTitle = titleValue.trim() || defaultTitle;
  const previewDesc = descValue.trim() || defaultDesc;
  const previewSlug = normalizeSlugClient(slug) || normalizeSlugClient(productName) || 'product-slug';

  useEffect(() => {
    const clean = normalizeSlugClient(slug);
    if (!clean) {
      const state = { checking: false, valid: false, available: false, reason: 'URL slug is required.' };
      setSlugStatus(state);
      onSlugValidityChange?.(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSlugStatus((prev) => ({ ...prev, checking: true }));
      try {
        const res = await api.checkProductSlug(clean, productId || '');
        if (cancelled) return;
        if (res && res.success) {
          setSlugStatus({
            checking: false,
            valid: Boolean(res.valid),
            available: Boolean(res.available),
            reason: res.reason || '',
          });
          onSlugValidityChange?.(Boolean(res.valid && res.available));
        } else {
          setSlugStatus({ checking: false, valid: true, available: true, reason: '' });
          onSlugValidityChange?.(true);
        }
      } catch (e) {
        if (!cancelled) {
          setSlugStatus({ checking: false, valid: true, available: true, reason: '' });
          onSlugValidityChange?.(true);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, productId]);

  const titleLen = titleValue.length;
  const descLen = descValue.length;
  const slugChangedFromOriginal = Boolean(originalSlug && normalizeSlugClient(slug) && normalizeSlugClient(slug) !== originalSlug);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="p-4 rounded-2xl bg-[#f5efe6]/70 border border-[#dfcbba] space-y-4">
        {/* SEO Title */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-[#01422e]">SEO Title</label>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                titleLen >= 45 && titleLen <= 65
                  ? 'bg-emerald-100 text-emerald-800'
                  : titleLen > 65
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {titleLen} chars (Guide: ~50–60 chars)
            </span>
          </div>
          <input
            type="text"
            value={seo?.title || ''}
            onChange={(e) => setSeo((prev) => ({ ...prev, title: e.target.value }))}
            placeholder={defaultTitle}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-xs focus:outline-hidden focus:border-[#01422e]"
          />
          <p className="text-[10px] text-gray-500 mt-1">
            Suggested guide: about 50–60 characters; live character count shown above.
          </p>
        </div>

        {/* URL Slug */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-[#01422e]">
              URL Slug <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setSlug(normalizeSlugClient(productName))}
              className="text-[10px] font-bold text-[#01422e] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Generate from Product Name</span>
            </button>
          </div>
          <div className="flex items-center rounded-xl border border-gray-300 bg-white overflow-hidden focus-within:border-[#01422e]">
            <span className="px-3 py-2.5 bg-gray-50 text-gray-500 text-xs font-mono border-r border-gray-200 select-none">
              /products/
            </span>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-'))}
              onBlur={() => setSlug(normalizeSlugClient(slug))}
              placeholder="whole-wheat-atta"
              className="flex-1 px-3 py-2.5 text-xs font-mono font-bold text-gray-900 focus:outline-none"
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
            {slugStatus.checking ? (
              <span className="text-gray-500 font-medium">Checking slug uniqueness...</span>
            ) : slugStatus.valid && slugStatus.available ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Unique, valid URL slug
              </span>
            ) : (
              <span className="text-red-600 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {slugStatus.reason || 'Invalid or duplicate URL slug.'}
              </span>
            )}
          </div>
          {slugChangedFromOriginal && slugStatus.valid && slugStatus.available && (
            <div className="mt-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900 font-semibold">
              Permanent 301/308 redirect will be created automatically from <span className="font-mono">/products/{originalSlug}</span> to{' '}
              <span className="font-mono">/products/{previewSlug}</span> to prevent broken links.
            </div>
          )}
        </div>

        {/* Meta Description */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-[#01422e]">Meta Description</label>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                descLen >= 130 && descLen <= 165
                  ? 'bg-emerald-100 text-emerald-800'
                  : descLen > 165
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {descLen} chars (Guide: ~150–160 chars)
            </span>
          </div>
          <textarea
            rows={2}
            value={seo?.metaDescription || ''}
            onChange={(e) => setSeo((prev) => ({ ...prev, metaDescription: e.target.value }))}
            placeholder={defaultDesc}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-xs focus:outline-hidden focus:border-[#01422e]"
          />
          <p className="text-[10px] text-gray-500 mt-1">
            Suggested guide: about 150–160 characters; editable for search snippets.
          </p>
        </div>

        {/* Social Sharing Image & Image Alt Text */}
        <div className="pt-2 border-t border-[#dfcbba]/60 space-y-3">
          <h4 className="text-xs font-bold text-[#01422e] flex items-center gap-1.5">
            <Share2 className="w-3.5 h-3.5 text-agri-gold-dark" />
            <span>Image Alt Text &amp; Social Sharing Metadata</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">Primary Image Alt Text</label>
              <input
                type="text"
                value={seo?.imageAlt || ''}
                onChange={(e) => setSeo((prev) => ({ ...prev, imageAlt: e.target.value }))}
                placeholder={`e.g. ${productName || 'Agrivedam Organic Product'} front pack`}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">Social Sharing Image (OG Image)</label>
              {availableImages.length > 0 ? (
                <select
                  value={seo?.socialImage || ''}
                  onChange={(e) => setSeo((prev) => ({ ...prev, socialImage: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
                >
                  <option value="">Use Primary Product Image (Default)</option>
                  {availableImages.map((imgUrl, i) => (
                    <option key={i} value={imgUrl}>
                      {i === 0 ? 'Primary Image' : `Product Image #${i + 1}`} ({imgUrl.slice(-24)})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={seo?.socialImage || ''}
                  onChange={(e) => setSeo((prev) => ({ ...prev, socialImage: e.target.value }))}
                  placeholder="Social share image URL"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">Social Share Title (OG Title)</label>
              <input
                type="text"
                value={seo?.socialTitle || ''}
                onChange={(e) => setSeo((prev) => ({ ...prev, socialTitle: e.target.value }))}
                placeholder={previewTitle}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1">Social Share Description (OG Description)</label>
              <input
                type="text"
                value={seo?.socialDescription || ''}
                onChange={(e) => setSeo((prev) => ({ ...prev, socialDescription: e.target.value }))}
                placeholder={previewDesc}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH PREVIEW / Illustrative */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#01422e]" />
            <span>Search Preview / Illustrative</span>
          </span>
          <span className="text-[10px] text-gray-400">Canonical &amp; XML Sitemap Auto-Generated</span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#fcfbf9] border border-gray-100 space-y-1">
          <div className="text-[11px] text-emerald-800 font-mono truncate">
            agrivedam.com/products/{previewSlug}
          </div>
          <div className="text-base font-medium text-[#1a0dab] leading-snug hover:underline">
            {previewTitle}
          </div>
          <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
            {previewDesc}
          </p>
        </div>

        <p className="text-[10px] text-gray-500 flex items-start gap-1.5 pt-1">
          <Info className="w-3.5 h-3.5 shrink-0 text-gray-400 mt-0.5" />
          <span>
            Search previews and character guides are approximate; search engines may rewrite titles or descriptions.
          </span>
        </p>
      </div>
    </div>
  );
}
