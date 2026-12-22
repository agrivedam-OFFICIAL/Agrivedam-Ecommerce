"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroSlider from '../components/HeroSlider';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { computeProductPricing, formatRupee } from '../lib/pricing';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Truck,
  RefreshCw,
  Award,
  Leaf,
  Layers,
  ChevronRight,
  ChevronLeft,
  ShoppingBag,
  Zap,
  CheckCircle2,
  Flame,
  Star,
  Video,
  Play,
  HeartHandshake
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { comboOffers = [], addComboToCart } = useCart();
  const { user, setAuthModalOpen, setAuthModalMessage } = useAuth();

  const [customerReviews, setCustomerReviews] = useState([]);
  const [videoReviews, setVideoReviews] = useState([]);
  const [feedbackVisible, setFeedbackVisible] = useState(true);
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [homeFarmOverview, setHomeFarmOverview] = useState(null);
  const [adminOnlyForYou, setAdminOnlyForYou] = useState([]);
  const [popularIndex, setPopularIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryIcon, setSelectedCategoryIcon] = useState('All Products');
  const [allCategoryMeta, setAllCategoryMeta] = useState({
    title: 'All Products',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85'
  });
  const categoryScrollRef = useRef(null);
  const videoScrollRef = useRef(null);

  const scrollCategories = (direction) => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const scrollVideoReels = (direction) => {
    if (videoScrollRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      videoScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Dynamic Categories from Database / Admin Panel
  const displayCategories = useMemo(() => {
    const allCat = {
      _id: 'all_products',
      id: 'All Products',
      name: allCategoryMeta.title || 'All Products',
      label: allCategoryMeta.title || 'All Products',
      image: allCategoryMeta.image || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85',
      bg: 'border-emerald-300'
    };

    if (categories && categories.length > 0) {
      const sorted = [...categories].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      const formatted = sorted.filter(c => c.isActive !== false).map(c => ({
        _id: c._id || c.id || c.name,
        id: c.name,
        name: c.name,
        label: c.name,
        image: c.image || 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
        bg: 'border-amber-200'
      }));
      return [allCat, ...formatted];
    }

    return [allCat];
  }, [categories, allCategoryMeta]);

  const discountedProducts = useMemo(() => {
    return allProducts
      .map((p) => ({ product: p, pricing: computeProductPricing(p) }))
      .filter(({ pricing }) => pricing.hasDiscount)
      .sort((a, b) => b.pricing.discountPct - a.pricing.discountPct)
      .slice(0, 7);
  }, [allProducts]);

  const [sectionHeadings, setSectionHeadings] = useState({
    homeIntroTag: 'Welcome to Agrivedam',
    homeIntroTitle: 'Explore the Goodness of Agrivedam',
    homeIntroSubtitle: 'Pure Gir cow Bilona Ghee, freshly stone-milled flours, and organic spices cultivated with traditional Ahimsa wisdom.',
    categoriesTag: 'Organic Staples',
    categoriesTitle: 'Shop by Category',
    categoriesSubtitle: 'Explore our range of pure & organic essentials',
    bestsellersTag: 'Farm-Fresh Essentials',
    bestsellersTitle: 'Featured Products',
    bestsellersSubtitle: 'Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms',
    bestSellingTag: 'Top Rated by Families',
    bestSellingTitle: 'Best Selling Products',
    bestSellingSubtitle: 'Our highest-reordered traditional essentials loved for authentic taste and purity.',
    usp1Title: '100% Traditional Purity',
    usp1Subtitle: 'Lab certified & zero chemicals',
    usp2Title: 'Express Delivery',
    usp2Subtitle: 'Safe tamper-proof packing',
    usp3Title: 'Traditional Methods',
    usp3Subtitle: 'Bilona Ghee & Stone Chakki',
    usp4Title: 'Easy Returns',
    usp4Subtitle: 'Hassle-free replacement',
    videoReviewsTag: 'Real Video Reviews & Unboxing Reels',
    videoReviewsTitle: 'Loved by Families Across India',
    videoReviewsSubtitle: 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.',
    newArrivalsTag: 'Fresh Harvest Batch',
    newArrivalsTitle: 'New Arrival',
    newArrivalsSubtitle: 'Newly added organic essentials from our trusted farms.',
    trendingTag: 'Trending Now',
    trendingTitle: 'Trending Products',
    trendingSubtitle: 'Popular organic staples currently trending across customer kitchens.',
    highDemandTag: 'Most Requested Batch',
    highDemandTitle: 'High Demand Products',
    highDemandSubtitle: 'Fast-moving organic staples loved and frequently restocked for Indian kitchens.',
    comboOffersTag: 'Seasonal Savings & Bundles',
    comboOffersTitle: 'Discounts & Vedic Combo Offers',
    comboOffersSubtitle: 'Handcrafted pure farm hampers, value family packs, and limited-harvest pantry discounts.',
    onlyForYouTag: 'Curated Selection',
    onlyForYouTitle: 'Only For You',
    onlyForYouSubtitle: 'Hand-selected standout pure staples — special curated picks from our organic farms.',
    knowYourFarmsTag: 'Pure Soil & Native Wisdom',
    knowYourFarmsTitle: 'Know Your Farms & Vedic Roots',
    knowYourFarmsSubtitle: 'Step inside our Gaushalas and traditional milling grounds. See how we care for indigenous Gir cows, harvest stone-ground wheat, and preserve the pristine integrity of every staple before it reaches your family kitchen.',
    customerReviewsTag: 'Patron Blessings & Experiences',
    customerReviewsTitle: 'What Families Say About Agrivedam',
    customerReviewsSubtitle: 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.'
  });

  useEffect(() => {
    // 1. Fetch Reviews
    api.getHomeReviews().then((res) => {
      if (res && res.success) {
        setFeedbackVisible(res.visible !== false);
        setCustomerReviews(res.reviews || []);
        setVideoReviews(Array.isArray(res.videoReviews) ? res.videoReviews : []);
      }
    }).catch((err) => console.error('Failed to load reviews:', err));

    // 2. Fetch Categories, Products & Headings Settings
    const safetyTimer = setTimeout(() => setLoading(false), 1500);

    async function loadData() {
      try {
        const [catRes, prodRes, ofyRes, offerRes, aboutRes] = await Promise.all([
          api.getCategories(),
          api.getProducts(),
          api.getOnlyForYou().catch(() => ({ items: [] })),
          api.getOfferSettings().catch(() => ({ settings: null })),
          api.getAboutContent().catch(() => ({ content: null })),
        ]);

        if (catRes.success && Array.isArray(catRes.categories)) setCategories(catRes.categories);
        if (catRes.success && catRes.allCategoryCard) {
          setAllCategoryMeta(prev => ({
            title: (catRes.allCategoryCard.title || '').trim() || prev.title,
            image: (catRes.allCategoryCard.image || '').trim() || prev.image
          }));
        }
        if (prodRes.success && Array.isArray(prodRes.products)) {
          setAllProducts(prodRes.products.filter((p) => p.status !== 'draft'));
        }
        if (ofyRes && ofyRes.success && Array.isArray(ofyRes.items) && ofyRes.items.length > 0) {
          setAdminOnlyForYou(ofyRes.items.filter(i => i.isActive !== false));
        }
        if (aboutRes && aboutRes.success && aboutRes.content?.homeFarmOverview) {
          setHomeFarmOverview(aboutRes.content.homeFarmOverview);
        }

        if (offerRes && offerRes.success && offerRes.settings) {
          const s = offerRes.settings;
          if (s.allCategoryTitle || s.allCategoryImage) {
            setAllCategoryMeta(prev => ({
              title: (s.allCategoryTitle || '').trim() || prev.title,
              image: (s.allCategoryImage || '').trim() || prev.image
            }));
          }
          const pickSetting = (val, fallback) => (val !== undefined && val !== null ? String(val).trim() : fallback);
          setSectionHeadings(prev => ({
            ...prev,
            homeIntroTag: pickSetting(s.homeIntroTag, prev.homeIntroTag),
            homeIntroTitle: pickSetting(s.homeIntroTitle, prev.homeIntroTitle),
            homeIntroSubtitle: pickSetting(s.homeIntroSubtitle, prev.homeIntroSubtitle),
            categoriesTag: pickSetting(s.categoriesTag, prev.categoriesTag),
            categoriesTitle: pickSetting(s.categoriesTitle, prev.categoriesTitle),
            categoriesSubtitle: pickSetting(s.categoriesSubtitle, prev.categoriesSubtitle),
            bestsellersTag: pickSetting(s.bestsellersTag, prev.bestsellersTag),
            bestsellersTitle: s.bestsellersTitle === 'Featured Bestsellers' ? prev.bestsellersTitle : pickSetting(s.bestsellersTitle, prev.bestsellersTitle),
            bestsellersSubtitle: pickSetting(s.bestsellersSubtitle, prev.bestsellersSubtitle),
            bestSellingTag: pickSetting(s.bestSellingTag, prev.bestSellingTag),
            bestSellingTitle: pickSetting(s.bestSellingTitle, prev.bestSellingTitle),
            bestSellingSubtitle: pickSetting(s.bestSellingSubtitle, prev.bestSellingSubtitle),
            usp1Title: s.usp1Title === 'Bilona Churned' ? prev.usp1Title : pickSetting(s.usp1Title, prev.usp1Title),
            usp1Subtitle: s.usp1Subtitle === 'Wooden-bilora method' ? prev.usp1Subtitle : pickSetting(s.usp1Subtitle, prev.usp1Subtitle),
            usp2Title: s.usp2Title === 'Cold Stone-Milled' ? prev.usp2Title : pickSetting(s.usp2Title, prev.usp2Title),
            usp2Subtitle: s.usp2Subtitle === 'Retains bran & fibers' ? prev.usp2Subtitle : pickSetting(s.usp2Subtitle, prev.usp2Subtitle),
            usp3Title: s.usp3Title === 'Ahimsa Sourced' ? prev.usp3Title : pickSetting(s.usp3Title, prev.usp3Title),
            usp3Subtitle: s.usp3Subtitle === 'Cruelty-free native cows' ? prev.usp3Subtitle : pickSetting(s.usp3Subtitle, prev.usp3Subtitle),
            usp4Title: s.usp4Title === 'NABL Certified' ? prev.usp4Title : pickSetting(s.usp4Title, prev.usp4Title),
            usp4Subtitle: s.usp4Subtitle === 'Zero synthetic chemicals' ? prev.usp4Subtitle : pickSetting(s.usp4Subtitle, prev.usp4Subtitle),
            videoReviewsTag: pickSetting(s.videoReviewsTag, prev.videoReviewsTag),
            videoReviewsTitle: pickSetting(s.videoReviewsTitle, prev.videoReviewsTitle),
            videoReviewsSubtitle: pickSetting(s.videoReviewsSubtitle, prev.videoReviewsSubtitle),
            newArrivalsTag: pickSetting(s.newArrivalsTag, prev.newArrivalsTag),
            newArrivalsTitle: s.newArrivalsTitle === 'New Arrivals Fresh Harvest' ? prev.newArrivalsTitle : pickSetting(s.newArrivalsTitle, prev.newArrivalsTitle),
            newArrivalsSubtitle: pickSetting(s.newArrivalsSubtitle, prev.newArrivalsSubtitle),
            trendingTag: pickSetting(s.trendingTag, prev.trendingTag),
            trendingTitle: pickSetting(s.trendingTitle, prev.trendingTitle),
            trendingSubtitle: pickSetting(s.trendingSubtitle, prev.trendingSubtitle),
            highDemandTag: pickSetting(s.highDemandTag, prev.highDemandTag),
            highDemandTitle: pickSetting(s.highDemandTitle, prev.highDemandTitle),
            highDemandSubtitle: pickSetting(s.highDemandSubtitle, prev.highDemandSubtitle),
            comboOffersTag: pickSetting(s.comboOffersTag, prev.comboOffersTag),
            comboOffersTitle: pickSetting(s.comboOffersTitle, prev.comboOffersTitle),
            comboOffersSubtitle: pickSetting(s.comboOffersSubtitle, prev.comboOffersSubtitle),
            onlyForYouTag: pickSetting(s.onlyForYouTag, prev.onlyForYouTag),
            onlyForYouTitle: pickSetting(s.onlyForYouTitle, prev.onlyForYouTitle),
            onlyForYouSubtitle: pickSetting(s.onlyForYouSubtitle, prev.onlyForYouSubtitle),
            knowYourFarmsTag: pickSetting(s.knowYourFarmsTag, prev.knowYourFarmsTag),
            knowYourFarmsTitle: pickSetting(s.knowYourFarmsTitle, prev.knowYourFarmsTitle),
            knowYourFarmsSubtitle: pickSetting(s.knowYourFarmsSubtitle, prev.knowYourFarmsSubtitle),
            customerReviewsTag: pickSetting(s.customerReviewsTag, prev.customerReviewsTag),
            customerReviewsTitle: pickSetting(s.customerReviewsTitle, prev.customerReviewsTitle),
            customerReviewsSubtitle: pickSetting(s.customerReviewsSubtitle, prev.customerReviewsSubtitle)
          }));
        }
      } catch (err) {
        console.error('Home load error:', err);
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    }

    loadData();
    return () => clearTimeout(safetyTimer);
  }, []);

  // Filter products for the interactive single-row showcase directly beneath Shop by Category
  const isAllCategorySelected = useMemo(() => {
    const cat = (selectedCategoryIcon || '').toLowerCase().trim();
    const customAllTitle = (allCategoryMeta.title || 'All Products').toLowerCase().trim();
    return !cat || cat === 'all products' || cat === customAllTitle;
  }, [selectedCategoryIcon, allCategoryMeta.title]);

  const categoryGridProducts = useMemo(() => {
    if (!allProducts.length) return [];

    const cat = (selectedCategoryIcon || '').toLowerCase().trim();
    if (isAllCategorySelected) {
      return allProducts;
    }

    return allProducts.filter(p => {
      const pCat = (p.category || '').toLowerCase().trim();
      const pSub = (p.subcategory || p.subCategory || '').toLowerCase().trim();
      const pName = (p.name || '').toLowerCase();
      const pBadge = (p.badge || '').toLowerCase();

      if (cat === 'atta' || cat.includes('aata') || cat.includes('flour')) {
        return pCat.includes('atta') || pCat.includes('flour') || pSub.includes('atta') || pName.includes('aata') || pName.includes('atta') || pName.includes('wheat');
      }
      if (cat === 'ghee') {
        return pCat.includes('ghee') || pSub.includes('ghee') || pName.includes('ghee') || pName.includes('bilona');
      }
      if (cat === 'oils' || cat === 'oil') {
        return pCat.includes('oil') || pSub.includes('oil') || pName.includes('oil') || pName.includes('mustard') || pName.includes('sesame');
      }
      if (cat === 'dal' || cat === 'pulses') {
        return pCat.includes('dal') || pCat.includes('pulse') || pSub.includes('dal') || pName.includes('dal') || pName.includes('moong') || pName.includes('chana');
      }
      if (cat === 'spices' || cat === 'spice') {
        return pCat.includes('spice') || pSub.includes('spice') || pName.includes('turmeric') || pName.includes('chilli') || pName.includes('masala') || pName.includes('coriander');
      }
      if (cat === 'combos' || cat === 'combo') {
        return pCat.includes('combo') || pName.includes('combo') || pBadge.includes('saver') || pBadge.includes('combo');
      }
      if (cat.includes('50%') || cat.includes('deal')) {
        const disc = Number(p.discountPercent) || 0;
        return disc >= 20 || p.isSale || pBadge.includes('sale') || pBadge.includes('deal');
      }

      // Dynamic category matching (handles exact & substring match across category/subCategory/name)
      return pCat === cat || pCat.includes(cat) || cat.includes(pCat) || pSub.includes(cat) || pName.includes(cat);
    });
  }, [allProducts, selectedCategoryIcon, isAllCategorySelected]);

  // Section 4: Featured Products (strictly matches selected Website Placement Section)
  const featuredBestsellers = useMemo(() => {
    const list = allProducts.filter((p) => {
      if (p.section === 'featured' || p.section === 'both') return true;
      if (p.section === 'bestseller' || p.section === 'new_arrival' || p.section === 'new' || p.section === 'trending' || p.section === 'high_demand' || p.section === 'standard') return false;
      return Boolean(p.featured);
    });
    return [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 7);
  }, [allProducts]);

  // Dedicated New Arrivals products (strictly matches selected Website Placement Section)
  const newArrivalProducts = useMemo(() => {
    const sorted = [...allProducts].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const taggedNew = sorted.filter((p) => {
      if (p.section === 'new_arrival' || p.section === 'new' || p.section === 'both') return true;
      if (p.section === 'featured' || p.section === 'bestseller' || p.section === 'trending' || p.section === 'high_demand' || p.section === 'standard') return false;
      return Boolean(p.isNewArrival);
    });
    return taggedNew.slice(0, 7);
  }, [allProducts]);

  // Dedicated Trending Products (directly below New Arrival, strictly matches Website Placement Section)
  const trendingProducts = useMemo(() => {
    const sorted = [...allProducts].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const taggedTrending = sorted.filter((p) => {
      if (p.section === 'trending' || p.section === 'both') return true;
      if (p.section === 'featured' || p.section === 'bestseller' || p.section === 'new_arrival' || p.section === 'new' || p.section === 'high_demand' || p.section === 'standard') return false;
      return Boolean(p.isTrending);
    });
    return taggedTrending.slice(0, 7);
  }, [allProducts]);

  // Dedicated High Demand Products (directly below Trending Products, strictly matches Website Placement Section)
  const highDemandProducts = useMemo(() => {
    const sorted = [...allProducts].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const taggedHighDemand = sorted.filter((p) => {
      if (p.section === 'high_demand' || p.section === 'both') return true;
      if (p.section === 'featured' || p.section === 'bestseller' || p.section === 'new_arrival' || p.section === 'new' || p.section === 'trending' || p.section === 'standard') return false;
      return Boolean(p.isHighDemand);
    });
    return taggedHighDemand.slice(0, 7);
  }, [allProducts]);

  // Section 6: Best Selling Products (strictly matches selected Website Placement Section)
  const bestSellingProducts = useMemo(() => {
    const list = allProducts.filter((p) => {
      if (p.section === 'bestseller' || p.section === 'both') return true;
      if (p.section === 'featured' || p.section === 'new_arrival' || p.section === 'new' || p.section === 'trending' || p.section === 'high_demand' || p.section === 'standard') return false;
      return Boolean(p.isBestseller || p.isTopRated || p.salesCount > 0 || (p.badge && p.badge.toUpperCase().includes('BESTSELLER')));
    });
    return [...list].slice(0, 7);
  }, [allProducts]);

  // Curated Showcase ("Only For You") - Uses Admin configured items, or curated top products as fallback
  const showcaseList = useMemo(() => {
    if (adminOnlyForYou && adminOnlyForYou.length > 0) {
      return adminOnlyForYou.map((item) => ({
        category: item.category || 'Curated Selection',
        product: {
          _id: item._id,
          id: item._id,
          name: item.title,
          description: item.description,
          image: item.image,
          images: [item.image],
          price: item.price,
          originalPrice: item.originalPrice,
          discountPercent: item.discountPercent,
          badge: item.badge,
          weight: item.weight,
          features: Array.isArray(item.features) && item.features.length > 0
            ? item.features
            : (typeof item.features === 'string' && item.features.length > 0
                ? item.features.split(',').map(s => s.trim()).filter(Boolean)
                : []),
          buttonText: item.buttonText || 'Buy Now',
          buttonLink: item.buttonLink || '/products'
        }
      }));
    }

    const fallbackList = (allProducts || []).filter(p => p.featured || p.isBestseller).slice(0, 3);
    const items = fallbackList.length > 0 ? fallbackList : (allProducts || []).slice(0, 3);
    return items.map((p) => ({
      category: p.category || 'Curated Selection',
      product: {
        ...p,
        features: Array.isArray(p.benefits) && p.benefits.length > 0
          ? p.benefits
          : [
              '100% Purity Certified',
              'Zero Chemical Preservatives',
              'Fresh Direct Farm Batch',
              'Lab Tested Quality'
            ],
        buttonText: 'Buy Now',
        buttonLink: `/products/${p.slug || p._id || p.id}`
      }
    }));
  }, [adminOnlyForYou, allProducts]);

  const handlePrevPopular = () => {
    if (showcaseList.length <= 1) return;
    setPopularIndex((prev) => (prev - 1 + showcaseList.length) % showcaseList.length);
  };

  const handleNextPopular = () => {
    if (showcaseList.length <= 1) return;
    setPopularIndex((prev) => (prev + 1) % showcaseList.length);
  };

  const handleBuyNow = (product) => {
    if (!product) return;
    if (!user) {
      if (setAuthModalMessage) setAuthModalMessage('Please sign in first to proceed with Instant Checkout.');
      setAuthModalOpen(true);
      return;
    }
    const pricing = computeProductPricing(product);
    const packLabel = product.unit || product.weight || 'Standard Pack';
    const instantItem = {
      ...product,
      price: pricing.currentPrice,
      originalPrice: pricing.origPrice,
      discountPercent: pricing.discountPct,
      unit: packLabel,
      weight: packLabel,
      quantity: 1,
      cartItemId: `${product._id || product.id}_${packLabel}`
    };
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('agrivedam_instant_buy', JSON.stringify(instantItem));
    }
    router.push('/checkout?mode=buynow');
  };

  const safePopularIndex = showcaseList.length > 0 ? (popularIndex % showcaseList.length) : 0;
  const currentPopularItem = showcaseList[safePopularIndex] || null;

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#fdfbf9]">
        {/* ================= MOBILE ONLY: SHOP BY CATEGORY ABOVE HERO (Image top, Text bottom, filters inline below Hero) ================= */}
        <section className="block sm:hidden bg-[#fdfbf9] px-3 pt-1.5 pb-1">
          <div
            className="flex items-start gap-2.5 overflow-x-auto scrollbar-none py-1 scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {displayCategories.map((cat) => {
              const catValue = cat.name || cat.label || cat.id;
              const isSelected =
                selectedCategoryIcon.toLowerCase() === catValue.toLowerCase() ||
                selectedCategoryIcon.toLowerCase() === String(cat.id).toLowerCase();
              return (
                <button
                  key={`mobile-cat-${cat._id || cat.id}`}
                  type="button"
                  onClick={() => setSelectedCategoryIcon(catValue)}
                  className="group flex-shrink-0 flex flex-col items-center min-w-[72px] px-1 cursor-pointer focus:outline-none"
                >
                  <div
                    className={`relative w-[68px] h-[54px] rounded-xl overflow-hidden bg-white shadow-xs flex items-center justify-center transition-all ${
                      isSelected
                        ? 'border-2 border-[#01422e] ring-1 ring-[#01422e]/40'
                        : 'border border-[#ecd9c6]'
                    }`}
                  >
                    <Image
                      src={cat.image}
                      alt={cat.name || cat.label}
                      fill
                      sizes="80px"
                      quality={90}
                      className="object-cover object-center group-active:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] font-bold leading-tight text-center flex items-center justify-center gap-0.5 whitespace-nowrap ${
                      isSelected ? 'text-[#01422e]' : 'text-gray-900'
                    }`}
                  >
                    <span>{cat.name || cat.label}</span>
                    <ChevronRight className={`w-3 h-3 flex-shrink-0 ${isSelected ? 'text-[#01422e]' : 'text-gray-500'}`} />
                  </span>
                  <span
                    className={`h-[2px] rounded-full transition-all duration-300 mt-1 ${
                      isSelected ? 'w-full bg-[#01422e]' : 'w-0 bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* ================= 1. HERO SLIDER ================= */}
        <HeroSlider />

        {/* ================= 2. HOMEPAGE INTRODUCTION (Hidden on mobile view, hidden completely if all fields cleared) ================= */}
        {(sectionHeadings.homeIntroTag || sectionHeadings.homeIntroTitle || sectionHeadings.homeIntroSubtitle) && (
        <section className="hidden sm:block pt-7 sm:pt-10 pb-3 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 text-center">
          <div className="max-w-2xl mx-auto space-y-2.5">
            {sectionHeadings.homeIntroTag && (
              <span className="inline-block text-[11px] sm:text-xs font-bold text-[#01422e] dark:text-emerald-300 uppercase tracking-widest bg-agri-gold/25 dark:bg-emerald-950/60 px-4 py-1 rounded-full border border-agri-gold/40 dark:border-emerald-800 shadow-2xs">
                {sectionHeadings.homeIntroTag}
              </span>
            )}
            {sectionHeadings.homeIntroTitle && (
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[34px] font-bold text-[#01422e] tracking-tight leading-snug">
                {sectionHeadings.homeIntroTitle}
              </h1>
            )}
            {sectionHeadings.homeIntroSubtitle && (
              <p className="text-xs sm:text-sm md:text-[15px] text-[#4a5d52] dark:text-gray-300 max-w-xl mx-auto leading-relaxed font-normal tracking-wide pt-0.5">
                {sectionHeadings.homeIntroSubtitle}
              </p>
            )}
          </div>
        </section>
        )}

        {/* ================= 3. SHOP BY CATEGORY SECTION (Desktop / Tablet below Hero; Mobile above Hero) ================= */}
        <section className="py-1.5 sm:py-8 max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12">
          
          <div className="hidden sm:block pt-4 pb-2 mb-2 space-y-6">
            
            {/* Minimalist Editorial Header (No Border, No Heavy Box) */}
            {(sectionHeadings.categoriesTitle || sectionHeadings.categoriesSubtitle) && (
            <div className="flex items-end justify-between gap-4">
              <div className="flex items-start gap-3">
                {sectionHeadings.categoriesTitle && (
                  <span className="w-1 h-7 sm:h-8 bg-[#01422e] dark:bg-emerald-500 rounded-full inline-block flex-shrink-0 mt-0.5" />
                )}
                <div>
                  {sectionHeadings.categoriesTitle && (
                    <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#01422e] dark:text-emerald-300 leading-tight tracking-tight">
                      {sectionHeadings.categoriesTitle}
                    </h2>
                  )}
                  {sectionHeadings.categoriesSubtitle && (
                    <p className="text-xs sm:text-sm text-[#5c685e] dark:text-gray-400 mt-0.5">
                      {sectionHeadings.categoriesSubtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Navigation Arrows (Desktop/Tablet) */}
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCategories('left')}
                  aria-label="Scroll Categories Left"
                  className="w-9 h-9 rounded-full bg-white dark:bg-[#0c1410] hover:bg-[#f5efe6] text-[#01422e] dark:text-emerald-300 border border-[#dfcbba] dark:border-emerald-950 shadow-xs flex items-center justify-center transition hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  aria-label="Scroll Categories Right"
                  className="w-9 h-9 rounded-full bg-white dark:bg-[#0c1410] hover:bg-[#f5efe6] text-[#01422e] dark:text-emerald-300 border border-[#dfcbba] dark:border-emerald-950 shadow-xs flex items-center justify-center transition hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            )}

            {/* Compact Gallery-Framed Image + Text Category Row */}
            <div className="relative group/scroller">
              <div
                ref={categoryScrollRef}
                className="flex items-start gap-3.5 lg:gap-4 overflow-x-auto scrollbar-none py-2 px-1 scroll-smooth lg:pl-36 xl:pl-48 2xl:pl-56"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {displayCategories.map((cat) => {
                  const catValue = cat.name || cat.label || cat.id;
                  const isSelected = selectedCategoryIcon.toLowerCase() === catValue.toLowerCase() || selectedCategoryIcon.toLowerCase() === String(cat.id).toLowerCase();

                  return (
                    <button
                      key={cat._id || cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryIcon(catValue)}
                      className="group flex-shrink-0 flex flex-col items-center text-center cursor-pointer pb-1 focus:outline-none"
                    >
                      {/* Refined Smaller Gallery Frame Image for Tablet/Laptop/Desktop */}
                      <div
                        className={`w-24 h-24 lg:w-[88px] lg:h-[88px] xl:w-[96px] xl:h-[96px] p-1 bg-white dark:bg-[#0c1410] rounded-2xl transition-all duration-300 group-hover:-translate-y-1 ${
                          isSelected
                            ? 'ring-2 ring-[#01422e] dark:ring-emerald-400 ring-offset-2 ring-offset-[#fdfbf9] shadow-md'
                            : 'ring-1 ring-[#dfcbba]/90 dark:ring-emerald-950 shadow-xs group-hover:shadow-md group-hover:ring-agri-gold-dark'
                        }`}
                      >
                        <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#f7f2ea]">
                          <Image
                            src={cat.image}
                            alt={catValue}
                            fill
                            sizes="(max-width: 1024px) 96px, 96px"
                            quality={92}
                            className="object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent pointer-events-none" />
                        </div>
                      </div>

                      {/* Pure Text Below Image + Active Bottom Line (Anveshan style) */}
                      <div className="mt-1.5 flex flex-col items-center w-full">
                        <span className={`font-serif text-[11px] lg:text-[11.5px] font-bold whitespace-nowrap flex items-center justify-center gap-0.5 transition-colors ${
                          isSelected
                            ? 'text-[#01422e] dark:text-emerald-300'
                            : 'text-[#1b2e22] dark:text-emerald-200 group-hover:text-[#01422e] dark:group-hover:text-amber-300'
                        }`}>
                          <span>{catValue}</span>
                          <ChevronRight className={`w-3 h-3 transition-all duration-300 ${
                            isSelected ? 'text-[#01422e] translate-x-0.5' : 'text-[#7a8a7e] group-hover:text-agri-gold-dark group-hover:translate-x-0.5'
                          }`} />
                        </span>
                        <span className={`h-[2px] rounded-full transition-all duration-300 mt-1 ${
                          isSelected ? 'w-full bg-[#01422e] dark:bg-emerald-400' : 'w-0 bg-transparent group-hover:w-6 group-hover:bg-agri-gold/60'
                        }`} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Full-Width Subtle Light Divider Between Categories & Products */}
          <div
            className="hidden sm:block w-screen relative left-1/2 -translate-x-1/2 h-[1px] my-4"
            style={{ backgroundColor: '#e5d8c5' }}
          />

          {/* Single-Row Filtered Products Directly Beneath Selected Category */}
          <div id="home-category-products" className="mt-1 sm:mt-0 scroll-mt-32">
            {/* Header kept only on mobile; hidden on sm+ so products start directly beneath categories */}
            <div className="sm:hidden mb-2 pb-1.5 border-b border-[#dfcbba]/50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                  <h2 className="font-serif text-lg font-bold text-[#01422e] tracking-tight whitespace-nowrap">
                    {isAllCategorySelected ? (allCategoryMeta.title || 'All Products') : selectedCategoryIcon}
                  </h2>
                </div>
                <Link
                  href={isAllCategorySelected ? '/products' : `/products?category=${encodeURIComponent(selectedCategoryIcon)}`}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-[11px] text-gray-600 pl-3.5 mt-0.5">
                {isAllCategorySelected
                  ? 'Explore pure organic essentials across all farm categories.'
                  : `Showing pure organic essentials in ${selectedCategoryIcon}.`}
              </p>
            </div>
            {loading ? (
              <div className="py-16 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-4" />
                <p className="font-serif font-bold text-[#01422e] text-sm">Loading Natural Staples...</p>
              </div>
            ) : categoryGridProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-8 text-center max-w-md mx-auto">
                <span className="text-3xl block mb-2">🌿</span>
                <h3 className="font-serif font-bold text-gray-900 text-sm">No items in this category yet</h3>
                <p className="text-xs text-gray-500 mt-1">Check back shortly for fresh farm arrivals.</p>
              </div>
            ) : (
              <div
                className="flex flex-nowrap items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth pb-1 sm:pb-2 -mx-2 px-2 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {categoryGridProducts.slice(0, 7).map((product) => (
                  <div
                    key={`cat-row-${product._id || product.id}`}
                    className="w-[43%] sm:w-[31.8%] md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start flex"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            )}

            {/* View All Button beneath single row (Desktop / Tablet only; Mobile uses compact View All pill at top) */}
            <div className="hidden sm:block mt-7 sm:mt-8 text-center">
              <Link
                href={isAllCategorySelected ? '/products' : `/products?category=${encodeURIComponent(selectedCategoryIcon)}`}
                className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  {isAllCategorySelected ? `View ${allCategoryMeta.title || 'All Products'}` : `View All ${selectedCategoryIcon}`}
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= NEW ARRIVALS SECTION (Visible on All Screen Sizes: Mobile, Tablet, Laptop, Desktop) ================= */}
        {newArrivalProducts.length > 0 && (
          <section className="py-4 sm:py-12 bg-[#fdfbf9] border-t border-agri-cream-dark">
            <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12">
              <div className="mb-2.5 sm:mb-8 text-left">
                {sectionHeadings.newArrivalsTag && (
                  <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30 mb-2 sm:mb-2.5">
                    {sectionHeadings.newArrivalsTag}
                  </span>
                )}
                {(sectionHeadings.newArrivalsTitle || true) && (
                  <div className="flex items-center justify-between gap-2">
                    {sectionHeadings.newArrivalsTitle ? (
                      <div className="flex items-center gap-2">
                        <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                        <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e]">
                          {sectionHeadings.newArrivalsTitle === 'New Arrivals Fresh Harvest'
                            ? 'New Arrival'
                            : sectionHeadings.newArrivalsTitle}
                        </h2>
                      </div>
                    ) : <span />}
                    <Link
                      href="/products?section=new_arrival"
                      className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                    >
                      <span>View All</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                )}
                {sectionHeadings.newArrivalsSubtitle && (
                  <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                    {sectionHeadings.newArrivalsSubtitle}
                  </p>
                )}
              </div>

              <div
                className="flex flex-nowrap items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth pb-1 sm:pb-2 -mx-2 px-2 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {newArrivalProducts.map((product) => (
                  <div
                    key={`new-arr-${product._id || product.id}`}
                    className="w-[43%] sm:w-[31.8%] md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start flex"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {/* View All Button beneath New Arrival row (Desktop / Tablet; Mobile uses top View All pill) */}
              <div className="hidden sm:block mt-7 sm:mt-8 text-center">
                <Link
                  href="/products?section=new_arrival"
                  className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
                >
                  <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                  <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                    View All Products
                  </span>
                  <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ================= TRENDING PRODUCTS SECTION (Directly below New Arrival, Admin Controlled) ================= */}
        {trendingProducts.length > 0 && (
          <section className="py-4 sm:py-12 bg-white border-t border-agri-cream-dark">
            <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12">
              <div className="mb-2.5 sm:mb-8 text-left">
                {sectionHeadings.trendingTag && (
                  <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30 mb-2 sm:mb-2.5">
                    {sectionHeadings.trendingTag}
                  </span>
                )}
                <div className="flex items-center justify-between gap-2">
                  {sectionHeadings.trendingTitle ? (
                    <div className="flex items-center gap-2">
                      <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                      <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e]">
                        {sectionHeadings.trendingTitle}
                      </h2>
                    </div>
                  ) : <span />}
                  <Link
                    href="/products?section=trending"
                    className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                {sectionHeadings.trendingSubtitle && (
                  <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                    {sectionHeadings.trendingSubtitle}
                  </p>
                )}
              </div>

              <div
                className="flex flex-nowrap items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth pb-1 sm:pb-2 -mx-2 px-2 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {trendingProducts.map((product) => (
                  <div
                    key={`trend-${product._id || product.id}`}
                    className="w-[43%] sm:w-[31.8%] md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start flex"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {/* View All Button beneath Trending row (Desktop / Tablet; Mobile uses top View All pill) */}
              <div className="hidden sm:block mt-7 sm:mt-8 text-center">
                <Link
                  href="/products?section=trending"
                  className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
                >
                  <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                  <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                    View All Products
                  </span>
                  <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ================= HIGH DEMAND PRODUCTS SECTION (Directly below Trending Products, Admin Controlled) ================= */}
        {highDemandProducts.length > 0 && (
          <section className="py-4 sm:py-12 bg-[#fdfbf9] border-t border-agri-cream-dark">
            <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12">
              <div className="mb-2.5 sm:mb-8 text-left">
                {sectionHeadings.highDemandTag && (
                  <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30 mb-2 sm:mb-2.5">
                    {sectionHeadings.highDemandTag}
                  </span>
                )}
                <div className="flex items-center justify-between gap-2">
                  {sectionHeadings.highDemandTitle ? (
                    <div className="flex items-center gap-2">
                      <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                      <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e]">
                        {sectionHeadings.highDemandTitle}
                      </h2>
                    </div>
                  ) : <span />}
                  <Link
                    href="/products?section=high_demand"
                    className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                {sectionHeadings.highDemandSubtitle && (
                  <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                    {sectionHeadings.highDemandSubtitle}
                  </p>
                )}
              </div>

              <div
                className="flex flex-nowrap items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth pb-1 sm:pb-2 -mx-2 px-2 sm:mx-0 sm:px-0"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {highDemandProducts.map((product) => (
                  <div
                    key={`high-dem-${product._id || product.id}`}
                    className="w-[43%] sm:w-[31.8%] md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start flex"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {/* View All Button beneath High Demand row (Desktop / Tablet; Mobile uses top View All pill) */}
              <div className="hidden sm:block mt-7 sm:mt-8 text-center">
                <Link
                  href="/products?section=high_demand"
                  className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
                >
                  <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                  <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                    View All Products
                  </span>
                  <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ================= 4. FEATURED PRODUCTS (ONLY PRODUCTS PLACED IN FEATURED / ALL SECTIONS) ================= */}
        {featuredBestsellers.length > 0 && (
        <section className="py-4 sm:py-12 bg-white border-t border-agri-cream-dark">
          <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12">
            <div className="mb-2.5 sm:mb-8 text-left">
              {sectionHeadings.bestsellersTag && (
                <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30 mb-2 sm:mb-2.5">
                  {sectionHeadings.bestsellersTag}
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                {sectionHeadings.bestsellersTitle ? (
                  <div className="flex items-center gap-2">
                    <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                    <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e] leading-tight">
                      {sectionHeadings.bestsellersTitle}
                    </h2>
                  </div>
                ) : <span />}
                <Link
                  href="/products?section=featured"
                  className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                >
                  <span>View All Products</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {sectionHeadings.bestsellersSubtitle && (
                <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                  {sectionHeadings.bestsellersSubtitle}
                </p>
              )}
            </div>

            <div
              className="flex flex-nowrap items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth pb-2 -mx-2 px-2 sm:mx-0 sm:px-0"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {featuredBestsellers.map((product) => (
                <div
                  key={`feat-${product._id || product.id}`}
                  className="w-[43%] sm:w-[31.8%] md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start flex"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            <div className="hidden sm:block mt-8 sm:mt-10 text-center">
              <Link
                href="/products?section=featured"
                className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  Browse All Featured Products
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>
        )}

        {/* ================= 5. USP / TRUST BAR (Hidden on mobile with zero blank space; Desktop/Laptop unchanged) ================= */}
        <section className="hidden md:block border-y border-[#dfcbba] py-6 sm:py-8 bg-[#ece3d4]/70">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp1Title || '100% Traditional Purity'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp1Subtitle || 'Lab certified & zero chemicals'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <Truck className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp2Title || 'Express Delivery'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp2Subtitle || 'Safe tamper-proof packing'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <Sparkles className="w-5 h-5 text-agri-gold-dark" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp3Title || 'Traditional Methods'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp3Subtitle || 'Bilona Ghee & Stone Chakki'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">{sectionHeadings.usp4Title || 'Easy Returns'}</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">{sectionHeadings.usp4Subtitle || 'Hassle-free replacement'}</p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ================= 6. BEST SELLING PRODUCTS (ONLY PRODUCTS PLACED IN BEST SELLING / ALL SECTIONS) ================= */}
        {bestSellingProducts.length > 0 && (
        <section className="py-4 sm:py-12 bg-[#fdfbf9] border-b border-agri-cream-dark">
          <div className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12">
            <div className="mb-2.5 sm:mb-8 text-left">
              {sectionHeadings.bestSellingTag && (
                <span className="inline-block text-[10px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full border border-agri-gold/30 mb-2 sm:mb-2.5">
                  {sectionHeadings.bestSellingTag}
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                {sectionHeadings.bestSellingTitle ? (
                  <div className="flex items-center gap-2">
                    <span className="sm:hidden w-1.5 h-5 bg-[#01422e] rounded-full inline-block flex-shrink-0" />
                    <h2 className="font-serif text-lg sm:text-4xl font-bold text-[#01422e] leading-tight">
                      {sectionHeadings.bestSellingTitle}
                    </h2>
                  </div>
                ) : <span />}
                <Link
                  href="/products?bestseller=true"
                  className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                >
                  <span>View All Products</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {sectionHeadings.bestSellingSubtitle && (
                <p className="text-[11px] sm:text-sm text-gray-600 mt-1 pl-3.5 sm:pl-0">
                  {sectionHeadings.bestSellingSubtitle}
                </p>
              )}
            </div>

            <div
              className="flex flex-nowrap items-stretch gap-2.5 sm:gap-3.5 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth pb-2 -mx-2 px-2 sm:mx-0 sm:px-0"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {bestSellingProducts.map((product) => (
                <div
                  key={`bestsell-after-trust-${product._id || product.id}`}
                  className="w-[43%] sm:w-[31.8%] md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start flex"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            <div className="hidden sm:block mt-8 sm:mt-10 text-center">
              <Link
                href="/products?bestseller=true"
                className="relative inline-flex items-center justify-center gap-2.5 w-full max-w-[300px] sm:w-[300px] px-5 py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold whitespace-nowrap overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  View All Best Sellers
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>
        )}

        {/* ================= 7. VIDEO REVIEWS / CUSTOMER STORIES (10-VIDEO SIDE SCROLL CAROUSEL, ADMIN CONTROLLED) ================= */}
        {feedbackVisible && (() => {
          const carouselVideos = (videoReviews || []).slice(0, 10);
          const hasRealVideos = carouselVideos.length > 0;
          return (
            <section className="py-8 sm:py-12 bg-[#fcf8f2] border-b border-[#dfcbba]">
              <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-3">
                  <div>
                    {sectionHeadings.videoReviewsTag && (
                      <span className="text-[10px] sm:text-xs font-bold text-amber-900 uppercase tracking-widest bg-amber-100/80 px-3.5 py-1 rounded-full border border-amber-300 flex items-center gap-1.5 w-fit mb-2.5">
                        <Video className="w-3.5 h-3.5 text-amber-800" />
                        <span>{sectionHeadings.videoReviewsTag}</span>
                      </span>
                    )}
                    {sectionHeadings.videoReviewsTitle && (
                      <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#01422e]">
                        {sectionHeadings.videoReviewsTitle}
                      </h2>
                    )}
                    {sectionHeadings.videoReviewsSubtitle && (
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">
                        {sectionHeadings.videoReviewsSubtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 self-start sm:self-auto">
                    <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>{hasRealVideos ? `${carouselVideos.length} / 10 Video Reels` : '10-Video Reel Carousel'}</span>
                    </div>
                    <div className="hidden lg:flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollVideoReels('left')}
                        aria-label="Scroll video reviews left"
                        className="p-2 rounded-full bg-white border border-[#dfcbba] text-[#01422e] hover:bg-[#01422e] hover:text-agri-gold shadow-2xs transition cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollVideoReels('right')}
                        aria-label="Scroll video reviews right"
                        className="p-2 rounded-full bg-white border border-[#dfcbba] text-[#01422e] hover:bg-[#01422e] hover:text-agri-gold shadow-2xs transition cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="lg:hidden text-[10px] font-bold text-amber-900 bg-amber-100 px-3 py-1 rounded-full border border-amber-300 flex items-center gap-1 shadow-2xs">
                      <span>Swipe videos ({hasRealVideos ? carouselVideos.length : 10})</span>
                      <ArrowRight className="w-3 h-3 text-amber-800" />
                    </span>
                  </div>
                </div>

                {/* Horizontal Side-Scrollable 10-Video Reel Track Across All Devices */}
                <div
                  ref={videoScrollRef}
                  className="flex items-stretch gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory pb-4 px-1 sm:px-0 scrollbar-none scroll-smooth"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  {hasRealVideos
                    ? carouselVideos.map((vid, idx) => {
                        const playableUrl = vid.videoUrl || (Array.isArray(vid.media) ? vid.media.find((m) => m.type === 'video' && m.url)?.url : '');
                        const starVal = Math.max(1, Number(vid.rating) || 5);
                        return (
                          <div
                            key={vid._id || idx}
                            className="w-[72vw] max-w-[270px] min-w-[235px] sm:w-[260px] lg:w-[280px] flex-shrink-0 snap-start bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col group relative"
                          >
                            <div className="relative aspect-[9/14] bg-slate-950 overflow-hidden flex items-center justify-center">
                              {playableUrl ? (
                                <video
                                  src={playableUrl}
                                  poster={vid.thumbnailUrl || vid.productImage || ''}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-white/70 p-4 text-center">
                                  <Play className="w-10 h-10 text-agri-gold mb-2 opacity-80" />
                                  <span className="text-xs font-semibold">Video Reel</span>
                                </div>
                              )}

                              <div className="absolute top-3 left-3 z-10 pointer-events-none">
                                <span className="bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/20">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  <span>Verified Buyer</span>
                                </span>
                              </div>

                              <div className="absolute top-3 right-3 z-10 pointer-events-none bg-black/65 backdrop-blur-xs px-2 py-0.5 rounded-full flex items-center gap-0.5 border border-white/20">
                                {[...Array(starVal)].map((_, i) => (
                                  <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                                ))}
                              </div>
                            </div>

                            <div className="p-4 flex-1 flex flex-col justify-between bg-white">
                              <div className="space-y-1.5">
                                {vid.productName && (
                                  <span className="inline-block bg-[#f5efe6] text-[#01422e] text-[10px] font-extrabold px-2.5 py-0.5 rounded-md border border-[#dfcbba] truncate max-w-full">
                                    🌾 {vid.productName}
                                  </span>
                                )}
                                {vid.comment && (
                                  <p className="text-xs text-gray-700 leading-relaxed font-sans italic line-clamp-2">
                                    &quot;{vid.comment}&quot;
                                  </p>
                                )}
                              </div>

                              <div className="pt-2.5 mt-2.5 border-t border-gray-100 flex items-center justify-between">
                                <div>
                                  <h4 className="text-xs font-bold text-gray-900">
                                    {vid.userName || 'Happy Customer'}
                                  </h4>
                                  {vid.customerCity && (
                                    <span className="text-[10px] text-gray-500 block">
                                      📍 {vid.customerCity}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                                  {Number(starVal).toFixed(1)} ★
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    : Array.from({ length: 10 }).map((_, idx) => (
                        <div
                          key={`reel-slot-${idx}`}
                          className="w-[72vw] max-w-[270px] min-w-[235px] sm:w-[260px] lg:w-[280px] flex-shrink-0 snap-start bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs flex flex-col"
                        >
                          <div className="relative aspect-[9/14] bg-gradient-to-b from-[#0b2f24] via-[#0d3b2e] to-[#081f18] flex flex-col items-center justify-center p-5 text-center text-white">
                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/50 border border-white/20 text-[10px] font-bold text-[#F6C453]">
                              Video #{idx + 1} of 10
                            </span>
                            <div className="w-14 h-14 rounded-full bg-white/15 border border-white/30 flex items-center justify-center mb-3 shadow-lg">
                              <Play className="w-6 h-6 text-[#F6C453] fill-current ml-0.5" />
                            </div>
                            <p className="text-xs font-bold tracking-wide text-white/95">
                              Customer Video Review
                            </p>
                            <p className="text-[11px] text-emerald-100/80 mt-1 leading-relaxed">
                              Upload playable video reels from Admin → Customer Feedback
                            </p>
                          </div>
                          <div className="p-3.5 bg-white flex items-center justify-between text-[11px]">
                            <span className="font-bold text-[#01422e]">Ready for Video Reel</span>
                            <span className="text-gray-400 font-semibold">MP4 / WebM</span>
                          </div>
                        </div>
                      ))}
                </div>
              </div>
            </section>
          );
        })()}

        {/* ================= 8. DISCOUNTS & COMBO OFFERS (ADMIN COMBO BUNDLES + DISCOUNTED DEALS) ================= */}
        {(comboOffers.some((o) => o.showOnHome !== false) || discountedProducts.length > 0) && (
        <section className="py-10 sm:py-14 bg-white border-b border-[#dfcbba]">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 sm:mb-8 gap-2">
              <div>
                {sectionHeadings.comboOffersTag && (
                  <span className="inline-block text-[11px] sm:text-xs font-bold text-purple-900 uppercase tracking-widest bg-purple-100 px-4 py-1 rounded-full border border-purple-200 mb-2.5">
                    {sectionHeadings.comboOffersTag}
                  </span>
                )}
                {sectionHeadings.comboOffersTitle && (
                  <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e]">
                    {sectionHeadings.comboOffersTitle}
                  </h2>
                )}
                {sectionHeadings.comboOffersSubtitle && (
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">
                    {sectionHeadings.comboOffersSubtitle}
                  </p>
                )}
              </div>
              <div className="sm:hidden flex items-center gap-1.5 text-[11px] font-bold text-purple-900 bg-purple-100/90 px-3 py-1 rounded-full border border-purple-200 w-fit self-start mt-1">
                <span>Swipe offers →</span>
              </div>
            </div>

            {/* Admin Multi-Product Vedic Combo Bundles */}
            {comboOffers.filter((o) => o.showOnHome !== false).length > 0 && (
              <div className="mb-8 flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible pb-3 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none snap-x snap-mandatory">
                {comboOffers.filter((o) => o.showOnHome !== false).map((offer, cIdx) => (
                  <div
                    key={offer._id}
                    className={`w-[84vw] max-w-[340px] min-w-[280px] sm:w-auto sm:max-w-none sm:min-w-0 flex-shrink-0 snap-center bg-gradient-to-br from-[#fdf8f0] to-[#f8efe1] rounded-3xl border border-[#dfcbba] p-5 sm:p-6 shadow-xs hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex-col justify-between ${cIdx >= 5 ? 'hidden sm:flex' : 'flex'}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 bg-[#01422e] text-[#F6C453] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                          <Sparkles className="w-3 h-3" />
                          {offer.badge || 'COMBO SAVER'}
                        </span>
                        {Number(offer.savingsPct) > 0 && (
                          <span className="bg-emerald-100 text-emerald-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-300">
                            SAVE {offer.savingsPct}% (₹{formatRupee(offer.savings)})
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-serif text-lg sm:text-xl font-bold text-[#01422e]">
                          {offer.title}
                        </h3>
                        {offer.subtitle && (
                          <p className="text-xs text-gray-600 mt-1 line-clamp-2">{offer.subtitle}</p>
                        )}
                      </div>

                      {/* Paired Combo Products Strip */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(offer.products || []).map((cp) => (
                          <Link
                            key={cp._id}
                            href={`/products/${cp.slug || cp._id}`}
                            className="flex items-center gap-2 bg-white/90 hover:bg-white rounded-xl px-2.5 py-1.5 border border-[#e7d8c5] transition"
                          >
                            <img
                              src={cp.image || '/logo.png'}
                              alt={cp.name}
                              className="w-8 h-8 rounded-lg object-cover border border-[#e7d8c5]"
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#01422e] truncate max-w-[120px]">{cp.name}</p>
                              <p className="text-[10px] text-gray-500">₹{formatRupee(cp.price)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[#dfcbba]/70 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-black text-[#01422e]">
                            ₹{formatRupee(offer.offerPrice)}
                          </span>
                          <span className="text-xs text-gray-400 line-through">
                            ₹{formatRupee(offer.regularTotal)}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-700 block">
                          You Save ₹{formatRupee(offer.savings)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => addComboToCart(offer)}
                        className="px-4 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-[#F6C453] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add Combo</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Live Discounted Products: Horizontal Side Scroller across Mobile & Desktop (Up to 7 items) */}
            {discountedProducts.length > 0 && (
              <div
                className="flex flex-nowrap items-stretch gap-3 sm:gap-5 overflow-x-auto pb-4 sm:pb-1 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
              {discountedProducts.map(({ product, pricing }) => (
                <Link
                  key={product._id || product.id}
                  href={`/products/${product.slug || product._id || product.id}`}
                  className="vedic-combo-card group relative bg-[#fdf8f0] rounded-3xl border border-[#ecd9c6] p-5 sm:p-6 hover:shadow-xl hover:border-agri-gold transition-all duration-300 flex flex-col justify-between overflow-hidden dark:!text-black w-[72vw] max-w-[290px] sm:w-[31.8%] sm:max-w-none md:w-[24%] lg:w-[19.3%] flex-shrink-0 snap-start shadow-xs hover:shadow-xl"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-amber-300 shadow-xs bg-white flex-shrink-0">
                        <Image
                          src={product.images?.[0] || product.image || '/logo.png'}
                          alt={product.name}
                          fill
                          sizes="60px"
                          className="object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      </div>
                      <span className="inline-block bg-emerald-100 text-emerald-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-300 dark:!text-black whitespace-nowrap">
                        {pricing.discountPct}% OFF
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#01422e] dark:!text-black group-hover:text-agri-gold-dark transition-colors line-clamp-2">
                      {product.name}
                    </h3>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-base font-black text-[#01422e] dark:!text-black">
                        ₹{formatRupee(pricing.currentPrice)}
                      </span>
                      <span className="text-xs text-gray-400 line-through">
                        ₹{formatRupee(pricing.origPrice)}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700">
                        Save ₹{formatRupee(pricing.savings)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-5 pt-3 border-t border-[#dfcbba]/60 flex items-center justify-between text-xs font-bold text-[#01422e] dark:!text-black">
                    <span>Shop Now</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              ))}
              </div>
            )}
          </div>
        </section>
        )}

        {/* ================= SECTION: ONLY FOR YOU (EXPANSIVE LUXURY SHOWCASE) ================= */}
        {currentPopularItem && (
          <section className="py-14 sm:py-20 bg-white dark:bg-[#0c1410] border-b border-[#dfcbba] dark:border-emerald-950">
            <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8">

              {/* Header with Title */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-4">
                <div>
                  {sectionHeadings.onlyForYouTag && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30 mb-3">
                      <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                      <span>{sectionHeadings.onlyForYouTag}</span>
                    </span>
                  )}
                  {sectionHeadings.onlyForYouTitle && (
                    <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e]">
                      {sectionHeadings.onlyForYouTitle}
                    </h2>
                  )}
                  {sectionHeadings.onlyForYouSubtitle && (
                    <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-xl">
                      {sectionHeadings.onlyForYouSubtitle}
                    </p>
                  )}
                </div>

                {/* Dot Indicators on Top for Multi-Items */}
                {showcaseList.length > 1 && (
                  <div className="hidden sm:flex items-center gap-2 bg-[#f5efe6] dark:bg-[#121c17] px-4 py-2 rounded-full border border-[#dfcbba] dark:border-emerald-950">
                    <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300 mr-1">
                      Selection {safePopularIndex + 1} of {showcaseList.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {showcaseList.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPopularIndex(idx)}
                          className={`h-2 transition-all rounded-full cursor-pointer ${
                            idx === safePopularIndex ? 'w-5 bg-[#01422e] dark:bg-emerald-400' : 'w-2 bg-gray-300 dark:bg-emerald-900 hover:bg-gray-400'
                          }`}
                          aria-label={`Go to item ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* EXPANDED SHOWCASE CARD WITH DESKTOP SIDE BUTTONS */}
              <div className="relative">
                {/* Desktop Left Scroll Button */}
                {showcaseList.length > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevPopular}
                    className="hidden md:flex absolute -left-4 lg:-left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-amber-50 dark:bg-[#121c17] hover:bg-agri-gold text-[#01422e] dark:text-emerald-300 border-2 border-[#dfcbba] dark:border-emerald-900 hover:border-agri-gold shadow-xl items-center justify-center transition active:scale-90 cursor-pointer group"
                    title="Previous Selection"
                    aria-label="Previous Item"
                  >
                    <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
                  </button>
                )}

                {/* Desktop Right Scroll Button */}
                {showcaseList.length > 1 && (
                  <button
                    type="button"
                    onClick={handleNextPopular}
                    className="hidden md:flex absolute -right-4 lg:-right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-amber-50 dark:bg-[#121c17] hover:bg-agri-gold text-[#01422e] dark:text-emerald-300 border-2 border-[#dfcbba] dark:border-emerald-900 hover:border-agri-gold shadow-xl items-center justify-center transition active:scale-90 cursor-pointer group"
                    title="Next Selection"
                    aria-label="Next Item"
                  >
                    <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}

                {/* Main Wide Card */}
                <div className="bg-gradient-to-br from-[#fcfbf9] via-white to-[#f7f2ea] dark:from-[#121c17] dark:via-[#0c1410] dark:to-[#121c17] rounded-3xl sm:rounded-[36px] border border-[#dfcbba] dark:border-emerald-950 p-5 sm:p-8 lg:p-12 shadow-sm">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">

                    {/* Image Column */}
                    <div className="lg:col-span-5 relative">
                      <Link
                        href={currentPopularItem.product.buttonLink || `/products/${currentPopularItem.product._id || currentPopularItem.product.id || currentPopularItem.product.slug}`}
                        className="block relative w-full aspect-[4/3] sm:aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-[#f7f2ea] dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-950 group shadow-sm hover:shadow-md transition"
                      >
                        <Image
                          src={
                            currentPopularItem.product.images && currentPopularItem.product.images.length > 0
                              ? currentPopularItem.product.images[0]
                              : currentPopularItem.product.image || '/logo.png'
                          }
                          alt={currentPopularItem.product.name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 40vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        {(() => {
                          const badgePricing = computeProductPricing(currentPopularItem.product);
                          return badgePricing.hasDiscount ? (
                            <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 bg-emerald-600 text-white px-3 sm:px-3.5 py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md border border-white/30 z-10">
                              {badgePricing.discountPct}% OFF
                            </div>
                          ) : null;
                        })()}
                      </Link>
                    </div>

                    {/* Details Column */}
                    <div className="lg:col-span-7 space-y-4 text-left">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-wider px-3.5 py-1 bg-agri-gold text-[#01422e] dark:!text-black rounded-full shadow-2xs">
                          Category: {currentPopularItem.category}
                        </span>
                        {(currentPopularItem.product.isSale || (currentPopularItem.product.badge && currentPopularItem.product.badge.toUpperCase().includes('SALE'))) && (
                          <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-yellow-400 text-slate-950 rounded-full shadow-2xs border border-yellow-500/50">
                            ⚡ SALE
                          </span>
                        )}
                        {currentPopularItem.product.badge && !currentPopularItem.product.badge.toUpperCase().includes('SALE') && (
                          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 bg-[#01422e] text-agri-gold rounded-full shadow-2xs">
                            {currentPopularItem.product.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] leading-snug">
                        {currentPopularItem.product.name}
                      </h3>

                      <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed max-w-2xl">
                        {currentPopularItem.product.description ||
                          'Handcrafted with pristine traditional methods, cold processed without chemical solvents or synthetic preservatives.'}
                      </p>

                      {/* Bullets */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-gray-800 dark:text-gray-200 font-semibold max-w-lg">
                        {(currentPopularItem.product.features && currentPopularItem.product.features.length > 0
                          ? currentPopularItem.product.features
                          : [
                              '100% Purity Certified',
                              'Zero Chemical Preservatives',
                              'Fresh Direct Farm Batch',
                              'Lab Tested Quality'
                            ]
                        ).map((feat, fIdx) => (
                          <div key={fIdx} className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>

                      {/* Pricing & Customer Savings Highlight */}
                      {(() => {
                        const pricing = computeProductPricing(currentPopularItem.product);

                        return (
                          <div className="pt-2 flex items-center gap-3 flex-wrap">
                            <span className="font-sans text-3xl sm:text-4xl font-extrabold tabular-nums text-[#01422e] dark:text-emerald-300">
                              ₹{formatRupee(pricing.currentPrice)}
                            </span>
                            {pricing.hasDiscount && (
                              <span className="text-base sm:text-xl text-gray-400 line-through font-semibold">
                                ₹{formatRupee(pricing.origPrice)}
                              </span>
                            )}
                            {pricing.hasDiscount && (
                              <span className="bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-black px-3.5 py-1 rounded-full border border-emerald-300 shadow-2xs flex items-center gap-1">
                                <span>🎉</span> Save ₹{formatRupee(pricing.savings)} ({pricing.discountPct}% OFF)
                              </span>
                            )}
                            {currentPopularItem.product.weight && (
                              <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 bg-white dark:bg-[#18261f] px-3 py-1 rounded-full border border-[#dfcbba] dark:border-emerald-900">
                                {currentPopularItem.product.weight}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      {/* Actions */}
                      <div className="pt-3 flex items-center gap-3 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleBuyNow(currentPopularItem.product)}
                          className="relative overflow-hidden group w-full sm:w-auto px-8 py-3.5 bg-agri-gold md:bg-amber-50 dark:bg-amber-400 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] dark:!text-black text-xs sm:text-sm font-bold rounded-xl md:rounded-none shadow-sm transition-colors duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                          <span className="hidden md:block absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
                          <Zap className="relative z-10 w-4 h-4 fill-[#01422e] dark:fill-black text-[#01422e] dark:text-black transition-colors" />
                          <span className="relative z-10 font-bold text-[#01422e] dark:!text-black transition-colors">
                            {currentPopularItem.product.buttonText || 'Buy Now'}
                          </span>
                        </button>

                        <Link
                          href={currentPopularItem.product.buttonLink || `/products/${currentPopularItem.product._id || currentPopularItem.product.id || currentPopularItem.product.slug}`}
                          className="relative overflow-hidden group w-full sm:w-auto px-6 py-3.5 bg-[#01422e] md:bg-[#eef5f1] border-2 border-[#01422e] text-white md:text-[#01422e] text-xs sm:text-sm font-bold rounded-xl md:rounded-none shadow-xs transition-colors duration-300 flex items-center justify-center gap-2 active:scale-95"
                        >
                          <span className="hidden md:block absolute inset-0 w-0 bg-[#01422e] transition-all duration-300 ease-out group-hover:w-full" />
                          <ShoppingBag className="relative z-10 w-4 h-4 text-white md:text-[#01422e] md:group-hover:text-white transition-colors" />
                          <span className="relative z-10 transition-colors md:group-hover:text-white">
                            View Full Details
                          </span>
                        </Link>
                      </div>

                      {/* Mobile App Style Bottom Slider Navigation (md:hidden) */}
                      {showcaseList.length > 1 && (
                        <div className="flex md:hidden items-center justify-between pt-4 border-t border-[#dfcbba]/60 dark:border-emerald-950 mt-4">
                          <button
                            type="button"
                            onClick={handlePrevPopular}
                            className="px-3.5 py-2 rounded-full bg-white dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold text-xs flex items-center gap-1 shadow-2xs active:scale-95"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Prev</span>
                          </button>
                          <div className="flex items-center gap-1.5">
                            {showcaseList.map((_, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setPopularIndex(idx)}
                                className={`h-2 rounded-full transition-all ${
                                  idx === safePopularIndex ? 'w-5 bg-[#01422e] dark:bg-emerald-400' : 'w-2 bg-gray-300 dark:bg-emerald-900'
                                }`}
                                aria-label={`Slide ${idx + 1}`}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={handleNextPopular}
                            className="px-3.5 py-2 rounded-full bg-white dark:bg-[#18261f] border border-[#dfcbba] dark:border-emerald-900 text-[#01422e] dark:text-emerald-300 font-bold text-xs flex items-center gap-1 shadow-2xs active:scale-95"
                          >
                            <span>Next</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                    </div>

                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= 9. KNOW YOUR FARMS & TEXT REVIEWS ================= */}
        
        {/* Part A: Know Your Farms Image-Led Section with Button Linking to /farm-life */}
        <section className="py-12 sm:py-16 bg-[#fbf8f3] border-b border-[#dfcbba]">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="bg-gradient-to-br from-[#01422e] to-[#032d20] rounded-3xl sm:rounded-[36px] overflow-hidden text-white shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                
                {/* Left Text & CTA */}
                <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 space-y-5">
                  {String((homeFarmOverview?.tag ?? sectionHeadings.knowYourFarmsTag) || '').trim() && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-agri-gold uppercase tracking-widest bg-white/10 px-4 py-1.5 rounded-full border border-agri-gold/30">
                      <Leaf className="w-3.5 h-3.5 text-agri-gold" />
                      <span>{String((homeFarmOverview?.tag ?? sectionHeadings.knowYourFarmsTag) || '').trim()}</span>
                    </span>
                  )}
                  {String((homeFarmOverview?.title ?? sectionHeadings.knowYourFarmsTitle) || '').trim() && (
                    <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
                      {String((homeFarmOverview?.title ?? sectionHeadings.knowYourFarmsTitle) || '').trim()}
                    </h2>
                  )}
                  {String((homeFarmOverview?.subtitle ?? sectionHeadings.knowYourFarmsSubtitle) || '').trim() && (
                    <p className="text-xs sm:text-sm text-gray-200 leading-relaxed max-w-xl">
                      {String((homeFarmOverview?.subtitle ?? sectionHeadings.knowYourFarmsSubtitle) || '').trim()}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap gap-4">
                    <Link
                      href={homeFarmOverview?.primaryBtnLink || '/farm-life'}
                      className="px-8 py-3.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs sm:text-sm font-bold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <span>{homeFarmOverview?.primaryBtnText || 'Explore Farm Life & Process'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={homeFarmOverview?.secondaryBtnLink || '/about'}
                      className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold rounded-xl border border-white/20 transition flex items-center gap-2"
                    >
                      <span>{homeFarmOverview?.secondaryBtnText || 'Our Story'}</span>
                    </Link>
                  </div>
                </div>

                {/* Right Visual Image (Shown across Mobile, Tablet, Laptop & Desktop) */}
                <div className="block lg:col-span-5 relative h-56 sm:h-72 lg:h-full lg:min-h-[300px] bg-black/20">
                  <Image
                    src={homeFarmOverview?.imageUrl || '/logo.png'}
                    alt={homeFarmOverview?.title || 'Agrivedam Sacred Farm Life'}
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className={!homeFarmOverview?.imageUrl || homeFarmOverview.imageUrl === '/logo.png' ? 'object-contain p-8 opacity-85' : 'object-cover'}
                  />
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* Part B: Text-Based Customer Reviews */}
        {feedbackVisible && customerReviews && customerReviews.length > 0 && (
          <section className="py-10 sm:py-16 bg-[#fdfbf9] border-b border-[#dfcbba]">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              {(sectionHeadings.customerReviewsTag || sectionHeadings.customerReviewsTitle || sectionHeadings.customerReviewsSubtitle) && (
              <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-12">
                {sectionHeadings.customerReviewsTag && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30 mb-3">
                    <Star className="w-3.5 h-3.5 text-agri-gold-dark fill-agri-gold" />
                    <span>{sectionHeadings.customerReviewsTag}</span>
                  </span>
                )}
                {sectionHeadings.customerReviewsTitle && (
                  <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e]">
                    {sectionHeadings.customerReviewsTitle}
                  </h2>
                )}
                {sectionHeadings.customerReviewsSubtitle && (
                  <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                    {sectionHeadings.customerReviewsSubtitle}
                  </p>
                )}
              </div>
              )}

              {/* Horizontal Side Scroller on Mobile, 3-Column Grid on Tablet/Desktop */}
              <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth">
                {customerReviews.slice(0, 6).map((review, rIdx) => (
                  <div
                    key={review._id || rIdx}
                    className="w-[82vw] max-w-[320px] min-w-[260px] md:w-auto md:max-w-none md:min-w-0 flex-shrink-0 snap-center overflow-hidden bg-white rounded-3xl p-5 sm:p-7 border border-[#dfcbba] shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${s < (review.rating || 5) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`}
                          />
                        ))}
                      </div>

                      <p className="text-xs sm:text-sm text-gray-700 leading-relaxed italic">
                        "{review.comment}"
                      </p>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif font-bold text-sm text-gray-900 truncate">
                          {review.userName}
                        </h4>
                        {review.productName && (
                          <span className="text-[11px] text-gray-500 block truncate">
                            {review.productName}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex-shrink-0 whitespace-nowrap">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>Verified Buyer</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      </main>

      <Footer />
    </>
  );
}
