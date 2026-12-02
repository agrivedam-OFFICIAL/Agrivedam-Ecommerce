'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import { Truck, Clock, ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ShippingPolicyPage() {
  const [content, setContent] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadShipping() {
      try {
        const res = await api.getPolicies();
        if (res && res.shippingPolicy) {
          setContent(res.shippingPolicy);
          setUpdatedAt(res.updatedAt);
        }
      } catch (err) {
        console.error('Error loading shipping policy:', err);
      } finally {
        setLoading(false);
      }
    }
    loadShipping();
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
            <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center border border-sky-200">
              <Truck className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold text-agri-green uppercase tracking-widest bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-200">
              Delivery & Dispatch
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-agri-dark">
              Shipping & Delivery
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
              Learn about our safe tamper-proof packaging, dispatch timelines, and express nationwide delivery.
            </p>
            {updatedAt && (
              <p className="text-[11px] text-stone-400 font-medium">
                Last updated: {new Date(updatedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            )}
          </div>

          {/* Highlights Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-white p-5 rounded-2xl border border-[#dfcbba] text-center space-y-1.5">
              <Clock className="w-5 h-5 mx-auto text-agri-green" />
              <div className="font-bold text-xs text-agri-dark">24-Hour Dispatch</div>
              <div className="text-[11px] text-stone-500">Fresh batches packaged daily</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-[#dfcbba] text-center space-y-1.5">
              <ShieldCheck className="w-5 h-5 mx-auto text-agri-green" />
              <div className="font-bold text-xs text-agri-dark">Tamper-Proof Box</div>
              <div className="text-[11px] text-stone-500">Eco-cushioned glass & cloth bags</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-[#dfcbba] text-center space-y-1.5">
              <Truck className="w-5 h-5 mx-auto text-agri-green" />
              <div className="font-bold text-xs text-agri-dark">Pan-India Express</div>
              <div className="text-[11px] text-stone-500">Trackable via BlueDart & DTDC</div>
            </div>
          </div>

          {/* Content Card */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-sm">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm">
                Loading Shipping Policy...
              </div>
            ) : (
              <div className="prose prose-stone max-w-none text-stone-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
                {content || (
                  <p className="text-stone-500 italic">No shipping policy content available at this time.</p>
                )}
              </div>
            )}

            <div className="mt-12 pt-8 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-3">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-agri-green" />
                <span>Track live orders anytime at <Link href="/track" className="underline font-semibold text-agri-green">/track</Link></span>
              </div>
              <div>
                Need help? <a href="mailto:care.agrivedam@gmail.com" className="text-agri-green font-semibold underline">care.agrivedam@gmail.com</a>
              </div>
            </div>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
