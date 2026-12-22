"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ProductCard from '../../components/ProductCard';
import { api } from '../../lib/api';
import { toggleVoiceRecognition } from '../../lib/voiceSearch';
import { Filter, SlidersHorizontal, Search, RefreshCw, Sparkles, X, ChevronRight, Mic } from 'lucide-react';

function ProductsCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category') || '';
  const subCategoryParam = searchParams.get('subCategory') || '';
  const searchParam = searchParams.get('search') || '';
  const bestsellerParam = searchParams.get('bestseller') || '';
  const sectionParam = searchParams.get('section') || '';
  const isBestsellerFilter = bestsellerParam === 'true' || bestsellerParam === '1' || sectionParam === 'bestseller';
  const isNewArrivalFilter = sectionParam === 'new_arrival' || sectionParam === 'new';
  const isTrendingFilter = sectionParam === 'trending';
  const isHighDemandFilter = sectionParam === 'high_demand';
  const isFeaturedFilter = sectionParam === 'featured';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedSubCategory, setSelectedSubCategory] = useState(subCategoryParam);
  const [searchTerm, setSearchTerm] = useState(searchParam);
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const voiceRecognitionRef = useRef(null);

  useEffect(() => {
    if (!voiceNotice || isVoiceListening) return;
    const t = setTimeout(() => setVoiceNotice(''), 4500);
    return () => clearTimeout(t);
  }, [voiceNotice, isVoiceListening]);

  useEffect(() => {
    return () => {
      if (voiceRecognitionRef.current) {
        try {
          voiceRecognitionRef.current.abort();
        } catch (_) {}
      }
    };
  }, []);

  const handleCatalogVoiceSearch = () => {
    toggleVoiceRecognition({
      recognitionRef: voiceRecognitionRef,
      isListening: isVoiceListening,
      setIsListening: setIsVoiceListening,
      setVoiceNotice,
      onTranscript: (text) => setSearchTerm(text),
      onFinal: (finalText) => {
        setSearchTerm(finalText);
      },
    });
  };
  const [pageHeadings, setPageHeadings] = useState({
    productsPageTag: 'All Natural Certified',
    productsPageTitle: 'Our Pure Ayurvedic Pantry',
    featuredTitle: 'Featured Products',
    bestSellingTitle: 'Best Selling Products',
    newArrivalsTitle: 'New Arrival',
    trendingTitle: 'Trending Products',
    highDemandTitle: 'High Demand Products'
  });

  // Sync state if URL changes
  useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    setSelectedSubCategory(subCategoryParam);
  }, [subCategoryParam]);

  useEffect(() => {
    setSearchTerm(searchParam);
  }, [searchParam]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [prodRes, catRes, offerRes] = await Promise.all([
          api.getProducts(),
          api.getCategories(),
          api.getOfferSettings().catch(() => ({ settings: null }))
        ]);
        if (prodRes.success) {
          setProducts(
            (prodRes.products || [])
              .filter((p) => p.status !== 'draft')
              .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          );
        }
        if (catRes.success) setCategories((catRes.categories || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
        if (offerRes && offerRes.success && offerRes.settings) {
          const s = offerRes.settings;
          const pickSetting = (val, fallback) => (val !== undefined && val !== null ? String(val).trim() : fallback);
          setPageHeadings(prev => ({
            ...prev,
            productsPageTag: pickSetting(s.productsPageTag, prev.productsPageTag),
            productsPageTitle: pickSetting(s.productsPageTitle, prev.productsPageTitle),
            featuredTitle: s.bestsellersTitle === 'Featured Bestsellers' ? prev.featuredTitle : pickSetting(s.bestsellersTitle, prev.featuredTitle),
            bestSellingTitle: pickSetting(s.bestSellingTitle, prev.bestSellingTitle),
            newArrivalsTitle: s.newArrivalsTitle === 'New Arrivals Fresh Harvest' ? prev.newArrivalsTitle : pickSetting(s.newArrivalsTitle, prev.newArrivalsTitle),
            trendingTitle: pickSetting(s.trendingTitle, prev.trendingTitle),
            highDemandTitle: pickSetting(s.highDemandTitle, prev.highDemandTitle)
          }));
        }
      } catch (err) {
        console.error('Products catalog error:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleClearCategory = () => {
    setSelectedCategory('');
    setSelectedSubCategory('');
    router.replace('/products');
  };

  const handleSelectCategory = (catName) => {
    if (selectedCategory === catName) {
      handleClearCategory();
    } else {
      setSelectedCategory(catName);
      setSelectedSubCategory('');
      router.replace(`/products?category=${encodeURIComponent(catName)}`);
    }
  };

  const handleSelectSubCategory = (subName) => {
    if (selectedSubCategory === subName || !subName) {
      setSelectedSubCategory('');
      router.replace(`/products?category=${encodeURIComponent(selectedCategory)}`);
    } else {
      setSelectedSubCategory(subName);
      router.replace(`/products?category=${encodeURIComponent(selectedCategory)}&subCategory=${encodeURIComponent(subName)}`);
    }
  };

  // Find active category object & all subcategories
  const activeCategoryObj = useMemo(() => {
    if (!selectedCategory) return null;
    return categories.find(c => c.name?.toLowerCase().trim() === selectedCategory.toLowerCase().trim());
  }, [categories, selectedCategory]);

  const availableSubcategories = useMemo(() => {
    if (!selectedCategory) return [];
    const fromCat = (activeCategoryObj && Array.isArray(activeCategoryObj.subcategories))
      ? activeCategoryObj.subcategories
      : [];

    const fromProds = products
      .filter((p) => {
        const catMatch = p.category?.toLowerCase().trim() === selectedCategory.toLowerCase().trim() ||
          p.category?.toLowerCase().includes(selectedCategory.toLowerCase().trim()) ||
          (selectedCategory.toLowerCase().trim() === 'aata' && (
            p.category?.toLowerCase().includes('aata') ||
            p.category?.toLowerCase().includes('atta') ||
            p.name?.toLowerCase().includes('aata') ||
            p.name?.toLowerCase().includes('atta') ||
            p.name?.toLowerCase().includes('flour')
          )) ||
          (selectedCategory.toLowerCase().trim() === 'ghee' && (
            p.category?.toLowerCase().includes('ghee') ||
            p.name?.toLowerCase().includes('ghee')
          ));
        return catMatch && p.subCategory && p.subCategory.trim();
      })
      .map((p) => p.subCategory.trim());

    return Array.from(new Set([...fromCat, ...fromProds].filter(Boolean)));
  }, [selectedCategory, activeCategoryObj, products]);

  // Total products in active category
  const categoryTotalCount = useMemo(() => {
    if (!selectedCategory || selectedCategory.toLowerCase() === 'all products') return products.length;
    const sCat = selectedCategory.toLowerCase().trim();
    return products.filter((p) => {
      const pCat = (p.category || '').toLowerCase().trim();
      const pName = (p.name || '').toLowerCase();
      if (pCat === sCat || pCat.includes(sCat) || sCat.includes(pCat)) return true;
      if (sCat.includes('atta') || sCat.includes('aata') || sCat.includes('flour')) {
        return pCat.includes('atta') || pCat.includes('aata') || pCat.includes('flour') || pName.includes('atta') || pName.includes('aata') || pName.includes('flour');
      }
      if (sCat.includes('ghee')) return pCat.includes('ghee') || pCat.includes('bilona') || pName.includes('ghee') || pName.includes('bilona');
      if (sCat.includes('oil')) return pCat.includes('oil') || pCat.includes('mustard') || pName.includes('oil');
      if (sCat.includes('dal') || sCat.includes('pulse')) return pCat.includes('dal') || pCat.includes('pulse') || pName.includes('dal') || pName.includes('chana') || pName.includes('toor') || pName.includes('moong');
      if (sCat.includes('spice') || sCat.includes('masal')) return pCat.includes('spice') || pCat.includes('masal') || pName.includes('mirch') || pName.includes('haldi') || pName.includes('turmeric') || pName.includes('chilli');
      if (sCat.includes('combo')) return pCat.includes('combo') || pName.includes('combo') || pName.includes('pack');
      if (sCat.includes('deal') || sCat.includes('50%')) return Number(p.discountPercent) >= 20 || (p.badge && p.badge.toUpperCase().includes('SALE'));
      return false;
    }).length;
  }, [products, selectedCategory]);

  // 100% Accurate Filter & Sort
  const filtered = products.filter((p) => {
    const matchesCategory = selectedCategory && selectedCategory.toLowerCase() !== 'all products'
      ? (() => {
          const sCat = selectedCategory.toLowerCase().trim();
          const pCat = (p.category || '').toLowerCase().trim();
          const pName = (p.name || '').toLowerCase();

          if (pCat === sCat || pCat.includes(sCat) || sCat.includes(pCat)) return true;

          if (sCat.includes('atta') || sCat.includes('aata') || sCat.includes('flour')) {
            return pCat.includes('atta') || pCat.includes('aata') || pCat.includes('flour') || pName.includes('atta') || pName.includes('aata') || pName.includes('flour');
          }
          if (sCat.includes('ghee')) {
            return pCat.includes('ghee') || pCat.includes('bilona') || pName.includes('ghee') || pName.includes('bilona');
          }
          if (sCat.includes('oil')) {
            return pCat.includes('oil') || pCat.includes('mustard') || pName.includes('oil');
          }
          if (sCat.includes('dal') || sCat.includes('pulse')) {
            return pCat.includes('dal') || pCat.includes('pulse') || pName.includes('dal') || pName.includes('chana') || pName.includes('toor') || pName.includes('moong');
          }
          if (sCat.includes('spice') || sCat.includes('masal')) {
            return pCat.includes('spice') || pCat.includes('masal') || pName.includes('mirch') || pName.includes('haldi') || pName.includes('turmeric') || pName.includes('chilli') || pName.includes('coriander');
          }
          if (sCat.includes('combo')) {
            return pCat.includes('combo') || pName.includes('combo') || pName.includes('pack');
          }
          if (sCat.includes('deal') || sCat.includes('50%')) {
            return Number(p.discountPercent) >= 20 || (p.badge && p.badge.toUpperCase().includes('SALE'));
          }

          return false;
        })()
      : true;

    const matchesSubCategory = selectedSubCategory
      ? (
          (p.subCategory && p.subCategory.toLowerCase().trim() === selectedSubCategory.toLowerCase().trim()) ||
          (p.name && p.name.toLowerCase().includes(selectedSubCategory.toLowerCase().trim())) ||
          (Array.isArray(p.tags) && p.tags.some(t => t.toLowerCase().includes(selectedSubCategory.toLowerCase().trim())))
        )
      : true;

    const matchesSpecialSection = isFeaturedFilter
      ? (p.section === 'featured' || p.section === 'both' || ((!p.section || p.section === 'standard') && Boolean(p.featured)))
      : isBestsellerFilter
        ? (p.section === 'bestseller' || p.section === 'both' || ((!p.section || p.section === 'standard') && Boolean(p.isBestseller || p.isTopRated || p.salesCount > 0 || (p.badge && p.badge.toUpperCase().includes('BESTSELLER')))))
        : isNewArrivalFilter
          ? (p.section === 'new_arrival' || p.section === 'new' || p.section === 'both' || ((!p.section || p.section === 'standard') && Boolean(p.isNewArrival)))
          : isTrendingFilter
            ? (p.section === 'trending' || p.section === 'both' || ((!p.section || p.section === 'standard') && Boolean(p.isTrending)))
            : isHighDemandFilter
              ? (p.section === 'high_demand' || p.section === 'both' || ((!p.section || p.section === 'standard') && Boolean(p.isHighDemand)))
              : true;

    if (!searchTerm || !searchTerm.trim()) return matchesCategory && matchesSubCategory && matchesSpecialSection;

    const queryWords = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const searchTarget = [
      p.name || '',
      p.description || '',
      p.category || '',
      p.subCategory || '',
      p.badge || '',
      Array.isArray(p.tags) ? p.tags.join(' ') : (p.tags || ''),
      Array.isArray(p.highlights) ? p.highlights.join(' ') : ''
    ].join(' ').toLowerCase();

    const matchesSearch = queryWords.every((word) => searchTarget.includes(word));
    return matchesCategory && matchesSubCategory && matchesSpecialSection && matchesSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return b.price - a.price;
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    if (sortBy === 'discount') return (b.discountPercent || 0) - (a.discountPercent || 0);
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  return (
    <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12 py-6 sm:py-8">
      
      {/* Compact Sleek Category Banner (Reduced Height per request) */}
      {(selectedCategory || isFeaturedFilter || isBestsellerFilter || isNewArrivalFilter || isTrendingFilter || isHighDemandFilter || pageHeadings.productsPageTag || pageHeadings.productsPageTitle) && (
      <div className="bg-[#01422e] text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 mb-6 relative overflow-hidden shadow-md border border-[#dfcbba]/30">
        <div className="relative z-10 max-w-2xl">
          {pageHeadings.productsPageTag && (
            <span className="text-[10px] font-bold text-agri-gold uppercase tracking-widest bg-white/10 px-3 py-0.5 rounded-full inline-block mb-1">
              {pageHeadings.productsPageTag}
            </span>
          )}
          {(selectedCategory || isFeaturedFilter || isBestsellerFilter || isNewArrivalFilter || isTrendingFilter || isHighDemandFilter || pageHeadings.productsPageTitle) && (
            <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-white">
              {selectedCategory || (isFeaturedFilter ? (pageHeadings.featuredTitle || 'Featured Products') : isBestsellerFilter ? (pageHeadings.bestSellingTitle || 'Best Selling Products') : isNewArrivalFilter ? (pageHeadings.newArrivalsTitle || 'New Arrival') : isTrendingFilter ? (pageHeadings.trendingTitle || 'Trending Products') : isHighDemandFilter ? (pageHeadings.highDemandTitle || 'High Demand Products') : pageHeadings.productsPageTitle)}
            </h1>
          )}
        </div>
      </div>
      )}

      {/* Subcategory Varieties Bar (e.g. 8 Types of Aata) */}
      {selectedCategory && availableSubcategories.length > 0 && (
        <div className="mb-6 bg-white p-3 sm:p-4 rounded-2xl shadow-xs border border-agri-cream-dark/80">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-[#01422e] flex items-center gap-1.5">
              <span>Varieties of {selectedCategory}:</span>
              <span className="text-[10px] text-gray-400 font-normal">
                (Click to filter by specific grain or variety)
              </span>
            </span>
            {selectedSubCategory && (
              <button
                onClick={() => handleSelectSubCategory('')}
                className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
              >
                Clear variety filter
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => handleSelectSubCategory('')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 cursor-pointer ${
                !selectedSubCategory
                  ? 'bg-[#01422e] text-white shadow-xs'
                  : 'bg-[#f5efe6] text-gray-700 hover:bg-[#ece3d4] border border-[#dfcbba]/60'
              }`}
            >
              All {selectedCategory} ({categoryTotalCount})
            </button>
            {availableSubcategories.map((sub) => {
              const count = products.filter(p => {
                const cMatch = p.category?.toLowerCase().trim() === selectedCategory.toLowerCase().trim() ||
                  p.category?.toLowerCase().includes(selectedCategory.toLowerCase().trim()) ||
                  (selectedCategory.toLowerCase().trim() === 'aata' && (
                    p.category?.toLowerCase().includes('aata') ||
                    p.category?.toLowerCase().includes('atta') ||
                    p.name?.toLowerCase().includes('aata') ||
                    p.name?.toLowerCase().includes('atta') ||
                    p.name?.toLowerCase().includes('flour')
                  )) ||
                  (selectedCategory.toLowerCase().trim() === 'ghee' && (
                    p.category?.toLowerCase().includes('ghee') ||
                    p.name?.toLowerCase().includes('ghee')
                  ));
                const sMatch = (p.subCategory && p.subCategory.toLowerCase().trim() === sub.toLowerCase().trim()) ||
                  (p.name && p.name.toLowerCase().includes(sub.toLowerCase().trim()));
                return cMatch && sMatch;
              }).length;

              const isSubActive = selectedSubCategory?.toLowerCase() === sub.toLowerCase();
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleSelectSubCategory(isSubActive ? '' : sub)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isSubActive
                      ? 'bg-[#01422e] text-white shadow-xs'
                      : 'bg-[#f5efe6] text-gray-700 hover:bg-[#ece3d4] border border-[#dfcbba]/60'
                  }`}
                >
                  <span>{sub}</span>
                  {count > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSubActive ? 'bg-white/20 text-white' : 'bg-white text-[#01422e]'
                    }`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Catalog Action Bar (Border removed and category chip removed per request) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 bg-white p-3 sm:p-4 rounded-2xl shadow-xs">
        
        {/* Left Side: Category Title / All Products Title with Item Count */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-serif font-bold text-sm sm:text-base text-[#01422e]">
            {selectedCategory || (isFeaturedFilter ? (pageHeadings.featuredTitle || 'Featured Products') : isBestsellerFilter ? (pageHeadings.bestSellingTitle || 'Best Selling Products') : isNewArrivalFilter ? (pageHeadings.newArrivalsTitle || 'New Arrival') : isTrendingFilter ? (pageHeadings.trendingTitle || 'Trending Products') : isHighDemandFilter ? (pageHeadings.highDemandTitle || 'High Demand Products') : 'All Products')}
          </span>
          <span className="text-[10px] sm:text-xs text-gray-500 bg-agri-cream/60 px-2 py-0.5 rounded-full font-medium">
            {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
          </span>
          {(isFeaturedFilter || isBestsellerFilter || isNewArrivalFilter || isTrendingFilter || isHighDemandFilter) && (
            <button
              type="button"
              onClick={handleClearCategory}
              className="text-[11px] font-bold text-emerald-700 hover:underline ml-1 cursor-pointer"
            >
              Show All Products
            </button>
          )}
        </div>

        {/* Right Sort & Search */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
          {/* Quick Search + Voice Search */}
          <div className="relative flex-1 sm:w-56 md:w-64 min-w-[160px]">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-8 pr-12 py-1.5 text-[11px] sm:text-xs bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-hidden focus:ring-1 focus:ring-[#01422e]"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="p-0.5 text-[10px] text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
              <button
                type="button"
                onClick={handleCatalogVoiceSearch}
                title={isVoiceListening ? 'Listening... Click to stop' : 'Voice Search'}
                aria-label="Voice search"
                className={`p-1 rounded-full transition cursor-pointer ${
                  isVoiceListening
                    ? 'text-red-600 bg-red-50 ring-1 ring-red-300 animate-pulse'
                    : 'text-[#01422e]/80 hover:text-[#01422e] hover:bg-agri-cream/50'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs flex-shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-agri-green hidden sm:inline" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2 py-1.5 bg-white border border-[#dfcbba] rounded-xl text-[11px] sm:text-xs font-semibold text-gray-700 focus:outline-hidden focus:ring-1 focus:ring-[#01422e] cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="discount">Highest Discount</option>
            </select>
          </div>
        </div>

      </div>

      {voiceNotice && (
        <div className="mb-4 flex items-center justify-end">
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold border shadow-2xs ${
            isVoiceListening
              ? 'bg-emerald-50 text-[#01422e] border-emerald-300'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}>
            <Mic className={`w-3.5 h-3.5 ${isVoiceListening ? 'text-red-600 animate-pulse' : 'text-amber-700'}`} />
            <span>{voiceNotice}</span>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="py-28 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-4" />
          <p className="font-serif font-bold text-[#01422e] text-sm">Loading Pure Products...</p>
          <p className="text-xs text-gray-400 mt-1">Please wait while we connect to our organic inventory.</p>
        </div>
      ) : sorted.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#dfcbba] p-10 sm:p-14 text-center max-w-md mx-auto shadow-xs my-8">
          <span className="text-4xl block mb-3">🌿</span>
          <h3 className="font-serif font-bold text-lg text-gray-900 mb-1">
            {searchTerm ? 'No Products Found' : 'Products Arriving Soon'}
          </h3>
          <p className="text-xs text-gray-500 mb-6 leading-relaxed">
            {searchTerm
              ? "We couldn't find any products matching your search query."
              : selectedCategory
                ? `Fresh pure staples for "${selectedCategory}" are currently being prepared and will be available soon.`
                : 'Our authentic organic staples and farm-fresh harvest are currently being prepared and will be available here soon.'}
          </p>
          {(searchTerm || selectedCategory || isFeaturedFilter || isBestsellerFilter || isNewArrivalFilter) && (
            <button
              type="button"
              onClick={() => {
                handleClearCategory();
                setSearchTerm('');
              }}
              className="px-6 py-2.5 bg-[#01422e] text-agri-gold font-bold text-xs rounded-none shadow-xs cursor-pointer hover:bg-[#025a3f] transition"
            >
              View All Products
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3.5">
          {sorted.map((prod) => (
            <ProductCard key={prod._id || prod.id} product={prod} />
          ))}
        </div>
      )}

    </div>
  );
}

export default function ProductsPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-[#fdfbf9] min-h-[75vh]">
        <Suspense fallback={<div className="p-12 text-center text-xs text-gray-500">Loading catalog...</div>}>
          <ProductsCatalogContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
