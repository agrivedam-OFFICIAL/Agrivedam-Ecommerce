"use client";

import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import {
  X,
  MessageSquare,
  Send,
  Upload,
  RefreshCw,
  Lock,
  CheckCircle2,
  XCircle,
  Clock,
  Image as ImageIcon
} from 'lucide-react';

export default function CustomerRefundChatModal({
  isOpen,
  onClose,
  initialOrderId = '',
  fallbackOrders = [],
  fallbackReturns = [],
  onUpdated,
}) {
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [pendingMedia, setPendingMedia] = useState({ url: '', type: '' });
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const messagesEndRef = useRef(null);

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
    if (!isOpen) return;
    setFeedback({ text: '', type: '' });
    setMessageText('');
    setPendingMedia({ url: '', type: '' });
    loadChats(false);
  }, [isOpen, initialOrderId]);

  useEffect(() => {
    if (!feedback.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 4500);
    return () => clearTimeout(t);
  }, [feedback]);

  const activeOrder = orders.find((o) => String(o.orderId) === String(selectedOrderId)) || orders[0] || null;

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, activeOrder?.orderId, activeOrder?.messages?.length]);

  if (!isOpen) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#dfcbba] my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#01422e] text-white flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif font-bold text-lg text-agri-gold flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              <span>Chat for Refund</span>
            </h3>
            <p className="text-[11px] text-white/80 mt-0.5">
              Select a Cancelled / Refund Order ID to chat directly with Agrivedam Support &amp; share product photos
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => loadChats(true)}
              disabled={loading}
              title="Refresh Chat"
              className="p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Order Selector Dropdown (Supports Multiple Simultaneous Refund Chats) */}
        <div className="p-4 bg-[#f5efe6] border-b border-[#dfcbba] text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="font-bold text-[#01422e] whitespace-nowrap">
              Select Cancelled Order ID ({orders.length}):
            </label>
            <select
              value={activeOrder?.orderId || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              disabled={orders.length === 0}
              className="flex-1 px-3 py-2 rounded-xl border border-[#dfcbba] bg-white font-semibold text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#01422e] cursor-pointer"
            >
              {orders.length === 0 ? (
                <option value="">No cancelled / refund-requested orders found</option>
              ) : (
                orders.map((ord) => {
                  const statusLabel =
                    ord.refundStatus === 'Refunded'
                      ? 'REFUND: REFUNDED'
                      : ord.refundStatus === 'Approved' || ord.chatStatus === 'approved'
                      ? 'REFUND: APPROVED'
                      : ord.refundStatus === 'Rejected' || ord.chatStatus === 'rejected'
                      ? 'REFUND: REJECTED'
                      : 'REFUND: REQUESTED';
                  return (
                    <option key={ord.orderId} value={ord.orderId}>
                      #{ord.orderNumber} — {ord.productSummary} (₹{ord.totalAmount}) [{statusLabel}] {ord.messages?.length ? `• ${ord.messages.length} msgs` : ''}
                    </option>
                  );
                })
              )}
            </select>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#fcfbf9] min-h-[260px]">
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
        <div className="p-3.5 sm:p-4 bg-white border-t border-[#dfcbba]">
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

              <div className="flex items-center gap-2">
                <label className={`p-2.5 rounded-xl bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] cursor-pointer transition flex items-center gap-1 text-xs font-bold shrink-0 ${uploading ? 'opacity-50 pointer-events-none' : ''}`} title="Share Product Photo / Video">
                  <Upload className="w-4 h-4" />
                  <span className="hidden sm:inline">{uploading ? 'Uploading...' : 'Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    onChange={handleUploadMedia}
                    disabled={!activeOrder || uploading}
                    className="hidden"
                  />
                </label>

                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  disabled={!activeOrder || sending}
                  placeholder="Write your refund reason or message..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#dfcbba] text-xs bg-[#fcfbf9] focus:outline-none focus:ring-1 focus:ring-[#01422e]"
                />

                <button
                  type="submit"
                  disabled={!activeOrder || sending || uploading}
                  className="px-4 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Sending...' : 'Send'}</span>
                </button>
              </div>
              <p className="text-[10px] text-amber-800 font-medium">
                <strong>Note:</strong> Photo: JPG / PNG / WebP (max 5 MB) • Video: MP4 / WebM (max 60 MB).
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
