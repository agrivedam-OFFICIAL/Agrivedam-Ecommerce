"use client";

import React from 'react';

export default function AdminHeader({ title, subtitle }) {
  return (
    <header className="bg-white border-b border-[#dfcbba] px-3.5 sm:px-6 lg:px-8 py-2.5 sm:py-4 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20 print:hidden">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <h1 className="font-serif font-bold text-sm sm:text-base md:text-xl lg:text-2xl text-[#01422e] leading-tight truncate">
            {title}
          </h1>
          <span className="hidden sm:inline-flex bg-agri-gold/20 text-[#01422e] text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-agri-gold/30 shrink-0">
            Live Control
          </span>
          <span className="sm:hidden w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Live Control" />
        </div>
        {subtitle && (
          <p className="text-[10px] sm:text-xs text-stone-500 mt-0.5 font-medium truncate max-w-[240px] sm:max-w-xl">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
