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
  Sliders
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
    setSavingSettings(true);
    setStatusMsg({ text: '', type: '' });
    try {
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
          prev.map(f => (f._id === item._id ? { ...f, isPinned: !f.isPinned } : f))
        );
      }
    } catch (err) {
      console.error('Error toggling pin:', err);
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'approved' ? 'hidden' : 'approved';
    try {
      const res = await api.updateFeedback(item._id, { status: nextStatus });
      if (res.success) {
        setFeedbackList(prev =>
          prev.map(f => (f._id === item._id ? { ...f, status: nextStatus } : f))
        );
      }
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete this feedback from ${name}?`)) return;
    try {
      const res = await api.deleteFeedback(id);
      if (res.success) {
        setFeedbackList(prev => prev.filter(f => f._id !== id));
      }
    } catch (err) {
      console.error('Error deleting feedback:', err);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-[#dfcbba] gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 py-0.5 rounded-full border border-agri-gold/30">
            <MessageSquare className="w-3.5 h-3.5 text-agri-gold-dark" />
            <span>Customer Reviews & Testimonials</span>
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 mt-2">
            Customer Feedback Management
          </h1>
          <p className="text-xs text-gray-600 mt-1">
            Manage feedback submitted by customers after placing orders. Control whether the section is visible on Home page, or fix specific reviews.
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

      {/* SECTION 1: VISIBILITY & MODE CONTROLLER */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-gray-100">
          <Sliders className="w-5 h-5 text-agri-gold-dark" />
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              Home Page Feedback Showcase Controls
            </h2>
            <p className="text-xs text-gray-500">
              Decide whether to show the customer feedback section on Home page and how reviews are picked.
            </p>
          </div>
        </div>

        {statusMsg.text && (
          <div
            className={`p-3.5 mb-5 rounded-xl flex items-center gap-2 text-xs font-semibold ${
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

        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Visibility Toggle */}
            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="block text-xs font-bold text-gray-900">
                    Display Feedback on Home Page
                  </span>
                  <span className="text-[11px] text-gray-500 block mt-0.5">
                    Shows below Curated Selection (Only For You) section
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.feedbackSectionVisible}
                  onChange={(e) => setSettings({ ...settings, feedbackSectionVisible: e.target.checked })}
                  className="w-5 h-5 accent-[#01422e] rounded cursor-pointer"
                />
              </label>
            </div>

            {/* Mode: Auto vs Fixed */}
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

      {/* SECTION 2: REVIEWS LIST */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#dfcbba] shadow-xs">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
          <div>
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              All Customer Reviews ({feedbackList.length})
            </h2>
            <p className="text-xs text-gray-500">
              Only approved reviews show up on the website. Pin up to 3 reviews if Fixed mode is selected.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">Loading customer reviews...</div>
        ) : feedbackList.length === 0 ? (
          <div className="py-12 text-center max-w-sm mx-auto">
            <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-xs text-gray-500">No reviews submitted by customers yet. They will appear here once submitted from My Orders.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedbackList.map((item) => (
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
                    "{item.comment}"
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
    </div>
  );
}
