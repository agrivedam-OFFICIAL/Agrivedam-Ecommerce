"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  HelpCircle,
  Phone,
  Mail,
  MapPin,
  Share2,
  Save,
  Plus,
  Trash2,
  RefreshCw,
  MessageSquare,
  Globe,
  Clock
} from 'lucide-react';

const DEFAULT_SETTINGS = {
  supportTitle: 'Help & Support',
  supportSubtitle: 'Reach our dedicated customer care desk anytime',
  supportPhone: '+91 98765 43210',
  supportEmail: 'care.agrivedam@gmail.com',
  supportWhatsapp: '919876543210',
  supportHours: 'Mon - Sat: 9:00 AM - 7:00 PM IST',
  supportFaqs: [
    {
      q: 'How does the Agrivedam Wallet work?',
      a: 'Store credits from refunds and welcome rewards are stored in your Agrivedam Wallet. They can be applied during checkout to reduce your total payable amount.'
    },
    {
      q: 'What is your cancellation and refund policy?',
      a: 'You can cancel any unfulfilled order directly from the My Orders tab. You can choose instant refund to your Agrivedam Wallet or original payment method.'
    },
    {
      q: 'How are your products tested and certified?',
      a: 'Every batch of A2 Bilona Ghee and Chakki Fresh Atta is certified for purity, zero adulteration, and traditional wood-fired processing below 35°C.'
    }
  ],
  footerAddress: 'Agrivedam Natural Organic Farmhouse, Jaipur, Rajasthan - 302001',
  footerPhoneText: '+91 9610058300 / WhatsApp Support',
  footerEmail: 'care.agrivedam@gmail.com',
  socialFacebookUrl: 'https://www.facebook.com/share/1FGGtqfbeE/',
  socialInstagramUrl: 'https://www.instagram.com/agrivedam_organic?rpxt=MWVqcXVxZzFjbzI1cw==',
  socialWhatsappUrl: 'https://wa.me/919610058300',
  footerDescription: 'Rooted in timeless Vedic traditions, Agrivedam brings pure, unprocessed, and ethically sourced organic staples directly from our gaushalas and natural farms to your family table.',
  footerCopyright: '© 2027 Agrivedam. All rights reserved. Pure Organic Living.',
};

export default function AdminSupportAndFooterPage() {
  const { isHead, loading: authLoading, canAccessModule, canPerformAction } = useAuth();
  const canView = isHead || canAccessModule('content');
  const canEdit = isHead || canPerformAction('content', 'edit');

  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState({ text: '', type: '' });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await api.getOfferSettings();
      if (res?.success && res.settings) {
        const s = res.settings;
        setForm({
          supportTitle: s.supportTitle || DEFAULT_SETTINGS.supportTitle,
          supportSubtitle: s.supportSubtitle || DEFAULT_SETTINGS.supportSubtitle,
          supportPhone: s.supportPhone || DEFAULT_SETTINGS.supportPhone,
          supportEmail: s.supportEmail || DEFAULT_SETTINGS.supportEmail,
          supportWhatsapp: s.supportWhatsapp || DEFAULT_SETTINGS.supportWhatsapp,
          supportHours: s.supportHours || DEFAULT_SETTINGS.supportHours,
          supportFaqs: Array.isArray(s.supportFaqs) && s.supportFaqs.length > 0 ? s.supportFaqs : DEFAULT_SETTINGS.supportFaqs,
          footerAddress: s.footerAddress || DEFAULT_SETTINGS.footerAddress,
          footerPhoneText: s.footerPhoneText || DEFAULT_SETTINGS.footerPhoneText,
          footerEmail: s.footerEmail || DEFAULT_SETTINGS.footerEmail,
          socialFacebookUrl: s.socialFacebookUrl || DEFAULT_SETTINGS.socialFacebookUrl,
          socialInstagramUrl: s.socialInstagramUrl || DEFAULT_SETTINGS.socialInstagramUrl,
          socialWhatsappUrl: s.socialWhatsappUrl || DEFAULT_SETTINGS.socialWhatsappUrl,
          footerDescription: s.footerDescription || DEFAULT_SETTINGS.footerDescription,
          footerCopyright:
            !s.footerCopyright || s.footerCopyright === '© 2026 Agrivedam. All rights reserved. Pure Organic Living.'
              ? DEFAULT_SETTINGS.footerCopyright
              : s.footerCopyright,
        });
      }
    } catch (err) {
      setBanner({ text: 'Failed to load support & footer settings.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!canView) {
      setLoading(false);
      return;
    }
    loadSettings();
  }, [authLoading, canView]);

  const handleFaqChange = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.supportFaqs];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, supportFaqs: next };
    });
  };

  const handleAddFaq = () => {
    setForm((prev) => ({
      ...prev,
      supportFaqs: [...prev.supportFaqs, { q: '', a: '' }],
    }));
  };

  const handleRemoveFaq = (idx) => {
    setForm((prev) => ({
      ...prev,
      supportFaqs: prev.supportFaqs.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!canEdit) {
      setBanner({ text: 'You do not have permission to edit Help & Support or Footer settings.', type: 'error' });
      return;
    }
    setSaving(true);
    setBanner({ text: '', type: '' });
    try {
      const cleanedFaqs = (form.supportFaqs || []).filter((f) => String(f.q || '').trim() || String(f.a || '').trim());
      const res = await api.updateOfferSettings({
        ...form,
        supportFaqs: cleanedFaqs,
      });
      if (res?.success) {
        setBanner({ text: 'Help & Support desk, FAQs, Footer address/contact & social links saved live to database!', type: 'success' });
      } else {
        setBanner({ text: res?.message || 'Failed to save changes.', type: 'error' });
      }
    } catch (err) {
      setBanner({ text: err.message || 'Error saving settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!authLoading && !canView) {
    return (
      <div className="min-h-screen bg-[#FAF8F2]">
        <AdminHeader title="Help, Support & Footer Contact" subtitle="Manage Help & Support page, FAQs, footer contact info & social links" />
        <ModuleAccessDenied moduleName="Help, Support & Footer Contact" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F2] pb-16">
      <AdminHeader
        title="Help, Support & Footer Contact"
        subtitle="Edit Help & Support page, Customer Care FAQs, Footer Address, Contact No., Email & Social Links from one place"
      />

      <form onSubmit={handleSave} className="w-full px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <FeedbackBanner feedback={banner} onClose={() => setBanner({ text: '', type: '' })} />

        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#dfcbba] shadow-2xs">
          <p className="text-xs text-gray-600">
            Changes update both Customer Account <strong>Help &amp; Support</strong>, <strong>Contact Us</strong>, and website <strong>Footer</strong> immediately.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSettings}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-[#dfcbba] text-xs font-bold text-[#01422e] hover:bg-[#f5efe6] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            {canEdit && (
              <button
                type="submit"
                disabled={saving || loading}
                className="px-5 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saving ? 'Saving...' : 'Save & Publish All'}</span>
              </button>
            )}
          </div>
        </div>

        {/* SECTION 1: HELP & SUPPORT PAGE */}
        <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <HelpCircle className="w-5 h-5 text-agri-gold-dark" />
            <div>
              <h2 className="font-serif text-lg font-bold text-[#01422e]">Customer Help &amp; Support Page</h2>
              <p className="text-xs text-gray-500">Controls /profile Help &amp; Support tab and support contact desk</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">Section Title</label>
              <input
                type="text"
                value={form.supportTitle}
                onChange={(e) => setForm({ ...form, supportTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">Subtitle</label>
              <input
                type="text"
                value={form.supportSubtitle}
                onChange={(e) => setForm({ ...form, supportSubtitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-agri-gold-dark" /> Phone Support Number
              </label>
              <input
                type="text"
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-agri-gold-dark" /> Email Helpdesk
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                placeholder="care.agrivedam@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-700" /> WhatsApp Number (Digits with Country Code)
              </label>
              <input
                type="text"
                value={form.supportWhatsapp}
                onChange={(e) => setForm({ ...form, supportWhatsapp: e.target.value })}
                placeholder="919876543210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-agri-gold-dark" /> Support Desk Hours
              </label>
              <input
                type="text"
                value={form.supportHours}
                onChange={(e) => setForm({ ...form, supportHours: e.target.value })}
                placeholder="Mon - Sat: 9:00 AM - 7:00 PM IST"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
          </div>

          {/* FAQs */}
          <div className="pt-4 border-t border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-sm text-[#01422e]">Frequently Asked Questions ({form.supportFaqs.length})</h3>
              <button
                type="button"
                onClick={handleAddFaq}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#f5efe6] hover:bg-[#ece1d1] text-[#01422e] border border-[#dfcbba] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>

            <div className="space-y-3">
              {form.supportFaqs.map((faq, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#01422e]">FAQ #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(idx)}
                      className="text-red-600 hover:underline inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.q}
                    onChange={(e) => handleFaqChange(idx, 'q', e.target.value)}
                    placeholder="Question..."
                    className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) => handleFaqChange(idx, 'a', e.target.value)}
                    placeholder="Answer..."
                    className="w-full px-3 py-2 rounded-xl border border-[#dfcbba] bg-white resize-y"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 2: FOOTER ADDRESS, CONTACT & SOCIAL LINKS */}
        <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <Share2 className="w-5 h-5 text-agri-gold-dark" />
            <div>
              <h2 className="font-serif text-lg font-bold text-[#01422e]">Footer Contact, Address &amp; Social Media Links</h2>
              <p className="text-xs text-gray-500">Directly updates address, contact no., email &amp; Connect With Us links in the website Footer</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-agri-gold-dark" /> Footer Farmhouse / Office Address
              </label>
              <input
                type="text"
                value={form.footerAddress}
                onChange={(e) => setForm({ ...form, footerAddress: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-agri-gold-dark" /> Footer Contact Number Display
              </label>
              <input
                type="text"
                value={form.footerPhoneText}
                onChange={(e) => setForm({ ...form, footerPhoneText: e.target.value })}
                placeholder="+91 9610058300 / WhatsApp Support"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-agri-gold-dark" /> Footer Email Address
              </label>
              <input
                type="email"
                value={form.footerEmail}
                onChange={(e) => setForm({ ...form, footerEmail: e.target.value })}
                placeholder="care.agrivedam@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-blue-600" /> Facebook Page URL
              </label>
              <input
                type="url"
                value={form.socialFacebookUrl}
                onChange={(e) => setForm({ ...form, socialFacebookUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-pink-600" /> Instagram Profile URL
              </label>
              <input
                type="url"
                value={form.socialInstagramUrl}
                onChange={(e) => setForm({ ...form, socialInstagramUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-700" /> WhatsApp Chat URL
              </label>
              <input
                type="url"
                value={form.socialWhatsappUrl}
                onChange={(e) => setForm({ ...form, socialWhatsappUrl: e.target.value })}
                placeholder="https://wa.me/919610058300"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">Footer Brand Description</label>
              <textarea
                rows={2}
                value={form.footerDescription}
                onChange={(e) => setForm({ ...form, footerDescription: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">Footer Copyright Text</label>
              <input
                type="text"
                value={form.footerCopyright}
                onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
                placeholder="© 2027 Agrivedam. All rights reserved. Pure Organic Living."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
              />
            </div>
          </div>

          {canEdit && (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving || loading}
                className="px-6 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Support & Footer Settings'}</span>
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
