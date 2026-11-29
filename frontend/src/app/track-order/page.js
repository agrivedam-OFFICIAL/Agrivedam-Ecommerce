"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  Truck,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Calendar,
  Phone,
  ArrowRight
} from 'lucide-react';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get('order') || searchParams.get('id') || '';

  const { user } = useAuth();
  const [query, setQuery] = useState(initialId);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  const fetchTracking = async (searchQuery) => {
    const q = searchQuery || query;
    if (!q || !q.trim()) {
      setError('Please enter a valid Order ID or Consignment Number.');
      return;
    }
    setLoading(true);
    setError('');
    setOrder(null);

    try {
      const res = await api.trackOrder(q.trim());
      if (res && res.success && res.order) {
        setOrder(res.order);
      } else {
        setError('No active consignment found matching this ID. Please check and try again.');
      }
    } catch (err) {
      setError('Unable to fetch tracking updates. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      setQuery(initialId);
      fetchTracking(initialId);
    }
  }, [initialId]);

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#0c1410] py-8 sm:py-14 px-4 sm:px-6 transition-colors duration-200">
        <div className="max-w-3xl mx-auto">
          {/* HEADER */}
          <div className="text-center mb-8">
            <span className="text-xs uppercase tracking-widest text-[#ecac10] font-bold block mb-1">
              LIVE CONSIGNMENT DISPATCH
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#01422e] dark:text-emerald-300">
              Track Your Order
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-2 max-w-md mx-auto">
              Monitor the live journey of your Vedic bilona ghee and freshly milled chakki atta from our organic gaushalas to your doorstep.
            </p>
          </div>

          {/* SEARCH INPUT */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 mb-8">
            <form onSubmit={(e) => { e.preventDefault(); fetchTracking(); }} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter Order ID (e.g. ORD-1001) or Consignment Number"
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0a120e] text-sm text-gray-900 dark:text-white outline-none focus:border-[#01422e] transition"
                  required
                />
                <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3.5 bg-[#01422e] hover:bg-[#02563c] text-white font-bold rounded-2xl text-sm transition shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? 'Locating...' : 'Track Dispatch'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {error && (
              <div className="mt-4 p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* TRACKING TIMELINE RESULT */}
          {order && (
            <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#eedccd] dark:border-emerald-950 space-y-6 animate-fadeIn">
              {/* Order Meta Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-gray-100 dark:border-emerald-950">
                <div>
                  <span className="text-xs text-gray-400 block font-mono">Consignment #</span>
                  <span className="font-mono text-base font-bold text-[#01422e] dark:text-emerald-400">
                    #{order.orderNumber}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-xs text-gray-400 block">Current Status</span>
                  <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs rounded-full inline-block">
                    {order.currentStatus || 'In Transit'}
                  </span>
                </div>
              </div>

              {/* 4 Details Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950">
                  <span className="text-gray-400 block mb-0.5">Courier Partner</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{order.courierPartner || 'Agrivedam Cold Chain'}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950">
                  <span className="text-gray-400 block mb-0.5">Estimated Delivery</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">{order.estimatedDelivery || 'Within 3 - 5 Days'}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#f8f5f0] dark:bg-[#0c1410] border border-[#eedccd] dark:border-emerald-950 col-span-2 sm:col-span-1">
                  <span className="text-gray-400 block mb-0.5">Destination Pincode</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">
                    {order.customerDetails?.address?.pincode || 'Assigned Delivery Hub'}
                  </span>
                </div>
              </div>

              {/* VERTICAL TRACKING TIMELINE */}
              <div>
                <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-emerald-300 mb-5">
                  Shipment Milestone Timeline
                </h3>

                <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#01422e]/20">
                  {order.trackingHistory && order.trackingHistory.length > 0 ? (
                    order.trackingHistory.map((step, idx) => (
                      <div key={idx} className="relative">
                        <span className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-[#01422e] ring-4 ring-[#01422e]/20" />
                        <div className="text-xs">
                          <span className="font-bold text-sm text-[#01422e] dark:text-emerald-300 block">
                            {step.status}
                          </span>
                          <span className="text-gray-500 block text-[11px] mt-0.5">
                            {new Date(step.timestamp).toLocaleString('en-IN')} • {step.location}
                          </span>
                          {step.note && (
                            <p className="text-gray-700 dark:text-gray-300 mt-1.5 bg-[#f8f5f0] dark:bg-[#0c1410] p-2.5 rounded-xl border border-gray-100 dark:border-emerald-950">
                              {step.note}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="relative">
                      <span className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-[#01422e]" />
                      <div className="text-xs">
                        <span className="font-bold text-sm text-[#01422e] dark:text-emerald-300 block">Order Placed</span>
                        <span className="text-gray-500 text-[11px]">Agrivedam Quality Assurance Center, Jaipur</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Items Summary */}
              {order.items && order.items.length > 0 && (
                <div className="pt-5 border-t border-gray-100 dark:border-emerald-950">
                  <span className="text-xs font-bold text-gray-500 uppercase block mb-3">Items in this Consignment</span>
                  <div className="divide-y divide-gray-100 dark:divide-emerald-950">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-gray-900 dark:text-white">{it.name}</span>
                          <span className="text-gray-400 block text-[11px]">Qty: {it.quantity || 1} • {it.unit || '1 Pack'}</span>
                        </div>
                        <span className="font-bold text-[#01422e] dark:text-emerald-400">
                          ₹{(Number(it.price) || 0) * (Number(it.quantity) || 1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* HELP CALLOUT */}
          <div className="mt-8 text-center text-xs text-gray-500 dark:text-gray-400">
            Need urgent assistance with your shipment? Reach our customer care desk at{' '}
            <a href="tel:+919876543210" className="text-[#01422e] dark:text-emerald-400 font-bold underline">
              +91 98765 43210
            </a>{' '}
            or message us on WhatsApp.
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fcfbf9] dark:bg-[#0c1410] flex items-center justify-center text-xs text-gray-500">Loading tracking...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
