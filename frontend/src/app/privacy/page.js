'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import { Shield, Lock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPolicy() {
      try {
        const res = await api.getPolicies();
        if (res && res.privacyPolicy) {
          setContent(res.privacyPolicy);
          setUpdatedAt(res.updatedAt);
        }
      } catch (err) {
        console.error('Error loading privacy policy:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPolicy();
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
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-agri-green flex items-center justify-center border border-emerald-100">
              <Shield className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold text-agri-green uppercase tracking-widest bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-200">
              Legal & Compliance
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-agri-dark">
              Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
              Your trust and digital privacy are as vital to us as the chemical-free purity of our organic staples.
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
                Loading Privacy Policy...
              </div>
            ) : (
              <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
                {content || (
                  <p className="text-stone-500 italic">No privacy policy content available at this time.</p>
                )}
              </div>
            )}

            <div className="mt-12 pt-8 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-agri-green" />
                <span>256-Bit SSL Encrypted & Certified Secure</span>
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
