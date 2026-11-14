"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import {
  Award,
  ShieldCheck,
  Leaf,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Sun,
  Flame,
  Clock,
  Compass,
  Users,
  Check
} from 'lucide-react';

export default function AboutPage() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAbout() {
      try {
        const res = await api.getAboutContent();
        if (res.success && res.content) {
          setContent(res.content);
        }
      } catch (err) {
        console.error('Error loading about content:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAbout();
  }, []);

  const d = content || {
    bannerTag: 'OUR ROOTS OF PURITY',
    bannerTitle: 'Reviving Ancient Indian Pure Staples with Sacred Integrity',
    bannerSubtitle: 'Food is sacred vital energy. We eliminate industrial shortcuts and chemical adulterants to restore the golden standard of wholesome Indian nutrition.',
    bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
    
    // Mission & Vision
    missionTitle: 'Our Sacred Mission',
    missionText: 'To revive the uncompromised purity of traditional Indian agriculture, ensuring every home receives genuine traditional nourishment free from modern industrial contaminants.',
    visionTitle: 'Our Vision for Tomorrow',
    visionText: 'A world where ancient food wisdom and organic farming empower local agricultural families and nourish generations with vibrant, natural health.',

    // Purity Stats
    stat1Value: '100%',
    stat1Label: 'Unadulterated & Natural',
    stat2Value: '0%',
    stat2Label: 'Synthetic Preservatives',
    stat3Value: '1,400+',
    stat3Label: 'Organic Farming Families',
    stat4Value: 'NABL Certified',
    stat4Label: 'Batch-Wise Lab Verified',

    // Story
    storyTitle: 'Handcrafted From Sacred Farms to Your Kitchen',
    storyParagraph1: 'Agrivedam was born out of a deep reverence for classical Ayurvedic nutrition. Modern industrial processing strips grains of their germ, extracts essential oils from spices with chemical solvents, and adulterates cooking fats with palm oil.',
    storyParagraph2: 'We partner directly with sustainable smallholder organic farmers in Sehore, Gir, and Meghalaya. Our methods respect centuries of traditional wisdom—curd-churned bilona ghee, cold stone-milling at under 35°C, and sun-dried spice pounding.',
    storyImage: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1000&q=80',

    // Pillars
    pillar1Title: 'A2 Gir Cow Bilona Ghee',
    pillar1Description: 'Slow-cooked from cultured A2 curd churned with wooden bilonas. Danedar texture, rich in butyric acid and fat-soluble vitamins.',
    pillar1Image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
    pillar2Title: 'Stone-Ground Chakki Aata',
    pillar2Description: 'Cold milled on natural emery stones at ultra-low RPM. Preserves 100% of the wheat germ, bran fiber, and vital vitamins.',
    pillar2Image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
    pillar3Title: 'Cold-Pounded Pure Masale',
    pillar3Description: 'Sun-dried whole spices gently pounded in traditional mortars. Volatile essential oils and natural medicinal aromas are fully retained.',
    pillar3Image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',

    // 4-Step Process
    process1Title: 'Free-Range Indigenous Grazing',
    process1Desc: 'Native Gir cows graze freely on open pastures rich in indigenous herbs and grasses, with calves fed first.',
    process2Title: 'Earthen Pot Curd Culturing',
    process2Desc: 'Fresh milk is boiled gently over wood fire and naturally cultured into dahi using traditional heritage starter cultures.',
    process3Title: 'Bi-Directional Wooden Bilona',
    process3Desc: 'Cultured curd is churned at sunrise with hand-carved wooden bilonas to separate pure butter without heat.',
    process4Title: 'Slow Wood-Fire Clarification',
    process4Desc: 'Makkhan is slowly clarified in brass vessels on mild fire, producing golden, highly aromatic danedar ghee.',

    // Lab & Promise
    promiseTitle: 'Independent NABL Laboratory Verification on Every Batch',
    promiseDescription: 'Radical transparency is our founding principle. Scan the QR code on any glass jar or grain pouch to view the third-party NABL chemical and microbiological purity certificate.',
    promiseImage: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=800&q=80',

    // Founder Pledge
    founderNoteTitle: 'Our Solemn Pledge of Uncompromising Purity',
    founderNoteText: 'When you bring Agrivedam into your home, you are receiving food prepared exactly as our ancestors intended—untouched by shortcuts, chemicals, or greed. What we offer your family is what we proudly feed our own.',
    founderName: 'Agrivedam Custodians',
    founderRole: 'Guardians of Traditional Nutrition'
  };

  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen">
        
        {/* Hero Section */}
        <section className="relative py-14 sm:py-20 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto flex items-center justify-center">
              <Image
                src="/logo.png"
                alt="Agrivedam Logo"
                width={72}
                height={72}
                className="object-contain"
                priority
              />
            </div>
            
            <div>
              <span className="text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1.5 rounded-full border border-agri-gold/30 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>{d.bannerTag || 'OUR ROOTS OF PURITY'}</span>
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-[#01422e] leading-tight">
              {d.bannerTitle || 'Reviving Ancient Indian Vedic Staples with Sacred Integrity'}
            </h1>

            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-2xl mx-auto">
              {d.bannerSubtitle || 'Food is sacred vital energy. We eliminate industrial shortcuts and chemical adulterants to restore the golden standard of wholesome Indian nutrition.'}
            </p>
          </div>
        </section>

        {/* 4 Purity Stats Strip */}
        <section className="py-8 bg-[#f5efe6] border-y border-[#dfcbba]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="p-4 bg-white/70 rounded-2xl border border-[#dfcbba]/60 shadow-2xs">
                <span className="font-serif text-2xl sm:text-4xl font-extrabold text-[#01422e] block">
                  {d.stat1Value || '100%'}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-gray-700 mt-1 block uppercase tracking-wider">
                  {d.stat1Label || 'Unadulterated & Natural'}
                </span>
              </div>

              <div className="p-4 bg-white/70 rounded-2xl border border-[#dfcbba]/60 shadow-2xs">
                <span className="font-serif text-2xl sm:text-4xl font-extrabold text-emerald-800 block">
                  {d.stat2Value || '0%'}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-gray-700 mt-1 block uppercase tracking-wider">
                  {d.stat2Label || 'Synthetic Preservatives'}
                </span>
              </div>

              <div className="p-4 bg-white/70 rounded-2xl border border-[#dfcbba]/60 shadow-2xs">
                <span className="font-serif text-2xl sm:text-4xl font-extrabold text-[#01422e] block">
                  {d.stat3Value || '1,400+'}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-gray-700 mt-1 block uppercase tracking-wider">
                  {d.stat3Label || 'Organic Farming Families'}
                </span>
              </div>

              <div className="p-4 bg-white/70 rounded-2xl border border-[#dfcbba]/60 shadow-2xs">
                <span className="font-serif text-2xl sm:text-4xl font-extrabold text-agri-gold-dark block">
                  {d.stat4Value || 'NABL'}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-gray-700 mt-1 block uppercase tracking-wider">
                  {d.stat4Label || 'Batch-Wise Lab Verified'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Mission & Vision Section */}
        <section className="py-14 sm:py-20 bg-white border-b border-[#dfcbba]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
              
              {/* Mission Card */}
              <div className="p-8 sm:p-10 rounded-3xl bg-[#fcfaf7] border border-[#dfcbba] relative overflow-hidden shadow-2xs">
                <div className="w-12 h-12 rounded-2xl bg-agri-gold/25 text-[#01422e] flex items-center justify-center mb-5 shadow-2xs">
                  <Compass className="w-6 h-6 text-agri-gold-dark" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#01422e] mb-3">
                  {d.missionTitle || 'Our Sacred Mission'}
                </h3>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {d.missionText || 'To revive the uncompromised purity of traditional Indian agriculture, ensuring every home receives genuine Vedic nourishment free from modern industrial contaminants.'}
                </p>
              </div>

              {/* Vision Card */}
              <div className="p-8 sm:p-10 rounded-3xl bg-[#fcfaf7] border border-[#dfcbba] relative overflow-hidden shadow-2xs">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-5 shadow-2xs">
                  <Sun className="w-6 h-6 text-emerald-700" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#01422e] mb-3">
                  {d.visionTitle || 'Our Vision for Tomorrow'}
                </h3>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {d.visionText || 'A world where ancient food wisdom and organic farming empower local agricultural families and nourish generations with vibrant, natural health.'}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-14 sm:py-20 bg-[#fdfbf9]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              
              <div className="lg:col-span-6 relative aspect-4/3 rounded-3xl overflow-hidden shadow-xl border border-[#dfcbba]">
                <Image
                  src={d.storyImage || 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1000&q=80'}
                  alt="Organic Farmers"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 text-white text-xs font-medium">
                  Direct partnership with sustainable organic heritage farmers across India
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <span className="text-[11px] font-bold text-agri-gold-dark uppercase tracking-widest">
                  FARM-TO-KITCHEN HERITAGE
                </span>
                
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] leading-snug">
                  {d.storyTitle || 'Handcrafted From Sacred Farms to Your Kitchen'}
                </h2>

                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {d.storyParagraph1 || 'Agrivedam was born out of a deep reverence for classical Ayurvedic nutrition. Modern industrial processing strips grains of their germ, extracts essential oils from spices with chemical solvents, and adulterates cooking fats with palm oil.'}
                </p>

                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {d.storyParagraph2 || 'We partner directly with sustainable smallholder organic farmers in Sehore, Gir, and Meghalaya. Our methods respect centuries of Vedic wisdom—curd-churned bilona ghee, cold stone-milling at under 35°C, and sun-dried spice pounding.'}
                </p>

                <div className="pt-2 flex items-center gap-4 text-xs font-bold text-[#01422e]">
                  <span className="flex items-center gap-1.5 bg-[#f5efe6] px-3.5 py-1.5 rounded-full border border-[#dfcbba]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Direct Farmer Procurement</span>
                  </span>
                  <span className="flex items-center gap-1.5 bg-[#f5efe6] px-3.5 py-1.5 rounded-full border border-[#dfcbba]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Zero Chemical Solvents</span>
                  </span>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Traditional Preparation 4-Step Journey */}
        <section className="py-14 sm:py-20 bg-white border-y border-[#dfcbba]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
              <span className="text-[11px] font-bold text-agri-gold-dark uppercase tracking-widest">
                TIME-TESTED CRAFTSMANSHIP
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-2">
                The Sacred Preparation Cycle
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-2">
                Every batch follows strictly documented Ayurvedic guidelines to preserve vital prana and unadulterated nutrients.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="p-6 rounded-3xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3 relative">
                <span className="w-8 h-8 rounded-full bg-[#01422e] text-agri-gold text-xs font-bold flex items-center justify-center">
                  01
                </span>
                <h4 className="font-serif text-base font-bold text-[#01422e]">
                  {d.process1Title || 'Free-Range Indigenous Grazing'}
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {d.process1Desc || 'Native Gir cows graze freely on open pastures rich in indigenous herbs, with calves nourished first.'}
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3 relative">
                <span className="w-8 h-8 rounded-full bg-[#01422e] text-agri-gold text-xs font-bold flex items-center justify-center">
                  02
                </span>
                <h4 className="font-serif text-base font-bold text-[#01422e]">
                  {d.process2Title || 'Earthen Pot Curd Culturing'}
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {d.process2Desc || 'Fresh milk is boiled gently over wood fire and naturally cultured into dahi using traditional starter cultures.'}
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3 relative">
                <span className="w-8 h-8 rounded-full bg-[#01422e] text-agri-gold text-xs font-bold flex items-center justify-center">
                  03
                </span>
                <h4 className="font-serif text-base font-bold text-[#01422e]">
                  {d.process3Title || 'Bi-Directional Wooden Bilona'}
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {d.process3Desc || 'Cultured curd is churned at sunrise with hand-carved wooden bilonas to separate pure butter without friction heat.'}
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3 relative">
                <span className="w-8 h-8 rounded-full bg-[#01422e] text-agri-gold text-xs font-bold flex items-center justify-center">
                  04
                </span>
                <h4 className="font-serif text-base font-bold text-[#01422e]">
                  {d.process4Title || 'Slow Wood-Fire Clarification'}
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {d.process4Desc || 'Makkhan is slowly clarified in brass vessels on mild fire, producing golden, aromatic danedar ghee.'}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* 3 Core Product Pillars */}
        <section className="py-14 sm:py-20 bg-[#fdfbf9]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
              <span className="text-[11px] font-bold text-agri-gold-dark uppercase tracking-widest">
                THE THREE FOUNDATIONS
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-2">
                Our Trinity of Pure Staples
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Pillar 1 */}
              <div className="bg-white rounded-3xl overflow-hidden border border-[#dfcbba] shadow-2xs hover:shadow-md transition flex flex-col group">
                <div className="relative aspect-4/3 overflow-hidden bg-gray-50">
                  <Image
                    src={d.pillar1Image || 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80'}
                    alt={d.pillar1Title || 'Bilona Ghee'}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e] mb-2">
                      {d.pillar1Title || 'A2 Gir Cow Bilona Ghee'}
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {d.pillar1Description || 'Slow-cooked from cultured A2 curd churned with wooden bilonas. Danedar texture, rich in butyric acid.'}
                    </p>
                  </div>
                  <Link
                    href="/products?category=Pure%20Desi%20Ghee"
                    className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#01422e] hover:text-agri-gold-dark transition"
                  >
                    <span>Explore Pure Ghee</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Pillar 2 */}
              <div className="bg-white rounded-3xl overflow-hidden border border-[#dfcbba] shadow-2xs hover:shadow-md transition flex flex-col group">
                <div className="relative aspect-4/3 overflow-hidden bg-gray-50">
                  <Image
                    src={d.pillar2Image || 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80'}
                    alt={d.pillar2Title || 'Chakki Aata'}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e] mb-2">
                      {d.pillar2Title || 'Stone-Ground Chakki Aata'}
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {d.pillar2Description || 'Cold milled on natural emery stones at ultra-low RPM. Preserves 100% of the wheat germ and bran fiber.'}
                    </p>
                  </div>
                  <Link
                    href="/products?category=Chakki%20Fresh%20Aata"
                    className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#01422e] hover:text-agri-gold-dark transition"
                  >
                    <span>Explore Fresh Flours</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Pillar 3 */}
              <div className="bg-white rounded-3xl overflow-hidden border border-[#dfcbba] shadow-2xs hover:shadow-md transition flex flex-col group">
                <div className="relative aspect-4/3 overflow-hidden bg-gray-50">
                  <Image
                    src={d.pillar3Image || 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80'}
                    alt={d.pillar3Title || 'Organic Masale'}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e] mb-2">
                      {d.pillar3Title || 'Cold-Pounded Pure Masale'}
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {d.pillar3Description || 'Sun-dried whole spices gently pounded in traditional mortars. Volatile essential oils fully retained.'}
                    </p>
                  </div>
                  <Link
                    href="/products?category=Organic%20Masale"
                    className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#01422e] hover:text-agri-gold-dark transition"
                  >
                    <span>Explore Pure Spices</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* NABL Lab Purity Promise */}
        <section className="py-14 sm:py-20 bg-white border-y border-[#dfcbba]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              
              <div className="lg:col-span-6 space-y-4">
                <span className="text-[11px] font-bold text-agri-gold-dark uppercase tracking-widest">
                  RADICAL TRANSPARENCY
                </span>
                
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e]">
                  {d.promiseTitle || 'Independent NABL Laboratory Verification on Every Batch'}
                </h2>

                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {d.promiseDescription || 'Radical transparency is our founding principle. Scan the QR code on any glass jar or grain pouch to view the third-party NABL chemical and microbiological purity certificate.'}
                </p>

                <div className="pt-2 grid grid-cols-2 gap-3 text-xs text-gray-800 font-semibold">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Heavy Metal Tested</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Zero Preservatives</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Pesticide Residue Free</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>100% Genuine Origin</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 relative aspect-4/3 rounded-3xl overflow-hidden shadow-lg border border-[#dfcbba]">
                <Image
                  src={d.promiseImage || 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=800&q=80'}
                  alt="Lab Certificate"
                  fill
                  className="object-cover"
                />
              </div>

            </div>
          </div>
        </section>

        {/* Founder Pledge Card */}
        <section className="py-14 sm:py-20 bg-[#f5efe6]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-white flex items-center justify-center text-[#01422e] border border-[#dfcbba] shadow-2xs">
              <Award className="w-7 h-7 text-agri-gold-dark" />
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
              {d.founderNoteTitle || 'Our Solemn Pledge of Uncompromising Purity'}
            </h3>

            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-2xl mx-auto italic font-serif">
              &quot;{d.founderNoteText || 'When you bring Agrivedam into your home, you are receiving food prepared exactly as our ancestors intended—untouched by shortcuts, chemicals, or greed. What we offer your family is what we proudly feed our own.'}&quot;
            </p>

            <div className="pt-2">
              <p className="font-bold text-sm text-[#01422e]">{d.founderName || 'Agrivedam Custodians'}</p>
              <p className="text-[11px] text-gray-500">{d.founderRole || 'Guardians of Traditional Nutrition'}</p>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
