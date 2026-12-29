"use client";

import React, { useState } from 'react';
import {
  ExternalLink,
  FileText,
  FlaskConical,
  Leaf,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  CERT_SLOT_COUNT,
  isSafeCertUrl,
  normalizeCertificateSlots,
} from '../../lib/knowYourFarmsLayout';

const SLOT_PLACEHOLDERS = [
  'e.g. Wheat',
  'e.g. Ragi',
  'e.g. Jowar',
  'e.g. Bengal Gram',
  'e.g. Soya',
  'e.g. Lab Test Report',
];

export default function CategoryCertSlotsEditor({
  cardName = '',
  slots,
  onChange,
  onFeedback,
}) {
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const normalized = normalizeCertificateSlots(slots);

  const updateSlot = (idx, patch) => {
    const next = normalized.map((row, i) => (i === idx ? { ...row, ...patch } : row));
    onChange(next);
  };

  const handleUploadPdf = async (idx, file) => {
    if (!file) return;
    const ext = String(file.name || '').split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      onFeedback?.({ text: 'Only PDF, JPG, or PNG files are allowed.', type: 'error' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onFeedback?.({ text: 'Document exceeds 15 MB limit.', type: 'error' });
      return;
    }

    setUploadingIdx(idx);
    try {
      const purpose = idx === CERT_SLOT_COUNT - 1 ? 'lab_report' : 'product_certificate';
      const res = await api.uploadFile(file, { purpose });
      if (!res?.success || !res?.url) {
        onFeedback?.({ text: res?.message || 'Failed to upload document.', type: 'error' });
        return;
      }
      updateSlot(idx, { url: res.url });
      onFeedback?.({
        text: `Uploaded "${file.name}" to ${cardName || 'card'} slot ${idx + 1}. Click Publish Changes to make live!`,
        type: 'success',
      });
    } catch (err) {
      onFeedback?.({ text: err?.message || 'Upload error.', type: 'error' });
    } finally {
      setUploadingIdx(null);
    }
  };

  const configuredCount = normalized.filter((row) => isSafeCertUrl(row.url)).length;

  return (
    <div className="mt-4 pt-4 border-t border-stone-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold text-[#01422e] uppercase tracking-wider flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-agri-gold-dark" />
          <span>Certificate Buttons Below Image ({configuredCount}/6 Active)</span>
        </span>
        <span className="text-[10px] text-gray-500">
          Unused buttons (no PDF link) are automatically hidden
        </span>
      </div>

      <div className="space-y-2">
        {normalized.map((slot, idx) => {
          const isLast = idx === CERT_SLOT_COUNT - 1;
          const isBusy = uploadingIdx === idx;
          const hasValidUrl = isSafeCertUrl(slot.url);
          return (
            <div
              key={slot.id || idx}
              className={`p-2.5 rounded-xl border text-xs space-y-2 ${
                isLast
                  ? 'border-[#01422e]/35 bg-[#eef5f0]'
                  : 'border-[#dfcbba]/80 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#01422e]">
                  {isLast ? (
                    <FlaskConical className="w-3 h-3 text-[#01422e]" />
                  ) : (
                    <Leaf className="w-3 h-3 text-emerald-700" />
                  )}
                  <span>{isLast ? 'Slot 6 — Lab Test Report' : `Slot ${idx + 1} — Ingredient`}</span>
                </span>
                <span
                  className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-full ${
                    hasValidUrl
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {hasValidUrl ? 'Visible' : 'Hidden'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">
                    Ingredient / Document Name
                  </label>
                  <input
                    type="text"
                    value={slot.name || ''}
                    onChange={(e) => updateSlot(idx, { name: e.target.value })}
                    placeholder={SLOT_PLACEHOLDERS[idx]}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-[11px] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-600 mb-0.5">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={slot.buttonLabel || ''}
                    onChange={(e) => updateSlot(idx, { buttonLabel: e.target.value })}
                    placeholder={isLast ? 'View Report' : 'View Certificate'}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-[11px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-600 mb-0.5">
                  PDF / Document Link (or upload file)
                </label>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                  <input
                    type="text"
                    value={slot.url || ''}
                    onChange={(e) => updateSlot(idx, { url: e.target.value })}
                    placeholder="https://... or /uploads/..."
                    className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-[11px] font-mono"
                  />
                  <label
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#01422e] hover:bg-[#025a3f] text-[#F5B91E] text-[10.5px] font-bold cursor-pointer shrink-0 ${
                      isBusy ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>{isBusy ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      disabled={isBusy}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadPdf(idx, f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {hasValidUrl && (
                    <>
                      <a
                        href={slot.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 shrink-0"
                        title="Open document"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => updateSlot(idx, { url: '' })}
                        className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 cursor-pointer shrink-0"
                        title="Clear PDF link (hides button)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
