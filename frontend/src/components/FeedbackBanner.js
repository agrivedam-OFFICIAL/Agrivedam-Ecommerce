"use client";

import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function FeedbackBanner({ feedback, onClose }) {
  useEffect(() => {
    if (!feedback?.text) return;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedback, onClose]);

  if (!feedback?.text) return null;

  const isSuccess = feedback.type === 'success';

  return (
    <>
      {/* Inline Banner */}
      <div className="flex justify-center w-full">
        <div
          className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold w-fit max-w-full shadow-xs ${
            isSuccess
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
          )}
          <span>{feedback.text}</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="hover:opacity-75 cursor-pointer flex-shrink-0 ml-1"
              aria-label="Close message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Fixed Floating Viewport Toast (visible even when scrolled down) */}
      <div className="fixed top-5 right-5 z-[120] max-w-sm sm:max-w-md pointer-events-auto animate-fade-in">
        <div
          className={`flex items-start gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold shadow-xl border backdrop-blur-xs ${
            isSuccess
              ? 'bg-[#01422e] text-white border-emerald-500/40'
              : 'bg-red-700 text-white border-red-400/40'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-agri-gold mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-200 mt-0.5" />
          )}
          <span className="leading-snug flex-1">{feedback.text}</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-white/80 hover:text-white cursor-pointer flex-shrink-0 mt-0.5"
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
