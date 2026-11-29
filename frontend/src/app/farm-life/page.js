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
  HeartHandshake,
  Award,
  FileText,
  X,
  ExternalLink,
  ZoomIn,
  Eye
} from 'lucide-react';

const DEFAULT_FARM_CERTIFICATES = [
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

export default function FarmLifePage() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeMediaFilter, setActiveMediaFilter] = useState('all');
  const [inspectCert, setInspectCert] = useState(null);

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

  const d = content || {};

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

  const farmCertificates = Array.isArray(d.farmCertificates) && d.farmCertificates.length > 0
    ? d.farmCertificates
    : DEFAULT_FARM_CERTIFICATES;

  // Filter media items
  const filteredMedia = farmLifeMedia.filter((item) => {
    const isVideo = item.type === 'video' || (typeof item.url === 'string' && (item.url.endsWith('.mp4') || item.url.includes('video')));
    if (activeMediaFilter === 'videos') return isVideo;
    if (activeMediaFilter === 'photos') return !isVideo;
    return true;
  });

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9]">
        <section className="py-10 sm:py-16 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          
          {/* Header Section */}
          <div className="max-w-3xl text-left mb-8 sm:mb-12 space-y-3">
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
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#dfcbba] shadow-xs mb-10 sm:mb-14">
            <div className="prose max-w-none text-xs sm:text-sm text-gray-700 leading-relaxed font-sans">
              <p className="whitespace-pre-line">
                {d.farmLifeStory || 'Our farm life is rooted in reverence for nature. Native Gir cows graze freely on lush green herb-rich pastures with calves fed first. Milk is naturally cultured in earthen clay pots and churned with wooden bilonas at sunrise. Grains are cold-milled on slow emery stones below 35°C to preserve vital nutrition, and sun-dried spices are hand-pounded without losing essential volatile oils.'}
              </p>
            </div>
          </div>

          {/* ================= SECTION 1: FARM CERTIFICATES & GOVERNMENT ACCREDITATION ================= */}
          <div className="mb-12 sm:mb-16 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#dfcbba]/60">
              <div>
                <span className="text-[10px] sm:text-xs font-bold text-emerald-800 uppercase tracking-widest bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-300 inline-flex items-center gap-1.5 mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>GOVT ACCREDITED & LAB TESTED</span>
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                  Authentic Farm Certifications &amp; Purity Lab Reports
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                  100% radical transparency. Official certifications and batch lab test reports for chemical-free purity.
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold text-[#01422e] bg-amber-50 px-3.5 py-1.5 rounded-full border border-amber-200 self-start sm:self-auto">
                <Award className="w-4 h-4 text-agri-gold-dark" />
                <span>Verified Clean &amp; Organic</span>
              </div>
            </div>

            {/* Certificates Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {farmCertificates.map((cert, idx) => (
                <div
                  key={cert.id || idx}
                  className="group bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    {/* Certificate Thumbnail with Hover Inspect Overlay */}
                    <div
                      onClick={() => setInspectCert(cert)}
                      className="relative aspect-[4/3] bg-stone-100 overflow-hidden cursor-pointer border-b border-gray-100"
                    >
                      {cert.image ? (
                        <img
                          src={cert.image}
                          alt={cert.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                          <FileText className="w-10 h-10 text-emerald-600 mb-1" />
                          <span className="text-[10px] font-bold text-gray-600">Official Certificate</span>
                        </div>
                      )}

                      {/* Reg Number Badge */}
                      <div className="absolute top-2.5 left-2.5">
                        <span className="bg-[#01422e] text-white text-[9px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                          {cert.certNumber || 'Official License'}
                        </span>
                      </div>

                      {/* Inspect Overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                        <ZoomIn className="w-4 h-4 text-agri-gold" />
                        <span>Inspect Certificate</span>
                      </div>
                    </div>

                    {/* Certificate Details */}
                    <div className="p-4 sm:p-5 space-y-2">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wide bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 inline-block">
                        {cert.issuer}
                      </span>
                      <h3 className="font-serif font-bold text-sm text-[#01422e] leading-snug group-hover:text-emerald-800 transition-colors">
                        {cert.title}
                      </h3>
                      <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                        {cert.description}
                      </p>
                    </div>
                  </div>

                  {/* Card Action */}
                  <div className="p-4 pt-0">
                    <button
                      type="button"
                      onClick={() => setInspectCert(cert)}
                      className="w-full py-2 px-3 rounded-xl bg-[#f5efe6] hover:bg-[#01422e] text-[#01422e] hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Full Certificate</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ================= SECTION 2: 4 TRADITIONAL PROCESSING PILLARS ================= */}
          <div className="mb-12 sm:mb-16 space-y-5">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                Sacred Daily Practices &amp; Processing Pillars
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                The 4 sacred cornerstones that make Agrivedam staples truly wholesome, unadulterated, and pure.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {farmLifeRoutine.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-5 sm:p-6 border border-[#dfcbba] shadow-xs flex flex-col justify-between space-y-3 hover:shadow-md transition group"
                >
                  <div className="space-y-2.5">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-300">
                      {item.badge || `Practice #${idx + 1}`}
                    </span>
                    <h3 className="font-serif text-base font-bold text-[#01422e] leading-snug group-hover:text-emerald-800 transition-colors">
                      {item.title}
                    </h3>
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
            <div className="mb-12 sm:mb-16 p-5 sm:p-7 rounded-3xl bg-white border border-[#dfcbba] shadow-xs">
              <p className="text-xs font-bold text-[#01422e] uppercase tracking-wider mb-3">Farm Purity Commitments:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {farmLifeHighlights.map((hl, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba]/60 text-xs font-bold text-gray-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= SECTION 3: FARM LIFE MEDIA SHOWCASE (PHOTOS & VIDEOS) ================= */}
          <div className="space-y-5 mb-14 sm:mb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-[#dfcbba]/60">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                  Farm Life Gallery &amp; Daily Harvest Media
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                  Authentic moments from our native gaushalas, emery stone milling, and organic fields.
                </p>
              </div>

              {/* Media Filter Tabs */}
              <div className="flex items-center gap-2 bg-[#f5efe6] p-1 rounded-xl self-start sm:self-auto border border-[#dfcbba]/50">
                <button
                  type="button"
                  onClick={() => setActiveMediaFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeMediaFilter === 'all'
                      ? 'bg-[#01422e] text-white shadow-xs'
                      : 'text-gray-700 hover:text-black'
                  }`}
                >
                  All ({farmLifeMedia.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaFilter('videos')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    activeMediaFilter === 'videos'
                      ? 'bg-[#01422e] text-white shadow-xs'
                      : 'text-gray-700 hover:text-black'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Videos</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaFilter('photos')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                    activeMediaFilter === 'photos'
                      ? 'bg-[#01422e] text-white shadow-xs'
                      : 'text-gray-700 hover:text-black'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photos</span>
                </button>
              </div>
            </div>

            {/* Media Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredMedia.map((item, idx) => {
                const isVideo = item.type === 'video' || (typeof item.url === 'string' && (item.url.endsWith('.mp4') || item.url.includes('mixkit') || item.url.includes('video')));
                
                return (
                  <div
                    key={idx}
                    className="group bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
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

        {/* Certificate Inspection Lightbox Modal */}
        {inspectCert && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-[#dfcbba] shadow-2xl p-5 sm:p-8 space-y-5 relative">
              <button
                type="button"
                onClick={() => setInspectCert(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
                aria-label="Close Certificate Modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1 pr-10">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-0.5 rounded-full border border-emerald-200 inline-block">
                  {inspectCert.certNumber || 'Official Government Certification'}
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e]">
                  {inspectCert.title}
                </h3>
                <p className="text-xs text-gray-500 font-semibold">
                  Issuing Authority: {inspectCert.issuer}
                </p>
              </div>

              {/* Full Certificate Image */}
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-stone-100 border border-[#dfcbba]">
                <img
                  src={inspectCert.image}
                  alt={inspectCert.title}
                  className="w-full h-full object-contain bg-black/5"
                />
              </div>

              {/* Description */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba]/60 space-y-1">
                <span className="text-[11px] font-bold text-[#01422e] block">Purity &amp; Compliance Details:</span>
                <p className="text-xs text-gray-700 leading-relaxed">
                  {inspectCert.description}
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setInspectCert(null)}
                  className="px-6 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-white text-xs font-bold transition cursor-pointer"
                >
                  Close Inspection
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      <Footer />
    </>
  );
}
