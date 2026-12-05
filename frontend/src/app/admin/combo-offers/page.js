"use client";

import React, { useState, useEffect, useMemo } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Package,
  Search,
  Percent,
  IndianRupee,
  Tag,
  Calendar,
  Eye,
  EyeOff,
  Power,
  X,
  RefreshCw,
  Layers,
  Gift
} from 'lucide-react';

const DEFAULT_FORM = {
  title: '',
  subtitle: '',
  badge: 'COMBO SAVER',
  offerType: 'combo_bundle',
  productIds: [],
  discountType: 'fixed_price',
  discountValue: '',
  minProducts: 2,
  isActive: true,
  showOnHome: true,
  validUntil: '',
  order: 0,
};

const OFFER_TYPE_LABELS = {
  combo_bundle: { label: 'Multi-Product Combo Bundle', hint: 'Customers get special bundle pricing when purchasing all selected products together' },
  multi_buy_discount: { label: 'Multi-Buy Quantity / Set Discount', hint: 'Discount triggers when customer adds minimum quantity/products from selection' },
  special_discount: { label: 'Special Product Deal', hint: 'Exclusive discounted rate or festive deal for featured product(s)' },
};

export default function AdminComboOffersPage() {
  const { isHead, loading: authLoading, canAccessModule, canPerformAction } = useAuth();
  const canView = isHead || canAccessModule('content');
  const canAdd = isHead || canPerformAction('content', 'add');
  const canEdit = isHead || canPerformAction('content', 'edit');
  const canDelete = isHead || canPerformAction('content', 'delete');

  const [offers, setOffers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(DEFAULT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [productSearch, setProductSearch] = useState('');
  const [banner, setBanner] = useState({ text: '', type: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [offersRes, productsRes] = await Promise.all([
        api.getAdminComboOffers(),
        api.getProducts('?includeDrafts=true&limit=250'),
      ]);
      if (offersRes?.success && Array.isArray(offersRes.offers)) {
        setOffers(offersRes.offers);
      } else {
        setBanner({ text: offersRes?.message || 'Failed to load combo offers.', type: 'error' });
      }
      if (productsRes?.success && Array.isArray(productsRes.products)) {
        setProducts(productsRes.products);
      }
    } catch (err) {
      setBanner({ text: err.message || 'Error loading combo offers data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!canView) {
      setLoading(false);
      return;
    }
    loadData();
  }, [authLoading, canView]);

  const productMap = useMemo(() => {
    const m = new Map();
    products.forEach((p) => {
      const id = String(p._id || p.id || '');
      if (id) m.set(id, p);
    });
    return m;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.category || '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const getProductEffectivePrice = (p) => {
    if (!p) return 0;
    const orig = Number(p.originalPrice || 0);
    const cur = Number(p.price || 0);
    if (p.discountPercent > 0 && orig > 0) {
      return Number((orig - (orig * Number(p.discountPercent)) / 100).toFixed(2));
    }
    return cur;
  };

  const selectedProducts = useMemo(() => {
    return form.productIds.map((id) => productMap.get(String(id))).filter(Boolean);
  }, [form.productIds, productMap]);

  const livePreview = useMemo(() => {
    const regularTotal = selectedProducts.reduce((sum, p) => sum + getProductEffectivePrice(p), 0);
    const val = Number(form.discountValue || 0);
    let offerPrice = regularTotal;
    let savings = 0;

    if (regularTotal > 0 && val > 0) {
      if (form.discountType === 'fixed_price') {
        offerPrice = Math.min(regularTotal, val);
        savings = Math.max(0, regularTotal - offerPrice);
      } else if (form.discountType === 'percent') {
        const pct = Math.min(95, Math.max(0, val));
        savings = Number(((regularTotal * pct) / 100).toFixed(2));
        offerPrice = Math.max(0, Number((regularTotal - savings).toFixed(2)));
      } else {
        savings = Math.min(regularTotal, val);
        offerPrice = Math.max(0, Number((regularTotal - savings).toFixed(2)));
      }
    }
    const savingsPct = regularTotal > 0 ? Math.round((savings / regularTotal) * 100) : 0;
    return {
      regularTotal: Number(regularTotal.toFixed(2)),
      offerPrice: Number(offerPrice.toFixed(2)),
      savings: Number(savings.toFixed(2)),
      savingsPct,
    };
  }, [selectedProducts, form.discountType, form.discountValue]);

  const toggleProductSelection = (pid) => {
    const key = String(pid);
    setForm((prev) => {
      const exists = prev.productIds.includes(key);
      const nextIds = exists
        ? prev.productIds.filter((id) => id !== key)
        : [...prev.productIds, key];
      return {
        ...prev,
        productIds: nextIds,
        minProducts: prev.offerType === 'combo_bundle' ? Math.max(2, nextIds.length) : prev.minProducts,
      };
    });
  };

  const resetForm = () => {
    setForm(DEFAULT_FORM);
    setEditingId(null);
    setProductSearch('');
  };

  const handleEditOffer = (offer) => {
    setEditingId(offer._id);
    setForm({
      title: offer.title || '',
      subtitle: offer.subtitle || '',
      badge: offer.badge || 'COMBO SAVER',
      offerType: offer.offerType || 'combo_bundle',
      productIds: Array.isArray(offer.productIds) ? offer.productIds.map(String) : [],
      discountType: offer.discountType || 'fixed_price',
      discountValue: offer.discountValue !== undefined ? String(offer.discountValue) : '',
      minProducts: Number(offer.minProducts || 2),
      isActive: offer.isActive !== false,
      showOnHome: offer.showOnHome !== false,
      validUntil: offer.validUntil ? new Date(offer.validUntil).toISOString().split('T')[0] : '',
      order: Number(offer.order || 0),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBanner({ text: '', type: '' });

    if (editingId && !canEdit) {
      setBanner({ text: 'You do not have permission to edit combo offers.', type: 'error' });
      return;
    }
    if (!editingId && !canAdd) {
      setBanner({ text: 'You do not have permission to create combo offers.', type: 'error' });
      return;
    }

    if (!form.title.trim()) {
      setBanner({ text: 'Please enter a Combo / Offer title.', type: 'error' });
      return;
    }
    if (form.productIds.length === 0) {
      setBanner({ text: 'Please select at least 1 product (2+ recommended for combos).', type: 'error' });
      return;
    }
    if (form.offerType !== 'special_discount' && form.productIds.length < 2) {
      setBanner({ text: 'Please select at least 2 products for a Combo or Multi-Buy offer.', type: 'error' });
      return;
    }
    const val = Number(form.discountValue);
    if (!Number.isFinite(val) || val <= 0) {
      setBanner({ text: 'Please enter a valid positive price or discount value.', type: 'error' });
      return;
    }
    if (form.discountType === 'percent' && val > 95) {
      setBanner({ text: 'Percentage discount cannot exceed 95%.', type: 'error' });
      return;
    }
    if (form.discountType === 'fixed_price' && livePreview.regularTotal > 0 && val >= livePreview.regularTotal) {
      setBanner({ text: `Fixed combo price (₹${val}) should be lower than regular combined price (₹${livePreview.regularTotal}) so customers save money.`, type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        badge: form.badge.trim() || 'COMBO SAVER',
        discountValue: val,
        minProducts: Math.max(1, Number(form.minProducts) || (form.offerType === 'special_discount' ? 1 : form.productIds.length)),
        validUntil: form.validUntil || null,
      };
      const res = editingId
        ? await api.updateComboOffer(editingId, payload)
        : await api.createComboOffer(payload);

      if (res?.success) {
        setBanner({
          text: editingId
            ? `Updated "${payload.title}" in database successfully.`
            : `Created "${payload.title}" & synced to Homepage + Cart/Checkout!`,
          type: 'success',
        });
        resetForm();
        await loadData();
      } else {
        setBanner({ text: res?.message || 'Could not save combo offer.', type: 'error' });
      }
    } catch (err) {
      setBanner({ text: err.message || 'Server error while saving combo offer.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (offer) => {
    if (!canEdit) return;
    try {
      const res = await api.updateComboOffer(offer._id, { isActive: !offer.isActive });
      if (res?.success) {
        setBanner({
          text: `"${offer.title}" is now ${!offer.isActive ? 'ACTIVE' : 'PAUSED'}.`,
          type: 'success',
        });
        await loadData();
      } else {
        setBanner({ text: res?.message || 'Failed to update offer status.', type: 'error' });
      }
    } catch (err) {
      setBanner({ text: err.message || 'Error updating status.', type: 'error' });
    }
  };

  const handleToggleHome = async (offer) => {
    if (!canEdit) return;
    try {
      const res = await api.updateComboOffer(offer._id, { showOnHome: !offer.showOnHome });
      if (res?.success) {
        setBanner({
          text: `"${offer.title}" ${!offer.showOnHome ? 'will now appear' : 'hidden'} on Homepage Discounts & Vedic Combo Offers.`,
          type: 'success',
        });
        await loadData();
      }
    } catch (err) {
      setBanner({ text: err.message || 'Error updating homepage visibility.', type: 'error' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !canDelete) return;
    try {
      const res = await api.deleteComboOffer(deleteTarget._id);
      if (res?.success) {
        setBanner({ text: `Deleted "${deleteTarget.title}".`, type: 'success' });
        if (editingId === deleteTarget._id) resetForm();
        await loadData();
      } else {
        setBanner({ text: res?.message || 'Failed to delete combo offer.', type: 'error' });
      }
    } catch (err) {
      setBanner({ text: err.message || 'Error deleting combo offer.', type: 'error' });
    } finally {
      setDeleteTarget(null);
    }
  };

  if (!authLoading && !canView) {
    return (
      <div className="min-h-screen bg-[#FAF8F2]">
        <AdminHeader title="Discounts & Vedic Combo Offers" subtitle="Bundle builder & special multi-product offers" />
        <ModuleAccessDenied moduleName="Discounts & Vedic Combo Offers" />
      </div>
    );
  }

  const activeCount = offers.filter((o) => o.isActive && !o.isExpired).length;
  const homeCount = offers.filter((o) => o.isActive && o.showOnHome && !o.isExpired).length;
  const bundleCount = offers.filter((o) => o.offerType === 'combo_bundle' || o.offerType === 'multi_buy_discount').length;

  return (
    <div className="min-h-screen bg-[#FAF8F2] pb-16">
      <AdminHeader
        title="Discounts & Vedic Combo Offers"
        subtitle="Create 2-3+ product combos, multi-buy savings, and special bundle pricing saved directly in MongoDB"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <FeedbackBanner
          feedback={banner}
          onClose={() => setBanner({ text: '', type: '' })}
        />

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E6DFD1] p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Offers</span>
              <Layers className="w-4 h-4 text-[#0D3B2E]" />
            </div>
            <p className="text-2xl font-serif font-bold text-[#0D3B2E] mt-2">{offers.length}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Saved in database</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E6DFD1] p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Live Active</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-serif font-bold text-emerald-700 mt-2">{activeCount}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Auto-applied in Cart & Checkout</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E6DFD1] p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Multi-Product Combos</span>
              <Gift className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-serif font-bold text-amber-800 mt-2">{bundleCount}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">2+ products paired bundles</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E6DFD1] p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D3B2E]">On Homepage</span>
              <Sparkles className="w-4 h-4 text-[#D9A738]" />
            </div>
            <p className="text-2xl font-serif font-bold text-[#0D3B2E] mt-2">{homeCount}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Featured in Vedic Combo section</p>
          </div>
        </div>

        {/* Builder Form */}
        {(canAdd || editingId) && (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E6DFD1] shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0D3B2E] to-[#175544] text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-[#F6C453]" />
                <div>
                  <h2 className="text-lg font-serif font-bold">
                    {editingId ? 'Edit Combo / Special Discount Offer' : 'Create New Combo or Special Discount Offer'}
                  </h2>
                  <p className="text-xs text-emerald-100/90">
                    Combine 2, 3 or more Vedic products at a special bundle price or discount — customers save automatically in Cart & Checkout.
                  </p>
                </div>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold transition"
                >
                  <X className="w-3.5 h-3.5" /> Cancel Edit
                </button>
              )}
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Offer Config */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Offer Type *
                  </label>
                  <select
                    value={form.offerType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        offerType: nextType,
                        discountType: nextType === 'combo_bundle' ? prev.discountType : (prev.discountType === 'fixed_price' ? 'percent' : prev.discountType),
                        minProducts: nextType === 'special_discount' ? 1 : Math.max(2, prev.productIds.length || 2),
                      }));
                    }}
                    className="w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F2] px-3.5 py-2.5 text-sm font-medium text-[#0D3B2E] focus:outline-none focus:border-[#0D3B2E]"
                  >
                    <option value="combo_bundle">Multi-Product Combo Bundle (Buy 2-3+ products together)</option>
                    <option value="multi_buy_discount">Multi-Buy Set Discount (Discount when buying min items)</option>
                    <option value="special_discount">Special Product Deal (Exclusive special discount)</option>
                  </select>
                  <p className="text-[11px] text-gray-500 mt-1">{OFFER_TYPE_LABELS[form.offerType]?.hint}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Combo / Offer Title *
                    </label>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Vedic Kitchen Essential Trio"
                      className="w-full rounded-xl border border-[#D8CFC0] px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#0D3B2E]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Highlight Badge
                    </label>
                    <input
                      type="text"
                      value={form.badge}
                      onChange={(e) => setForm({ ...form, badge: e.target.value })}
                      placeholder="e.g. COMBO SAVER / FESTIVE DEAL"
                      className="w-full rounded-xl border border-[#D8CFC0] px-3.5 py-2.5 text-sm font-bold text-[#0D3B2E] focus:outline-none focus:border-[#0D3B2E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Short Description / Customer Tagline
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="e.g. Pair Pure A2 Ghee & Red Chilli Powder together at an exclusive farm bundle rate"
                    className="w-full rounded-xl border border-[#D8CFC0] px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#0D3B2E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Pricing / Discount Rule *
                    </label>
                    <select
                      value={form.discountType}
                      onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                      className="w-full rounded-xl border border-[#D8CFC0] px-3 py-2.5 text-sm font-medium text-[#0D3B2E] focus:outline-none focus:border-[#0D3B2E]"
                    >
                      <option value="fixed_price">Fixed Combo Price (₹)</option>
                      <option value="percent">Percentage Discount (%)</option>
                      <option value="flat">Flat Rupee Off (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      {form.discountType === 'fixed_price'
                        ? 'Final Combo Price (₹) *'
                        : form.discountType === 'percent'
                        ? 'Discount (% OFF) *'
                        : 'Flat Discount (₹ OFF) *'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={form.discountValue}
                      onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                      placeholder={form.discountType === 'percent' ? 'e.g. 15' : 'e.g. 649'}
                      className="w-full rounded-xl border border-[#D8CFC0] px-3.5 py-2.5 text-sm font-bold text-[#0D3B2E] focus:outline-none focus:border-[#0D3B2E]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Valid Until (Optional)
                    </label>
                    <input
                      type="date"
                      value={form.validUntil}
                      onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                      className="w-full rounded-xl border border-[#D8CFC0] px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-[#0D3B2E]"
                    />
                  </div>
                </div>

                {form.offerType === 'multi_buy_discount' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                      Minimum Items Required in Cart
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={form.minProducts}
                      onChange={(e) => setForm({ ...form, minProducts: Number(e.target.value) || 2 })}
                      className="w-40 rounded-xl border border-[#D8CFC0] px-3.5 py-2 text-sm font-bold text-[#0D3B2E]"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="w-4 h-4 accent-[#0D3B2E] rounded"
                    />
                    Active & Auto-Apply in Cart/Checkout
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={form.showOnHome}
                      onChange={(e) => setForm({ ...form, showOnHome: e.target.checked })}
                      className="w-4 h-4 accent-[#0D3B2E] rounded"
                    />
                    Feature on Homepage Vedic Combos
                  </label>
                </div>

                {/* Live Savings Preview Card */}
                <div className="rounded-2xl bg-[#F4EFE4] border border-[#E2D8C3] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0D3B2E]">Live Offer Calculation</span>
                    {livePreview.savings > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[11px] font-bold">
                        Save ₹{livePreview.savings.toFixed(2)} ({livePreview.savingsPct}% OFF)
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center bg-white rounded-xl p-3 border border-[#E6DFD1]">
                    <div>
                      <p className="text-[11px] text-gray-500">Products</p>
                      <p className="text-base font-bold text-[#0D3B2E]">{selectedProducts.length}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Combined MRP/Rate</p>
                      <p className="text-base font-bold text-gray-500 line-through">₹{livePreview.regularTotal.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-700 font-semibold">Combo / Deal Price</p>
                      <p className="text-base font-bold text-emerald-700">₹{livePreview.offerPrice.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Product Picker */}
              <div className="lg:col-span-6 flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Select Bundle Products ({selectedProducts.length} selected) *
                  </label>
                  {selectedProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, productIds: [] }))}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                {/* Selected chips */}
                {selectedProducts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {selectedProducts.map((p) => (
                      <span
                        key={p._id}
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-[#0D3B2E] text-white text-xs font-semibold"
                      >
                        {p.name} (₹{getProductEffectivePrice(p)})
                        <button
                          type="button"
                          onClick={() => toggleProductSelection(p._id)}
                          className="p-0.5 rounded-full hover:bg-white/20"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="relative mb-2.5">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products by name or category..."
                    className="w-full rounded-xl border border-[#D8CFC0] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#0D3B2E]"
                  />
                </div>

                <div className="flex-1 min-h-[260px] max-h-[340px] overflow-y-auto rounded-xl border border-[#E6DFD1] divide-y divide-[#F1EBE0] bg-[#FAF8F2]">
                  {filteredProducts.length === 0 ? (
                    <div className="p-6 text-center text-sm text-gray-500">
                      No matching products found.
                    </div>
                  ) : (
                    filteredProducts.map((prod) => {
                      const pid = String(prod._id || prod.id);
                      const checked = form.productIds.includes(pid);
                      const img = prod.primaryImage?.url || (Array.isArray(prod.images) && prod.images[0]) || prod.image || '/logo.png';
                      const effPrice = getProductEffectivePrice(prod);
                      return (
                        <label
                          key={pid}
                          className={`flex items-center gap-3 p-3 cursor-pointer transition ${
                            checked ? 'bg-emerald-50/90' : 'hover:bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProductSelection(pid)}
                            className="w-4 h-4 accent-[#0D3B2E] rounded flex-shrink-0"
                          />
                          <img
                            src={img}
                            alt={prod.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[#E6DFD1] flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-[#0D3B2E] truncate">{prod.name}</p>
                            <p className="text-xs text-gray-500 truncate">
                              {prod.category || 'Organic'} • {prod.unit || prod.weight || 'Pack'}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-sm font-bold text-[#0D3B2E]">₹{effPrice}</p>
                            {prod.discountPercent > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700">{prod.discountPercent}% off</span>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>

                <div className="mt-4 flex justify-end gap-3">
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-bold text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0D3B2E] hover:bg-[#145240] text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
                  >
                    {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    {editingId ? 'Save Updated Offer' : 'Publish Combo Offer'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Existing Offers List */}
        <div className="bg-white rounded-2xl border border-[#E6DFD1] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-serif font-bold text-[#0D3B2E]">
                Configured Discounts & Vedic Combo Offers ({offers.length})
              </h3>
              <p className="text-xs text-gray-500">
                Active offers appear on Homepage and apply automatically when matching products are in customer Cart/Checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CFC0] text-xs font-bold text-[#0D3B2E] hover:bg-[#FAF8F2]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-500 text-sm">Loading Vedic combo offers...</div>
          ) : offers.length === 0 ? (
            <div className="p-12 text-center">
              <Gift className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-base font-bold text-gray-700">No Discounts or Vedic Combo Offers created yet</p>
              <p className="text-xs text-gray-500 mt-1">
                Use the builder above to pair 2–3+ organic products into a special combo or multi-buy discount.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE0]">
              {offers.map((offer) => (
                <div key={offer._id} className="p-5 hover:bg-[#FAF8F2]/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0D3B2E] text-[#F6C453] text-[11px] font-bold uppercase tracking-wider">
                        {offer.badge || 'COMBO SAVER'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        {offer.offerType === 'combo_bundle'
                          ? 'Combo Bundle'
                          : offer.offerType === 'multi_buy_discount'
                          ? `Multi-Buy (${offer.minProducts}+ items)`
                          : 'Special Deal'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          offer.isExpired
                            ? 'bg-red-100 text-red-700'
                            : offer.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {offer.isExpired ? 'EXPIRED' : offer.isActive ? 'LIVE' : 'PAUSED'}
                      </span>
                      {offer.showOnHome && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold">
                          Homepage Featured
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-serif font-bold text-[#0D3B2E]">{offer.title}</h4>
                      {offer.subtitle && <p className="text-xs text-gray-600 mt-0.5">{offer.subtitle}</p>}
                    </div>

                    {/* Product Chips */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(offer.products || []).map((prod) => (
                        <div
                          key={prod._id}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#FAF8F2] border border-[#E6DFD1]"
                        >
                          <img
                            src={prod.image || '/logo.png'}
                            alt={prod.name}
                            className="w-7 h-7 rounded-md object-cover border border-[#E6DFD1]"
                          />
                          <div className="text-xs">
                            <span className="font-bold text-[#0D3B2E]">{prod.name}</span>
                            <span className="text-gray-500 ml-1">({prod.unit} • ₹{prod.price})</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pricing & Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 flex-shrink-0">
                    <div className="text-left lg:text-right">
                      <div className="flex items-baseline gap-2 lg:justify-end">
                        <span className="text-xl font-bold text-[#0D3B2E]">₹{Number(offer.offerPrice || 0).toFixed(2)}</span>
                        <span className="text-xs text-gray-400 line-through">₹{Number(offer.regularTotal || 0).toFixed(2)}</span>
                      </div>
                      <p className="text-xs font-bold text-emerald-700">
                        Customer Saves ₹{Number(offer.savings || 0).toFixed(2)} ({offer.savingsPct || 0}% OFF)
                      </p>
                      {offer.validUntil && (
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Valid till {new Date(offer.validUntil).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleHome(offer)}
                            title={offer.showOnHome ? 'Hide from Homepage' : 'Show on Homepage'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8CFC0] text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            {offer.showOnHome ? <Eye className="w-3.5 h-3.5 text-blue-600" /> : <EyeOff className="w-3.5 h-3.5 text-gray-400" />}
                            Home
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(offer)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                              offer.isActive
                                ? 'border-amber-300 text-amber-800 hover:bg-amber-50'
                                : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            {offer.isActive ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditOffer(offer)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8CFC0] text-xs font-semibold text-[#0D3B2E] hover:bg-[#FAF8F2]"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(offer)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Combo Offer?"
        message={deleteTarget ? `Remove "${deleteTarget.title}" permanently? It will immediately stop appearing on the storefront and cart.` : ''}
        confirmText="Delete Offer"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
