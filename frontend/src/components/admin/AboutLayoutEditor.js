"use client";

import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Upload,
  Trash2,
  Plus,
  Globe,
  Crop,
  Image as ImageIcon,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api';
import { mergeAboutPageLayout } from '../../lib/aboutLayout';

const MAX_IMG_BYTES = 5 * 1024 * 1024; // 5 MB

function TagBadge({ children, tone = 'green' }) {
  const cls =
    tone === 'gold'
      ? 'bg-amber-100 text-amber-900 border-amber-300'
      : tone === 'muted'
      ? 'bg-stone-100 text-stone-700 border-stone-300'
      : 'bg-[#01422e]/10 text-[#01422e] border-[#01422e]/25';
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold tracking-wide ${cls}`}>
      {children}
    </span>
  );
}

function ImageUploadField({
  label,
  spec,
  imageUrl,
  imageAlt,
  cropConfig,
  showCrop = false,
  aspectOptions = ['16:6', '16:9', '4:3', '1:1'],
  altPlaceholder = 'Describe this image for SEO & screen readers',
  onChangeUrl,
  onChangeAlt,
  onChangeCrop,
  onFeedback,
  compact = false,
}) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMG_BYTES) {
      onFeedback?.({
        text: `"${file.name}" exceeds the 5 MB image limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`,
        type: 'error',
      });
      return;
    }
    if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type)) {
      onFeedback?.({
        text: 'Unsupported format. Please upload JPG, PNG, WebP, or AVIF.',
        type: 'error',
      });
      return;
    }
    try {
      setUploading(true);
      const res = await api.uploadFile(file);
      if (res?.success && res?.url) {
        onChangeUrl(res.url);
        onFeedback?.({
          text: `${label} uploaded! Click "Save Draft" or "Publish" to save changes.`,
          type: 'success',
        });
      } else {
        onFeedback?.({ text: res?.message || 'Image upload failed.', type: 'error' });
      }
    } catch (err) {
      onFeedback?.({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const crop = cropConfig || { aspect: aspectOptions[0] || '4:3', objectPosition: 'center', zoom: 1 };

  return (
    <div className={`rounded-xl border border-[#dfcbba] bg-[#fcfbf9] ${compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'} text-xs`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-[#01422e] flex items-center gap-1.5">
          {showCrop ? <Crop className="w-3.5 h-3.5 text-amber-700" /> : <ImageIcon className="w-3.5 h-3.5 text-amber-700" />}
          <span>{label}</span>
        </span>
        {spec && (
          <span className="text-[10px] font-medium text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            {spec}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
        <div className={onChangeAlt ? 'md:col-span-5' : 'md:col-span-8'}>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">Image URL (or upload)</label>
          <input
            type="text"
            value={imageUrl || ''}
            onChange={(e) => onChangeUrl(e.target.value)}
            placeholder="Upload an image or paste URL..."
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs"
          />
        </div>

        {onChangeAlt && (
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">Alt Text (SEO)</label>
            <input
              type="text"
              value={imageAlt || ''}
              onChange={(e) => onChangeAlt(e.target.value)}
              placeholder={altPlaceholder}
              className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs"
            />
          </div>
        )}

        <div className={`${onChangeAlt ? 'md:col-span-3' : 'md:col-span-4'} flex items-center gap-1.5`}>
          <label className="flex-1 py-1.5 px-3 rounded-lg border border-dashed border-[#01422e] bg-white hover:bg-[#01422e]/5 text-[#01422e] font-bold text-center cursor-pointer flex items-center justify-center gap-1.5 transition">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : imageUrl ? 'Replace' : 'Upload'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFile}
              disabled={uploading}
              className="hidden"
            />
          </label>
          {imageUrl && (
            <button
              type="button"
              onClick={() => onChangeUrl('')}
              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 cursor-pointer"
              title="Remove image"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {imageUrl && (
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center pt-2 border-t border-gray-200/70">
          <div
            className={`rounded-lg overflow-hidden border border-gray-300 bg-stone-100 flex-shrink-0 ${
              compact ? 'w-14 h-14' : crop.aspect === '1:1' ? 'w-24 h-24' : 'w-36 aspect-video'
            }`}
          >
            <img
              src={imageUrl}
              alt={imageAlt || label}
              style={{
                objectPosition: crop.objectPosition || 'center',
                transform: `scale(${Number(crop.zoom || 1)})`,
              }}
              className={`w-full h-full ${compact ? 'object-contain p-1' : 'object-cover'}`}
            />
          </div>

          {showCrop && onChangeCrop && (
            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-1">Aspect Ratio</label>
                <select
                  value={crop.aspect || aspectOptions[0]}
                  onChange={(e) => onChangeCrop({ ...crop, aspect: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-xs"
                >
                  {aspectOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-1">Focal Position</label>
                <select
                  value={crop.objectPosition || 'center'}
                  onChange={(e) => onChangeCrop({ ...crop, objectPosition: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-gray-300 bg-white text-xs"
                >
                  <option value="center">Center</option>
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-1">
                  Zoom ({Number(crop.zoom || 1).toFixed(2)}x)
                </label>
                <input
                  type="range"
                  min="1"
                  max="1.5"
                  step="0.05"
                  value={crop.zoom || 1}
                  onChange={(e) => onChangeCrop({ ...crop, zoom: Number(e.target.value) })}
                  className="w-full accent-[#01422e]"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SectionCard({ number, title, subtitle, visible, onToggleVisible, children }) {
  return (
    <div
      className={`rounded-3xl p-5 sm:p-7 border shadow-xs space-y-5 transition ${
        visible !== false ? 'bg-white border-agri-cream-dark' : 'bg-stone-50 border-stone-300 opacity-80'
      }`}
    >
      <div className="pb-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-md bg-[#01422e] text-[#EEDCCD] text-[10px] font-bold">
              Section {number}
            </span>
            <h3 className="font-bold text-base text-[#01422e]">{title}</h3>
            {visible === false && <TagBadge tone="muted">Hidden</TagBadge>}
          </div>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>

        <button
          type="button"
          onClick={onToggleVisible}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
            visible !== false
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-100'
          }`}
        >
          {visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{visible !== false ? 'Visible' : 'Hidden'}</span>
        </button>
      </div>

      {children}
    </div>
  );
}

export default function AboutLayoutEditor({ value, onChange, onOpenPreview, onFeedback }) {
  const layout = mergeAboutPageLayout(value);

  const updateSection = (sectionKey, patch) => {
    onChange({
      ...layout,
      [sectionKey]: {
        ...layout[sectionKey],
        ...patch,
      },
    });
  };

  const updateShowcaseCard = (idx, patch) => {
    const cards = (layout.showcase.cards || []).map((c, i) => (i === idx ? { ...c, ...patch } : c));
    updateSection('showcase', { cards });
  };

  const updateFeatureItem = (idx, patch) => {
    const items = (layout.features.items || []).map((item, i) => (i === idx ? { ...item, ...patch } : item));
    updateSection('features', { items });
  };

  const addFeatureItem = () => {
    updateSection('features', {
      items: [
        ...(layout.features.items || []),
        { id: `feature_${Date.now()}`, iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
      ],
    });
  };

  const removeFeatureItem = (idx) => {
    if ((layout.features.items || []).length <= 1) return;
    updateSection('features', {
      items: layout.features.items.filter((_, i) => i !== idx),
    });
  };

  const updateProcessStep = (idx, patch) => {
    const steps = (layout.process.steps || []).map((step, i) => (i === idx ? { ...step, ...patch } : step));
    updateSection('process', { steps });
  };

  const addProcessStep = () => {
    const nextNum = String((layout.process.steps || []).length + 1).padStart(2, '0');
    updateSection('process', {
      steps: [
        ...(layout.process.steps || []),
        { id: `step_${Date.now()}`, step: nextNum, iconImageUrl: '', iconImageAlt: '', title: '', description: '' },
      ],
    });
  };

  const removeProcessStep = (idx) => {
    if ((layout.process.steps || []).length <= 1) return;
    updateSection('process', {
      steps: layout.process.steps.filter((_, i) => i !== idx),
    });
  };

  const metaTitleLen = (layout.seo.metaTitle || '').length;
  const metaDescLen = (layout.seo.metaDescription || '').length;

  return (
    <div className="space-y-6">
      {/* Intro Palette & Typography Reference Strip */}
      <div className="rounded-2xl border border-[#01422e]/20 bg-[#EEDCCD]/40 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-[#01422e] shrink-0 mt-0.5" />
          <div className="text-xs text-[#01422e] space-y-1">
            <p className="font-bold">
              New 6-Section About Us Layout — Upload Images &amp; Content From Dashboard Only
            </p>
            <p className="text-[#01422e]/80 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span><strong>Headings:</strong> Merriweather (H1–H3)</span>
              <span><strong>Body:</strong> Source Sans 3</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#EEDCCD] border border-[#01422e]/30" />
                Cream #EEDCCD
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#01422E]" />
                Green #01422E
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#0C1410]" />
                Dark #0C1410
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenPreview}
          className="px-4 py-2 rounded-xl bg-[#01422E] hover:bg-[#025a3f] text-[#EEDCCD] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview Light / Dark</span>
        </button>
      </div>

      {/* SEO Settings Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-agri-cream-dark shadow-xs space-y-4">
        <div className="pb-3 border-b border-gray-100 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-[#01422e] flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-700" />
              <span>SEO &amp; Social Share Settings (`/about`)</span>
            </h3>
            <p className="text-xs text-gray-500">
              Powers server-rendered meta title, meta description, canonical URL, Open Graph, Twitter Card, and JSON-LD schema.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="flex items-center justify-between font-bold text-gray-700 mb-1">
              <span>Meta Title</span>
              <span className={`text-[10px] ${metaTitleLen > 60 ? 'text-amber-700' : 'text-gray-400'}`}>
                {metaTitleLen}/60 chars
              </span>
            </label>
            <input
              type="text"
              value={layout.seo.metaTitle || ''}
              onChange={(e) => updateSection('seo', { metaTitle: e.target.value })}
              placeholder="e.g. About Agrivedam | Pure Organic Staples & Farm-to-Kitchen Promise"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Canonical Path</label>
            <input
              type="text"
              value={layout.seo.canonicalPath || ''}
              onChange={(e) => updateSection('seo', { canonicalPath: e.target.value })}
              placeholder="/about"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center justify-between font-bold text-gray-700 mb-1">
              <span>Meta Description</span>
              <span className={`text-[10px] ${metaDescLen > 160 ? 'text-amber-700' : 'text-gray-400'}`}>
                {metaDescLen}/160 chars
              </span>
            </label>
            <textarea
              rows={2}
              value={layout.seo.metaDescription || ''}
              onChange={(e) => updateSection('seo', { metaDescription: e.target.value })}
              placeholder="Write a concise summary for search engines (120–160 characters recommended)..."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-bold text-gray-700 mb-1">Meta Keywords (comma-separated)</label>
            <input
              type="text"
              value={layout.seo.metaKeywords || ''}
              onChange={(e) => updateSection('seo', { metaKeywords: e.target.value })}
              placeholder="e.g. organic staples, A2 bilona ghee, cold-pressed oils, chakki atta, Agrivedam"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
        </div>

        <ImageUploadField
          label="Open Graph / Social Share Image"
          spec="Recommended: 1200 × 630 px (JPG/PNG/WebP, max 5 MB)"
          imageUrl={layout.seo.ogImageUrl}
          onChangeUrl={(url) => updateSection('seo', { ogImageUrl: url })}
          onFeedback={onFeedback}
        />

        {/* Google Search Snippet Preview */}
        <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
            <Search className="w-3 h-3" />
            <span>Search Result Snippet Preview</span>
          </p>
          <p className="text-xs text-emerald-800 truncate">
            agrivedam.com{layout.seo.canonicalPath || '/about'}
          </p>
          <p className="text-sm font-semibold text-blue-800 truncate">
            {layout.seo.metaTitle || layout.hero.heading || 'About Us | Agrivedam'}
          </p>
          <p className="text-xs text-gray-600 line-clamp-2">
            {layout.seo.metaDescription || layout.hero.subtitle || 'Enter a meta description above to preview how this page appears in Google search results.'}
          </p>
        </div>
      </div>

      {/* SECTION 1: HERO */}
      <SectionCard
        number="1"
        title="Hero Section"
        subtitle="Centered eyebrow, H1 headline, subtitle, 2 buttons, and full-width panoramic banner image below."
        visible={layout.hero.visible}
        onToggleVisible={() => updateSection('hero', { visible: layout.hero.visible === false })}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Eyebrow / Tagline</span>
              <TagBadge tone="gold">Source Sans 3</TagBadge>
            </label>
            <input
              type="text"
              value={layout.hero.eyebrow || ''}
              onChange={(e) => updateSection('hero', { eyebrow: e.target.value })}
              placeholder="e.g. OUR ROOTS & TRADITION"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Main Heading</span>
              <TagBadge>H1 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.hero.heading || ''}
              onChange={(e) => updateSection('hero', { heading: e.target.value })}
              placeholder="Pure Organic Staples, Rooted in Indian Tradition"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Hero Subtitle / Description</span>
              <TagBadge tone="muted">Source Sans 3</TagBadge>
            </label>
            <textarea
              rows={2}
              value={layout.hero.subtitle || ''}
              onChange={(e) => updateSection('hero', { subtitle: e.target.value })}
              placeholder="Short introductory line below the main heading..."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Primary Button Label</label>
            <input
              type="text"
              value={layout.hero.primaryBtnLabel || ''}
              onChange={(e) => updateSection('hero', { primaryBtnLabel: e.target.value })}
              placeholder="e.g. Learn Our Story"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Primary Button Link</label>
            <input
              type="text"
              value={layout.hero.primaryBtnLink || ''}
              onChange={(e) => updateSection('hero', { primaryBtnLink: e.target.value })}
              placeholder="e.g. #about-story or /products"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Secondary Button Label</label>
            <input
              type="text"
              value={layout.hero.secondaryBtnLabel || ''}
              onChange={(e) => updateSection('hero', { secondaryBtnLabel: e.target.value })}
              placeholder="e.g. Watch Farm Video"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">Secondary Button Link</label>
            <input
              type="text"
              value={layout.hero.secondaryBtnLink || ''}
              onChange={(e) => updateSection('hero', { secondaryBtnLink: e.target.value })}
              placeholder="e.g. /know-your-farms"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
        </div>

        <ImageUploadField
          label="Full-Width Panoramic Hero Banner Image"
          spec="Recommended: 1600 × 560 px (16:6 wide panoramic), max 5 MB"
          imageUrl={layout.hero.imageUrl}
          imageAlt={layout.hero.imageAlt}
          cropConfig={layout.hero.cropConfig}
          showCrop
          aspectOptions={['16:6', '16:9', '4:3']}
          onChangeUrl={(url) => updateSection('hero', { imageUrl: url })}
          onChangeAlt={(alt) => updateSection('hero', { imageAlt: alt })}
          onChangeCrop={(cropConfig) => updateSection('hero', { cropConfig })}
          onFeedback={onFeedback}
        />
      </SectionCard>

      {/* SECTION 2: STORY */}
      <SectionCard
        number="2"
        title="Story Section"
        subtitle="Centered H2, two square photo slots on the left, and a bordered story card with H3 & paragraphs on the right."
        visible={layout.story.visible}
        onToggleVisible={() => updateSection('story', { visible: layout.story.visible === false })}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Eyebrow</span>
              <TagBadge tone="gold">Source Sans 3</TagBadge>
            </label>
            <input
              type="text"
              value={layout.story.eyebrow || ''}
              onChange={(e) => updateSection('story', { eyebrow: e.target.value })}
              placeholder="e.g. THE AGRIVEDAM JOURNEY"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Heading</span>
              <TagBadge>H2 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.story.heading || ''}
              onChange={(e) => updateSection('story', { heading: e.target.value })}
              placeholder="Our Story & Farm-to-Kitchen Promise"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Right Story Card Heading</span>
              <TagBadge>H3 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.story.cardHeading || ''}
              onChange={(e) => updateSection('story', { cardHeading: e.target.value })}
              placeholder="Preserving Ancient Methods"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Story Body Copy (separate paragraphs with a blank line)</span>
              <TagBadge tone="muted">Source Sans 3</TagBadge>
            </label>
            <textarea
              rows={5}
              value={layout.story.body || ''}
              onChange={(e) => updateSection('story', { body: e.target.value })}
              placeholder="Write your brand story here..."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 leading-relaxed"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <ImageUploadField
            label="Story Photo 1 (Left Slot)"
            spec="Recommended: 800 × 800 px (1:1 square), max 5 MB"
            imageUrl={layout.story.image1Url}
            imageAlt={layout.story.image1Alt}
            cropConfig={layout.story.image1Crop}
            showCrop
            aspectOptions={['1:1', '4:3']}
            onChangeUrl={(url) => updateSection('story', { image1Url: url })}
            onChangeAlt={(alt) => updateSection('story', { image1Alt: alt })}
            onChangeCrop={(image1Crop) => updateSection('story', { image1Crop })}
            onFeedback={onFeedback}
          />
          <ImageUploadField
            label="Story Photo 2 (Right Slot)"
            spec="Recommended: 800 × 800 px (1:1 square), max 5 MB"
            imageUrl={layout.story.image2Url}
            imageAlt={layout.story.image2Alt}
            cropConfig={layout.story.image2Crop}
            showCrop
            aspectOptions={['1:1', '4:3']}
            onChangeUrl={(url) => updateSection('story', { image2Url: url })}
            onChangeAlt={(alt) => updateSection('story', { image2Alt: alt })}
            onChangeCrop={(image2Crop) => updateSection('story', { image2Crop })}
            onFeedback={onFeedback}
          />
        </div>
      </SectionCard>

      {/* SECTION 3: NEW SHOWCASE (BILONA GHEE & COLD-PRESSED OILS) */}
      <SectionCard
        number="3"
        title="Showcase Section (Left & Right Cards)"
        subtitle="New showcase section with centered H2 and two side-by-side image cards with H3 titles."
        visible={layout.showcase.visible}
        onToggleVisible={() => updateSection('showcase', { visible: layout.showcase.visible === false })}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Eyebrow</span>
              <TagBadge tone="gold">Source Sans 3</TagBadge>
            </label>
            <input
              type="text"
              value={layout.showcase.eyebrow || ''}
              onChange={(e) => updateSection('showcase', { eyebrow: e.target.value })}
              placeholder="e.g. SIGNATURE CRAFT"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Heading</span>
              <TagBadge>H2 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.showcase.heading || ''}
              onChange={(e) => updateSection('showcase', { heading: e.target.value })}
              placeholder="Handcrafted Bilona Ghee & Cold-Pressed Oils"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {(layout.showcase.cards || []).map((card, idx) => {
            const sideLabel = idx === 0 ? 'Left Card' : idx === 1 ? 'Right Card' : `Card ${idx + 1}`;
            const titlePlaceholder =
              idx === 0 ? 'A2 Bilona Cow Ghee' : idx === 1 ? 'Cold-Pressed Wood-Ghani Oils' : 'Showcase Card Title';
            return (
              <div key={card.id || idx} className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fbf8f5]/70 space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <TagBadge>{sideLabel}</TagBadge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
                      <span>Card Heading</span>
                      <TagBadge>H3 • Merriweather</TagBadge>
                    </label>
                    <input
                      type="text"
                      value={card.title || ''}
                      onChange={(e) => updateShowcaseCard(idx, { title: e.target.value })}
                      placeholder={titlePlaceholder}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white font-medium"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
                      <span>Description</span>
                      <TagBadge tone="muted">Source Sans 3</TagBadge>
                    </label>
                    <textarea
                      rows={3}
                      value={card.description || ''}
                      onChange={(e) => updateShowcaseCard(idx, { description: e.target.value })}
                      placeholder="Short description for this showcase card..."
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Optional Link Label</label>
                    <input
                      type="text"
                      value={card.buttonLabel || ''}
                      onChange={(e) => updateShowcaseCard(idx, { buttonLabel: e.target.value })}
                      placeholder="e.g. Shop Now"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Optional Link URL</label>
                    <input
                      type="text"
                      value={card.buttonLink || ''}
                      onChange={(e) => updateShowcaseCard(idx, { buttonLink: e.target.value })}
                      placeholder="e.g. /products?category=Ghee"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white"
                    />
                  </div>
                </div>

                <ImageUploadField
                  label={`${sideLabel} Image`}
                  spec="Recommended: 1000 × 750 px (4:3), max 5 MB"
                  imageUrl={card.imageUrl}
                  imageAlt={card.imageAlt}
                  cropConfig={card.cropConfig}
                  showCrop
                  aspectOptions={['4:3', '16:9', '1:1']}
                  onChangeUrl={(url) => updateShowcaseCard(idx, { imageUrl: url })}
                  onChangeAlt={(alt) => updateShowcaseCard(idx, { imageAlt: alt })}
                  onChangeCrop={(cropConfig) => updateShowcaseCard(idx, { cropConfig })}
                  onFeedback={onFeedback}
                />
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* SECTION 4: FEATURES (WHY CHOOSE AGRIVEDAM) */}
      <SectionCard
        number="4"
        title="Features Section"
        subtitle="Centered H2 and 3-column feature cards with uploadable icons, H3 headings, and descriptions."
        visible={layout.features.visible}
        onToggleVisible={() => updateSection('features', { visible: layout.features.visible === false })}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Eyebrow</span>
              <TagBadge tone="gold">Source Sans 3</TagBadge>
            </label>
            <input
              type="text"
              value={layout.features.eyebrow || ''}
              onChange={(e) => updateSection('features', { eyebrow: e.target.value })}
              placeholder="e.g. WHY AGRIVEDAM"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Heading</span>
              <TagBadge>H2 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.features.heading || ''}
              onChange={(e) => updateSection('features', { heading: e.target.value })}
              placeholder="Why Choose Agrivedam"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>
        </div>

        <div className="space-y-3">
          {(layout.features.items || []).map((item, idx) => {
            const placeholderTitle =
              idx === 0
                ? 'Traditional Bilona Ghee'
                : idx === 1
                ? 'Stone-Milled Chakki Atta'
                : idx === 2
                ? 'Transparent Farm Sourcing'
                : `Feature ${idx + 1} Title`;
            return (
              <div key={item.id || idx} className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fbf8f5]/70 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <TagBadge>Feature Card {idx + 1}</TagBadge>
                  {(layout.features.items || []).length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFeatureItem(idx)}
                      className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"
                      title="Remove feature card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
                      <span>Card Heading</span>
                      <TagBadge>H3 • Merriweather</TagBadge>
                    </label>
                    <input
                      type="text"
                      value={item.title || ''}
                      onChange={(e) => updateFeatureItem(idx, { title: e.target.value })}
                      placeholder={placeholderTitle}
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white font-medium"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
                      <span>Description</span>
                      <TagBadge tone="muted">Source Sans 3</TagBadge>
                    </label>
                    <textarea
                      rows={2}
                      value={item.description || ''}
                      onChange={(e) => updateFeatureItem(idx, { description: e.target.value })}
                      placeholder="Short feature description..."
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 bg-white"
                    />
                  </div>
                </div>

                <ImageUploadField
                  compact
                  label={`Feature ${idx + 1} Icon / Image`}
                  spec="Recommended: 256 × 256 px PNG/WebP, max 5 MB"
                  imageUrl={item.iconImageUrl}
                  imageAlt={item.iconImageAlt}
                  onChangeUrl={(url) => updateFeatureItem(idx, { iconImageUrl: url })}
                  onChangeAlt={(alt) => updateFeatureItem(idx, { iconImageAlt: alt })}
                  onFeedback={onFeedback}
                />
              </div>
            );
          })}

          <button
            type="button"
            onClick={addFeatureItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-dashed border-[#01422e] text-[#01422e] hover:bg-[#01422e]/5 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Feature Card</span>
          </button>
        </div>
      </SectionCard>

      {/* SECTION 5: PROCESS TIMELINE */}
      <SectionCard
        number="5"
        title="Process / Traceability Section"
        subtitle="Centered H2 with a horizontal connected step timeline (01–04) and uploadable circular step icons."
        visible={layout.process.visible}
        onToggleVisible={() => updateSection('process', { visible: layout.process.visible === false })}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Eyebrow</span>
              <TagBadge tone="gold">Source Sans 3</TagBadge>
            </label>
            <input
              type="text"
              value={layout.process.eyebrow || ''}
              onChange={(e) => updateSection('process', { eyebrow: e.target.value })}
              placeholder="e.g. OUR PROCESS"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Section Heading</span>
              <TagBadge>H2 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.process.heading || ''}
              onChange={(e) => updateSection('process', { heading: e.target.value })}
              placeholder="Farm-to-Kitchen Traceability"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>
        </div>

        <div className="space-y-3">
          {(layout.process.steps || []).map((step, idx) => (
            <div key={step.id || idx} className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fbf8f5]/70 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <TagBadge>Step {step.step || String(idx + 1).padStart(2, '0')}</TagBadge>
                {(layout.process.steps || []).length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeProcessStep(idx)}
                    className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"
                    title="Remove step"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Number</label>
                  <input
                    type="text"
                    value={step.step || ''}
                    onChange={(e) => updateProcessStep(idx, { step: e.target.value })}
                    placeholder={String(idx + 1).padStart(2, '0')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="flex items-center gap-1.5 font-bold text-gray-700 mb-1">
                    <span>Step Title</span>
                    <TagBadge>H3</TagBadge>
                  </label>
                  <input
                    type="text"
                    value={step.title || ''}
                    onChange={(e) => updateProcessStep(idx, { title: e.target.value })}
                    placeholder={`Step ${idx + 1} title`}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-medium"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="flex items-center gap-1.5 font-bold text-gray-700 mb-1">
                    <span>Short Description</span>
                    <TagBadge tone="muted">Source Sans 3</TagBadge>
                  </label>
                  <input
                    type="text"
                    value={step.description || ''}
                    onChange={(e) => updateProcessStep(idx, { description: e.target.value })}
                    placeholder="Concise step summary..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                  />
                </div>
              </div>

              <ImageUploadField
                compact
                label={`Step ${step.step || idx + 1} Icon`}
                spec="Recommended: 128 × 128 px PNG/WebP, max 5 MB"
                imageUrl={step.iconImageUrl}
                imageAlt={step.iconImageAlt}
                onChangeUrl={(url) => updateProcessStep(idx, { iconImageUrl: url })}
                onChangeAlt={(alt) => updateProcessStep(idx, { iconImageAlt: alt })}
                onFeedback={onFeedback}
              />
            </div>
          ))}

          <button
            type="button"
            onClick={addProcessStep}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-dashed border-[#01422e] text-[#01422e] hover:bg-[#01422e]/5 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Process Step</span>
          </button>
        </div>
      </SectionCard>

      {/* SECTION 6: FOOTER CTA BANNER */}
      <SectionCard
        number="6"
        title="Footer CTA Banner"
        subtitle="Full-width Agrivedam brand green (#01422E) banner with optional background image, H2 headline, subtitle, and button."
        visible={layout.cta.visible}
        onToggleVisible={() => updateSection('cta', { visible: layout.cta.visible === false })}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Banner Heading</span>
              <TagBadge>H2 • Merriweather</TagBadge>
            </label>
            <input
              type="text"
              value={layout.cta.heading || ''}
              onChange={(e) => updateSection('cta', { heading: e.target.value })}
              placeholder="Experience True Purity in Every Meal"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 font-medium"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-2 font-bold text-gray-700 mb-1">
              <span>Subtitle</span>
              <TagBadge tone="muted">Source Sans 3</TagBadge>
            </label>
            <textarea
              rows={2}
              value={layout.cta.subtitle || ''}
              onChange={(e) => updateSection('cta', { subtitle: e.target.value })}
              placeholder="Supporting line shown under the banner heading..."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">CTA Button Label</label>
            <input
              type="text"
              value={layout.cta.buttonLabel || ''}
              onChange={(e) => updateSection('cta', { buttonLabel: e.target.value })}
              placeholder="e.g. Explore Our Products"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">CTA Button Link</label>
            <input
              type="text"
              value={layout.cta.buttonLink || ''}
              onChange={(e) => updateSection('cta', { buttonLink: e.target.value })}
              placeholder="e.g. /products"
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300"
            />
          </div>
        </div>

        <ImageUploadField
          label="Optional Background Pattern / Photo"
          spec="Recommended: 1600 × 450 px wide banner (JPG/PNG/WebP, max 5 MB)"
          imageUrl={layout.cta.backgroundImageUrl}
          imageAlt={layout.cta.backgroundImageAlt}
          onChangeUrl={(url) => updateSection('cta', { backgroundImageUrl: url })}
          onChangeAlt={(alt) => updateSection('cta', { backgroundImageAlt: alt })}
          onFeedback={onFeedback}
        />
      </SectionCard>
    </div>
  );
}
