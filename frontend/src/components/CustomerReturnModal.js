"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { X, Upload, CheckCircle2, AlertCircle, RotateCcw, ShieldCheck, Trash2, RefreshCw } from 'lucide-react';

const DEFAULT_REASON_OPTIONS = [
  { value: 'damaged', label: 'Received damaged product' },
  { value: 'wrong_item', label: 'Received incorrect product' },
  { value: 'damaged', label: 'Leakage or broken packaging' },
  { value: 'expired_item', label: 'Expired product' },
  { value: 'quality_concern', label: 'Quality-related issue' },
  { value: 'missing_item', label: 'Missing quantity' },
  { value: 'other', label: 'Other' },
];

function mapLabelToCategory(label = '') {
  const s = String(label || '').toLowerCase();
  if (s.includes('incorrect') || s.includes('wrong')) return 'wrong_item';
  if (s.includes('expired')) return 'expired_item';
  if (s.includes('quality') || s.includes('taste') || s.includes('purity')) return 'quality_concern';
  if (s.includes('missing') || s.includes('short')) return 'missing_item';
  if (s.includes('damage') || s.includes('leak') || s.includes('broken')) return 'damaged';
  return 'other';
}

export default function CustomerReturnModal({ isOpen, onClose, order, policy, onSuccess }) {
  const [selectedItems, setSelectedItems] = useState({}); // { idx: qty }
  const [reasonLabel, setReasonLabel] = useState('Received damaged product');
  const [reasonNotes, setReasonNotes] = useState('');
  const [preferredResolution, setPreferredResolution] = useState('refund');
  const [payoutMethod, setPayoutMethod] = useState('upi');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [evidence, setEvidence] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdReturn, setCreatedReturn] = useState(null);

  const minImages = Math.max(0, Number(policy?.minEvidenceImages ?? 1));
  const maxImages = Math.min(10, Math.max(1, Number(policy?.maxEvidenceImages ?? 5)));
  const maxSizeMB = Math.min(20, Math.max(1, Number(policy?.maxImageSizeMB ?? 5)));
  const reasonOptions =
    Array.isArray(policy?.customReturnReasons) && policy.customReturnReasons.length > 0
      ? policy.customReturnReasons.map((label) => ({ value: mapLabelToCategory(label), label }))
      : DEFAULT_REASON_OPTIONS;

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 6000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!isOpen || !order) return;
    // Start unselected on multi-product orders so customers explicitly choose what to return
    const items = Array.isArray(order.items) ? order.items : [];
    const initSel = {};
    if (items.length === 1) {
      initSel[0] = Math.max(1, Number(items[0].quantity || 1));
    }
    setSelectedItems(initSel);
    setReasonLabel(reasonOptions[0]?.label || 'Received damaged product');
    setReasonNotes('');
    setPreferredResolution('refund');
    setPayoutMethod('upi');
    setPayoutDetails('');
    setEvidence([]);
    setErrorMsg('');
    setCreatedReturn(null);
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const toggleItem = (idx, maxQty) => {
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (next[idx]) delete next[idx];
      else next[idx] = Math.max(1, Math.min(1, maxQty));
      return next;
    });
  };

  const validateAndUploadImage = async (file, replaceIdx = null) => {
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name || '');
    if (!allowedTypes.includes(file.type) && !extOk) {
      setErrorMsg('Only JPG, JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setErrorMsg(`Image exceeds the ${maxSizeMB} MB limit. Please select a smaller photograph.`);
      return;
    }
    if (replaceIdx === null && evidence.length >= maxImages) {
      setErrorMsg(`Maximum ${maxImages} photographs allowed per return request.`);
      return;
    }

    setUploading(true);
    setErrorMsg('');
    try {
      const res = await api.uploadFile(file, { purpose: 'return_evidence' });
      if (res?.success && res.url) {
        const nextEntry = { type: 'image', url: res.url, name: file.name || 'photo' };
        setEvidence((prev) => {
          if (replaceIdx !== null && replaceIdx >= 0 && replaceIdx < prev.length) {
            const copy = [...prev];
            copy[replaceIdx] = nextEntry;
            return copy;
          }
          return [...prev, nextEntry];
        });
      } else {
        setErrorMsg(res?.message || 'Failed to upload photograph. Please try again.');
      }
    } catch {
      setErrorMsg('Upload error. Please check your connection and try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const remaining = maxImages - evidence.length;
    if (remaining <= 0) {
      setErrorMsg(`Maximum ${maxImages} photographs already uploaded.`);
      return;
    }
    for (const file of files.slice(0, remaining)) {
      // eslint-disable-next-line no-await-in-loop
      await validateAndUploadImage(file, null);
    }
  };

  const handleReplaceFile = async (e, idx) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await validateAndUploadImage(file, idx);
  };

  const handleRemoveImage = (idx) => {
    setEvidence((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const items = (order.items || [])
      .map((it, idx) =>
        selectedItems[idx]
          ? {
              productId: it.productId || it._id,
              name: it.name,
              variant: it.unit || '',
              returnQuantity: Number(selectedItems[idx]),
            }
          : null
      )
      .filter(Boolean);

    if (items.length === 0) {
      setErrorMsg('Please select at least one product and return quantity.');
      return;
    }

    if (minImages > 0 && evidence.length < minImages) {
      setErrorMsg(`Please upload at least ${minImages} clear photograph${minImages > 1 ? 's' : ''} showing the product, packaging, and issue.`);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const reasonCategory = mapLabelToCategory(reasonLabel);
      const combinedNotes = reasonNotes.trim()
        ? `${reasonLabel} — ${reasonNotes.trim()}`
        : reasonLabel;

      const res = await api.submitReturnRequest({
        orderId: order._id || order.id || order.orderNumber,
        items,
        reasonCategory,
        reasonNotes: combinedNotes,
        preferredResolution,
        payoutMethod: preferredResolution === 'refund' && order.paymentMethod === 'COD' ? payoutMethod : '',
        payoutDetails: preferredResolution === 'refund' && order.paymentMethod === 'COD' ? payoutDetails.trim() : '',
        evidence,
      });
      if (res?.success) {
        setCreatedReturn(res.returnRequest);
        if (onSuccess) onSuccess(res.returnRequest);
      } else {
        setErrorMsg(res?.message || 'Unable to submit return request.');
      }
    } catch {
      setErrorMsg('Server error submitting return request.');
    } finally {
      setSubmitting(false);
    }
  };

  const allowWallet = policy?.allowWalletCreditOption !== false;
  const allowReplacement = policy?.allowReplacementOption !== false;
  const cleanOrderNumber = String(order.orderNumber || '').replace(/^#/, '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-[#dfcbba] my-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div>
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-agri-gold-dark" />
              <span>Request Return</span>
            </h3>
            <p className="text-[11px] text-gray-500 font-mono">Order ID: {cleanOrderNumber}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdReturn ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3 text-xs">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h4 className="font-serif font-bold text-lg text-emerald-950">Return Requested</h4>
            <p className="text-emerald-900 leading-relaxed">
              Your return request has been submitted successfully. Our team will review your request and notify you once a decision has been made.
            </p>
            <div className="bg-white rounded-xl border border-emerald-200 p-3 text-left space-y-1 max-w-xs mx-auto">
              <div className="flex justify-between"><span className="text-gray-500">Order ID</span><strong className="font-mono text-[#01422e]">{cleanOrderNumber}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Return ID</span><strong className="font-mono text-[#01422e]">{createdReturn.returnNumber}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Status</span><strong className="text-amber-800">Pending Approval</strong></div>
            </div>
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Step 1 — Select Products & Return Quantity */}
            <div className="space-y-2">
              <label className="block font-bold text-gray-800">1. Select Products &amp; Return Quantity *</label>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                {(order.items || []).map((it, idx) => {
                  const maxQty = Math.max(1, Number(it.quantity || 1));
                  const checked = Boolean(selectedItems[idx]);
                  return (
                    <div key={idx} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${checked ? 'border-[#01422e] bg-[#f5efe6]/70' : 'border-gray-200 bg-gray-50'}`}>
                      <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(idx, maxQty)}
                          className="w-4 h-4 accent-[#01422e] shrink-0"
                        />
                        <img src={it.image || '/logo.png'} alt={it.name} className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-gray-900 truncate">{it.name}</div>
                          <div className="text-[11px] text-gray-500">
                            Ordered: <strong>{maxQty}</strong>{it.unit ? ` • ${it.unit}` : ''} • ₹{it.price}
                          </div>
                        </div>
                      </label>
                      {checked && (
                        <div className="shrink-0">
                          <select
                            value={selectedItems[idx]}
                            onChange={(e) => setSelectedItems((p) => ({ ...p, [idx]: Number(e.target.value) }))}
                            aria-label={`Return quantity for ${it.name}`}
                            className="px-2 py-1 rounded-lg border border-gray-300 bg-white font-bold text-[#01422e]"
                          >
                            {Array.from({ length: maxQty }, (_, q) => q + 1).map((q) => (
                              <option key={q} value={q}>Qty: {q}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[10.5px] text-gray-500">Only selected products enter the return process. Other items remain delivered.</p>
            </div>

            {/* Step 2 — Reason & Resolution */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-800 mb-1">2. Reason for Return *</label>
                <select
                  value={reasonLabel}
                  onChange={(e) => setReasonLabel(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  {reasonOptions.map((r, i) => (
                    <option key={`${r.label}-${i}`} value={r.label}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-800 mb-1">Preferred Resolution</label>
                <select
                  value={preferredResolution}
                  onChange={(e) => setPreferredResolution(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
                >
                  <option value="refund">Refund ({order.paymentMethod === 'Online' ? 'Original Payment Mode' : 'Verified Payout'})</option>
                  {allowReplacement && <option value="replacement">Free Replacement</option>}
                  {allowWallet && <option value="wallet_credit">Agrivedam Wallet Credit (Optional)</option>}
                </select>
              </div>
            </div>

            {preferredResolution === 'refund' && String(order.paymentMethod || '').toUpperCase() === 'COD' && (
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">COD Refund Method</label>
                  <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white">
                    <option value="upi">UPI Transfer</option>
                    <option value="bank_transfer">Bank Account (NEFT)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">UPI ID / Bank Ref (masked)</label>
                  <input type="text" value={payoutDetails} onChange={(e) => setPayoutDetails(e.target.value)} placeholder="e.g. name@upi" className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white" />
                </div>
              </div>
            )}

            {/* Step 3 — Mandatory Photographs */}
            <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2.5">
              <div className="space-y-0.5">
                <label className="block font-bold text-gray-800">
                  3. Product Images * <span className="font-normal text-gray-500">({evidence.length}/{maxImages} uploaded, min {minImages})</span>
                </label>
                <p className="text-[11px] text-[#01422e] leading-snug bg-[#EEDCCD]/50 border border-[#dfcbba] rounded-lg px-2.5 py-1.5">
                  Please upload clear photographs showing the product, packaging and the issue you are facing. Include the batch number wherever possible.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 items-center">
                {evidence.map((ev, i) => (
                  <div key={i} className="relative group w-20 h-20 rounded-xl overflow-hidden border border-[#dfcbba] bg-white">
                    <img src={ev.url} alt={`Return proof ${i + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/65 px-1 py-0.5">
                      <label className="text-[9px] text-white font-bold inline-flex items-center gap-0.5 cursor-pointer" title="Replace photo">
                        <RefreshCw className="w-2.5 h-2.5" />
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={(e) => handleReplaceFile(e, i)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(i)}
                        className="text-red-300 hover:text-red-100 cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {evidence.length < maxImages && (
                  <label className="w-20 h-20 rounded-xl border-2 border-dashed border-[#01422e]/35 hover:border-[#01422e] bg-white flex flex-col items-center justify-center gap-1 text-[#01422e] cursor-pointer transition">
                    <Upload className="w-4 h-4" />
                    <span className="text-[9.5px] font-bold text-center leading-tight">
                      {uploading ? 'Uploading...' : 'Add Photo'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleAddFiles}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <p className="text-[10px] text-gray-500">
                JPG, JPEG, PNG, or WebP • Max {maxSizeMB} MB per image • Supports mobile camera &amp; gallery.
              </p>
            </div>

            {/* Additional Comments */}
            <div>
              <label className="block font-bold text-gray-800 mb-1">4. Additional Comments <span className="font-normal text-gray-400">(Optional)</span></label>
              <textarea
                rows={2}
                value={reasonNotes}
                onChange={(e) => setReasonNotes(e.target.value)}
                placeholder="Share any extra details or batch number..."
                className="w-full p-3 rounded-xl border border-gray-300"
              />
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>{policy?.policySummaryForCustomers || 'For food safety, opened food packages are quarantined and never resold.'}</span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="px-5 py-2.5 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Return Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
