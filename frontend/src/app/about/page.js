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
  Video,
  Image as ImageIcon,
  ArrowRight,
  ShieldCheck,
  RefreshCw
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
    aboutTag: 'ABOUT AGRIVEDAM',
    aboutTitle: 'Pure Farm-to-Kitchen Vedic Nutrition',
    aboutSubtitle: 'Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.',
    aboutStory: 'Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens. We bring back authentic single-origin Vedic Bilona Ghee, natural stone-ground chakki flours, and cold-pounded aromatic spices, directly connecting conscious families with certified organic farms.',
    aboutValues: [
      '100% Unadulterated & Natural Purity',
      'Direct Sourcing from Organic Farms',
      'Zero Synthetic Additives & Preservatives',
      'Traditional Vedic Preparation Methods'
    ],
    aboutGallery: [
      {
        url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
        caption: 'Farm-Fresh Harvest'
      },
      {
        url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
        caption: 'Pure Organic Farming'
      },
      {
        url: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
        caption: 'Handcrafted Packaging'
      },
      {
        url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
        caption: 'Natural Indian Spices'
      }
    ],

    farmLifeTag: 'OUR SACRED FARMS',
    farmLifeTitle: 'Farm Life & Traditional Processing',
    farmLifeSubtitle: 'Step into our natural gaushalas and organic fields where traditional Indian wisdom comes alive daily.',
    farmLifeStory: 'Our farm life is rooted in reverence for nature. Native Gir cows graze freely on lush green herb-rich pastures with calves fed first. Milk is naturally cultured in earthen clay pots and churned with wooden bilonas at sunrise. Grains are cold-milled on slow emery stones below 35°C to preserve vital nutrition, and sun-dried spices are hand-pounded without losing essential volatile oils.',
    farmLifeMedia: [
      {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80',
        title: 'Free-Range Indigenous Grazing'
      },
      {
        type: 'video',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
        title: 'Traditional Pure Milk Processing'
      },
      {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
        title: 'Stone Ground Emery Chakki Milling'
      },
      {
        type: 'video',
        url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-baker-kneading-dough-42993-large.mp4',
        title: 'Fresh Traditional Farm Life'
      }
    ]
  };

  const aboutValues = Array.isArray(d.aboutValues) && d.aboutValues.length > 0
    ? d.aboutValues
    : (typeof d.aboutValues === 'string'
        ? d.aboutValues.split(',').map(s => s.trim()).filter(Boolean)
        : [
            '100% Unadulterated & Natural Purity',
            'Direct Sourcing from Organic Farms',
            'Zero Synthetic Additives & Preservatives',
            'Traditional Vedic Preparation Methods'
          ]);

  const aboutGallery = Array.isArray(d.aboutGallery) && d.aboutGallery.length > 0
    ? d.aboutGallery
    : [
        {
          url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
          caption: 'Farm-Fresh Harvest'
        },
        {
          url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
          caption: 'Pure Organic Farming'
        },
        {
          url: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
          caption: 'Handcrafted Packaging'
        },
        {
          url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
          caption: 'Natural Indian Spices'
        }
      ];

  const farmLifeMedia = Array.isArray(d.farmLifeMedia) && d.farmLifeMedia.length > 0
    ? d.farmLifeMedia
    : [
        {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80',
          title: 'Free-Range Indigenous Grazing'
        },
        {
          type: 'video',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
          title: 'Traditional Pure Milk Processing'
        },
        {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
          title: 'Stone Ground Emery Chakki Milling'
        },
        {
          type: 'video',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-baker-kneading-dough-42993-large.mp4',
          title: 'Fresh Traditional Farm Life'
        }
      ];

  const farmLifeRoutine = Array.isArray(d.farmLifeRoutine) && d.farmLifeRoutine.length > 0
    ? d.farmLifeRoutine
    : [
        {
          badge: 'Ahimsa Care',
          title: 'Native Gir Pasture Grazing & Gaushala Care',
          description: 'Our indigenous Gir cows graze freely on lush green herb-rich pastures with calves drinking their fill first. Treated with sacred love and herbal nutrition.'
        },
        {
          badge: 'Sunrise Churning',
          title: 'Clay Pot Culturing & Wooden Bilona',
          description: 'A2 milk is naturally set into curd in earthen handis overnight. Churned bi-directionally with wooden bilonas at dawn to extract fresh, aromatic makkhan.'
        },
        {
          badge: 'Cold Milling',
          title: 'Slow Emery Stone Chakki Milling (<35°C)',
          description: 'Whole wheat and heritage grains are milled on natural stone wheels at ultra-low RPM. Low temperatures ensure the germ, fiber, and vital vitamins stay intact.'
        },
        {
          badge: 'Pure Masale',
          title: 'Natural Sun-Drying & Gentle Masala Pounding',
          description: 'Organic whole spices are solar-dried naturally and pounded in slow pestle mortars, locking in pure volatile essential oils and rich culinary aromas.'
        }
      ];

  const farmLifeHighlights = Array.isArray(d.farmLifeHighlights) && d.farmLifeHighlights.length > 0
    ? d.farmLifeHighlights
    : (typeof d.farmLifeHighlights === 'string'
        ? d.farmLifeHighlights.split(',').map(s => s.trim()).filter(Boolean)
        : [
            '100% Free-Range Indigenous Cows',
            'Zero Synthetic Fertilizers or Pesticides',
            'Slow Wooden Bilona Churned Butterfat',
            'Direct Doorstep Consignment from Organic Farms'
          ]);

  const visibleSections = Array.isArray(d.aboutSections) && d.aboutSections.length > 0
    ? d.aboutSections
        .filter((s) => s && s.visible !== false)
        .slice()
        .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
    : null;

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9] dark:bg-[#0c1410] transition-colors">
        {/* ========================================================
            SECTION 1: ABOUT US (DYNAMIC ORDERED STORYTELLING LAYOUT)
            ======================================================== */}
        <section id="about-us" className="scroll-mt-24 py-10 sm:py-16 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 space-y-10">

          {visibleSections ? (
            <div className="space-y-8">
              {visibleSections.map((sec, idx) => {
                const crop = sec.cropConfig || { aspect: '16:9', objectPosition: 'center', zoom: 1 };
                const aspectCls = crop.aspect === '1:1' ? 'aspect-square' : crop.aspect === '4:3' ? 'aspect-[4/3]' : 'aspect-video';
                const isHero = sec.type === 'hero' || sec.id === 'hero_banner';
                if (isHero) {
                  return (
                    <div
                      key={sec.id || idx}
                      className="rounded-3xl overflow-hidden bg-white dark:bg-[#121c17] border border-[#dfcbba] dark:border-emerald-950 shadow-xs"
                    >
                      {sec.imageUrl && (
                        <div className="relative w-full aspect-[16/7] sm:min-h-[260px] max-h-[440px] overflow-hidden bg-stone-900">
                          <img
                            src={sec.imageUrl}
                            alt={sec.imageAlt || sec.heading || 'Agrivedam About Banner'}
                            style={{
                              objectPosition: crop.objectPosition || 'center',
                              transform: `scale(${Number(crop.zoom || 1)})`,
                            }}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 text-white max-w-4xl space-y-2">
                            {sec.subtitle && (
                              <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-widest bg-agri-gold text-[#01422e] px-3 py-1 rounded-full">
                                {sec.subtitle}
                              </span>
                            )}
                            <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                              {sec.heading}
                            </h1>
                          </div>
                        </div>
                      )}
                      <div className="p-6 sm:p-10 space-y-4">
                        {!sec.imageUrl && (
                          <>
                            {sec.subtitle && (
                              <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-300 uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
                                {sec.subtitle}
                              </span>
                            )}
                            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#01422e] dark:text-emerald-300 tracking-tight">
                              {sec.heading}
                            </h1>
                          </>
                        )}
                        {sec.body && (
                          <p className="text-xs sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                            {sec.body}
                          </p>
                        )}
                        {sec.buttonLabel && sec.buttonLink && (
                          <Link
                            href={sec.buttonLink}
                            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl transition shadow-xs"
                          >
                            <span>{sec.buttonLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={sec.id || idx}
                    className={`bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-10 border border-[#dfcbba] dark:border-emerald-950 shadow-xs grid grid-cols-1 ${
                      sec.imageUrl ? 'lg:grid-cols-12 gap-6 sm:gap-10 items-center' : ''
                    }`}
                  >
                    {sec.imageUrl && idx % 2 === 1 && (
                      <div className="lg:col-span-5">
                        <div className={`w-full ${aspectCls} rounded-2xl overflow-hidden border border-[#dfcbba]/70 dark:border-emerald-900 bg-gray-100`}>
                          <img
                            src={sec.imageUrl}
                            alt={sec.imageAlt || sec.heading || 'Agrivedam Story Visual'}
                            style={{
                              objectPosition: crop.objectPosition || 'center',
                              transform: `scale(${Number(crop.zoom || 1)})`,
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}
                    <div className={`${sec.imageUrl ? 'lg:col-span-7' : ''} space-y-3`}>
                      {sec.subtitle && (
                        <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-300 uppercase tracking-widest bg-agri-gold/25 px-3.5 py-1 rounded-full border border-agri-gold/30">
                          {sec.subtitle}
                        </span>
                      )}
                      {sec.heading && (
                        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300 leading-snug">
                          {sec.heading}
                        </h2>
                      )}
                      {sec.body && (
                        <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                          {sec.body}
                        </p>
                      )}
                      {sec.buttonLabel && sec.buttonLink && (
                        <div className="pt-2">
                          <Link
                            href={sec.buttonLink}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl transition shadow-xs"
                          >
                            <span>{sec.buttonLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                    {sec.imageUrl && idx % 2 === 0 && (
                      <div className="lg:col-span-5">
                        <div className={`w-full ${aspectCls} rounded-2xl overflow-hidden border border-[#dfcbba]/70 dark:border-emerald-900 bg-gray-100`}>
                          <img
                            src={sec.imageUrl}
                            alt={sec.imageAlt || sec.heading || 'Agrivedam Story Visual'}
                            style={{
                              objectPosition: crop.objectPosition || 'center',
                              transform: `scale(${Number(crop.zoom || 1)})`,
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
          <>
          {/* Header */}
          <div className="max-w-3xl text-left mb-8 sm:mb-10 space-y-3">
            <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
              {d.aboutTag || 'ABOUT AGRIVEDAM'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#01422e] tracking-tight">
              {d.aboutTitle || 'Pure Farm-to-Kitchen Vedic Staples'}
            </h1>
            <p className="text-xs sm:text-base text-gray-600 leading-relaxed font-light">
              {d.aboutSubtitle || 'Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.'}
            </p>
          </div>
          </>
          )}

          {/* Company Story & Core Values Checklist */}
          <div className="bg-white dark:bg-[#121c17] rounded-3xl p-6 sm:p-10 border border-[#dfcbba] dark:border-emerald-950 shadow-xs space-y-6">
            {!visibleSections && (
              <div className="prose max-w-none text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-sans space-y-4">
                <p className="whitespace-pre-line">
                  {d.aboutStory || 'Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens. We bring back authentic single-origin Vedic Bilona Ghee, natural stone-ground chakki flours, and cold-pounded aromatic spices, directly connecting conscious families with certified organic farms.'}
                </p>
              </div>
            )}

            {/* Core Values Checklist */}
            <div className={`${!visibleSections ? 'pt-4 border-t border-gray-100 dark:border-emerald-950/40' : ''}`}>
              <p className="text-[11px] font-bold text-[#01422e] dark:!text-emerald-400 uppercase tracking-wider mb-3">Our Core Principles:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {aboutValues.map((val, idx) => (
                  <div key={idx} className="core-principle-item flex items-center gap-2 p-3 rounded-2xl bg-[#fcfaf7] dark:bg-[#121c17] border border-[#dfcbba]/60 dark:border-emerald-950 text-xs font-bold text-gray-800 dark:!text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                    <span className="dark:!text-emerald-400">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Company Photo Gallery */}
          <div className="space-y-4 mb-12">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                  Company &amp; Harvest Gallery
                </h3>
                <p className="text-xs text-gray-500">A glimpse into our uncompromised organic sourcing and pure packaging.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {aboutGallery.map((img, idx) => (
                <div
                  key={idx}
                  className="group relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-gray-100 border border-[#dfcbba] shadow-xs"
                >
                  <img
                    src={img.url || img}
                    alt={img.caption || `Agrivedam Gallery Photo ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {img.caption && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 pt-6 text-white text-[11px] sm:text-xs font-semibold">
                      {img.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Dedicated Link Banner to Farm Life */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#f7f2ea] border border-[#dfcbba] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-0.5 rounded-full border border-emerald-300">
                Experience Our Gaushalas &amp; Fields
              </span>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e] mt-1.5">
                Explore Farm Life &amp; Traditional Processing
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                Watch our native Gir cows graze, wooden bilona churning, and cold stone milling in action.
              </p>
            </div>
            <Link
              href="/farm-life"
              className="px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 flex-shrink-0 cursor-pointer"
            >
              <span>Visit Farm Life Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </section>
      </main>

      <Footer />
    </>
  );
}
