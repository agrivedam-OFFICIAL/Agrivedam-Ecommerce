"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import {
  CERT_SLOT_COUNT,
  isSafeCertUrl,
  mergeKyfLayout,
  normalizeCertificateSlots,
} from '../../lib/knowYourFarmsLayout';
import {
  Sparkles,
  CheckCircle2,
  Play,
  ArrowRight,
  ShieldCheck,
  Award,
  ChevronRight,
  X,
  ZoomIn,
  Leaf,
  Layers,
  HeartHandshake,
  MapPin,
  Check,
  Shield,
  FileText,
  BadgeCheck,
  ExternalLink,
  Eye,
  Wheat,
  Sprout,
  FlaskConical,
  Download
} from 'lucide-react';

export default function KnowYourFarmsPage() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [inspectCert, setInspectCert] = useState(null);
  const [activeDocPreview, setActiveDocPreview] = useState(null);
  const [activeProcessVideo, setActiveProcessVideo] = useState(null);

  useEffect(() => {
    if (!activeProcessVideo) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveProcessVideo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeProcessVideo]);

  const getVideoEmbedUrl = (rawUrl) => {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      if (u.hostname.includes('youtube.com')) {
        const v = u.searchParams.get('v');
        if (v) return `https://www.youtube.com/embed/${v}?autoplay=1&rel=0`;
        const parts = u.pathname.split('/').filter(Boolean);
        if (parts[0] === 'shorts' && parts[1]) return `https://www.youtube.com/embed/${parts[1]}?autoplay=1&rel=0`;
        if (parts[0] === 'embed' && parts[1]) return `https://www.youtube.com/embed/${parts[1]}?autoplay=1&rel=0`;
      }
      if (u.hostname === 'youtu.be') {
        const id = u.pathname.replace(/^\/+/, '').split('/')[0];
        if (id) return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
      }
      if (u.hostname.includes('vimeo.com')) {
        const id = u.pathname.split('/').filter(Boolean).pop();
        if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}?autoplay=1`;
      }
    } catch {}
    return '';
  };
  const [categoryCertModal, setCategoryCertModal] = useState({
    open: false,
    category: '',
    title: '',
    certificates: [],
  });

  useEffect(() => {
    async function loadContent() {
      try {
        const res = await api.getAboutContent();
        if (res.success && res.content) {
          setContent(res.content);
        }
      } catch (err) {
        console.error('Error loading Know Your Farms content:', err);
      } finally {
        setLoading(false);
      }
    }
    loadContent();
  }, []);

  const d = content || {};

  // 1. HERO CONTENT (Dynamic with Fallbacks)
  const rawHero = d.knowYourFarmsHero || {};
  const hero = {
    tag: rawHero.tag || 'FROM OUR FARMS TO YOUR PLATE',
    title: rawHero.title || 'Know Your Farms',
    subtitle: rawHero.subtitle || 'Discover the journey behind your everyday food.',
    ctaText: rawHero.ctaText || 'Explore our journey',
    ctaLink: rawHero.ctaLink || '#journey',
    videoBtnText: rawHero.videoBtnText || 'Watch Farm Video',
    image: rawHero.image || '',
    trustPills: Array.isArray(rawHero.trustPills) && rawHero.trustPills.length > 0
      ? rawHero.trustPills
      : ['100% Chemical-Free', 'Ahimsa Desi Cow Grazing', 'NABL Batch Certified', 'Cold Hand Milled (<35°C)']
  };

  // 2. WHERE GOODNESS BEGINS (Wider Video Section - Dynamic with Fallbacks)
  const rawRoots = d.rootsAndResponsibility || {};
  const roots = {
    tag: rawRoots.tag || 'WHERE GOODNESS BEGINS',
    title: rawRoots.title || 'Where Goodness Begins',
    eyebrow: rawRoots.eyebrow || 'SACRED STEWARDSHIP',
    heading: rawRoots.heading || 'Our Roots, Our Responsibility',
    text: rawRoots.text || 'At Agrivedam, our farms are not commercial factories — they are sacred living sanctuaries. We partner exclusively with certified organic generational farmers who treat the soil as mother earth. From ethical Ahimsa cow care where calves drink their fill first, to heritage seed preservation and chemical-free hand harvesting, every grain and drop of ghee carries pure life energy.',
    videoUrl: rawRoots.videoUrl !== undefined
      ? rawRoots.videoUrl
      : '',
    image: rawRoots.image || '',
    videoBadge: rawRoots.videoBadge || 'FARM / FIELD VIDEO',
    videoCluster: rawRoots.videoCluster || 'Sehore & Shekhawati Clusters',
    quote: rawRoots.quote || 'We treat our farm not as an industrial asset, but as mother earth herself. Food grown with love, patience, and solar blessing carries healing energy into your home.',
    quoteAuthor: rawRoots.quoteAuthor || '— The Agrivedam Farmer Charter',
    highlights: Array.isArray(rawRoots.highlights) && rawRoots.highlights.length > 0
      ? rawRoots.highlights
      : [
          'Non-GMO Heritage Seeds',
          'Ahimsa Dairy Calves Fed First',
          'Organic Rain-Fed Compost Soil',
          'Zero Heavy Metals or Preservatives'
        ]
  };

  // 3. HOW YOUR FOOD IS MADE (Primary 4 + Admin Addable Cards)
  const howFoodMadeHeader = d.howFoodMadeHeader || {
    tag: 'ARTISANAL VEDIC CRAFT',
    title: 'How Your Food Is Made',
    subtitle: 'Traditional craft, slow processes, and zero chemical shortcuts across all product lines.'
  };

  const productJourneys = Array.isArray(d.productJourneys) && d.productJourneys.length > 0
    ? d.productJourneys
    : [
        {
          category: 'Atta',
          title: 'Grain selection, milling and packing.',
          image: '',
          details: 'Heritage Sharbati and Khapli wheat grains are solar-dried, triple-sieved, and milled on slow emery stones below 35°C to preserve vital bran and wheat germ.',
          certificates: []
        },
        {
          category: 'Ghee',
          title: 'Milk sourcing and preparation process.',
          image: '',
          details: 'Pure A2 milk is boiled over cow-dung embers, cultured into curd in clay handis, and churned bi-directionally with wooden bilonas at dawn.',
          certificates: []
        },
        {
          category: 'Oils',
          title: 'Seed sourcing and extraction process.',
          image: '',
          details: 'Certified organic mustard, groundnut, and sesame seeds are slowly crushed in traditional wooden kohlus (lakdi ghani) without friction heat.',
          certificates: []
        },
        {
          category: 'Pulses & Spices',
          title: 'Cleaning, sorting and preparation.',
          image: '',
          details: 'Native lentils and sun-dried spices are graded by hand, unpolished, and stone pounded in gentle mortar cycles to retain natural essential oils.',
          certificates: []
        }
      ];

  // 4. OUR FARM-TO-PLATE JOURNEY
  const farmJourneyHeader = d.farmJourneyHeader || {
    tag: 'STEP-BY-STEP PROVENANCE',
    title: 'Our Farm-to-Plate Journey',
    subtitle: 'Every grain, pulse, and jar of ghee follows an unbroken sacred 6-stage protocol of organic integrity.',
    verifiedBadge: 'Verified Standard'
  };

  const journeySteps = Array.isArray(d.farmToPlateJourney) && d.farmToPlateJourney.length > 0
    ? d.farmToPlateJourney
    : [
        {
          step: '01',
          title: 'Farm selection',
          description: 'Fertile chemical-free soil tested for zero pesticide residue and pure groundwater.'
        },
        {
          step: '02',
          title: 'Cultivation',
          description: 'Indigenous non-GMO heritage seeds nurtured with organic compost and solar warmth.'
        },
        {
          step: '03',
          title: 'Harvesting',
          description: 'Hand-picked at peak natural maturity with sacred Vedic rituals and care.'
        },
        {
          step: '04',
          title: 'Processing',
          description: 'Cold stone-milling below 35°C and wooden bilona churning in earthen clay pots.'
        },
        {
          step: '05',
          title: 'Quality checks',
          description: 'Strict batch-wise NABL accredited laboratory testing for 100% chemical-free purity.'
        },
        {
          step: '06',
          title: 'Packaging & delivery',
          description: 'Aroma-sealed food-grade packaging delivered fresh direct to conscious families.'
        }
      ];

  // 5. OFFICIAL CERTIFICATIONS & NABL REPORTS
  const qualitySectionHeader = d.qualitySectionHeader || {
    certTag: 'GOVERNMENT & LAB VERIFIED',
    certTitle: 'Official Certifications & NABL Reports',
    certSubtitle: 'Verified National Accreditations & Chemical Test Certificates',
    certHint: 'Click any certificate to inspect full document'
  };

  // 6. BOTTOM FARM VIDEO SECTION (Dynamic with Fallbacks)
  const rawCloserLook = d.farmCloserLook || {};
  const closerLook = {
    tag: rawCloserLook.tag !== undefined ? rawCloserLook.tag : 'AGRIVEDAM FARM CINEMA',
    title: rawCloserLook.title !== undefined ? rawCloserLook.title : 'A Closer Look at Our Farms',
    subtitle: rawCloserLook.subtitle !== undefined ? rawCloserLook.subtitle : 'Experience the daily rhythm of our organic Gaushalas and sun-drenched harvest fields.',
    videoUrl: rawCloserLook.videoUrl !== undefined
      ? rawCloserLook.videoUrl
      : '',
    coverImage: rawCloserLook.coverImage !== undefined ? rawCloserLook.coverImage : '',
    playLabel: rawCloserLook.playLabel !== undefined ? rawCloserLook.playLabel : 'PLAY DOCUMENTARY FILM',
    playSubtext: rawCloserLook.playSubtext !== undefined ? rawCloserLook.playSubtext : 'Experience the daily rhythm of our Gaushalas & harvest fields'
  };

  const certificates = Array.isArray(d.farmCertificates) && d.farmCertificates.length > 0
    ? d.farmCertificates
    : [
        {
          id: 'cert_jaivik',
          title: 'Jaivik Bharat & NPOP Organic Certification',
          issuer: 'Ministry of Commerce & Industry, Govt. of India',
          certNumber: 'NPOP/NAB/0014/IND-2024',
          description: 'Official national certification guaranteeing 100% chemical-free organic farming practices without synthetic pesticides or GM seeds.',
          image: '',
          issuedYear: '2026'
        },
        {
          id: 'cert_fssai',
          title: 'FSSAI Central Food Safety & Hygiene License',
          issuer: 'Food Safety and Standards Authority of India',
          certNumber: 'FSSAI Lic. No. 10022011000452',
          description: 'Government certified food standard ensuring hygienic handling, pure processing, and strict adherence to natural food safety standards.',
          image: '',
          issuedYear: '2026'
        },
        {
          id: 'cert_nabl',
          title: 'NABL Accredited Chemical & Heavy Metal Lab Analysis',
          issuer: 'National Accreditation Board for Testing Laboratories',
          certNumber: 'NABL/TC-7892/LAB-2026',
          description: 'Independent laboratory test report confirming zero synthetic preservatives, no pesticide residue, and zero heavy metal contamination (<0.001 ppm).',
          image: '',
          issuedYear: '2026'
        },
        {
          id: 'cert_gir',
          title: 'A2 Gir Cow Indigenous Breed & Ahimsa Dairy Certification',
          issuer: 'National Bureau of Animal Genetic Resources & Vedic Council',
          certNumber: 'NBAGR-A2-DESI-9921',
          description: 'Certified 100% pure indigenous Bos Indicus Gir cow lineage, cruelty-free pasture grazing, and traditional Ahimsa calves-first dairy protocol.',
          image: '',
          issuedYear: '2026'
        }
      ];

  const kyfLayout = mergeKyfLayout(d.knowYourFarmsLayout);

  const renderSection = (key) => {
    switch (key) {
      case 'hero':
        return (
          <section key="kyf-hero" className="relative min-h-[580px] sm:min-h-[640px] lg:min-h-[720px] flex items-center justify-center overflow-hidden bg-[#012217] text-white">
          {/* Subtle Ambient Vignettes & Gold Radial Glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(236,172,16,0.18),transparent_65%)] pointer-events-none z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#012217] via-[#012217]/60 to-transparent pointer-events-none z-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#012217]/95 via-[#012217]/70 to-[#012217]/90 pointer-events-none z-10" />

          {/* High-Resolution Farm Photograph Background */}
          <div className="absolute inset-0 z-0">
            <img
              src={hero.image}
              alt="Agrivedam Organic Farm Landscape"
              className="w-full h-full object-cover object-center scale-105 animate-subtle-zoom"
            />
          </div>

          <div className="relative z-20 max-w-[1500px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-20 sm:py-28 text-center flex flex-col items-center">
            
            {/* Elegant Luxury Gold Badge */}
            {hero.tag && (
              <div className="inline-flex items-center gap-2 px-4 sm:px-5 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-amber-400/30 text-amber-300 text-[10px] sm:text-xs font-bold tracking-[0.25em] uppercase mb-6 shadow-lg shadow-black/20">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span>{hero.tag}</span>
              </div>
            )}

            {/* Grand Editorial Headline */}
            <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight text-white max-w-4xl leading-[1.08] drop-shadow-md">
              {hero.title}
            </h1>

            {/* Subtitle with soft warmth */}
            <p className="mt-5 sm:mt-6 text-base sm:text-xl md:text-2xl text-emerald-100/90 font-light max-w-2xl leading-relaxed tracking-wide">
              {hero.subtitle}
            </p>

            {/* Primary Action Buttons */}
            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center gap-4">
              <a
                href={hero.ctaLink || '#journey'}
                className="group relative inline-flex items-center gap-3 px-8 sm:px-10 py-4 rounded-full bg-gradient-to-r from-[#ecac10] via-[#f7c234] to-[#e5a208] text-[#012217] font-black text-xs sm:text-sm tracking-wide shadow-xl shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
              >
                <span>{hero.ctaText}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>

              {hero.videoBtnText && (
                <a
                  href="#where-goodness-begins"
                  className="inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm backdrop-blur-md border border-white/20 transition-all duration-300 hover:border-amber-400/40 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>{hero.videoBtnText}</span>
                </a>
              )}
            </div>

            {/* Floating Trust Metrics Strip Along Bottom of Hero */}
            {hero.trustPills.length > 0 && (
              <div className="mt-14 sm:mt-16 w-full max-w-4xl grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-6 border-t border-white/15">
                {hero.trustPills.map((pill, idx) => (
                  <div key={idx} className="flex items-center justify-center gap-2 text-white/90 text-[11px] sm:text-xs font-semibold py-1">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${idx % 2 === 0 ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                    <span>{pill}</span>
                  </div>
                ))}
              </div>
            )}

          </div>
        </section>
        );

      case 'roots':
        return (
          <section key="kyf-roots" id="where-goodness-begins" className="py-14 sm:py-20 max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-14">
          
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
            {roots.tag && (
              <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-400 uppercase tracking-[0.25em] bg-emerald-50 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 mb-3">
                {roots.tag}
              </span>
            )}
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e] dark:text-emerald-200 tracking-tight">
              {roots.title}
            </h2>
          </div>

          <div className="bg-gradient-to-br from-white via-[#fdfcf9] to-[#f7f2e8] dark:from-[#111c16] dark:via-[#0e1712] dark:to-[#08100b] rounded-[28px] sm:rounded-[36px] p-5 sm:p-10 lg:p-12 border border-[#dfcbba]/70 dark:border-emerald-950/90 shadow-xl shadow-amber-950/5 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left (7 cols): Wide Farm Video Player */}
            <div className="lg:col-span-7 relative">
              <div className="relative aspect-video rounded-[20px] sm:rounded-[28px] overflow-hidden border-2 border-white dark:border-emerald-900/60 shadow-2xl bg-black">
                {roots.videoUrl ? (
                  <video
                    src={roots.videoUrl}
                    poster={roots.image || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={roots.image}
                    alt={roots.title || 'Agrivedam Sacred Farms'}
                    className="w-full h-full object-cover object-center"
                  />
                )}

                {/* Top Non-Blocking Floating Badges (so bottom video controls stay clear) */}
                {(roots.videoBadge || roots.videoCluster) && (
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-white pointer-events-none">
                    {roots.videoBadge && (
                      <div className="inline-flex items-center gap-1.5 bg-black/65 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 text-[10px] font-bold tracking-widest uppercase">
                        <Leaf className="w-3 h-3 text-amber-400" />
                        <span>{roots.videoBadge}</span>
                      </div>
                    )}
                    {roots.videoCluster && (
                      <span className="text-[10.5px] font-semibold text-emerald-100 bg-black/55 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 hidden sm:inline-block">
                        {roots.videoCluster}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right (5 cols): Editorial Storytelling */}
            <div className="lg:col-span-5 space-y-5">
              {roots.eyebrow && (
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-widest">
                  <span className="w-6 h-[1.5px] bg-[#b58107]" />
                  <span>{roots.eyebrow}</span>
                </div>
              )}

              <h3 className="font-serif text-2xl sm:text-3xl xl:text-4xl font-extrabold text-[#01422e] dark:text-emerald-100 leading-snug">
                {roots.heading}
              </h3>

              <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed font-light">
                {roots.text}
              </p>

              {/* Editorial Quote Box */}
              {(roots.quote || roots.quoteAuthor) && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#faf6ed] dark:bg-emerald-950/40 border-l-4 border-[#b58107] dark:border-amber-500 space-y-1">
                  {roots.quote && (
                    <p className="font-serif italic text-xs sm:text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                      &ldquo;{roots.quote}&rdquo;
                    </p>
                  )}
                  {roots.quoteAuthor && (
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block pt-1">
                      {roots.quoteAuthor}
                    </span>
                  )}
                </div>
              )}

              {/* Core Ethical Highlights */}
              {roots.highlights.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {roots.highlights.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[#01422e] dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </section>
        );

      case 'howMade':
        return (
          <section key="kyf-how-made" id="how-made" className="py-14 sm:py-20 bg-[#f5f0e6] dark:bg-[#0a140f] border-y border-[#dfcbba]/50 dark:border-emerald-950">
          <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            
            <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
              {howFoodMadeHeader.tag && (
                <span className="inline-block text-[10px] sm:text-xs font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-[0.25em] bg-white/70 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-amber-300/40 dark:border-emerald-800 mb-3">
                  {howFoodMadeHeader.tag}
                </span>
              )}
              <h2 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#01422e] dark:text-emerald-200 tracking-tight">
                {howFoodMadeHeader.title || 'How Your Food Is Made'}
              </h2>
              {howFoodMadeHeader.subtitle && (
                <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
                  {howFoodMadeHeader.subtitle}
                </p>
              )}
            </div>

            {/* Compact Responsive Grid: 4 Cards per Row on Laptop/Desktop (auto-wraps extra cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {productJourneys.map((item, idx) => {
                const slotsWithMeta = normalizeCertificateSlots(item.certificateLinks).map(
                  (slot, sIdx) => ({ ...slot, slotIndex: sIdx })
                );
                const activeSlots = slotsWithMeta.filter((slot) => isSafeCertUrl(slot.url));
                const INGREDIENT_ICONS = [Wheat, Leaf, Sprout, Wheat, Leaf];

                return (
                <div
                  key={idx}
                  className="group bg-white dark:bg-[#121c17] rounded-2xl border border-[#dfcbba]/80 dark:border-emerald-950/90 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between hover:-translate-y-1"
                >
                  {/* Compact Image Header */}
                  <div className="relative aspect-[16/10] bg-stone-100 dark:bg-stone-900 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.category}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1 bg-[#01422e] text-white text-[9.5px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow">
                      <Sparkles className="w-2.5 h-2.5 text-[#ecac10]" />
                      <span>{item.category}</span>
                    </div>
                  </div>

                  {/* Compact Card Content */}
                  <div className="p-4 sm:p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#01422e] dark:text-white group-hover:text-[#b58107] dark:group-hover:text-amber-400 transition-colors leading-snug">
                        {item.category}
                      </h3>

                      {/* 6 Independently Editable Certificate & Lab Report Buttons directly below image & name */}
                      {activeSlots.length > 0 && (
                        <ul className="mt-3 divide-y divide-[#01422E]/10 dark:divide-emerald-950">
                          {activeSlots.map((slot) => {
                            const isLabRow = slot.slotIndex === CERT_SLOT_COUNT - 1;
                            const IconComp = isLabRow
                              ? FlaskConical
                              : INGREDIENT_ICONS[slot.slotIndex % INGREDIENT_ICONS.length];
                            const labelText =
                              slot.name || (isLabRow ? 'Lab Test Report' : `Ingredient ${slot.slotIndex + 1}`);
                            const btnText =
                              slot.buttonLabel || (isLabRow ? 'View Report' : 'View Certificate');
                            const isPdf = slot.url.split('?')[0].toLowerCase().endsWith('.pdf');
                            return (
                              <li
                                key={slot.id || slot.slotIndex}
                                className={`py-2 flex items-center justify-between gap-2 ${
                                  isLabRow
                                    ? 'pt-2.5 mt-1 border-t-2 border-[#01422E]/20 dark:border-emerald-800'
                                    : ''
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-7 h-7 rounded-lg bg-[#f5efe6] dark:bg-[#0c1410] text-[#01422E] dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                                    <IconComp className="w-3.5 h-3.5" strokeWidth={1.8} />
                                  </span>
                                  <span className={`text-xs truncate ${isLabRow ? 'font-bold text-[#01422E] dark:text-[#EEDCCD]' : 'font-semibold text-gray-800 dark:text-gray-200'}`}>
                                    {labelText}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveDocPreview({
                                      title: `${item.category ? `${item.category} — ` : ''}${labelText}`,
                                      url: slot.url,
                                      isPdf,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#01422E] hover:bg-[#025a3f] text-[#F5B91E] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-xs transition active:scale-95 cursor-pointer"
                                >
                                  <FileText className="w-3 h-3 text-[#F5B91E]" />
                                  <span>{btnText}</span>
                                  <ChevronRight className="w-3 h-3 text-[#F5B91E]" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-2 leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11.5px] text-gray-600 dark:text-gray-400 leading-relaxed font-light mt-1.5">
                        {item.details}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-gray-100 dark:border-emerald-950/60 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveProcessVideo({
                            title: `${item.category ? `${item.category} — ` : ''}Process`,
                            url: String(item.processVideoUrl || '').trim(),
                            poster: item.image || '',
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] text-xs font-bold shadow-xs transition cursor-pointer active:scale-95"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Process</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>

          </div>
        </section>
        );

      case 'journey':
        return (
          <section key="kyf-journey" id="journey" className="py-14 sm:py-20 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 relative overflow-hidden">
          <div className="relative z-10">
            
            <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
              {farmJourneyHeader.tag && (
                <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-400 uppercase tracking-[0.25em] bg-emerald-50 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 mb-3">
                  {farmJourneyHeader.tag}
                </span>
              )}
              <h2 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#01422e] dark:text-emerald-200 tracking-tight">
                {farmJourneyHeader.title || 'Our Farm-to-Plate Journey'}
              </h2>
              {farmJourneyHeader.subtitle && (
                <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
                  {farmJourneyHeader.subtitle}
                </p>
              )}
            </div>

            {/* Milestone Cards: 3x2 on Desktop, 2x3 on Tablet, 1 on Mobile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {journeySteps.map((item, idx) => (
                <div
                  key={idx}
                  className="group relative bg-white dark:bg-[#121c17] rounded-[24px] p-6 sm:p-7 border border-[#e2d5c5] dark:border-emerald-950/80 shadow-md hover:shadow-xl hover:border-amber-400/60 dark:hover:border-amber-400/50 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#ecac10] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="absolute -right-2 -bottom-4 text-7xl font-serif font-black text-stone-100 dark:text-emerald-950/30 select-none pointer-events-none group-hover:text-amber-100/50 dark:group-hover:text-emerald-950/50 transition-colors">
                    {item.step || String(idx + 1).padStart(2, '0')}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#01422e] to-[#036144] text-[#ecac10] font-serif font-black text-sm flex items-center justify-center shadow-md shadow-[#01422e]/20 group-hover:scale-105 transition-transform">
                        {item.step || String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-[#01422e] dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    </div>

                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e] dark:text-white mb-2 group-hover:text-[#b58107] dark:group-hover:text-amber-400 transition-colors">
                      {item.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-light">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-gray-100 dark:border-emerald-950/60 flex items-center justify-between text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                    <span className="uppercase tracking-widest text-[9px] text-gray-400 dark:text-gray-500">
                      STAGE {String(idx + 1).padStart(2, '0')} OF {String(journeySteps.length).padStart(2, '0')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3 h-3 text-[#b58107]" />
                      <span>{farmJourneyHeader.verifiedBadge || 'Verified Standard'}</span>
                    </span>
                  </div>

                </div>
              ))}
            </div>

          </div>
        </section>
        );

      case 'certifications':
        return certificates.length > 0 ? (
          <section key="kyf-certifications" id="certifications" className="py-14 sm:py-20 bg-[#f5f0e6] dark:bg-[#0a140f] border-t border-[#dfcbba]/50 dark:border-emerald-950">
            <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <div className="bg-white dark:bg-[#111c16] rounded-[32px] p-6 sm:p-10 border border-[#dfcbba] dark:border-emerald-950 shadow-lg">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-[#dfcbba]/60 dark:border-emerald-950">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#01422e] text-[#ecac10] flex items-center justify-center shadow-md shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      {qualitySectionHeader.certTag && (
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#b58107] dark:text-amber-400 block mb-0.5">
                          {qualitySectionHeader.certTag}
                        </span>
                      )}
                      <h2 className="font-serif font-black text-2xl sm:text-3xl text-[#01422e] dark:text-emerald-200">
                        {qualitySectionHeader.certTitle || 'Official Certifications & NABL Reports'}
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {certificates.length} {qualitySectionHeader.certSubtitle || 'Verified National Accreditations & Chemical Test Certificates'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#b58107] dark:text-amber-400 flex items-center gap-1.5 bg-[#faf6ee] dark:bg-[#121c17] px-3.5 py-1.5 rounded-full border border-amber-300/40 shrink-0 self-start sm:self-center">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>{qualitySectionHeader.certHint || 'Click any certificate to inspect full document'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {certificates.map((cert, idx) => (
                    <div
                      key={cert.id || idx}
                      onClick={() => setInspectCert(cert)}
                      className="group bg-[#fcfbf9] dark:bg-[#121c17] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 overflow-hidden cursor-pointer hover:shadow-xl hover:border-amber-400/60 transition-all duration-300 flex flex-col justify-between"
                    >
                      <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-900 overflow-hidden">
                        <img
                          src={cert.image}
                          alt={cert.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5 backdrop-blur-2xs">
                          <ZoomIn className="w-4 h-4 text-[#ecac10]" />
                          <span>Inspect Full License</span>
                        </div>
                        <div className="absolute top-2.5 left-2.5 bg-[#01422e] text-white text-[9px] font-bold px-2.5 py-0.5 rounded-full shadow-md">
                          {cert.certNumber || 'Official License'}
                        </div>
                      </div>
                      
                      <div className="p-4 space-y-1">
                        <p className="text-xs font-bold text-gray-900 dark:text-gray-100 line-clamp-1 group-hover:text-[#01422e] dark:group-hover:text-emerald-300 transition-colors">
                          {cert.title}
                        </p>
                        <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                          {cert.issuer}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-1 leading-relaxed">
                          {cert.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          </section>
        ) : null;

      case 'documentary':
        return (closerLook.videoUrl || closerLook.coverImage) ? (
          <section key="kyf-documentary" id="documentary" className="py-12 sm:py-16 bg-[#012217] text-white border-t border-[#013524] relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(236,172,16,0.12),transparent_65%)] pointer-events-none" />

            <div className="relative z-10 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="rounded-[24px] sm:rounded-[32px] bg-[#022c1e]/85 border border-amber-400/20 shadow-2xl p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center backdrop-blur-xs">
                
                {/* Left Column: Compact Editorial Copy & Play Action */}
                <div className="lg:col-span-5 space-y-4 text-center lg:text-left">
                  {closerLook.tag && (
                    <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-amber-300 uppercase tracking-[0.22em] bg-white/10 px-3.5 py-1 rounded-full border border-amber-400/30">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>{closerLook.tag}</span>
                    </span>
                  )}

                  {closerLook.title && (
                    <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-snug">
                      {closerLook.title}
                    </h2>
                  )}

                  {closerLook.subtitle && (
                    <p className="text-xs sm:text-sm text-emerald-100/85 font-light leading-relaxed max-w-xl mx-auto lg:mx-0">
                      {closerLook.subtitle}
                    </p>
                  )}

                  {(closerLook.playLabel || closerLook.playSubtext) && (
                    <div className="pt-2 flex flex-col sm:flex-row lg:flex-col items-center lg:items-start gap-2.5">
                      {closerLook.videoUrl && closerLook.playLabel && (
                        <button
                          type="button"
                          onClick={() => setVideoPlaying(true)}
                          className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#ecac10] to-[#f7c234] hover:brightness-105 text-[#012217] font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-[#012217] text-[#012217]" />
                          <span>{closerLook.playLabel}</span>
                        </button>
                      )}
                      {closerLook.playSubtext && (
                        <span className="text-[11px] text-emerald-200/80 font-light">
                          {closerLook.playSubtext}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: Proportional Framed Video Player */}
                <div className="lg:col-span-7">
                  <div className="relative aspect-video w-full max-w-[700px] mx-auto rounded-2xl overflow-hidden border border-amber-400/35 shadow-2xl shadow-black/50 bg-black">
                    {videoPlaying && closerLook.videoUrl ? (
                      <video
                        src={closerLook.videoUrl}
                        poster={closerLook.coverImage || undefined}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : closerLook.coverImage ? (
                      <div
                        className="relative w-full h-full group cursor-pointer"
                        onClick={() => closerLook.videoUrl && setVideoPlaying(true)}
                      >
                        <img
                          src={closerLook.coverImage}
                          alt={closerLook.title || 'Farm Video'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors flex flex-col items-center justify-center p-4 text-center">
                          <div className="relative">
                            <div className="absolute -inset-2.5 rounded-full bg-[#ecac10]/30 animate-ping pointer-events-none" />
                            <button
                              type="button"
                              aria-label="Play Farm Video"
                              className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-tr from-[#ecac10] to-[#fbd668] text-[#012217] flex items-center justify-center shadow-2xl shadow-amber-500/50 hover:scale-110 active:scale-95 transition-transform duration-300 cursor-pointer"
                            >
                              <Play className="w-6 h-6 sm:w-7 sm:h-7 ml-0.5 text-[#012217] fill-[#012217]" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <video
                        src={closerLook.videoUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>

              </div>
            </div>
          </section>
        ) : null;

      default:
        return null;
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#070d0a] text-gray-900 dark:text-gray-100 selection:bg-amber-100 selection:text-emerald-950 font-sans transition-colors">
        {kyfLayout.sectionOrder.map((key) =>
          kyfLayout.visibility[key] !== false ? renderSection(key) : null
        )}
      </main>

      {/* ========================================================================= */}
      {/* CERTIFICATE INSPECT MODAL (ENLARGED & ACCREDITED)                         */}
      {/* ========================================================================= */}
      {inspectCert && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-[#121c17] rounded-[32px] max-w-2xl w-full p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto border border-[#dfcbba] dark:border-emerald-900 shadow-2xl">
            
            <button
              onClick={() => setInspectCert(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-stone-100 dark:bg-stone-800 text-gray-600 dark:text-gray-300 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer transition"
              aria-label="Close Inspection Modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-3 py-1 rounded-full uppercase tracking-wider border border-emerald-200 dark:border-emerald-800">
                {inspectCert.certNumber || 'Official Government Certification'}
              </span>
              <h3 className="font-serif text-2xl font-bold text-[#01422e] dark:text-emerald-200 mt-2">
                {inspectCert.title}
              </h3>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                Accreditation Authority: {inspectCert.issuer}
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#dfcbba] dark:border-emerald-900 mb-4 bg-stone-50 dark:bg-stone-900 shadow-inner">
              <img
                src={inspectCert.image}
                alt={inspectCert.title}
                className="w-full h-auto object-contain max-h-[50vh] mx-auto p-2"
              />
            </div>

            <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-light">
              {inspectCert.description}
            </p>

            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-emerald-900/60 flex items-center justify-between text-xs">
              <span className="text-gray-500">Issued / Valid Year: {inspectCert.issuedYear || '2026'}</span>
              <button
                type="button"
                onClick={() => setInspectCert(null)}
                className="px-4 py-2 rounded-xl bg-[#01422e] text-white font-bold text-xs hover:bg-[#025a3f] transition cursor-pointer"
              >
                Close Document
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CATEGORY CERTIFICATES LIST MODAL (HOW YOUR FOOD IS MADE - 4 CATEGORIES)   */}
      {/* ========================================================================= */}
      {categoryCertModal.open && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-5 backdrop-blur-xs animate-fadeIn"
          onClick={() => setCategoryCertModal({ open: false, category: '', title: '', certificates: [] })}
        >
          <div
            className="bg-white dark:bg-[#121c17] rounded-[28px] max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-[#dfcbba] dark:border-emerald-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 sm:px-7 sm:py-5 bg-[#01422e] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#ecac10] block">
                  Official Category Certificates (PDF)
                </span>
                <h3 className="font-serif font-bold text-xl sm:text-2xl text-white truncate mt-0.5">
                  {categoryCertModal.category} — Certificates ({categoryCertModal.certificates.length})
                </h3>
                {categoryCertModal.title && (
                  <p className="text-[11px] text-emerald-100/80 truncate mt-0.5">
                    {categoryCertModal.title}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCategoryCertModal({ open: false, category: '', title: '', certificates: [] })}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer shrink-0"
                aria-label="Close Certificates Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Certificates Body (Shows all 10, 15, or more certificates cleanly) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-3 bg-[#fcfbf9] dark:bg-[#0d1712]">
              {categoryCertModal.certificates.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <FileText className="w-10 h-10 text-gray-300 dark:text-emerald-800 mx-auto" />
                  <p className="font-serif font-bold text-sm text-gray-700 dark:text-gray-300">
                    No certificates available for {categoryCertModal.category} yet.
                  </p>
                  <p className="text-xs text-gray-500">
                    Certificates uploaded by Agrivedam will appear here for inspection.
                  </p>
                </div>
              ) : (
                categoryCertModal.certificates.map((cert, idx) => (
                  <div
                    key={cert.id || idx}
                    className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#121c17] border border-[#dfcbba]/80 dark:border-emerald-900 shadow-2xs hover:border-agri-gold transition"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-[#f5efe6] dark:bg-emerald-950 border border-[#dfcbba] dark:border-emerald-800 text-[#01422e] dark:text-[#ecac10] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                        #{idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif font-bold text-sm text-[#01422e] dark:text-emerald-200 truncate">
                          {cert.title || `Certificate #${idx + 1}`}
                        </h4>
                      </div>
                    </div>

                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] text-xs font-bold shadow-xs transition shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </a>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 bg-white dark:bg-[#121c17] border-t border-gray-100 dark:border-emerald-900 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                {categoryCertModal.certificates.length} PDF Certificate(s) Listed
              </span>
              <button
                type="button"
                onClick={() => setCategoryCertModal({ open: false, category: '', title: '', certificates: [] })}
                className="px-5 py-2 rounded-xl bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Document Viewer Modal (Certificate / Lab Test Report) */}
      {activeDocPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDocPreview.title}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6"
          onClick={() => setActiveDocPreview(null)}
        >
          <div
            className="bg-white dark:bg-[#121c17] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#01422E] text-white flex items-center justify-between gap-3">
              <h3 className="font-heading font-bold text-sm sm:text-base text-[#F5B91E] truncate">
                {activeDocPreview.title}
              </h3>
              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={activeDocPreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open</span>
                </a>
                <a
                  href={activeDocPreview.url}
                  download
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5B91E] text-[#01422E] text-xs font-bold hover:brightness-105"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveDocPreview(null)}
                  aria-label="Close document viewer"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-stone-100 dark:bg-[#0c1410] overflow-auto flex items-center justify-center p-2 sm:p-4 min-h-[60vh]">
              {activeDocPreview.isPdf ? (
                <iframe
                  src={activeDocPreview.url}
                  title={activeDocPreview.title}
                  className="w-full h-[72vh] rounded-lg border border-gray-200 bg-white"
                />
              ) : (
                <img
                  src={activeDocPreview.url}
                  alt={activeDocPreview.title}
                  className="max-w-full max-h-[74vh] object-contain rounded-lg shadow bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Process Video Popup Modal */}
      {activeProcessVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeProcessVideo.title}
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActiveProcessVideo(null)}
        >
          <div
            className="bg-[#012217] rounded-2xl border border-[#ecac10]/35 shadow-2xl w-full max-w-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#01422e] text-white flex items-center justify-between gap-3">
              <h3 className="font-heading font-bold text-sm sm:text-base text-[#ecac10] truncate">
                {activeProcessVideo.title}
              </h3>
              <button
                type="button"
                onClick={() => setActiveProcessVideo(null)}
                aria-label="Close video popup"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black flex items-center justify-center">
              {(() => {
                const rawUrl = String(activeProcessVideo.url || '').trim();
                const embedUrl = getVideoEmbedUrl(rawUrl);
                if (embedUrl) {
                  return (
                    <iframe
                      src={embedUrl}
                      title={activeProcessVideo.title}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  );
                }
                if (rawUrl && isSafeCertUrl(rawUrl)) {
                  return (
                    <video
                      src={rawUrl}
                      poster={activeProcessVideo.poster || undefined}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  );
                }
                return (
                  <p className="text-sm text-emerald-100/80 px-6 text-center">
                    Process video has not been uploaded yet for this product.
                  </p>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
