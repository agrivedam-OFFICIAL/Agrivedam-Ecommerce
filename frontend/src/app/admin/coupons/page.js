"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import FeedbackBanner from '../../../components/FeedbackBanner';
import {
  Tag,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Users,
  ShieldCheck,
  Percent,
  Calendar,
  Save,
  RefreshCw
} from 'lucide-react';

export default function AdminCouponsPage() {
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
  const [creating, setCreating] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState({ text: '', type: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, oRes] = await Promise.all([
        api.getCoupons(),
        api.getOfferSettings()
      ]);

      if (cRes.success && Array.isArray(cRes.coupons)) {
        setCoupons(cRes.coupons);
      }
      if (oRes.success && oRes.settings) {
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
    loadData();
  }, []);

  // Save Top Offer Strip Settings
  const handleSaveOfferSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback({ text: '', type: '' });

    try {
      const res = await api.updateOfferSettings(offerSettings);
      if (res.success) {
        setSettingsFeedback({ text: 'Top banner offer updated across store!', type: 'success' });
      } else {
        setSettingsFeedback({ text: res.message || 'Failed to update offer', type: 'error' });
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

    if (!code.trim()) {
      setCouponFeedback({ text: 'Coupon code is required (e.g. VEDIC100)', type: 'error' });
      return;
    }
    if (!title.trim()) {
      setCouponFeedback({ text: 'Offer title is required', type: 'error' });
      return;
    }
    if (!discountAmount || Number(discountAmount) <= 0) {
      setCouponFeedback({ text: 'Please enter a valid discount amount', type: 'error' });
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
        assignedUsers: targetType === 'specific' ? assignedUsers : '',
        validityDays: Number(validityDays) || 7
      };

      const res = await api.createCoupon(payload);
      if (res.success && res.coupon) {
        setCouponFeedback({ text: `Coupon ${res.coupon.code} created and live!`, type: 'success' });
        setCode('');
        setTitle('');
        setDescription('');
        setDiscountAmount('');
        setMinOrderValue('');
        setAssignedUsers('');
        setValidityDays(7);
        loadData();
      } else {
        setCouponFeedback({ text: res.message || 'Failed to create coupon', type: 'error' });
      }
    } catch (err) {
      setCouponFeedback({ text: 'Server error creating coupon', type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  // Toggle active status
  const handleToggleActive = async (coupon) => {
    try {
      const res = await api.updateCoupon(coupon._id, { isActive: !coupon.isActive });
      if (res.success) {
        loadData();
      }
    } catch (e) {
      console.error('Error toggling coupon status:', e);
    }
  };

  // Delete coupon
  const handleDeleteCoupon = async (id, code) => {
    if (!window.confirm(`Are you sure you want to permanently delete coupon "${code}"?`)) {
      return;
    }
    try {
      const res = await api.deleteCoupon(id);
      if (res.success) {
        setCoupons(prev => prev.filter(c => c._id !== id));
      }
    } catch (e) {
      console.error('Error deleting coupon:', e);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-[#dfcbba] gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 py-0.5 rounded-full border border-agri-gold/30">
            <Tag className="w-3.5 h-3.5 text-agri-gold-dark" />
            <span>Special Offers & Vouchers</span>
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 mt-2">
            Discount Coupon & Offer Manager
          </h1>
          <p className="text-xs text-gray-600 mt-1">
            Configure site-wide top announcement banners and generate personalized or universal discount vouchers with strict day limits.
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#dfcbba] hover:bg-[#f5efe6] text-xs font-bold text-[#01422e] rounded-xl shadow-2xs transition self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh List</span>
        </button>
      </div>

      {/* SECTION 1: TOP ANNOUNCEMENT STRIP SETTINGS */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-gray-100">
          <Sparkles className="w-5 h-5 text-agri-gold-dark" />
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              Top Announcement Strip & Free Delivery Banner
            </h2>
            <p className="text-xs text-gray-500">
              This message appears at the very top of every page in the golden strip.
            </p>
          </div>
        </div>

        <div className="mb-5">
          <FeedbackBanner
            feedback={settingsFeedback}
            onClose={() => setSettingsFeedback({ text: '', type: '' })}
          />
        </div>

        <form onSubmit={handleSaveOfferSettings} className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Top Announcement Text
            </label>
            <input
              type="text"
              value={offerSettings.topStripText}
              onChange={(e) => setOfferSettings({ ...offerSettings, topStripText: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
              placeholder="e.g. 100% Traditional Bilona Ghee, Stone-ground Flour & Spices"
              required
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Free Delivery Promo Text
            </label>
            <input
              type="text"
              value={offerSettings.freeDeliveryText}
              onChange={(e) => setOfferSettings({ ...offerSettings, freeDeliveryText: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
              placeholder="e.g. Free Delivery over ₹999"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Update Strip'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: CREATE NEW COUPON */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-agri-gold/20 flex items-center justify-center text-[#01422e]">
            <Plus className="w-5 h-5 text-agri-gold-dark" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              Generate New Discount Coupon
            </h2>
            <p className="text-xs text-gray-500">
              Create a custom voucher code, set ₹ discount, validity in days, and assign to all customers or a specific customer.
            </p>
          </div>
        </div>

        <div className="mb-5">
          <FeedbackBanner
            feedback={couponFeedback}
            onClose={() => setCouponFeedback({ text: '', type: '' })}
          />
        </div>

        <form onSubmit={handleCreateCoupon} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Coupon Code *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. PURE100"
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
                placeholder="e.g. Pure Bilona Welcome Discount"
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
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] font-bold focus:outline-hidden focus:border-[#01422e]"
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
                placeholder={discountType === 'flat' ? 'e.g. 100 for ₹100 OFF' : 'e.g. 15 for 15% OFF'}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Minimum Order Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
                placeholder="e.g. 499 (0 for no limit)"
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
                placeholder="e.g. 7 days"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] font-bold focus:outline-hidden focus:border-[#01422e]"
                required
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Expires in {validityDays || 7} days from generation date.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Target Allocation *
              </label>
              <div className="flex items-center gap-4 mt-2">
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
                  <span>Specific Customer</span>
                </label>
              </div>
            </div>
          </div>

          {targetType === 'specific' && (
            <div className="bg-[#f5efe6] p-4 rounded-2xl border border-[#dfcbba]">
              <label className="block text-xs font-bold text-[#01422e] mb-1">
                Specific Customer Email Address(es)
              </label>
              <input
                type="text"
                value={assignedUsers}
                onChange={(e) => setAssignedUsers(e.target.value)}
                placeholder="e.g. customer@example.com (comma separated for multiple)"
                className="w-full px-4 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:outline-hidden focus:border-[#01422e]"
                required
              />
              <p className="text-[10px] text-gray-600 mt-1">
                Only the specified user will see and be able to redeem this coupon from their "My Coupons" section.
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Description / Notes (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Special anniversary gift for loyal patron"
              className="w-full px-4 py-2 rounded-xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e]"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={creating}
              className="px-6 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? 'Generating...' : 'Generate & Activate Coupon'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 3: ALL GENERATED COUPONS */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              Active & Historic Coupons ({coupons.length})
            </h2>
            <p className="text-xs text-gray-500">
              Manage existing vouchers, toggle active status or remove expired codes.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="py-12 text-center max-w-sm mx-auto">
            <Tag className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-xs text-gray-500">No discount coupons generated yet. Use the form above to create your first coupon.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#dfcbba] bg-[#f5efe6] text-[#01422e]">
                  <th className="p-3 font-bold">Code</th>
                  <th className="p-3 font-bold">Title</th>
                  <th className="p-3 font-bold">Discount</th>
                  <th className="p-3 font-bold">Min Order</th>
                  <th className="p-3 font-bold">Target</th>
                  <th className="p-3 font-bold">Day Limit / Expiry</th>
                  <th className="p-3 font-bold text-center">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {coupons.map((coupon) => {
                  const isExpired = new Date(coupon.expiryDate) < new Date();

                  return (
                    <tr key={coupon._id} className="hover:bg-[#fcfbf9] transition">
                      <td className="p-3 font-mono font-bold text-[#01422e]">
                        {coupon.code}
                      </td>
                      <td className="p-3 font-semibold text-gray-800">
                        {coupon.title}
                      </td>
                      <td className="p-3 font-black text-emerald-800">
                        {coupon.discountType === 'percentage' ? `${coupon.discountAmount}% OFF` : `₹${coupon.discountAmount} OFF`}
                      </td>
                      <td className="p-3 text-gray-600">
                        ₹{coupon.minOrderValue || 0}
                      </td>
                      <td className="p-3">
                        {coupon.targetType === 'specific' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                            {coupon.assignedUsers?.join(', ') || 'Specific User'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                            All Users
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-700">{coupon.validityDays} days</span>
                          <span className={`text-[10px] ${isExpired ? 'text-red-600 font-bold' : 'text-gray-500'}`}>
                            {isExpired ? 'Expired: ' : 'Till: '}
                            {new Date(coupon.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(coupon)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            coupon.isActive && !isExpired
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-gray-100 text-gray-600 border border-gray-200'
                          }`}
                        >
                          {coupon.isActive && !isExpired ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(coupon._id, coupon.code)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                          title="Delete coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
