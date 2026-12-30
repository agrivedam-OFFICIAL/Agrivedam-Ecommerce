"use client";

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { X, Upload, CheckCircle2, AlertCircle, RotateCcw, Trash2, RefreshCw } from 'lucide-react';

export default function CustomerReturnModal({ isOpen, onClose, order, policy, onSuccess }) {
  const [evidence, setEvidence] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdReturn, setCreatedReturn] = useState(null);

  const minImages = Math.max(1, Number(policy?.minEvidenceImages ?? 1));
  const maxImages = Math.min(10, Math.max(1, Number(policy?.maxEvidenceImages ?? 5)));
  const maxSizeMB = Math.min(20, Math.max(1, Number(policy?.maxImageSizeMB ?? 5)));

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 6000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!isOpen || !order) return;
    setEvidence([]);
    setErrorMsg('');
    setCreatedReturn(null);
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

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
      setErrorMsg(`Maximum ${maxImages} photographs allowed.`);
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
    if (evidence.length < minImages) {
      setErrorMsg(`Please upload at least ${minImages} product photograph${minImages > 1 ? 's' : ''}.`);
      return;
    }

    const items = (order.items || []).map((it) => ({
      productId: it.productId || it._id,
      name: it.name,
      variant: it.unit || '',
      returnQuantity: Math.max(1, Number(it.quantity || 1)),
    }));

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.submitReturnRequest({
        orderId: order._id || order.id || order.orderNumber,
        items,
        reasonCategory: 'other',
        reasonNotes: '',
        preferredResolution: 'refund',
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

  const cleanOrderNumber = String(order.orderNumber || '').replace(/^#/, '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-[#dfcbba] my-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div>
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#01422e]" />
              <span>Request Return</span>
            </h3>
            <p className="text-[11px] text-gray-500 font-mono">Order ID: {cleanOrderNumber}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdReturn ? (
          <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-3 text-xs">
            <CheckCircle2 className="w-10 h-10 text-amber-700 mx-auto" />
            <h4 className="font-serif font-bold text-lg text-[#01422e]">Pending Approval</h4>
            <p className="text-stone-700 leading-relaxed">
              Your return request for Order <strong className="font-mono">{cleanOrderNumber}</strong> has been submitted and is pending admin review.
            </p>
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl bg-[#01422e] text-[#EEDCCD] font-bold cursor-pointer">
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

            {/* Product Summary */}
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {(order.items || []).map((it, idx) => (
                <div key={idx} className="p-2.5 rounded-xl border border-gray-200 bg-[#fcfbf9] flex items-center gap-2.5">
                  <img src={it.image || '/logo.png'} alt={it.name} className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 truncate">{it.name}</div>
                    <div className="text-[11px] text-gray-500">
                      Qty: {it.quantity || 1}{it.unit ? ` • ${it.unit}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Mandatory Photograph Upload */}
            <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2.5">
              <label className="block font-bold text-gray-800">
                Upload Product Photograph * <span className="font-normal text-gray-500">({evidence.length}/{maxImages})</span>
              </label>
              <div className="flex flex-wrap gap-2.5 items-center">
                {evidence.map((ev, i) => (
                  <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#dfcbba] bg-white">
                    <img src={ev.url} alt={`Product photo ${i + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/65 px-1.5 py-0.5">
                      <label className="text-[9px] text-white font-bold inline-flex items-center cursor-pointer" title="Replace">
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
                        title="Remove"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {evidence.length < maxImages && (
                  <label className="w-20 h-20 rounded-xl border-2 border-dashed border-[#01422E]/35 hover:border-[#01422E] bg-white flex flex-col items-center justify-center gap-1 text-[#01422E] cursor-pointer transition">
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
                JPG, PNG, or WebP • Max {maxSizeMB} MB per photo • Camera &amp; gallery supported.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full py-3 rounded-xl bg-[#01422E] hover:bg-[#025a3f] text-[#EEDCCD] font-bold text-xs cursor-pointer disabled:opacity-50 transition"
            >
              {submitting ? 'Submitting...' : 'Submit Return Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
