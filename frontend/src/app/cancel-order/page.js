'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { XCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';

export default function CancelOrderPage() {
  const [policyText, setPolicyText] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('Placed order by mistake');
  const [remarks, setRemarks] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!submitted) return;
    const t = setTimeout(() => setSubmitted(false), 5000);
    return () => clearTimeout(t);
  }, [submitted]);

  useEffect(() => {
    api.getPolicies().then((res) => {
      const p = res?.policies || res;
      if (p?.cancellationPolicy) setPolicyText(p.cancellationPolicy);
      if (p?.updatedAt) setUpdatedAt(p.updatedAt);
    }).catch(() => {});
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 700);
  };

  return (
    <PolicyPageShell
      icon={XCircle}
      badge="Customer Support & Cancellation Policy"
      title="Cancel Order & Cancellation Policy"
      subtitle="Review our cancellation rules or submit a request before dispatch from our farm hub."
      updatedAt={updatedAt}
      footerNoteIcon={ShieldCheck}
      footerNoteText="Orders can also be cancelled directly anytime from My Orders"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cancellation Guidelines */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#dfcbba] p-6 space-y-4 shadow-2xs">
          <h2 className="font-serif text-lg font-bold text-[#01422e] flex items-center gap-2">
            <Clock className="w-5 h-5 text-agri-gold-dark" />
            <span>Cancellation Policy &amp; Guidelines</span>
          </h2>
          {policyText ? (
            <div className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-sans">
              {policyText}
            </div>
          ) : (
            <ul className="space-y-2.5 text-xs sm:text-sm text-gray-700 list-disc pl-5">
              <li>
                <strong>Before Dispatch:</strong> Orders can be cancelled cleanly before our packaging team dispatches the parcel.
              </li>
              <li>
                <strong>After Dispatch:</strong> Once shipped, orders cannot be cancelled mid-transit; you may refuse delivery at your doorstep.
              </li>
              <li>
                <strong>Refund Review:</strong> All cancellation refunds are verified &amp; settled by our Admin Returns &amp; Refunds desk.
              </li>
            </ul>
          )}
        </div>

        {/* Cancellation Request Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e]">
                Cancellation Request Received
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                We have received your cancellation request for order <span className="font-bold text-gray-900">{orderId}</span>. Our logistics desk will review it within 2 hours.
              </p>
              <div className="pt-3 flex justify-center gap-3">
                <Link
                  href="/"
                  className="px-5 py-2 bg-agri-gold text-[#01422e] font-bold text-xs rounded-lg hover:bg-agri-gold-dark transition"
                >
                  Return to Home
                </Link>
                <Link
                  href="/track"
                  className="px-5 py-2 bg-white border border-[#dfcbba] text-[#01422e] font-bold text-xs rounded-lg hover:bg-amber-50 transition"
                >
                  Track Orders
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="font-serif text-xl font-bold text-[#01422e]">
                Submit Cancellation Request
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Order ID / Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. AGV-10245"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Registered Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Reason for Cancellation *
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold cursor-pointer"
                >
                  <option value="Placed order by mistake">Placed order by mistake</option>
                  <option value="Want to change delivery address">Want to change delivery address</option>
                  <option value="Want to add/remove items">Want to add/remove items</option>
                  <option value="Found alternative product">Found alternative product</option>
                  <option value="Delivery time too long">Delivery time too long</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Additional Comments (Optional)
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Provide any details to help our team assist you better..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-red-800 hover:bg-red-900 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <XCircle className="w-4 h-4" />
                <span>{submitting ? 'Processing Request...' : 'Confirm Cancellation Request'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </PolicyPageShell>
  );
}
