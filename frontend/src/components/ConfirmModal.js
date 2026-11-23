"use client";

import React from 'react';
import { AlertTriangle, Trash2, X, Ban, ShieldCheck } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title = "Confirmation Required",
  message = "Are you sure you want to proceed with this action?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  type = "danger", // 'danger' | 'warning' | 'success'
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!isOpen) return null;

  const iconBg =
    type === 'danger'
      ? 'bg-red-50 text-red-600 border-red-200'
      : type === 'warning'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  const btnBg =
    type === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : type === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white'
      : 'bg-emerald-700 hover:bg-emerald-800 text-white';

  return (
    <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="relative w-full max-w-sm bg-white rounded-3xl border border-agri-cream-dark shadow-2xl overflow-hidden text-center p-6">
        
        {/* Close icon button */}
        <button
          onClick={onCancel}
          disabled={loading}
          className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Status Icon Badge */}
        <div className={`w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center border shadow-xs ${iconBg}`}>
          {type === 'danger' ? (
            <Trash2 className="w-7 h-7" />
          ) : type === 'warning' ? (
            <Ban className="w-7 h-7" />
          ) : (
            <ShieldCheck className="w-7 h-7" />
          )}
        </div>

        {/* Title */}
        <h3 className="font-serif text-lg font-bold text-gray-900 mb-1">
          {title}
        </h3>

        {/* Message */}
        <p className="text-xs text-gray-600 mb-6 leading-relaxed">
          {message}
        </p>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="py-2.5 px-4 rounded-xl border border-agri-cream-dark text-gray-700 bg-agri-cream/30 hover:bg-agri-cream text-xs font-bold transition cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`py-2.5 px-4 rounded-xl text-xs font-bold shadow transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer ${btnBg}`}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>

      </div>
    </div>
  );
}
