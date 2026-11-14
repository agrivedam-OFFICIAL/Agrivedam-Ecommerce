"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ChevronRight,
  Box,
  AlertCircle,
  Star,
  X,
  MessageSquare
} from 'lucide-react';

function OrdersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlOrderNumber = searchParams.get('orderNumber') || searchParams.get('id');

  const { user, setAuthModalOpen } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Integrated Track Order State
  const [trackingInput, setTrackingInput] = useState(urlOrderNumber || '');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [feedbackModal, setFeedbackModal] = useState({
    isOpen: false,
    order: null,
    item: null,
    rating: 5,
    comment: '',
    loading: false,
    success: false,
    error: ''
  });

  const handleOpenFeedback = (order, item) => {
    setFeedbackModal({
      isOpen: true,
      order,
      item,
      rating: 5,
      comment: '',
      loading: false,
      success: false,
      error: ''
    });
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackModal.comment.trim()) {
      setFeedbackModal(prev => ({ ...prev, error: 'Please write a brief comment describing your experience.' }));
      return;
    }
    setFeedbackModal(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await api.submitFeedback({
        userName: user?.name || feedbackModal.order?.customerDetails?.name || 'Agrivedam Patron',
        userEmail: user?.email || feedbackModal.order?.customerDetails?.email || 'customer@agrivedam.com',
        orderId: feedbackModal.order?._id || '',
        orderNumber: feedbackModal.order?.orderNumber || '',
        productId: feedbackModal.item?.productId || '',
        productName: feedbackModal.item?.name || 'Vedic Staple',
        productImage: feedbackModal.item?.image || '',
        rating: feedbackModal.rating,
        comment: feedbackModal.comment.trim()
      });
      if (res.success) {
        setFeedbackModal(prev => ({ ...prev, loading: false, success: true }));
        setTimeout(() => {
          setFeedbackModal(prev => ({ ...prev, isOpen: false }));
        }, 1800);
      } else {
        setFeedbackModal(prev => ({ ...prev, loading: false, error: res.message || 'Failed to submit feedback' }));
      }
    } catch (err) {
      setFeedbackModal(prev => ({ ...prev, loading: false, error: 'Server error submitting feedback' }));
    }
  };

  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState('');

  // Load user's past orders
  useEffect(() => {
    async function fetchOrders() {
      if (user) {
        try {
          setLoadingOrders(true);
          const res = await api.getOrders();
          if (res.success && Array.isArray(res.orders)) {
            setOrders(res.orders);
            // If url has orderNumber, auto-select it
            if (urlOrderNumber) {
              const matched = res.orders.find(
                (o) => o.orderNumber === urlOrderNumber || o._id === urlOrderNumber
              );
              if (matched) {
                setTrackedOrder(matched);
              } else {
                handleTrackLookup(urlOrderNumber);
              }
            }
          }
        } catch (err) {
          console.error('Error fetching orders:', err);
        } finally {
          setLoadingOrders(false);
        }
      } else {
        setLoadingOrders(false);
        if (urlOrderNumber) {
          handleTrackLookup(urlOrderNumber);
        }
      }
    }
    fetchOrders();
  }, [user, urlOrderNumber]);

  // Track order lookup function
  const handleTrackLookup = async (lookupId) => {
    const idToSearch = (lookupId || trackingInput).trim();
    if (!idToSearch) {
      setTrackingError('Please enter a valid Order ID (e.g. AGRI-882341)');
      return;
    }

    setTrackingLoading(true);
    setTrackingError('');

    try {
      const cleanId = idToSearch.replace('#', '');
      const res = await api.trackOrder(cleanId);
      if (res.success && res.order) {
        setTrackedOrder(res.order);
        setTrackingInput(res.order.orderNumber);
      } else {
        setTrackingError(res.message || 'No consignment found with this Order ID. Please check the reference number.');
        setTrackedOrder(null);
      }
    } catch (err) {
      setTrackingError('Unable to connect to consignment dispatch server. Please try again.');
      setTrackedOrder(null);
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleSelectOrderToTrack = (order) => {
    setTrackedOrder(order);
    setTrackingInput(order.orderNumber);
    setTrackingError('');
    // Smooth scroll to tracking section
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#dfcbba] mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3.5 py-1 rounded-full border border-agri-gold/30">
            <Package className="w-3.5 h-3.5 text-agri-gold-dark" />
            <span>Doorstep Consignments</span>
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] mt-2">
            My Consignments & Orders ({orders.length})
          </h1>
          <p className="text-xs text-gray-600 mt-1">
            Real-time farm-to-doorstep tracking, tamper-proof seal status, and complete order history.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold rounded-full shadow-xs transition"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-agri-gold" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>

      {/* ================= INTEGRATED TRACK ORDER SECTION ================= */}
      <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs mb-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-agri-gold/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-3xl">
          <div className="flex items-center gap-2 mb-2">
            <Truck className="w-5 h-5 text-agri-gold-dark" />
            <h2 className="font-serif font-bold text-lg sm:text-xl text-[#01422e]">
              Live Consignment Tracking
            </h2>
          </div>
          <p className="text-xs text-gray-600 mb-5 leading-relaxed">
            Enter your Order ID (e.g. <span className="font-mono font-bold text-[#01422e]">AGRI-882341</span>) to track live dispatch status, authentic Bilona tamper-proof seal verification, and courier milestones.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleTrackLookup();
            }}
            className="flex flex-col sm:flex-row items-stretch gap-3 mb-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
              <input
                type="text"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                placeholder="Enter Order ID (e.g. AGRI-882341)"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-300 text-xs sm:text-sm font-mono uppercase focus:outline-hidden focus:border-[#01422e] focus:ring-1 focus:ring-[#01422e] shadow-2xs"
              />
            </div>

            <button
              type="submit"
              disabled={trackingLoading}
              className="px-7 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs sm:text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {trackingLoading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-agri-gold border-t-transparent animate-spin" />
                  <span>Tracking...</span>
                </>
              ) : (
                <>
                  <Truck className="w-4 h-4 text-agri-gold" />
                  <span>Track Consignment</span>
                </>
              )}
            </button>
          </form>

          {trackingError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
              <span>{trackingError}</span>
            </div>
          )}
        </div>

        {/* TRACKED ORDER RESULT CARD */}
        {trackedOrder && (
          <div className="mt-8 pt-6 border-t border-[#dfcbba] animate-fade-in space-y-6">
            <div className="p-5 sm:p-6 rounded-2xl bg-[#f5efe6] border border-[#dfcbba] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Consignment Status
                </span>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <h3 className="font-mono text-lg sm:text-xl font-black text-[#01422e]">
                    #{trackedOrder.orderNumber}
                  </h3>
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-300">
                    {trackedOrder.currentStatus || 'Processing'}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Courier: <span className="font-semibold text-gray-900">{trackedOrder.courierPartner || 'Agrivedam Express & Cold Chain'}</span>
                  {trackedOrder.trackingNumber && (
                    <span> • AWB: <span className="font-mono font-bold text-gray-900">{trackedOrder.trackingNumber}</span></span>
                  )}
                </p>
              </div>

              <div className="flex flex-col sm:items-end text-xs">
                <span className="text-gray-500">Estimated Doorstep Delivery</span>
                <span className="font-bold text-[#01422e] text-sm sm:text-base mt-0.5">
                  {trackedOrder.estimatedDelivery || 'Within 3 - 5 Business Days'}
                </span>
                <span className="text-gray-500 mt-0.5">
                  Ordered on {new Date(trackedOrder.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                </span>
              </div>
            </div>

            {/* Tracking Milestones Timeline */}
            <div>
              <h4 className="font-serif font-bold text-sm text-[#01422e] mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-agri-gold-dark" />
                <span>Consignment Timeline & Tamper-Proof Audit</span>
              </h4>

              <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#dfcbba]">
                {(trackedOrder.trackingHistory && trackedOrder.trackingHistory.length > 0 ? trackedOrder.trackingHistory : [
                  {
                    status: trackedOrder.currentStatus || 'Order Placed',
                    location: 'Agrivedam Quality Assurance Center, Jaipur',
                    note: 'Consignment packed with double-corrugated box and tamper-proof golden seal.',
                    timestamp: trackedOrder.createdAt,
                    updatedBy: 'Dispatch Head'
                  }
                ]).map((step, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-6 sm:-left-8 top-1 w-5 h-5 rounded-full bg-[#01422e] text-agri-gold flex items-center justify-center border-2 border-white shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <span className="font-bold text-xs sm:text-sm text-gray-900">
                          {step.status}
                        </span>
                        <span className="text-[11px] text-gray-500 font-mono">
                          {new Date(step.timestamp || trackedOrder.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span>{step.location || 'Jaipur Distribution Hub'}</span>
                      </p>
                      {step.note && (
                        <p className="text-xs text-emerald-800 bg-emerald-50/60 p-2 rounded-lg border border-emerald-100">
                          {step.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Items inside this tracked order */}
            {trackedOrder.items && trackedOrder.items.length > 0 && (
              <div className="pt-4 border-t border-gray-100">
                <span className="text-xs font-bold text-gray-700 block mb-3">Items in this Package:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {trackedOrder.items.map((it, i) => (
                    <div key={i} className="p-3 rounded-xl border border-gray-200 bg-white flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-50 relative flex-shrink-0 border border-gray-100">
                        <img src={it.image || '/logo.png'} alt={it.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-gray-900 truncate">{it.name}</p>
                        <p className="text-[11px] text-gray-500">Qty: {it.quantity} • ₹{it.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= ORDER HISTORY LIST ================= */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-serif font-bold text-lg sm:text-xl text-[#01422e]">
            Your Complete Order History
          </h2>
          <span className="text-xs text-gray-500">
            {orders.length} {orders.length === 1 ? 'total consignment' : 'total consignments'}
          </span>
        </div>

        {!user ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-10 sm:p-14 text-center max-w-lg mx-auto shadow-sm my-6">
            <div className="w-16 h-16 rounded-full bg-[#f5efe6] flex items-center justify-center text-[#01422e] mx-auto mb-4 border border-[#dfcbba]">
              <Package className="w-8 h-8 text-agri-gold-dark" />
            </div>
            <h3 className="font-serif text-xl font-bold text-gray-900 mb-1">
              Sign In to View All Past Orders
            </h3>
            <p className="text-xs text-gray-600 mb-6 leading-relaxed">
              Log in to view all your past pure grocery consignments, download invoices, and reorder your favorite farm staples with one click.
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-8 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-none shadow-md transition cursor-pointer"
            >
              Sign In / Register Now
            </button>
          </div>
        ) : loadingOrders ? (
          <div className="py-20 text-center text-gray-500 text-xs">
            <div className="w-10 h-10 rounded-full border-4 border-agri-gold border-t-transparent animate-spin mx-auto mb-3" />
            <span>Loading your pure farm orders...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-12 text-center max-w-md mx-auto shadow-xs">
            <ShoppingBag className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <h3 className="font-serif font-bold text-gray-900 text-lg mb-1">No Orders Placed Yet</h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Experience authentic organic farm essentials, pure A2 Bilona Ghee, and cold stone-ground flours.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold rounded-none shadow-xs transition"
            >
              <span>Explore Pure Store</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const orderId = order._id || order.id || order.orderNumber;
              const isSelected = trackedOrder && trackedOrder.orderNumber === order.orderNumber;

              return (
                <div
                  key={orderId}
                  className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-xs transition ${
                    isSelected ? 'border-[#01422e] ring-2 ring-[#01422e]/20' : 'border-[#dfcbba] hover:border-[#01422e]/40'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-bold text-[#01422e] font-mono text-sm sm:text-base">
                          #{order.orderNumber}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {order.currentStatus || 'Processing'}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          {order.paymentMethod || 'COD'} ({order.paymentStatus || 'Pending'})
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1">
                        Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'full' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-gray-400 block uppercase font-bold">Total Bill</span>
                        <span className="font-serif font-bold text-base text-gray-900">
                          ₹{order.totalAmount}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectOrderToTrack(order)}
                        className="px-4 py-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Track Live</span>
                      </button>
                    </div>
                  </div>

                  {/* Items Preview */}
                  <div className="pt-4 divide-y divide-gray-50">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 relative flex-shrink-0 border border-gray-100">
                            <img
                              src={item.image || '/logo.png'}
                              alt={item.name}
                              className="object-cover w-full h-full"
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{item.name}</p>
                            <p className="text-[11px] text-gray-500">
                              Qty: {item.quantity} {item.unit ? `• ${item.unit}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-gray-800">
                            ₹{(item.price || 0) * (item.quantity || 1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenFeedback(order, item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#f5efe6] hover:bg-agri-gold text-[#01422e] rounded-xl text-[11px] font-bold border border-[#dfcbba] transition cursor-pointer active:scale-95 shadow-2xs"
                            title="Rate & Review this product"
                          >
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                            <span>Feedback</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Delivery address footer */}
                  {order.customerDetails?.address && (
                    <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        <span>
                          {order.customerDetails.address.street}, {order.customerDetails.address.city} - {order.customerDetails.address.pincode}
                        </span>
                      </span>
                      <span className="font-semibold text-gray-700">
                        Receiver: {order.customerDetails.name}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>


      {/* ================= PRODUCT FEEDBACK MODAL ================= */}
      {feedbackModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl border border-[#dfcbba] max-w-lg w-full p-6 sm:p-8 shadow-2xl relative">
            <button
              onClick={() => setFeedbackModal(prev => ({ ...prev, isOpen: false }))}
              className="absolute top-5 right-5 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#01422e] uppercase tracking-wider bg-agri-gold/25 px-2.5 py-0.5 rounded-full border border-agri-gold/30">
                <Star className="w-3 h-3 text-agri-gold-dark fill-agri-gold" />
                <span>Verified Buyer Review</span>
              </span>
            </div>

            <h3 className="font-serif font-bold text-xl text-[#01422e]">
              Rate & Review Product
            </h3>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Your valuable feedback helps other families choose pure, chemical-free organic staples.
            </p>

            {/* Product Header */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] mb-5">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-gray-100 flex-shrink-0 relative">
                <img
                  src={feedbackModal.item?.image || '/logo.png'}
                  alt={feedbackModal.item?.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                  {feedbackModal.item?.name}
                </p>
                <p className="text-[11px] text-gray-500">
                  From Order #{feedbackModal.order?.orderNumber}
                </p>
              </div>
            </div>

            {feedbackModal.success ? (
              <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                <h4 className="font-serif font-bold text-emerald-900 text-base">
                  Thank you for your blessing!
                </h4>
                <p className="text-xs text-emerald-700">
                  Your feedback has been recorded and will reflect in our customer experience section.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-4">
                {feedbackModal.error && (
                  <div className="p-3 bg-red-50 text-red-700 border border-red-200 text-xs rounded-xl font-medium">
                    {feedbackModal.error}
                  </div>
                )}

                {/* Star Rating Selector */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2">
                    Overall Purity Rating (Out of 5 Stars) *
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedbackModal(prev => ({ ...prev, rating: star }))}
                        className="p-1 cursor-pointer transition hover:scale-110"
                        title={`${star} Stars`}
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= feedbackModal.rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-gray-200 hover:text-amber-200'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-[#01422e] ml-2">
                      {feedbackModal.rating} of 5 Stars
                    </span>
                  </div>
                </div>

                {/* Comment */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Your Experience & Comment *
                  </label>
                  <textarea
                    rows={4}
                    value={feedbackModal.comment}
                    onChange={(e) => setFeedbackModal(prev => ({ ...prev, comment: e.target.value, error: '' }))}
                    placeholder="Tell us about the aroma, taste, freshness and authentic pure quality of this product..."
                    className="w-full p-3.5 rounded-2xl border border-gray-300 text-xs bg-[#fcfbf9] focus:outline-hidden focus:border-[#01422e] leading-relaxed"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackModal(prev => ({ ...prev, isOpen: false }))}
                    className="px-5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={feedbackModal.loading}
                    className="px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>{feedbackModal.loading ? 'Submitting...' : 'Submit Feedback'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-[#fcfaf7] min-h-[70vh]">
        <Suspense fallback={<div className="p-12 text-center text-xs text-gray-500">Loading consignments...</div>}>
          <OrdersPageContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
