"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import HomePageSections from '../../../components/HomePageSections';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';
import {
  DEFAULT_HOME_SECTION_ORDER,
  DESKTOP_CATALOGUE_KEYS,
  DESKTOP_SPACING_OPTIONS,
  HOME_SECTION_META,
  compressImageForUpload,
  createEmptyHomeLayout,
  cropStyle,
  mergeHomeLayout,
  resolveCatalogueProducts,
} from '../../../lib/homeLayout';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Crop,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Layers,
  Monitor,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';

const MAX_IMG_BYTES = 5 * 1024 * 1024;

function ImgUpload({ label, spec, url, onChange, onFeedback, maxWidth = 1800, compact = false }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;
    if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(rawFile.type)) {
      onFeedback({ text: 'Please upload JPG, PNG, WebP, or AVIF.', type: 'error' });
      return;
    }
    try {
      setUploading(true);
      const optimized = await compressImageForUpload(rawFile, { maxWidth, quality: 0.84 });
      if (optimized.size > MAX_IMG_BYTES) {
        onFeedback({ text: `"${optimized.name}" exceeds 5 MB limit.`, type: 'error' });
        return;
      }
      const res = await api.uploadFile(optimized);
      if (res?.success && res?.url) {
        onChange(res.url);
        const savedKb = Math.round((rawFile.size - optimized.size) / 1024);
        onFeedback({
          text: `${label} uploaded${savedKb > 15 ? ` (compressed -${savedKb} KB)` : ''}!`,
          type: 'success',
        });
      } else {
        onFeedback({ text: res?.message || 'Upload failed.', type: 'error' });
      }
    } catch (err) {
      onFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`rounded-xl border border-[#dfcbba] bg-[#fcfbf9] ${compact ? 'p-2.5' : 'p-3'} space-y-2 text-xs`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-bold text-[#01422e]">{label}</span>
        {spec && (
          <span className="text-[10px] font-medium text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            {spec}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={url || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Upload or paste URL..."
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-xs"
        />
        <label className="px-2.5 py-1.5 rounded-lg border border-dashed border-[#01422e] bg-white hover:bg-[#01422e]/5 text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 flex-shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? '...' : url ? 'Replace' : 'Upload'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleFile} className="hidden" disabled={uploading} />
        </label>
        {url && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 cursor-pointer flex-shrink-0"
            title="Remove image"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {url && !compact && (
        <div className="w-28 h-16 rounded-lg overflow-hidden border border-gray-200 bg-white">
          <img src={url} alt={label} className="w-full h-full object-cover" />
        </div>
      )}
    </div>
  );
}

function CropControls({ crop, onChange, previewUrl = '', showAlign = false }) {
  const c = crop || { posX: 50, posY: 50, zoom: 1, align: 'left' };
  return (
    <div className="p-3 rounded-xl bg-white border border-gray-200 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#01422e] inline-flex items-center gap-1">
          <Crop className="w-3.5 h-3.5 text-amber-700" />
          <span>Crop, Position &amp; Alignment</span>
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        {previewUrl && (
          <div className="sm:col-span-4 aspect-[4/3] rounded-lg overflow-hidden border border-gray-200 bg-[#01422E]/10">
            <img src={previewUrl} alt="Crop preview" style={cropStyle(c)} className="w-full h-full object-cover" />
          </div>
        )}
        <div className={`${previewUrl ? 'sm:col-span-8' : 'sm:col-span-12'} grid grid-cols-1 sm:grid-cols-3 gap-2.5`}>
          <label className="block">
            <span className="text-[10px] font-bold text-gray-600 flex justify-between">X Position <span>{c.posX}%</span></span>
            <input type="range" min="0" max="100" value={c.posX} onChange={(e) => onChange({ ...c, posX: Number(e.target.value) })} className="w-full accent-[#01422e]" />
          </label>
          <label className="block">
            <span className="text-[10px] font-bold text-gray-600 flex justify-between">Y Position <span>{c.posY}%</span></span>
            <input type="range" min="0" max="100" value={c.posY} onChange={(e) => onChange({ ...c, posY: Number(e.target.value) })} className="w-full accent-[#01422e]" />
          </label>
          <label className="block">
            <span className="text-[10px] font-bold text-gray-600 flex justify-between">Zoom <span>{Number(c.zoom || 1).toFixed(2)}×</span></span>
            <input type="range" min="1" max="2" step="0.05" value={c.zoom} onChange={(e) => onChange({ ...c, zoom: Number(e.target.value) })} className="w-full accent-[#01422e]" />
          </label>
          {showAlign && (
            <div className="sm:col-span-3 flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-600">Text Align:</span>
              {['left', 'center', 'right'].map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => onChange({ ...c, align: al })}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold capitalize cursor-pointer ${
                    c.align === al ? 'bg-[#01422e] text-[#EEDCCD] border-[#01422e]' : 'bg-white text-gray-600 border-gray-300'
                  }`}
                >
                  {al}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ColorOverrides({ bgColor, textColor, onChangeBg, onChangeText }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-gray-600 w-24 flex-shrink-0">Bg Color</span>
        <input
          type="color"
          value={bgColor || '#FBF6F1'}
          onChange={(e) => onChangeBg(e.target.value)}
          className="w-8 h-7 rounded border cursor-pointer"
        />
        <input
          type="text"
          value={bgColor || ''}
          onChange={(e) => onChangeBg(e.target.value)}
          placeholder="Default"
          className="flex-1 min-w-0 px-2 py-1 rounded border border-gray-300 bg-white"
        />
        {bgColor && (
          <button type="button" onClick={() => onChangeBg('')} className="text-[10px] text-gray-500 underline cursor-pointer">
            Reset
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-semibold text-gray-600 w-24 flex-shrink-0">Text Color</span>
        <input
          type="color"
          value={textColor || '#01422E'}
          onChange={(e) => onChangeText(e.target.value)}
          className="w-8 h-7 rounded border cursor-pointer"
        />
        <input
          type="text"
          value={textColor || ''}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder="Default"
          className="flex-1 min-w-0 px-2 py-1 rounded border border-gray-300 bg-white"
        />
        {textColor && (
          <button type="button" onClick={() => onChangeText('')} className="text-[10px] text-gray-500 underline cursor-pointer">
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

function SectionPanel({ title, tag, desc, visible, onToggleVisible, children }) {
  return (
    <div className={`rounded-3xl p-5 sm:p-6 border shadow-xs space-y-4 transition ${visible !== false ? 'bg-white border-agri-cream-dark' : 'bg-stone-50 border-stone-300 opacity-80'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-sm sm:text-base text-[#01422e]">{title}</h3>
            {tag && <span className="px-2 py-0.5 rounded bg-[#01422e]/10 text-[#01422e] text-[10px] font-bold">{tag}</span>}
          </div>
          {desc && <p className="text-[11px] text-gray-500 mt-0.5">{desc}</p>}
        </div>
        <button
          type="button"
          onClick={onToggleVisible}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            visible !== false ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-gray-300 text-gray-500'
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

function DesktopCatalogueEditor({ index, secKey, sec, categories, products, productById, onUpdate }) {
  const [search, setSearch] = useState('');
  const matched = useMemo(() => resolveCatalogueProducts(sec, products), [sec, products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
    );
  }, [products, search]);

  const toggleProduct = (pid) => {
    const id = String(pid);
    const list = sec.selectedProductIds || [];
    onUpdate({
      selectedProductIds: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    });
  };

  const moveProduct = (idx, dir) => {
    const copy = [...(sec.selectedProductIds || [])];
    const target = idx + dir;
    if (target < 0 || target >= copy.length) return;
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onUpdate({ selectedProductIds: copy });
  };

  const hintExamples = ['e.g. All Products', 'e.g. Atta', 'e.g. Ghee', 'e.g. Pulses', 'e.g. Oil', 'e.g. Spices'];

  return (
    <SectionPanel
      title={`Scrollable Catalogue 0${index + 1} (${hintExamples[index] || 'Category'})`}
      tag={`All Devices • 2.5 Cards • H2 + H3 • ${matched.length} products`}
      desc="2 complete product cards and half of the 3rd card visible horizontally across Mobile, Tablet & Desktop, with smooth swipe, scroll snap, and desktop navigation arrows. Placed directly below Shop All Products."
      visible={sec.visible}
      onToggleVisible={() => onUpdate({ visible: sec.visible === false })}
    >
      <ColorOverrides
        bgColor={sec.bgColor}
        textColor={sec.textColor}
        onChangeBg={(bgColor) => onUpdate({ bgColor })}
        onChangeText={(textColor) => onUpdate({ textColor })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-bold text-gray-700 mb-1">Section Heading (H2)</label>
          <input
            type="text"
            value={sec.heading || ''}
            onChange={(e) => onUpdate({ heading: e.target.value })}
            placeholder={`Heading (${hintExamples[index] || 'H2'})`}
            className="w-full px-3 py-2 rounded-xl border border-gray-300 font-semibold"
          />
        </div>
        <div>
          <label className="block font-bold text-gray-700 mb-1">Desktop Vertical Spacing</label>
          <select
            value={sec.spacingY || 'compact'}
            onChange={(e) => onUpdate({ spacingY: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
          >
            {DESKTOP_SPACING_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-bold text-gray-700 mb-1">Max Products Shown</label>
          <input
            type="number"
            min={1}
            max={24}
            value={sec.maxItems ?? 10}
            onChange={(e) => {
              const raw = e.target.value;
              onUpdate({ maxItems: raw === '' ? '' : Math.min(24, Math.max(1, Number(raw) || 1)) });
            }}
            className="w-full px-3 py-2 rounded-xl border border-gray-300"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block font-bold text-gray-700 mb-1">Short Description</label>
          <input
            type="text"
            value={sec.description || ''}
            onChange={(e) => onUpdate({ description: e.target.value })}
            placeholder="Brief subtitle below section heading (optional)"
            className="w-full px-3 py-2 rounded-xl border border-gray-300"
          />
        </div>
        <div>
          <label className="block font-bold text-gray-700 mb-1">View All Button Label</label>
          <input
            type="text"
            value={sec.viewAllText || ''}
            onChange={(e) => onUpdate({ viewAllText: e.target.value })}
            placeholder="e.g. View All"
            className="w-full px-3 py-2 rounded-xl border border-gray-300"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-bold text-gray-700 mb-1">View All Link URL</label>
          <input
            type="text"
            value={sec.viewAllLink || ''}
            onChange={(e) => onUpdate({ viewAllLink: e.target.value })}
            placeholder="/products?category=..."
            className="w-full px-3 py-2 rounded-xl border border-gray-300"
          />
        </div>
      </div>

      {/* Product Source Mode: All Products vs Auto by Category vs Manual */}
      <div className="p-3.5 rounded-2xl bg-[#fbf8f5] border border-[#dfcbba] space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#01422e]">Product Source</span>
          <div className="inline-flex flex-wrap rounded-xl bg-white border border-gray-200 p-0.5">
            <button
              type="button"
              onClick={() => onUpdate({ mode: 'all', ...(sec.viewAllLink ? {} : { viewAllLink: '/products' }) })}
              className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                sec.mode === 'all' ? 'bg-[#01422e] text-[#EEDCCD]' : 'text-gray-600'
              }`}
            >
              All Products (Priority)
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ mode: 'auto' })}
              className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                sec.mode === 'auto' || (!sec.mode) ? 'bg-[#01422e] text-[#EEDCCD]' : 'text-gray-600'
              }`}
            >
              Auto (By Category)
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ mode: 'manual' })}
              className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                sec.mode === 'manual' ? 'bg-[#01422e] text-[#EEDCCD]' : 'text-gray-600'
              }`}
            >
              Manual Selection &amp; Order
            </button>
          </div>
        </div>

        {sec.mode === 'all' ? (
          <div className="space-y-2.5">
            <p className="text-[11px] text-gray-600">
              Displays all active products sorted by pinned order below ({matched.length} shown), then default priority keywords (Ghee, High Protein Atta, Multigrain Atta), then remaining.
            </p>
            {(sec.selectedProductIds || []).filter((pid) => productById.has(String(pid))).length > 0 && (
              <div className="p-2.5 rounded-xl bg-white border border-gray-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#01422e]">
                    Pinned Priority ({(sec.selectedProductIds || []).filter((pid) => productById.has(String(pid))).length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ selectedProductIds: [] })}
                    className="text-red-600 underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                {(sec.selectedProductIds || []).map((pid, idx) => {
                  const p = productById.get(String(pid));
                  if (!p) return null;
                  return (
                    <div key={`${secKey}-all-${pid}`} className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-stone-50 border border-gray-200">
                      <span className="truncate"><strong className="text-[#01422e] mr-1.5">{idx + 1}.</strong>{p.name}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveProduct(idx, -1)} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                        <button type="button" onClick={() => moveProduct(idx, 1)} className="p-1 rounded border bg-white cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                        <button type="button" onClick={() => toggleProduct(pid)} className="p-1 rounded bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products to pin first in priority order..."
              className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
            />
            <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {filtered.map((p) => {
                const pid = String(p._id || p.id);
                const picked = (sec.selectedProductIds || []).includes(pid);
                return (
                  <button
                    key={`${secKey}-allpick-${pid}`}
                    type="button"
                    onClick={() => toggleProduct(pid)}
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer ${
                      picked ? 'border-[#01422e] bg-[#01422e]/10 text-[#01422e] font-bold' : 'border-gray-200 bg-white text-gray-700'
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    {picked && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ) : sec.mode !== 'manual' ? (
          <div className="space-y-2">
            <label className="block font-semibold text-gray-700">Fetch Products From Category</label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sec.categoryName || ''}
                onChange={(e) => {
                  const name = e.target.value;
                  const prevAuto = sec.categoryName ? `/products?category=${encodeURIComponent(sec.categoryName)}` : '';
                  const shouldUpdateLink = !sec.viewAllLink || sec.viewAllLink === prevAuto;
                  onUpdate({
                    categoryName: name,
                    ...(shouldUpdateLink ? { viewAllLink: name ? `/products?category=${encodeURIComponent(name)}` : '' } : {}),
                  });
                }}
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-gray-300 bg-white"
              >
                <option value="">— Select category —</option>
                {categories.map((c) => (
                  <option key={c._id || c.name} value={c.name || ''}>
                    {c.name}
                  </option>
                ))}
              </select>
              <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                {matched.length} matching
              </span>
            </div>
            <p className="text-[11px] text-gray-500">
              Automatically displays products assigned to the selected category in your product database.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {(sec.selectedProductIds || []).length > 0 && (
              <div className="p-2.5 rounded-xl bg-white border border-gray-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#01422e]">
                    Selected Order ({(sec.selectedProductIds || []).filter((pid) => productById.has(String(pid))).length})
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ selectedProductIds: [] })}
                    className="text-red-600 underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                {sec.selectedProductIds.map((pid, idx) => {
                  const p = productById.get(String(pid));
                  if (!p) return null;
                  return (
                    <div key={`${secKey}-${pid}`} className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-stone-50 border border-gray-200">
                      <span className="truncate"><strong className="text-[#01422e] mr-1.5">{idx + 1}.</strong>{p.name}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveProduct(idx, -1)} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                        <button type="button" onClick={() => moveProduct(idx, 1)} className="p-1 rounded border bg-white cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                        <button type="button" onClick={() => toggleProduct(pid)} className="p-1 rounded bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products to add/remove..."
              className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
            />
            <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {filtered.map((p) => {
                const pid = String(p._id || p.id);
                const picked = (sec.selectedProductIds || []).includes(pid);
                return (
                  <button
                    key={`${secKey}-pick-${pid}`}
                    type="button"
                    onClick={() => toggleProduct(pid)}
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer ${
                      picked ? 'border-[#01422e] bg-[#01422e]/10 text-[#01422e] font-bold' : 'border-gray-200 bg-white text-gray-700'
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    {picked && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </SectionPanel>
  );
}

export default function AdminHomeLayoutPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canView = isHead || canAccessModule('content');
  const canEdit = isHead || canPerformAction('content', 'edit');

  const [layout, setLayout] = useState(() => createEmptyHomeLayout());
  const [mobileLayout, setMobileLayout] = useState(null);
  const [heroSlides, setHeroSlides] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [videoReviews, setVideoReviews] = useState([]);
  const [hasDraft, setHasDraft] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const [dragKey, setDragKey] = useState(null);
  const [productSearch, setProductSearch] = useState('');

  // Interactive preview modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [previewTheme, setPreviewTheme] = useState('light');

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [offerRes, catRes, prodRes, revRes, heroRes] = await Promise.all([
          api.getOfferSettings().catch(() => null),
          api.getCategories().catch(() => null),
          api.getProducts().catch(() => null),
          api.getHomeReviews().catch(() => null),
          api.getHeroSlides().catch(() => null),
        ]);
        if (Array.isArray(heroRes?.slides)) setHeroSlides(heroRes.slides.filter((s) => s.isActive !== false));
        if (offerRes?.settings) {
          if (offerRes.settings.mobileLayout) {
            setMobileLayout(offerRes.settings.mobileLayout);
          }
          if (offerRes.settings.homeLayoutDraft) {
            setHasDraft(true);
            setLayout(mergeHomeLayout(offerRes.settings.homeLayoutDraft));
          } else {
            setLayout(mergeHomeLayout(offerRes.settings.homeLayout));
          }
        }
        if (Array.isArray(catRes?.categories)) setCategories(catRes.categories);
        if (Array.isArray(prodRes?.products)) setProducts(prodRes.products.filter((p) => p.status !== 'draft'));
        if (revRes?.success) {
          setReviews(Array.isArray(revRes.reviews) ? revRes.reviews : []);
          setVideoReviews(Array.isArray(revRes.videoReviews) ? revRes.videoReviews : []);
        }
      } catch (err) {
        setFeedback({ text: 'Load error: ' + err.message, type: 'error' });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const updateSec = (secKey, patch) => {
    setLayout((prev) => ({ ...prev, [secKey]: { ...prev[secKey], ...patch } }));
  };

  const handleSave = async (mode = 'publish') => {
    if (!canEdit) return;
    try {
      setSaving(true);
      const normalized = mergeHomeLayout(layout);
      const payload =
        mode === 'draft'
          ? { homeLayoutDraft: normalized }
          : { homeLayout: normalized, homeLayoutDraft: null };
      const res = await api.updateOfferSettings(payload);
      if (res?.success) {
        setHasDraft(mode === 'draft');
        setFeedback({
          text: mode === 'draft' ? 'Homepage draft saved! Open Preview to review.' : 'Homepage layout & SEO published live!',
          type: 'success',
        });
      } else {
        setFeedback({ text: res?.message || 'Save failed.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Save failed: ' + err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const moveOrder = (idx, dir) => {
    setLayout((prev) => {
      const order = [...(prev.sectionOrder || DEFAULT_HOME_SECTION_ORDER)];
      const target = idx + dir;
      if (target < 0 || target >= order.length) return prev;
      [order[idx], order[target]] = [order[target], order[idx]];
      return { ...prev, sectionOrder: order };
    });
  };

  const handleDropOrder = (targetKey) => {
    if (!dragKey || dragKey === targetKey) return;
    setLayout((prev) => {
      const order = [...(prev.sectionOrder || DEFAULT_HOME_SECTION_ORDER)];
      const from = order.indexOf(dragKey);
      const to = order.indexOf(targetKey);
      if (from < 0 || to < 0) return prev;
      order.splice(from, 1);
      order.splice(to, 0, dragKey);
      return { ...prev, sectionOrder: order };
    });
    setDragKey(null);
  };

  const productById = useMemo(() => {
    const m = new Map();
    products.forEach((p) => m.set(String(p._id || p.id), p));
    return m;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => String(p.name || '').toLowerCase().includes(q) || String(p.category || '').toLowerCase().includes(q));
  }, [products, productSearch]);

  const togglePriorityProduct = (pid) => {
    const id = String(pid);
    const list = layout.allProducts.priorityProductIds || [];
    updateSec('allProducts', {
      priorityProductIds: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    });
  };

  const movePriorityProduct = (idx, dir) => {
    const copy = [...(layout.allProducts.priorityProductIds || [])];
    const target = idx + dir;
    if (target < 0 || target >= copy.length) return;
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateSec('allProducts', { priorityProductIds: copy });
  };

  const syncCategories = () => {
    const synced = categories
      .slice()
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
      .map((c, idx) => ({
        id: `hcat_${c._id || idx}`,
        categoryId: String(c._id || ''),
        name: c.name || '',
        imageUrl: '',
        imageAlt: '',
        link: `/products?category=${encodeURIComponent(c.name || '')}`,
        order: idx,
        visible: c.isActive !== false,
      }));
    updateSec('categories', { customItems: synced });
    setFeedback({ text: 'Synced live categories for homepage ordering & ALT text.', type: 'success' });
  };

  const updateCardList = (secKey, idx, patch) => {
    updateSec(secKey, {
      cards: layout[secKey].cards.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    });
  };

  if (!canView) {
    return <ModuleAccessDenied moduleTitle="Homepage Layout & SEO Builder" />;
  }

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-24">
      <AdminHeader
        title="Homepage Layout & SEO Builder"
        subtitle="Control section ordering, hero height, shared Shop by Category row, Shop All Products, 6 independent 2.5-card scrollable catalogues across all devices, media, colors, FAQs, and SEO metadata. Zero hardcoded content."
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Sticky Save / Preview Bar */}
        <div className="bg-white rounded-2xl border border-agri-cream-dark p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-[#01422e]">Server-Rendered SEO Homepage (`/`)</span>
            {hasDraft && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                Draft Pending
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" target="_blank" className="px-3 py-2 text-xs font-bold text-[#01422e] hover:underline">
              View Live ↗
            </Link>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-[#01422e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Desktop / Mobile</span>
            </button>
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => handleSave('draft')}
                  disabled={saving}
                  className="px-3.5 py-2 rounded-xl border border-[#dfcbba] bg-[#f5efe6] hover:bg-[#ebdecb] text-[#01422e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('publish')}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#F5B91E] hover:brightness-95 text-[#01422E] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Publish Live</span>
                </button>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-gray-500">Loading homepage builder...</div>
        ) : (
          <div className="space-y-6">
            {/* SEO DASHBOARD CARD */}
            <div className="bg-white rounded-3xl p-5 sm:p-7 border border-agri-cream-dark shadow-xs space-y-4">
              <div className="pb-3 border-b border-gray-100">
                <h3 className="font-bold text-base text-[#01422e] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-700" />
                  <span>SEO &amp; Structured Data Settings</span>
                </h3>
                <p className="text-xs text-gray-500">Powers SSR meta tags, canonical URL, Open Graph, Twitter Card, Organization, WebSite &amp; FAQPage JSON-LD.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="flex justify-between font-bold text-gray-700 mb-1">
                    <span>Meta Title</span>
                    <span className="text-gray-400">{(layout.seo.metaTitle || '').length}/60</span>
                  </label>
                  <input type="text" value={layout.seo.metaTitle || ''} onChange={(e) => updateSec('seo', { metaTitle: e.target.value })} placeholder="Agrivedam | A2 Bilona Cow Ghee, High Protein Atta & Organic Staples" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Canonical URL</label>
                  <input type="text" value={layout.seo.canonicalUrl || ''} onChange={(e) => updateSec('seo', { canonicalUrl: e.target.value })} placeholder="/" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div className="md:col-span-2">
                  <label className="flex justify-between font-bold text-gray-700 mb-1">
                    <span>Meta Description</span>
                    <span className="text-gray-400">{(layout.seo.metaDescription || '').length}/160</span>
                  </label>
                  <textarea rows={2} value={layout.seo.metaDescription || ''} onChange={(e) => updateSec('seo', { metaDescription: e.target.value })} placeholder="Concise search snippet (120–160 characters)..." className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Open Graph Title</label>
                  <input type="text" value={layout.seo.ogTitle || ''} onChange={(e) => updateSec('seo', { ogTitle: e.target.value })} placeholder="Defaults to Meta Title" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Meta Keywords (comma-separated)</label>
                  <input type="text" value={layout.seo.metaKeywords || ''} onChange={(e) => updateSec('seo', { metaKeywords: e.target.value })} placeholder="A2 bilona ghee, high protein atta, multigrain atta..." className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Open Graph Description</label>
                  <textarea rows={2} value={layout.seo.ogDescription || ''} onChange={(e) => updateSec('seo', { ogDescription: e.target.value })} placeholder="Defaults to Meta Description" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
              </div>
              <ImgUpload label="Open Graph Share Image" spec="1200 × 630 px (auto WebP)" url={layout.seo.ogImageUrl} onChange={(ogImageUrl) => updateSec('seo', { ogImageUrl })} onFeedback={setFeedback} maxWidth={1200} />

              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-0.5">
                <p className="text-[10px] font-bold uppercase text-gray-500 flex items-center gap-1"><Search className="w-3 h-3" /> Search Snippet Preview</p>
                <p className="text-xs text-emerald-800 truncate">agrivedam.com{layout.seo.canonicalUrl || '/'}</p>
                <p className="text-sm font-semibold text-blue-800 truncate">{layout.seo.metaTitle || layout.hero.slides[0]?.heading || 'Agrivedam'}</p>
                <p className="text-xs text-gray-600 line-clamp-2">{layout.seo.metaDescription || layout.hero.slides[0]?.description || 'Enter a meta description to preview search snippet.'}</p>
              </div>
            </div>

            {/* BRAND COLORS & TYPOGRAPHY */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-[#01422e] flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-amber-700" />
                <span>Design System Tokens (Matches About Us Page)</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  ['primaryGreen', 'Primary Green'],
                  ['brandCream', 'Brand Cream'],
                  ['ctaGold', 'CTA Gold'],
                  ['darkBg', 'Dark Mode Canvas'],
                ].map(([field, label]) => (
                  <div key={field} className="space-y-1">
                    <label className="block font-bold text-gray-700">{label}</label>
                    <div className="flex items-center gap-1.5">
                      <input type="color" value={layout.theme[field] || '#01422E'} onChange={(e) => updateSec('theme', { [field]: e.target.value })} className="w-8 h-7 rounded border cursor-pointer" />
                      <input type="text" value={layout.theme[field] || ''} onChange={(e) => updateSec('theme', { [field]: e.target.value })} className="flex-1 min-w-0 px-2 py-1 rounded border border-gray-300" />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-gray-500">Headings: <strong>Merriweather (Medium/Bold)</strong> • Body: <strong>Source Sans 3</strong></p>
            </div>

            {/* DRAG-AND-DROP SECTION ORDER */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-3">
              <div className="pb-2 border-b border-gray-100">
                <h3 className="font-bold text-sm text-[#01422e] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-amber-700" />
                  <span>Section Ordering &amp; Visibility (Drag &amp; Drop)</span>
                </h3>
                <p className="text-[11px] text-gray-500">Header/Navbar and Footer stay pinned. Drag to reorder sections across desktop and tablet (default: Hero → Shop by Category → Shop All Products → 6 Scrollable Catalogues → remaining sections).</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {layout.sectionOrder.map((key, idx) => (
                  <div
                    key={key}
                    draggable
                    onDragStart={() => setDragKey(key)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOrder(key)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border cursor-grab active:cursor-grabbing ${dragKey === key ? 'border-[#01422e] bg-[#EEDCCD]/40' : 'border-[#dfcbba] bg-[#fcfbf9]'}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#01422e] text-[#EEDCCD]">{idx + 1}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#01422e] truncate">{HOME_SECTION_META[key]?.label}</p>
                        <p className="text-[10px] text-gray-500 truncate">{HOME_SECTION_META[key]?.tag} — {HOME_SECTION_META[key]?.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button type="button" onClick={() => moveOrder(idx, -1)} disabled={idx === 0} className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                      <button type="button" onClick={() => moveOrder(idx, 1)} disabled={idx === layout.sectionOrder.length - 1} className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                      <button
                        type="button"
                        onClick={() => updateSec(key, { visible: layout[key].visible === false })}
                        className={`p-1 rounded border cursor-pointer ${layout[key].visible !== false ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-gray-300 text-gray-400'}`}
                        title="Toggle visibility"
                      >
                        {layout[key].visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 03. HERO BANNER — Managed Exclusively in Hero Sliders */}
            <SectionPanel
              title="Hero Banner Carousel"
              tag="Managed in Hero Slider"
              desc="Upload and manage Desktop & Mobile Hero Banners only under Hero Slider. Adjust desktop banner height below (< 1600 × 450 px)."
              visible={layout.hero.visible}
              onToggleVisible={() => updateSec('hero', { visible: layout.hero.visible === false })}
            >
              <ColorOverrides bgColor={layout.hero.bgColor} textColor={layout.hero.textColor} onChangeBg={(bgColor) => updateSec('hero', { bgColor })} onChangeText={(textColor) => updateSec('hero', { textColor })} />
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <label className="flex items-center gap-3 flex-1 min-w-[240px]">
                  <span className="font-bold text-[#01422e] whitespace-nowrap">Desktop Max Height:</span>
                  <input
                    type="range"
                    min="280"
                    max="440"
                    step="10"
                    value={Number(layout.hero.desktopMaxHeight) || 380}
                    onChange={(e) => updateSec('hero', { desktopMaxHeight: Number(e.target.value) })}
                    className="flex-1 accent-[#01422e]"
                  />
                  <span className="font-bold text-[#01422e] w-14 text-right">{Number(layout.hero.desktopMaxHeight) || 380} px</span>
                </label>
                <span className="text-[11px] text-gray-500">Recommended &lt; 1600 × 450 px (desktop only)</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#EEDCCD]/40 border border-[#01422e]/20 flex flex-wrap items-center justify-between gap-3 text-xs text-[#01422e]">
                <p>Desktop and Mobile hero banner uploads are centralized in <strong>Hero Slider</strong> so there is only one place to upload hero banners.</p>
                <Link href="/admin/hero" className="px-4 py-2 rounded-xl bg-[#01422e] text-[#EEDCCD] font-bold whitespace-nowrap">
                  Open Hero Slider →
                </Link>
              </div>
            </SectionPanel>

            {/* 04. OUR SIGNATURE PRODUCTS (3 Cards) */}
            <SectionPanel
              title="04. Our Signature Products"
              tag="H2 + H3 × 3"
              desc="Desktop: 3 per row • Mobile: Horizontal swipe carousel."
              visible={layout.signatureProducts.visible}
              onToggleVisible={() => updateSec('signatureProducts', { visible: layout.signatureProducts.visible === false })}
            >
              <ColorOverrides bgColor={layout.signatureProducts.bgColor} textColor={layout.signatureProducts.textColor} onChangeBg={(bgColor) => updateSec('signatureProducts', { bgColor })} onChangeText={(textColor) => updateSec('signatureProducts', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input type="text" value={layout.signatureProducts.eyebrow || ''} onChange={(e) => updateSec('signatureProducts', { eyebrow: e.target.value })} placeholder="Eyebrow (optional)" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.signatureProducts.heading || ''} onChange={(e) => updateSec('signatureProducts', { heading: e.target.value })} placeholder="Our Signature Products (H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
              </div>
              <div className="space-y-3">
                {layout.signatureProducts.cards.map((card, idx) => {
                  const ph = idx === 0 ? 'A2 Bilona Cow Ghee' : idx === 1 ? 'High Protein Atta' : 'Multigrain Atta';
                  return (
                    <div key={card.id || idx} className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fbf8f5]/70 space-y-3 text-xs">
                      <span className="font-bold text-[#01422e]">Signature Card {idx + 1} (H3)</span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <ImgUpload compact label="Desktop Image" spec="800 × 800 px" url={card.desktopImageUrl} onChange={(desktopImageUrl) => updateCardList('signatureProducts', idx, { desktopImageUrl })} onFeedback={setFeedback} maxWidth={1000} />
                        <ImgUpload compact label="Mobile Image" spec="600 × 600 px" url={card.mobileImageUrl} onChange={(mobileImageUrl) => updateCardList('signatureProducts', idx, { mobileImageUrl })} onFeedback={setFeedback} maxWidth={800} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input type="text" value={card.title || ''} onChange={(e) => updateCardList('signatureProducts', idx, { title: e.target.value })} placeholder={`${ph} (H3)`} className="px-3 py-2 rounded-xl border border-gray-300 bg-white font-semibold" />
                        <input type="text" value={card.imageAlt || ''} onChange={(e) => updateCardList('signatureProducts', idx, { imageAlt: e.target.value })} placeholder="Image ALT text" className="px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                        <textarea rows={2} value={card.description || ''} onChange={(e) => updateCardList('signatureProducts', idx, { description: e.target.value })} placeholder="Short description..." className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                        <input type="text" value={card.ctaText || ''} onChange={(e) => updateCardList('signatureProducts', idx, { ctaText: e.target.value })} placeholder="Shop Now" className="px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                        <input type="text" value={card.ctaLink || ''} onChange={(e) => updateCardList('signatureProducts', idx, { ctaLink: e.target.value })} placeholder="/products/..." className="px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionPanel>

            {/* 05. WHY CHOOSE AGRIVEDAM */}
            <SectionPanel
              title="05. Why Choose Agrivedam"
              tag="H2 + H3 × 4"
              desc="Four uploadable feature icons with titles and descriptions."
              visible={layout.whyChoose.visible}
              onToggleVisible={() => updateSec('whyChoose', { visible: layout.whyChoose.visible === false })}
            >
              <ColorOverrides bgColor={layout.whyChoose.bgColor} textColor={layout.whyChoose.textColor} onChangeBg={(bgColor) => updateSec('whyChoose', { bgColor })} onChangeText={(textColor) => updateSec('whyChoose', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input type="text" value={layout.whyChoose.eyebrow || ''} onChange={(e) => updateSec('whyChoose', { eyebrow: e.target.value })} placeholder="Eyebrow (optional)" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.whyChoose.heading || ''} onChange={(e) => updateSec('whyChoose', { heading: e.target.value })} placeholder="Why Choose Agrivedam (H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {layout.whyChoose.items.map((item, idx) => (
                  <div key={item.id || idx} className="p-3 rounded-2xl border border-[#dfcbba] bg-[#fbf8f5]/70 space-y-2 text-xs">
                    <span className="font-bold text-[#01422e]">Feature {idx + 1} (H3)</span>
                    <ImgUpload compact label="Icon Image" spec="128 × 128 px" url={item.iconUrl} onChange={(iconUrl) => updateSec('whyChoose', { items: layout.whyChoose.items.map((it, i) => (i === idx ? { ...it, iconUrl } : it)) })} onFeedback={setFeedback} maxWidth={256} />
                    <input type="text" value={item.title || ''} onChange={(e) => updateSec('whyChoose', { items: layout.whyChoose.items.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)) })} placeholder={['Farm Sourcing', 'Traditional Bilona', 'Stone Milling', 'Quality Checks'][idx] || 'Feature Title'} className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-semibold" />
                    <input type="text" value={item.description || ''} onChange={(e) => updateSec('whyChoose', { items: layout.whyChoose.items.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)) })} placeholder="Short description..." className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white" />
                    <input type="text" value={item.iconAlt || ''} onChange={(e) => updateSec('whyChoose', { items: layout.whyChoose.items.map((it, i) => (i === idx ? { ...it, iconAlt: e.target.value } : it)) })} placeholder="Icon ALT text" className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white" />
                  </div>
                ))}
              </div>
            </SectionPanel>

            {/* 06. SHOP BY CATEGORY — Common Manager across Mobile, Tablet & Desktop */}
            <SectionPanel
              title="Shop by Category (Common — All Devices)"
              tag="H2 • Mobile 3.5 • Tablet 4.5 • Desktop 6"
              desc="Automatically reuses the common categories, images, ALT text, and drag-and-drop ordering managed in Mobile Layout Builder (no duplicate uploads)."
              visible={layout.categories.visible}
              onToggleVisible={() => updateSec('categories', { visible: layout.categories.visible === false })}
            >
              <ColorOverrides bgColor={layout.categories.bgColor} textColor={layout.categories.textColor} onChangeBg={(bgColor) => updateSec('categories', { bgColor })} onChangeText={(textColor) => updateSec('categories', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input type="text" value={layout.categories.eyebrow || ''} onChange={(e) => updateSec('categories', { eyebrow: e.target.value })} placeholder="Eyebrow (optional)" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.categories.heading || ''} onChange={(e) => updateSec('categories', { heading: e.target.value })} placeholder="Heading override (optional H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
                <input type="text" value={layout.categories.subtitle || ''} onChange={(e) => updateSec('categories', { subtitle: e.target.value })} placeholder="Subtitle (optional)" className="px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              <div className="p-4 rounded-2xl bg-[#EEDCCD]/40 border border-[#01422e]/20 flex flex-wrap items-center justify-between gap-3 text-xs text-[#01422e]">
                <p>Manage category names, links, ALT text, drag-and-drop ordering, common images, and optional Tablet/Desktop overrides in one place.</p>
                <Link href="/admin/mobile-layout" className="px-4 py-2 rounded-xl bg-[#01422e] text-[#EEDCCD] font-bold whitespace-nowrap">
                  Open Common Category Manager →
                </Link>
              </div>
            </SectionPanel>

            {/* SIX INDEPENDENT SCROLLABLE PRODUCT CATALOGUES (01..06) — 2.5 visible across Mobile, Tablet & Desktop */}
            {DESKTOP_CATALOGUE_KEYS.map((catKey, idx) => (
              <DesktopCatalogueEditor
                key={catKey}
                index={idx}
                secKey={catKey}
                sec={layout[catKey]}
                categories={categories}
                products={products}
                productById={productById}
                onUpdate={(patch) => updateSec(catKey, patch)}
              />
            ))}

            {/* 07. FEATURED SPOTLIGHT & 10. KNOW YOUR FARMER */}
            {[
              { key: 'featuredSpotlight', title: '07. A2 Bilona Cow Ghee Spotlight', placeholder: 'A2 Bilona Cow Ghee' },
              { key: 'knowYourFarmer', title: '10. Know Your Farmer', placeholder: 'Know Your Farmer' },
            ].map(({ key, title, placeholder }) => {
              const sec = layout[key];
              return (
                <SectionPanel
                  key={key}
                  title={title}
                  tag="H2"
                  desc="Dedicated split image & sourcing/story content section."
                  visible={sec.visible}
                  onToggleVisible={() => updateSec(key, { visible: sec.visible === false })}
                >
                  <ColorOverrides bgColor={sec.bgColor} textColor={sec.textColor} onChangeBg={(bgColor) => updateSec(key, { bgColor })} onChangeText={(textColor) => updateSec(key, { textColor })} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <ImgUpload label="Desktop Image" spec="1000 × 750 px (4:3)" url={sec.desktopImageUrl} onChange={(desktopImageUrl) => updateSec(key, { desktopImageUrl })} onFeedback={setFeedback} maxWidth={1200} />
                    <ImgUpload label="Mobile Image" spec="800 × 600 px (4:3)" url={sec.mobileImageUrl} onChange={(mobileImageUrl) => updateSec(key, { mobileImageUrl })} onFeedback={setFeedback} maxWidth={1000} />
                  </div>
                  <CropControls crop={sec.cropConfig} previewUrl={sec.desktopImageUrl || sec.mobileImageUrl} onChange={(cropConfig) => updateSec(key, { cropConfig })} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input type="text" value={sec.eyebrow || ''} onChange={(e) => updateSec(key, { eyebrow: e.target.value })} placeholder="Eyebrow" className="px-3 py-2 rounded-xl border border-gray-300" />
                    <select value={sec.imageSide || 'right'} onChange={(e) => updateSec(key, { imageSide: e.target.value })} className="px-3 py-2 rounded-xl border border-gray-300 bg-white">
                      <option value="left">Image Left / Text Right</option>
                      <option value="right">Text Left / Image Right</option>
                    </select>
                    <input type="text" value={sec.heading || ''} onChange={(e) => updateSec(key, { heading: e.target.value })} placeholder={`${placeholder} (H2)`} className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
                    <textarea rows={3} value={sec.description || ''} onChange={(e) => updateSec(key, { description: e.target.value })} placeholder="Description / details..." className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300" />
                    <input type="text" value={sec.imageAlt || ''} onChange={(e) => updateSec(key, { imageAlt: e.target.value })} placeholder="Image ALT text (SEO)" className="px-3 py-2 rounded-xl border border-gray-300" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" value={sec.ctaText || ''} onChange={(e) => updateSec(key, { ctaText: e.target.value })} placeholder="CTA Label" className="px-3 py-2 rounded-xl border border-gray-300" />
                      <input type="text" value={sec.ctaLink || ''} onChange={(e) => updateSec(key, { ctaLink: e.target.value })} placeholder="/products or /know-your-farms" className="px-3 py-2 rounded-xl border border-gray-300" />
                    </div>
                  </div>
                </SectionPanel>
              );
            })}

            {/* 08. EXPLORE OUR ATTA RANGE (2 Cards) */}
            <SectionPanel
              title="08. Explore Our Atta Range"
              tag="H2 + H3 × 2"
              desc="Two side-by-side product cards."
              visible={layout.attaRange.visible}
              onToggleVisible={() => updateSec('attaRange', { visible: layout.attaRange.visible === false })}
            >
              <ColorOverrides bgColor={layout.attaRange.bgColor} textColor={layout.attaRange.textColor} onChangeBg={(bgColor) => updateSec('attaRange', { bgColor })} onChangeText={(textColor) => updateSec('attaRange', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input type="text" value={layout.attaRange.eyebrow || ''} onChange={(e) => updateSec('attaRange', { eyebrow: e.target.value })} placeholder="Eyebrow" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.attaRange.heading || ''} onChange={(e) => updateSec('attaRange', { heading: e.target.value })} placeholder="Explore Our Atta Range (H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {layout.attaRange.cards.map((card, idx) => (
                  <div key={card.id || idx} className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fbf8f5]/70 space-y-2.5 text-xs">
                    <span className="font-bold text-[#01422e]">Atta Card {idx + 1} (H3)</span>
                    <ImgUpload compact label="Desktop Image" spec="1000 × 750 px" url={card.desktopImageUrl} onChange={(desktopImageUrl) => updateCardList('attaRange', idx, { desktopImageUrl })} onFeedback={setFeedback} maxWidth={1200} />
                    <ImgUpload compact label="Mobile Image" spec="800 × 600 px" url={card.mobileImageUrl} onChange={(mobileImageUrl) => updateCardList('attaRange', idx, { mobileImageUrl })} onFeedback={setFeedback} maxWidth={900} />
                    <input type="text" value={card.title || ''} onChange={(e) => updateCardList('attaRange', idx, { title: e.target.value })} placeholder={idx === 0 ? 'High Protein Atta (H3)' : 'Multigrain Atta (H3)'} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-semibold" />
                    <textarea rows={2} value={card.description || ''} onChange={(e) => updateCardList('attaRange', idx, { description: e.target.value })} placeholder="Description..." className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    <input type="text" value={card.imageAlt || ''} onChange={(e) => updateCardList('attaRange', idx, { imageAlt: e.target.value })} placeholder="ALT text" className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" value={card.ctaText || ''} onChange={(e) => updateCardList('attaRange', idx, { ctaText: e.target.value })} placeholder="Shop Now" className="px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                      <input type="text" value={card.ctaLink || ''} onChange={(e) => updateCardList('attaRange', idx, { ctaLink: e.target.value })} placeholder="/products/..." className="px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    </div>
                  </div>
                ))}
              </div>
            </SectionPanel>

            {/* 09. ALL PRODUCTS (PRIORITY-BASED LISTING) */}
            <SectionPanel
              title="09. All Products (Priority-Based Listing)"
              tag="H2 + H3"
              desc="Desktop: 4/row • Mobile: 2/row. Default priority: 1. A2 Bilona Cow Ghee, 2. High Protein Atta, 3. Multigrain Atta, 4. Remaining."
              visible={layout.allProducts.visible}
              onToggleVisible={() => updateSec('allProducts', { visible: layout.allProducts.visible === false })}
            >
              <ColorOverrides bgColor={layout.allProducts.bgColor} textColor={layout.allProducts.textColor} onChangeBg={(bgColor) => updateSec('allProducts', { bgColor })} onChangeText={(textColor) => updateSec('allProducts', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input type="text" value={layout.allProducts.eyebrow || ''} onChange={(e) => updateSec('allProducts', { eyebrow: e.target.value })} placeholder="Eyebrow" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.allProducts.heading || ''} onChange={(e) => updateSec('allProducts', { heading: e.target.value })} placeholder="All Products (H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
                <input type="number" min={2} max={40} value={layout.allProducts.maxItems || 12} onChange={(e) => updateSec('allProducts', { maxItems: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.allProducts.subtitle || ''} onChange={(e) => updateSec('allProducts', { subtitle: e.target.value })} placeholder="Subtitle" className="sm:col-span-3 px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.allProducts.viewAllText || ''} onChange={(e) => updateSec('allProducts', { viewAllText: e.target.value })} placeholder="View All Products" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.allProducts.viewAllLink || ''} onChange={(e) => updateSec('allProducts', { viewAllLink: e.target.value })} placeholder="/products" className="px-3 py-2 rounded-xl border border-gray-300" />
              </div>

              {layout.allProducts.priorityProductIds.length > 0 && (
                <div className="p-3 rounded-2xl bg-[#EEDCCD]/40 border border-[#dfcbba] space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-[#01422e]">Priority Order ({layout.allProducts.priorityProductIds.length})</span>
                    <button type="button" onClick={() => updateSec('allProducts', { priorityProductIds: [] })} className="text-red-600 underline cursor-pointer">Clear</button>
                  </div>
                  {layout.allProducts.priorityProductIds.map((pid, idx) => {
                    const p = productById.get(String(pid));
                    if (!p) return null;
                    return (
                      <div key={pid} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-gray-200">
                        <span className="truncate"><strong className="text-[#01422e] mr-1.5">{idx + 1}.</strong>{p.name}</span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => movePriorityProduct(idx, -1)} className="p-1 rounded border cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                          <button type="button" onClick={() => movePriorityProduct(idx, 1)} className="p-1 rounded border cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                          <button type="button" onClick={() => togglePriorityProduct(pid)} className="p-1 rounded bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2 text-xs">
                <input type="text" value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="Search products to pin in priority order..." className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {filteredProducts.map((p) => {
                    const pid = String(p._id || p.id);
                    const picked = layout.allProducts.priorityProductIds.includes(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => togglePriorityProduct(pid)}
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer ${picked ? 'border-[#01422e] bg-[#01422e]/10 text-[#01422e] font-bold' : 'border-gray-200 bg-white text-gray-700'}`}
                      >
                        <span className="truncate">{p.name}</span>
                        {picked && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </SectionPanel>

            {/* 11. CUSTOMER REVIEWS */}
            <SectionPanel
              title="11. Customer Reviews & Video Carousel"
              tag="H2"
              desc="Pulls live video reels & reviews from Customer Feedback manager."
              visible={layout.reviews.visible}
              onToggleVisible={() => updateSec('reviews', { visible: layout.reviews.visible === false })}
            >
              <ColorOverrides bgColor={layout.reviews.bgColor} textColor={layout.reviews.textColor} onChangeBg={(bgColor) => updateSec('reviews', { bgColor })} onChangeText={(textColor) => updateSec('reviews', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input type="text" value={layout.reviews.eyebrow || ''} onChange={(e) => updateSec('reviews', { eyebrow: e.target.value })} placeholder="Eyebrow" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.reviews.heading || ''} onChange={(e) => updateSec('reviews', { heading: e.target.value })} placeholder="Customer Reviews (H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
                <input type="text" value={layout.reviews.subtitle || ''} onChange={(e) => updateSec('reviews', { subtitle: e.target.value })} placeholder="Subtitle" className="px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              <Link href="/admin/feedback" className="inline-block text-xs font-semibold text-[#01422e] underline">Manage Reviews &amp; Videos →</Link>
            </SectionPanel>

            {/* 12. FAQ ACCORDION */}
            <SectionPanel
              title="12. Frequently Asked Questions"
              tag="H2 + H3 + FAQPage JSON-LD"
              desc="Expandable semantic accordion automatically emitted as Google FAQPage schema."
              visible={layout.faq.visible}
              onToggleVisible={() => updateSec('faq', { visible: layout.faq.visible === false })}
            >
              <ColorOverrides bgColor={layout.faq.bgColor} textColor={layout.faq.textColor} onChangeBg={(bgColor) => updateSec('faq', { bgColor })} onChangeText={(textColor) => updateSec('faq', { textColor })} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input type="text" value={layout.faq.eyebrow || ''} onChange={(e) => updateSec('faq', { eyebrow: e.target.value })} placeholder="Eyebrow" className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" value={layout.faq.heading || ''} onChange={(e) => updateSec('faq', { heading: e.target.value })} placeholder="Frequently Asked Questions (H2)" className="px-3 py-2 rounded-xl border border-gray-300 font-semibold" />
              </div>
              <div className="space-y-2.5 text-xs">
                {layout.faq.items.map((item, idx) => (
                  <div key={item.id || idx} className="p-3 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] space-y-2">
                    <div className="flex items-center gap-2">
                      <input type="text" value={item.question || ''} onChange={(e) => updateSec('faq', { items: layout.faq.items.map((it, i) => (i === idx ? { ...it, question: e.target.value } : it)) })} placeholder={`Question ${idx + 1} (H3)`} className="flex-1 px-3 py-1.5 rounded-lg border bg-white font-semibold" />
                      <button type="button" onClick={() => updateSec('faq', { items: layout.faq.items.filter((_, i) => i !== idx) })} className="p-1.5 rounded bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <textarea rows={2} value={item.answer || ''} onChange={(e) => updateSec('faq', { items: layout.faq.items.map((it, i) => (i === idx ? { ...it, answer: e.target.value } : it)) })} placeholder="Answer..." className="w-full px-3 py-1.5 rounded-lg border bg-white" />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => updateSec('faq', { items: [...layout.faq.items, { id: `faq_${Date.now()}`, question: '', answer: '' }] })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-dashed border-[#01422e] text-[#01422e] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add FAQ Item
                </button>
              </div>
            </SectionPanel>
          </div>
        )}

        {/* INTERACTIVE DESKTOP / MOBILE + LIGHT / DARK PREVIEW MODAL */}
        {previewOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
            <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba]">
              <div className="bg-[#01422E] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm sm:text-base">Homepage Live Preview</h3>
                  <p className="text-[11px] text-[#EEDCCD]/80">Preview Draft across Desktop/Mobile &amp; Light/Dark themes</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs">
                    <button type="button" onClick={() => setPreviewDevice('desktop')} className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${previewDevice === 'desktop' ? 'bg-[#F5B91E] text-[#01422E] font-bold' : 'text-white'}`}><Monitor className="w-3.5 h-3.5" /> Desktop</button>
                    <button type="button" onClick={() => setPreviewDevice('mobile')} className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${previewDevice === 'mobile' ? 'bg-[#F5B91E] text-[#01422E] font-bold' : 'text-white'}`}><Smartphone className="w-3.5 h-3.5" /> Mobile</button>
                  </div>
                  <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs">
                    <button type="button" onClick={() => setPreviewTheme('light')} className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${previewTheme === 'light' ? 'bg-white text-[#01422E] font-bold' : 'text-white'}`}><Sun className="w-3.5 h-3.5" /> Light</button>
                    <button type="button" onClick={() => setPreviewTheme('dark')} className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer ${previewTheme === 'dark' ? 'bg-[#0C1410] text-[#EEDCCD] font-bold' : 'text-white'}`}><Moon className="w-3.5 h-3.5" /> Dark</button>
                  </div>
                  <button type="button" onClick={() => setPreviewOpen(false)} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer">Close</button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-200 flex justify-center">
                <div className={`transition-all rounded-2xl overflow-y-auto max-h-[76vh] shadow-xl border ${previewDevice === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'} ${previewTheme === 'dark' ? 'home-preview-dark border-[#EEDCCD]/20' : 'home-preview-light border-[#01422E]/20'}`}>
                  <HomePageSections
                    layout={layout}
                    mobileLayout={mobileLayout}
                    categories={categories}
                    products={products}
                    reviews={reviews}
                    videoReviews={videoReviews}
                    heroSlides={heroSlides}
                    isPreview
                    previewMode={previewDevice}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
