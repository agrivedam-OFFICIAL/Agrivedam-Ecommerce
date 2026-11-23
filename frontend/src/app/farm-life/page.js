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
  RefreshCw,
  HeartHandshake
} from 'lucide-react';

export default function FarmLifePage() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFarmLife() {
      try {
        const res = await api.getAboutContent();
        if (res.success && res.content) {
          setContent(res.content);
        }
      } catch (err) {
        console.error('Error loading farm life content:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFarmLife();
  }, []);

  const d = content || {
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
          title: 'Sun-Drying & Gentle Mortar Pounding',
          description: 'Organic whole spices are sun-dried under natural desert heat and pounded in wooden and stone mortars, locking in medicinal essential oils and natural zest.'
        }
      ];

  const farmLifeHighlights = Array.isArray(d.farmLifeHighlights) && d.farmLifeHighlights.length > 0
    ? d.farmLifeHighlights
    : (typeof d.farmLifeHighlights === 'string'
        ? d.farmLifeHighlights.split(',').map(s => s.trim()).filter(Boolean)
        : [
            'Cruelty-Free Calves-Fed-First Dairy',
            'Sub-35°C Cold Stone Milling',
            'Zero Chemical Solvents & Hexane',
            'Clay Handi Natural Fermentation'
          ]);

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

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9]">
        <section className="py-12 sm:py-16 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          
          {/* Header */}
          <div className="max-w-3xl text-left mb-8 sm:mb-10 space-y-3">
            <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-emerald-100 px-4 py-1 rounded-full border border-emerald-300">
              {d.farmLifeTag || 'OUR SACRED FARMS'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#01422e] tracking-tight">
              {d.farmLifeTitle || 'Farm Life & Traditional Processing'}
            </h1>
            <p className="text-xs sm:text-base text-gray-700 leading-relaxed font-light">
              {d.farmLifeSubtitle || 'Step into our natural gaushalas and organic fields where traditional Indian wisdom comes alive daily.'}
            </p>
          </div>

          {/* Farm Life Story Box */}
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#dfcbba] shadow-xs mb-10">
            <div className="prose max-w-none text-xs sm:text-sm text-gray-700 leading-relaxed font-sans">
              <p className="whitespace-pre-line">
                {d.farmLifeStory || 'Our farm life is rooted in reverence for nature. Native Gir cows graze freely on lush green herb-rich pastures with calves fed first. Milk is naturally cultured in earthen clay pots and churned with wooden bilonas at sunrise. Grains are cold-milled on slow emery stones below 35°C to preserve vital nutrition, and sun-dried spices are hand-pounded without losing essential volatile oils.'}
              </p>
            </div>
          </div>

          {/* 4 Traditional Farm Life Pillars & Routine Cards */}
          <div className="mb-10 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                  Sacred Daily Practices &amp; Processing Pillars
                </h3>
                <p className="text-xs text-gray-600">The 4 sacred cornerstones that make Agrivedam staples truly wholesome and pure.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {farmLifeRoutine.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-[#dfcbba] shadow-xs flex flex-col justify-between space-y-3 hover:shadow-md transition group"
                >
                  <div className="space-y-2.5">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-300">
                      {item.badge || `Practice #${idx + 1}`}
                    </span>
                    <h4 className="font-serif text-base font-bold text-[#01422e] leading-snug group-hover:text-emerald-800 transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Farm Purity Commitments */}
          {farmLifeHighlights.length > 0 && (
            <div className="mb-10 p-5 sm:p-6 rounded-3xl bg-white border border-[#dfcbba] shadow-xs">
              <p className="text-[11px] font-bold text-[#01422e] uppercase tracking-wider mb-3">Farm Purity Commitments:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {farmLifeHighlights.map((hl, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-3 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba]/60 text-xs font-bold text-gray-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Farm Life Media Showcase (Images & Playable Videos) */}
          <div className="space-y-4 mb-12">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                  Farm Life Media &amp; Traditional Processing
                </h3>
                <p className="text-xs text-gray-600">Authentic moments from our gaushalas, chakki milling, and daily organic harvest.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {farmLifeMedia.map((item, idx) => {
                const isVideo = item.type === 'video' || (typeof item.url === 'string' && (item.url.endsWith('.mp4') || item.url.includes('mixkit') || item.url.includes('video')));
                
                return (
                  <div
                    key={idx}
                    className="group bg-white rounded-2xl sm:rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                  >
                    <div className="relative aspect-[4/3] bg-black overflow-hidden flex items-center justify-center">
                      {isVideo ? (
                        <video
                          src={item.url}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt={item.title || `Farm Life Photo ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}

                      {/* Media Type Badge */}
                      <div className="absolute top-2.5 right-2.5 pointer-events-none">
                        <span className="bg-black/60 backdrop-blur-xs text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          {isVideo ? <Video className="w-3 h-3 text-amber-300" /> : <ImageIcon className="w-3 h-3 text-emerald-300" />}
                          <span>{isVideo ? 'Video' : 'Photo'}</span>
                        </span>
                      </div>
                    </div>

                    {item.title && (
                      <div className="p-3.5 bg-white border-t border-gray-100 flex-1 flex items-center">
                        <h4 className="text-xs font-bold text-[#01422e] line-clamp-2">
                          {item.title}
                        </h4>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dedicated Link Banner to About Us */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#f7f2ea] border border-[#dfcbba] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-agri-gold-dark bg-agri-gold/20 px-3 py-0.5 rounded-full border border-agri-gold/30">
                Our Founding Ethos
              </span>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e] mt-1.5">
                Learn More About Agrivedam
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                Read our story, our core values, and discover our mission to bring purity into every kitchen.
              </p>
            </div>
            <Link
              href="/about"
              className="px-6 py-2.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 flex-shrink-0 cursor-pointer"
            >
              <span>Visit About Us Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </section>
      </main>

      <Footer />
    </>
  );
}
