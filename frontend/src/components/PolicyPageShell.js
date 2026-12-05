'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from './Navbar';
import Footer from './Footer';
import { ArrowLeft, Mail } from 'lucide-react';

export default function PolicyPageShell({
  icon: Icon,
  badge = 'Legal & Policy',
  title,
  subtitle,
  updatedAt = null,
  footerNoteIcon: FooterNoteIcon = null,
  footerNoteText = '',
  children,
}) {
  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen py-6 sm:py-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Top Breadcrumb */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#01422e] transition w-fit"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Compact Header Strip */}
          <div className="bg-white rounded-2xl border border-[#dfcbba] px-5 py-5 sm:px-8 sm:py-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              {Icon && (
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#01422e] flex items-center justify-center border border-emerald-200 flex-shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
              )}
              <div>
                <span className="inline-block text-[10px] font-bold text-[#01422e] uppercase tracking-widest bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {badge}
                </span>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] mt-1 leading-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-stone-600 mt-1 max-w-2xl">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {updatedAt && (
              <div className="text-[11px] text-stone-500 font-medium bg-[#fcfbf9] px-3.5 py-1.5 rounded-xl border border-[#e8dcc9] self-start md:self-center whitespace-nowrap">
                Last updated:{' '}
                <strong className="text-[#01422e]">
                  {new Date(updatedAt).toLocaleDateString('en-IN', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </strong>
              </div>
            )}
          </div>

          {/* Main Policy Content Area */}
          {children}

          {/* Bottom Assurance & Help Bar */}
          <div className="bg-white rounded-2xl border border-[#dfcbba] px-5 py-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-600 gap-3">
            <div className="flex items-center gap-2">
              {FooterNoteIcon && <FooterNoteIcon className="w-4 h-4 text-[#01422e]" />}
              <span>{footerNoteText || '100% Pure Organic Living • Agrivedam Customer Assurance'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span>Questions? Email us at</span>
              <a
                href="mailto:care.agrivedam@gmail.com"
                className="text-[#01422e] font-bold underline"
              >
                care.agrivedam@gmail.com
              </a>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
