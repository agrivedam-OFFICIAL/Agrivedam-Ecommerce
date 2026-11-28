'use client';

import React, { useState } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { XCircle, AlertCircle, CheckCircle2, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function CancelOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('Placed order by mistake');
  const [remarks, setRemarks] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 700);
  };

  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen py-10 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-block text-xs font-bold text-red-800 uppercase tracking-widest bg-red-100 px-4 py-1.5 rounded-full border border-red-200">
              Customer Support & Order Help
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e]">
              Cancel or Modify Order
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              We want your experience with Agrivedam to be completely effortless. You can cancel your order before it has been dispatched from our farms.
            </p>
          </div>

          {/* Cancellation Guidelines */}
          <div className="bg-[#fffcf7] rounded-3xl border border-[#dfcbba] p-6 sm:p-8 space-y-4 shadow-xs">
            <h3 className="font-serif text-lg font-bold text-[#01422e] flex items-center gap-2">
              <Clock className="w-5 h-5 text-agri-gold-dark" />
              <span>Cancellation Window & Guidelines</span>
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-700 list-disc pl-5">
              <li>
                <strong>Before Dispatch:</strong> Orders can be cancelled instantly without any penalty before our packaging team dispatches the parcel.
              </li>
              <li>
                <strong>After Dispatch:</strong> Once shipped with our logistics partner, orders cannot be directly cancelled in-transit. You may refuse delivery at your doorstep.
              </li>
              <li>
                <strong>Refund Process:</strong> For prepaid orders, the full amount will be credited back to your original payment mode within 5-7 working days.
              </li>
            </ul>
          </div>

          {/* Cancellation Request Form */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-10 shadow-xs">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#01422e]">
                  Cancellation Request Received
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                  We have received your cancellation request for order <span className="font-bold text-gray-900">{orderId}</span>. Our logistics desk will review and confirm cancellation within 2 hours.
                </p>
                <div className="pt-4 flex justify-center gap-3">
                  <Link
                    href="/"
                    className="px-6 py-2.5 bg-agri-gold text-[#01422e] font-bold text-xs rounded-lg hover:bg-agri-gold-dark transition"
                  >
                    Return to Home
                  </Link>
                  <Link
                    href="/track"
                    className="px-6 py-2.5 bg-white border border-[#dfcbba] text-[#01422e] font-bold text-xs rounded-lg hover:bg-amber-50 transition"
                  >
                    Track Other Orders
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                  Submit Cancellation Request
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Order ID / Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      placeholder="e.g. AGV-10245"
                      className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Registered Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Reason for Cancellation *
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold cursor-pointer"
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
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Additional Comments (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Provide any details to help our team assist you better..."
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-red-800 hover:bg-red-900 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{submitting ? 'Processing Request...' : 'Confirm Cancellation Request'}</span>
                </button>
              </form>
            )}
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
