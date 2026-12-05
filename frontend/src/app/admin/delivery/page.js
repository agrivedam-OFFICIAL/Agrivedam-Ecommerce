"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import {
  Truck,
  Save,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  Zap,
  Info,
  PackageCheck,
  Calculator,
  RefreshCw
} from 'lucide-react';

export default function AdminDeliveryPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewDelivery = isHead || canAccessModule('content');
  const canEditDelivery = isHead || canPerformAction('content', 'edit');

  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(999);
  const [standardDeliveryCharge, setStandardDeliveryCharge] = useState(70);
  const [testCartValue, setTestCartValue] = useState(850);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  async function loadSettings() {
    try {
      setLoading(true);
      const res = await api.getDeliverySettings();
      if (res && res.success && res.settings) {
        setFreeDeliveryThreshold(res.settings.freeDeliveryThreshold ?? 999);
        setStandardDeliveryCharge(res.settings.standardDeliveryCharge ?? 70);
      }
    } catch (err) {
      console.error('Failed to load delivery settings:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ text: '', type: '' });

    if (Number(freeDeliveryThreshold) < 0 || Number(standardDeliveryCharge) < 0) {
      setFeedback({ text: 'Amounts cannot be negative numbers.', type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateDeliverySettings({
        freeDeliveryThreshold: Number(freeDeliveryThreshold),
        standardDeliveryCharge: Number(standardDeliveryCharge)
      });
      if (res && res.success) {
        setFeedback({
          text: 'Delivery rules updated successfully! Cart, checkout, and order invoice calculations now use these new rates.',
          type: 'success'
        });
      } else {
        setFeedback({ text: res?.message || 'Failed to update delivery settings.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error connecting to server. Please try again.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Simulated delivery charge calculation
  const simulatedCart = Number(testCartValue) || 0;
  const isSimulatedFree = simulatedCart >= Number(freeDeliveryThreshold);
  const simulatedDeliveryFee = isSimulatedFree ? 0 : Number(standardDeliveryCharge);
  const simulatedTotal = simulatedCart + simulatedDeliveryFee;

  if (!canViewDelivery) {
    return <ModuleAccessDenied moduleTitle="Delivery & Shipping Configuration" />;
  }

  return (
    <>
      <AdminHeader
        title="Delivery & Shipping Configuration"
        subtitle="Manage free delivery order threshold, standard courier charges, and live checkout shipping rules"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Feedback Alert */}
        {feedback.text && (
          <FeedbackBanner
            feedback={feedback}
            onClose={() => setFeedback({ text: '', type: '' })}
          />
        )}

        {/* METRICS ROW */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800 flex-shrink-0">
              <PackageCheck className="w-6 h-6 text-emerald-700" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Free Shipping Trigger
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                ₹{freeDeliveryThreshold}
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Subtotal qualifying for free courier</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 flex-shrink-0">
              <Truck className="w-6 h-6 text-agri-gold-dark" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Standard Courier Charge
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900">
                ₹{standardDeliveryCharge}
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Applied below threshold</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e] flex-shrink-0">
              <ShieldCheck className="w-6 h-6 text-agri-gold-dark" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                Safe Packaging
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                100% Insured
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Glass jar & ghee protection</p>
            </div>
          </div>

        </div>

        {/* MAIN CONFIGURATION FORM */}
        <form onSubmit={handleSave} className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-gray-100 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e]">
                <Truck className="w-5 h-5 text-agri-gold-dark" />
              </div>
              <div>
                <h2 className="font-serif font-bold text-base sm:text-lg text-gray-900">
                  Delivery Rate Rules & Checkout Threshold
                </h2>
                <p className="text-xs text-gray-500">
                  Update customer shipping fees. Changes take effect instantly in Cart and Checkout.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadSettings}
              className="p-2 sm:px-3 sm:py-1.5 text-xs font-bold text-[#01422e] bg-[#f5efe6] hover:bg-[#ebdcc8] border border-[#dfcbba] rounded-xl transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Reset Values</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Free Delivery Threshold Card */}
            <div className="bg-[#fcfaf7] p-5 sm:p-6 rounded-2xl border border-[#dfcbba] space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                  Free Delivery Minimum Order (₹)
                </label>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Eligible For 100% Free Shipping
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-3 font-bold text-gray-500 text-base">₹</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={freeDeliveryThreshold}
                  onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                  placeholder="999"
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-300 font-bold text-lg text-gray-900 bg-white focus:outline-hidden focus:border-[#01422e] focus:ring-1 focus:ring-[#01422e]"
                  required
                />
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">
                When a customer's cart subtotal reaches or exceeds this amount, delivery fee is set to <span className="font-bold text-emerald-700">₹0 (FREE Delivery)</span> automatically.
              </p>
            </div>

            {/* Standard Courier Charge Card */}
            <div className="bg-[#fcfaf7] p-5 sm:p-6 rounded-2xl border border-[#dfcbba] space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                  Standard Courier Charge (₹)
                </label>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  Applied Below Threshold
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-3 font-bold text-gray-500 text-base">₹</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={standardDeliveryCharge}
                  onChange={(e) => setStandardDeliveryCharge(e.target.value)}
                  placeholder="70"
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-300 font-bold text-lg text-gray-900 bg-white focus:outline-hidden focus:border-[#01422e] focus:ring-1 focus:ring-[#01422e]"
                  required
                />
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">
                Applied to all customer orders where cart subtotal is less than the free shipping minimum threshold.
              </p>
            </div>

          </div>

          {/* SIMULATOR & LIVE PREVIEW WIDGET */}
          <div className="p-5 rounded-2xl bg-[#f5efe6]/70 border border-[#dfcbba] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#01422e] uppercase tracking-wider">
                <Calculator className="w-4 h-4 text-agri-gold-dark" />
                <span>Live Checkout Simulator</span>
              </div>
              <span className="text-[11px] text-gray-500">
                Test how customer cart totals will be billed
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Test Customer Cart Value (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-gray-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    min="0"
                    value={testCartValue}
                    onChange={(e) => setTestCartValue(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 text-xs font-bold rounded-xl border border-gray-300 bg-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-7 bg-white p-3 rounded-xl border border-[#dfcbba] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Cart Subtotal:</span>
                  <span className="font-bold text-gray-900 font-mono">₹{simulatedCart}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Calculated Shipping:</span>
                  <span className={`font-bold font-mono ${isSimulatedFree ? 'text-emerald-700' : 'text-gray-900'}`}>
                    {isSimulatedFree ? 'FREE (₹0)' : `₹${simulatedDeliveryFee}`}
                  </span>
                </div>
                <div className="pt-1 border-t border-gray-100 flex items-center justify-between font-bold text-[#01422e]">
                  <span>Customer Pays Total:</span>
                  <span className="font-mono text-sm">₹{simulatedTotal}</span>
                </div>
              </div>
            </div>
          </div>

          {canEditDelivery && (
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving || loading}
                className="inline-flex items-center gap-2 px-8 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs sm:text-sm rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Updating Rates...' : 'Save & Publish Rates'}</span>
              </button>
            </div>
          )}

        </form>

      </main>
    </>
  );
}
