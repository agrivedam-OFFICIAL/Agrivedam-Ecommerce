'use client';

import React from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { RefreshCw, CheckCircle2, Clock, ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function RefundPolicyPage() {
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
              <RefreshCw className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1.5 rounded-full border border-agri-gold/30">
              Customer Assurance
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#01422e]">
              Refund Policy
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 max-w-xl mx-auto">
              Our 100% Purity & Fair Refund Guarantee ensures that you never bear any risk when choosing Agrivedam farm-pure products.
            </p>
          </div>

          {/* Policy Content */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-xs space-y-6 text-gray-700 text-xs sm:text-sm leading-relaxed">
            <section className="space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">1. Eligibility for Refunds</h2>
              <p>
                At Agrivedam, every batch of A2 Gir Cow Bilona Ghee, stone-ground flours, and organic spices is prepared under pristine hygienic conditions. You are eligible for a full refund or free replacement under the following conditions:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Package or jar received broken, damaged, or leaking during transit.</li>
                <li>Product received is past its expiry date or batch seal was compromised.</li>
                <li>Incorrect item delivered that does not match your order invoice.</li>
                <li>Quality discrepancy verified with our customer care team within 48 hours of delivery.</li>
              </ul>
            </section>

            <section className="space-y-3 pt-4 border-t border-gray-100">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">2. Refund Processing Timelines</h2>
              <p>
                Once your refund request is approved:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Prepaid Orders (UPI, Netbanking, Cards):</strong> Refund is initiated within 24 hours and credited to the original source within 5 to 7 business days.</li>
                <li><strong>Cash on Delivery (COD):</strong> Our team will contact you to securely transfer the refund amount via NEFT/UPI within 3 business days.</li>
              </ul>
            </section>

            <section className="space-y-3 pt-4 border-t border-gray-100">
              <h2 className="font-serif text-xl font-bold text-[#01422e]">3. How to Request a Refund</h2>
              <p>
                To raise a refund request, simply write to us at <a href="mailto:care.agrivedam@gmail.com" className="font-bold text-[#01422e] underline">care.agrivedam@gmail.com</a> or WhatsApp our support line at <span className="font-bold text-[#01422e]">+91 9610058300</span> with your Order ID and photo/video of the issue.
              </p>
            </section>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
