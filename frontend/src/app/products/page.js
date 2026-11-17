"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ProductCard from '../../components/ProductCard';
import { api } from '../../lib/api';
import { Filter, SlidersHorizontal, Search, RefreshCw, Sparkles, X, ChevronRight } from 'lucide-react';

function ProductsCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category') || '';
  const searchParam = searchParams.get('search') || '';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [searchTerm, setSearchTerm] = useState(searchParam);
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(true);

  // Sync state if URL changes
  useEffect(() => {
    setSelectedCategory(categoryParam);
  }, [categoryParam]);

  useEffect(() => {
    setSearchTerm(searchParam);
  }, [searchParam]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [prodRes, catRes] = await Promise.all([
          api.getProducts(),
          api.getCategories(),
        ]);
        if (prodRes.success) setProducts(prodRes.products || []);
        if (catRes.success) setCategories(catRes.categories || []);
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
    router.replace('/products');
  };

  const handleSelectCategory = (catName) => {
    if (selectedCategory === catName) {
      handleClearCategory();
    } else {
      setSelectedCategory(catName);
      router.replace(`/products?category=${encodeURIComponent(catName)}`);
    }
  };

  // 100% Accurate Filter & Sort
  const filtered = products.filter((p) => {
    const matchesCategory = selectedCategory
      ? (
          p.category?.toLowerCase().trim() === selectedCategory.toLowerCase().trim() ||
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
          ))
        )
      : true;

    if (!searchTerm || !searchTerm.trim()) return matchesCategory;

    const queryWords = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const searchTarget = [
      p.name || '',
      p.description || '',
      p.category || '',
      p.badge || '',
      Array.isArray(p.tags) ? p.tags.join(' ') : (p.tags || ''),
      Array.isArray(p.highlights) ? p.highlights.join(' ') : ''
    ].join(' ').toLowerCase();

    const matchesSearch = queryWords.every((word) => searchTarget.includes(word));
    return matchesCategory && matchesSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return b.price - a.price;
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    if (sortBy === 'discount') return (b.discountPercent || 0) - (a.discountPercent || 0);
    return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
  });

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-6 sm:py-8">
      
      {/* Compact Sleek Category Banner (Reduced Height per request) */}
      <div className="bg-[#01422e] text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 mb-6 relative overflow-hidden shadow-md border border-[#dfcbba]/30">
        <div className="relative z-10 max-w-2xl">
          <span className="text-[10px] font-bold text-agri-gold uppercase tracking-widest bg-white/10 px-3 py-0.5 rounded-full inline-block">
            All Natural Certified
          </span>
          <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold mt-1 text-white">
            {selectedCategory || 'Our Pure Ayurvedic Pantry'}
          </h1>
        </div>
      </div>

      {/* Catalog Action Bar (Border removed and category chip removed per request) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 bg-white p-3 sm:p-4 rounded-2xl shadow-xs">
        
        {/* Left Side: Category Title / All Products Title with Item Count */}
        <div className="flex items-center gap-2">
          <span className="font-serif font-bold text-sm sm:text-base text-[#01422e]">
            {selectedCategory || 'All Products'}
          </span>
          <span className="text-[10px] sm:text-xs text-gray-500 bg-agri-cream/60 px-2 py-0.5 rounded-full font-medium">
            {sorted.length} {sorted.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {/* Right Sort & Search */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
          {/* Quick Search */}
          <div className="relative flex-1 sm:w-56 md:w-64 min-w-[140px]">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-8 pr-7 py-1.5 text-[11px] sm:text-xs bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-hidden focus:ring-1 focus:ring-[#01422e]"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-2 text-[10px] text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                ✕
              </button>
            )}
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
          {(searchTerm || selectedCategory) && (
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
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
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
