"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import {
  MessageSquare,
  Star,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Pin,
  Eye,
  EyeOff,
  RefreshCw,
  Save,
  Sparkles,
  Sliders,
  Video,
  Upload,
  Plus,
  Play,
  X,
  Check
} from 'lucide-react';

export default function AdminFeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Settings
  const [settings, setSettings] = useState({
    feedbackSectionVisible: true,
    feedbackMode: 'auto'
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ text: '', type: '' });

  // Video Feedback Modal State
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [submittingVideo, setSubmittingVideo] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoForm, setVideoForm] = useState({
    userName: '',
    customerCity: 'Jaipur, Rajasthan',
    productName: 'A2 Gir Cow Bilona Ghee',
    rating: 5,
    comment: '',
    videoUrl: '',
    showOnHome: true
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [fRes, oRes] = await Promise.all([
        api.getFeedback(),
        api.getOfferSettings()
      ]);

      if (fRes.success && Array.isArray(fRes.feedback)) {
        setFeedbackList(fRes.feedback);
      }
      if (oRes.success && oRes.settings) {
        setSettings({
          feedbackSectionVisible: oRes.settings.feedbackSectionVisible !== false,
          feedbackMode: oRes.settings.feedbackMode || 'auto'
        });
      }
    } catch (err) {
      console.error('Error fetching admin feedback:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      setStatusMsg({ text: '', type: '' });
      const res = await api.updateOfferSettings({
        feedbackSectionVisible: settings.feedbackSectionVisible,
        feedbackMode: settings.feedbackMode
      });
      if (res.success) {
        setStatusMsg({ text: 'Customer feedback showcase settings updated!', type: 'success' });
      } else {
        setStatusMsg({ text: res.message || 'Failed to update settings', type: 'error' });
      }
    } catch (err) {
      setStatusMsg({ text: 'Error updating feedback settings', type: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTogglePin = async (item) => {
    try {
      const res = await api.updateFeedback(item._id, { isPinned: !item.isPinned });
      if (res.success) {
        setFeedbackList(prev =>
          prev.map(f => (f._id === item._id ? { ...f, isPinned: !item.isPinned } : f))
        );
        setStatusMsg({
          text: !item.isPinned ? `Pinned review from ${item.userName}!` : `Unpinned review from ${item.userName}.`,
          type: 'success'
        });
      }
    } catch (err) {
      console.error('Error toggling pin:', err);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const nextStatus = item.status === 'approved' ? 'hidden' : 'approved';
      const res = await api.updateFeedback(item._id, { status: nextStatus });
      if (res.success) {
        setFeedbackList(prev =>
          prev.map(f => (f._id === item._id ? { ...f, status: nextStatus } : f))
        );
        setStatusMsg({
          text: `Review status changed to ${nextStatus}`,
          type: 'success'
        });
      }
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete review from ${name}?`)) return;
    try {
      const res = await api.deleteFeedback(id);
      if (res.success) {
        setFeedbackList(prev => prev.filter(f => f._id !== id));
        setStatusMsg({ text: 'Review deleted successfully', type: 'success' });
      }
    } catch (err) {
      console.error('Error deleting feedback:', err);
    }
  };

  const handleUploadVideoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingVideo(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setVideoForm(prev => ({ ...prev, videoUrl: res.url }));
        setStatusMsg({ text: 'Customer review video uploaded successfully!', type: 'success' });
      } else {
        setStatusMsg({ text: res.message || 'Video upload failed', type: 'error' });
      }
    } catch (err) {
      console.error('Video upload error:', err);
      setStatusMsg({ text: 'Failed to upload video file', type: 'error' });
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleSaveVideoReview = async (e) => {
    e.preventDefault();
    if (!videoForm.userName.trim()) {
      alert('Please enter customer name');
      return;
    }
    if (!videoForm.videoUrl.trim()) {
      alert('Please upload or enter a video URL');
      return;
    }
    if (!videoForm.comment.trim()) {
      alert('Please enter review comment/quote');
      return;
    }

    try {
      setSubmittingVideo(true);
      const res = await api.createVideoFeedback(videoForm);
      if (res.success) {
        setStatusMsg({ text: 'Customer video review published successfully!', type: 'success' });
        setIsVideoModalOpen(false);
        setVideoForm({
          userName: '',
          customerCity: 'Jaipur, Rajasthan',
          productName: 'A2 Gir Cow Bilona Ghee',
          rating: 5,
          comment: '',
          videoUrl: '',
          showOnHome: true
        });
        loadData();
      } else {
        setStatusMsg({ text: res.message || 'Failed to save video review', type: 'error' });
      }
    } catch (err) {
      console.error('Error saving video review:', err);
      setStatusMsg({ text: 'Server error saving video review', type: 'error' });
    } finally {
      setSubmittingVideo(false);
    }
  };

  const handleToggleShowOnHome = async (item) => {
    try {
      const nextVal = !item.showOnHome;
      const res = await api.updateFeedback(item._id, { showOnHome: nextVal });
      if (res.success) {
        setFeedbackList(prev => prev.map(f => f._id === item._id ? { ...f, showOnHome: nextVal } : f));
        setStatusMsg({
          text: nextVal ? `"${item.userName}" video will now display on Homepage!` : `"${item.userName}" video hidden from Homepage.`,
          type: 'success'
        });
      }
    } catch (err) {
      console.error('Error updating home visibility:', err);
    }
  };

  const videoReviews = feedbackList.filter(f => f.isVideoReview || f.videoUrl);
  const textReviews = feedbackList.filter(f => !f.isVideoReview && !f.videoUrl);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div>
          <span className="text-[10px] font-bold text-agri-gold-dark uppercase tracking-wider bg-agri-cream/60 px-2.5 py-0.5 rounded-full inline-block">
            Voice of Customers
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 mt-2">
            Customer Feedback &amp; Video Reviews
          </h1>
          <p className="text-xs text-gray-600 mt-1">
            Manage text &amp; video reviews submitted by customers. Feature authentic customer video reviews directly on your home page below the Bestsellers section.
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#dfcbba] hover:bg-[#f5efe6] text-xs font-bold text-[#01422e] rounded-xl shadow-2xs transition self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Reviews</span>
        </button>
      </div>

      {statusMsg.text && (
        <div
          className={`p-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* SECTION 1: CUSTOMER VIDEO REVIEWS (HOME PAGE REELS) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-agri-gold-dark bg-agri-cream/60 px-2.5 py-0.5 rounded-full inline-block">
              Home Page Reels &amp; Video Stories
            </span>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e] mt-1 flex items-center gap-2">
              <Video className="w-5 h-5 text-agri-gold-dark" />
              Customer Video Reviews ({videoReviews.length})
            </h2>
            <p className="text-xs text-gray-500">
              Upload customer video reviews. You decide exactly which videos appear on the homepage below the Bestseller section.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsVideoModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-agri-gold" />
            <span>Upload Customer Video</span>
          </button>
        </div>

        {videoReviews.length === 0 ? (
          <div className="py-8 text-center bg-[#fcfbf9] rounded-2xl border border-dashed border-[#dfcbba] space-y-2">
            <Video className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="text-xs font-bold text-gray-600">No customer video reviews added yet.</p>
            <p className="text-[11px] text-gray-400">Click &quot;Upload Customer Video&quot; above to feature genuine customer video reviews on your home page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {videoReviews.map((v) => (
              <div
                key={v._id}
                className={`bg-[#fcfbf9] rounded-2xl border overflow-hidden flex flex-col justify-between transition shadow-xs ${
                  v.showOnHome ? 'border-[#01422e] ring-2 ring-[#01422e]/10' : 'border-[#dfcbba] opacity-80'
                }`}
              >
                {/* Video Player */}
                <div className="relative aspect-[9/16] max-h-[300px] w-full bg-black/10 overflow-hidden">
                  <video
                    src={v.videoUrl}
                    controls
                    className="w-full h-full object-cover"
                    poster="/logo.png"
                  />
                  {v.showOnHome && (
                    <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#01422e] text-agri-gold uppercase tracking-wider shadow-xs">
                      Featured on Home
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-gray-900">{v.userName}</h4>
                      <div className="flex items-center text-amber-500">
                        {[...Array(v.rating || 5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>
                    {v.customerCity && (
                      <p className="text-[10px] text-gray-500 font-medium">{v.customerCity}</p>
                    )}
                    <p className="text-[10px] text-[#01422e] font-semibold">{v.productName}</p>
                    <p className="text-[11px] text-gray-700 italic line-clamp-2">&quot;{v.comment}&quot;</p>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-gray-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleShowOnHome(v)}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                        v.showOnHome
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {v.showOnHome ? <Check className="w-3 h-3" /> : null}
                      <span>{v.showOnHome ? 'On Home' : 'Show on Home'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(v._id, v.userName)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                      title="Delete video review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: SHOWCASE SETTINGS */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-agri-gold-dark" />
              Customer Reviews Display Settings
            </h2>
            <p className="text-xs text-gray-500">
              Decide whether to show the customer feedback section on Home page and how reviews are picked.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-900 block">Feedback Section Visibility</span>
                <span className="text-[11px] text-gray-500">Show or hide the customer feedback block across the site</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.feedbackSectionVisible}
                  onChange={(e) => setSettings({ ...settings, feedbackSectionVisible: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#01422e]"></div>
              </label>
            </div>

            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
              <label className="block text-xs font-bold text-gray-900 mb-2">
                Display Strategy Mode
              </label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer">
                  <input
                    type="radio"
                    name="mode"
                    value="auto"
                    checked={settings.feedbackMode === 'auto'}
                    onChange={() => setSettings({ ...settings, feedbackMode: 'auto' })}
                    className="accent-[#01422e]"
                  />
                  <span>
                    <strong>Auto (Latest 3)</strong>: New reviews push older ones out automatically
                  </span>
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer">
                  <input
                    type="radio"
                    name="mode"
                    value="fixed"
                    checked={settings.feedbackMode === 'fixed'}
                    onChange={() => setSettings({ ...settings, feedbackMode: 'fixed' })}
                    className="accent-[#01422e]"
                  />
                  <span>
                    <strong>Fixed (Pinned)</strong>: Keep 3 pinned reviews static
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Save Showcase Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 3: TEXT REVIEWS LIST */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              All Customer Reviews ({textReviews.length})
            </h2>
            <p className="text-xs text-gray-500">
              Only approved reviews show up on the website. Pin up to 3 reviews if Fixed mode is selected.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">Loading customer reviews...</div>
        ) : textReviews.length === 0 ? (
          <div className="py-12 text-center max-w-sm mx-auto">
            <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-xs text-gray-500">No reviews submitted by customers yet. They will appear here once submitted from My Orders.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {textReviews.map((item) => (
              <div
                key={item._id}
                className={`p-4 sm:p-5 rounded-2xl border transition flex flex-col sm:flex-row items-start justify-between gap-4 ${
                  item.isPinned
                    ? 'border-agri-gold bg-amber-50/30'
                    : item.status === 'hidden'
                    ? 'border-gray-200 bg-gray-50 opacity-70'
                    : 'border-[#dfcbba] bg-[#fcfbf9]'
                }`}
              >
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-gray-900">{item.userName}</span>
                    <span className="text-[11px] text-gray-500 font-mono">({item.userEmail})</span>
                    
                    {/* Star Rating */}
                    <div className="flex items-center gap-0.5 text-amber-500 ml-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${i < item.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                        />
                      ))}
                      <span className="text-xs font-bold text-gray-700 ml-1">({item.rating}/5)</span>
                    </div>

                    {item.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-agri-gold text-[#01422e]">
                        <Pin className="w-3 h-3" />
                        Pinned for Fixed Display
                      </span>
                    )}

                    {item.status === 'hidden' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        Hidden
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-gray-600 font-medium">
                    Product: <strong className="text-[#01422e]">{item.productName}</strong>
                    {item.orderNumber && <span className="ml-2 font-mono text-gray-500">• Order #{item.orderNumber}</span>}
                  </div>

                  <p className="text-xs text-gray-700 leading-relaxed italic bg-white p-3 rounded-xl border border-gray-100">
                    &quot;{item.comment}&quot;
                  </p>

                  <p className="text-[10px] text-gray-400">
                    Submitted on {new Date(item.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex sm:flex-col items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleTogglePin(item)}
                    className={`p-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      item.isPinned
                        ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                        : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                    title={item.isPinned ? 'Unpin' : 'Pin for Fixed Mode'}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>{item.isPinned ? 'Unpin' : 'Pin'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(item)}
                    className={`p-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      item.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    title="Toggle public visibility"
                  >
                    {item.status === 'approved' ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item._id, item.userName)}
                    className="p-2 text-gray-400 hover:text-red-600 rounded-xl hover:bg-red-50 border border-transparent hover:border-red-100 transition cursor-pointer"
                    title="Delete review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Video Review Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 !mt-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#01422e] flex items-center gap-2">
                <Video className="w-5 h-5 text-agri-gold-dark" />
                Upload Customer Video Review
              </h3>
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVideoReview} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={videoForm.userName}
                    onChange={(e) => setVideoForm({ ...videoForm, userName: e.target.value })}
                    placeholder="e.g. Pooja Sharma"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Customer City / State
                  </label>
                  <input
                    type="text"
                    value={videoForm.customerCity}
                    onChange={(e) => setVideoForm({ ...videoForm, customerCity: e.target.value })}
                    placeholder="e.g. Jaipur, Rajasthan"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Product Reviewed
                  </label>
                  <input
                    type="text"
                    value={videoForm.productName}
                    onChange={(e) => setVideoForm({ ...videoForm, productName: e.target.value })}
                    placeholder="e.g. A2 Gir Cow Bilona Ghee"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Rating (Stars)
                  </label>
                  <select
                    value={videoForm.rating}
                    onChange={(e) => setVideoForm({ ...videoForm, rating: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer"
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ (5 Stars)</option>
                    <option value={4}>⭐⭐⭐⭐ (4 Stars)</option>
                    <option value={3}>⭐⭐⭐ (3 Stars)</option>
                  </select>
                </div>
              </div>

              {/* Video Upload Field */}
              <div className="bg-agri-cream/20 p-3 rounded-2xl border border-agri-cream-dark space-y-2">
                <label className="text-xs font-bold text-[#01422e] flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-agri-gold-dark" />
                  Review Video (MP4 / WebM / MOV) <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={videoForm.videoUrl}
                    onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                    placeholder="Enter video URL or upload a file..."
                    className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono"
                    required
                  />
                  <label className="px-3 py-2 bg-white border border-gray-200 hover:border-agri-green rounded-xl text-gray-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition">
                    <Upload className={`w-3.5 h-3.5 ${uploadingVideo ? 'animate-bounce text-agri-green' : ''}`} />
                    <span>{uploadingVideo ? 'Uploading...' : 'Upload Video'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={handleUploadVideoFile}
                      className="hidden"
                      disabled={uploadingVideo}
                    />
                  </label>
                </div>

                {videoForm.videoUrl && (
                  <div className="relative aspect-video max-h-36 rounded-xl overflow-hidden bg-black/10 border border-gray-200 mt-2">
                    <video src={videoForm.videoUrl} controls className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Customer Feedback Quote <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={videoForm.comment}
                  onChange={(e) => setVideoForm({ ...videoForm, comment: e.target.value })}
                  placeholder="e.g. Traditional danedar ghee texture, loved by my whole family. 100% authentic!"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl leading-relaxed text-xs"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="showOnHomeCheck"
                  checked={videoForm.showOnHome}
                  onChange={(e) => setVideoForm({ ...videoForm, showOnHome: e.target.checked })}
                  className="w-4 h-4 rounded text-[#01422e] accent-[#01422e] cursor-pointer"
                />
                <label htmlFor="showOnHomeCheck" className="text-xs font-bold text-gray-800 cursor-pointer">
                  Feature this Video Review on Home Page (under Bestsellers)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsVideoModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVideo || uploadingVideo}
                  className="px-5 py-2 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submittingVideo && <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />}
                  <span>Publish Video Review</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
