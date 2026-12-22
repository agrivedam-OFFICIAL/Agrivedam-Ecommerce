'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import { Layers, ArrowRight, Sparkles, ChevronRight, ShoppingBag, ShieldCheck } from 'lucide-react';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageHeadings, setPageHeadings] = useState({
    categoriesPageTag: 'Organic Heritage Categories',
    categoriesPageTitle: 'All Product Categories'
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const [data, offerRes] = await Promise.all([
          api.getCategories(),
          api.getOfferSettings().catch(() => ({ settings: null }))
        ]);
        if (data && data.success && Array.isArray(data.categories)) {
          setCategories(data.categories);
        } else if (Array.isArray(data)) {
          setCategories(data);
        } else {
          setCategories([]);
        }
        if (offerRes && offerRes.success && offerRes.settings) {
          const s = offerRes.settings;
          const pickSetting = (val, fallback) => (val !== undefined && val !== null ? String(val).trim() : fallback);
          setPageHeadings(prev => ({
            ...prev,
            categoriesPageTag: pickSetting(s.categoriesPageTag, prev.categoriesPageTag),
            categoriesPageTitle: pickSetting(s.categoriesPageTitle, prev.categoriesPageTitle)
          }));
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfbf9]">
        {/* HERO BANNER */}
        <div className="bg-[#f7f2ea] border-b border-[#dfcbba] py-4 sm:py-6">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500 mb-1.5">
              <Link href="/" className="hover:text-[#01422e]">Home</Link>
              <span>/</span>
              <span className="text-[#01422e] font-semibold">Categories</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                {pageHeadings.categoriesPageTag && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 py-0.5 rounded-full border border-agri-gold/30 mb-1.5">
                    <Sparkles className="w-3 h-3 text-agri-gold-dark" />
                    <span>{pageHeadings.categoriesPageTag}</span>
                  </span>
                )}
                {pageHeadings.categoriesPageTitle && (
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">
                    {pageHeadings.categoriesPageTitle}
                  </h1>
                )}
              </div>

              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#01422e] hover:bg-[#025239] text-white text-xs sm:text-sm font-bold rounded-none shadow-sm hover:shadow-md transition active:scale-95 self-start md:self-auto"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Browse All Products Together</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* CATEGORIES GRID */}
        <section className="py-12 sm:py-16 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          {loading ? (
            <div className="py-28 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 border-4 border-agri-gold border-t-[#01422e] rounded-full animate-spin mb-4" />
              <p className="font-serif font-bold text-[#01422e] text-sm">Loading Categories...</p>
              <p className="text-xs text-gray-400 mt-1">Connecting to authentic traditional farm pantry...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-3xl border border-agri-cream-dark p-12 text-center max-w-lg mx-auto shadow-xs">
              <Layers className="w-12 h-12 text-agri-gold-dark mx-auto mb-3" />
              <h3 className="font-serif font-bold text-gray-900 text-lg mb-1">Products Arriving Soon</h3>
              <p className="text-xs text-gray-500 mb-6">
                Our authentic organic categories will appear here shortly as fresh batches arrive.
              </p>
              <Link
                href="/products"
                className="px-6 py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold rounded-none inline-block shadow-xs transition"
              >
                Explore All Available Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-5">
              {categories.map((cat) => (
                <Link
                  key={cat._id || cat.id || cat.name}
                  href={'/products?category=' + encodeURIComponent(cat.name)}
                  className="group relative bg-[#ece8e0] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#dfcbba]/70 hover:border-agri-gold/70 shadow-xs hover:shadow-xl transition-all duration-300 block aspect-square"
                >
                  <Image
                    src={cat.image || '/logo.png'}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 via-30% to-transparent pointer-events-none" />

                  <div className="absolute top-3 left-3 z-10">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-black/45 backdrop-blur-xs text-agri-gold px-2.5 py-1 rounded-full border border-white/15 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-agri-gold" />
                      <span>100% Pure</span>
                    </span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-5 text-white">
                    <h3 className="font-serif font-bold text-base sm:text-xl text-white group-hover:text-agri-gold transition-colors leading-tight">
                      {cat.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-white/85 line-clamp-2 mt-1 leading-snug">
                      {cat.description || 'Authentic pure organic staple crafted with traditional methods.'}
                    </p>
                    <div className="mt-2 sm:mt-3 pt-2 border-t border-white/20 flex items-center justify-between text-[11px] sm:text-xs font-bold text-agri-gold group-hover:text-white transition-colors">
                      <span>Explore Collection</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Quick Info Bar */}
          <div className="mt-14 p-6 sm:p-8 rounded-3xl bg-[#f7f2ea] border border-[#dfcbba] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-serif font-bold text-[#01422e] text-base sm:text-lg">
                Looking for all products across every category?
              </h4>
              <p className="text-xs text-gray-600 mt-0.5">
                View our complete collection of certified staples with active filtering and instant search.
              </p>
            </div>
            <Link
              href="/products"
              className="px-6 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold rounded-full shadow-xs hover:shadow-md transition whitespace-nowrap active:scale-95"
            >
              Go to All Products Page
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
