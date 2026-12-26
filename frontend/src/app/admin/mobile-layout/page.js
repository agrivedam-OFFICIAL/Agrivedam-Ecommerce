"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import MobileHomeSections from '../../../components/MobileHomeSections';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../lib/api';
import {
  BODY_FONT_OPTIONS,
  DEFAULT_MOBILE_SECTION_ORDER,
  HEADING_FONT_OPTIONS,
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
  Image as ImageIcon,
  Layers,
  Menu,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShoppingCart,
  Smartphone,
  Trash2,
  Upload,
  User,
} from 'lucide-react';

const MAX_IMG_BYTES = 5 * 1024 * 1024;

const SECTION_META = {
  hero: { label: 'Hero Banner', spec: 'Separate mobile banner (1080 × 810 px)' },
  welcome: { label: 'Welcome Section', spec: 'Compact centre-aligned intro' },
  categories: { label: 'Shop by Category', spec: 'Circular images, 5 per row (400 × 400 px)' },
  products: { label: 'All Products Grid', spec: 'Two-column grid (1000 × 1000 px images)' },
};

function UploadBox({ label, spec, url, onChange, onFeedback, compact = false }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMG_BYTES) {
      onFeedback({ text: `"${file.name}" exceeds 5 MB limit.`, type: 'error' });
      return;
    }
    if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type)) {
      onFeedback({ text: 'Please upload JPG, PNG, WebP, or AVIF image.', type: 'error' });
      return;
    }
    try {
      setUploading(true);
      const res = await api.uploadFile(file);
      if (res?.success && res?.url) {
        onChange(res.url);
        onFeedback({ text: `${label} uploaded.`, type: 'success' });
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
    <div className={`rounded-xl border border-[#dfcbba] bg-[#fcfbf9] ${compact ? 'p-2.5' : 'p-3.5'} space-y-2 text-xs`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-bold text-[#01422e]">{label}</span>
        {spec && (
          <span className="text-[10px] font-medium text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            {spec}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={url || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Upload image or paste URL..."
          className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs"
        />
        <label className="px-3 py-1.5 rounded-lg border border-dashed border-[#01422e] bg-white hover:bg-[#01422e]/5 text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 flex-shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? '...' : url ? 'Replace' : 'Upload'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleFile} className="hidden" disabled={uploading} />
        </label>
        {url && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 cursor-pointer flex-shrink-0"
            title="Remove image"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {url && !compact && (
        <div className="w-24 h-16 rounded-lg overflow-hidden border border-gray-200 bg-white">
          <img src={url} alt={label} className="w-full h-full object-contain" />
        </div>
      )}
    </div>
  );
}

function VisibilityBtn({ visible, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
        visible !== false
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-100'
      }`}
    >
      {visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      <span>{visible !== false ? 'Show' : 'Hide'}</span>
    </button>
  );
}

function MobilePhonePreview({ layout, heroSlide, sectionHeadings, categories, products, allCategoryTitle }) {
  const mText =
    String(layout.announcement.text || '').trim() ||
    String(sectionHeadings.freeDeliveryText || '').trim() ||
    String(sectionHeadings.topStripText || '').trim();

  return (
    <div className="mx-auto w-[340px] max-w-full rounded-[34px] border-[8px] border-stone-900 bg-stone-900 shadow-2xl overflow-hidden">
      <div className="h-5 bg-stone-900 flex items-center justify-center">
        <span className="w-16 h-1.5 rounded-full bg-stone-700" />
      </div>

      <div
        className="max-h-[680px] overflow-y-auto bg-white"
        style={{ fontFamily: resolveFontStack(layout.theme.bodyFont, 'Source Sans 3') }}
      >
        {/* Announcement Bar */}
        {layout.visibility.announcement !== false && (mText || layout.announcement.iconUrl) && (
          <div
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold"
            style={{
              backgroundColor: layout.announcement.bgColor || '#EEDCCD',
              color: layout.announcement.textColor || '#01422E',
            }}
          >
            {layout.announcement.iconUrl && (
              <img src={layout.announcement.iconUrl} alt="" className="w-3.5 h-3.5 object-contain" />
            )}
            <span className="truncate">{mText || 'Announcement Strip'}</span>
          </div>
        )}

        {/* Mobile Navbar */}
        {layout.visibility.navbar !== false && (
          <div className="flex items-center justify-between px-3 py-2 border-b border-stone-200 bg-white">
            <Menu className="w-4 h-4 text-[#01422E]" />
            <div className="flex items-center gap-1.5 min-w-0">
              {layout.navbar.logoUrl ? (
                <img src={layout.navbar.logoUrl} alt="" className="h-7 w-auto max-w-[140px] object-contain" />
              ) : (
                <span
                  className="text-sm font-bold text-[#01422E]"
                  style={{ fontFamily: resolveFontStack(layout.theme.headingFont, 'Merriweather') }}
                >
                  {layout.navbar.brandTitle || 'LOGO'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[#01422E]">
              <User className="w-4 h-4" />
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
        )}

        {/* Search Bar */}
        {layout.visibility.search !== false && (
          <div className="px-3 py-2 bg-white">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#01422E]/30 text-[11px] text-gray-500">
              <Search className="w-3.5 h-3.5 text-[#01422E]" />
              <span className="truncate">{layout.search.placeholder || 'Search placeholder...'}</span>
            </div>
          </div>
        )}

        {/* Reorderable Mobile Home Sections */}
        <MobileHomeSections
          layout={layout}
          heroSlide={heroSlide}
          sectionHeadings={sectionHeadings}
          categories={categories}
          products={products}
          allCategoryTitle={allCategoryTitle}
          isPreview
        />
      </div>
    </div>
  );
}

export default function MobileLayoutBuilderPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canView = isHead || canAccessModule('content');
  const canEdit = isHead || canPerformAction('content', 'edit');

  const [layout, setLayout] = useState(() => createEmptyMobileLayout());
  const [heroSlide, setHeroSlide] = useState(null);
  const [sectionHeadings, setSectionHeadings] = useState({});
  const [allCategoryTitle, setAllCategoryTitle] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [navbarSections, setNavbarSections] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [hasDraft, setHasDraft] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const [dragKey, setDragKey] = useState(null);
  const [showPreview, setShowPreview] = useState(true);

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    async function loadAll() {
      try {
        setLoading(true);
        const [offerRes, heroRes, catRes, prodRes, navRes] = await Promise.all([
          api.getOfferSettings().catch(() => ({ settings: null })),
          api.getHeroSlides().catch(() => ({ slides: [] })),
          api.getCategories().catch(() => ({ categories: [] })),
          api.getProducts().catch(() => ({ products: [] })),
          api.getNavbarSections().catch(() => ({ sections: [] })),
        ]);

        if (offerRes?.settings) {
          const s = offerRes.settings;
          setSectionHeadings({
            topStripText: s.topStripText || '',
            freeDeliveryText: s.freeDeliveryText || '',
            homeIntroTag: s.homeIntroTag || '',
            homeIntroTitle: s.homeIntroTitle || '',
            homeIntroSubtitle: s.homeIntroSubtitle || '',
            categoriesTitle: s.categoriesTitle || '',
          });
          setAllCategoryTitle(s.allCategoryTitle || '');
          if (s.mobileLayoutDraft) {
            setHasDraft(true);
            setLayout(mergeMobileLayout(s.mobileLayoutDraft));
          } else {
            setLayout(mergeMobileLayout(s.mobileLayout));
          }
        }
        if (Array.isArray(heroRes?.slides)) {
          const active = heroRes.slides.filter((sl) => sl.isActive !== false);
          setHeroSlide(active[0] || null);
        }
        if (Array.isArray(catRes?.categories)) {
          setCategories(catRes.categories);
        }
        if (Array.isArray(prodRes?.products)) {
          setProducts(prodRes.products.filter((p) => p.status !== 'draft'));
        }
        if (Array.isArray(navRes?.sections)) {
          setNavbarSections(navRes.sections);
        }
      } catch (err) {
        setFeedback({ text: 'Failed to load mobile layout settings: ' + err.message, type: 'error' });
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, []);

  const updatePart = (part, patch) => {
    setLayout((prev) => ({
      ...prev,
      [part]: {
        ...prev[part],
        ...patch,
      },
    }));
  };

  const toggleVisibility = (key) => {
    setLayout((prev) => ({
      ...prev,
      visibility: {
        ...prev.visibility,
        [key]: prev.visibility[key] === false,
      },
    }));
  };

  const moveSection = (idx, dir) => {
    setLayout((prev) => {
      const next = [...(prev.sectionOrder || DEFAULT_MOBILE_SECTION_ORDER)];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, sectionOrder: next };
    });
  };

  const handleDropSection = (targetKey) => {
    if (!dragKey || dragKey === targetKey) return;
    setLayout((prev) => {
      const order = [...(prev.sectionOrder || DEFAULT_MOBILE_SECTION_ORDER)];
      const fromIdx = order.indexOf(dragKey);
      const toIdx = order.indexOf(targetKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      order.splice(fromIdx, 1);
      order.splice(toIdx, 0, dragKey);
      return { ...prev, sectionOrder: order };
    });
    setDragKey(null);
  };

  const handleSave = async (mode = 'publish') => {
    if (!canEdit) return;
    try {
      setSaving(true);
      const normalized = mergeMobileLayout(layout);
      const payload =
        mode === 'draft'
          ? { mobileLayoutDraft: normalized }
          : { mobileLayout: normalized, mobileLayoutDraft: null };
      const res = await api.updateOfferSettings(payload);
      if (res?.success) {
        if (mode === 'draft') {
          setHasDraft(true);
          setFeedback({ text: 'Mobile layout draft saved! Review in preview before publishing.', type: 'success' });
        } else {
          setHasDraft(false);
          setFeedback({ text: 'Mobile layout published live!', type: 'success' });
        }
      } else {
        setFeedback({ text: res?.message || 'Failed to save mobile layout.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Save failed: ' + err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Menu Management helpers
  const importNavbarMenu = () => {
    const items = navbarSections.map((s, idx) => ({
      id: String(s._id || s.id || `nav_${idx}`),
      title: s.title || '',
      url: s.url || '/',
      visible: s.isActive !== false,
    }));
    updatePart('navbar', { useCustomMenu: true, menuItems: items });
    setFeedback({ text: 'Imported current navbar links into mobile menu.', type: 'success' });
  };

  const addMenuItem = () => {
    updatePart('navbar', {
      useCustomMenu: true,
      menuItems: [
        ...(layout.navbar.menuItems || []),
        { id: `menu_${Date.now()}`, title: '', url: '', visible: true },
      ],
    });
  };

  const updateMenuItem = (idx, patch) => {
    updatePart('navbar', {
      menuItems: layout.navbar.menuItems.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    });
  };

  const moveMenuItem = (idx, dir) => {
    const copy = [...layout.navbar.menuItems];
    const target = idx + dir;
    if (target < 0 || target >= copy.length) return;
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updatePart('navbar', { menuItems: copy });
  };

  // Category sync & ordering helpers
  const syncCategoriesFromDb = () => {
    const synced = categories
      .slice()
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
      .map((c, idx) => ({
        id: `mcat_${c._id || idx}`,
        categoryId: String(c._id || ''),
        name: c.name || '',
        imageUrl: c.image || '',
        link: `/products?category=${encodeURIComponent(c.name || '')}`,
        order: idx,
        visible: c.isActive !== false,
      }));
    updatePart('categories', { customItems: synced });
    setFeedback({ text: 'Synced live categories for mobile editing & ordering.', type: 'success' });
  };

  const addCustomCategory = () => {
    const items = layout.categories.customItems || [];
    updatePart('categories', {
      customItems: [
        ...items,
        { id: `mcat_${Date.now()}`, categoryId: '', name: '', imageUrl: '', link: '', order: items.length, visible: true },
      ],
    });
  };

  const updateCustomCategory = (idx, patch) => {
    updatePart('categories', {
      customItems: layout.categories.customItems.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    });
  };

  const moveCustomCategory = (idx, dir) => {
    const copy = [...layout.categories.customItems];
    const target = idx + dir;
    if (target < 0 || target >= copy.length) return;
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updatePart('categories', { customItems: copy.map((c, i) => ({ ...c, order: i })) });
  };

  // Product selection & ordering helpers
  const toggleProductSelected = (id) => {
    const sid = String(id);
    const current = layout.products.selectedProductIds || [];
    const next = current.includes(sid) ? current.filter((x) => x !== sid) : [...current, sid];
    updatePart('products', { selectedProductIds: next });
  };

  const moveSelectedProduct = (idx, dir) => {
    const copy = [...(layout.products.selectedProductIds || [])];
    const target = idx + dir;
    if (target < 0 || target >= copy.length) return;
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updatePart('products', { selectedProductIds: copy });
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const productById = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(String(p._id || p.id), p));
    return map;
  }, [products]);

  if (!canView) {
    return <ModuleAccessDenied moduleTitle="Mobile Layout Builder" />;
  }

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-20">
      <AdminHeader
        title="Mobile Layout Builder"
        subtitle="Configure the mobile homepage layout, separate desktop & mobile banners, visibility, section order, menu, typography, colors, spacing, and live mobile preview."
      />

      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Sticky Top Actions */}
        <div className="bg-white rounded-2xl border border-agri-cream-dark p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#01422e]">
              <Smartphone className="w-4 h-4" />
              <span>Mobile Only (&lt; 640px / 768px)</span>
            </span>
            {hasDraft && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                Draft Saved
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="px-3.5 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-[#01422e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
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
                  className="px-4 py-2 rounded-xl bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Publish Live</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Recommended Dimensions Reference Strip */}
        <div className="rounded-2xl border border-[#01422e]/20 bg-[#EEDCCD]/45 p-3.5 text-xs text-[#01422e] flex flex-wrap items-center gap-x-6 gap-y-1.5">
          <span className="font-bold">Recommended Image Dimensions:</span>
          <span>Mobile Hero Banner: <strong>1080 × 810 px</strong> (4:3)</span>
          <span>Category Images: <strong>400 × 400 px</strong> (1:1 circle)</span>
          <span>Product Images: <strong>1000 × 1000 px</strong> (1:1)</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-gray-500">Loading mobile layout configuration...</div>
        ) : (
          <div className={`grid grid-cols-1 gap-6 items-start ${showPreview ? 'xl:grid-cols-12' : ''}`}>
            {/* LEFT: EDITOR CONTROLS */}
            <div className={`${showPreview ? 'xl:col-span-8' : ''} space-y-5`}>
              {/* Drag & Drop Section Order */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-amber-700" />
                      <span>Section Order &amp; Visibility (Drag &amp; Drop)</span>
                    </h3>
                    <p className="text-[11px] text-gray-500">Drag rows or use arrows to reorder sections on mobile.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {layout.sectionOrder.map((key, idx) => (
                    <div
                      key={key}
                      draggable
                      onDragStart={() => setDragKey(key)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropSection(key)}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition cursor-grab active:cursor-grabbing ${
                        dragKey === key
                          ? 'border-[#01422e] bg-[#EEDCCD]/40'
                          : 'border-[#dfcbba] bg-[#fcfbf9]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#01422e] text-[#EEDCCD]">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#01422e] truncate">{SECTION_META[key]?.label}</p>
                          <p className="text-[10px] text-gray-500 truncate">{SECTION_META[key]?.spec}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded-lg border border-gray-200 bg-white text-gray-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === layout.sectionOrder.length - 1}
                          className="p-1 rounded-lg border border-gray-200 bg-white text-gray-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <VisibilityBtn
                          visible={layout.visibility[key]}
                          onToggle={() => toggleVisibility(key)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1. Announcement Bar */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">1. Announcement Bar</h3>
                    <p className="text-[11px] text-gray-500">Slim, centred strip at the top of mobile view.</p>
                  </div>
                  <VisibilityBtn
                    visible={layout.visibility.announcement}
                    onToggle={() => toggleVisibility('announcement')}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Announcement Text</label>
                    <input
                      type="text"
                      value={layout.announcement.text || ''}
                      onChange={(e) => updatePart('announcement', { text: e.target.value })}
                      placeholder="Leave empty to use global Free Delivery text..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Background Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={layout.announcement.bgColor || '#EEDCCD'}
                        onChange={(e) => updatePart('announcement', { bgColor: e.target.value })}
                        className="w-9 h-8 rounded border border-gray-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={layout.announcement.bgColor || ''}
                        onChange={(e) => updatePart('announcement', { bgColor: e.target.value })}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={layout.announcement.textColor || '#01422E'}
                        onChange={(e) => updatePart('announcement', { textColor: e.target.value })}
                        className="w-9 h-8 rounded border border-gray-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={layout.announcement.textColor || ''}
                        onChange={(e) => updatePart('announcement', { textColor: e.target.value })}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Optional Link</label>
                    <input
                      type="text"
                      value={layout.announcement.link || ''}
                      onChange={(e) => updatePart('announcement', { link: e.target.value })}
                      placeholder="e.g. /shipping or /products"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>
                <UploadBox
                  compact
                  label="Announcement Icon"
                  spec="64 × 64 px PNG/WebP"
                  url={layout.announcement.iconUrl}
                  onChange={(iconUrl) => updatePart('announcement', { iconUrl })}
                  onFeedback={setFeedback}
                />
              </div>

              {/* 2. Navbar & Logo + Menu Management */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">2. Navbar, Logo &amp; Menu</h3>
                    <p className="text-[11px] text-gray-500">Hamburger menu, centred logo, account &amp; cart icons on mobile.</p>
                  </div>
                  <VisibilityBtn
                    visible={layout.visibility.navbar}
                    onToggle={() => toggleVisibility('navbar')}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <UploadBox
                    label="Mobile Logo Upload"
                    spec="Transparent PNG/WebP"
                    url={layout.navbar.logoUrl}
                    onChange={(logoUrl) => updatePart('navbar', { logoUrl })}
                    onFeedback={setFeedback}
                  />
                  <UploadBox
                    label="Desktop Logo Upload (Separate)"
                    spec="Optional override"
                    url={layout.navbar.desktopLogoUrl}
                    onChange={(desktopLogoUrl) => updatePart('navbar', { desktopLogoUrl })}
                    onFeedback={setFeedback}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Brand Title Override</label>
                    <input
                      type="text"
                      value={layout.navbar.brandTitle || ''}
                      onChange={(e) => updatePart('navbar', { brandTitle: e.target.value })}
                      placeholder="Optional mobile wordmark"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Brand Tagline Override</label>
                    <input
                      type="text"
                      value={layout.navbar.brandTagline || ''}
                      onChange={(e) => updatePart('navbar', { brandTagline: e.target.value })}
                      placeholder="Optional mobile tagline"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 font-bold text-[#01422e] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(layout.navbar.useCustomMenu)}
                        onChange={(e) => updatePart('navbar', { useCustomMenu: e.target.checked })}
                        className="accent-[#01422e]"
                      />
                      <span>Use Custom Mobile Drawer Menu</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={importNavbarMenu}
                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 font-semibold text-[#01422e] cursor-pointer"
                      >
                        Import Navbar Links
                      </button>
                      <button
                        type="button"
                        onClick={addMenuItem}
                        className="px-2.5 py-1 rounded-lg bg-[#01422e] text-[#EEDCCD] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add Link
                      </button>
                    </div>
                  </div>

                  {layout.navbar.menuItems.map((item, idx) => (
                    <div key={item.id || idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={item.title || ''}
                        onChange={(e) => updateMenuItem(idx, { title: e.target.value })}
                        placeholder="Label"
                        className="col-span-4 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                      />
                      <input
                        type="text"
                        value={item.url || ''}
                        onChange={(e) => updateMenuItem(idx, { url: e.target.value })}
                        placeholder="/products"
                        className="col-span-5 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                      />
                      <div className="col-span-3 flex items-center justify-end gap-1">
                        <button type="button" onClick={() => moveMenuItem(idx, -1)} className="p-1 rounded border bg-white cursor-pointer">
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button type="button" onClick={() => moveMenuItem(idx, 1)} className="p-1 rounded border bg-white cursor-pointer">
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updatePart('navbar', { menuItems: layout.navbar.menuItems.filter((_, i) => i !== idx) })}
                          className="p-1 rounded bg-red-50 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Search Bar */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">3. Search Bar</h3>
                    <p className="text-[11px] text-gray-500">Full-width search input directly below mobile navbar.</p>
                  </div>
                  <VisibilityBtn
                    visible={layout.visibility.search}
                    onToggle={() => toggleVisibility('search')}
                  />
                </div>
                <div className="text-xs">
                  <label className="block font-bold text-gray-700 mb-1">Placeholder Text</label>
                  <input
                    type="text"
                    value={layout.search.placeholder || ''}
                    onChange={(e) => updatePart('search', { placeholder: e.target.value })}
                    placeholder="e.g. Search for ghee, atta, dal..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
              </div>

              {/* 4. Hero Banner (Separate Desktop & Mobile Upload + Crop Controls) */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">4. Hero Banner (Separate Desktop &amp; Mobile)</h3>
                    <p className="text-[11px] text-gray-500">Centred mobile banner content with crop &amp; focal position controls.</p>
                  </div>
                  <VisibilityBtn
                    visible={layout.visibility.hero}
                    onToggle={() => toggleVisibility('hero')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <UploadBox
                    label="Mobile Hero Image"
                    spec="1080 × 810 px (4:3)"
                    url={layout.hero.mobileImageUrl}
                    onChange={(mobileImageUrl) => updatePart('hero', { mobileImageUrl })}
                    onFeedback={setFeedback}
                  />
                  <UploadBox
                    label="Desktop Hero Override"
                    spec="1600 × 600 px (Wide)"
                    url={layout.hero.desktopImageUrl}
                    onChange={(desktopImageUrl) => updatePart('hero', { desktopImageUrl })}
                    onFeedback={setFeedback}
                  />
                </div>

                {/* Mobile Cropping & Positioning Controls */}
                <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-3 text-xs">
                  <p className="font-bold text-[#01422e] flex items-center gap-1.5">
                    <Crop className="w-3.5 h-3.5 text-amber-700" />
                    <span>Mobile Image Cropping &amp; Positioning</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-5">
                      <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-gray-300 bg-[#01422E]">
                        {(layout.hero.mobileImageUrl || heroSlide?.mobileMediaUrl || heroSlide?.mediaUrl) ? (
                          <img
                            src={layout.hero.mobileImageUrl || heroSlide?.mobileMediaUrl || heroSlide?.mediaUrl}
                            alt="Mobile crop preview"
                            style={heroCropStyle(layout.hero.cropConfig)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white/30 text-[10px]">
                            Upload Mobile Hero
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="sm:col-span-7 space-y-2.5">
                      <div>
                        <label className="flex justify-between font-bold text-gray-600 mb-0.5">
                          <span>Horizontal Position</span>
                          <span>{layout.hero.cropConfig.posX}%</span>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={layout.hero.cropConfig.posX}
                          onChange={(e) =>
                            updatePart('hero', {
                              cropConfig: { ...layout.hero.cropConfig, posX: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#01422e]"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between font-bold text-gray-600 mb-0.5">
                          <span>Vertical Position</span>
                          <span>{layout.hero.cropConfig.posY}%</span>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={layout.hero.cropConfig.posY}
                          onChange={(e) =>
                            updatePart('hero', {
                              cropConfig: { ...layout.hero.cropConfig, posY: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#01422e]"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between font-bold text-gray-600 mb-0.5">
                          <span>Zoom</span>
                          <span>{Number(layout.hero.cropConfig.zoom || 1).toFixed(2)}×</span>
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="2"
                          step="0.05"
                          value={layout.hero.cropConfig.zoom}
                          onChange={(e) =>
                            updatePart('hero', {
                              cropConfig: { ...layout.hero.cropConfig, zoom: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#01422e]"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between font-bold text-gray-600 mb-0.5">
                          <span>Overlay Darkness</span>
                          <span>{Math.round(Number(layout.hero.overlayOpacity ?? 0.35) * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="0.85"
                          step="0.05"
                          value={layout.hero.overlayOpacity}
                          onChange={(e) => updatePart('hero', { overlayOpacity: Number(e.target.value) })}
                          className="w-full accent-[#01422e]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Badge Text</label>
                    <input
                      type="text"
                      value={layout.hero.badge || ''}
                      onChange={(e) => updatePart('hero', { badge: e.target.value })}
                      placeholder="Leave empty to use active slide badge"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Image Alt Text (SEO)</label>
                    <input
                      type="text"
                      value={layout.hero.imageAlt || ''}
                      onChange={(e) => updatePart('hero', { imageAlt: e.target.value })}
                      placeholder="Describe mobile hero image"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Heading</label>
                    <input
                      type="text"
                      value={layout.hero.heading || ''}
                      onChange={(e) => updatePart('hero', { heading: e.target.value })}
                      placeholder="Leave empty to use active slide heading"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={layout.hero.description || ''}
                      onChange={(e) => updatePart('hero', { description: e.target.value })}
                      placeholder="Leave empty to use active slide description"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">CTA Text</label>
                    <input
                      type="text"
                      value={layout.hero.ctaText || ''}
                      onChange={(e) => updatePart('hero', { ctaText: e.target.value })}
                      placeholder="e.g. Explore All Products"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">CTA Link</label>
                    <input
                      type="text"
                      value={layout.hero.ctaLink || ''}
                      onChange={(e) => updatePart('hero', { ctaLink: e.target.value })}
                      placeholder="/products"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Welcome Section */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">5. Welcome Section</h3>
                    <p className="text-[11px] text-gray-500">Compact, centre-aligned subtitle, heading &amp; description.</p>
                  </div>
                  <VisibilityBtn
                    visible={layout.visibility.welcome}
                    onToggle={() => toggleVisibility('welcome')}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Subtitle / Pill Tag</label>
                    <input
                      type="text"
                      value={layout.welcome.subtitle || ''}
                      onChange={(e) => updatePart('welcome', { subtitle: e.target.value })}
                      placeholder="Leave empty to use global Welcome tag"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Pill Background Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={layout.welcome.badgeBg || '#EEDCCD'}
                        onChange={(e) => updatePart('welcome', { badgeBg: e.target.value })}
                        className="w-9 h-8 rounded border border-gray-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={layout.welcome.badgeBg || ''}
                        onChange={(e) => updatePart('welcome', { badgeBg: e.target.value })}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Heading</label>
                    <input
                      type="text"
                      value={layout.welcome.heading || ''}
                      onChange={(e) => updatePart('welcome', { heading: e.target.value })}
                      placeholder="Leave empty to use global Welcome heading"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">Description (Optional)</label>
                    <textarea
                      rows={2}
                      value={layout.welcome.description || ''}
                      onChange={(e) => updatePart('welcome', { description: e.target.value })}
                      placeholder="Optional supporting description..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>
              </div>

              {/* 6. Shop by Category (5 per row circular) */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">6. Shop by Category (Circular, 5 per row)</h3>
                    <p className="text-[11px] text-gray-500">Recommended category image size: 400 × 400 px.</p>
                  </div>
                  <VisibilityBtn
                    visible={layout.visibility.categories}
                    onToggle={() => toggleVisibility('categories')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Section Heading</label>
                    <input
                      type="text"
                      value={layout.categories.heading || ''}
                      onChange={(e) => updatePart('categories', { heading: e.target.value })}
                      placeholder="Leave empty to use global Categories title"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Items Per Row</label>
                    <select
                      value={layout.categories.itemsPerRow || 5}
                      onChange={(e) => updatePart('categories', { itemsPerRow: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                    >
                      <option value={3}>3 per row</option>
                      <option value={4}>4 per row</option>
                      <option value={5}>5 per row (Default)</option>
                      <option value={6}>6 per row</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={syncCategoriesFromDb}
                    className="px-3 py-1.5 rounded-xl bg-[#f5efe6] border border-[#dfcbba] text-[#01422e] font-bold cursor-pointer"
                  >
                    Sync Live Categories ({categories.length})
                  </button>
                  <button
                    type="button"
                    onClick={addCustomCategory}
                    className="px-3 py-1.5 rounded-xl bg-[#01422e] text-[#EEDCCD] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Category Item
                  </button>
                  <Link href="/admin/categories" className="text-[#01422e] underline font-semibold ml-auto">
                    Manage Global Categories →
                  </Link>
                </div>

                {layout.categories.customItems.length > 0 && (
                  <div className="space-y-2.5">
                    {layout.categories.customItems.map((cat, idx) => (
                      <div key={cat.id || idx} className="p-3 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] space-y-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#01422e] text-[#EEDCCD]">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={cat.name || ''}
                            onChange={(e) => updateCustomCategory(idx, { name: e.target.value })}
                            placeholder="Category Name"
                            className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                          />
                          <input
                            type="text"
                            value={cat.link || ''}
                            onChange={(e) => updateCustomCategory(idx, { link: e.target.value })}
                            placeholder="/products?category=..."
                            className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white"
                          />
                          <button type="button" onClick={() => moveCustomCategory(idx, -1)} className="p-1 rounded border bg-white cursor-pointer">
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button type="button" onClick={() => moveCustomCategory(idx, 1)} className="p-1 rounded border bg-white cursor-pointer">
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <VisibilityBtn
                            visible={cat.visible}
                            onToggle={() => updateCustomCategory(idx, { visible: cat.visible === false })}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updatePart('categories', {
                                customItems: layout.categories.customItems.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1 rounded bg-red-50 text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <UploadBox
                          compact
                          label="Category Image"
                          spec="400 × 400 px"
                          url={cat.imageUrl}
                          onChange={(imageUrl) => updateCustomCategory(idx, { imageUrl })}
                          onFeedback={setFeedback}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 7. All Products (Two-Column Grid + Selection & Order) */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-sm text-[#01422e]">7. All Products (2-Column Grid)</h3>
                    <p className="text-[11px] text-gray-500">Product details &amp; 1000 × 1000 px images come from Product Management.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href="/admin/products" className="text-xs font-semibold text-[#01422e] underline">
                      Product Panel →
                    </Link>
                    <VisibilityBtn
                      visible={layout.visibility.products}
                      onToggle={() => toggleVisibility('products')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Section Heading</label>
                    <input
                      type="text"
                      value={layout.products.heading || ''}
                      onChange={(e) => updatePart('products', { heading: e.target.value })}
                      placeholder="Leave empty for global heading"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">View All Link Text</label>
                    <input
                      type="text"
                      value={layout.products.viewAllText || ''}
                      onChange={(e) => updatePart('products', { viewAllText: e.target.value })}
                      placeholder="e.g. View All"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Max Products Shown</label>
                    <input
                      type="number"
                      min={2}
                      max={24}
                      value={layout.products.maxItems || 6}
                      onChange={(e) => updatePart('products', { maxItems: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300"
                    />
                  </div>
                </div>

                {/* Selected & Ordered Products */}
                {layout.products.selectedProductIds.length > 0 && (
                  <div className="p-3 rounded-2xl bg-[#EEDCCD]/35 border border-[#dfcbba] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#01422e]">
                        Selected &amp; Ordered ({layout.products.selectedProductIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => updatePart('products', { selectedProductIds: [] })}
                        className="text-red-600 font-semibold hover:underline cursor-pointer"
                      >
                        Clear selection (show all)
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {layout.products.selectedProductIds.map((pid, idx) => {
                        const prod = productById.get(String(pid));
                        if (!prod) return null;
                        return (
                          <div key={pid} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200">
                            <span className="truncate font-medium text-gray-800">
                              <strong className="text-[#01422e] mr-1.5">{idx + 1}.</strong>
                              {prod.name}
                            </span>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button type="button" onClick={() => moveSelectedProduct(idx, -1)} className="p-1 rounded border cursor-pointer">
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => moveSelectedProduct(idx, 1)} className="p-1 rounded border cursor-pointer">
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => toggleProductSelected(pid)} className="p-1 rounded bg-red-50 text-red-600 cursor-pointer">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Product Picker */}
                <div className="space-y-2 text-xs">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search catalog products to pick & order..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                  <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                    {filteredProducts.map((p) => {
                      const pid = String(p._id || p.id);
                      const checked = layout.products.selectedProductIds.includes(pid);
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => toggleProductSelected(pid)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                            checked
                              ? 'border-[#01422e] bg-[#01422e]/10 text-[#01422e] font-bold'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <span className="truncate">{p.name}</span>
                          {checked && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 8. Typography, Colors & Spacing */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-agri-cream-dark shadow-xs space-y-4">
                <div className="pb-2 border-b border-gray-100">
                  <h3 className="font-bold text-sm text-[#01422e] flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-amber-700" />
                    <span>Typography, Colors &amp; Spacing</span>
                  </h3>
                  <p className="text-[11px] text-gray-500">Applies exclusively to the mobile layout.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Heading Font</label>
                    <select
                      value={layout.theme.headingFont}
                      onChange={(e) => updatePart('theme', { headingFont: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                    >
                      {HEADING_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Body Font</label>
                    <select
                      value={layout.theme.bodyFont}
                      onChange={(e) => updatePart('theme', { bodyFont: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                    >
                      {BODY_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </div>

                  {[
                    ['pageBg', 'Page Background'],
                    ['surfaceBg', 'Card Surface'],
                    ['accentColor', 'Brand Accent'],
                    ['headingColor', 'Heading Color'],
                    ['bodyColor', 'Body Text Color'],
                    ['ctaBg', 'CTA Button Bg'],
                    ['ctaText', 'CTA Button Text'],
                  ].map(([field, label]) => (
                    <div key={field}>
                      <label className="block font-bold text-gray-700 mb-1">{label}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={layout.theme[field] || '#01422E'}
                          onChange={(e) => updatePart('theme', { [field]: e.target.value })}
                          className="w-9 h-8 rounded border border-gray-300 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={layout.theme[field] || ''}
                          onChange={(e) => updatePart('theme', { [field]: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300"
                        />
                      </div>
                    </div>
                  ))}

                  <div>
                    <label className="flex justify-between font-bold text-gray-700 mb-1">
                      <span>Section Spacing</span>
                      <span>{layout.theme.sectionSpacing}px</span>
                    </label>
                    <input
                      type="range"
                      min="4"
                      max="40"
                      value={layout.theme.sectionSpacing}
                      onChange={(e) => updatePart('theme', { sectionSpacing: Number(e.target.value) })}
                      className="w-full accent-[#01422e]"
                    />
                  </div>
                  <div>
                    <label className="flex justify-between font-bold text-gray-700 mb-1">
                      <span>Card / Image Radius</span>
                      <span>{layout.theme.cardRadius}px</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="24"
                      value={layout.theme.cardRadius}
                      onChange={(e) => updatePart('theme', { cardRadius: Number(e.target.value) })}
                      className="w-full accent-[#01422e]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: STICKY LIVE MOBILE PREVIEW */}
            {showPreview && (
              <div className="xl:col-span-4 xl:sticky xl:top-20 space-y-2.5">
                <p className="text-center text-xs font-bold text-[#01422e] uppercase tracking-wider">
                  Live Mobile Preview (Before Publishing)
                </p>
                <MobilePhonePreview
                  layout={layout}
                  heroSlide={heroSlide}
                  sectionHeadings={sectionHeadings}
                  categories={categories}
                  products={products}
                  allCategoryTitle={allCategoryTitle}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
