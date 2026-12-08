"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Tag,
  Plus,
  Trash2,
  Edit,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Users,
  ShieldCheck,
  Percent,
  Calendar,
  Save,
  RefreshCw,
  Download,
  Printer,
  Gift,
  ArrowRight
} from 'lucide-react';

export default function AdminCouponsPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewCoupons = isHead || canAccessModule('content');
  const canAddCoupons = isHead || canPerformAction('content', 'add');
  const canEditCoupons = isHead || canPerformAction('content', 'edit');
  const canDeleteCoupons = isHead || canPerformAction('content', 'delete');
  const canExportCoupons = isHead || canPerformAction('content', 'export');

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  // Top Offer Strip Settings
  const [offerSettings, setOfferSettings] = useState({
    topStripText: '100% Traditional Bilona Ghee, Stone-ground Flour & Spices',
    freeDeliveryText: 'Free Delivery over ₹999',
    freeDeliveryThreshold: 999
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!settingsFeedback?.text) return;
    const t = setTimeout(() => setSettingsFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [settingsFeedback]);

  // New Coupon Form Fields
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState('flat');
  const [discountAmount, setDiscountAmount] = useState('');
  const [minOrderValue, setMinOrderValue] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [assignedUsers, setAssignedUsers] = useState('');
  const [validityDays, setValidityDays] = useState(7);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!couponFeedback?.text) return;
    const t = setTimeout(() => setCouponFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [couponFeedback]);

  // Custom Delete Confirm Modal State
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    couponId: null,
    couponCode: '',
    loading: false
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, oRes] = await Promise.all([
        api.getCoupons(),
        api.getOfferSettings()
      ]);

      if (cRes && cRes.success && Array.isArray(cRes.coupons)) {
        setCoupons(cRes.coupons.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      }
      if (oRes && oRes.success && oRes.settings) {
        setOfferSettings({
          topStripText: oRes.settings.topStripText || '100% Traditional Bilona Ghee, Stone-ground Flour & Spices',
          freeDeliveryText: oRes.settings.freeDeliveryText || 'Free Delivery over ₹999',
          freeDeliveryThreshold: oRes.settings.freeDeliveryThreshold || 999
        });
      }
    } catch (e) {
      console.error('Error loading coupon admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewCoupons) {
      setLoading(false);
      return;
    }
    loadData();
  }, [canViewCoupons]);

  // Save Top Offer Strip Settings
  const handleSaveOfferSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback({ text: '', type: '' });

    try {
      const res = await api.updateOfferSettings(offerSettings);
      if (res && res.success) {
        setSettingsFeedback({ text: 'Top banner announcement & promo text updated across website!', type: 'success' });
      } else {
        setSettingsFeedback({ text: res?.message || 'Failed to update offer strip', type: 'error' });
      }
    } catch (err) {
      setSettingsFeedback({ text: 'Error connecting to server', type: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  // Create New Coupon
  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setCouponFeedback({ text: '', type: '' });

    if (!code.trim() || !title.trim() || !discountAmount) {
      setCouponFeedback({ text: 'Please fill in Coupon Code, Title, and Discount Amount.', type: 'error' });
      return;
    }

    setCreating(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        discountType,
        discountAmount: Number(discountAmount),
        minOrderValue: Number(minOrderValue) || 0,
        targetType,
        assignedUsers: targetType === 'specific'
          ? assignedUsers.split(',').map((u) => u.trim().toLowerCase()).filter(Boolean)
          : [],
        validityDays: Number(validityDays) || 7
      };

      const res = editingCouponId
        ? await api.updateCoupon(editingCouponId, payload)
        : await api.createCoupon(payload);
      if (res && res.success) {
        setCouponFeedback({
          text: editingCouponId
            ? `Coupon "${payload.code}" updated successfully!`
            : `Coupon "${payload.code}" created and activated successfully!`,
          type: 'success',
        });
        setEditingCouponId(null);
        // Reset form
        setCode('');
        setTitle('');
        setDescription('');
        setDiscountType('flat');
        setDiscountAmount('');
        setMinOrderValue('');
        setTargetType('all');
        setAssignedUsers('');
        setValidityDays(7);
        loadData();
      } else {
        setCouponFeedback({ text: res?.message || (editingCouponId ? 'Failed to update coupon' : 'Failed to create coupon'), type: 'error' });
      }
    } catch (err) {
      setCouponFeedback({ text: 'Server error creating coupon', type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  // Start editing a coupon
  const handleEditCoupon = (coupon) => {
    setEditingCouponId(coupon._id);
    setCode(coupon.code || '');
    setTitle(coupon.title || '');
    setDescription(coupon.description || '');
    setDiscountType(coupon.discountType || 'flat');
    setDiscountAmount(String(coupon.discountAmount ?? ''));
    setMinOrderValue(String(coupon.minOrderValue ?? ''));
    setTargetType(coupon.targetType === 'specific' ? 'specific' : 'all');
    setAssignedUsers(Array.isArray(coupon.assignedUsers) ? coupon.assignedUsers.join(', ') : '');
    setValidityDays(Number(coupon.validityDays) || 7);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 280, behavior: 'smooth' });
    }
  };

  // Toggle active status
  const handleToggleActive = async (coupon) => {
    try {
      const res = await api.updateCoupon(coupon._id, { isActive: !coupon.isActive });
      if (res && res.success) {
        setCouponFeedback({
          text: `Coupon "${coupon.code}" ${!coupon.isActive ? 'activated' : 'disabled'} successfully!`,
          type: 'success',
        });
        loadData();
      }
    } catch (e) {
      console.error('Error toggling coupon status:', e);
    }
  };

  // Open custom modal for delete
  const handleDeleteCoupon = (id, couponCode) => {
    setDeleteConfirm({
      isOpen: true,
      couponId: id,
      couponCode: couponCode || 'coupon',
      loading: false
    });
  };

  // Perform permanent delete upon confirmation
  const confirmDeleteCoupon = async () => {
    if (!deleteConfirm.couponId) return;
    try {
      setDeleteConfirm((prev) => ({ ...prev, loading: true }));
      const res = await api.deleteCoupon(deleteConfirm.couponId);
      if (res && res.success) {
        setCoupons((prev) => prev.filter((c) => c._id !== deleteConfirm.couponId));
        setCouponFeedback({ text: `Coupon "${deleteConfirm.couponCode}" deleted successfully!`, type: 'success' });
      } else {
        setCouponFeedback({ text: res?.message || 'Failed to delete coupon.', type: 'error' });
      }
    } catch (e) {
      console.error('Error deleting coupon:', e);
    } finally {
      setDeleteConfirm({ isOpen: false, couponId: null, couponCode: '', loading: false });
    }
  };

  // Download CSV with clear heading
  const handleDownloadCSV = () => {
    if (!coupons.length) {
      alert('No coupon data to export.');
      return;
    }

    const titleRow = `"AGRIVEDAM - DISCOUNT COUPONS & VOUCHERS REPORT (Exported on ${new Date().toLocaleDateString('en-IN')})"`;
    const headers = ['Code', 'Title', 'Description', 'Discount Type', 'Discount Amount', 'Min Order', 'Target', 'Expiry Date', 'Status'];
    const rows = coupons.map((c) => [
      `"${c.code}"`,
      `"${(c.title || '').replace(/"/g, '""')}"`,
      `"${(c.description || '').replace(/"/g, '""')}"`,
      `"${c.discountType}"`,
      `"${c.discountType === 'percentage' ? c.discountAmount + '%' : '₹' + c.discountAmount}"`,
      `"${c.minOrderValue || 0}"`,
      `"${c.targetType === 'specific' ? (c.assignedUsers || []).join(';') : 'All'}"`,
      `"${c.expiryDate ? new Date(c.expiryDate).toLocaleDateString('en-IN') : 'N/A'}"`,
      `"${c.isActive && new Date(c.expiryDate) >= new Date() ? 'Active' : 'Expired/Disabled'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [titleRow, '', headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agrivedam_coupons_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Table
  const handlePrint = () => {
    window.print();
  };

  const activeCount = coupons.filter((c) => c.isActive && new Date(c.expiryDate) >= new Date()).length;
  const expiredCount = coupons.filter((c) => new Date(c.expiryDate) < new Date()).length;

  if (!canViewCoupons) {
    return <ModuleAccessDenied moduleTitle="Special Offers & Discount Vouchers" />;
  }

  return (
    <>
      <AdminHeader
        title="Special Offers & Discount Vouchers"
        subtitle="Manage website announcement strip banner, promotional coupons, and targeted customer vouchers"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* METRICS ROW */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 print:hidden">
          
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 flex-shrink-0">
              <Tag className="w-6 h-6 text-agri-gold-dark" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                Total Coupons
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                {coupons.length}
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Created across platform</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800 flex-shrink-0">
              <Gift className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Active & Redeemable
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-emerald-800">
                {activeCount}
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Ready for checkout use</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-600 flex-shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                Expired Vouchers
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-gray-700">
                {expiredCount}
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Past their validity period</p>
            </div>
          </div>

        </div>

        {/* SECTION 1: TOP ANNOUNCEMENT STRIP SETTINGS */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs space-y-5 print:hidden">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
            <div className="w-10 h-10 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e]">
              <Sparkles className="w-5 h-5 text-agri-gold-dark" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
                Top Announcement Strip & Free Delivery Banner
              </h2>
              <p className="text-xs text-gray-500">
                This marquee banner runs live at the very top of all customer-facing store pages.
              </p>
            </div>
          </div>

          <FeedbackBanner
            feedback={settingsFeedback}
            onClose={() => setSettingsFeedback({ text: '', type: '' })}
          />

          <form onSubmit={handleSaveOfferSettings} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-6">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Top Announcement Text (Offers / Brand Highlight)
              </label>
              <input
                type="text"
                value={offerSettings.topStripText}
                onChange={(e) => setOfferSettings({ ...offerSettings, topStripText: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e] font-medium"
                placeholder="e.g. 100% Traditional Bilona Ghee, Stone-ground Flour & Spices"
                required
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Free Delivery Banner Tag
              </label>
              <input
                type="text"
                value={offerSettings.freeDeliveryText}
                onChange={(e) => setOfferSettings({ ...offerSettings, freeDeliveryText: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e] font-medium"
                placeholder="e.g. Free Delivery over ₹999"
              />
            </div>

            {canEditCoupons && (
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Banner'}</span>
                </button>
              </div>
            )}
          </form>
        </div>

        {/* SECTION 2: CREATE / EDIT COUPON */}
        {(canAddCoupons || (canEditCoupons && editingCouponId)) && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs space-y-5 print:hidden">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
              <Plus className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
                {editingCouponId ? `Edit Discount Coupon (${code})` : 'Generate New Discount Coupon'}
              </h2>
              <p className="text-xs text-gray-500">
                Create a voucher code with flat ₹ or % discount, validity in days, and optional user assignment.
              </p>
            </div>
          </div>

          <FeedbackBanner
            feedback={couponFeedback}
            onClose={() => setCouponFeedback({ text: '', type: '' })}
          />

          <form onSubmit={handleCreateCoupon} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. VEDIC100"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs uppercase font-mono font-bold bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Offer Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Welcome Discount"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] font-bold focus:outline-hidden focus:border-[#01422e] cursor-pointer"
                >
                  <option value="flat">Flat Rupee (₹ OFF)</option>
                  <option value="percentage">Percentage (% OFF)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Discount Value * {discountType === 'flat' ? '(in ₹)' : '(in %)'}
                </label>
                <input
                  type="number"
                  min="1"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  placeholder={discountType === 'flat' ? '100' : '15'}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Minimum Order Value (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={minOrderValue}
                  onChange={(e) => setMinOrderValue(e.target.value)}
                  placeholder="0 for no minimum"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Validity (Day Limit) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={validityDays}
                  onChange={(e) => setValidityDays(e.target.value)}
                  placeholder="7"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] font-bold focus:outline-hidden focus:border-[#01422e]"
                  required
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  Expires {validityDays || 7} days after creation.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Target Customer Allocation *
                </label>
                <div className="flex items-center gap-4 mt-2.5">
                  <label className="flex items-center gap-1.5 text-xs text-gray-800 cursor-pointer">
                    <input
                      type="radio"
                      name="target"
                      checked={targetType === 'all'}
                      onChange={() => setTargetType('all')}
                      className="accent-[#01422e]"
                    />
                    <span>All Customers</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-gray-800 cursor-pointer">
                    <input
                      type="radio"
                      name="target"
                      checked={targetType === 'specific'}
                      onChange={() => setTargetType('specific')}
                      className="accent-[#01422e]"
                    />
                    <span>Specific User</span>
                  </label>
                </div>
              </div>
            </div>

            {targetType === 'specific' && (
              <div className="bg-[#f5efe6] p-4 rounded-2xl border border-[#dfcbba]">
                <label className="block text-xs font-bold text-[#01422e] mb-1">
                  Specific Customer Email(s)
                </label>
                <input
                  type="text"
                  value={assignedUsers}
                  onChange={(e) => setAssignedUsers(e.target.value)}
                  placeholder="customer@example.com (comma separated for multiple)"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:outline-hidden focus:border-[#01422e]"
                  required
                />
                <p className="text-[10px] text-gray-600 mt-1">
                  Only the specified registered customer will be able to apply this voucher.
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Description / Internal Note (Optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Special festive celebration reward"
                className="w-full px-4 py-2 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {creating
                    ? (editingCouponId ? 'Updating...' : 'Generating...')
                    : (editingCouponId ? 'Update Coupon' : 'Generate & Activate Coupon')}
                </span>
              </button>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCouponId(null);
                    setCode('');
                    setTitle('');
                    setDescription('');
                    setDiscountType('flat');
                    setDiscountAmount('');
                    setMinOrderValue('');
                    setTargetType('all');
                    setAssignedUsers('');
                    setValidityDays(7);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>
          </form>
        </div>
        )}

        {/* Print-Only Report Header */}
        <div className="hidden print:block mb-4 pb-3 border-b-2 border-gray-900">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold font-serif text-gray-900">AGRIVEDAM - Promotional Coupons & Vouchers</h1>
              <p className="text-xs text-gray-600">Active & Historical Discount Codes • Export Date: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
            <div className="text-right text-xs text-gray-600 font-mono">
              Total Coupons: {coupons.length}
            </div>
          </div>
        </div>

        {/* SECTION 3: ALL GENERATED COUPONS TABLE */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs">
          
          {/* Header Controls */}
          <div className="p-5 sm:p-6 border-b border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
                Active & Historic Coupons ({coupons.length})
              </h2>
              <p className="text-xs text-gray-500">
                Manage vouchers, toggle live active status, export data, or delete expired codes.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto print:hidden">
              <button
                onClick={loadData}
                className="p-2 sm:px-3 sm:py-2 bg-white border border-[#dfcbba] hover:bg-[#f5efe6] text-[#01422e] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Refresh Coupons"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              {canExportCoupons && (
                <button
                  onClick={handleDownloadCSV}
                  className="p-2 sm:px-3.5 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  title="Download CSV"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="hidden sm:inline">Download CSV</span>
                </button>
              )}

              <button
                onClick={handlePrint}
                className="p-2 sm:px-3.5 sm:py-2 bg-[#f5efe6] hover:bg-[#ebdcc8] text-[#01422e] border border-[#dfcbba] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Print Table"
              >
                <Printer className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </div>

          {/* Mobile Swipe Hint */}
          <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40 print:hidden">
            <span>Swipe sideways to view full table details</span>
            <span className="font-mono text-xs text-agri-gold">⟷</span>
          </div>

          {/* Table Container: Auto vertical scroll after ~10 rows (580px) with sticky header */}
          <div className="overflow-x-auto max-h-[580px] overflow-y-auto scrollbar-thin print:max-h-none print:overflow-visible">
            <table className="w-full text-left text-xs min-w-[780px] border-collapse">
              <thead className="sticky top-0 z-10 bg-[#f5efe6] text-[#01422e] border-b border-[#dfcbba] shadow-2xs">
                <tr className="bg-[#f5efe6] text-[#01422e] border-b border-[#dfcbba]">
                  <th className="py-3 px-4 font-bold">Code</th>
                  <th className="py-3 px-4 font-bold">Offer Title</th>
                  <th className="py-3 px-4 font-bold">Discount</th>
                  <th className="py-3 px-4 font-bold">Min Order</th>
                  <th className="py-3 px-4 font-bold">Target</th>
                  <th className="py-3 px-4 font-bold">Validity / Expiry</th>
                  <th className="py-3 px-4 font-bold text-center">Status</th>
                  <th className="py-3 px-4 font-bold text-center print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-500">
                      Loading coupons...
                    </td>
                  </tr>
                ) : coupons.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-500">
                      No discount coupons created yet. Use the form above to generate your first coupon.
                    </td>
                  </tr>
                ) : (
                  coupons.map((coupon) => {
                    const isExpired = new Date(coupon.expiryDate) < new Date();

                    return (
                      <tr key={coupon._id} className="hover:bg-[#fcfaf7] transition">
                        <td className="py-3 px-4 font-mono font-bold text-[#01422e]">
                          <span className="bg-amber-100/60 px-2.5 py-1 rounded-md border border-amber-300">
                            {coupon.code}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-gray-800">
                          {coupon.title}
                        </td>
                        <td className="py-3 px-4 font-black text-emerald-800">
                          {coupon.discountType === 'percentage'
                            ? `${coupon.discountAmount}% OFF`
                            : `₹${coupon.discountAmount} OFF`}
                        </td>
                        <td className="py-3 px-4 text-gray-600 font-mono">
                          ₹{coupon.minOrderValue || 0}
                        </td>
                        <td className="py-3 px-4">
                          {coupon.targetType === 'specific' ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                              {coupon.assignedUsers?.join(', ') || 'Specific User'}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                              All Customers
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-gray-700">{coupon.validityDays} Days</span>
                            <span className={`text-[10px] ${isExpired ? 'text-red-600 font-bold' : 'text-gray-500'}`}>
                              {isExpired ? 'Expired: ' : 'Till: '}
                              {new Date(coupon.expiryDate).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            disabled={!canEditCoupons}
                            onClick={() => handleToggleActive(coupon)}
                            className={`px-3 py-1 rounded-full text-[10px] font-bold transition shadow-2xs disabled:opacity-50 ${
                              canEditCoupons ? 'cursor-pointer' : 'cursor-not-allowed'
                            } ${
                              coupon.isActive && !isExpired
                                ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-600 border border-gray-300'
                            }`}
                          >
                            {coupon.isActive && !isExpired ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-center print:hidden">
                          <div className="inline-flex items-center justify-center gap-1">
                            {canEditCoupons && (
                              <button
                                type="button"
                                onClick={() => handleEditCoupon(coupon)}
                                className="p-1.5 text-blue-600 hover:text-blue-800 rounded-lg hover:bg-blue-50 transition cursor-pointer"
                                title="Edit coupon"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}
                            {canDeleteCoupons && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCoupon(coupon._id, coupon.code)}
                                className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                                title="Delete coupon"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Custom Confirmation Modal for Coupon Delete */}
        <ConfirmModal
          isOpen={deleteConfirm.isOpen}
          title="Delete Coupon Permanently?"
          message={`Are you sure you want to permanently delete coupon "${deleteConfirm.couponCode}"? Customers will no longer be able to redeem this code at checkout.`}
          confirmText="Delete Coupon"
          cancelText="Cancel"
          type="danger"
          loading={deleteConfirm.loading}
          onConfirm={confirmDeleteCoupon}
          onCancel={() => setDeleteConfirm({ isOpen: false, couponId: null, couponCode: '', loading: false })}
        />

      </main>
    </>
  );
}
