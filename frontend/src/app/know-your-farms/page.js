"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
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
  Eye
} from 'lucide-react';

export default function KnowYourFarmsPage() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [inspectCert, setInspectCert] = useState(null);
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

  // 1. HERO CONTENT (PDF Spec - Dynamic with Fallbacks)
  const hero = d.knowYourFarmsHero || {
    tag: 'FROM OUR FARMS TO YOUR PLATE',
    title: 'Know Your Farms',
    subtitle: 'Discover the journey behind your everyday food.',
    ctaText: 'Explore our journey',
    ctaLink: '#journey',
    image: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1600&q=80'
  };

  // 2. WHERE GOODNESS BEGINS (PDF Spec - Dynamic with Fallbacks)
  const roots = d.rootsAndResponsibility || {
    tag: 'WHERE GOODNESS BEGINS',
    title: 'Where Goodness Begins',
    heading: 'Our Roots, Our Responsibility',
    text: 'At Agrivedam, our farms are not commercial factories — they are sacred living sanctuaries. We partner exclusively with certified organic generational farmers who treat the soil as mother earth. From ethical Ahimsa cow care where calves drink their fill first, to heritage seed preservation and chemical-free hand harvesting, every grain and drop of ghee carries pure life energy.',
    image: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1000&q=80'
  };

  // 3. OUR FARM-TO-PLATE JOURNEY (6 Milestones - PDF Spec)
  const journeySteps = Array.isArray(d.farmToPlateJourney) && d.farmToPlateJourney.length === 6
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

  // 4. MEET THE PEOPLE BEHIND YOUR FOOD (PDF Spec)
  const farmers = d.farmersStories || {
    title: 'Meet the People Behind Your Food',
    heading: 'Guardians of Natural Wisdom',
    description: 'Behind every harvest is a dedicated farming family preserving sustainable natural agriculture across Rajasthan, Gujarat, and Madhya Pradesh. Share real farmer stories, their locations and their role in bringing food to customers.',
    image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1000&q=80',
    farmers: [
      {
        name: 'Ramkishan Ji & Family',
        location: 'Shekhawati, Rajasthan',
        role: 'Desi Gir Cow Ahimsa Gaushala & Bilona Ghee',
        story: 'Caring for 80+ indigenous Gir cows in free-grazing natural pastures, practicing traditional sunrise clay pot bilona churning.'
      },
      {
        name: 'Devendra Patel',
        location: 'Sehore, Madhya Pradesh',
        role: 'Certified Sharbati & Khapli Wheat Cultivator',
        story: '3rd generation organic farmer cultivating unpolished ancient grains with zero synthetic chemical fertilizers or pesticides.'
      }
    ]
  };

  // 5. HOW YOUR FOOD IS MADE (4 Categories - PDF Spec)
  const productJourneys = Array.isArray(d.productJourneys) && d.productJourneys.length === 4
    ? d.productJourneys
    : [
        {
          category: 'Atta',
          title: 'Grain selection, milling and packing.',
          image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
          details: 'Heritage Sharbati and Khapli wheat grains are solar-dried, triple-sieved, and milled on slow emery stones below 35°C to preserve vital bran and wheat germ.'
        },
        {
          category: 'Ghee',
          title: 'Milk sourcing and preparation process.',
          image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
          details: 'Pure A2 milk is boiled over cow-dung embers, cultured into curd in clay handis, and churned bi-directionally with wooden bilonas at dawn.'
        },
        {
          category: 'Oils',
          title: 'Seed sourcing and extraction process.',
          image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80',
          details: 'Certified organic mustard, groundnut, and sesame seeds are slowly crushed in traditional wooden kohlus (lakdi ghani) without friction heat.'
        },
        {
          category: 'Pulses & Spices',
          title: 'Cleaning, sorting and preparation.',
          image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
          details: 'Native lentils and sun-dried spices are graded by hand, unpolished, and stone pounded in gentle mortar cycles to retain natural essential oils.'
        }
      ];

  // 6. QUALITY & TRANSPARENCY (PDF Spec)
  const qualityTransparency = Array.isArray(d.qualityTransparency) && d.qualityTransparency.length === 3
    ? d.qualityTransparency
    : [
        {
          title: 'Ingredient sourcing',
          description: 'Direct procurement from certified organic farmer clusters with complete soil and seed traceability.'
        },
        {
          title: 'Quality checks',
          description: 'Every consignment undergoes multi-parameter NABL lab analysis testing for zero pesticide residue.'
        },
        {
          title: 'Responsible packaging',
          description: 'Aroma-lock airtight glass jars and eco-friendly moisture-proof kraft liners.'
        }
      ];

  // 7. A CLOSER LOOK AT OUR FARMS (Video & 3 Gallery Photos - PDF Spec)
  const closerLook = d.farmCloserLook || {
    title: 'A Closer Look at Our Farms',
    subtitle: 'Experience the daily rhythm of our organic Gaushalas and sun-drenched harvest fields.',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
    coverImage: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      {
        url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
        title: 'Farm Harvest'
      },
      {
        url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
        title: 'Natural Fields'
      },
      {
        url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
        title: 'Organic Purity'
      }
    ]
  };

  // 8. CONVERSION (PDF Spec)
  const farmJourneyHeader = d.farmJourneyHeader || {
    tag: 'STEP-BY-STEP PROVENANCE',
    title: 'Our Farm-to-Plate Journey',
    subtitle: 'Every grain, pulse, and jar of ghee follows an unbroken sacred 6-stage protocol of organic integrity.'
  };

  const howFoodMadeHeader = d.howFoodMadeHeader || {
    tag: 'ARTISANAL VEDIC CRAFT',
    title: 'How Your Food Is Made',
    subtitle: 'Traditional craft, slow processes, and zero chemical shortcuts across all product lines.'
  };

  const qualitySectionHeader = d.qualitySectionHeader || {
    tag: 'ZERO ADULTERATION PLEDGE',
    title: 'Quality & Transparency',
    subtitle: 'Radical transparency from soil to seal. No hidden fillers, preservatives, or chemical solvents.',
    certTitle: 'Official Certifications & NABL Reports',
    certSubtitle: 'Verified National Accreditations & Chemical Test Certificates'
  };

  const conversion = d.farmConversion || {
    tag: 'EXPERIENCE VEDIC PURITY AT HOME',
    heading: 'Good Food Starts at the Source.',
    subtitle: 'Order fresh stone-ground flour, curd-churned bilona ghee, and cold-pressed oils harvested directly from our generational farms.',
    buttonText: 'Explore Our Products',
    buttonUrl: '/products'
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
          image: 'https://images.unsplash.com/photo-1589365278144-c9e705f843ba?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        },
        {
          id: 'cert_fssai',
          title: 'FSSAI Central Food Safety & Hygiene License',
          issuer: 'Food Safety and Standards Authority of India',
          certNumber: 'FSSAI Lic. No. 10022011000452',
          description: 'Government certified food standard ensuring hygienic handling, pure processing, and strict adherence to natural food safety standards.',
          image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        },
        {
          id: 'cert_nabl',
          title: 'NABL Accredited Chemical & Heavy Metal Lab Analysis',
          issuer: 'National Accreditation Board for Testing Laboratories',
          certNumber: 'NABL/TC-7892/LAB-2026',
          description: 'Independent laboratory test report confirming zero synthetic preservatives, no pesticide residue, and zero heavy metal contamination (<0.001 ppm).',
          image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        },
        {
          id: 'cert_gir',
          title: 'A2 Gir Cow Indigenous Breed & Ahimsa Dairy Certification',
          issuer: 'National Bureau of Animal Genetic Resources & Vedic Council',
          certNumber: 'NBAGR-A2-DESI-9921',
          description: 'Certified 100% pure indigenous Bos Indicus Gir cow lineage, cruelty-free pasture grazing, and traditional Ahimsa calves-first dairy protocol.',
          image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
          issuedYear: '2026'
        }
      ];

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#070d0a] text-gray-900 dark:text-gray-100 selection:bg-amber-100 selection:text-emerald-950 font-sans transition-colors">
        
        {/* ========================================================================= */}
        {/* SECTION 1: ULTRA-PREMIUM CINEMATIC HERO (PDF Page 1 & Page 3)              */}
        {/* ========================================================================= */}
        <section className="relative min-h-[580px] sm:min-h-[640px] lg:min-h-[720px] flex items-center justify-center overflow-hidden bg-[#012217] text-white">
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
            <div className="inline-flex items-center gap-2 px-4 sm:px-5 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-amber-400/30 text-amber-300 text-[10px] sm:text-xs font-bold tracking-[0.25em] uppercase mb-6 shadow-lg shadow-black/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{hero.tag}</span>
            </div>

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

              <a
                href="#documentary"
                className="inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm backdrop-blur-md border border-white/20 transition-all duration-300 hover:border-amber-400/40 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>Watch Documentary</span>
              </a>
            </div>

            {/* Floating Trust Metrics Strip Along Bottom of Hero */}
            <div className="mt-14 sm:mt-16 w-full max-w-4xl grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-6 border-t border-white/15">
              <div className="flex items-center justify-center gap-2 text-white/90 text-[11px] sm:text-xs font-semibold py-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>100% Chemical-Free</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-white/90 text-[11px] sm:text-xs font-semibold py-1">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <span>Ahimsa Desi Cow Grazing</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-white/90 text-[11px] sm:text-xs font-semibold py-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>NABL Batch Certified</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-white/90 text-[11px] sm:text-xs font-semibold py-1">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <span>Cold Hand Milled (&lt;35°C)</span>
              </div>
            </div>

          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 2: WHERE GOODNESS BEGINS (PDF Page 1 & Page 3)                    */}
        {/* ========================================================================= */}
        <section className="py-16 sm:py-24 lg:py-28 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-400 uppercase tracking-[0.25em] bg-emerald-50 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 mb-3">
              {roots.tag || 'OUR SACRED ORIGIN'}
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e] dark:text-emerald-200 tracking-tight">
              {roots.title}
            </h2>
          </div>

          <div className="bg-gradient-to-br from-white via-[#fdfcf9] to-[#f7f2e8] dark:from-[#111c16] dark:via-[#0e1712] dark:to-[#08100b] rounded-[32px] sm:rounded-[40px] p-6 sm:p-12 lg:p-16 border border-[#dfcbba]/70 dark:border-emerald-950/90 shadow-xl shadow-amber-950/5 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            
            {/* Left: Farm / Field Team Photography with Gold Double-Border Accent */}
            <div className="lg:col-span-6 relative">
              <div className="relative aspect-[4/3] rounded-[24px] sm:rounded-[32px] overflow-hidden border-2 border-white dark:border-emerald-900/60 shadow-2xl">
                <img
                  src={roots.image}
                  alt="Agrivedam Generational Farmers & Sacred Fields"
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                
                {/* Floating Farm Badge */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                  <div className="inline-flex items-center gap-2 bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 text-[10px] font-bold tracking-widest uppercase">
                    <Leaf className="w-3 h-3 text-amber-400" />
                    <span>FARM / FIELD TEAM</span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-200">
                    Sehore &amp; Shekhawati Clusters
                  </span>
                </div>
              </div>

              {/* Decorative Floating Seal */}
              <div className="hidden sm:flex absolute -bottom-5 -right-5 w-24 h-24 rounded-full bg-[#01422e] text-white border-4 border-white dark:border-[#111c16] shadow-xl items-center justify-center flex-col text-center p-2 z-10">
                <ShieldCheck className="w-6 h-6 text-[#ecac10] mb-0.5" />
                <span className="text-[8px] font-black uppercase tracking-wider text-amber-300 leading-tight">
                  100% PURE
                </span>
                <span className="text-[7px] text-emerald-100 font-bold uppercase tracking-wider">
                  VERIFIED
                </span>
              </div>
            </div>

            {/* Right: Thoughtful Editorial Storytelling */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-widest">
                <span className="w-6 h-[1.5px] bg-[#b58107]" />
                <span>SACRED STEWARDSHIP</span>
              </div>

              <h3 className="font-serif text-2xl sm:text-4xl font-extrabold text-[#01422e] dark:text-emerald-100 leading-snug">
                {roots.heading}
              </h3>

              <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed font-light">
                {roots.text}
              </p>

              {/* Editorial Quote Box */}
              <div className="p-5 rounded-2xl bg-[#faf6ed] dark:bg-emerald-950/40 border-l-4 border-[#b58107] dark:border-amber-500 space-y-1">
                <p className="font-serif italic text-xs sm:text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                  &ldquo;We treat our farm not as an industrial asset, but as mother earth herself. Food grown with love, patience, and solar blessing carries healing energy into your home.&rdquo;
                </p>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block pt-1">
                  — The Agrivedam Farmer Charter
                </span>
              </div>

              {/* Core Ethical Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[#01422e] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Non-GMO Heritage Seeds</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[#01422e] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Ahimsa Dairy Calves Fed First</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[#01422e] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Organic Rain-Fed Compost Soil</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[#01422e] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Zero Heavy Metals or Preservatives</span>
                </div>
              </div>

            </div>

          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 3: OUR FARM-TO-PLATE JOURNEY (6 Milestones - PDF Page 1 & 3)       */}
        {/* ========================================================================= */}
        <section id="journey" className="py-20 sm:py-28 bg-[#f5f0e6] dark:bg-[#0a140f] border-y border-[#dfcbba]/50 dark:border-emerald-950 relative overflow-hidden">
          {/* Subtle Ambient Background Patterns */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-200/20 dark:bg-emerald-900/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-200/20 dark:bg-emerald-950/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            
            <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-20">
              <span className="inline-block text-[10px] sm:text-xs font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-[0.25em] bg-white/70 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-amber-300/40 dark:border-emerald-800 mb-3">
                {farmJourneyHeader.tag || 'STEP-BY-STEP PROVENANCE'}
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#01422e] dark:text-emerald-200 tracking-tight">
                {farmJourneyHeader.title || 'Our Farm-to-Plate Journey'}
              </h2>
              <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
                {farmJourneyHeader.subtitle || 'Every grain, pulse, and jar of ghee follows an unbroken sacred 6-stage protocol of organic integrity.'}
              </p>
            </div>

            {/* 6 Milestone Cards: 3x2 on Desktop, 2x3 on Tablet, 1 on Mobile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {journeySteps.map((item, idx) => (
                <div
                  key={idx}
                  className="group relative bg-white dark:bg-[#121c17] rounded-[28px] p-7 sm:p-8 border border-[#e2d5c5] dark:border-emerald-950/80 shadow-md hover:shadow-2xl hover:border-amber-400/60 dark:hover:border-amber-400/50 transition-all duration-500 hover:-translate-y-2 flex flex-col justify-between overflow-hidden"
                >
                  {/* Subtle Top Gold Highlight Bar on Hover */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#ecac10] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  {/* Background Step Watermark */}
                  <div className="absolute -right-2 -bottom-4 text-7xl font-serif font-black text-stone-100 dark:text-emerald-950/30 select-none pointer-events-none group-hover:text-amber-100/50 dark:group-hover:text-emerald-950/50 transition-colors">
                    {item.step}
                  </div>

                  <div>
                    {/* Top Row: Milestone Step Number & Check Badge */}
                    <div className="flex items-center justify-between mb-6">
                      <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#01422e] to-[#036144] text-[#ecac10] font-serif font-black text-base flex items-center justify-center shadow-md shadow-[#01422e]/20 group-hover:scale-110 transition-transform">
                        {item.step}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-[#01422e] dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    </div>

                    {/* Step Title */}
                    <h3 className="font-serif text-xl font-bold text-[#01422e] dark:text-white mb-2.5 group-hover:text-[#b58107] dark:group-hover:text-amber-400 transition-colors">
                      {item.title}
                    </h3>

                    {/* Step Description */}
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-light">
                      {item.description}
                    </p>
                  </div>

                  {/* Bottom Assurance Micro-Pill */}
                  <div className="mt-6 pt-4 border-t border-gray-100 dark:border-emerald-950/60 flex items-center justify-between text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                    <span className="uppercase tracking-widest text-[9px] text-gray-400 dark:text-gray-500">STAGE 0{idx + 1} OF 06</span>
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3 h-3 text-[#b58107]" />
                      <span>Verified Standard</span>
                    </span>
                  </div>

                </div>
              ))}
            </div>

          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 4: MEET THE PEOPLE BEHIND YOUR FOOD (PDF Page 1 & Page 3)          */}
        {/* ========================================================================= */}
        <section className="py-20 sm:py-28 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          
          <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18">
            <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-400 uppercase tracking-[0.25em] bg-emerald-50 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 mb-3">
              {farmers.tag || 'REAL FARMER STORIES'}
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e] dark:text-emerald-200 tracking-tight">
              {farmers.title}
            </h2>
            <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
              {farmers.description}
            </p>
          </div>

          <div className="bg-white dark:bg-[#111c16] rounded-[32px] sm:rounded-[40px] p-6 sm:p-10 lg:p-14 border border-[#dfcbba]/70 dark:border-emerald-950 shadow-xl shadow-amber-950/5">
            
            {/* Top Spotlight: Portrait & Commitment */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-10 pb-10 border-b border-[#dfcbba]/50 dark:border-emerald-950">
              
              <div className="lg:col-span-5 relative aspect-[4/3] rounded-[24px] overflow-hidden border-2 border-white dark:border-emerald-900 shadow-xl">
                <img
                  src={farmers.image}
                  alt="Farmer & Field Team"
                  className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-white/20">
                  FARMER / TEAM PHOTO
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-widest">
                  <HeartHandshake className="w-4 h-4" />
                  <span>DIRECT FAIR-TRADE PARTNERSHIP</span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#01422e] dark:text-emerald-200">
                  {farmers.heading}
                </h3>
                <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed font-light">
                  {farmers.description}
                </p>
                <div className="p-4 rounded-2xl bg-[#fbf8f2] dark:bg-emerald-950/40 border border-[#dfcbba]/40 dark:border-emerald-900/50 flex items-center gap-3">
                  <ShieldCheck className="w-8 h-8 text-[#b58107] shrink-0" />
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    We ensure our farmer partners earn up to 40% above standard industrial APMC rates, incentivizing pure Vedic organic soil health over synthetic chemical volume.
                  </p>
                </div>
              </div>

            </div>

            {/* Individual Farmer Dossier Cards */}
            {Array.isArray(farmers.farmers) && farmers.farmers.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h4 className="font-serif font-bold text-lg text-[#01422e] dark:text-emerald-300">
                    {farmers.spotlightTitle || 'Spotlight: Organic Master Farmers'}
                  </h4>
                  <span className="text-xs text-gray-500 font-semibold">{farmers.spotlightBadge || 'Generational Artisans'}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {farmers.farmers.map((farmer, idx) => (
                    <div
                      key={idx}
                      className="p-6 rounded-[24px] bg-[#faf6ee] dark:bg-[#0c1611] border border-[#dfcbba]/70 dark:border-emerald-900/60 shadow-xs hover:shadow-md transition-shadow space-y-3 relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-widest bg-emerald-100/70 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full">
                            PRODUCER DOSSIER 0{idx + 1}
                          </span>
                          <h4 className="font-serif font-black text-xl text-[#01422e] dark:text-emerald-200 mt-2">
                            {farmer.name}
                          </h4>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-400 bg-white dark:bg-[#121c17] px-3 py-1 rounded-full border border-gray-200 dark:border-emerald-900">
                          <MapPin className="w-3.5 h-3.5 text-[#b58107]" />
                          <span>{farmer.location}</span>
                        </span>
                      </div>

                      <div className="inline-block px-3 py-1 rounded-xl bg-amber-100/70 dark:bg-amber-950/60 text-[#8e6504] dark:text-amber-300 text-xs font-bold">
                        {farmer.role}
                      </div>

                      <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-light pt-1">
                        &ldquo;{farmer.story}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 5: HOW YOUR FOOD IS MADE (4 Categories - PDF Page 2 & Page 3)      */}
        {/* ========================================================================= */}
        <section className="py-20 sm:py-28 bg-[#f5f0e6] dark:bg-[#0a140f] border-y border-[#dfcbba]/50 dark:border-emerald-950">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            
            <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-20">
              <span className="inline-block text-[10px] sm:text-xs font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-[0.25em] bg-white/70 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-amber-300/40 dark:border-emerald-800 mb-3">
                {howFoodMadeHeader.tag || 'ARTISANAL VEDIC CRAFT'}
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#01422e] dark:text-emerald-200 tracking-tight">
                {howFoodMadeHeader.title || 'How Your Food Is Made'}
              </h2>
              <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
                {howFoodMadeHeader.subtitle || 'Traditional craft, slow processes, and zero chemical shortcuts across all product lines.'}
              </p>
            </div>

            {/* 4 Process Cards: 2x2 Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {productJourneys.map((item, idx) => (
                <div
                  key={idx}
                  className="group bg-white dark:bg-[#121c17] rounded-[32px] border border-[#dfcbba]/80 dark:border-emerald-950/90 overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 flex flex-col justify-between hover:-translate-y-1"
                >
                  {/* Photo Header with Category Badge */}
                  <div className="relative aspect-[16/9] bg-stone-100 dark:bg-stone-900 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.category}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 bg-[#01422e] text-white text-[10px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-lg">
                      <Sparkles className="w-3 h-3 text-[#ecac10]" />
                      <span>{item.category} PROCESS</span>
                    </div>
                  </div>

                  {/* Process Details */}
                  <div className="p-7 sm:p-8 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif text-2xl font-bold text-[#01422e] dark:text-white group-hover:text-[#b58107] dark:group-hover:text-amber-400 transition-colors">
                        {item.category}
                      </h3>
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-1">
                        {item.title}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-light mt-2.5">
                        {item.details}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-emerald-950/60 flex items-center justify-between gap-2 text-xs font-bold text-[#01422e] dark:text-emerald-400">
                      <span className="text-gray-400 font-normal">Preparation Method</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCategoryCertModal({
                            open: true,
                            category: item.category || 'Category',
                            title: item.title || '',
                            certificates: Array.isArray(item.certificates) ? item.certificates : [],
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#ecac10] text-xs font-bold shadow-xs transition cursor-pointer active:scale-95 shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Certificates</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 6: QUALITY & TRANSPARENCY (PDF Page 2 & Page 3)                   */}
        {/* ========================================================================= */}
        <section className="py-20 sm:py-28 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          
          <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18">
            <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-400 uppercase tracking-[0.25em] bg-emerald-50 dark:bg-emerald-950/80 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 mb-3">
              {qualitySectionHeader.tag || 'ZERO ADULTERATION PLEDGE'}
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e] dark:text-emerald-200 tracking-tight">
              {qualitySectionHeader.title || 'Quality & Transparency'}
            </h2>
            <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
              {qualitySectionHeader.subtitle || 'Radical transparency from soil to seal. No hidden fillers, preservatives, or chemical solvents.'}
            </p>
          </div>

          {/* 3 Pillar Cards with Gold Gradient Radiance */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mb-14">
            {qualityTransparency.map((item, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#121c17] rounded-[28px] p-8 border border-[#dfcbba]/80 dark:border-emerald-950 shadow-md hover:shadow-xl hover:border-amber-400/60 dark:hover:border-emerald-700 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#01422e] to-[#036144] text-[#ecac10] flex items-center justify-center mb-6 shadow-md shadow-[#01422e]/20">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-bold text-[#b58107] dark:text-amber-400 uppercase tracking-widest block mb-1">
                    PILLAR 0{idx + 1}
                  </span>
                  <h3 className="font-serif text-xl font-bold text-[#01422e] dark:text-white mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed font-light">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 dark:border-emerald-950/60 flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>100% Traceable Standard</span>
                </div>
              </div>
            ))}
          </div>

          {/* Official Farm Certificates (Jaivik Bharat, FSSAI, NABL, Gir Cow) */}
          {certificates.length > 0 && (
            <div className="bg-gradient-to-br from-[#faf6ed] via-[#f7f2e6] to-[#f4ece0] dark:from-[#0c1611] dark:via-[#0e1913] dark:to-[#08100b] rounded-[36px] p-6 sm:p-10 lg:p-12 border border-[#dfcbba] dark:border-emerald-950 shadow-lg">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-[#dfcbba]/60 dark:border-emerald-950">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#01422e] text-[#ecac10] flex items-center justify-center shadow-md">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-serif font-black text-xl text-[#01422e] dark:text-emerald-200">
                      {qualitySectionHeader.certTitle || 'Official Certifications & NABL Reports'}
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {certificates.length} {qualitySectionHeader.certSubtitle || 'Verified National Accreditations & Chemical Test Certificates'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#b58107] dark:text-amber-400 flex items-center gap-1 bg-white/80 dark:bg-[#121c17] px-3.5 py-1.5 rounded-full border border-amber-300/40">
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Click any certificate to inspect full document</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {certificates.map((cert, idx) => (
                  <div
                    key={cert.id || idx}
                    onClick={() => setInspectCert(cert)}
                    className="group bg-white dark:bg-[#121c17] rounded-[24px] border border-[#dfcbba] dark:border-emerald-950 overflow-hidden cursor-pointer hover:shadow-xl hover:border-amber-400/60 transition-all duration-300 flex flex-col justify-between"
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
          )}

        </section>

        {/* ========================================================================= */}
        {/* SECTION 7: A CLOSER LOOK AT OUR FARMS (Documentary Video Cinema - PDF)    */}
        {/* ========================================================================= */}
        <section id="documentary" className="py-20 sm:py-28 bg-[#012217] text-white border-y border-[#013524] relative overflow-hidden">
          {/* Subtle Ambient Vignettes */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(236,172,16,0.12),transparent_70%)] pointer-events-none" />

          <div className="relative z-10 max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            
            <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
              <span className="inline-block text-[10px] sm:text-xs font-bold text-amber-300 uppercase tracking-[0.25em] bg-white/10 px-4 py-1.5 rounded-full border border-amber-400/30 mb-3 backdrop-blur-xs">
                {closerLook.tag || 'AGRIVEDAM FARM CINEMA'}
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                {closerLook.title}
              </h2>
              <p className="text-sm sm:text-base text-emerald-100/90 mt-3 font-light max-w-2xl mx-auto leading-relaxed">
                {closerLook.subtitle}
              </p>
            </div>

            {/* Main Documentary Video Player with Gold Pulsing Play Trigger */}
            <div className="relative aspect-[16/9] w-full mx-auto rounded-[32px] overflow-hidden border-2 border-amber-400/30 shadow-2xl shadow-black/60 mb-10 bg-black">
              {videoPlaying ? (
                <video
                  src={closerLook.videoUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="relative w-full h-full group cursor-pointer" onClick={() => setVideoPlaying(true)}>
                  <img
                    src={closerLook.coverImage}
                    alt="Farm Documentary Film"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-black/45 group-hover:bg-black/35 transition-colors flex flex-col items-center justify-center">
                    
                    {/* Glowing Pulsing Play Button */}
                    <div className="relative">
                      <div className="absolute -inset-3 rounded-full bg-[#ecac10]/30 animate-ping pointer-events-none" />
                      <button
                        type="button"
                        aria-label="Play Farm Documentary Video"
                        className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-[#ecac10] to-[#fbd668] text-[#012217] flex items-center justify-center shadow-2xl shadow-amber-500/50 hover:scale-110 active:scale-95 transition-transform duration-300 cursor-pointer"
                      >
                        <Play className="w-9 h-9 sm:w-11 sm:h-11 ml-1 text-[#012217] fill-[#012217]" />
                      </button>
                    </div>

                    <span className="text-white text-xs sm:text-sm font-black mt-4 uppercase tracking-[0.25em] drop-shadow-md">
                      PLAY DOCUMENTARY FILM (3 MIN)
                    </span>
                    <span className="text-emerald-200 text-xs font-light mt-1">
                      Experience the daily rhythm of our Gaushalas &amp; harvest fields
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 3 Real Farm Photography Gallery Tiles */}
            {Array.isArray(closerLook.gallery) && closerLook.gallery.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full mx-auto">
                {closerLook.gallery.slice(0, 3).map((item, idx) => (
                  <div
                    key={idx}
                    className="group relative aspect-[16/10] rounded-[24px] overflow-hidden border border-white/15 shadow-md"
                  >
                    <img
                      src={item.url}
                      alt={item.title || `Gallery Photo ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-white text-xs font-bold">
                      <span className="truncate">{item.title || `Authentic Harvest #${idx + 1}`}</span>
                      <span className="text-[10px] text-amber-300 uppercase tracking-widest bg-black/60 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/20">
                        PHOTO 0{idx + 1}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 8: ULTRA-PREMIUM CONVERSION BANNER (PDF Page 2 & Page 3)           */}
        {/* ========================================================================= */}
        <section className="bg-gradient-to-br from-[#012d1f] via-[#01422e] to-[#012217] text-white py-20 sm:py-28 text-center relative overflow-hidden">
          {/* Subtle Ambient Shimmer */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(236,172,16,0.15),transparent_60%)] pointer-events-none" />
          
          <div className="max-w-3xl mx-auto px-4 relative z-10 space-y-6">
            <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] text-amber-300 bg-white/10 px-4 py-1.5 rounded-full border border-amber-400/30 backdrop-blur-xs">
              {conversion.tag || 'EXPERIENCE VEDIC PURITY AT HOME'}
            </span>
            
            <h2 className="font-serif text-3xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight">
              {conversion.heading}
            </h2>

            <p className="text-sm sm:text-lg text-emerald-100/90 font-light max-w-xl mx-auto leading-relaxed">
              {conversion.subtitle || 'Order fresh stone-ground flour, curd-churned bilona ghee, and cold-pressed oils harvested directly from our generational farms.'}
            </p>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href={conversion.buttonUrl || '/products'}
                className="group relative inline-flex items-center gap-3 px-10 py-4 sm:py-4.5 rounded-full bg-gradient-to-r from-[#ecac10] via-[#f7c234] to-[#e5a208] hover:brightness-105 text-[#012217] font-black text-sm tracking-wide shadow-2xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
              >
                <span>{conversion.buttonText}</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="pt-6 flex items-center justify-center gap-6 text-xs text-emerald-200/80">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                <span>Pan-India Fresh Doorstep Delivery</span>
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>100% Unadulterated Guarantee</span>
              </span>
            </div>

          </div>
        </section>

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

      <Footer />
    </>
  );
}
