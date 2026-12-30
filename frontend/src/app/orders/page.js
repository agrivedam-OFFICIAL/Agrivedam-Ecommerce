"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import InvoiceModal from '../../components/InvoiceModal';
import CustomerReturnModal from '../../components/CustomerReturnModal';
import CustomerRefundChatModal from '../../components/CustomerRefundChatModal';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  ShoppingBag,
  ChevronRight,
  Star,
  X,
  MessageSquare,
  FileText,
  RotateCcw,
  Upload,
  Trash2
} from 'lucide-react';

function OrdersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { user, setAuthModalOpen, setAuthModalMessage } = useAuth();

  const [orders, setOrders] = useState([]);
  const [myReturns, setMyReturns] = useState([]);
  const [returnPolicy, setReturnPolicy] = useState(null);
  const [returnOrder, setReturnOrder] = useState(null);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [uploadingEvidenceId, setUploadingEvidenceId] = useState('');
  const [refundChatModal, setRefundChatModal] = useState({ isOpen: false, orderId: '' });
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [deleteTargetOrder, setDeleteTargetOrder] = useState(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [orderNotice, setOrderNotice] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!orderNotice?.text) return;
    const t = setTimeout(() => setOrderNotice({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [orderNotice]);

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

  useEffect(() => {
    if (!feedbackModal.error) return;
    const t = setTimeout(() => setFeedbackModal((prev) => ({ ...prev, error: '' })), 5000);
    return () => clearTimeout(t);
  }, [feedbackModal.error]);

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

  const refreshOrdersAndReturns = async () => {
    if (!user) {
      setLoadingOrders(false);
      return;
    }
    try {
      setLoadingOrders(true);
      const [ordRes, retRes, polRes] = await Promise.all([
        api.getOrders(),
        api.getMyReturns().catch(() => ({ success: false, returns: [] })),
        api.getReturnPolicy().catch(() => ({ success: false, policy: null })),
      ]);
      if (ordRes.success && Array.isArray(ordRes.orders)) {
        setOrders(ordRes.orders);
      }
      if (retRes?.success && Array.isArray(retRes.returns)) {
        setMyReturns(retRes.returns);
      }
      if (polRes?.success && polRes.policy) {
        setReturnPolicy(polRes.policy);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Load user's past orders & returns
  useEffect(() => {
    refreshOrdersAndReturns();
  }, [user]);

  const handleExtraReturnEvidence = async (retId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingEvidenceId(String(retId));
    try {
      const up = await api.uploadFile(file, { purpose: 'return_evidence' });
      if (up?.success && up.url) {
        const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
        const res = await api.addReturnEvidence(retId, { evidence: [{ type: isVid ? 'video' : 'image', url: up.url }] });
        if (res?.success) {
          setOrderNotice({ text: 'Product photo/video uploaded to your return request!', type: 'success' });
          refreshOrdersAndReturns();
        } else {
          setOrderNotice({ text: res?.message || 'Unable to attach evidence to return request.', type: 'error' });
        }
      } else {
        setOrderNotice({ text: up?.message || 'Photo/video upload failed.', type: 'error' });
      }
    } catch {
      setOrderNotice({ text: 'Network error uploading product evidence.', type: 'error' });
    } finally {
      setUploadingEvidenceId('');
    }
  };

  const handleConfirmDeleteOrder = async () => {
    if (!deleteTargetOrder) return;
    const targetId = deleteTargetOrder._id || deleteTargetOrder.id || deleteTargetOrder.orderNumber;
    setDeletingOrder(true);
    try {
      const res = await api.hideMyOrder(targetId);
      if (res && res.success) {
        setOrders((prev) =>
          prev.filter(
            (o) =>
              String(o._id || o.id || o.orderNumber) !== String(targetId) &&
              String(o.orderNumber || '') !== String(deleteTargetOrder.orderNumber || '')
          )
        );
        setOrderNotice({ text: 'Order deleted from your orders and track history.', type: 'success' });
        setDeleteTargetOrder(null);
      } else {
        setOrderNotice({ text: res?.message || 'Failed to delete order.', type: 'error' });
      }
    } catch (err) {
      setOrderNotice({ text: 'Unable to delete order right now. Please try again.', type: 'error' });
    } finally {
      setDeletingOrder(false);
    }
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
            View complete order history, download official invoices, and submit feedback.
          </p>
        </div>

        <div className="w-full md:w-auto flex flex-wrap items-center gap-2.5 sm:gap-3">
          {user && (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  router.push('/refund-chat?from=orders');
                } else {
                  setRefundChatModal({ isOpen: true, orderId: '' });
                }
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-50 hover:bg-amber-100 text-[#01422e] border border-agri-gold text-xs font-bold rounded-full shadow-2xs transition cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span>Chat for Refund</span>
            </button>
          )}

          <Link
            href="/track"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] text-xs font-bold rounded-full shadow-2xs transition"
          >
            <Truck className="w-3.5 h-3.5 text-agri-gold-dark" />
            <span>Track Order</span>
          </Link>

          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold rounded-full shadow-xs transition"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-agri-gold" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>

      {/* ================= ORDER HISTORY LIST ================= */}
      <div>
        {orderNotice?.text && (
          <div
            className={`mb-5 p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              orderNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{orderNotice.text}</span>
          </div>
        )}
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
              onClick={() => {
                if (setAuthModalMessage) setAuthModalMessage('');
                setAuthModalOpen(true);
              }}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {orders.map((order) => {
              const orderId = order._id || order.id || order.orderNumber;
              const cleanOrderNumber = String(order.orderNumber || '').replace(/^#/, '');

              return (
                <div
                  key={orderId}
                  className="bg-white rounded-2xl border border-[#dfcbba] hover:border-[#01422e]/40 p-4 sm:p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    {/* Card Header */}
                    <div className="pb-3 border-b border-gray-100 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#01422e] text-sm">
                          {cleanOrderNumber}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {order.currentStatus || 'Processing'}
                          </span>
                          {order.refundStatus && order.refundStatus !== 'None' && (
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              order.refundStatus === 'Refunded'
                                ? 'bg-emerald-100 text-emerald-800'
                                : order.refundStatus === 'Approved'
                                ? 'bg-amber-100 text-amber-900'
                                : order.refundStatus === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}>
                              {order.refundStatus === 'Approved'
                                ? 'Refund: Approved'
                                : `Refund: ${order.refundStatus}`}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTargetOrder(order)}
                            className="p-1.5 rounded-full text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                            title="Delete order from my history"
                            aria-label={`Delete order ${cleanOrderNumber}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-gray-500">
                        <span>
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                        <span className="text-[10px] font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded">
                          {order.paymentMethod || 'COD'} ({order.paymentStatus || 'Pending'})
                        </span>
                      </div>
                    </div>

                    {/* Products in this consignment with Full Homepage Details */}
                    <div className="py-3 divide-y divide-gray-100">
                      {order.items?.map((item, idx) => {
                        const itemPrice = Number(item.price) || 0;
                        const originalPrice = Number(item.originalPrice) || (item.discountPercent ? Math.round(itemPrice / (1 - item.discountPercent / 100)) : (itemPrice === 269 ? 299 : itemPrice));
                        const hasDiscount = originalPrice > itemPrice;
                        const discountPercent = item.discountPercent || (hasDiscount ? Math.round(((originalPrice - itemPrice) / originalPrice) * 100) : 0);
                        const productId = item.productId || item._id || item.id || '';
                        const productHref = productId ? `/products/${productId}` : '/products';

                        return (
                          <div key={idx} className="py-3 first:pt-1 last:pb-1 text-xs space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              {/* Clickable Product Header (Reorder / View Details like Amazon & Flipkart) */}
                              <Link
                                href={productHref}
                                className="flex items-start gap-3 flex-1 min-w-0 group/prod cursor-pointer"
                                title="Click to view authentic product details & buy again"
                              >
                                {/* Full Cover Image Container */}
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#ece8e0] dark:bg-[#18261f] relative flex-shrink-0 border border-[#dfcbba] dark:border-emerald-950 shadow-2xs">
                                  <img
                                    src={item.image || '/logo.png'}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-center group-hover/prod:scale-105 transition-transform duration-300"
                                  />
                                  {discountPercent > 0 && (
                                    <span className="absolute top-1 left-1 bg-emerald-700 text-white text-[8px] font-bold px-1.5 py-0.2 rounded shadow-2xs">
                                      {discountPercent}% OFF
                                    </span>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-gray-900 leading-snug line-clamp-2 group-hover/prod:text-[#01422e] group-hover/prod:underline transition">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-gray-500 mt-0.5">
                                    Pack: {item.unit || 'Standard'} • Qty: {item.quantity}
                                  </p>
                                  
                                  {/* Homepage-style Price & Discount Breakup */}
                                  <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
                                    <span className="font-bold text-[#01422e] text-xs">
                                      ₹{itemPrice}
                                    </span>
                                    {hasDiscount && (
                                      <>
                                        <span className="text-[10px] text-gray-400 line-through">
                                          ₹{originalPrice}
                                        </span>
                                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                                          Save ₹{(originalPrice - itemPrice) * (item.quantity || 1)}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </Link>
                            </div>

                            {/* Item Feedback button */}
                            <div className="flex items-center justify-end pt-1">
                              <button
                                type="button"
                                onClick={() => handleOpenFeedback(order, item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#f5efe6] hover:bg-agri-gold text-[#01422e] rounded-lg text-[10px] font-bold border border-[#dfcbba] transition cursor-pointer active:scale-95 shadow-2xs"
                                title="Rate & Review this product"
                              >
                                <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                                <span>Feedback</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Compact Delivery Address */}
                    {order.customerDetails?.address && (
                      <div className="pt-2 border-t border-gray-100 text-[10px] text-gray-600">
                        <div className="flex items-start gap-1">
                          <MapPin className="w-3 h-3 text-[#01422e] flex-shrink-0 mt-0.5" />
                          <span className="line-clamp-2 leading-relaxed">
                            {typeof order.customerDetails.address === 'string'
                              ? order.customerDetails.address
                              : [
                                  order.customerDetails.address.street,
                                  order.customerDetails.address.city,
                                  order.customerDetails.address.pincode
                                ].filter(Boolean).join(', ')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom: Total Bill & Action Buttons */}
                  <div className="pt-3 mt-3 border-t border-gray-100 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 text-[11px] font-medium">Total Bill:</span>
                      <span className="font-serif font-bold text-sm sm:text-base text-gray-900">
                        ₹{order.totalAmount}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="w-full py-2 px-2 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-[11px] font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                        title="Download or Print Official Tax Invoice"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>

                      <Link
                        href={`/track?orderNumber=${encodeURIComponent(cleanOrderNumber)}`}
                        className="w-full py-2 px-2 bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1 shadow-2xs text-center"
                        title="Track consignment"
                      >
                        <Truck className="w-3.5 h-3.5 text-agri-gold-dark" />
                        <span>Track</span>
                      </Link>
                    </div>

                    {(() => {
                      const linkedRet = myReturns.find(
                        (r) =>
                          (order._id && String(r.orderId) === String(order._id)) ||
                          (cleanOrderNumber && String(r.orderNumber || '').replace(/^#/, '') === cleanOrderNumber)
                      );
                      const isLocked =
                        ['Approved', 'Refunded', 'Rejected'].includes(order.refundStatus) ||
                        ['Approved', 'Completed', 'Rejected'].includes(order.returnStatus) ||
                        ['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved', 'replacement_pending', 'completed', 'closed', 'rejected'].includes(linkedRet?.status);

                      return (
                        <div className="space-y-2">
                          {!isLocked && order.currentStatus === 'Delivered' && !order.isReplacement && !linkedRet && (
                            <button
                              type="button"
                              onClick={() => setReturnOrder(order)}
                              className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Request Return</span>
                            </button>
                          )}

                          {!isLocked && linkedRet && (
                            <div className="w-full py-1.5 px-3 rounded-xl border bg-amber-50 border-amber-200 text-amber-900 text-center text-[10.5px] font-bold">
                              Pending Approval
                            </div>
                          )}

                          {!isLocked && (order.currentStatus === 'Cancelled' || order.refundStatus === 'Requested' || Boolean(linkedRet)) ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                  router.push(`/refund-chat?orderId=${encodeURIComponent(orderId)}&from=orders`);
                                } else {
                                  setRefundChatModal({ isOpen: true, orderId });
                                }
                              }}
                              className="w-full py-2 px-3 bg-white hover:bg-amber-50 text-[#01422e] border border-agri-gold text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-agri-gold-dark" />
                              <span>Chat for Refund</span>
                            </button>
                          ) : isLocked ? (
                            <div className={`w-full py-1.5 px-3 rounded-xl border text-center text-[10.5px] font-bold ${
                              order.refundStatus === 'Rejected' || linkedRet?.status === 'rejected'
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            }`}>
                              {order.refundStatus === 'Refunded' || linkedRet?.refund?.status === 'processed'
                                ? 'Refund Completed (Refunded)'
                                : order.refundStatus === 'Rejected' || linkedRet?.status === 'rejected'
                                ? 'Your return request has been rejected. Unfortunately, your product cannot be returned.'
                                : 'Your return request has been approved and is being processed.'}
                            </div>
                          ) : null}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= CUSTOMER RETURN & REFUND TRACKING ================= */}
      {user && myReturns.length > 0 && (
        <section className="mt-10 pt-8 border-t border-[#dfcbba] space-y-4">
          <div>
            <h2 className="font-serif font-bold text-lg sm:text-xl text-[#01422e] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-agri-gold-dark" />
              <span>Your Return, Replacement &amp; Refund Requests ({myReturns.length})</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Live tracking of pickup AWB, inspection outcome, refund settlement, and credit notes.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {myReturns.map((ret) => (
              <div key={ret._id || ret.returnNumber} className="bg-white rounded-2xl border border-[#dfcbba] p-4 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="font-mono font-bold text-[#01422e] text-sm">{ret.returnNumber}</span>
                    <span className="text-gray-500 ml-2">Order #{ret.orderNumber}</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] uppercase">{ret.status}</span>
                    {ret.refund?.status && ret.refund.status !== 'not_applicable' && (() => {
                      const approvedStages = ['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved', 'replacement_pending', 'reopened'];
                      const isProcessed = ret.refund.status === 'processed';
                      const isApprovedPending = ret.refund.status === 'pending' && approvedStages.includes(ret.status);
                      const isRejected = ret.status === 'rejected' || ret.refund.status === 'waived';
                      const label = isProcessed
                        ? 'Refund: Refunded'
                        : isApprovedPending
                        ? 'Refund: Approved'
                        : isRejected
                        ? 'Refund: Rejected'
                        : 'Refund: Requested';
                      const cls = isProcessed
                        ? 'bg-emerald-100 text-emerald-900'
                        : isApprovedPending
                        ? 'bg-amber-100 text-amber-900'
                        : isRejected
                        ? 'bg-red-100 text-red-800'
                        : 'bg-blue-100 text-blue-800';
                      return (
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${cls}`}>
                          {label}
                        </span>
                      );
                    })()}
                  </div>
                </div>
                <div className="text-gray-700">
                  {(ret.items || []).map((it, idx) => (
                    <span key={idx} className="inline-block mr-3"><strong>{it.returnQuantity}×</strong> {it.name}</span>
                  ))}
                </div>
                <div className="text-[11px] text-gray-600 flex flex-wrap gap-3">
                  <span>Reason: <strong className="capitalize">{String(ret.reasonCategory || '').replace('_', ' ')}</strong></span>
                  <span>Resolution: <strong>₹{ret.refund?.approvedAmount ?? ret.refund?.calculatedAmount ?? 0}</strong> ({String(ret.preferredResolution || '').replace('_', ' ')})</span>
                  {ret.noPickupRequired ? (
                    <span className="text-emerald-700 font-semibold">No Reverse Pickup Needed</span>
                  ) : ret.pickup?.awb ? (
                    <span className="font-mono text-[#01422e]">Pickup AWB: {ret.pickup.awb}</span>
                  ) : null}
                  {ret.creditNote?.number && <span className="font-mono text-emerald-700">Credit Note: {ret.creditNote.number}</span>}
                  {ret.replacement?.orderNumber && <span className="font-mono text-emerald-700">Replacement: #{ret.replacement.orderNumber}</span>}
                </div>
                {ret.decision?.reason && (
                  <p className="p-2 rounded-lg bg-gray-50 border border-gray-200 text-[11px] text-gray-700">
                    <strong>Update Note:</strong> {ret.decision.reason}
                  </p>
                )}
                {Array.isArray(ret.evidence) && ret.evidence.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {ret.evidence.map((ev, eIdx) => (
                      <a key={eIdx} href={ev.url} target="_blank" rel="noreferrer" className="w-11 h-11 rounded-lg overflow-hidden border border-[#dfcbba] block">
                        {ev.type === 'video' ? <video src={ev.url} className="w-full h-full object-cover" /> : <img src={ev.url} alt="Uploaded Evidence" className="w-full h-full object-cover" />}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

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
                  From Order {String(feedbackModal.order?.orderNumber || '').replace(/^#/, '')}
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

      {/* ================= OFFICIAL TAX INVOICE MODAL ================= */}
      <InvoiceModal
        isOpen={!!invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        order={invoiceOrder}
      />

      {/* ================= CUSTOMER RETURN / REPLACEMENT MODAL ================= */}
      <CustomerReturnModal
        isOpen={!!returnOrder}
        onClose={() => setReturnOrder(null)}
        order={returnOrder}
        policy={returnPolicy}
        onSuccess={() => refreshOrdersAndReturns()}
      />

      {/* ================= CHAT FOR REFUND MODAL (Multi-Order Dropdown + Photo Sharing) ================= */}
      <CustomerRefundChatModal
        isOpen={refundChatModal.isOpen}
        onClose={() => setRefundChatModal({ isOpen: false, orderId: '' })}
        initialOrderId={refundChatModal.orderId}
        fallbackOrders={orders}
        fallbackReturns={myReturns}
        onUpdated={() => refreshOrdersAndReturns()}
      />

      {/* ================= DELETE ORDER CONFIRMATION MODAL ================= */}
      {deleteTargetOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl border border-[#dfcbba] max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="font-serif font-bold text-lg text-gray-900">
                Are you sure want to delete?
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Order <strong className="font-mono text-[#01422e]">#{String(deleteTargetOrder.orderNumber || '').replace(/^#/, '')}</strong> will be deleted from your My Orders and Track Order list.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingOrder}
                onClick={() => setDeleteTargetOrder(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingOrder}
                onClick={handleConfirmDeleteOrder}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {deletingOrder ? 'Deleting...' : 'Delete'}
              </button>
            </div>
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
