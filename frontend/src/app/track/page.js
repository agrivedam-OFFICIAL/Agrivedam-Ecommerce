"use client";

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import CustomerReturnModal from '../../components/CustomerReturnModal';
import { useAuth } from '../../context/AuthContext';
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
  PackageCheck,
  RotateCcw,
  XCircle,
  X
} from 'lucide-react';

const TRACKING_STEPS = [
  'Order Received',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const urlOrderNumber = searchParams.get('orderNumber') || searchParams.get('order') || searchParams.get('awb') || searchParams.get('id') || '';
  const initialMode = searchParams.get('mode') === 'awb' || searchParams.get('awb') ? 'awb' : 'orderId';

  const [trackingMode, setTrackingMode] = useState(initialMode); // 'orderId' | 'awb'
  const [orderQuery, setOrderQuery] = useState(urlOrderNumber);
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(t);
  }, [error]);
  const { user, cancelOrderWithRefund } = useAuth();
  const [copiedId, setCopiedId] = useState(false);
  const [copiedAwb, setCopiedAwb] = useState(false);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyingDetails, setVerifyingDetails] = useState(false);

  // Return & Cancellation synchronized state
  const [returnPolicy, setReturnPolicy] = useState(null);
  const [myReturns, setMyReturns] = useState([]);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake');
  const [cancelRefundMethod, setCancelRefundMethod] = useState('original_payment');
  const [cancelling, setCancelling] = useState(false);
  const [actionNotice, setActionNotice] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!actionNotice?.text) return;
    const t = setTimeout(() => setActionNotice({ text: '', type: '' }), 6000);
    return () => clearTimeout(t);
  }, [actionNotice]);

  const loadCustomerReturns = async () => {
    try {
      const [polRes, retRes] = await Promise.all([
        api.getReturnPolicy().catch(() => null),
        user ? api.getMyReturns().catch(() => null) : Promise.resolve(null),
      ]);
      if (polRes?.success && polRes.policy) setReturnPolicy(polRes.policy);
      if (retRes?.success && Array.isArray(retRes.returns)) setMyReturns(retRes.returns);
    } catch {}
  };

  useEffect(() => {
    loadCustomerReturns();
  }, [user]);

  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!orderData?._id) return;
    setCancelling(true);
    setActionNotice({ text: '', type: '' });
    try {
      const isOnlinePaid =
        String(orderData.paymentMethod || '').toUpperCase() === 'ONLINE' &&
        orderData.paymentStatus === 'Completed';
      const res = await cancelOrderWithRefund(orderData._id, {
        reason: cancelReason.trim() || 'Cancelled from Order Tracking',
        refundMethod: isOnlinePaid ? cancelRefundMethod : 'wallet',
      });
      if (res?.success) {
        setCancelModalOpen(false);
        setActionNotice({
          text: res.message || `Order ${orderData.orderNumber} has been cancelled.`,
          type: 'success',
        });
        fetchTracking(orderData.orderNumber, 'orderId', { keepExisting: true });
      } else {
        setActionNotice({
          text: res?.message || 'Unable to cancel this order.',
          type: 'error',
        });
      }
    } catch (err) {
      setActionNotice({
        text: err.message || 'Connection error while cancelling order.',
        type: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  const fetchTracking = async (numberToTrack, mode = trackingMode, verifyOpts = {}) => {
    const clean = (numberToTrack || '').trim();
    if (!clean) {
      setError(mode === 'awb' ? 'Please enter a valid AWB / Shipment Tracking Number.' : 'Please enter a valid Order ID.');
      return;
    }
    if (!/^[A-Za-z0-9#/_-]{3,60}$/.test(clean)) {
      setError('Invalid tracking identifier format. Only letters, numbers, "-" and "_" are allowed.');
      return;
    }
    setLoading(true);
    setError('');
    if (!verifyOpts.keepExisting) setOrderData(null);

    try {
      const res = await api.trackOrder(clean, {
        mode,
        ...(verifyOpts.verifyPhone ? { verifyPhone: verifyOpts.verifyPhone } : {}),
        ...(verifyOpts.verifyEmail ? { verifyEmail: verifyOpts.verifyEmail } : {}),
      });
      if (res && res.success && res.order) {
        setOrderData(res.order);
      } else {
        setError(
          res?.message || (mode === 'awb'
            ? 'No shipment consignment found with this AWB / Tracking ID. Please verify the shipment number or try tracking by Order ID.'
            : 'No order found with this Order ID. Please check your confirmation SMS/email and try again.')
        );
      }
    } catch (err) {
      setError('Connection error while querying logistics provider. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCustomerDetails = async (e) => {
    e.preventDefault();
    if (!orderData || !verifyInput.trim()) return;
    setVerifyingDetails(true);
    const val = verifyInput.trim();
    const isEmail = val.includes('@');
    try {
      const res = await api.trackOrder(orderQuery.trim() || orderData.orderNumber, {
        mode: trackingMode,
        ...(isEmail ? { verifyEmail: val } : { verifyPhone: val }),
      });
      if (res && res.success && res.order) {
        setOrderData(res.order);
        if (!res.order.isVerifiedViewer) {
          setError('Verification did not match our records. Enter the registered email or last 4 digits of the order phone number.');
        } else {
          setError('');
        }
      }
    } finally {
      setVerifyingDetails(false);
    }
  };

  useEffect(() => {
    if (urlOrderNumber) {
      setOrderQuery(urlOrderNumber);
      fetchTracking(urlOrderNumber, initialMode);
    }
  }, [urlOrderNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTracking(orderQuery, trackingMode);
  };

  const copyToClipboard = (text, type = 'id') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      if (type === 'awb') {
        setCopiedAwb(true);
        setTimeout(() => setCopiedAwb(false), 2000);
      } else {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
      }
    }
  };

  // Determine current step index (normalize legacy/in-transit statuses onto 6-step timeline)
  const normalizedCurrentStatus = orderData
    ? orderData.currentStatus === 'Order Placed'
      ? 'Order Received'
      : orderData.currentStatus === 'In Transit'
      ? 'Shipped'
      : orderData.currentStatus
    : 'Order Received';
  const currentStepIndex = orderData
    ? TRACKING_STEPS.indexOf(normalizedCurrentStatus) !== -1
      ? TRACKING_STEPS.indexOf(normalizedCurrentStatus)
      : 0
    : 0;

  const cleanOrderNumber = String(orderData?.orderNumber || '').replace(/^#/, '');

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-8">
      
      {/* Header Section */}
      <div className="text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-agri-gold/20 text-[#01422e] text-[11px] font-bold tracking-wider uppercase mb-2 border border-agri-gold/30">
          <Truck className="w-3.5 h-3.5 text-agri-gold-dark" />
          <span>Independent Shipment Tracking</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] leading-tight">
          Track Your Order
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1.5">
          Choose your preferred lookup method to view real-time delivery status and consignment history.
        </p>

        {/* Section 10 & 12: Wireframe Tab Selectors (Track by Order ID vs Track by AWB / Shipment ID) */}
        <div className="grid grid-cols-2 gap-2 mt-6 p-1 bg-[#f0e8dc]/60 rounded-2xl border border-[#dfcbba] max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => {
              setTrackingMode('orderId');
              setError('');
            }}
            className={`track-order-tab py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 cursor-pointer dark:!text-white dark:hover:!text-white ${
              trackingMode === 'orderId'
                ? 'bg-[#01422e] text-agri-gold shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
            }`}
          >
            <Package className="w-4 h-4 dark:text-white" />
            <span className="dark:!text-white">Track by Order ID</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTrackingMode('awb');
              setError('');
            }}
            className={`track-awb-tab py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 cursor-pointer dark:!text-white dark:hover:!text-white ${
              trackingMode === 'awb'
                ? 'bg-[#01422e] text-agri-gold shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
            }`}
          >
            <Truck className="w-4 h-4 dark:text-white" />
            <span className="dark:!text-white">Track by AWB / Shipment ID</span>
          </button>
        </div>

        {/* Search Input Box */}
        <form onSubmit={handleSearch} className="mt-3 flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
          <div className="relative flex-1">
            <input
              type="text"
              value={orderQuery}
              onChange={(e) => setOrderQuery(e.target.value)}
              placeholder={
                trackingMode === 'awb'
                  ? 'Enter AWB / Consignment No. (e.g. AGRITRK882341)'
                  : 'Enter 9-digit Order ID (e.g. AGRI-882341)'
              }
              className="w-full pl-10 pr-4 py-3 bg-white text-stone-900 placeholder-stone-400 rounded-xl text-xs sm:text-sm font-medium border border-[#dfcbba] focus:outline-hidden focus:ring-2 focus:ring-[#01422e]/20 focus:border-[#01422e] shadow-2xs"
              required
            />
            {trackingMode === 'awb' ? (
              <Truck className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
            ) : (
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="py-3 px-6 bg-[#01422e] hover:bg-[#023324] text-white font-bold text-xs sm:text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 shrink-0 active:scale-98"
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

        <p className="text-[11px] text-stone-400 mt-2">
          {trackingMode === 'awb'
            ? 'Air Waybill (AWB) is the official shipment number assigned by the logistics courier.'
            : 'Order ID is generated upon checkout and sent to your registered mobile and email.'}
        </p>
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

              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <p className="text-xs text-stone-500 font-mono">
                  AWB / Shipment ID:{' '}
                  <span className="font-bold text-stone-800">
                    {orderData.trackingNumber || 'Not assigned yet'}
                  </span>
                </p>
                {orderData.trackingNumber && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(orderData.trackingNumber, 'awb')}
                    className="p-1 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-600 transition cursor-pointer text-[10px] flex items-center gap-1 font-semibold"
                    title="Copy AWB Tracking Number"
                  >
                    {copiedAwb ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
                    <span>{copiedAwb ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              {/* Destination City Protection & Personal Details Verification */}
              {orderData.customerDetails?.city && (
                <p className="text-[11px] text-stone-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#01422e]" />
                  <span>
                    Destination: <strong className="text-stone-700">{orderData.customerDetails.city}, {orderData.customerDetails.state}</strong>
                    {orderData.isVerifiedViewer && orderData.customerDetails?.address?.street ? ` (${orderData.customerDetails.address.street})` : ''}
                  </span>
                </p>
              )}
              {orderData.isVerifiedViewer && orderData.customerDetails?.phone && (
                <p className="text-[11px] text-stone-600 mt-0.5">
                  Recipient: <strong>{orderData.customerDetails.name}</strong> • {orderData.customerDetails.phone}
                </p>
              )}
            </div>

            {/* Estimated Delivery Box (Displayed ONLY when genuinely available) */}
            <div className="bg-[#f5efe6] p-3.5 sm:p-4 rounded-2xl border border-[#dfcbba] text-left sm:text-right shrink-0 space-y-1">
              {orderData.estimatedDelivery ? (
                <>
                  <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Estimated Delivery</p>
                  <p className="font-serif text-sm sm:text-base font-bold text-[#01422e]">
                    {orderData.estimatedDelivery}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">Delivery Status</p>
                  <p className="font-serif text-sm font-bold text-[#01422e]">
                    {orderData.currentStatus}
                  </p>
                </>
              )}
              <p className="text-[10px] text-stone-600 font-medium flex items-center sm:justify-end gap-1">
                <Truck className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Courier: {orderData.courierPartner || 'Courier not assigned yet'}</span>
              </p>
            </div>
          </div>

          {/* Failed Delivery / RTO / Unavailable Courier Notice */}
          {['Failed Delivery', 'RTO', 'Cancelled'].includes(orderData.currentStatus) && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                <strong>{orderData.currentStatus}:</strong> Please review the latest tracking updates below or contact support if re-attempt or refund assistance is needed.
              </span>
            </div>
          )}

          {orderData.courierStatusAvailable === false && (
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{orderData.courierMessage || 'Live courier AWB tracking is not available yet.'}</span>
            </div>
          )}

          {/* Privacy Restriction Banner for Unauthenticated / Unverified Lookups */}
          {orderData.isVerifiedViewer === false && (
            <form onSubmit={handleVerifyCustomerDetails} className="p-3.5 rounded-2xl bg-[#f9f6f0] border border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-stone-700">
                <ShieldCheck className="w-4 h-4 text-[#01422e] shrink-0" />
                <span>Personal customer contact &amp; full street address are hidden for privacy. Verify last 4 phone digits or email to unlock:</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="Last 4 digits or email"
                  className="px-3 py-1.5 rounded-xl bg-white border border-gray-300 text-xs w-44"
                />
                <button
                  type="submit"
                  disabled={verifyingDetails}
                  className="px-3.5 py-1.5 rounded-xl bg-[#01422e] text-agri-gold font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {verifyingDetails ? 'Checking...' : 'Verify'}
                </button>
              </div>
            </form>
          )}

          {/* Multi-Shipment Breakdown (When an order has 1 or more explicit shipment records) */}
          {Array.isArray(orderData.shipments) && orderData.shipments.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-serif font-bold text-xs sm:text-sm text-[#01422e] flex items-center gap-2">
                <Truck className="w-4 h-4 text-agri-gold-dark" />
                <span>Consignment Shipments ({orderData.shipments.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {orderData.shipments.map((shp, sIdx) => (
                  <div key={shp.shipmentId || sIdx} className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-mono font-bold text-[#01422e]">{shp.shipmentId}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        shp.status === 'Delivered'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : ['Failed Delivery', 'RTO', 'Cancelled'].includes(shp.status)
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}>
                        {shp.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-600 space-y-0.5">
                      <div>Courier: <strong className="text-stone-900">{shp.courierPartner}</strong></div>
                      <div>AWB / Shipment ID: <strong className="font-mono text-stone-900">{shp.awbNumber}</strong></div>
                      {shp.dispatchDate && (
                        <div>Dispatch Date: <strong>{new Date(shp.dispatchDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong></div>
                      )}
                      {shp.estimatedDelivery && (
                        <div>Estimated Delivery: <strong>{shp.estimatedDelivery}</strong></div>
                      )}
                      {shp.itemsSummary && <div>Items: {shp.itemsSummary}</div>}
                    </div>
                    {Array.isArray(shp.history) && shp.history.length > 0 && (
                      <div className="pt-2 border-t border-[#dfcbba]/50 space-y-1">
                        {shp.history.slice().reverse().slice(0, 3).map((h, hIdx) => (
                          <div key={hIdx} className="text-[10px] text-stone-600 flex justify-between gap-2">
                            <span><strong>{h.status}</strong>: {h.note}</span>
                            <span className="text-stone-400 shrink-0">{new Date(h.timestamp).toLocaleDateString('en-IN')}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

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
                {orderData.isVerifiedViewer && orderData.totalAmount !== undefined && (
                  <span className="text-xs font-bold text-[#01422e] font-mono">Total Value: ₹{orderData.totalAmount}</span>
                )}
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
                    {orderData.isVerifiedViewer && item.price !== undefined && (
                      <span className="font-bold text-[#01422e] text-xs font-mono">
                        ₹{item.price * item.quantity}
                      </span>
                    )}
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
              <div className="absolute top-4 left-6 right-6 h-1 bg-stone-200" />
              <div
                className="absolute top-4 left-6 h-1 bg-yellow-400 transition-all duration-500"
                style={{ width: `${(currentStepIndex / (TRACKING_STEPS.length - 1)) * 92}%` }}
              />

              <div className="grid grid-cols-6 gap-1 relative z-10 text-center">
                {TRACKING_STEPS.map((step, idx) => {
                  const isCompleted = idx < currentStepIndex || (idx === currentStepIndex && step === 'Delivered');
                  const isCurrent = idx === currentStepIndex && step !== 'Delivered';

                  return (
                    <div key={step} className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          isCurrent
                            ? 'bg-yellow-400 text-slate-950 border-2 border-yellow-500 ring-4 ring-yellow-400/50 font-bold scale-110 shadow-lg'
                            : isCompleted
                            ? 'bg-yellow-400 text-slate-950 border border-yellow-500 shadow-xs'
                            : 'bg-stone-100 dark:bg-[#18261f] text-stone-400 dark:text-stone-500 border border-stone-200 dark:border-emerald-950'
                        }`}
                      >
                        {isCurrent ? (
                          <Truck className="w-5 h-5 text-slate-950 animate-pulse stroke-[2.5]" />
                        ) : isCompleted ? (
                          <Check className="w-4 h-4 stroke-[3] text-slate-950" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <p className={`text-[11px] font-bold mt-2 leading-tight ${
                        isCurrent 
                          ? 'text-yellow-600 dark:text-yellow-400 font-extrabold' 
                          : isCompleted 
                          ? 'text-stone-900 dark:text-stone-100 font-extrabold' 
                          : 'text-stone-400 dark:text-stone-500'
                      }`}>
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
                const isCompleted = idx < currentStepIndex || (idx === currentStepIndex && step === 'Delivered');
                const isCurrent = idx === currentStepIndex && step !== 'Delivered';

                return (
                  <div
                    key={step}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border ${
                      isCurrent
                        ? 'bg-yellow-50 dark:bg-yellow-950/40 border-yellow-400 shadow-xs'
                        : isCompleted
                        ? 'bg-yellow-50/70 dark:bg-yellow-950/20 border-yellow-300 dark:border-yellow-800'
                        : 'bg-white dark:bg-[#121c17] border-stone-100 dark:border-emerald-950 opacity-50'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        isCurrent
                          ? 'bg-yellow-400 text-slate-950 border-2 border-yellow-500 ring-2 ring-yellow-400/50'
                          : isCompleted
                          ? 'bg-yellow-400 text-slate-950 border border-yellow-500'
                          : 'bg-stone-200 dark:bg-stone-800 text-stone-400'
                      }`}
                    >
                      {isCurrent ? (
                        <Truck className="w-4 h-4 text-slate-950 stroke-[2.5]" />
                      ) : isCompleted ? (
                        <Check className="w-3.5 h-3.5 stroke-[3] text-slate-950" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <span className={`text-xs ${isCurrent ? 'font-black text-yellow-600 dark:text-yellow-400' : isCompleted ? 'font-bold text-stone-900 dark:text-stone-100' : 'text-stone-400'}`}>
                      {step}
                    </span>
                    {isCurrent && (
                      <span className="ml-auto text-[9px] bg-yellow-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase flex items-center gap-1 shadow-2xs border border-yellow-500">
                        <Truck className="w-2.5 h-2.5" />
                        <span>Current</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Return & Cancellation Subsection (Immediately below timeline & above order summary/history) */}
          <div className="pt-5 pb-1 border-t border-stone-100 space-y-3">
            <h3 className="font-serif font-bold text-xs sm:text-sm text-[#01422e] flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-[#01422e]" />
              <span>Return &amp; Cancellation</span>
            </h3>

            {actionNotice.text && (
              <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                actionNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {actionNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{actionNotice.text}</span>
              </div>
            )}

            {(() => {
              const cleanOrdNum = String(orderData.orderNumber || '').replace(/^#/, '');
              const linkedReturn = myReturns.find(
                (r) =>
                  (orderData._id && String(r.orderId) === String(orderData._id)) ||
                  (cleanOrdNum && String(r.orderNumber || '').replace(/^#/, '') === cleanOrdNum)
              );
              const isDelivered = orderData.currentStatus === 'Delivered';
              const isCancelled = orderData.currentStatus === 'Cancelled';
              const canCancel =
                !isDelivered &&
                !isCancelled &&
                !['Failed Delivery', 'RTO', 'Shipped', 'In Transit', 'Out for Delivery'].includes(orderData.currentStatus);
              const isReturnLocked =
                ['Approved', 'Completed', 'Rejected'].includes(orderData.returnStatus) ||
                ['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved', 'replacement_pending', 'completed', 'closed', 'rejected'].includes(linkedReturn?.status);
              const returnStatusLabel = (() => {
                const st = String(linkedReturn?.status || '').toLowerCase();
                if (st === 'rejected' || orderData.returnStatus === 'Rejected') return { label: 'Return Rejected', cls: 'bg-rose-50 border-rose-200 text-rose-800' };
                if (['completed', 'closed', 'resolved'].includes(st) || orderData.returnStatus === 'Completed') return { label: 'Return Completed', cls: 'bg-blue-50 border-blue-200 text-blue-800' };
                if (['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'replacement_pending'].includes(st) || orderData.returnStatus === 'Approved') return { label: 'Return Approved', cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' };
                if (linkedReturn) return { label: 'Return Requested — Pending Approval', cls: 'bg-amber-50 border-amber-200 text-amber-900' };
                return null;
              })();

              if (!user) {
                return (
                  <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                    <p className="text-stone-700">
                      Sign in to your Agrivedam account to cancel an eligible order or request a return.
                    </p>
                    <Link
                      href={`/login?next=${encodeURIComponent(`/track?orderNumber=${cleanOrdNum}`)}`}
                      className="px-4 py-2 rounded-xl border-2 border-[#01422E] text-[#01422E] hover:bg-[#01422E] hover:text-[#EEDCCD] font-bold text-xs text-center transition whitespace-nowrap"
                    >
                      Sign In
                    </Link>
                  </div>
                );
              }

              if (!orderData.isVerifiedViewer) {
                return (
                  <p className="text-xs text-stone-500">
                    Verify your order details above to access cancellation and return options.
                  </p>
                );
              }

              return (
                <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-3">
                  {/* Live Linked Return Status Banner */}
                  {returnStatusLabel && (
                    <div className={`p-3 rounded-xl border text-xs space-y-1 ${returnStatusLabel.cls}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">{returnStatusLabel.label}</span>
                        {linkedReturn?.returnNumber && (
                          <span className="font-mono text-[11px] font-bold">
                            Return ID: {linkedReturn.returnNumber}
                          </span>
                        )}
                      </div>
                      {linkedReturn?.decision?.status === 'rejected' && linkedReturn?.decision?.reason && (
                        <p className="text-[11px]">
                          <strong>Rejection Reason:</strong> {linkedReturn.decision.reason}
                        </p>
                      )}
                      {linkedReturn?.refund?.status && linkedReturn.refund.status !== 'not_applicable' && (
                        <p className="text-[11px] capitalize">
                          Refund Status: <strong>{String(linkedReturn.refund.status).replace('_', ' ')}</strong>
                        </p>
                      )}
                    </div>
                  )}

                  {isCancelled && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                      <strong>Order Cancelled</strong>
                      {orderData.cancellationReason ? ` — Reason: ${orderData.cancellationReason}` : ''}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelModalOpen(true)}
                        className="px-5 py-2.5 rounded-xl border-2 border-red-500 text-red-700 hover:bg-red-50 font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Cancel Order</span>
                      </button>
                    )}

                    {isDelivered && !orderData.isReplacement && !isReturnLocked && !linkedReturn && (
                      <button
                        type="button"
                        onClick={() => setReturnModalOpen(true)}
                        className="px-5 py-2.5 rounded-xl border-2 border-[#01422E] text-[#01422E] hover:bg-[#01422E] hover:text-[#EEDCCD] font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Request Return</span>
                      </button>
                    )}

                    {!canCancel && !isDelivered && !isCancelled && (
                      <p className="text-xs text-stone-600">
                        This order has already been dispatched and cannot be cancelled online. Once delivered, you can request a return here or contact support.
                      </p>
                    )}

                    <Link
                      href="/orders"
                      className="text-xs font-bold text-[#01422E] hover:underline ml-auto"
                    >
                      View in My Orders →
                    </Link>
                  </div>
                </div>
              );
            })()}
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

      {/* Cancel Order Confirmation Popup */}
      {cancelModalOpen && orderData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleConfirmCancelOrder} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-rose-800 flex items-center gap-2">
                <XCircle className="w-5 h-5" />
                <span>Confirm Order Cancellation</span>
              </h3>
              <button type="button" onClick={() => setCancelModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600">
              Are you sure you want to cancel Order <strong className="font-mono text-[#01422e]">{orderData.orderNumber}</strong>? This action cannot be undone.
            </p>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Reason for Cancellation</label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
              >
                <option value="Ordered by mistake">Ordered by mistake</option>
                <option value="Found a better alternative">Found a better alternative</option>
                <option value="Change in delivery address">Change in delivery address</option>
                <option value="Delivery taking longer than expected">Delivery taking longer than expected</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {String(orderData.paymentMethod || '').toUpperCase() === 'ONLINE' && orderData.paymentStatus === 'Completed' && (
              <div>
                <label className="block font-bold text-gray-700 mb-1">Refund Preference</label>
                <select
                  value={cancelRefundMethod}
                  onChange={(e) => setCancelRefundMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  <option value="original_payment">Original Payment Mode</option>
                  <option value="wallet">Agrivedam Wallet Credit</option>
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Synchronized Customer Return Request Modal */}
      <CustomerReturnModal
        isOpen={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        order={orderData}
        policy={returnPolicy}
        onSuccess={(ret) => {
          setMyReturns((prev) => [ret, ...prev.filter((x) => x.returnNumber !== ret.returnNumber)]);
          setActionNotice({
            text: `Return request ${ret.returnNumber} submitted successfully for Order ${orderData?.orderNumber}.`,
            type: 'success',
          });
          fetchTracking(orderData?.orderNumber, 'orderId', { keepExisting: true });
        }}
      />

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
