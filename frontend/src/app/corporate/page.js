'use client';

import React from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { Building2, Award, Users, Mail, Phone, ShieldCheck, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function CorporatePage() {
  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen py-10 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="inline-block text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1.5 rounded-full border border-agri-gold/30">
              Corporate Governance & Enterprise
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e]">
              Corporate Information
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Agrivedam Foods Private Limited is committed to restoring pure, unadulterated Vedic nourishment across Indian households and institutions through direct farmer partnerships and pristine traditional processing.
            </p>
          </div>

          {/* Key Corporate Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e]">100% Native</h3>
              <p className="text-xs text-gray-600">Pure Indian Gir Cow Breeds & Traditional Churning Units</p>
            </div>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e]">NABL Tested</h3>
              <p className="text-xs text-gray-600">Zero Pesticides, Preservatives or Synthetic Adulterants</p>
            </div>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 text-center space-y-2 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-agri-gold-dark flex items-center justify-center border border-amber-200">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#01422e]">25,000+</h3>
              <p className="text-xs text-gray-600">Families Nourished Across Pan-India Tier 1 & 2 Cities</p>
            </div>
          </div>

          {/* Company Details & Compliance */}
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 sm:p-12 shadow-xs space-y-6">
            <h2 className="font-serif text-2xl font-bold text-[#01422e] border-b border-gray-100 pb-4">
              Registered Entity Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
              <div className="space-y-1">
                <span className="font-bold text-gray-900 block">Corporate Name:</span>
                <p className="text-gray-600">AGRIVEDAM FOODS PRIVATE LIMITED</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 block">Registered Office:</span>
                <p className="text-gray-600">Agrivedam Natural Organic Farmhouse, Near Vedic Gram, Jaipur, Rajasthan - 302001, India</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 block">Corporate Identification Number (CIN):</span>
                <p className="text-gray-600">U01111RJ2024PTC091244</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 block">FSSAI License Number:</span>
                <p className="text-gray-600">12224026000318 (Central & State Certified)</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 block">GSTIN Registration:</span>
                <p className="text-gray-600">08AABCA1234F1Z8</p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-gray-900 block">Enterprise Category:</span>
                <p className="text-gray-600">Agri-tech & Traditional Ayurvedic Nutrition</p>
              </div>
            </div>
          </div>

          {/* B2B & Institutional Enquiries Banner */}
          <div className="bg-gradient-to-br from-[#01422e] to-[#022c1f] rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
            <div className="space-y-2 text-center md:text-left">
              <span className="text-xs font-bold text-agri-gold uppercase tracking-widest">
                Bulk & Corporate Gifting
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold">
                Partner With Agrivedam for Enterprise Wellness
              </h3>
              <p className="text-xs sm:text-sm text-gray-200 max-w-xl">
                We supply authentic Bilona Ghee, cold-pressed oils, and festive gift hampers for corporate gifting, Ayurvedic clinics, and organic retail partners.
              </p>
            </div>

            <Link
              href="/contact"
              className="px-8 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-xl transition flex items-center gap-2 flex-shrink-0 cursor-pointer shadow-sm"
            >
              <span>Contact B2B Team</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
