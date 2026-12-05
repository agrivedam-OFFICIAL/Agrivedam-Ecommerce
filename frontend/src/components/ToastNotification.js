"use client";

import React from 'react';
import { useCart } from '../context/CartContext';
import { CheckCircle2 } from 'lucide-react';

export default function ToastNotification() {
  const { toastMessage } = useCart();

  if (!toastMessage) return null;

  return (
    <div className="fixed top-5 inset-x-0 px-4 z-50 flex justify-center pointer-events-none">
      <div className="animate-fade-in w-full max-w-sm sm:w-auto sm:max-w-md flex items-center justify-center gap-2.5 bg-agri-green text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl border border-agri-gold/50 text-xs sm:text-sm font-semibold tracking-wide text-center">
        <CheckCircle2 className="w-4 h-4 text-agri-gold flex-shrink-0" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}
