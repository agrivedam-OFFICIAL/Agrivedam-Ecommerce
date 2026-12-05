"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../../lib/api';
import {
  Star,
  ShieldCheck,
  MessageSquare,
  Eye,
  CheckCircle2,
  Flag,
  XCircle,
  Reply,
  RefreshCw,
  X,
  AlertCircle,
} from 'lucide-react';

const STATUS_BADGE = {
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  flagged: 'bg-orange-100 text-orange-800 border-orange-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  hidden: 'bg-gray-100 text-gray-700 border-gray-200',
};

export default function ProductReviewsTab({ productId, productName }) {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    averageRating: 0,
    ratingCount: 0,
    writtenReviewCount: 0,
    verifiedCount: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [loading, setLoading] = useState(false);

  // Filters: Rating / Status / Date / Verified purchase
  const [ratingFilter, setRatingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Action Modals
  const [viewingReview, setViewingReview] = useState(null);
  const [replyingReview, setReplyingReview] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [moderatingReview, setModeratingReview] = useState(null); // { item, targetStatus }
  const [moderationReason, setModerationReason] = useState('');
  const [busyId, setBusyId] = useState('');
  const [banner, setBanner] = useState({ text: '', type: '' });

  const loadReviews = useCallback(async () => {
    if (!productId) return;
    try {
      setLoading(true);
      const res = await api.getFeedback({
        productId,
        rating: ratingFilter,
        status: statusFilter,
        verified: verifiedFilter,
        dateFrom,
        dateTo,
      });
      if (res && res.success) {
        setReviews((res.feedback || []).filter((f) => !f.isVideoReview));
        if (res.summary) setSummary(res.summary);
      }
    } catch (e) {
      console.error('Error loading product reviews:', e);
    } finally {
      setLoading(false);
    }
  }, [productId, ratingFilter, statusFilter, verifiedFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleApprove = async (item) => {
    setBusyId(item._id);
    setBanner({ text: '', type: '' });
    try {
      const res = await api.updateFeedback(item._id, {
        status: 'approved',
        moderationReason: 'Approved by moderator',
      });
      if (res?.success) {
        setBanner({ text: `Review by ${item.userName} approved and published.`, type: 'success' });
        await loadReviews();
      } else {
        setBanner({ text: res?.message || 'Failed to approve review.', type: 'error' });
      }
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmModeration = async (e) => {
    e.preventDefault();
    if (!moderatingReview) return;
    if (!moderationReason.trim()) {
      setBanner({ text: 'Please enter a moderation reason before flagging or rejecting.', type: 'error' });
      return;
    }
    const { item, targetStatus } = moderatingReview;
    setBusyId(item._id);
    try {
      const res = await api.updateFeedback(item._id, {
        status: targetStatus,
        moderationReason: moderationReason.trim(),
      });
      if (res?.success) {
        setBanner({ text: `Review marked as "${targetStatus}" with recorded reason.`, type: 'success' });
        setModeratingReview(null);
        setModerationReason('');
        await loadReviews();
      } else {
        setBanner({ text: res?.message || 'Moderation failed.', type: 'error' });
      }
    } finally {
      setBusyId('');
    }
  };

  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!replyingReview || !replyText.trim()) return;
    setBusyId(replyingReview._id);
    try {
      const res = await api.updateFeedback(replyingReview._id, { adminReply: replyText.trim() });
      if (res?.success) {
        setBanner({ text: `Official reply posted to ${replyingReview.userName}'s review.`, type: 'success' });
        setReplyingReview(null);
        setReplyText('');
        await loadReviews();
      } else {
        setBanner({ text: res?.message || 'Reply failed.', type: 'error' });
      }
    } finally {
      setBusyId('');
    }
  };

  if (!productId) {
    return (
      <div className="p-8 text-center bg-[#fcfaf7] rounded-2xl border border-[#dfcbba] space-y-2 animate-fade-in">
        <MessageSquare className="w-8 h-8 text-gray-400 mx-auto" />
        <h4 className="font-serif font-bold text-base text-[#01422e]">Ratings &amp; Reviews</h4>
        <p className="text-xs text-gray-600 max-w-md mx-auto">
          Save this product as a Draft or Publish it first to view and moderate genuine customer ratings and reviews linked to it. Staff cannot fabricate or edit customer ratings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {banner.text && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
            banner.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner({ text: '', type: '' })} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Rating Summary Card (PDF Page 4 Sample Admin View) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#f5efe6]/70 border border-[#dfcbba] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-agri-gold-dark block">
              RATINGS &amp; REVIEWS • {productName || 'Product'}
            </span>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-base sm:text-xl font-serif font-bold text-[#01422e]">
              <span className="flex items-center gap-1">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                {summary.averageRating > 0 ? summary.averageRating.toFixed(1) : '0.0'} / 5
              </span>
              <span className="text-gray-300">|</span>
              <span>{summary.ratingCount} {summary.ratingCount === 1 ? 'rating' : 'ratings'}</span>
              <span className="text-gray-300">|</span>
              <span>{summary.writtenReviewCount} written {summary.writtenReviewCount === 1 ? 'review' : 'reviews'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {summary.verifiedCount} Verified Purchases
            </span>
            <button
              type="button"
              onClick={loadReviews}
              className="p-2 rounded-xl bg-white border border-[#dfcbba] hover:bg-gray-50 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#01422e] ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 5-1 Star Distribution */}
        <div className="grid grid-cols-5 gap-2 pt-1">
          {[5, 4, 3, 2, 1].map((s) => {
            const count = summary.distribution?.[s] || 0;
            const pct = summary.ratingCount > 0 ? Math.round((count / summary.ratingCount) * 100) : 0;
            return (
              <div key={s} className="bg-white rounded-xl p-2 border border-gray-200 text-center">
                <div className="text-[10px] font-bold text-gray-700">{s}★ ({count})</div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[10px] text-gray-500 italic">
          Ratings are calculated strictly from genuine published customer feedback. Staff cannot fabricate or modify customer ratings.
        </p>
      </div>

      {/* Filters Bar: Rating / Status / Date / Verified purchase */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs">
        <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-white font-semibold">
          <option value="all">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-white font-semibold">
          <option value="all">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="flagged">Flagged</option>
          <option value="rejected">Rejected</option>
          <option value="hidden">Hidden</option>
        </select>

        <select value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-white font-semibold">
          <option value="all">All Purchases</option>
          <option value="verified">Verified Purchase Only</option>
          <option value="unverified">Unverified Only</option>
        </select>

        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-white text-[11px]" title="From Date" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-gray-300 bg-white text-[11px]" title="To Date" />
      </div>

      {/* Reviews List */}
      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
        {loading ? (
          <div className="py-10 text-center text-xs text-gray-500">Loading product reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="py-10 text-center text-xs text-gray-500 bg-white rounded-2xl border border-gray-200">
            No customer reviews match the selected filters for this product yet.
          </div>
        ) : (
          reviews.map((item) => (
            <div key={item._id} className="p-3.5 rounded-2xl bg-white border border-gray-200 space-y-2 text-xs shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-gray-900">{item.userName}</span>
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < item.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                    ))}
                  </div>
                  {item.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" />
                      Verified Purchase
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${STATUS_BADGE[item.status] || STATUS_BADGE.approved}`}>
                    {item.status || 'approved'}
                  </span>
                </div>
                <span className="text-[10px] text-gray-400">
                  {new Date(item.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                </span>
              </div>

              {item.comment ? (
                <p className="text-gray-700 leading-relaxed italic">&quot;{item.comment}&quot;</p>
              ) : (
                <p className="text-gray-400 italic text-[11px]">(Star rating only — no written comment)</p>
              )}

              {Array.isArray(item.media) && item.media.length > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  {item.media.map((m, idx) => (
                    <div key={idx} className="w-12 h-12 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                      {m.type === 'video' ? (
                        <video src={m.url} className="w-full h-full object-cover" />
                      ) : (
                        <img src={m.url} alt="Review attachment" className="w-full h-full object-cover" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {item.adminReply?.text && (
                <div className="p-2.5 rounded-xl bg-[#f5efe6] border border-[#dfcbba] text-[11px] text-[#01422e]">
                  <strong>Agrivedam Reply ({item.adminReply.repliedBy || 'Team'}):</strong> {item.adminReply.text}
                </div>
              )}

              {item.moderationReason && ['flagged', 'rejected', 'hidden'].includes(item.status) && (
                <div className="text-[10px] text-rose-700 font-semibold">
                  Moderation Reason: {item.moderationReason}
                </div>
              )}

              {/* Review Actions: View | Reply | Approve | Flag / Reject with reason */}
              <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewingReview(item)}
                  className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  <span>View</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReplyingReview(item);
                    setReplyText(item.adminReply?.text || '');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <Reply className="w-3 h-3" />
                  <span>Reply</span>
                </button>
                {item.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={busyId === item._id}
                    onClick={() => handleApprove(item)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Approve</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === item._id}
                  onClick={() => {
                    setModeratingReview({ item, targetStatus: 'flagged' });
                    setModerationReason(item.moderationReason || '');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <Flag className="w-3 h-3" />
                  <span>Flag</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === item._id}
                  onClick={() => {
                    setModeratingReview({ item, targetStatus: 'rejected' });
                    setModerationReason(item.moderationReason || '');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3 h-3" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* View Review Modal */}
      {viewingReview && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#dfcbba] space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-serif font-bold text-sm text-[#01422e]">Review Details</h4>
              <button type="button" onClick={() => setViewingReview(null)} className="cursor-pointer text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <div><strong>Customer:</strong> {viewingReview.userName} ({viewingReview.userEmail})</div>
              <div><strong>Rating:</strong> {viewingReview.rating} / 5 Stars</div>
              <div><strong>Verified Purchase:</strong> {viewingReview.isVerifiedPurchase ? `Yes (Order #${viewingReview.orderNumber || viewingReview.orderId})` : 'No'}</div>
              <div><strong>Status:</strong> {viewingReview.status}</div>
              {viewingReview.moderationReason && <div><strong>Moderation Reason:</strong> {viewingReview.moderationReason}</div>}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 italic">
                {viewingReview.comment || 'No written review text provided.'}
              </div>
              {Array.isArray(viewingReview.media) && viewingReview.media.length > 0 && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {viewingReview.media.map((m, idx) => (
                    <div key={idx} className="rounded-xl overflow-hidden border border-gray-200 bg-black/5">
                      {m.type === 'video' ? (
                        <video src={m.url} controls className="w-full max-h-36 object-cover" />
                      ) : (
                        <img src={m.url} alt="Review media" className="w-full max-h-36 object-cover" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reply Modal */}
      {replyingReview && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form onSubmit={handleSaveReply} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#dfcbba] space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-serif font-bold text-sm text-[#01422e]">Reply to {replyingReview.userName}</h4>
              <button type="button" onClick={() => setReplyingReview(null)} className="cursor-pointer text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write official Agrivedam response visible on storefront..."
              className="w-full p-3 rounded-xl border border-gray-300"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReplyingReview(null)} className="px-3.5 py-1.5 rounded-xl border border-gray-300 font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={busyId === replyingReview._id} className="px-4 py-1.5 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer">
                Post Reply
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Flag / Reject With Reason Modal */}
      {moderatingReview && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form onSubmit={handleConfirmModeration} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#dfcbba] space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h4 className="font-serif font-bold text-sm text-rose-800 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>{moderatingReview.targetStatus === 'flagged' ? 'Flag Review' : 'Reject Review'} (Reason Required)</span>
              </h4>
              <button type="button" onClick={() => setModeratingReview(null)} className="cursor-pointer text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-gray-600">
              Heads will be notified of this moderation action and reason will be recorded in the audit log.
            </p>
            <textarea
              rows={3}
              value={moderationReason}
              onChange={(e) => setModerationReason(e.target.value)}
              placeholder="Enter moderation reason (e.g. Spam, abusive language, unrelated content)..."
              className="w-full p-3 rounded-xl border border-gray-300"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModeratingReview(null)} className="px-3.5 py-1.5 rounded-xl border border-gray-300 font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={busyId === moderatingReview.item._id} className="px-4 py-1.5 rounded-xl bg-rose-700 text-white font-bold cursor-pointer">
                Confirm {moderatingReview.targetStatus === 'flagged' ? 'Flag' : 'Reject'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
