"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import { toggleVoiceRecognition } from '../lib/voiceSearch';
import { createEmptyMobileLayout, mergeMobileLayout, resolveFontStack, safeMobileHref } from '../lib/mobileLayout';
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
  LayoutDashboard,
  MapPin,
  Truck,
  Mic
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
  const [mobileLayout, setMobileLayout] = useState(() => createEmptyMobileLayout());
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
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [mobileCategoryExpanded, setMobileCategoryExpanded] = useState(false);
  const [tabletSearchOpen, setTabletSearchOpen] = useState(false);
  const categoryTimeoutRef = useRef(null);

  const handleCategoryMouseEnter = () => {
    if (categoryTimeoutRef.current) clearTimeout(categoryTimeoutRef.current);
    setCategoryDropdownOpen(true);
  };

  const handleCategoryMouseLeave = () => {
    categoryTimeoutRef.current = setTimeout(() => {
      setCategoryDropdownOpen(false);
    }, 180);
  };

  const [adminCategories, setAdminCategories] = useState([]);

  // Dynamically compute dropdown columns from all active Admin Panel Categories & Subcategories
  const myntraDropdownCategories = useMemo(() => {
    if (adminCategories && adminCategories.length > 0) {
      return adminCategories
        .filter(c => c.isActive !== false)
        .map((cat) => {
          const subItems = Array.isArray(cat.subcategories) ? cat.subcategories.filter(Boolean) : [];
          const items = subItems.map((sub) => ({
            label: sub,
            href: `/products?category=${encodeURIComponent(cat.name)}&subCategory=${encodeURIComponent(sub)}`,
            isHighlight: sub.toLowerCase().includes('50%') || sub.toLowerCase().includes('deal')
          }));

          items.push({
            label: `All ${cat.name}`,
            href: `/products?category=${encodeURIComponent(cat.name)}`,
            isAll: true
          });

          return {
            title: cat.name,
            slug: cat.slug || cat.name,
            href: `/products?category=${encodeURIComponent(cat.name)}`,
            items
          };
        });
    }
    return [];
  }, [adminCategories]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Prevent background scroll on both html and body when mobile drawer is open
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (mobileMenuOpen) {
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
        document.body.style.overscrollBehavior = 'none';
      } else {
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        document.body.style.overscrollBehavior = '';
      }
    }
    return () => {
      if (typeof window !== 'undefined') {
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        document.body.style.overscrollBehavior = '';
      }
    };
  }, [mobileMenuOpen]);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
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
          topStripText: res.settings.topStripText ? res.settings.topStripText.replace(/Vedic\s*/gi, '') : '',
          freeDeliveryText: res.settings.freeDeliveryText || ''
        });
        setMobileLayout(mergeMobileLayout(res.settings.mobileLayout));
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
        const [res, catRes] = await Promise.all([
          api.getNavbarSections(),
          api.getCategories().catch(() => ({ success: false, categories: [] }))
        ]);
        if (catRes && catRes.success && catRes.categories && catRes.categories.length > 0) {
          setAdminCategories(catRes.categories);
        }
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

  const handleVoiceSearch = () => {
    toggleVoiceRecognition({
      recognitionRef: voiceRecognitionRef,
      isListening: isVoiceListening,
      setIsListening: setIsVoiceListening,
      setVoiceNotice,
      onTranscript: (text) => setSearchQuery(text),
      onFinal: (finalText) => {
        setSearchQuery(finalText);
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
        setTabletSearchOpen(false);
        setSearchFocused(false);
        router.push(`/products?search=${encodeURIComponent(finalText)}`);
      },
    });
  };

  const defaultUserAddr = useMemo(() => {
    if (!user || user.role === 'admin') return null;
    if (Array.isArray(user.addresses) && user.addresses.length > 0) {
      return user.addresses.find((a) => a.isDefault) || user.addresses[0];
    }
    return user.address || null;
  }, [user]);

  const mobileDeliveryLabel = useMemo(() => {
    const tagOrCity = defaultUserAddr?.tag || defaultUserAddr?.city || '';
    const pin = defaultUserAddr?.pincode || '';
    if (tagOrCity && pin) return `${String(tagOrCity).toUpperCase()} – ${pin}`;
    return pin || tagOrCity || 'Select Address';
  }, [defaultUserAddr]);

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
    <>
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md shadow-xs border-b border-agri-cream-dark transition-all">
      
      {/* Mobile Announcement Bar: Slim, centred cream strip (Admin controlled) */}
      {mobileLayout.visibility.announcement !== false && (() => {
        const mText = String(mobileLayout.announcement.text || '').trim() || String(topOffer.freeDeliveryText || '').trim() || String(topOffer.topStripText || '').trim();
        const mIcon = String(mobileLayout.announcement.iconUrl || '').trim();
        const mLink = safeMobileHref(mobileLayout.announcement.link);
        if (!mText && !mIcon) return null;
        const inner = (
          <span className="inline-flex items-center justify-center gap-1.5 text-[11.5px] font-semibold tracking-wide truncate max-w-full">
            {mIcon && (
              <img
                src={mIcon}
                alt={mobileLayout.announcement.iconAlt || ''}
                className="w-4 h-4 object-contain flex-shrink-0"
              />
            )}
            {mText && <span className="truncate">{mText}</span>}
          </span>
        );
        return (
          <div
            className="flex md:hidden items-center justify-center py-1.5 px-3 border-b border-agri-cream-dark/70 text-center"
            style={{
              backgroundColor: mobileLayout.announcement.bgColor || '#EEDCCD',
              color: mobileLayout.announcement.textColor || '#01422E',
              fontFamily: resolveFontStack(mobileLayout.theme?.bodyFont, 'Source Sans 3'),
            }}
          >
            {mLink ? <Link href={mLink} className="max-w-full">{inner}</Link> : inner}
          </div>
        );
      })()}

      {/* Desktop Dynamic Running Marquee Top Announcement Strip (Preserved untouched) */}
      <div className="hidden md:flex bg-[#eedccd] text-[#01422e] py-1.5 px-3 border-b border-agri-cream-dark/80 overflow-hidden items-center shadow-2xs">
        <marquee
          scrollamount="9"
          className="w-full text-xs sm:text-sm font-bold text-[#01422e] tracking-wide whitespace-nowrap"
        >
          {offerMarqueeText}
        </marquee>
      </div>

      {/* Main Navbar (Mobile custom app header + Desktop navbar) */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-5 xl:px-12">
        {/* ================= MOBILE TOP HEADER ROW: Hamburger | Centred Logo | Account & Cart ================= */}
        {mobileLayout.visibility.navbar !== false && (
        <div className="flex md:hidden items-center justify-between py-2 gap-2">
          {/* Left: Hamburger Menu Button */}
          <div className="flex items-center justify-start w-16 flex-shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 -ml-1 rounded-xl text-[#01422e] hover:bg-agri-cream/60 active:scale-95 transition flex-shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Center: Brand Logo (Admin-uploaded mobile logo override supported) */}
          <Link href="/" className="flex items-center justify-center text-center group min-w-0 flex-1">
            {mobileLayout.navbar.logoUrl ? (
              <div className="flex items-center justify-center gap-2 max-w-[190px]">
                <img
                  src={mobileLayout.navbar.logoUrl}
                  alt={mobileLayout.navbar.brandTitle || 'Brand Logo'}
                  className="h-9 w-auto max-w-[170px] object-contain"
                />
                {mobileLayout.navbar.brandTitle && (
                  <div className="flex flex-col items-start leading-none min-w-0">
                    <span
                      className="font-bold text-[18px] text-[#01422E] truncate"
                      style={{ fontFamily: resolveFontStack(mobileLayout.theme?.headingFont, 'Merriweather') }}
                    >
                      {mobileLayout.navbar.brandTitle}
                    </span>
                    {mobileLayout.navbar.brandTagline && (
                      <span className="text-[7px] tracking-[0.16em] text-agri-gold-dark font-bold uppercase mt-0.5 truncate">
                        {mobileLayout.navbar.brandTagline}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <div className="relative w-8 h-6 flex items-center justify-center flex-shrink-0">
                  <Image
                    src="/logo.png"
                    alt="Agrivedam Logo"
                    fill
                    sizes="32px"
                    className="object-contain"
                    priority
                  />
                </div>
                <span className="font-agrivedam-logo font-extrabold text-[19px] text-[#113c1a] leading-none mt-0.5 whitespace-nowrap">
                  {mobileLayout.navbar.brandTitle || 'AGRIVEDAM'}
                </span>
                <span
                  style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                  className="font-agrivedam-tagline text-[6.5px] tracking-[0.18em] text-agri-gold-dark font-extrabold uppercase mt-0.5 leading-none whitespace-nowrap"
                >
                  {mobileLayout.navbar.brandTagline || 'FOR BETTER TOMORROW'}
                </span>
              </div>
            )}
          </Link>

          {/* Right: Wishlist & Cart Icons (min 44x44px touch targets) */}
          <div className="flex items-center justify-end gap-0 flex-shrink-0">
            <Link
              href="/wishlist"
              className="relative w-11 h-11 rounded-full text-[#01422e] hover:bg-agri-cream/60 transition flex items-center justify-center"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5 stroke-[1.8]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[16px] h-[16px] px-1 bg-[#01422E] text-white font-bold text-[9px] flex items-center justify-center rounded-full border border-white">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              className="relative w-11 h-11 -mr-1.5 rounded-full text-[#01422e] hover:bg-agri-cream/60 transition flex items-center justify-center"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="w-5 h-5 stroke-[1.8]" />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[16px] h-[16px] px-1 bg-[#01422E] text-white font-bold text-[9px] flex items-center justify-center rounded-full border border-white">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
        )}

        {/* ================= DESKTOP / TABLET MAIN NAVBAR ROW ================= */}
        <div className="hidden md:grid md:grid-cols-[1fr_auto_1fr] lg:flex lg:items-center lg:justify-between h-20 items-center gap-2 lg:gap-3 xl:gap-4">

          {/* Tablet Drawer Toggle Button (Left side below 1024px, hidden on Laptop/Desktop lg+) */}
          <div className="flex items-center justify-start lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#01422e] hover:bg-agri-cream/60 transition flex-shrink-0 cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Brand Logo & Name (Logo beside brand name on tablet, laptop & all desktop/full screens) */}
          <Link href="/" className="flex items-center gap-2.5 lg:gap-3 text-left flex-shrink-0 justify-self-center lg:justify-self-auto group">
            <div className="relative w-8 h-8 lg:w-12 lg:h-12 xl:w-14 xl:h-14 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              {mobileLayout.navbar.desktopLogoUrl ? (
                <img
                  src={mobileLayout.navbar.desktopLogoUrl}
                  alt="Agrivedam Logo"
                  className="w-full h-full object-contain"
                />
              ) : (
                <Image
                  src="/logo.png"
                  alt="Agrivedam Logo"
                  fill
                  sizes="(max-width: 1023px) 32px, 56px"
                  className="object-contain"
                  priority
                />
              )}
            </div>
            <div className="flex flex-col items-start justify-center">
              <span className="font-agrivedam-logo font-extrabold text-lg sm:text-xl lg:text-[22px] xl:text-[26px] text-[#113c1a] leading-none">
                AGRIVEDAM
              </span>
              <span
                style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                className="font-agrivedam-tagline text-[7px] sm:text-[8px] md:text-[8.5px] tracking-wider sm:tracking-widest text-agri-gold-dark font-extrabold uppercase mt-1 leading-none"
              >
                FOR BETTER TOMORROW
              </span>
            </div>
          </Link>

          {/* Desktop / Laptop Navigation Links (Shown from lg 1024px+ above tablet) */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-7 text-[13px] xl:text-[15px] font-bold">
            {/* 1. Home */}
            <Link
              href="/"
              className={`relative py-1 transition-colors whitespace-nowrap ${
                pathname === '/' ? 'text-agri-gold-dark font-black' : 'text-gray-700 hover:text-[#01422e]'
              }`}
            >
              <span>Home</span>
              {pathname === '/' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
              )}
            </Link>

            {/* 2. Shop by Category (Myntra-Inspired Hover Dropdown) */}
            <div
              className="relative"
              onMouseEnter={handleCategoryMouseEnter}
              onMouseLeave={handleCategoryMouseLeave}
            >
              <Link
                href="/categories"
                className={`relative py-1 transition-colors whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                  categoryDropdownOpen || pathname.startsWith('/categories') || pathname === '/products'
                    ? 'text-agri-gold-dark font-black'
                    : 'text-gray-700 hover:text-[#01422e]'
                }`}
                aria-haspopup="true"
                aria-expanded={categoryDropdownOpen}
              >
                <span>Shop by Category</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${categoryDropdownOpen ? 'rotate-180 text-agri-gold-dark' : 'text-gray-500'}`} />
                {(pathname.startsWith('/categories') || (pathname === '/products' && !categoryDropdownOpen)) && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
                )}
              </Link>

              {/* Clean Amazon/Myntra-Style Category Dropdown */}
              {categoryDropdownOpen && (
                <div
                  style={{ left: 0, right: 0, margin: '0 auto' }}
                  className="fixed inset-x-0 mx-auto top-[104px] w-fit max-w-[94vw] 2xl:max-w-[1440px] max-h-[75vh] overflow-y-auto bg-white rounded-xl shadow-xl border border-gray-200/90 px-6 py-5 z-50 animate-fade-in"
                  onMouseEnter={handleCategoryMouseEnter}
                  onMouseLeave={handleCategoryMouseLeave}
                >
                  <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
                    {myntraDropdownCategories.map((col, cIdx) => (
                      <div key={cIdx} className="w-auto">
                        <Link
                          href={col.href}
                          onClick={() => setCategoryDropdownOpen(false)}
                          className="inline-block whitespace-nowrap font-bold text-[13px] text-[#01422e] hover:text-agri-gold-dark hover:underline transition-colors mb-1.5"
                        >
                          {col.title}
                        </Link>

                        <ul className="space-y-1">
                          {col.items.map((item, iIdx) => (
                            <li key={iIdx}>
                              <Link
                                href={item.href}
                                onClick={() => setCategoryDropdownOpen(false)}
                                className={`inline-block whitespace-nowrap text-xs leading-snug transition-colors py-0.5 ${
                                  item.isAll
                                    ? 'font-semibold text-[#01422e]/85 hover:text-agri-gold-dark hover:underline pt-0.5'
                                    : item.isHighlight
                                      ? 'font-semibold text-rose-600 hover:text-rose-700 hover:underline'
                                      : 'text-gray-600 hover:text-[#01422e] hover:underline'
                                }`}
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. About Us */}
            <Link
              href="/about"
              className={`relative py-1 transition-colors whitespace-nowrap ${
                pathname === '/about' ? 'text-agri-gold-dark font-black' : 'text-gray-700 hover:text-[#01422e]'
              }`}
            >
              <span>About Us</span>
              {pathname === '/about' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
              )}
            </Link>

            {/* 4. Blog */}
            <Link
              href="/blogs"
              className={`relative py-1 transition-colors whitespace-nowrap ${
                pathname.startsWith('/blogs') ? 'text-agri-gold-dark font-black' : 'text-gray-700 hover:text-[#01422e]'
              }`}
            >
              <span>Blog</span>
              {pathname.startsWith('/blogs') && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
              )}
            </Link>

            {/* 5. Track Order */}
            <Link
              href="/track"
              className={`relative py-1 transition-colors whitespace-nowrap ${
                pathname === '/track' ? 'text-agri-gold-dark font-black' : 'text-gray-700 hover:text-[#01422e]'
              }`}
            >
              <span>Track Order</span>
              {pathname === '/track' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
              )}
            </Link>

            {/* 6. Know Your Farms */}
            <Link
              href="/farm-life"
              className={`relative py-1 transition-colors whitespace-nowrap ${
                pathname === '/farm-life' || pathname === '/know-your-farms' ? 'text-agri-gold-dark font-black' : 'text-gray-700 hover:text-[#01422e]'
              }`}
            >
              <span>Know Your Farms</span>
              {(pathname === '/farm-life' || pathname === '/know-your-farms') && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-agri-gold rounded-full" />
              )}
            </Link>
          </nav>

          {/* Right Action Cluster: On tablet (<lg) Search icon stays rightmost; on lg+ desktop: [Search] [Wishlist] [Cart] [Account] */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 xl:gap-3 min-w-0 justify-self-end lg:justify-self-auto">
            
            {/* Tablet Compact Search Toggle (768px - 1023px, keeps centered logo completely unobstructed) */}
            <button
              type="button"
              onClick={() => {
                setTabletSearchOpen((prev) => !prev);
                setSearchFocused(true);
              }}
              className={`lg:hidden order-last flex items-center justify-center p-2 rounded-full border transition shadow-2xs flex-shrink-0 cursor-pointer ${
                tabletSearchOpen
                  ? 'bg-[#01422e] text-agri-gold border-[#01422e]'
                  : 'text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border-[#dfcbba] hover:border-agri-gold'
              }`}
              title="Search products"
              aria-label="Toggle search bar"
            >
              {tabletSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            {/* Search Bar with Instant Live Results + Voice Search (Inline from 1024px+ / lg+) */}
            <div className="relative hidden lg:block order-first flex-shrink-0">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="search ghee,aata"
                  className="w-40 focus:w-48 xl:w-64 xl:focus:w-64 pl-7 xl:pl-8 pr-12 xl:pr-14 py-1.5 xl:py-2 text-xs bg-agri-cream/30 hover:bg-agri-cream/50 focus:bg-white border border-agri-cream-dark rounded-full focus:outline-none focus:ring-1 focus:ring-agri-gold transition-all text-gray-800 placeholder-gray-400"
                />
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-agri-green/60 pointer-events-none" />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSearchFocused(false);
                      }}
                      className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleVoiceSearch}
                    title={isVoiceListening ? 'Listening... Click to stop' : 'Voice Search'}
                    aria-label="Voice search"
                    className={`p-1 rounded-full transition cursor-pointer ${
                      isVoiceListening
                        ? 'text-red-600 bg-red-50 ring-1 ring-red-300 animate-pulse'
                        : 'text-[#01422e]/75 hover:text-[#01422e] hover:bg-agri-cream/60'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </button>
                </div>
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
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-agri-gold text-[#01422e] dark:text-black font-bold text-[10px] flex items-center justify-center rounded-full shadow-xs border border-[#dfcbba] dark:border-[#121c17]">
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
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-agri-gold text-[#01422e] dark:text-black font-bold text-[10px] flex items-center justify-center rounded-full shadow-xs border border-[#dfcbba] dark:border-[#121c17]">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Customer User Dropdown or Sign In (Desktop Only - Mobile accesses via bottom nav) */}
            {user && user.role !== 'admin' ? (
              <div className="relative hidden md:block flex-shrink-0">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="relative flex w-9 h-9 rounded-full text-[#01422e] bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba] hover:border-agri-gold transition shadow-2xs flex-shrink-0 items-center justify-center cursor-pointer"
                  title={user?.phone ? `+91 ${String(user.phone).slice(-10)}` : (user?.name || 'My Account')}
                  aria-label="Account menu"
                >
                  <span className="font-serif font-extrabold text-sm leading-none uppercase">
                    {(String(user?.name || '').trim().charAt(0) || 'U').toUpperCase()}
                  </span>
                </button>

                {userDropdownOpen && (
                  <div
                    className="user-profile-dropdown absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-agri-cream-dark py-2 z-50 animate-fade-in"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-xs text-gray-500 font-medium">Logged in as Customer</p>
                      <p className="text-sm font-bold text-[#01422e] truncate">
                        {user?.phone ? `+91 ${String(user.phone).slice(-10)}` : (user?.name || 'Customer')}
                      </p>
                    </div>

                    <Link
                      href="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-[#f5efe6] dark:hover:!text-black transition"
                    >
                      <User className="w-4 h-4 text-agri-gold-dark" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-[#f5efe6] dark:hover:!text-black transition"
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
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:!text-black transition cursor-pointer"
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
                className="hidden md:flex w-9 h-9 items-center justify-center bg-[#f5efe6] hover:bg-[#ece3d4] border border-[#dfcbba] hover:border-agri-gold text-[#01422e] rounded-full shadow-2xs hover:shadow-xs transition cursor-pointer flex-shrink-0"
                title="Account Login / Sign Up"
                aria-label="Account Login / Sign Up"
              >
                <User className="w-4 h-4 text-agri-gold-dark flex-shrink-0" />
              </button>
            )}

          </div>
        </div>

        {/* Tablet Expandable Search Strip (Shown below 768px-1023px header when Search icon tapped) */}
        {tabletSearchOpen && (
          <div className="hidden md:block lg:hidden pb-3 pt-1 relative">
            <form
              onSubmit={(e) => {
                handleSearchSubmit(e);
                setTabletSearchOpen(false);
              }}
              className="relative flex items-center bg-white border border-[#d6ded4] rounded-full shadow-xs focus-within:ring-1 focus-within:ring-[#01422e]"
            >
              <Search className="w-4 h-4 ml-3.5 text-[#01422e]/75 flex-shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for organic foods (e.g. ghee, atta, dal...)"
                className="w-full pl-2.5 pr-16 py-2 text-xs bg-transparent rounded-full focus:outline-none text-gray-800 placeholder-gray-500"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  title={isVoiceListening ? 'Listening... Click to stop' : 'Voice Search'}
                  aria-label="Voice search"
                  className={`p-1.5 rounded-full transition cursor-pointer ${
                    isVoiceListening
                      ? 'text-red-600 bg-red-50 ring-1 ring-red-300 animate-pulse'
                      : 'text-[#01422e] hover:bg-[#f5efe6]'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>
            </form>

            {searchQuery.trim() && (
              <div className="mt-2 bg-white rounded-2xl shadow-xl border border-agri-cream-dark p-2 divide-y divide-gray-50 max-h-64 overflow-y-auto z-50">
                {liveSearchResults.length > 0 ? (
                  liveSearchResults.map((prod) => (
                    <Link
                      key={prod._id || prod.id}
                      href={`/products/${prod._id || prod.id || prod.slug}`}
                      onClick={() => {
                        setSearchQuery('');
                        setTabletSearchOpen(false);
                      }}
                      className="p-2 flex items-center gap-3 hover:bg-[#f5efe6] rounded-xl transition"
                    >
                      <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0 border border-gray-100">
                        <Image
                          src={prod.images?.[0] || prod.image || '/logo.png'}
                          alt={prod.name}
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-gray-900 truncate">{prod.name}</p>
                        <p className="text-[11px] font-bold text-[#01422e]">₹{prod.price}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="p-3 text-xs text-gray-500 text-center">No matching products found.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 02. Mobile Delivery Bar (Single compact strip — Admin controlled) */}
        {mobileLayout.visibility.deliveryBar !== false && (
          <div
            className="flex md:hidden items-center justify-between gap-2 rounded-xl px-3 py-1.5 mb-2 text-[11px] border border-[#01422E]/10"
            style={{
              backgroundColor: mobileLayout.deliveryBar?.bgColor || '#EEF3EC',
              color: mobileLayout.deliveryBar?.textColor || '#01422E',
              fontFamily: resolveFontStack(mobileLayout.theme?.bodyFont, 'Source Sans 3'),
            }}
          >
            {user && user.role !== 'admin' ? (
              <Link href="/profile" className="flex items-center gap-1 min-w-0 font-medium truncate">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">
                  {mobileLayout.deliveryBar?.prefixText ? `${mobileLayout.deliveryBar.prefixText} ` : ''}
                  <strong>{mobileDeliveryLabel}</strong>
                </span>
                <ChevronDown className="w-3 h-3 flex-shrink-0 opacity-70" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (setAuthModalMessage) setAuthModalMessage('Sign in to select your saved delivery address.');
                  setAuthModalOpen(true);
                }}
                className="flex items-center gap-1 min-w-0 font-medium truncate cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">
                  {mobileLayout.deliveryBar?.prefixText ? `${mobileLayout.deliveryBar.prefixText} ` : ''}
                  <strong>{mobileDeliveryLabel}</strong>
                </span>
                <ChevronDown className="w-3 h-3 flex-shrink-0 opacity-70" />
              </button>
            )}

            {String(mobileLayout.deliveryBar?.deliveryText || topOffer.freeDeliveryText || '').trim() && (
              <div className="flex items-center gap-1 text-[10.5px] font-semibold flex-shrink-0 truncate max-w-[46%]">
                <Truck className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">
                  {String(mobileLayout.deliveryBar?.deliveryText || '').trim() || topOffer.freeDeliveryText}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 03. Mobile Full-Width Rounded Search Bar Directly Below Delivery Bar (Admin controlled) */}
        {mobileLayout.visibility.search !== false && (
        <div className="md:hidden pb-2.5 pt-0.5 relative">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center bg-white border border-[#01422E]/35 rounded-full shadow-2xs focus-within:ring-1 focus-within:ring-[#01422e] min-h-[44px]">
            <Search className="w-4 h-4 ml-3.5 text-[#01422e] flex-shrink-0" />
            <input
              id="mobile-header-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={mobileLayout.search.placeholder || 'Search'}
              aria-label="Search products"
              className="w-full pl-2.5 pr-2 py-2.5 text-[13px] bg-transparent rounded-full focus:outline-none text-gray-800 placeholder-gray-500"
              style={{ fontFamily: resolveFontStack(mobileLayout.theme?.bodyFont, 'Source Sans 3') }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 flex-shrink-0"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {mobileLayout.search.showVoiceSearch !== false && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                title={isVoiceListening ? 'Listening... Tap to stop' : 'Voice Search'}
                className={`w-11 h-11 flex items-center justify-center border-l border-gray-200 flex-shrink-0 rounded-r-full transition cursor-pointer ${
                  isVoiceListening
                    ? 'text-red-600 bg-red-50 animate-pulse'
                    : 'text-[#1f2937] hover:text-[#01422e]'
                }`}
                aria-label="Voice search"
              >
                <Mic className="w-4 h-4" />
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
        )}

        {/* Live Voice Search Status Notice (Shown across Mobile, Tablet, Laptop & Desktop when mic is active or blocked) */}
        {voiceNotice && (
          <div className="pb-2 pt-0.5 flex items-center justify-center">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold shadow-xs border ${
              isVoiceListening
                ? 'bg-emerald-50 text-[#01422e] border-emerald-300'
                : 'bg-amber-50 text-amber-900 border-amber-300'
            }`}>
              <Mic className={`w-3.5 h-3.5 flex-shrink-0 ${isVoiceListening ? 'text-red-600 animate-pulse' : 'text-amber-700'}`} />
              <span>{voiceNotice}</span>
              <button
                type="button"
                onClick={() => {
                  if (isVoiceListening && voiceRecognitionRef.current) {
                    try { voiceRecognitionRef.current.stop(); } catch (_) {}
                  }
                  setIsVoiceListening(false);
                  setVoiceNotice('');
                }}
                className="ml-1 text-gray-500 hover:text-gray-800 cursor-pointer"
                aria-label="Dismiss voice notice"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

      </div>
    </header>

      {/* Full-Screen Mobile Drawer Overlay (Rendered outside header so background page is never visible or scrollable) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[9999] bg-white flex flex-col w-full h-[100dvh] overflow-hidden overscroll-contain animate-fade-in">
          {/* Drawer Top Header Bar */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-agri-cream-dark bg-[#fcfaf7] flex-shrink-0">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex flex-col items-center text-center"
            >
              <div className="relative w-8 h-6 flex items-center justify-center flex-shrink-0">
                <Image
                  src="/logo.png"
                  alt="Agrivedam Logo"
                  fill
                  sizes="32px"
                  className="object-contain"
                />
              </div>
              <span className="font-agrivedam-logo font-bold text-[20px] text-[#113c1a] leading-none mt-0.5">
                AGRIVEDAM
              </span>
              <span
                style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
                className="font-agrivedam-tagline text-[7px] tracking-[0.16em] text-agri-gold-dark font-bold uppercase mt-0.5 leading-none"
              >
                FOR BETTER TOMORROW
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-xl bg-white border border-agri-cream-dark text-[#01422e] hover:bg-agri-cream/50 transition cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Drawer Content */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-2 pb-10">
          <div className="pb-2 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Navigation</p>
            {mobileLayout.navbar.useCustomMenu &&
            Array.isArray(mobileLayout.navbar.menuItems) &&
            mobileLayout.navbar.menuItems.some((m) => m.visible !== false && m.title && m.url) ? (
              <div className="flex flex-col space-y-1">
                {mobileLayout.navbar.menuItems
                  .filter((m) => m.visible !== false && m.title && safeMobileHref(m.url))
                  .map((m, idx) => (
                    <Link
                      key={m.id || idx}
                      href={safeMobileHref(m.url)}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                        pathname === m.url ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                      }`}
                    >
                      {m.title}
                    </Link>
                  ))}
              </div>
            ) : (
            <div className="flex flex-col space-y-1">
              {/* 1. Home */}
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  pathname === '/' ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                }`}
              >
                Home
              </Link>

              {/* 2. Shop by Category (Tap to expand) */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileCategoryExpanded(!mobileCategoryExpanded)}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                    mobileCategoryExpanded || pathname.startsWith('/categories') || pathname === '/products'
                      ? 'bg-[#f5efe6] text-[#01422e]'
                      : 'text-gray-800 hover:bg-agri-cream/40'
                  }`}
                >
                  <span>Shop by Category</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${mobileCategoryExpanded ? 'rotate-180 text-agri-gold-dark' : 'text-gray-500'}`} />
                </button>

                {mobileCategoryExpanded && (
                  <div className="pl-3 pr-2 py-2 space-y-2 bg-[#fbf9f6] rounded-xl my-1 border border-[#dfcbba]/40 animate-fade-in">
                    {myntraDropdownCategories.map((cat, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <Link
                          href={cat.href}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setMobileCategoryExpanded(false);
                          }}
                          className="inline-block px-2 py-1 text-xs font-bold text-[#01422e] hover:text-agri-gold-dark hover:underline transition-colors"
                        >
                          {cat.title}
                        </Link>
                        {cat.items && cat.items.filter(i => !i.isAll).length > 0 && (
                          <div className="pl-4 flex flex-col items-start space-y-0.5">
                            {cat.items
                              .filter(i => !i.isAll)
                              .map((sub, sIdx) => (
                                <Link
                                  key={sIdx}
                                  href={sub.href}
                                  onClick={() => {
                                    setMobileMenuOpen(false);
                                    setMobileCategoryExpanded(false);
                                  }}
                                  className="inline-block py-0.5 text-[11px] text-gray-600 hover:text-[#01422e] hover:underline transition-colors"
                                >
                                  {sub.label}
                                </Link>
                              ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <Link
                      href="/products"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setMobileCategoryExpanded(false);
                      }}
                      className="inline-block px-2 pt-1 text-xs font-bold text-[#01422e] hover:underline"
                    >
                      View All Products ({allProducts.length || '10+'}) →
                    </Link>
                  </div>
                )}
              </div>

              {/* 3. About Us */}
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  pathname === '/about' ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                }`}
              >
                About Us
              </Link>

              {/* 4. Blog */}
              <Link
                href="/blogs"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  pathname.startsWith('/blogs') ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                }`}
              >
                Blog
              </Link>

              {/* 5. Track Order */}
              <Link
                href="/track"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  pathname === '/track' ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                }`}
              >
                Track Order
              </Link>

              {/* 6. Know Your Farms */}
              <Link
                href="/farm-life"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  pathname === '/farm-life' || pathname === '/know-your-farms' ? 'bg-[#01422e] text-white' : 'text-gray-800 hover:bg-agri-cream/40'
                }`}
              >
                Know Your Farms
              </Link>
            </div>
            )}
          </div>

          {user && user.role !== 'admin' && (
            <div className="user-profile-mobile pt-2 border-t border-gray-100 space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">My Account</p>
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-gray-800 hover:bg-[#f5efe6] dark:hover:!text-black rounded-xl transition cursor-pointer"
              >
                <User className="w-4 h-4 text-agri-gold-dark" />
                <span>My Profile</span>
              </Link>
              <Link
                href="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-gray-800 hover:bg-[#f5efe6] dark:hover:!text-black rounded-xl transition cursor-pointer"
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
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:!text-black rounded-xl transition cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout ({user?.name || user?.email || 'Account'})</span>
              </button>
            </div>
          )}
          </div>
        </div>
      )}
    </>
  );
}
