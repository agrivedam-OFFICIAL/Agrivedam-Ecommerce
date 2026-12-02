'use client';

import React from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { PackageCheck, ShieldCheck, Clock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ReturnsPolicyPage() {
  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen py-10 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="mb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 hover:text-agri-green transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
              <PackageCheck className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1.5 rounded-full border border-agri-gold/30">
              Purity Assurance
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#01422e]">
              Return Policy
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 max-w-xl mx-auto">
              Clear and transparent guidelines for returns and replacements of Agrivedam farm products.
            </p>
          </div>

          {/* Policy Content */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-xs space-y-6 text-gray-700 text-xs sm:text-sm leading-relaxed">
            <section className="space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">1. Perishable Food Items Notice</h2>
              <p>
                Due to the natural, preservative-free, and consumable nature of our Vedic pantry staples (A2 Bilona Ghee, fresh stone-ground flours, cold-pressed oils, organic spices), opened food packages are not eligible for routine physical return to maintain the highest food safety and hygienic integrity for all our customers.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-gray-100">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">2. 48-Hour Free Replacement Guarantee</h2>
              <p>
                If your parcel is received in a damaged condition, glass bottle leaking, seal tampered with, or wrong variant delivered, please notify us within <strong>48 hours of delivery</strong>. We will arrange a free immediate replacement delivered to your doorstep without requiring you to ship the compromised food item back.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-gray-100">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">3. Return Process for Non-Consumable Goods</h2>
              <p>
                For non-consumable traditional items (e.g., brass diyas, traditional churning tools, earthen vessels):
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Return window is 7 days from the date of physical delivery.</li>
                <li>Product must be unused, in original wooden/cardboard packaging with tags intact.</li>
                <li>Reverse pickup is arranged by our courier partners at zero cost to you.</li>
              </ul>
            </section>

            <section className="space-y-3 pt-4 border-t border-gray-100">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">4. Contact Support</h2>
              <p>
                Need help with a return or replacement? Contact our care desk:
                <br />
                WhatsApp / Phone: <span className="font-bold text-[#01422e]">+91 9610058300</span>
                <br />
                Email: <a href="mailto:care.agrivedam@gmail.com" className="font-bold text-[#01422e] underline">care.agrivedam@gmail.com</a>
              </p>
            </section>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
