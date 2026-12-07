"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { X, Upload, CheckCircle2, AlertCircle, RotateCcw, ShieldCheck } from 'lucide-react';

const REASONS = [
  { value: 'damaged', label: 'Damaged Package / Leaking Seal' },
  { value: 'wrong_item', label: 'Wrong Item or Variant Received' },
  { value: 'missing_item', label: 'Missing Item / Short Quantity (No Pickup Needed)' },
  { value: 'quality_concern', label: 'Food Quality / Taste / Purity Concern' },
  { value: 'expired_item', label: 'Expired or Near-Expiry Item' },
  { value: 'delivery_issue', label: 'Courier / Delivery Issue' },
  { value: 'other', label: 'Other Reason' },
];

export default function CustomerReturnModal({ isOpen, onClose, order, policy, onSuccess }) {
  const [selectedItems, setSelectedItems] = useState({}); // { idx: qty }
  const [reasonCategory, setReasonCategory] = useState('damaged');
  const [reasonNotes, setReasonNotes] = useState('');
  const [preferredResolution, setPreferredResolution] = useState('refund');
  const [payoutMethod, setPayoutMethod] = useState('upi');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [evidence, setEvidence] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdReturn, setCreatedReturn] = useState(null);

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 5000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!isOpen || !order) return;
    const initSel = {};
    (order.items || []).forEach((it, idx) => {
      initSel[idx] = Math.max(1, Number(it.quantity || 1));
    });
    setSelectedItems(initSel);
    setReasonCategory('damaged');
    setReasonNotes('');
    setPreferredResolution('refund'); // Customer explicitly chooses refund by default, never forced to wallet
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
      else next[idx] = Math.max(1, maxQty);
      return next;
    });
  };

  const handleUploadEvidence = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const res = await api.uploadFile(file, { purpose: 'return_evidence' });
      if (res?.success && res.url) {
        const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
        setEvidence((prev) => [...prev, { type: isVid ? 'video' : 'image', url: res.url }]);
      } else {
        setErrorMsg(res?.message || 'Failed to upload evidence photo/video.');
      }
    } catch {
      setErrorMsg('Upload error. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const items = (order.items || [])
      .map((it, idx) => (selectedItems[idx] ? { productId: it.productId || it._id, name: it.name, returnQuantity: Number(selectedItems[idx]) } : null))
      .filter(Boolean);

    if (items.length === 0) {
      setErrorMsg('Please select at least one item to return or replace.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.submitReturnRequest({
        orderId: order._id || order.id || order.orderNumber,
        items,
        reasonCategory,
        reasonNotes: reasonNotes.trim(),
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-[#dfcbba] my-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div>
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-agri-gold-dark" />
              <span>Request Return / Replacement</span>
            </h3>
            <p className="text-[11px] text-gray-500">Order #{String(order.orderNumber || '').replace(/^#/, '')}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdReturn ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3 text-xs">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h4 className="font-serif font-bold text-lg text-emerald-950">Return Request Submitted ({createdReturn.returnNumber})</h4>
            <p className="text-emerald-800">
              {createdReturn.noPickupRequired
                ? 'Eligible for no-pickup resolution! Our team is reviewing your request.'
                : 'Our team will review your request and schedule reverse pickup / resolution shortly.'}
            </p>
            <p className="font-bold text-[#01422e]">
              Calculated Eligible Value: ₹{createdReturn.refund?.calculatedAmount ?? 0} ({String(createdReturn.preferredResolution || '').replace('_', ' ')})
            </p>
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

            {/* Item-Level & Partial Quantity Selection */}
            <div className="space-y-2">
              <label className="block font-bold text-gray-800">1. Select Item(s) &amp; Quantity</label>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {(order.items || []).map((it, idx) => {
                  const maxQty = Math.max(1, Number(it.quantity || 1));
                  const checked = Boolean(selectedItems[idx]);
                  return (
                    <div key={idx} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${checked ? 'border-[#01422e] bg-[#f5efe6]/60' : 'border-gray-200 bg-gray-50'}`}>
                      <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input type="checkbox" checked={checked} onChange={() => toggleItem(idx, maxQty)} className="w-4 h-4 accent-[#01422e]" />
                        <img src={it.image || '/logo.png'} alt={it.name} className="w-10 h-10 rounded-lg object-cover border border-gray-200" />
                        <div className="min-w-0">
                          <div className="font-bold text-gray-900 truncate">{it.name}</div>
                          <div className="text-[11px] text-gray-500">₹{it.price} × {maxQty} {it.unit || ''}</div>
                        </div>
                      </label>
                      {checked && maxQty > 1 && (
                        <select
                          value={selectedItems[idx]}
                          onChange={(e) => setSelectedItems((p) => ({ ...p, [idx]: Number(e.target.value) }))}
                          className="px-2 py-1 rounded-lg border border-gray-300 bg-white font-bold"
                        >
                          {Array.from({ length: maxQty }, (_, q) => q + 1).map((q) => (
                            <option key={q} value={q}>Qty: {q}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-800 mb-1">2. Reason *</label>
                <select value={reasonCategory} onChange={(e) => setReasonCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-gray-800 mb-1">3. Preferred Resolution *</label>
                <select value={preferredResolution} onChange={(e) => setPreferredResolution(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white">
                  <option value="refund">Refund ({order.paymentMethod === 'Online' ? 'Original Payment Mode' : 'Verified Payout'})</option>
                  {allowReplacement && <option value="replacement">Free Replacement Parcel</option>}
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
                  <label className="block font-bold text-gray-700 mb-1">UPI ID / Bank A/C Ref (stored masked)</label>
                  <input type="text" value={payoutDetails} onChange={(e) => setPayoutDetails(e.target.value)} placeholder="e.g. name@upi" className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white" />
                </div>
              </div>
            )}

            <div>
              <label className="block font-bold text-gray-800 mb-1">Details / Description</label>
              <textarea rows={2} value={reasonNotes} onChange={(e) => setReasonNotes(e.target.value)} placeholder="Describe the issue clearly (seal broken, wrong pack size, batch issue, etc.)..." className="w-full p-3 rounded-xl border border-gray-300" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f5efe6] border border-[#dfcbba] font-bold text-[#01422e] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload Photo / Video Evidence'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={handleUploadEvidence} disabled={uploading} className="hidden" />
                </label>
                {evidence.map((ev, i) => (
                  <div key={i} className="w-10 h-10 rounded-lg overflow-hidden border border-gray-300">
                    {ev.type === 'video' ? <video src={ev.url} className="w-full h-full object-cover" /> : <img src={ev.url} alt="Evidence" className="w-full h-full object-cover" />}
                  </div>
                ))}
              </div>
              <p className="w-full text-[10.5px] text-amber-800 font-medium">
                <strong>Note:</strong> Photo: JPG / PNG / WebP (max 5 MB) • Video: MP4 / WebM (720p/1080p, max 60 MB).
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>{policy?.policySummaryForCustomers || 'For food safety, opened food packages are not resold and defect complaints are preserved for review.'}</span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting || uploading} className="px-5 py-2.5 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer disabled:opacity-50">
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
