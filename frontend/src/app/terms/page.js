'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import { FileText, CheckCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TermsOfServicePage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTerms() {
      try {
        const res = await api.getPolicies();
        if (res && res.termsOfService) {
          setContent(res.termsOfService);
          setUpdatedAt(res.updatedAt);
        }
      } catch (err) {
        console.error('Error loading terms of service:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTerms();
  }, []);

  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen py-10 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Breadcrumb / Back button */}
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 hover:text-agri-green transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-sm mb-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center border border-amber-200">
              <FileText className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold text-agri-green uppercase tracking-widest bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-200">
              Terms & Conditions
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-agri-dark">
              Terms of Service
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
              Please read these terms and conditions carefully before placing an order or using our services.
            </p>
            {updatedAt && (
              <p className="text-[11px] text-stone-400 font-medium">
                Last updated: {new Date(updatedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            )}
          </div>

          {/* Content Card */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-sm">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm">
                Loading Terms of Service...
              </div>
            ) : (
              <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
                {content || (
                  <p className="text-stone-500 italic">No terms of service content available at this time.</p>
                )}
              </div>
            )}

            <div className="mt-12 pt-8 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-agri-green" />
                <span>Legally Binding Digital Consumer Agreement</span>
              </div>
              <div>
                Questions? Email us at <a href="mailto:care.agrivedam@gmail.com" className="text-agri-green font-semibold underline">care.agrivedam@gmail.com</a>
              </div>
            </div>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
