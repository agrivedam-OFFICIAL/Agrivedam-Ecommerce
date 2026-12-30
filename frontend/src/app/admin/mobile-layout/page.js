"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import MobileHomeSections from '../../../components/MobileHomeSections';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';
import { compressImageForUpload, mergeHomeLayout, resolveCatalogueProducts, sortProductsByPriority } from '../../../lib/homeLayout';
import {
  BODY_FONT_OPTIONS,
  DEFAULT_MOBILE_SECTION_ORDER,
  HEADING_FONT_OPTIONS,
  MOBILE_CATALOGUE_KEYS,
  MOBILE_SECTION_META,
  createEmptyMobileLayout,
  heroCropStyle,
  mergeMobileLayout,
  resolveFontStack,
} from '../../../lib/mobileLayout';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Crop,
  Eye,
  EyeOff,
  GripVertical,
  Heart,
  Home,
  Layers,
  LayoutGrid,
  Menu,
  Mic,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShoppingCart,
  Smartphone,
  Trash2,
  Truck,
  Upload,
  User,
} from 'lucide-react';

const MAX_IMG_BYTES = 5 * 1024 * 1024;

function UploadBox({ label, spec, url, onChange, onFeedback, maxWidth = 1400, compact = false }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(raw.type)) {
      onFeedback({ text: 'Please upload JPG, PNG, WebP, or AVIF image.', type: 'error' });
      return;
    }
    try {
      setUploading(true);
      const opt = await compressImageForUpload(raw, { maxWidth, quality: 0.84 });
      if (opt.size > MAX_IMG_BYTES) {
        onFeedback({ text: `"${opt.name}" exceeds 5 MB limit.`, type: 'error' });
        return;
      }
      const res = await api.uploadFile(opt);
      if (res?.success && res?.url) {
        onChange(res.url);
        const saved = Math.round((raw.size - opt.size) / 1024);
        onFeedback({ text: `${label} uploaded${saved > 15 ? ` (optimized -${saved} KB)` : ''}.`, type: 'success' });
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
      <div className="flex flex-wrap items-center justify-between gap-1">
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
          <button type="button" onClick={() => onChange('')} className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 cursor-pointer">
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

function CropMini({ crop, onChange, previewUrl = '' }) {
  const c = crop || { posX: 50, posY: 50, zoom: 1 };
  return (
    <div className="p-2.5 rounded-xl bg-white border border-gray-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center text-[11px]">
      {previewUrl && (
        <div className="sm:col-span-4 aspect-[4/3] rounded-lg overflow-hidden border bg-[#01422E]/10">
          <img src={previewUrl} alt="Crop" style={heroCropStyle(c)} className="w-full h-full object-cover" />
        </div>
      )}
      <div className={`${previewUrl ? 'sm:col-span-8' : 'sm:col-span-12'} grid grid-cols-3 gap-2`}>
        <label className="block">
          <span className="font-bold text-gray-600">X {c.posX}%</span>
          <input type="range" min="0" max="100" value={c.posX} onChange={(e) => onChange({ ...c, posX: Number(e.target.value) })} className="w-full accent-[#01422e]" />
        </label>
        <label className="block">
          <span className="font-bold text-gray-600">Y {c.posY}%</span>
          <input type="range" min="0" max="100" value={c.posY} onChange={(e) => onChange({ ...c, posY: Number(e.target.value) })} className="w-full accent-[#01422e]" />
        </label>
        <label className="block">
          <span className="font-bold text-gray-600">Zoom {Number(c.zoom || 1).toFixed(1)}×</span>
          <input type="range" min="1" max="2" step="0.05" value={c.zoom} onChange={(e) => onChange({ ...c, zoom: Number(e.target.value) })} className="w-full accent-[#01422e]" />
        </label>
      </div>
    </div>
  );
}

function VisBtn({ visible, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
        visible !== false ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-gray-300 text-gray-500'
      }`}
    >
      {visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      <span>{visible !== false ? 'Show' : 'Hide'}</span>
    </button>
  );
}

function CardShell({ title, spec, visible, onToggleVisible, children }) {
  return (
    <div className={`rounded-3xl p-4 sm:p-5 border shadow-xs space-y-3 ${visible !== false ? 'bg-white border-agri-cream-dark' : 'bg-stone-50 border-stone-300 opacity-80'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
        <div>
          <h3 className="font-bold text-sm text-[#01422e]">{title}</h3>
          {spec && <p className="text-[11px] text-gray-500">{spec}</p>}
        </div>
        {onToggleVisible && <VisBtn visible={visible} onToggle={onToggleVisible} />}
      </div>
      {children}
    </div>
  );
}

function ProductOrderPicker({ products, selectedIds, onChange }) {
  const [q, setQ] = useState('');
  const byId = useMemo(() => new Map(products.map((p) => [String(p._id || p.id), p])), [products]);
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return query ? products.filter((p) => String(p.name || '').toLowerCase().includes(query)) : products;
  }, [products, q]);

  const toggle = (pid) => {
    const id = String(pid);
    onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  };
  const move = (idx, dir) => {
    const copy = [...selectedIds];
    const t = idx + dir;
    if (t < 0 || t >= copy.length) return;
    [copy[idx], copy[t]] = [copy[t], copy[idx]];
    onChange(copy);
  };

  return (
    <div className="space-y-2 text-xs">
      {selectedIds.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#EEDCCD]/40 border border-[#dfcbba] space-y-1">
          <div className="flex justify-between font-bold text-[#01422e]">
            <span>Selected Order ({selectedIds.length})</span>
            <button type="button" onClick={() => onChange([])} className="text-red-600 underline cursor-pointer">Clear</button>
          </div>
          {selectedIds.map((id, idx) => {
            const p = byId.get(String(id));
            if (!p) return null;
            return (
              <div key={id} className="flex items-center justify-between px-2 py-1 rounded bg-white border border-gray-200">
                <span className="truncate"><strong className="mr-1 text-[#01422e]">{idx + 1}.</strong>{p.name}</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(idx, -1)} className="p-0.5 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => move(idx, 1)} className="p-0.5 rounded border bg-white cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                  <button type="button" onClick={() => toggle(id)} className="p-0.5 rounded bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <input
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search catalog products..."
        className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white"
      />
      <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {filtered.map((p) => {
          const id = String(p._id || p.id);
          const picked = selectedIds.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1 text-left cursor-pointer ${
                picked ? 'border-[#01422e] bg-[#01422e]/10 text-[#01422e] font-bold' : 'border-gray-200 bg-white text-gray-700'
              }`}
            >
              <span className="truncate">{p.name}</span>
              {picked && <Check className="w-3 h-3 flex-shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MobileCatalogueEditor({ index, secKey, sec, categories, products, visible, onToggleVisible, onUpdate }) {
  const matched = useMemo(() => {
    if (sec?.mode === 'all') {
      return sortProductsByPriority(
        products,
        sec.selectedProductIds || [],
        sec.priorityKeywords || ['a2 bilona cow ghee', 'high protein atta', 'multigrain atta']
      ).slice(0, Number(sec.maxItems || 10));
    }
    return resolveCatalogueProducts(sec, products);
  }, [sec, products]);

  const hintExamples = ['e.g. All Products', 'e.g. Atta', 'e.g. Ghee', 'e.g. Pulses', 'e.g. Oil', 'e.g. Spices'];

  return (
    <CardShell
      title={`Mobile Catalogue 0${index + 1} (${hintExamples[index] || 'Category'})`}
      spec={`2.5-card horizontal swipe • 1:1 image • 12px radius • ${matched.length} products`}
      visible={visible}
      onToggleVisible={onToggleVisible}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <input
          type="text"
          value={sec.heading || ''}
          onChange={(e) => onUpdate({ heading: e.target.value })}
          placeholder={`Section Heading H2 (${hintExamples[index] || 'Category'})`}
          className="px-3 py-1.5 rounded-lg border font-semibold"
        />
        <input
          type="number"
          min={1}
          max={30}
          value={sec.maxItems ?? 10}
          onChange={(e) => {
            const raw = e.target.value;
            onUpdate({ maxItems: raw === '' ? '' : Math.min(30, Math.max(1, Number(raw) || 1)) });
          }}
          placeholder="Max products (default 10)"
          className="px-3 py-1.5 rounded-lg border"
        />
        <input
          type="text"
          value={sec.description || ''}
          onChange={(e) => onUpdate({ description: e.target.value })}
          placeholder="Short description (optional)"
          className="sm:col-span-2 px-3 py-1.5 rounded-lg border"
        />
        <input
          type="text"
          value={sec.viewAllText || ''}
          onChange={(e) => onUpdate({ viewAllText: e.target.value })}
          placeholder="View All button label"
          className="px-3 py-1.5 rounded-lg border"
        />
        <input
          type="text"
          value={sec.viewAllLink || ''}
          onChange={(e) => onUpdate({ viewAllLink: e.target.value })}
          placeholder={sec.mode === 'all' ? '/products' : '/products?category=...'}
          className="px-3 py-1.5 rounded-lg border"
        />
      </div>

      <div className="p-3 rounded-xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#01422e]">Product Source</span>
          <div className="inline-flex flex-wrap rounded-lg bg-white border border-gray-200 p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => onUpdate({ mode: 'all' })}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer ${sec.mode === 'all' ? 'bg-[#01422e] text-[#EEDCCD]' : 'text-gray-600'}`}
            >
              All (Priority)
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ mode: 'auto' })}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer ${sec.mode === 'auto' || !sec.mode ? 'bg-[#01422e] text-[#EEDCCD]' : 'text-gray-600'}`}
            >
              Auto (Category)
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ mode: 'manual' })}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer ${sec.mode === 'manual' ? 'bg-[#01422e] text-[#EEDCCD]' : 'text-gray-600'}`}
            >
              Manual Order
            </button>
          </div>
        </div>

        {sec.mode === 'all' ? (
          <div className="space-y-2">
            <p className="text-[11px] text-gray-600">
              Shows all products sorted by pinned order below (default priority keywords: Ghee, High Protein Atta, Multigrain Atta, then remaining).
            </p>
            <ProductOrderPicker
              products={products}
              selectedIds={sec.selectedProductIds || []}
              onChange={(selectedProductIds) => onUpdate({ selectedProductIds })}
            />
          </div>
        ) : sec.mode === 'manual' ? (
          <ProductOrderPicker
            products={products}
            selectedIds={sec.selectedProductIds || []}
            onChange={(selectedProductIds) => onUpdate({ selectedProductIds })}
          />
        ) : (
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
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border bg-white"
            >
              <option value="">— Select category —</option>
              {categories.map((c) => (
                <option key={`${secKey}-${c._id || c.name}`} value={c.name || ''}>
                  {c.name}
                </option>
              ))}
            </select>
            <span className="px-2 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
              {matched.length} matching
            </span>
          </div>
        )}
      </div>
    </CardShell>
  );
}

function PhonePreview({ layout, homeLayout, heroSlides, categories, products, reviews, videoReviews }) {
  return (
    <div className="mx-auto w-[348px] max-w-full rounded-[36px] border-[8px] border-stone-900 bg-stone-900 shadow-2xl overflow-hidden flex flex-col">
      <div className="h-5 bg-stone-900 flex items-center justify-center flex-shrink-0">
        <span className="w-16 h-1.5 rounded-full bg-stone-700" />
      </div>

      <div className="flex-1 max-h-[640px] overflow-y-auto bg-white" style={{ fontFamily: resolveFontStack(layout.theme.bodyFont, 'Source Sans 3') }}>
        {/* 01. Header */}
        {layout.visibility.navbar !== false && (
          <div className="flex items-center justify-between px-3 py-2 border-b border-stone-100 bg-white">
            <Menu className="w-4 h-4 text-[#01422E]" />
            {layout.navbar.logoUrl ? (
              <img src={layout.navbar.logoUrl} alt="" className="h-6 max-w-[130px] object-contain" />
            ) : (
              <span className="font-bold text-sm text-[#01422E]" style={{ fontFamily: resolveFontStack(layout.theme.headingFont, 'Merriweather') }}>
                {layout.navbar.brandTitle || 'AGRIVEDAM'}
              </span>
            )}
            <div className="flex items-center gap-2 text-[#01422E]">
              <Heart className="w-4 h-4" />
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
        )}

        {/* 02. Delivery Bar */}
        {layout.visibility.deliveryBar !== false && (
          <div
            className="mx-3 mt-1.5 flex items-center justify-between px-2.5 py-1 rounded-lg text-[10px]"
            style={{ backgroundColor: layout.deliveryBar.bgColor || '#EEF3EC', color: layout.deliveryBar.textColor || '#01422E' }}
          >
            <span className="truncate font-semibold">{layout.deliveryBar.prefixText || 'Deliver to'} • PIN</span>
            <span className="inline-flex items-center gap-1 flex-shrink-0"><Truck className="w-3 h-3" />{layout.deliveryBar.deliveryText || 'Delivery Info'}</span>
          </div>
        )}

        {/* 03. Search Bar */}
        {layout.visibility.search !== false && (
          <div className="px-3 py-2">
            <div className="flex items-center justify-between px-3 py-1.5 rounded-full border border-[#01422E]/35 text-[10.5px] text-gray-500">
              <span className="inline-flex items-center gap-1.5 truncate"><Search className="w-3 h-3 text-[#01422E]" />{layout.search.placeholder || 'Search'}</span>
              {layout.search.showVoiceSearch !== false && <Mic className="w-3 h-3 text-[#01422E]" />}
            </div>
          </div>
        )}

        {/* 04-14. Reorderable Sections */}
        <MobileHomeSections
          layout={layout}
          homeLayout={homeLayout}
          heroSlides={heroSlides}
          categories={categories}
          products={products}
          reviews={reviews}
          videoReviews={videoReviews}
          isPreview
        />
      </div>

      {/* 16. Fixed Bottom Nav */}
      <div className="bg-white border-t border-stone-200 px-2 py-1.5 grid grid-cols-5 text-center text-[9px] text-stone-600 flex-shrink-0">
        <div className="flex flex-col items-center gap-0.5 text-[#01422E] font-bold"><Home className="w-4 h-4" />Home</div>
        <div className="flex flex-col items-center gap-0.5"><LayoutGrid className="w-4 h-4" />Categories</div>
        <div className="flex flex-col items-center gap-0.5"><Search className="w-4 h-4" />Search</div>
        <div className="flex flex-col items-center gap-0.5"><ShoppingCart className="w-4 h-4" />Cart</div>
        <div className="flex flex-col items-center gap-0.5"><User className="w-4 h-4" />Account</div>
      </div>
    </div>
  );
}

export default function MobileLayoutBuilderPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canView = isHead || canAccessModule('content');
  const canEdit = isHead || canPerformAction('content', 'edit');

  const [layout, setLayout] = useState(() => createEmptyMobileLayout());
  const [homeLayout, setHomeLayout] = useState(null);
  const [heroSlides, setHeroSlides] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [videoReviews, setVideoReviews] = useState([]);
  const [navbarSections, setNavbarSections] = useState([]);
  const [hasDraft, setHasDraft] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const [dragKey, setDragKey] = useState(null);
  const [dragCatIdx, setDragCatIdx] = useState(null);
  const [showPreview, setShowPreview] = useState(true);

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [offerRes, heroRes, catRes, prodRes, revRes, navRes] = await Promise.all([
          api.getOfferSettings().catch(() => null),
          api.getHeroSlides().catch(() => null),
          api.getCategories().catch(() => null),
          api.getProducts().catch(() => null),
          api.getHomeReviews().catch(() => null),
          api.getNavbarSections().catch(() => null),
        ]);
        if (offerRes?.settings) {
          if (offerRes.settings.homeLayout) {
            setHomeLayout(mergeHomeLayout(offerRes.settings.homeLayout));
          }
          if (offerRes.settings.mobileLayoutDraft) {
            setHasDraft(true);
            setLayout(mergeMobileLayout(offerRes.settings.mobileLayoutDraft));
          } else {
            setLayout(mergeMobileLayout(offerRes.settings.mobileLayout));
          }
        }
        if (Array.isArray(heroRes?.slides)) setHeroSlides(heroRes.slides.filter((s) => s.isActive !== false));
        if (Array.isArray(catRes?.categories)) setCategories(catRes.categories);
        if (Array.isArray(prodRes?.products)) setProducts(prodRes.products.filter((p) => p.status !== 'draft'));
        if (revRes?.success) {
          setReviews(Array.isArray(revRes.reviews) ? revRes.reviews : []);
          setVideoReviews(Array.isArray(revRes.videoReviews) ? revRes.videoReviews : []);
        }
        if (Array.isArray(navRes?.sections)) setNavbarSections(navRes.sections);
      } catch (err) {
        setFeedback({ text: 'Load failed: ' + err.message, type: 'error' });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const updatePart = (part, patch) => {
    setLayout((prev) => ({ ...prev, [part]: { ...prev[part], ...patch } }));
  };

  const toggleVis = (key) => {
    setLayout((prev) => ({ ...prev, visibility: { ...prev.visibility, [key]: prev.visibility[key] === false } }));
  };

  const moveOrder = (idx, dir) => {
    setLayout((prev) => {
      const order = [...(prev.sectionOrder || DEFAULT_MOBILE_SECTION_ORDER)];
      const t = idx + dir;
      if (t < 0 || t >= order.length) return prev;
      [order[idx], order[t]] = [order[t], order[idx]];
      return { ...prev, sectionOrder: order };
    });
  };

  const dropOrder = (targetKey) => {
    if (!dragKey || dragKey === targetKey) return;
    setLayout((prev) => {
      const order = [...(prev.sectionOrder || DEFAULT_MOBILE_SECTION_ORDER)];
      const from = order.indexOf(dragKey);
      const to = order.indexOf(targetKey);
      if (from < 0 || to < 0) return prev;
      order.splice(from, 1);
      order.splice(to, 0, dragKey);
      return { ...prev, sectionOrder: order };
    });
    setDragKey(null);
  };

  const handleSave = async (mode = 'publish') => {
    if (!canEdit) return;
    try {
      setSaving(true);
      const normalized = mergeMobileLayout(layout);
      const payload = mode === 'draft' ? { mobileLayoutDraft: normalized } : { mobileLayout: normalized, mobileLayoutDraft: null };
      const res = await api.updateOfferSettings(payload);
      if (res?.success) {
        setHasDraft(mode === 'draft');
        setFeedback({ text: mode === 'draft' ? 'Mobile draft saved!' : 'Mobile homepage published live!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Save failed.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Save failed: ' + err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const syncCategories = () => {
    const synced = categories
      .slice()
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
      .map((c, idx) => ({
        id: `mcat_${c._id || idx}`,
        categoryId: String(c._id || ''),
        name: c.name || '',
        imageUrl: '', // Existing category pictures intentionally excluded on mobile
        imageAlt: '',
        link: `/products?category=${encodeURIComponent(c.name || '')}`,
        order: idx,
        visible: c.isActive !== false,
      }));
    updatePart('categories', { customItems: synced });
    setFeedback({ text: 'Imported category names & links without pictures. Upload 400×400 images below.', type: 'success' });
  };

  const addAllProductsTile = () => {
    const items = layout.categories.customItems || [];
    const next = [
      { id: `mcat_all_${Date.now()}`, categoryId: 'all', name: 'All Products', imageUrl: '', imageAlt: '', link: '/products', order: 0, visible: true },
      ...items,
    ].map((c, i) => ({ ...c, order: i }));
    updatePart('categories', { customItems: next });
    setFeedback({ text: 'Added All Products slot at position 1. Upload its 400×400 image and edit label if desired.', type: 'success' });
  };

  const moveCategoryTile = (idx, dir) => {
    const copy = [...(layout.categories.customItems || [])];
    const t = idx + dir;
    if (t < 0 || t >= copy.length) return;
    [copy[idx], copy[t]] = [copy[t], copy[idx]];
    updatePart('categories', { customItems: copy.map((c, i) => ({ ...c, order: i })) });
  };

  const handleDropCategoryTile = (targetIdx) => {
    if (dragCatIdx === null || dragCatIdx === targetIdx) {
      setDragCatIdx(null);
      return;
    }
    const copy = [...(layout.categories.customItems || [])];
    const [moved] = copy.splice(dragCatIdx, 1);
    if (!moved) {
      setDragCatIdx(null);
      return;
    }
    copy.splice(targetIdx, 0, moved);
    updatePart('categories', { customItems: copy.map((c, i) => ({ ...c, order: i })) });
    setDragCatIdx(null);
  };

  const importNav = () => {
    updatePart('navbar', {
      useCustomMenu: true,
      menuItems: navbarSections.map((s, i) => ({
        id: String(s._id || i),
        title: s.title || '',
        url: s.url || '/',
        visible: s.isActive !== false,
      })),
    });
    setFeedback({ text: 'Imported navbar links.', type: 'success' });
  };

  if (!canView) return <ModuleAccessDenied moduleTitle="Mobile Homepage Management" />;

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-20">
      <AdminHeader
        title="Mobile Homepage Management"
        subtitle="Independent mobile-only homepage settings (320px–767px). Desktop & tablet remain unchanged. Zero hardcoded content."
      />

      <div className="max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Sticky Action Bar */}
        <div className="bg-white rounded-2xl border border-agri-cream-dark p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 sticky top-2 z-20">
          <div className="flex items-center gap-2 text-xs">
            <Smartphone className="w-4 h-4 text-[#01422e]" />
            <span className="font-bold text-[#01422e]">Mobile Phones Only (&lt; 768px)</span>
            {hasDraft && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">Draft</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowPreview((p) => !p)} className="px-3 py-1.5 rounded-xl border bg-white text-xs font-bold text-[#01422e] inline-flex items-center gap-1 cursor-pointer">
              <Eye className="w-3.5 h-3.5" /> {showPreview ? 'Hide Preview' : 'Preview'}
            </button>
            {canEdit && (
              <>
                <button type="button" onClick={() => handleSave('draft')} disabled={saving} className="px-3 py-1.5 rounded-xl border border-[#dfcbba] bg-[#f5efe6] text-xs font-bold text-[#01422e] inline-flex items-center gap-1 cursor-pointer">
                  <Save className="w-3.5 h-3.5" /> Save Draft
                </button>
                <button type="button" onClick={() => handleSave('publish')} disabled={saving} className="px-4 py-1.5 rounded-xl bg-[#01422E] text-[#EEDCCD] text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                  {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Publish Mobile
                </button>
              </>
            )}
          </div>
        </div>

        {/* Image Specs Strip */}
        <div className="rounded-2xl border border-[#01422e]/20 bg-[#EEDCCD]/40 p-3 text-[11px] text-[#01422e] flex flex-wrap gap-x-4 gap-y-1">
          <strong>Recommended Sizes:</strong>
          <span>Hero: 1200×420</span>
          <span>Catalogue: 400×400</span>
          <span>Trust Icons: 128×128</span>
          <span>Products: 1200×1200</span>
          <span>Ghee Banner: 1080×810</span>
          <span>Atta Cards: 800×600</span>
          <span>Know Your Farmer: 1080×810</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">Loading mobile homepage settings...</div>
        ) : (
          <div className={`grid grid-cols-1 gap-6 items-start ${showPreview ? 'xl:grid-cols-12' : ''}`}>
            <div className={`${showPreview ? 'xl:col-span-8' : ''} space-y-5`}>
              {/* Drag & Drop Section Order */}
              <CardShell title="Section Order & Visibility (Drag & Drop)" spec="Reorder sections 04–14 independently on mobile.">
                <div className="space-y-1.5">
                  {layout.sectionOrder.map((key, idx) => (
                    <div
                      key={key}
                      draggable
                      onDragStart={() => setDragKey(key)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => dropOrder(key)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border cursor-grab active:cursor-grabbing ${dragKey === key ? 'border-[#01422e] bg-[#EEDCCD]/40' : 'border-[#dfcbba] bg-[#fcfbf9]'}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#01422e] text-[#EEDCCD]">{idx + 1}</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#01422e] truncate">{MOBILE_SECTION_META[key]?.label}</p>
                          <p className="text-[10px] text-gray-500 truncate">{MOBILE_SECTION_META[key]?.tag} — {MOBILE_SECTION_META[key]?.spec}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveOrder(idx, -1)} disabled={idx === 0} className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                        <button type="button" onClick={() => moveOrder(idx, 1)} disabled={idx === layout.sectionOrder.length - 1} className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                        <VisBtn visible={layout.visibility[key]} onToggle={() => toggleVis(key)} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardShell>

              {/* 01. Header & Menu */}
              <CardShell title="01. Header, Logo & Drawer Menu" spec="Hamburger, centred logo, wishlist & cart icons" visible={layout.visibility.navbar} onToggleVisible={() => toggleVis('navbar')}>
                <UploadBox label="Mobile Logo Upload (Optional)" spec="Transparent PNG/WebP" url={layout.navbar.logoUrl} onChange={(logoUrl) => updatePart('navbar', { logoUrl })} onFeedback={setFeedback} maxWidth={600} compact />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input type="text" value={layout.navbar.brandTitle || ''} onChange={(e) => updatePart('navbar', { brandTitle: e.target.value })} placeholder="Brand title override" className="px-3 py-1.5 rounded-lg border" />
                  <input type="text" value={layout.navbar.brandTagline || ''} onChange={(e) => updatePart('navbar', { brandTagline: e.target.value })} placeholder="Tagline override" className="px-3 py-1.5 rounded-lg border" />
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#01422e]">
                    <input type="checkbox" checked={Boolean(layout.navbar.useCustomMenu)} onChange={(e) => updatePart('navbar', { useCustomMenu: e.target.checked })} className="accent-[#01422e]" />
                    Custom Mobile Menu
                  </label>
                  <button type="button" onClick={importNav} className="text-[11px] font-bold underline text-[#01422e] cursor-pointer">Import Navbar Links</button>
                </div>
              </CardShell>

              {/* 02. Delivery Bar */}
              <CardShell title="02. Delivery Bar" spec="Location selector + delivery info strip" visible={layout.visibility.deliveryBar} onToggleVisible={() => toggleVis('deliveryBar')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input type="text" value={layout.deliveryBar.prefixText || ''} onChange={(e) => updatePart('deliveryBar', { prefixText: e.target.value })} placeholder="Prefix e.g. Deliver to" className="px-3 py-1.5 rounded-lg border" />
                  <input type="text" value={layout.deliveryBar.deliveryText || ''} onChange={(e) => updatePart('deliveryBar', { deliveryText: e.target.value })} placeholder="Delivery info text" className="px-3 py-1.5 rounded-lg border" />
                </div>
              </CardShell>

              {/* 03. Search Bar */}
              <CardShell title="03. Search Bar" spec="Full-width rounded search bar with optional voice search" visible={layout.visibility.search} onToggleVisible={() => toggleVis('search')}>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <input type="text" value={layout.search.placeholder || ''} onChange={(e) => updatePart('search', { placeholder: e.target.value })} placeholder="Search" className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border" />
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#01422e] cursor-pointer">
                    <input type="checkbox" checked={layout.search.showVoiceSearch !== false} onChange={(e) => updatePart('search', { showVoiceSearch: e.target.checked })} className="accent-[#01422e]" />
                    Show Voice Search
                  </label>
                </div>
              </CardShell>

              {/* 04. Hero Banner — Managed Exclusively in Hero Sliders */}
              <CardShell title="04. Mobile Hero Banner" spec="Managed exclusively under Hero Slider" visible={layout.visibility.hero} onToggleVisible={() => toggleVis('hero')}>
                <div className="p-3.5 rounded-xl bg-[#EEDCCD]/40 border border-[#01422e]/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#01422e]">
                  <p>Upload and manage Desktop &amp; Mobile Hero Banners only in <strong>Hero Slider</strong>.</p>
                  <Link href="/admin/hero" className="px-3.5 py-1.5 rounded-lg bg-[#01422e] text-[#EEDCCD] font-bold whitespace-nowrap">
                    Open Hero Slider →
                  </Link>
                </div>
              </CardShell>

              {/* 06. Shop by Category — Common Manager Across Mobile (3.5), Tablet (4.5, 70px) & Desktop (6, 90px) */}
              <CardShell title="06. Shop by Category (Common — All Devices)" spec="Shared across Mobile (3.5 visible, compact), Tablet (4.5 visible, 70px) & Desktop (6 visible, 90px). Drag tiles to reorder. Suggested: All Products, Atta, Ghee, Pulses, Oil, Spices." visible={layout.visibility.categories} onToggleVisible={() => toggleVis('categories')}>
                <input
                  type="text"
                  value={layout.categories.heading || ''}
                  onChange={(e) => updatePart('categories', { heading: e.target.value })}
                  placeholder="Section Heading (H2) — e.g. Shop by Category"
                  className="w-full px-3 py-1.5 rounded-lg border text-xs font-semibold"
                />
                <div className="grid grid-cols-2 gap-2.5 text-xs p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                  <label className="block">
                    <span className="font-bold text-[#01422e] flex justify-between">Tablet Icon Size <span>{Number(layout.categories.tabletIconSize) || 70} px</span></span>
                    <input type="range" min="40" max="120" step="2" value={Number(layout.categories.tabletIconSize) || 70} onChange={(e) => updatePart('categories', { tabletIconSize: Number(e.target.value) })} className="w-full accent-[#01422e]" />
                  </label>
                  <label className="block">
                    <span className="font-bold text-[#01422e] flex justify-between">Desktop Icon Size <span>{Number(layout.categories.desktopIconSize) || 90} px</span></span>
                    <input type="range" min="50" max="140" step="2" value={Number(layout.categories.desktopIconSize) || 90} onChange={(e) => updatePart('categories', { desktopIconSize: Number(e.target.value) })} className="w-full accent-[#01422e]" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button type="button" onClick={addAllProductsTile} className="px-3 py-1.5 rounded-lg bg-[#EEDCCD] border border-[#01422e]/25 text-[#01422e] font-bold cursor-pointer">
                    + Add &ldquo;All Products&rdquo; Slot
                  </button>
                  <button type="button" onClick={syncCategories} className="px-3 py-1.5 rounded-lg bg-[#f5efe6] border border-[#dfcbba] text-[#01422e] font-bold cursor-pointer">
                    Import Names Only ({categories.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePart('categories', { customItems: [...layout.categories.customItems, { id: `mcat_${Date.now()}`, name: '', imageUrl: '', tabletImageUrl: '', desktopImageUrl: '', imageAlt: '', link: '', order: layout.categories.customItems.length, visible: true }] })}
                    className="px-3 py-1.5 rounded-lg bg-[#01422e] text-[#EEDCCD] font-bold cursor-pointer"
                  >
                    + Add Tile
                  </button>
                </div>
                <div className="space-y-2.5 text-xs">
                  {layout.categories.customItems.map((cat, idx) => (
                    <div
                      key={cat.id || idx}
                      draggable
                      onDragStart={() => setDragCatIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropCategoryTile(idx)}
                      onDragEnd={() => setDragCatIdx(null)}
                      className={`p-3 rounded-xl border space-y-2 cursor-grab active:cursor-grabbing transition ${
                        dragCatIdx === idx
                          ? 'border-[#01422e] bg-[#EEDCCD]/40'
                          : cat.visible !== false
                          ? 'bg-[#fcfbf9] border-[#dfcbba]'
                          : 'bg-stone-50 border-stone-300 opacity-75'
                      }`}
                    >
                      <div className="flex flex-wrap gap-1.5 items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#01422e] text-[#EEDCCD]">#{idx + 1}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveCategoryTile(idx, -1)} disabled={idx === 0} className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer" title="Move Up"><ArrowUp className="w-3 h-3" /></button>
                          <button type="button" onClick={() => moveCategoryTile(idx, 1)} disabled={idx === layout.categories.customItems.length - 1} className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer" title="Move Down"><ArrowDown className="w-3 h-3" /></button>
                          <VisBtn visible={cat.visible} onToggle={() => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, visible: c.visible === false } : c)) })} />
                          <button type="button" onClick={() => updatePart('categories', { customItems: layout.categories.customItems.filter((_, i) => i !== idx) })} className="p-1 rounded bg-red-50 text-red-600 cursor-pointer" title="Remove Tile"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                        <input type="text" value={cat.name || ''} onChange={(e) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c)) })} placeholder="Category Name" className="px-2.5 py-1.5 rounded border bg-white font-semibold" />
                        <select
                          value={cat.scrollTarget || ''}
                          onChange={(e) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, scrollTarget: e.target.value } : c)) })}
                          className="px-2.5 py-1.5 rounded border bg-white text-[#01422e] font-medium"
                          title="Homepage section to smoothly scroll to when clicked"
                        >
                          <option value="">Auto-match homepage section</option>
                          <option value="allProducts">
                            All Products{layout.products?.heading ? ` (${layout.products.heading})` : ''}
                          </option>
                          {MOBILE_CATALOGUE_KEYS.map((ck, ci) => (
                            <option key={ck} value={ck}>
                              Catalogue 0{ci + 1}{layout[ck]?.heading ? ` (${layout[ck].heading})` : layout[ck]?.categoryName ? ` (${layout[ck].categoryName})` : ''}
                            </option>
                          ))}
                        </select>
                        <input type="text" value={cat.link || ''} onChange={(e) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, link: e.target.value } : c)) })} placeholder="/products?category=..." className="px-2.5 py-1.5 rounded border bg-white" />
                        <input type="text" value={cat.imageAlt || ''} onChange={(e) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, imageAlt: e.target.value } : c)) })} placeholder="Image ALT text (SEO)" className="px-2.5 py-1.5 rounded border bg-white" />
                      </div>
                      <UploadBox compact label="Common Category Image (All Devices)" spec="400 × 400 px (1:1)" url={cat.imageUrl} onChange={(imageUrl) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, imageUrl } : c)) })} onFeedback={setFeedback} maxWidth={600} />
                      <details className="text-[11px]">
                        <summary className="cursor-pointer font-semibold text-[#01422e]/80 hover:text-[#01422e] select-none">
                          Optional Tablet / Desktop Image Overrides
                        </summary>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          <UploadBox compact label="Tablet Override (optional)" spec="70×70+ px" url={cat.tabletImageUrl} onChange={(tabletImageUrl) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, tabletImageUrl } : c)) })} onFeedback={setFeedback} maxWidth={600} />
                          <UploadBox compact label="Desktop Override (optional)" spec="90×90+ px" url={cat.desktopImageUrl} onChange={(desktopImageUrl) => updatePart('categories', { customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, desktopImageUrl } : c)) })} onFeedback={setFeedback} maxWidth={600} />
                        </div>
                      </details>
                    </div>
                  ))}
                </div>
              </CardShell>

              {/* SIX INDEPENDENT MOBILE PRODUCT CATALOGUES (01..06) — 2.5-card horizontal swipe */}
              {MOBILE_CATALOGUE_KEYS.map((catKey, idx) => (
                <MobileCatalogueEditor
                  key={catKey}
                  index={idx}
                  secKey={catKey}
                  sec={layout[catKey]}
                  categories={categories}
                  products={products}
                  visible={layout.visibility[catKey]}
                  onToggleVisible={() => toggleVis(catKey)}
                  onUpdate={(patch) => updatePart(catKey, patch)}
                />
              ))}

              {/* 06. Trust Strip */}
              <CardShell title="06. Trust Strip" spec="4 compact icons (128 × 128 px) with short text" visible={layout.visibility.trust} onToggleVisible={() => toggleVis('trust')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {layout.trust.items.map((it, idx) => (
                    <div key={it.id || idx} className="p-2.5 rounded-xl border bg-[#fcfbf9] space-y-1.5">
                      <UploadBox compact label={`Icon ${idx + 1}`} spec="128×128" url={it.iconUrl} onChange={(iconUrl) => updatePart('trust', { items: layout.trust.items.map((x, i) => (i === idx ? { ...x, iconUrl } : x)) })} onFeedback={setFeedback} maxWidth={256} />
                      <input type="text" value={it.text || ''} onChange={(e) => updatePart('trust', { items: layout.trust.items.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) })} placeholder={`Trust label ${idx + 1}`} className="w-full px-2.5 py-1 rounded border bg-white" />
                      <input type="text" value={it.iconAlt || ''} onChange={(e) => updatePart('trust', { items: layout.trust.items.map((x, i) => (i === idx ? { ...x, iconAlt: e.target.value } : x)) })} placeholder="ALT text" className="w-full px-2.5 py-1 rounded border bg-white" />
                    </div>
                  ))}
                </div>
              </CardShell>

              {/* 07. Featured Products */}
              <CardShell title="07. Featured Products (H2 + H3)" spec="3 priority products + View All button" visible={layout.visibility.featured} onToggleVisible={() => toggleVis('featured')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input type="text" value={layout.featured.heading || ''} onChange={(e) => updatePart('featured', { heading: e.target.value })} placeholder="Section heading (H2)" className="px-3 py-1.5 rounded-lg border font-semibold" />
                  <input type="text" value={layout.featured.subtitle || ''} onChange={(e) => updatePart('featured', { subtitle: e.target.value })} placeholder="Subtitle" className="px-3 py-1.5 rounded-lg border" />
                  <input type="text" value={layout.featured.viewAllText || ''} onChange={(e) => updatePart('featured', { viewAllText: e.target.value })} placeholder="View All button text" className="px-3 py-1.5 rounded-lg border" />
                  <input type="text" value={layout.featured.viewAllLink || ''} onChange={(e) => updatePart('featured', { viewAllLink: e.target.value })} placeholder="/products" className="px-3 py-1.5 rounded-lg border" />
                </div>
                <ProductOrderPicker products={products} selectedIds={layout.featured.selectedProductIds} onChange={(selectedProductIds) => updatePart('featured', { selectedProductIds })} />
              </CardShell>

              {/* 08. New Arrivals */}
              <CardShell title="08. New Arrivals (H2 + H3)" spec="Horizontally scrollable product cards" visible={layout.visibility.newArrivals} onToggleVisible={() => toggleVis('newArrivals')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input type="text" value={layout.newArrivals.heading || ''} onChange={(e) => updatePart('newArrivals', { heading: e.target.value })} placeholder="Section heading (H2)" className="px-3 py-1.5 rounded-lg border font-semibold" />
                  <input type="text" value={layout.newArrivals.subtitle || ''} onChange={(e) => updatePart('newArrivals', { subtitle: e.target.value })} placeholder="Subtitle" className="px-3 py-1.5 rounded-lg border" />
                  <input type="text" value={layout.newArrivals.viewAllText || ''} onChange={(e) => updatePart('newArrivals', { viewAllText: e.target.value })} placeholder="View All text" className="px-3 py-1.5 rounded-lg border" />
                  <input type="text" value={layout.newArrivals.viewAllLink || ''} onChange={(e) => updatePart('newArrivals', { viewAllLink: e.target.value })} placeholder="/products?section=new_arrival" className="px-3 py-1.5 rounded-lg border" />
                </div>
                <ProductOrderPicker products={products} selectedIds={layout.newArrivals.selectedProductIds} onChange={(selectedProductIds) => updatePart('newArrivals', { selectedProductIds })} />
              </CardShell>

              {/* 09. Ghee Banner & 12. Know Your Farmer */}
              {[
                { key: 'gheeBanner', title: '09. Ghee Promotional Banner (H2)' },
                { key: 'knowYourFarmer', title: '12. Know Your Farmer (H2)' },
              ].map(({ key, title }) => {
                const sec = layout[key];
                return (
                  <CardShell key={key} title={title} spec="1080 × 810 px (4:3)" visible={layout.visibility[key]} onToggleVisible={() => toggleVis(key)}>
                    <UploadBox label="Mobile Banner Image" spec="1080 × 810 px" url={sec.mobileImageUrl} onChange={(mobileImageUrl) => updatePart(key, { mobileImageUrl })} onFeedback={setFeedback} maxWidth={1080} />
                    <CropMini crop={sec.cropConfig} previewUrl={sec.mobileImageUrl} onChange={(cropConfig) => updatePart(key, { cropConfig })} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input type="text" value={sec.badge || ''} onChange={(e) => updatePart(key, { badge: e.target.value })} placeholder="Badge" className="px-3 py-1.5 rounded-lg border" />
                      <input type="text" value={sec.imageAlt || ''} onChange={(e) => updatePart(key, { imageAlt: e.target.value })} placeholder="ALT text" className="px-3 py-1.5 rounded-lg border" />
                      <input type="text" value={sec.heading || ''} onChange={(e) => updatePart(key, { heading: e.target.value })} placeholder="Heading (H2)" className="sm:col-span-2 px-3 py-1.5 rounded-lg border font-semibold" />
                      <textarea rows={2} value={sec.description || ''} onChange={(e) => updatePart(key, { description: e.target.value })} placeholder="Description" className="sm:col-span-2 px-3 py-1.5 rounded-lg border" />
                      <input type="text" value={sec.ctaText || ''} onChange={(e) => updatePart(key, { ctaText: e.target.value })} placeholder="CTA text" className="px-3 py-1.5 rounded-lg border" />
                      <input type="text" value={sec.ctaLink || ''} onChange={(e) => updatePart(key, { ctaLink: e.target.value })} placeholder="URL" className="px-3 py-1.5 rounded-lg border" />
                    </div>
                  </CardShell>
                );
              })}

              {/* 10. Speciality Atta Range */}
              <CardShell title="10. Speciality Atta Range (H2 + H3 × 2)" spec="800 × 600 px • Two promotional cards" visible={layout.visibility.attaRange} onToggleVisible={() => toggleVis('attaRange')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input type="text" value={layout.attaRange.heading || ''} onChange={(e) => updatePart('attaRange', { heading: e.target.value })} placeholder="Section heading (H2)" className="px-3 py-1.5 rounded-lg border font-semibold" />
                  <input type="text" value={layout.attaRange.subtitle || ''} onChange={(e) => updatePart('attaRange', { subtitle: e.target.value })} placeholder="Subtitle" className="px-3 py-1.5 rounded-lg border" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {layout.attaRange.cards.map((card, idx) => (
                    <div key={card.id || idx} className="p-3 rounded-xl border bg-[#fcfbf9] space-y-2">
                      <UploadBox compact label={`Card ${idx + 1} Image`} spec="800×600" url={card.mobileImageUrl} onChange={(mobileImageUrl) => updatePart('attaRange', { cards: layout.attaRange.cards.map((c, i) => (i === idx ? { ...c, mobileImageUrl } : c)) })} onFeedback={setFeedback} maxWidth={800} />
                      <input type="text" value={card.title || ''} onChange={(e) => updatePart('attaRange', { cards: layout.attaRange.cards.map((c, i) => (i === idx ? { ...c, title: e.target.value } : c)) })} placeholder={idx === 0 ? 'Protein Atta (H3)' : 'Multigrain Atta (H3)'} className="w-full px-2.5 py-1.5 rounded-lg border bg-white font-semibold" />
                      <input type="text" value={card.description || ''} onChange={(e) => updatePart('attaRange', { cards: layout.attaRange.cards.map((c, i) => (i === idx ? { ...c, description: e.target.value } : c)) })} placeholder="Description" className="w-full px-2.5 py-1.5 rounded-lg border bg-white" />
                      <input type="text" value={card.imageAlt || ''} onChange={(e) => updatePart('attaRange', { cards: layout.attaRange.cards.map((c, i) => (i === idx ? { ...c, imageAlt: e.target.value } : c)) })} placeholder="ALT text" className="w-full px-2.5 py-1.5 rounded-lg border bg-white" />
                      <div className="grid grid-cols-2 gap-1.5">
                        <input type="text" value={card.ctaText || ''} onChange={(e) => updatePart('attaRange', { cards: layout.attaRange.cards.map((c, i) => (i === idx ? { ...c, ctaText: e.target.value } : c)) })} placeholder="CTA" className="px-2 py-1 rounded border bg-white" />
                        <input type="text" value={card.ctaLink || ''} onChange={(e) => updatePart('attaRange', { cards: layout.attaRange.cards.map((c, i) => (i === idx ? { ...c, ctaLink: e.target.value } : c)) })} placeholder="URL" className="px-2 py-1 rounded border bg-white" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardShell>

              {/* 11. All Products */}
              <CardShell title="11. All Products Grid (H2 + H3)" spec="Adaptive 2/3 cols • Priority: Ghee → Protein Atta → Multigrain Atta" visible={layout.visibility.allProducts} onToggleVisible={() => toggleVis('allProducts')}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <input type="text" value={layout.products.heading || ''} onChange={(e) => updatePart('products', { heading: e.target.value })} placeholder="Heading (H2)" className="px-3 py-1.5 rounded-lg border font-semibold" />
                  <input type="text" value={layout.products.viewAllText || ''} onChange={(e) => updatePart('products', { viewAllText: e.target.value })} placeholder="View All text" className="px-3 py-1.5 rounded-lg border" />
                  <input type="number" min={2} max={24} value={layout.products.maxItems || 12} onChange={(e) => updatePart('products', { maxItems: Number(e.target.value) })} className="px-3 py-1.5 rounded-lg border" />
                </div>
                <ProductOrderPicker products={products} selectedIds={layout.products.selectedProductIds} onChange={(selectedProductIds) => updatePart('products', { selectedProductIds })} />
              </CardShell>

              {/* 13. Reviews & 14. FAQs */}
              <CardShell title="13. Customer Reviews (H2)" spec="Pulls live videos & reviews from Feedback Manager" visible={layout.visibility.reviews} onToggleVisible={() => toggleVis('reviews')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input type="text" value={layout.reviews.heading || ''} onChange={(e) => updatePart('reviews', { heading: e.target.value })} placeholder="Heading (H2)" className="px-3 py-1.5 rounded-lg border font-semibold" />
                  <input type="text" value={layout.reviews.subtitle || ''} onChange={(e) => updatePart('reviews', { subtitle: e.target.value })} placeholder="Subtitle" className="px-3 py-1.5 rounded-lg border" />
                </div>
              </CardShell>

              <CardShell title="14. FAQs Accordion (H2 + H3)" spec="Expandable accordion" visible={layout.visibility.faq} onToggleVisible={() => toggleVis('faq')}>
                <input type="text" value={layout.faq.heading || ''} onChange={(e) => updatePart('faq', { heading: e.target.value })} placeholder="FAQ Heading (H2)" className="w-full px-3 py-1.5 rounded-lg border text-xs font-semibold" />
                <div className="space-y-2 text-xs">
                  {layout.faq.items.map((it, idx) => (
                    <div key={it.id || idx} className="p-2.5 rounded-xl border bg-[#fcfbf9] space-y-1.5">
                      <div className="flex gap-2">
                        <input type="text" value={it.question || ''} onChange={(e) => updatePart('faq', { items: layout.faq.items.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)) })} placeholder="Question (H3)" className="flex-1 px-2.5 py-1 rounded border bg-white font-semibold" />
                        <button type="button" onClick={() => updatePart('faq', { items: layout.faq.items.filter((_, i) => i !== idx) })} className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                      <textarea rows={2} value={it.answer || ''} onChange={(e) => updatePart('faq', { items: layout.faq.items.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x)) })} placeholder="Answer" className="w-full px-2.5 py-1 rounded border bg-white" />
                    </div>
                  ))}
                  <button type="button" onClick={() => updatePart('faq', { items: [...layout.faq.items, { id: `mfaq_${Date.now()}`, question: '', answer: '' }] })} className="px-3 py-1.5 rounded-lg border border-dashed border-[#01422e] text-[#01422e] font-bold cursor-pointer">+ Add FAQ</button>
                </div>
              </CardShell>

              {/* Typography & Colors */}
              <CardShell title="Mobile Typography, Colors & Spacing" spec="Isolated to mobile (< 768px)">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <select value={layout.theme.headingFont} onChange={(e) => updatePart('theme', { headingFont: e.target.value })} className="px-2.5 py-1.5 rounded-lg border bg-white">
                    {HEADING_FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                  <select value={layout.theme.bodyFont} onChange={(e) => updatePart('theme', { bodyFont: e.target.value })} className="px-2.5 py-1.5 rounded-lg border bg-white">
                    {BODY_FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                  {[
                    ['accentColor', 'Primary Green'],
                    ['pageBg', 'Background'],
                  ].map(([k, lbl]) => (
                    <div key={k} className="flex items-center gap-1.5">
                      <input type="color" value={layout.theme[k] || '#01422E'} onChange={(e) => updatePart('theme', { [k]: e.target.value })} className="w-8 h-7 rounded border cursor-pointer" />
                      <span className="truncate font-semibold text-gray-700">{lbl}</span>
                    </div>
                  ))}
                  <label className="col-span-2 block">
                    <span className="flex justify-between font-bold text-gray-600">Section Spacing <span>{layout.theme.sectionSpacing}px</span></span>
                    <input type="range" min="12" max="40" value={layout.theme.sectionSpacing} onChange={(e) => updatePart('theme', { sectionSpacing: Number(e.target.value) })} className="w-full accent-[#01422e]" />
                  </label>
                  <label className="col-span-2 block">
                    <span className="flex justify-between font-bold text-gray-600">Border Radius <span>{layout.theme.cardRadius}px</span></span>
                    <input type="range" min="6" max="22" value={layout.theme.cardRadius} onChange={(e) => updatePart('theme', { cardRadius: Number(e.target.value) })} className="w-full accent-[#01422e]" />
                  </label>
                </div>
              </CardShell>
            </div>

            {showPreview && (
              <div className="xl:col-span-4 xl:sticky xl:top-20 space-y-2">
                <p className="text-center text-xs font-bold text-[#01422e] uppercase tracking-wider">Live Mobile Preview</p>
                <PhonePreview
                  layout={layout}
                  homeLayout={homeLayout}
                  heroSlides={heroSlides}
                  categories={categories}
                  products={products}
                  reviews={reviews}
                  videoReviews={videoReviews}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
