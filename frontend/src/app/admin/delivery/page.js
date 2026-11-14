"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import {
  Truck,
  Save,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  Zap,
  Info
} from 'lucide-react';

export default function AdminDeliveryPage() {
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(999);
  const [standardDeliveryCharge, setStandardDeliveryCharge] = useState(70);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        const res = await api.getDeliverySettings();
        if (res.success && res.settings) {
          setFreeDeliveryThreshold(res.settings.freeDeliveryThreshold ?? 999);
          setStandardDeliveryCharge(res.settings.standardDeliveryCharge ?? 70);
        }
      } catch (err) {
        console.error('Failed to load delivery settings:', err);
      } finally {
        setLoading(false);
      }
    }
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
      if (res.success) {
        setFeedback({
          text: 'Delivery rules updated successfully! Cart and checkout will now reflect these rates.',
          type: 'success'
        });
      } else {
        setFeedback({ text: res.message || 'Failed to update delivery settings.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error connecting to server. Please try again.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Delivery & Shipping Configuration"
        subtitle="Control minimum order threshold for Free Delivery and Standard Courier fee across website"
      />

      <main className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6">
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        <form onSubmit={handleSave} className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-3 pb-5 border-b border-gray-100">
            <div className="w-12 h-12 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex items-center justify-center text-[#01422e]">
              <Truck className="w-6 h-6 text-agri-gold-dark" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg text-gray-900">
                Delivery Fee & Free Shipping Rules
              </h2>
              <p className="text-xs text-gray-500">
                These values are dynamically used in Cart calculation, Checkout page, and Order billing.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Free Delivery Threshold */}
            <div className="bg-[#fcfaf7] p-5 rounded-2xl border border-[#dfcbba]/70 space-y-2">
              <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                Free Delivery Minimum Order (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 font-bold text-gray-500 text-sm">₹</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={freeDeliveryThreshold}
                  onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                  placeholder="999"
                  className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-gray-300 font-bold text-base text-gray-900 focus:outline-hidden focus:border-[#01422e] focus:ring-1 focus:ring-[#01422e]"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                When a customer's cart subtotal is greater than or equal to this amount, delivery fee will be <span className="font-bold text-emerald-700">₹0 (FREE Delivery)</span>.
              </p>
            </div>

            {/* Standard Courier Charge */}
            <div className="bg-[#fcfaf7] p-5 rounded-2xl border border-[#dfcbba]/70 space-y-2">
              <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                Standard Delivery Charge (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 font-bold text-gray-500 text-sm">₹</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={standardDeliveryCharge}
                  onChange={(e) => setStandardDeliveryCharge(e.target.value)}
                  placeholder="70"
                  className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-gray-300 font-bold text-base text-gray-900 focus:outline-hidden focus:border-[#01422e] focus:ring-1 focus:ring-[#01422e]"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Applied when customer's cart subtotal is less than the free delivery minimum threshold.
              </p>
            </div>

          </div>

          {/* Live Preview Box */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
            <span className="font-bold flex items-center gap-1.5 uppercase text-[10px] tracking-wider text-emerald-800">
              <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span>Current Rule Preview</span>
            </span>
            <p>
              • Orders of <span className="font-bold">₹{freeDeliveryThreshold} or more</span> = <span className="font-bold text-emerald-700">FREE DELIVERY</span>
            </p>
            <p>
              • Orders below <span className="font-bold">₹{freeDeliveryThreshold}</span> = <span className="font-bold text-gray-900">₹{standardDeliveryCharge} Standard Courier Fee</span>
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs sm:text-sm rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Updating Rates...' : 'Save Delivery Settings'}</span>
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
