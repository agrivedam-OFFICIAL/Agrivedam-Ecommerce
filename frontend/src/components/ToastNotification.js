"use client";

import React from 'react';
import { useCart } from '../context/CartContext';
import { CheckCircle2 } from 'lucide-react';

export default function ToastNotification() {
  const { toastMessage } = useCart();

  if (!toastMessage) return null;

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 animate-fade-in pointer-events-none">
      <div className="flex items-center gap-2.5 bg-agri-green text-white px-5 py-3 rounded-2xl shadow-2xl border border-agri-gold/50 text-xs sm:text-sm font-semibold tracking-wide">
        <CheckCircle2 className="w-4 h-4 text-agri-gold flex-shrink-0" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}
