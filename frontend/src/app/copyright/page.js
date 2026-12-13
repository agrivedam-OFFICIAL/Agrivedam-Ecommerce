'use client';

import React, { useState, useEffect } from 'react';
import PolicyPageShell from '../../components/PolicyPageShell';
import { api } from '../../lib/api';
import { Copyright, ShieldCheck, Building2 } from 'lucide-react';

const resolveAutoYearText = (rawText) => {
  const yr = String(new Date().getFullYear());
  if (!rawText) return '';
  return String(rawText)
    .replace(/\{\{\s*year\s*\}\}|\{\s*year\s*\}/gi, yr)
    .replace(/(©\s*)(?:20\d{2}|\d{4})/g, `$1${yr}`)
    .replace(/(Copyright\s*(?:©\s*)?)(?:20\d{2}|\d{4})/gi, `$1${yr}`);
};

const DEFAULT_CONTENT = `© {{year}} Agrivedam Foods Private Limited. All Rights Reserved.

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

export default function CopyrightPage() {
  const currentYear = new Date().getFullYear();
  const [data, setData] = useState({
    badge: 'Intellectual Property & Brand Rights',
    title: 'Copyright & Intellectual Property Notice',
    subtitle: 'Official ownership, trademark, content protection, and brand rights notice for Agrivedam Foods Private Limited.',
    ownerName: 'AGRIVEDAM FOODS PRIVATE LIMITED',
    footerCopyright: `© ${currentYear} Agrivedam. All rights reserved. Pure Organic Living.`,
    content: resolveAutoYearText(DEFAULT_CONTENT),
    footerNote: 'Protected Digital Property & Registered Brand Assets',
    updatedAt: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCopyright() {
      try {
        const res = await api.getOfferSettings();
        const s = res?.settings;
        if (s) {
          setData({
            badge: s.copyrightBadge || 'Intellectual Property & Brand Rights',
            title: s.copyrightPageTitle || 'Copyright & Intellectual Property Notice',
            subtitle:
              s.copyrightPageSubtitle ||
              'Official ownership, trademark, content protection, and brand rights notice for Agrivedam Foods Private Limited.',
            ownerName: s.copyrightOwnerName || 'AGRIVEDAM FOODS PRIVATE LIMITED',
            footerCopyright: resolveAutoYearText(
              s.footerCopyright || `© ${currentYear} Agrivedam. All rights reserved. Pure Organic Living.`
            ),
            content: resolveAutoYearText(s.copyrightPageContent || DEFAULT_CONTENT),
            footerNote: s.copyrightFooterNote || 'Protected Digital Property & Registered Brand Assets',
            updatedAt: s.updatedAt || null,
          });
        }
      } catch (err) {
        console.error('Error loading copyright content:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCopyright();
  }, [currentYear]);

  return (
    <PolicyPageShell
      icon={Copyright}
      badge={data.badge}
      title={data.title}
      subtitle={data.subtitle}
      updatedAt={data.updatedAt}
      footerNoteIcon={ShieldCheck}
      footerNoteText={data.footerNote}
    >
      <div className="space-y-6">
        {/* Highlighted Official Notice & Auto-Updated Year Banner */}
        <div className="bg-[#f5efe6] rounded-2xl border border-[#dfcbba] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#01422e] uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span>{data.ownerName}</span>
            </span>
            <p className="font-serif font-bold text-base sm:text-lg text-[#01422e]">
              {data.footerCopyright}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#dfcbba] text-xs font-bold text-[#01422e] self-start sm:self-center shrink-0">
            <Copyright className="w-4 h-4 text-agri-gold-dark" />
            <span>Active Year: {currentYear}</span>
          </div>
        </div>

        {/* Full Editable Copyright Body */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-6 sm:p-8 shadow-2xs">
          {loading ? (
            <div className="py-12 text-center text-stone-400 text-sm">
              Loading Copyright Details...
            </div>
          ) : (
            <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
              {data.content || (
                <p className="text-stone-500 italic">No copyright details available at this time.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </PolicyPageShell>
  );
}
