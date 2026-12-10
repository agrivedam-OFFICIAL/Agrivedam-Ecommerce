"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import {
  X,
  MessageSquare,
  Send,
  Paperclip,
  RefreshCw,
  Lock,
  ChevronDown,
  ArrowLeft,
  Check
} from 'lucide-react';

export function RefundChatPanel({
  isPage = false,
  isOpen = true,
  onClose,
  initialOrderId = '',
  fallbackOrders = [],
  fallbackReturns = [],
  onUpdated,
  backHref = '/orders',
}) {
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [pendingMedia, setPendingMedia] = useState({ url: '', type: '' });
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const messagesEndRef = useRef(null);
  const dropdownRef = useRef(null);

  const buildFallbackCancelledList = () => {
    return (fallbackOrders || [])
      .filter((ord) => {
        if (!ord || ord.customerHidden || ord.isReplacement) return false;
        const oid = String(ord._id || ord.id || '');
        const onum = String(ord.orderNumber || '').replace(/^#/, '');
        const hasRet = (fallbackReturns || []).some(
          (r) => String(r.orderId) === oid || String(r.orderNumber || '').replace(/^#/, '') === onum
        );
        return (
          ord.currentStatus === 'Cancelled' ||
          ['Requested', 'Approved', 'Refunded', 'Rejected'].includes(ord.refundStatus) ||
          ['Requested', 'Approved', 'Completed', 'Rejected'].includes(ord.returnStatus) ||
          hasRet
        );
      })
      .map((ord) => {
        const oid = String(ord._id || ord.id || '');
        const onum = String(ord.orderNumber || '').replace(/^#/, '');
        const linkedRet = (fallbackReturns || []).find(
          (r) => String(r.orderId) === oid || String(r.orderNumber || '').replace(/^#/, '') === onum
        ) || null;
        const isLocked =
          ['Approved', 'Refunded', 'Rejected'].includes(ord.refundStatus) ||
          ['Approved', 'Completed', 'Rejected'].includes(ord.returnStatus) ||
          ['approved', 'pickup_waived', 'pickup_scheduled', 'in_transit_return', 'received', 'inspection_pending', 'resolved', 'replacement_pending', 'completed', 'closed', 'rejected'].includes(linkedRet?.status);
        const productSummary = (ord.items || [])
          .map((it) => `${it.name}${it.unit ? ` (${it.unit})` : ''}`)
          .join(', ');
        return {
          orderId: oid,
          orderNumber: onum,
          productSummary: productSummary || 'Order Item',
          totalAmount: Number(ord.totalAmount || 0),
          paymentMethod: ord.paymentMethod || 'COD',
          currentStatus: ord.currentStatus || 'Cancelled',
          refundStatus: ord.refundStatus || 'Requested',
          returnStatus: ord.returnStatus || 'None',
          returnNumber: linkedRet?.returnNumber || '',
          chatStatus: isLocked ? String(ord.refundStatus || 'locked').toLowerCase() : 'open',
          locked: isLocked,
          lockReason: isLocked ? `Refund request is already ${ord.refundStatus || linkedRet?.status}.` : '',
          messages: [],
        };
      });
  };

  const loadChats = async (preserveSelected = true) => {
    setLoading(true);
    try {
      const res = await api.getMyRefundChats();
      let list = [];
      if (res && res.success) {
        list = Array.isArray(res.orders) ? res.orders : [];
      } else {
        list = buildFallbackCancelledList();
        if (res?.message) {
          setFeedback({
            text: res.message.includes('Route not found')
              ? 'Backend server restart pending for live Refund Chat API.'
              : res.message,
            type: 'error',
          });
        }
      }
      setOrders(list);
      if (!preserveSelected || !selectedOrderId) {
        if (initialOrderId && list.some((o) => String(o.orderId) === String(initialOrderId) || String(o.orderNumber) === String(initialOrderId).replace(/^#/, ''))) {
          const match = list.find((o) => String(o.orderId) === String(initialOrderId) || String(o.orderNumber) === String(initialOrderId).replace(/^#/, ''));
          if (match) setSelectedOrderId(String(match.orderId));
        } else if (list.length > 0) {
          const openOne = list.find((o) => o.messages && o.messages.length > 0 && !o.locked) || list.find((o) => !o.locked) || list[0];
          setSelectedOrderId(String(openOne.orderId));
        }
      }
    } catch (err) {
      const fallback = buildFallbackCancelledList();
      setOrders(fallback);
      setFeedback({ text: 'Unable to load refund chats right now.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isPage && !isOpen) return;
    setFeedback({ text: '', type: '' });
    setMessageText('');
    setPendingMedia({ url: '', type: '' });
    setDropdownOpen(false);
    loadChats(false);
  }, [isPage, isOpen, initialOrderId]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!feedback.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 4500);
    return () => clearTimeout(t);
  }, [feedback]);

  const activeOrder = orders.find((o) => String(o.orderId) === String(selectedOrderId)) || orders[0] || null;

  useEffect(() => {
    if ((isPage || isOpen) && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isPage, isOpen, activeOrder?.orderId, activeOrder?.messages?.length]);

  if (!isPage && !isOpen) return null;

  const handleUploadMedia = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.uploadFile(file, { purpose: 'refund_chat_media' });
      if (res?.success && res.url) {
        const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
        setPendingMedia({ url: res.url, type: isVid ? 'video' : 'image' });
      } else {
        setFeedback({ text: res?.message || 'Failed to upload product photo.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Upload error. Please try again.', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeOrder) return;
    if (activeOrder.locked) {
      setFeedback({ text: activeOrder.lockReason || 'Refund request is already finalized.', type: 'error' });
      return;
    }
    const cleanText = messageText.trim();
    if (!cleanText && !pendingMedia.url) {
      setFeedback({ text: 'Please write a message or attach a product photo.', type: 'error' });
      return;
    }

    setSending(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.sendMyRefundChatMessage(activeOrder.orderId, {
        text: cleanText,
        mediaUrl: pendingMedia.url,
        mediaType: pendingMedia.type,
      });
      if (res?.success) {
        setMessageText('');
        setPendingMedia({ url: '', type: '' });
        await loadChats(true);
        if (onUpdated) onUpdated();
      } else {
        setFeedback({ text: res?.message || 'Unable to send message.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Server error sending refund chat message.', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const renderStatusPill = (ord) => {
    if (!ord) return null;
    if (ord.refundStatus === 'Refunded') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">Refund: Refunded</span>;
    }
    if (ord.refundStatus === 'Approved' || ord.chatStatus === 'approved') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 uppercase">Refund: Approved</span>;
    }
    if (ord.refundStatus === 'Rejected' || ord.chatStatus === 'rejected') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 uppercase">Refund: Rejected</span>;
    }
    if (ord.refundStatus === 'Requested' || ord.chatStatus === 'open') {
      return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">Refund: Requested</span>;
    }
    return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 uppercase">No Request Yet</span>;
  };

  const getStatusLabel = (ord) => {
    if (!ord) return '';
    if (ord.refundStatus === 'Refunded') return 'REFUND: REFUNDED';
    if (ord.refundStatus === 'Approved' || ord.chatStatus === 'approved') return 'REFUND: APPROVED';
    if (ord.refundStatus === 'Rejected' || ord.chatStatus === 'rejected') return 'REFUND: REJECTED';
    return 'REFUND: REQUESTED';
  };

  return (
    <div className={isPage ? 'flex flex-col h-full w-full bg-[#fcfbf9]' : 'bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba] my-auto'}>
      {/* Header */}
      <div className={`px-4 py-3.5 sm:p-5 bg-[#01422e] text-white flex items-center justify-between gap-2.5 shrink-0 ${isPage ? 'shadow-sm' : ''}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          {isPage && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold shrink-0 transition"
              title="Back to Orders"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Orders</span>
            </Link>
          )}
          <div className="min-w-0">
            <h3 className={`font-serif font-bold text-agri-gold flex items-center gap-1.5 ${isPage ? 'text-base sm:text-lg' : 'text-lg'}`}>
              {!isPage && <MessageSquare className="w-5 h-5 shrink-0" />}
              <span className="truncate">Chat for Refund</span>
            </h3>
            {!isPage && (
              <p className="text-[11px] text-white/80 mt-0.5">
                Select a Cancelled / Refund Order ID to chat directly with Agrivedam Support &amp; share product photos
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => loadChats(true)}
            disabled={loading}
            title="Refresh Chat"
            className="p-2 text-white/85 hover:text-white rounded-full hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {!isPage && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/85 hover:text-white rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Order Selector Dropdown (Custom Bounded Dropdown - Zero Mobile Horizontal Overflow) */}
      <div className="p-3.5 sm:p-4 bg-[#f5efe6] border-b border-[#dfcbba] text-xs shrink-0" ref={dropdownRef}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <label className="font-bold text-[#01422e] whitespace-nowrap shrink-0">
            Select Cancelled Order ID ({orders.length}):
          </label>

          <div className="relative flex-1 min-w-0 w-full">
            <button
              type="button"
              disabled={orders.length === 0}
              onClick={() => orders.length > 0 && setDropdownOpen((o) => !o)}
              className="w-full min-w-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-[#dfcbba] bg-white font-semibold text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#01422e] cursor-pointer disabled:opacity-60 text-left"
            >
              <span className="truncate flex-1 min-w-0 text-xs">
                {orders.length === 0
                  ? 'No cancelled / refund-requested orders found'
                  : activeOrder
                  ? `#${activeOrder.orderNumber} — ${activeOrder.productSummary} (₹${activeOrder.totalAmount})`
                  : 'Select an order'}
              </span>
              <ChevronDown className={`w-4 h-4 text-[#01422e] shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && orders.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 z-50 w-full max-w-full max-h-[215px] md:max-h-72 overflow-y-auto overscroll-contain bg-white border border-[#dfcbba] rounded-2xl shadow-xl divide-y divide-gray-100">
                {orders.map((ord) => {
                  const isSelected = String(ord.orderId) === String(activeOrder?.orderId);
                  return (
                    <button
                      key={ord.orderId}
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(String(ord.orderId));
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 flex items-start justify-between gap-2 transition cursor-pointer ${
                        isSelected ? 'bg-amber-50/90' : 'hover:bg-[#fcfbf9]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="font-mono font-bold text-[#01422e] text-xs">#{ord.orderNumber}</span>
                          <span className="text-[11px] font-bold text-gray-800">₹{ord.totalAmount}</span>
                          {ord.messages?.length > 0 && (
                            <span className="text-[10px] font-semibold text-gray-500">• {ord.messages.length} msgs</span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-700 break-words leading-snug">
                          {ord.productSummary}
                        </p>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase ${
                          ord.refundStatus === 'Refunded'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ord.refundStatus === 'Approved' || ord.chatStatus === 'approved'
                            ? 'bg-amber-100 text-amber-900'
                            : ord.refundStatus === 'Rejected' || ord.chatStatus === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {getStatusLabel(ord)}
                        </span>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#01422e] shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {activeOrder && (
          <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] text-gray-600 truncate max-w-full">
              {activeOrder.productSummary}
            </span>
            {renderStatusPill(activeOrder)}
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div className={`flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-3 bg-[#fcfbf9] ${isPage ? '' : 'min-h-[240px]'}`}>
          {feedback.text && (
            <div className={`p-2.5 rounded-xl border text-xs font-semibold ${
              feedback.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              {feedback.text}
            </div>
          )}

          {!activeOrder ? (
            <div className="text-center py-12 text-xs text-gray-500">
              No cancelled or refund-requested orders found. Only orders placed in Cancel &amp; Refund appear here.
            </div>
          ) : activeOrder.messages.length === 0 ? (
            <div className="text-center py-10 space-y-2 text-xs text-gray-500 max-w-sm mx-auto">
              <MessageSquare className="w-8 h-8 text-agri-gold-dark mx-auto opacity-75" />
              <p className="font-bold text-gray-700">
                {activeOrder.locked ? activeOrder.lockReason : 'Start your Refund Support Chat'}
              </p>
              {!activeOrder.locked && (
                <p>
                  Explain the issue with Order #{activeOrder.orderNumber} and attach clear product photo(s) below so our team can review quickly.
                </p>
              )}
            </div>
          ) : (
            activeOrder.messages.map((m, idx) => {
              const isCustomer = m.senderRole === 'customer';
              const isSystem = m.senderRole === 'system';
              if (isSystem) {
                return (
                  <div key={m._id || idx} className="text-center py-1">
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10.5px] font-semibold text-amber-900">
                      {m.text}
                    </span>
                  </div>
                );
              }
              return (
                <div key={m._id || idx} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 shadow-2xs ${
                    isCustomer
                      ? 'bg-[#01422e] text-white rounded-br-sm'
                      : 'bg-white border border-[#dfcbba] text-gray-900 rounded-bl-sm'
                  }`}>
                    <div className={`text-[10px] font-bold ${isCustomer ? 'text-agri-gold' : 'text-[#01422e]'}`}>
                      {m.senderName || (isCustomer ? 'You' : 'Agrivedam Admin')}
                    </div>
                    {m.mediaUrl && (
                      <a href={m.mediaUrl} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-black/10 max-w-[240px]">
                        {m.mediaType === 'video' ? (
                          <video src={m.mediaUrl} controls className="w-full max-h-48 object-cover" />
                        ) : (
                          <img src={m.mediaUrl} alt="Shared product photo" className="w-full max-h-48 object-cover" />
                        )}
                      </a>
                    )}
                    {m.text && <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>}
                    <div className={`text-[9px] text-right ${isCustomer ? 'text-white/60' : 'text-gray-400'}`}>
                      {m.createdAt ? new Date(m.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer Input OR Locked Notice */}
        <div className="p-3.5 sm:p-4 bg-white border-t border-[#dfcbba] shrink-0">
          {activeOrder?.locked ? (
            <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              activeOrder.refundStatus === 'Rejected' || activeOrder.chatStatus === 'rejected'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}>
              <Lock className="w-4 h-4 flex-shrink-0" />
              <span>{activeOrder.lockReason || 'This refund request is finalized. You cannot submit another request for this order.'}</span>
            </div>
          ) : (
            <form onSubmit={handleSendMessage} className="space-y-2">
              {pendingMedia.url && (
                <div className="flex items-center gap-2 p-2 rounded-xl bg-[#f5efe6] border border-[#dfcbba] text-xs">
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-300 flex-shrink-0">
                    {pendingMedia.type === 'video' ? (
                      <video src={pendingMedia.url} className="w-full h-full object-cover" />
                    ) : (
                      <img src={pendingMedia.url} alt="Attached preview" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-[#01422e] flex-1 truncate">Product photo/video attached</span>
                  <button
                    type="button"
                    onClick={() => setPendingMedia({ url: '', type: '' })}
                    className="p-1 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 min-w-0">
                {/* WhatsApp-Style Message Box with Internal File Attach Icon */}
                <div className="flex-1 min-w-0 flex items-center bg-[#fcfbf9] border border-[#dfcbba] rounded-full pl-3.5 pr-1.5 py-1 focus-within:ring-1 focus-within:ring-[#01422e]">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    disabled={!activeOrder || sending}
                    placeholder="Write your refund reason or message..."
                    className="flex-1 min-w-0 bg-transparent text-xs py-1.5 text-gray-900 placeholder:text-gray-400 focus:outline-none"
                  />
                  <label
                    className={`p-2 rounded-full text-[#01422e] hover:bg-[#f5efe6] cursor-pointer transition shrink-0 flex items-center justify-center ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                    title="Attach Photo / Video"
                  >
                    {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      onChange={handleUploadMedia}
                      disabled={!activeOrder || uploading}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* WhatsApp-Style Icon-Only Send Button */}
                <button
                  type="submit"
                  disabled={!activeOrder || sending || uploading}
                  aria-label="Send message"
                  title="Send message"
                  className="w-10 h-10 rounded-full bg-[#01422e] hover:bg-[#025a3f] text-agri-gold flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0 shadow-sm transition active:scale-95"
                >
                  {sending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-amber-800 font-medium">
                <strong>Note:</strong> Photo: JPG / PNG / WebP (max 5 MB) • Video: MP4 / WebM (max 60 MB).
              </p>
            </form>
          )}
        </div>
      </div>
  );
}

export default function CustomerRefundChatModal({
  isOpen,
  onClose,
  initialOrderId = '',
  fallbackOrders = [],
  fallbackReturns = [],
  onUpdated,
}) {
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('agrivedam:refund-chat-modal', { detail: { open: Boolean(isOpen) } }));
    return () => {
      window.dispatchEvent(new CustomEvent('agrivedam:refund-chat-modal', { detail: { open: false } }));
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <RefundChatPanel
        isPage={false}
        isOpen={isOpen}
        onClose={onClose}
        initialOrderId={initialOrderId}
        fallbackOrders={fallbackOrders}
        fallbackReturns={fallbackReturns}
        onUpdated={onUpdated}
      />
    </div>
  );
}
