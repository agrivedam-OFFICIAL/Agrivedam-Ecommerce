"use client";

import React, { useEffect } from 'react';

export default function FeedbackBanner({ feedback, onClose }) {
  useEffect(() => {
    if (!feedback?.text) return;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedback, onClose]);

  if (!feedback?.text) return null;

  return (
    <div className="flex justify-center w-full">
      <div
        className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold w-fit max-w-full shadow-xs ${
          feedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}
      >
        <span>{feedback.text}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="hover:opacity-75 cursor-pointer flex-shrink-0"
            aria-label="Close message"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
