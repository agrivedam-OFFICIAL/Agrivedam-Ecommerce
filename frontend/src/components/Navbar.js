"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  Sparkles,
  ChevronDown,
  LogOut,
  PackageCheck,
  LayoutDashboard
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, adminUser, isAdmin, logout, setAuthModalOpen, setAuthModalMessage } = useAuth();
  const { cartCount, wishlist } = useCart();

  const defaultNavSections = [
    { title: 'Aata', url: '/products?category=Aata' },
    { title: 'Ghee', url: '/products?category=Ghee' },
    { title: 'All Products', url: '/products' },
    { title: 'Blogs', url: '/blogs' },
    { title: 'About Us', url: '/about' },
    { title: 'Track Order', url: '/track' }
  ];

  const [navbarSections, setNavbarSections] = useState(defaultNavSections);
  const [currentUrl, setCurrentUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.pathname + window.location.search);
    }
  }, [pathname]);

  const isLinkActive = (secUrl) => {
    if (!secUrl) return false;
    if (secUrl === '/blogs') return pathname.startsWith('/blogs');
    if (secUrl === '/about') return pathname === '/about';
    if (secUrl === '/track') return pathname === '/track';
    if (secUrl === '/products') return pathname === '/products' && !currentUrl.includes('category=');
    if (secUrl.includes('category=')) {
      const cat = secUrl.split('category=')[1]?.toLowerCase();
      return pathname === '/products' && currentUrl.toLowerCase().includes(`category=${cat}`);
    }
    return pathname === secUrl;
  };
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Prevent background scroll when mobile sidebar/drawer is open
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (mobileMenuOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }
    return () => {
      if (typeof window !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, [mobileMenuOpen]);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [topOffer, setTopOffer] = useState({
    topStripText: '100% Traditional Bilona Ghee, Stone-ground Flour & Spices',
    freeDeliveryText: 'Free Delivery over ₹999'
  });

  // Load products and dynamic top announcement offer
  useEffect(() => {
    api.getProducts().then((res) => {
      if (res.success && res.products) {
        setAllProducts(res.products);
      }
    }).catch(() => {});

    api.getOfferSettings().then((res) => {
      if (res && res.success && res.settings) {
        setTopOffer({
          topStripText: res.settings.topStripText ? res.settings.topStripText.replace(/Vedic\s*/gi, '') : '100% Traditional Bilona Ghee, Stone-ground Flour & Spices',
          freeDeliveryText: res.settings.freeDeliveryText || 'Free Delivery over ₹999'
        });
      }
    }).catch(() => {});
  }, []);

  // Compute live search suggestions (multi-word, name, category, description, tags)
  const liveSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const queryWords = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return allProducts.filter((p) => {
      const searchTarget = [
        p.name || '',
        p.category || '',
        p.description || '',
        p.badge || '',
        Array.isArray(p.tags) ? p.tags.join(' ') : (p.tags || ''),
        Array.isArray(p.highlights) ? p.highlights.join(' ') : ''
      ].join(' ').toLowerCase();
      return queryWords.every((word) => searchTarget.includes(word));
    }).slice(0, 5);
  }, [searchQuery, allProducts]);

  // Load dynamic navbar sections from backend (controlled by Admin)
  useEffect(() => {
    async function loadNav() {
      try {
        const res = await api.getNavbarSections();
        if (res.success && res.sections && res.sections.length > 0) {
          const excludedUrls = [
            '/',
            '/categories',
            '/products?category=Pure%20Desi%20Ghee',
            '/products?category=Chakki%20Fresh%20Aata',
            '/products?category=Organic%20Masale'
          ];
          const sorted = res.sections
            .filter((s) => s.isActive !== false && s.title?.toLowerCase() !== 'home' && !excludedUrls.includes(s.url))
            .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

          const finalNav = [];
          finalNav.push({ title: 'Aata', url: '/products?category=Aata' });
          finalNav.push({ title: 'Ghee', url: '/products?category=Ghee' });
          finalNav.push({ title: 'All Products', url: '/products' });
          finalNav.push({ title: 'Blogs', url: '/blogs' });

          sorted.forEach((s) => {
            const titleLower = s.title?.toLowerCase() || '';
            const urlLower = s.url?.toLowerCase() || '';
            if (titleLower === 'farm life' || urlLower.includes('farm-life')) return;
            if (!finalNav.some(n => n.url === s.url || n.title?.toLowerCase() === titleLower)) {
              finalNav.push(s);
            }
          });

          if (!finalNav.some(s => s.url === '/about')) {
            finalNav.push({ title: 'About Us', url: '/about' });
          }
          if (!finalNav.some(s => s.url === '/track')) {
            finalNav.push({ title: 'Track Order', url: '/track' });
          }

          setNavbarSections(finalNav);
        } else {
          setNavbarSections(defaultNavSections);
        }
      } catch (err) {
        console.error('Error loading navbar:', err);
      }
    }
    loadNav();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
      setSearchFocused(false);
    }
  };

  // Compute dynamic top marquee announcement with product discounts & sales
  const offerMarqueeText = useMemo(() => {
    const discountedProducts = allProducts.filter((p) => {
      const disc = Number(p.discountPercent) || 0;
      const isSale = p.isSale || (p.badge && p.badge.toUpperCase().includes('SALE'));
      return disc > 0 || isSale;
    });

    const items = [];

    // 1. Dynamic product discounts & sales
    if (discountedProducts.length > 0) {
      discountedProducts.slice(0, 6).forEach((p) => {
        const disc = Number(p.discountPercent) || 0;
        const isSale = p.isSale || (p.badge && p.badge.toUpperCase().includes('SALE'));
        if (disc > 0 && isSale) {
          items.push(`⚡ MEGA SALE: ${p.name} at ${disc}% OFF (₹${p.price})`);
        } else if (disc > 0) {
          items.push(`🔥 SPECIAL DISCOUNT: ${p.name} - ${disc}% OFF!`);
        } else if (isSale) {
          items.push(`⚡ ON SALE: ${p.name} - Only ₹${p.price}!`);
        }
      });
    }

    // 2. Admin top announcement strip text
    if (topOffer.topStripText) {
      items.push(`🌿 ${topOffer.topStripText}`);
    } else {
      items.push('🌿 100% Traditional Bilona Ghee, Stone-ground Flour & Spices • 100% Pure & Lab Tested');
    }

    // 3. Free delivery threshold
    if (topOffer.freeDeliveryText) {
      items.push(`🚚 ${topOffer.freeDeliveryText}`);
    }

    const singleCycle = items.join(' \u00A0\u00A0\u00A0•\u00A0\u00A0\u00A0 ');
    return `${singleCycle} \u00A0\u00A0\u00A0•\u00A0\u00A0\u00A0 ${singleCycle}`;
  }, [allProducts, topOffer]);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md shadow-xs border-b border-agri-cream-dark transition-all">
      
      {/* Dynamic Running Marquee Top Announcement Strip with Enhanced Font Size */}
      <div className="bg-[#eedccd] text-[#01422e] py-1.5 px-3 border-b border-agri-cream-dark/80 overflow-hidden flex items-center shadow-2xs">
        <marquee
          scrollamount="9"
          className="w-full text-xs sm:text-sm font-bold text-[#01422e] tracking-wide whitespace-nowrap"
        >
          {offerMarqueeText}
        </marquee>
      </div>

      {/* Main Navbar (h-20 for spacious, visible branding, Expanded max-w-[1600px]) */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          
          {/* Brand Logo & Name (No Border Box, Emblem + Tagline) */}
          <Link href="/" className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0 group">
            <div className="relative w-8 h-8 sm:w-12 sm:h-12 md:w-14 md:h-14 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Image
                src="/logo.png"
                alt="Agrivedam Logo"
                fill
                sizes="(max-width: 768px) 36px, 56px"
                className="object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span
                style={{ fontFamily: '"The Seasons", "Playfair Display", "Cinzel", Georgia, serif' }}
                className="font-agrivedam-logo text-base sm:text-2xl md:text-3xl font-bold tracking-wider sm:tracking-widest text-[#01422e] leading-none"
              >
                AGRIVEDAM
              </span>
              <span
                style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                className="font-agrivedam-tagline text-[7px] sm:text-[9px] md:text-[10px] tracking-wider sm:tracking-widest text-agri-gold-dark font-bold uppercase mt-0.5 sm:mt-1 leading-none"
              >
                FOR BETTER TOMORROW
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links (Prominent font size) */}
          <nav className="hidden xl:flex items-center gap-7 text-[15px] font-bold">
            {navbarSections.map((sec) => {
              const isActive = isLinkActive(sec.url);
              return (
                <Link
                  key={sec._id || sec.id || sec.title}
                  href={sec.url}
                  className={`relative py-1 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'text-agri-gold-dark font-black'
                      : 'text-gray-700 hover:text-[#01422e]'
                  }`}
                >
                  <span className="text-[15px]">{sec.title}</span>
                  {sec.badge && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-agri-gold/20 text-agri-gold-dark">
                      {sec.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Cluster: [Search Bar] [Wishlist] [Cart] [Profile/Login] */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Search Bar with Instant Live Results */}
            <div className="relative hidden md:block">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="search ghee,aata"
                  className="w-44 lg:w-60 pl-8 pr-7 py-2 text-xs bg-agri-cream/30 hover:bg-agri-cream/50 focus:bg-white border border-agri-cream-dark rounded-full focus:outline-none focus:ring-1 focus:ring-agri-gold transition-colors text-gray-800 placeholder-gray-400"
                />
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-agri-green/60" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchFocused(false);
                    }}
                    className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </form>

              {/* Instant Live Search Results Popup */}
              {searchFocused && searchQuery.trim() && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setSearchFocused(false)}
                  />
                  <div className="absolute right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-agri-cream-dark p-2 z-40 animate-fade-in w-72 lg:w-80">
                    <div className="p-2 border-b border-gray-100 flex items-center justify-between text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                      <span>Instant Results</span>
                      <span>{liveSearchResults.length} found</span>
                    </div>

                    {liveSearchResults.length === 0 ? (
                      <div className="py-6 text-center text-xs text-gray-500">
                        No pure staples found for &quot;{searchQuery}&quot;
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                        {liveSearchResults.map((prod) => (
                          <Link
                            key={prod._id || prod.id}
                            href={`/products/${prod._id || prod.id || prod.slug}`}
                            onClick={() => {
                              setSearchFocused(false);
                              setSearchQuery('');
                            }}
                            className="p-2 flex items-center gap-3 hover:bg-[#f5efe6] rounded-xl transition group"
                          >
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0 border border-gray-100">
                              <Image
                                src={prod.images?.[0] || prod.image || '/logo.png'}
                                alt={prod.name}
                                fill
                                className="object-contain p-1"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-gray-900 truncate group-hover:text-[#01422e]">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-agri-gold-dark font-semibold">
                                  {prod.category}
                                </span>
                                <span className="text-xs font-extrabold text-[#01422e]">
                                  ₹{prod.price}
                                </span>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={handleSearchSubmit}
                      className="w-full mt-2 py-2 text-center text-xs font-bold text-[#01422e] bg-[#f5efe6] hover:bg-agri-gold/30 rounded-xl transition"
                    >
                      View all results for &quot;{searchQuery}&quot; →
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Wishlist Button (Desktop Only - Mobile accesses via bottom nav) */}
            <Link
              href="/wishlist"
              className="relative hidden md:flex p-2 rounded-full text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba] hover:border-agri-gold transition shadow-2xs flex-shrink-0 items-center justify-center"
              title="My Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-agri-gold text-[#01422e] font-bold text-[10px] flex items-center justify-center rounded-full shadow-xs border border-[#dfcbba]">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Cart Button (Always Visible across Desktop & Mobile) */}
            <Link
              href="/cart"
              className="relative flex p-2 rounded-full text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba] hover:border-agri-gold transition shadow-2xs flex-shrink-0 items-center justify-center"
              title="Shopping Cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-agri-gold text-[#01422e] font-bold text-[10px] flex items-center justify-center rounded-full shadow-xs border border-[#dfcbba]">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Customer User Dropdown or Sign In (Desktop Only - Mobile accesses via bottom nav) */}
            {user && user.role !== 'admin' ? (
              <div className="relative hidden md:block flex-shrink-0">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-1.5 py-2 px-3 sm:px-4 bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba] rounded-full text-xs sm:text-sm font-bold text-[#01422e] transition flex-shrink-0 whitespace-nowrap cursor-pointer shadow-2xs"
                >
                  <User className="w-4 h-4 text-agri-gold-dark flex-shrink-0" />
                  <span className="max-w-[85px] sm:max-w-[120px] truncate whitespace-nowrap">
                    {user?.name?.trim() ? user.name.trim().split(' ')[0] : (user?.email ? user.email.split('@')[0] : 'Account')}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" />
                </button>

                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-agri-cream-dark py-2 z-50 animate-fade-in"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-xs text-gray-500 font-medium">Logged in as Customer</p>
                      <p className="text-sm font-bold text-[#01422e] truncate">{user?.name || user?.email || 'Customer'}</p>
                      <p className="text-[11px] text-gray-400 truncate">{user?.email || ''}</p>
                    </div>

                    <Link
                      href="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-[#f5efe6] transition"
                    >
                      <User className="w-4 h-4 text-agri-gold-dark" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-[#f5efe6] transition"
                    >
                      <PackageCheck className="w-4 h-4 text-agri-gold-dark" />
                      <span>My Orders</span>
                    </Link>

                    <div className="border-t border-gray-100 my-1"></div>

                    <button
                      onClick={() => {
                        logout();
                        setUserDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => {
                  if (setAuthModalMessage) setAuthModalMessage('');
                  setAuthModalOpen(true);
                }}
                className="hidden md:flex items-center gap-2 py-2 sm:py-2.5 px-4 sm:px-6 bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba] text-[#01422e] text-sm sm:text-[15px] font-extrabold rounded-full shadow-2xs hover:shadow-xs transition cursor-pointer flex-shrink-0 whitespace-nowrap"
                title="Sign In"
              >
                <User className="w-4 h-4 text-agri-gold-dark flex-shrink-0" />
                <span className="whitespace-nowrap">Sign In</span>
              </button>
            )}

            {/* Mobile Drawer Toggle Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-1.5 sm:p-2 rounded-xl text-[#01422e] hover:bg-agri-cream/60 transition flex-shrink-0"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>
        </div>

        {/* App-Style Search Bar on Mobile */}
        <div className="md:hidden pb-2.5 pt-0 relative">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="search ghee,aata"
              className="w-full pl-9 pr-8 py-2 text-xs bg-[#f5efe6]/70 focus:bg-white border border-[#dfcbba] rounded-full focus:outline-none focus:ring-1 focus:ring-agri-gold text-gray-800 placeholder-gray-500 shadow-2xs"
            />
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#01422e]/70" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-gray-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* Mobile Instant Live Search Dropdown */}
          {searchQuery.trim() && liveSearchResults.length > 0 && (
            <div className="mt-1.5 bg-white rounded-2xl shadow-xl border border-agri-cream-dark p-2 divide-y divide-gray-50 max-h-60 overflow-y-auto">
              {liveSearchResults.map((prod) => (
                <Link
                  key={prod._id || prod.id}
                  href={`/products/${prod._id || prod.id || prod.slug}`}
                  onClick={() => setSearchQuery('')}
                  className="p-2 flex items-center gap-3 active:bg-[#f5efe6] rounded-xl"
                >
                  <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0 border border-gray-100">
                    <Image
                      src={prod.images?.[0] || prod.image || '/logo.png'}
                      alt={prod.name}
                      fill
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-xs font-bold text-gray-900 truncate">{prod.name}</p>
                    <p className="text-[10px] text-agri-gold-dark font-semibold">₹{prod.price} • {prod.category}</p>
                  </div>
                </Link>
              ))}
              <button
                onClick={handleSearchSubmit}
                className="w-full mt-1 py-1.5 text-center text-xs font-bold text-[#01422e] bg-[#f5efe6] rounded-lg"
              >
                View all results for &quot;{searchQuery}&quot; →
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-agri-cream-dark bg-white px-4 py-4 space-y-2 shadow-lg animate-fade-in">
          <div className="pb-2 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Navigation</p>
            <div className="flex flex-col space-y-1">
              {navbarSections.map((sec) => {
                const isActive = isLinkActive(sec.url);
                return (
                  <Link
                    key={sec._id || sec.id || sec.title}
                    href={sec.url}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                      isActive ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                    }`}
                  >
                    <span>{sec.title}</span>
                    {sec.badge && (
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        isActive ? 'bg-white/20 text-white' : 'bg-agri-gold/20 text-agri-gold-dark'
                      }`}>
                        {sec.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          {user && user.role !== 'admin' && (
            <div className="pt-2 border-t border-gray-100 space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">My Account</p>
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-[#f5efe6] rounded-xl transition cursor-pointer"
              >
                <User className="w-4 h-4 text-agri-gold-dark" />
                <span>My Profile</span>
              </Link>
              <Link
                href="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-[#f5efe6] rounded-xl transition cursor-pointer"
              >
                <PackageCheck className="w-4 h-4 text-agri-gold-dark" />
                <span>My Orders</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout ({user?.name || user?.email || 'Account'})</span>
              </button>
            </div>
          )}
        </div>
      )}

    </header>
  );
}
