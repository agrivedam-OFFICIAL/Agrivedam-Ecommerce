'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import AdminHeader from '../../../components/AdminHeader';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import FeedbackBanner from '../../../components/FeedbackBanner';
import {
  Copyright,
  Save,
  RefreshCw,
  ExternalLink,
  Calendar,
  Building2,
  FileText,
  Sparkles
} from 'lucide-react';

const resolvePreviewYear = (rawText, yr) => {
  const clean = (rawText || '').trim();
  if (!clean) return `© ${yr} Agrivedam. All rights reserved. Pure Organic Living.`;
  return clean
    .replace(/\{\{\s*year\s*\}\}|\{\s*year\s*\}/gi, String(yr))
    .replace(/(©\s*)(?:20\d{2}|\d{4})/g, `$1${yr}`)
    .replace(/(Copyright\s*(?:©\s*)?)(?:20\d{2}|\d{4})/gi, `$1${yr}`);
};

const DEFAULT_COPYRIGHT_CONTENT = `© {{year}} Agrivedam Foods Private Limited. All Rights Reserved.

1. Ownership of Content & Digital Assets
All content published on Agrivedam (https://agrivedam.com), including but not limited to text, product photography, brand stories, graphic designs, icons, packaging artwork, videos, audio clips, source code, and UI layouts, is the exclusive intellectual property of Agrivedam Foods Private Limited and is protected under the Indian Copyright Act, 1957 and international copyright treaties.

2. Trademarks & Brand Identity
The name "AGRIVEDAM", our leaf logo emblem, tagline "FOR BETTER TOMORROW", product titles, and Vedic visual identity are proprietary trademarks of Agrivedam Foods Private Limited. Unauthorized reproduction, imitation, or misleading commercial use is strictly prohibited.

3. Permitted Personal Use vs. Restrictions
You may view, download, or print extracts from this website strictly for personal, non-commercial shopping and informational purposes. You may not copy, republish, mirror, scrape, redistribute, modify, or commercially exploit any product images, batch certificates, descriptions, or branding without prior written consent.

4. Third-Party Credits & Compliance
Certified lab test reports, statutory registration numbers, and partner references remain the property of their respective issuing authorities and Agrivedam Foods Private Limited.

5. Copyright Inquiries & Infringement Reporting
For permissions, licensing requests, or intellectual property concerns, please contact our compliance desk at care.agrivedam@gmail.com.`;

export default function AdminCopyrightPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewContent = isHead || canAccessModule('content');
  const canEditContent = isHead || canPerformAction('content', 'edit');

  const currentYear = new Date().getFullYear();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const [form, setForm] = useState({
    footerCopyright: '© {{year}} Agrivedam. All rights reserved. Pure Organic Living.',
    copyrightBadge: 'Intellectual Property & Brand Rights',
    copyrightPageTitle: 'Copyright & Intellectual Property Notice',
    copyrightPageSubtitle:
      'Official ownership, trademark, content protection, and brand rights notice for Agrivedam Foods Private Limited.',
    copyrightOwnerName: 'AGRIVEDAM FOODS PRIVATE LIMITED',
    copyrightPageContent: DEFAULT_COPYRIGHT_CONTENT,
    copyrightFooterNote: 'Protected Digital Property & Registered Brand Assets',
  });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await api.getOfferSettings();
      const s = res?.settings;
      if (s) {
        setForm({
          footerCopyright: s.footerCopyright || '© {{year}} Agrivedam. All rights reserved. Pure Organic Living.',
          copyrightBadge: s.copyrightBadge || 'Intellectual Property & Brand Rights',
          copyrightPageTitle: s.copyrightPageTitle || 'Copyright & Intellectual Property Notice',
          copyrightPageSubtitle:
            s.copyrightPageSubtitle ||
            'Official ownership, trademark, content protection, and brand rights notice for Agrivedam Foods Private Limited.',
          copyrightOwnerName: s.copyrightOwnerName || 'AGRIVEDAM FOODS PRIVATE LIMITED',
          copyrightPageContent: s.copyrightPageContent || DEFAULT_COPYRIGHT_CONTENT,
          copyrightFooterNote: s.copyrightFooterNote || 'Protected Digital Property & Registered Brand Assets',
        });
      }
    } catch (err) {
      setFeedback({ text: 'Failed to load copyright settings.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewContent) {
      setLoading(false);
      return;
    }
    loadSettings();
  }, [canViewContent]);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!canEditContent) return;
    setSaving(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.updateOfferSettings(form);
      if (res?.success) {
        setFeedback({
          text: 'Copyright Content & Footer Copyright updated and published live on the website!',
          type: 'success',
        });
      } else {
        setFeedback({ text: res?.message || 'Failed to save copyright settings.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Server error saving copyright settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!canViewContent) {
    return <ModuleAccessDenied moduleTitle="Copyright Content" />;
  }

  return (
    <>
      <AdminHeader
        title="Copyright Content Manager"
        subtitle="Manage the clickable footer copyright bar and the entire customer Copyright Details page with automatic yearly updates"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#dfcbba]/70">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            <Calendar className="w-3.5 h-3.5" />
            <span>Auto-Year Active: {currentYear} → {currentYear + 1} (Updates Automatically)</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/copyright"
              target="_blank"
              className="px-3.5 py-2 text-xs font-bold text-[#01422e] bg-[#f5efe6] border border-[#dfcbba] rounded-lg hover:bg-[#ece3d4] transition inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Live Page</span>
            </Link>
            <button
              type="button"
              onClick={loadSettings}
              disabled={loading}
              className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white border border-[#dfcbba] rounded-lg hover:bg-stone-50 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            {canEditContent && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || loading}
                className="px-5 py-2 text-xs font-bold text-agri-gold bg-[#01422e] rounded-lg hover:bg-[#025a3f] transition inline-flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
              </button>
            )}
          </div>
        </div>

        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        <form onSubmit={handleSave} className="space-y-6">
          {/* Card 1: Auto-Year Footer Copyright Line */}
          <div className="bg-white rounded-3xl p-6 border border-[#dfcbba] shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Copyright className="w-5 h-5 text-agri-gold-dark" />
              <div>
                <h3 className="font-serif font-bold text-base text-[#01422e]">
                  Clickable Footer Copyright Text &amp; Auto-Year Preview
                </h3>
                <p className="text-[11px] text-gray-500">
                  Clicking this copyright text in the website footer opens the customer Copyright page.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Footer Copyright Text
              </label>
              <input
                type="text"
                value={form.footerCopyright}
                onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
                disabled={!canEditContent}
                placeholder="© {{year}} Agrivedam. All rights reserved. Pure Organic Living."
                className="w-full px-4 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#01422e]"
              />
              <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded-lg px-3 py-1.5 mt-2 font-medium">
                <strong>Note:</strong> Any year like <code className="font-mono font-bold">2026</code> / <code className="font-mono font-bold">2027</code> or <code className="font-mono font-bold">{'{{year}}'}</code> automatically updates every year on both the Footer and the Copyright Details page.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f5efe6] p-3.5 rounded-2xl border border-[#dfcbba] text-xs">
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase block">Live Preview ({currentYear})</span>
                <p className="font-semibold text-[#01422e] mt-0.5">{resolvePreviewYear(form.footerCopyright, currentYear)}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase block">Next Year Auto-Preview ({currentYear + 1})</span>
                <p className="font-semibold text-emerald-800 mt-0.5">{resolvePreviewYear(form.footerCopyright, currentYear + 1)}</p>
              </div>
            </div>
          </div>

          {/* Card 2: Full Copyright Page Content */}
          <div className="bg-white rounded-3xl p-6 border border-[#dfcbba] shadow-2xs space-y-5">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <FileText className="w-5 h-5 text-agri-gold-dark" />
              <div>
                <h3 className="font-serif font-bold text-base text-[#01422e]">
                  Customer Copyright Page Content (<code className="text-xs font-mono">/copyright</code>)
                </h3>
                <p className="text-[11px] text-gray-500">
                  Edit the heading, subtitle, rights owner details, and full legal notice displayed when customers click the copyright text.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                  <span>Top Badge Tag</span>
                </label>
                <input
                  type="text"
                  value={form.copyrightBadge}
                  onChange={(e) => setForm({ ...form, copyrightBadge: e.target.value })}
                  disabled={!canEditContent}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-agri-gold-dark" />
                  <span>Rights Holder / Company Name</span>
                </label>
                <input
                  type="text"
                  value={form.copyrightOwnerName}
                  onChange={(e) => setForm({ ...form, copyrightOwnerName: e.target.value })}
                  disabled={!canEditContent}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Main Page Heading</label>
                <input
                  type="text"
                  value={form.copyrightPageTitle}
                  onChange={(e) => setForm({ ...form, copyrightPageTitle: e.target.value })}
                  disabled={!canEditContent}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9] font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Bottom Verification Note</label>
                <input
                  type="text"
                  value={form.copyrightFooterNote}
                  onChange={(e) => setForm({ ...form, copyrightFooterNote: e.target.value })}
                  disabled={!canEditContent}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">Page Subtitle / Description</label>
                <textarea
                  rows={2}
                  value={form.copyrightPageSubtitle}
                  onChange={(e) => setForm({ ...form, copyrightPageSubtitle: e.target.value })}
                  disabled={!canEditContent}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#dfcbba] bg-[#fcfbf9]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">
                  Full Copyright Details Content (Supports <code className="font-mono text-[11px]">{'{{year}}'}</code> or <code className="font-mono text-[11px]">© 2026</code> auto-year replacement)
                </label>
                <textarea
                  rows={14}
                  value={form.copyrightPageContent}
                  onChange={(e) => setForm({ ...form, copyrightPageContent: e.target.value })}
                  disabled={!canEditContent}
                  className="w-full px-4 py-3 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] text-xs sm:text-sm leading-relaxed font-sans"
                />
              </div>
            </div>

            {canEditContent && (
              <div className="flex justify-end pt-2 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="px-7 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Saving...' : 'Save Copyright Content'}</span>
                </button>
              </div>
            )}
          </div>
        </form>
      </main>
    </>
  );
}
