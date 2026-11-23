"use client";

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import {
  Search,
  Package,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  AlertCircle,
  ShieldCheck,
  Copy,
  Check,
  ArrowRight,
  ChevronRight,
  PackageCheck
} from 'lucide-react';

const TRACKING_STEPS = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'In Transit',
  'Out for Delivery',
  'Delivered'
];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const urlOrderNumber = searchParams.get('orderNumber') || '';

  const [orderQuery, setOrderQuery] = useState(urlOrderNumber);
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const fetchTracking = async (numberToTrack) => {
    if (!numberToTrack) return;
    setLoading(true);
    setError('');
    setOrderData(null);

    try {
      const res = await api.trackOrder(numberToTrack.trim());
      if (res.success && res.order) {
        setOrderData(res.order);
      } else {
        setError(res.message || 'No order found with this Order ID or Tracking Number. Please check and try again.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (urlOrderNumber) {
      setOrderQuery(urlOrderNumber);
      fetchTracking(urlOrderNumber);
    }
  }, [urlOrderNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTracking(orderQuery);
  };

  const copyToClipboard = (text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  // Determine current step index
  const currentStepIndex = orderData
    ? TRACKING_STEPS.indexOf(orderData.currentStatus) !== -1
      ? TRACKING_STEPS.indexOf(orderData.currentStatus)
      : 0
    : 0;

  const cleanOrderNumber = String(orderData?.orderNumber || '').replace(/^#/, '');

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-8">
      
      {/* Header Section */}
      <div className="text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-agri-gold/20 text-[#01422e] text-[11px] font-bold tracking-wider uppercase mb-2 border border-agri-gold/30">
          <Truck className="w-3.5 h-3.5 text-agri-gold-dark" />
          <span>Live Order Tracking</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] leading-tight">
          Track Your Order
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1.5">
          Enter your Order ID or Courier Tracking Number to view real-time delivery status.
        </p>

        {/* Search Input Box */}
        <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
          <div className="relative flex-1">
            <input
              type="text"
              value={orderQuery}
              onChange={(e) => setOrderQuery(e.target.value)}
              placeholder="e.g. AGRI-882341"
              className="w-full pl-10 pr-4 py-3 bg-white text-stone-900 placeholder-stone-400 rounded-xl text-xs sm:text-sm font-medium border border-[#dfcbba] focus:outline-none focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] shadow-2xs"
              required
            />
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="py-3 px-6 bg-[#01422e] hover:bg-[#023324] text-white font-bold text-xs sm:text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
          >
            {loading ? (
              <span>Tracking...</span>
            ) : (
              <>
                <span>Track Order</span>
                <ArrowRight className="w-4 h-4 text-agri-gold" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Error Message */}
      {error && (
        <div className="max-w-lg mx-auto bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center gap-3 text-xs sm:text-sm animate-fade-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Tracking Results Card */}
      {orderData && (
        <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 sm:p-8 shadow-sm space-y-6 animate-fade-in w-full">
          
          {/* Top Order Meta Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>{orderData.currentStatus}</span>
                </span>
                <span className="text-[11px] text-stone-500 font-medium">
                  {new Date(orderData.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                </span>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                  Order {cleanOrderNumber}
                </h2>
                <button
                  type="button"
                  onClick={() => copyToClipboard(cleanOrderNumber)}
                  className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 transition cursor-pointer text-[10px] flex items-center gap-1 font-semibold"
                  title="Copy Order ID"
                >
                  {copiedId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <p className="text-xs text-stone-500 font-mono mt-1">
                Tracking Number:{' '}
                <span className="font-bold text-stone-800">
                  {orderData.trackingNumber || 'Pending Allocation'}
                </span>
              </p>
            </div>

            {/* Estimated Delivery Box */}
            <div className="bg-[#f5efe6] p-3.5 sm:p-4 rounded-2xl border border-[#dfcbba] text-left sm:text-right shrink-0">
              <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Estimated Delivery</p>
              <p className="font-serif text-sm sm:text-base font-bold text-[#01422e] mt-0.5">
                {orderData.estimatedDelivery || '3 - 5 Business Days'}
              </p>
              <p className="text-[10px] text-stone-600 font-medium mt-0.5 flex items-center sm:justify-end gap-1">
                <Truck className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Carrier: {orderData.courierPartner || 'Agrivedam Express'}</span>
              </p>
            </div>
          </div>

          {/* Consignment Items (SHOWN JUST ABOVE SHIPMENT PROGRESS) */}
          {orderData.items && orderData.items.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#dfcbba]/60">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#01422e]" />
                  <h4 className="font-serif font-bold text-xs sm:text-sm text-[#01422e]">
                    Items in Shipment ({orderData.items.length})
                  </h4>
                </div>
                <span className="text-xs font-bold text-[#01422e] font-mono">Total Value: ₹{orderData.totalAmount}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {orderData.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#dfcbba] text-xs shadow-2xs">
                    <div className="w-12 h-12 rounded-lg bg-stone-50 overflow-hidden relative border border-stone-200 shrink-0 flex items-center justify-center p-1">
                      <img
                        src={item.image || '/logo.png'}
                        alt={item.name}
                        className="object-contain w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-stone-900 truncate text-xs">{item.name}</p>
                      <p className="text-stone-500 text-[11px] mt-0.5">
                        Qty: {item.quantity} {item.unit ? `• ${item.unit}` : ''}
                      </p>
                    </div>
                    <span className="font-bold text-[#01422e] text-xs font-mono">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stepper Timeline (Shipment Progress) */}
          <div className="py-4 border-t border-stone-100">
            <h3 className="font-serif font-bold text-xs sm:text-sm text-[#01422e] mb-5">
              Shipment Progress
            </h3>

            {/* Desktop Stepper */}
            <div className="hidden sm:block relative">
              <div className="absolute top-4 left-6 right-6 h-0.5 bg-stone-200" />
              <div
                className="absolute top-4 left-6 h-0.5 bg-[#01422e] transition-all duration-500"
                style={{ width: `${(currentStepIndex / (TRACKING_STEPS.length - 1)) * 92}%` }}
              />

              <div className="grid grid-cols-7 gap-1 relative z-10 text-center">
                {TRACKING_STEPS.map((step, idx) => {
                  const isCompleted = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;

                  return (
                    <div key={step} className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          isCurrent
                            ? 'bg-agri-gold text-[#01422e] ring-4 ring-agri-gold/25 font-bold scale-110 shadow-xs'
                            : isCompleted
                            ? 'bg-[#01422e] text-white shadow-2xs'
                            : 'bg-stone-100 text-stone-400 border border-stone-200'
                        }`}
                      >
                        {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
                      </div>
                      <p className={`text-[11px] font-bold mt-2 leading-tight ${isCurrent ? 'text-[#01422e]' : isCompleted ? 'text-stone-800' : 'text-stone-400'}`}>
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile Stepper */}
            <div className="sm:hidden space-y-2">
              {TRACKING_STEPS.map((step, idx) => {
                const isCompleted = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;

                return (
                  <div
                    key={step}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border ${
                      isCurrent
                        ? 'bg-amber-50/50 border-agri-gold/40'
                        : isCompleted
                        ? 'bg-stone-50/70 border-stone-200'
                        : 'bg-white border-stone-100 opacity-50'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        isCurrent
                          ? 'bg-agri-gold text-[#01422e]'
                          : isCompleted
                          ? 'bg-[#01422e] text-white'
                          : 'bg-stone-200 text-stone-400'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
                    </div>
                    <span className={`text-xs ${isCurrent ? 'font-bold text-[#01422e]' : isCompleted ? 'font-semibold text-stone-800' : 'text-stone-400'}`}>
                      {step}
                    </span>
                    {isCurrent && (
                      <span className="ml-auto text-[9px] bg-agri-gold text-[#01422e] font-bold px-1.5 py-0.2 rounded-full uppercase">
                        Current
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity Log (Tracking History with clear visible date/time styling) */}
          {orderData.trackingHistory && orderData.trackingHistory.length > 0 && (
            <div className="pt-5 border-t border-stone-100">
              <h3 className="font-serif font-bold text-xs sm:text-sm text-[#01422e] mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-agri-gold-dark" />
                <span>Tracking History</span>
              </h3>

              <div className="space-y-2.5">
                {orderData.trackingHistory.slice().reverse().map((hist, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs shadow-2xs">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#01422e] mt-1 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-bold text-stone-900 text-xs sm:text-sm">{hist.status}</span>
                        <span className="text-xs text-stone-900 font-bold font-mono bg-white px-2.5 py-0.5 rounded-md border border-stone-300 shadow-2xs">
                          {new Date(hist.timestamp).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </span>
                      </div>
                      <p className="text-stone-800 font-medium mt-1 leading-relaxed">{hist.note}</p>
                      {hist.location && (
                        <p className="text-[11px] text-stone-700 font-medium mt-1.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-agri-gold-dark" />
                          <span>{hist.location}</span>
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* Empty State / Helpful Guidance */}
      {!orderData && !loading && !error && (
        <div className="max-w-md mx-auto bg-white p-6 rounded-2xl border border-[#dfcbba] text-center shadow-xs space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#f5efe6] text-[#01422e] flex items-center justify-center mb-2">
            <PackageCheck className="w-6 h-6 text-[#01422e]" />
          </div>
          <h3 className="font-serif font-bold text-sm text-[#01422e]">
            Looking for your order?
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            Please enter the Order ID provided in your SMS or email confirmation to view your delivery status.
          </p>
        </div>
      )}

    </div>
  );
}

export default function TrackPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 min-h-[75vh] bg-[#fbf8f5]">
        <Suspense fallback={<div className="p-12 text-center text-xs text-stone-500">Loading order tracker...</div>}>
          <TrackOrderContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
