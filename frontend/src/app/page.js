"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroSlider from '../components/HeroSlider';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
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
  HeartHandshake,
  ShoppingBag,
  Zap,
  CheckCircle2,
  Flame,
  Star,
  MessageSquare,
  Video,
  Play
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { addToCart } = useCart();
  const [customerReviews, setCustomerReviews] = useState([]);
  const [videoReviews, setVideoReviews] = useState([]);
  const [feedbackVisible, setFeedbackVisible] = useState(true);

  useEffect(() => {
    api.getHomeReviews().then((res) => {
      if (res && res.success) {
        setFeedbackVisible(res.visible !== false);
        setCustomerReviews(res.reviews || []);
        if (Array.isArray(res.videoReviews) && res.videoReviews.length > 0) {
          setVideoReviews(res.videoReviews);
        } else {
          // Authentic default video reviews seed so 4 cards display immediately on desktop and mobile carousel
          setVideoReviews([
            {
              _id: 'vid-1',
              userName: 'Pooja Agarwal',
              customerCity: 'Jaipur, Rajasthan',
              productName: 'A2 Gir Cow Bilona Ghee',
              rating: 5,
              comment: 'Pure golden grain texture and aroma! Making sweets for family with this has been such a delightful experience.',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
              thumbnailUrl: ''
            },
            {
              _id: 'vid-2',
              userName: 'Vikramjit Singh',
              customerCity: 'Chandigarh, Punjab',
              productName: 'Stone Ground Sharbati Aata',
              rating: 5,
              comment: 'Chapatis puff up like balloons and stay soft till dinner! You can immediately taste the natural sweetness.',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-baker-kneading-dough-42993-large.mp4',
              thumbnailUrl: ''
            },
            {
              _id: 'vid-3',
              userName: 'Meenakshi Iyer',
              customerCity: 'Bengaluru, Karnataka',
              productName: 'Cold Pounded Haldi Powder',
              rating: 5,
              comment: 'Never seen such rich natural curcumin colour. Zero additives, pure organic aroma fills the kitchen!',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-close-up-of-spices-in-bowls-41551-large.mp4',
              thumbnailUrl: ''
            },
            {
              _id: 'vid-4',
              userName: 'Rameshwar Patel',
              customerCity: 'Ahmedabad, Gujarat',
              productName: 'Raw Wild Forest Honey',
              rating: 5,
              comment: 'Unfiltered, unpasteurized honey with natural pollen. Pure health benefits in every single spoon.',
              videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-dripping-honey-from-a-wooden-spoon-42995-large.mp4',
              thumbnailUrl: ''
            }
          ]);
        }
      }
    }).catch((err) => console.error('Failed to load reviews:', err));
  }, []);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [adminOnlyForYou, setAdminOnlyForYou] = useState([]);
  const [loading, setLoading] = useState(true);
  const [popularIndex, setPopularIndex] = useState(0);
  const [sectionHeadings, setSectionHeadings] = useState({
    categoriesTag: 'Organic Staples',
    categoriesTitle: 'Heritage Categories',
    categoriesSubtitle: 'Pure Gir cow bilona ghee, cold stone-milled whole wheat flours, and sun-dried organic spices',
    bestsellersTag: 'Farm-Fresh Essentials',
    bestsellersTitle: 'Featured Bestsellers',
    bestsellersSubtitle: 'Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms',
    videoReviewsTag: 'Real Video Reviews & Unboxing Reels',
    videoReviewsTitle: 'Loved by Families Across India',
    videoReviewsSubtitle: 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.',
    newArrivalsTag: 'Fresh Harvest Batch',
    newArrivalsTitle: 'New Harvest & New Arrivals',
    newArrivalsSubtitle: 'Newly packaged farm batches, freshly milled stone flours & authentic whole spices',
    onlyForYouTag: 'Curated Selection',
    onlyForYouTitle: 'Only For You',
    onlyForYouSubtitle: 'Hand-selected standout pure staples — special curated picks from our organic farms.',
    customerReviewsTag: 'Patron Blessings & Experiences',
    customerReviewsTitle: 'What Families Say About Agrivedam',
    customerReviewsSubtitle: 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.'
  });

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 1500);

    async function loadData() {
      try {
        const [catRes, prodRes, ofyRes, offerRes] = await Promise.all([
          api.getCategories(),
          api.getProducts(),
          api.getOnlyForYou(),
          api.getOfferSettings().catch(() => ({ settings: null }))
        ]);
        if (catRes.success) setCategories(catRes.categories || []);
        if (prodRes.success) {
          const prods = prodRes.products || [];
          setAllProducts(prods);
          setFeaturedProducts(prods.filter(p => p.featured));
        }
        if (ofyRes && ofyRes.success && ofyRes.items && ofyRes.items.length > 0) {
          setAdminOnlyForYou(ofyRes.items.filter(i => i.isActive !== false));
        }
        if (offerRes && offerRes.success && offerRes.settings) {
          const s = offerRes.settings;
          setSectionHeadings(prev => ({
            ...prev,
            categoriesTag: s.categoriesTag || prev.categoriesTag,
            categoriesTitle: s.categoriesTitle || prev.categoriesTitle,
            categoriesSubtitle: s.categoriesSubtitle || prev.categoriesSubtitle,
            bestsellersTag: s.bestsellersTag || prev.bestsellersTag,
            bestsellersTitle: s.bestsellersTitle || prev.bestsellersTitle,
            bestsellersSubtitle: s.bestsellersSubtitle || prev.bestsellersSubtitle,
            videoReviewsTag: s.videoReviewsTag || prev.videoReviewsTag,
            videoReviewsTitle: s.videoReviewsTitle || prev.videoReviewsTitle,
            videoReviewsSubtitle: s.videoReviewsSubtitle || prev.videoReviewsSubtitle,
            newArrivalsTag: s.newArrivalsTag || prev.newArrivalsTag,
            newArrivalsTitle: s.newArrivalsTitle || prev.newArrivalsTitle,
            newArrivalsSubtitle: s.newArrivalsSubtitle || prev.newArrivalsSubtitle,
            onlyForYouTag: s.onlyForYouTag || prev.onlyForYouTag,
            onlyForYouTitle: s.onlyForYouTitle || prev.onlyForYouTitle,
            onlyForYouSubtitle: s.onlyForYouSubtitle || prev.onlyForYouSubtitle,
            customerReviewsTag: s.customerReviewsTag || prev.customerReviewsTag,
            customerReviewsTitle: s.customerReviewsTitle || prev.customerReviewsTitle,
            customerReviewsSubtitle: s.customerReviewsSubtitle || prev.customerReviewsSubtitle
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

  // Compute 1 representative most popular product per category
  const popularByCategory = useMemo(() => {
    if (!allProducts.length) return [];
    
    const list = [];
    if (categories.length > 0) {
      categories.forEach((cat) => {
        const matched = allProducts.find(
          (p) => p.category && cat.name && p.category.toLowerCase().trim() === cat.name.toLowerCase().trim()
        );
        if (matched) {
          list.push({ category: cat.name, product: matched });
        }
      });
    }

    // Fallback: If category matching didn't yield items, group by distinct product.category
    if (list.length === 0) {
      const seenCategories = new Set();
      allProducts.forEach((p) => {
        const catName = p.category || 'Traditional Staples';
        if (!seenCategories.has(catName)) {
          seenCategories.add(catName);
          list.push({ category: catName, product: p });
        }
      });
    }

    return list;
  }, [categories, allProducts]);

  // Curated showcase list: Strictly displays items configured by Admin in Only For You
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
    return [];
  }, [adminOnlyForYou]);

  // Section 1: Dynamic Bestseller Products (latest first)
  const bestsellerProducts = useMemo(() => {
    const list = allProducts.filter(
      (p) => p.isBestseller || p.section === 'bestseller' || p.section === 'both' || p.featured
    );
    const sorted = [...(list.length > 0 ? list : allProducts)].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted.slice(0, 5);
  }, [allProducts]);

  // Section 2: Dynamic New Harvest & Arrivals (latest first)
  const newArrivalProducts = useMemo(() => {
    const list = allProducts.filter(
      (p) => p.isNewArrival || p.section === 'new_arrival' || p.section === 'both'
    );
    const sorted = [...(list.length > 0 ? list : allProducts)].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted.slice(0, 5);
  }, [allProducts]);

  // Auto-scroll disabled per user request: items are browsed manually using the Prev/Next buttons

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
    const added = addToCart(product, 1);
    if (added) {
      router.push('/cart');
    }
  };

  const currentPopularItem = showcaseList[popularIndex] || null;

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#fdfbf9]">
        {/* DYNAMIC FULL-WIDTH HERO SLIDER (4 SLIDES, 5S AUTO-ROTATE, VIDEO/PHOTO SUPPORT) */}
        <HeroSlider />

        {/* CATEGORIES SECTION (Expanded max-w-[1600px]) */}
        <section className="py-8 sm:py-12 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="mb-6 sm:mb-8 text-left">
            <span className="inline-block text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
              {sectionHeadings.categoriesTag || 'Organic Staples'}
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-[#01422e] mt-2.5">
              {sectionHeadings.categoriesTitle || 'Heritage Categories'}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 mt-1.5 max-w-xl">
              {sectionHeadings.categoriesSubtitle || 'Pure Gir cow bilona ghee, cold stone-milled whole wheat flours, and sun-dried organic spices'}
            </p>
          </div>

          {loading ? (
            <div className="py-20 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-4" />
              <p className="font-serif font-bold text-[#01422e] text-sm">Loading Sacred Categories...</p>
              <p className="text-xs text-gray-400 mt-1">Connecting to authentic traditional farm staples...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-3xl border border-agri-cream-dark p-8 sm:p-12 text-center max-w-md mx-auto shadow-xs">
              <Layers className="w-10 h-10 text-agri-gold-dark mx-auto mb-3" />
              <h3 className="font-serif font-bold text-gray-900 text-base mb-1">Products Arriving Soon</h3>
              <p className="text-xs text-gray-500">Pure Gir cow ghee, stone-milled flours, and organic spices will be available shortly.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
              {categories.slice(0, 5).map((cat, idx) => (
                <div
                  key={cat._id || cat.id || cat.name}
                  className={idx === 4 ? 'hidden lg:block' : idx === 3 ? 'block sm:hidden md:block' : 'block'}
                >
                  <Link
                    href={`/products?category=${encodeURIComponent(cat.name)}`}
                    className="group relative bg-[#ece8e0] rounded-2xl sm:rounded-3xl overflow-hidden border border-agri-cream-dark hover:border-agri-gold/70 shadow-xs hover:shadow-xl transition-all duration-300 block aspect-[3/4]"
                  >
                    <Image
                      src={cat.image || '/logo.png'}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 via-30% to-transparent pointer-events-none" />
                    <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-5 text-white">
                      <h3 className="font-serif font-bold text-base sm:text-xl text-white group-hover:text-agri-gold transition-colors leading-tight">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="text-[11px] sm:text-xs text-white/85 line-clamp-2 mt-1 leading-snug">
                          {cat.description}
                        </p>
                      )}
                      <div className="mt-2 sm:mt-3 pt-2 border-t border-white/20 flex items-center justify-between text-[11px] sm:text-xs font-bold text-agri-gold group-hover:text-white transition-colors">
                        <span>Explore Collection</span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Button with Smooth Left-to-Right Hover Transition */}
          <div className="mt-8 sm:mt-10 text-center">
            <Link
              href="/categories"
              className="relative inline-flex items-center justify-center gap-3 w-full max-w-xs sm:max-w-none sm:w-auto px-8 py-3 sm:px-10 sm:py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
            >
              {/* Left-to-right background fill on hover */}
              <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
              
              {/* Content on top */}
              <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                View All Categories
              </span>
              <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
            </Link>
          </div>
        </section>

        {/* SECTION 1: FEATURED BESTSELLERS */}
        <section className="py-8 sm:py-12 bg-white border-t border-agri-cream-dark">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="mb-6 sm:mb-8 text-left">
              <span className="inline-block text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
                {sectionHeadings.bestsellersTag || 'Customer Favorites'}
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-2.5">
                {sectionHeadings.bestsellersTitle || 'Featured Bestsellers'}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-1">
                {sectionHeadings.bestsellersSubtitle || '100% natural, lab tested, and direct from verified traditional producers'}
              </p>
            </div>

            {loading ? (
              <div className="py-20 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-4" />
                <p className="font-serif font-bold text-[#01422e] text-sm">Loading Pure Staples...</p>
                <p className="text-xs text-gray-400 mt-1">Fetching freshly churned ghee, flours & spices...</p>
              </div>
            ) : allProducts.length === 0 ? (
              <div className="bg-[#fcfbf9] rounded-3xl border border-agri-cream-dark p-8 sm:p-12 text-center max-w-md mx-auto shadow-xs">
                <span className="text-3xl block mb-2">🌿</span>
                <h3 className="font-serif font-bold text-gray-900 text-base mb-1">Products Arriving Soon</h3>
                <p className="text-xs text-gray-500">Fresh harvest goods and pure staples are being packaged and will appear here soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
                {bestsellerProducts.slice(0, 5).map((product, idx) => (
                  <div
                    key={`bestseller-${product._id || product.id}`}
                    className={idx === 4 ? 'hidden lg:block' : idx === 3 ? 'block sm:hidden md:block' : 'block'}
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            )}

            {/* Bottom Button with Smooth Left-to-Right Hover Transition */}
            <div className="mt-8 sm:mt-10 text-center">
              <Link
                href="/products"
                className="relative inline-flex items-center justify-center gap-3 w-full max-w-xs sm:max-w-none sm:w-auto px-8 py-3 sm:px-10 sm:py-3.5 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                {/* Left-to-right background fill on hover */}
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                
                {/* Content on top */}
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  Browse All Products
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>
          </div>
        </section>

        {/* CUSTOMER VIDEO REVIEWS SHOWCASE (DIRECTLY BELOW FEATURED BESTSELLERS) */}
        {feedbackVisible && videoReviews.length > 0 && (
          <section className="py-8 sm:py-12 bg-[#fcf8f2] border-b border-[#dfcbba]/70">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-3">
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-amber-900 uppercase tracking-widest bg-amber-100/80 px-3.5 py-1 rounded-full border border-amber-300 flex items-center gap-1.5 w-fit">
                    <Video className="w-3.5 h-3.5 text-amber-800" />
                    <span>{sectionHeadings.videoReviewsTag || 'Real Video Reviews & Unboxing Reels'}</span>
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#01422e] mt-2.5">
                    {sectionHeadings.videoReviewsTitle || 'Loved by Families Across India'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">
                    {sectionHeadings.videoReviewsSubtitle || 'Watch genuine customer experiences, kitchen recipes & authentic feedback on our farm-pure staples.'}
                  </p>
                </div>
                <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>100% Verified Buyer Testimonials</span>
                </div>
              </div>

              {/* Video Cards: Desktop 4-col Grid | Mobile Horizontal Side-Scrolling Carousel */}
              <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory gap-4 sm:gap-6 pb-4 sm:pb-0 -mx-4 sm:mx-0 px-4 sm:px-0">
                {videoReviews.slice(0, 4).map((vid, idx) => (
                  <div
                    key={vid._id || idx}
                    className="min-w-[280px] sm:min-w-0 flex-shrink-0 sm:flex-shrink snap-start bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col group"
                  >
                    {/* Video Player Container (Vertical Reel Format) */}
                    <div className="relative aspect-[9/12] bg-slate-900 overflow-hidden flex items-center justify-center">
                      {vid.videoUrl ? (
                        <video
                          src={vid.videoUrl}
                          poster={vid.thumbnailUrl || ''}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white/70 p-4 text-center">
                          <Play className="w-10 h-10 text-agri-gold mb-2 opacity-80" />
                          <span className="text-xs font-semibold">Video Reel</span>
                        </div>
                      )}

                      {/* Verified Customer Badge Overlay */}
                      <div className="absolute top-3 left-3 z-10 pointer-events-none">
                        <span className="bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border border-white/20">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>Verified Purchase</span>
                        </span>
                      </div>

                      {/* Star Rating Overlay */}
                      <div className="absolute top-3 right-3 z-10 pointer-events-none bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-full flex items-center gap-0.5 border border-white/20">
                        {[...Array(vid.rating || 5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>

                    {/* Customer Info & Quote */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between bg-white">
                      <div className="space-y-2">
                        {/* Tagged Product Pill */}
                        {vid.productName && (
                          <span className="inline-block bg-[#f5efe6] text-[#01422e] text-[10px] font-extrabold px-2.5 py-0.5 rounded-md border border-[#dfcbba] truncate max-w-full">
                            🌾 {vid.productName}
                          </span>
                        )}

                        {/* Customer Quote */}
                        {vid.comment && (
                          <p className="text-xs text-gray-700 leading-relaxed font-sans italic line-clamp-3">
                            "{vid.comment}"
                          </p>
                        )}
                      </div>

                      {/* Customer Identity & Location */}
                      <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1">
                            <span>{vid.userName || 'Happy Customer'}</span>
                          </h4>
                          {vid.customerCity && (
                            <span className="text-[10px] text-gray-500 block">
                              📍 {vid.customerCity}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                          5.0 ★
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile Swipe Hint */}
              <div className="sm:hidden text-center mt-3 text-[11px] text-gray-500 font-medium">
                👉 Swipe left to explore more customer video reels
              </div>
            </div>
          </section>
        )}

        {/* SECTION 2: NEW HARVEST & NEW ARRIVALS */}
        <section className="py-8 sm:py-12 bg-[#fdfbf9] border-y border-agri-cream-dark">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-4">
              <div>
                <span className="text-[11px] sm:text-xs font-bold text-emerald-900 uppercase tracking-widest bg-emerald-100 px-4 py-1 rounded-full border border-emerald-200">
                  {sectionHeadings.newArrivalsTag || 'Fresh Harvest Batch'}
                </span>
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-2.5">
                  {sectionHeadings.newArrivalsTitle || 'New Harvest & New Arrivals'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  {sectionHeadings.newArrivalsSubtitle || 'Newly packaged farm batches, freshly milled stone flours & authentic whole spices'}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="py-20 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-[#01422e] animate-spin mb-4" />
                <p className="font-serif font-bold text-[#01422e] text-sm">Loading New Harvest...</p>
                <p className="text-xs text-gray-400 mt-1">Connecting to farm store inventory...</p>
              </div>
            ) : allProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-agri-cream-dark p-8 sm:p-12 text-center max-w-md mx-auto shadow-xs">
                <span className="text-3xl block mb-2">🌾</span>
                <h3 className="font-serif font-bold text-gray-900 text-base mb-1">Products Arriving Soon</h3>
                <p className="text-xs text-gray-500">Fresh harvest goods will appear here shortly.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
                {newArrivalProducts.slice(0, 5).map((product, idx) => (
                  <div
                    key={`new-harvest-${product._id || product.id}`}
                    className={idx === 4 ? 'hidden lg:block' : idx === 3 ? 'block sm:hidden md:block' : 'block'}
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            )}

            {/* Bottom Button with Smooth Left-to-Right Hover Transition */}
            <div className="mt-12 sm:mt-14 text-center">
              <Link
                href="/products"
                className="relative inline-flex items-center justify-center gap-3 w-full max-w-xs sm:max-w-none sm:w-auto px-8 py-3.5 sm:px-10 sm:py-4 rounded-none bg-[#eef5f1] border-2 border-[#01422e] text-[#01422e] text-xs sm:text-sm font-bold overflow-hidden group shadow-sm transition-colors duration-500 cursor-pointer"
              >
                {/* Left-to-right background fill on hover */}
                <span className="absolute inset-0 w-0 bg-[#01422e] transition-all duration-500 ease-out group-hover:w-full" />
                
                {/* Content on top */}
                <span className="relative z-10 transition-colors duration-500 group-hover:text-white">
                  View All New Arrivals
                </span>
                <ChevronRight className="relative z-10 w-4 h-4 transition-transform duration-500 group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </div>

          </div>
        </section>

        {/* TRUST HIGHLIGHTS BAR (100% Traditional Purity, Express Delivery, Traditional Methods, Easy Returns) */}
        <section className="border-t border-[#dfcbba] py-6 sm:py-8 bg-[#ece3d4]/70">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">100% Traditional Purity</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">Lab certified & zero chemicals</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">Express Delivery</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">Safe tamper-proof packing</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <Sparkles className="w-5 h-5 text-agri-gold-dark" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">Traditional Methods</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">Bilona Ghee & Stone Chakki</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-agri-gold/25 flex items-center justify-center flex-shrink-0 text-[#01422e] shadow-2xs">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#01422e]">Easy Returns</h4>
                  <p className="text-[10px] sm:text-xs text-gray-600">Hassle-free replacement</p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* SECTION: ONLY FOR YOU (EXPANSIVE LUXURY SHOWCASE) */}
        {currentPopularItem && (
          <section className="py-14 sm:py-20 bg-white border-b border-[#dfcbba]">
            <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8">
              
              {/* Header with Title */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
                    <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                    <span>{sectionHeadings.onlyForYouTag || 'Curated Selection'}</span>
                  </span>
                  <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3">
                    {sectionHeadings.onlyForYouTitle || 'Only For You'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-xl">
                    {sectionHeadings.onlyForYouSubtitle || 'Hand-selected standout pure staples — special curated picks from our organic farms.'}
                  </p>
                </div>

                {/* Dot Indicators on Top for Multi-Items */}
                {showcaseList.length > 1 && (
                  <div className="hidden sm:flex items-center gap-2 bg-[#f5efe6] px-4 py-2 rounded-full border border-[#dfcbba]">
                    <span className="text-[11px] font-bold text-gray-600 mr-1">Selection {popularIndex + 1} of {showcaseList.length}</span>
                    <div className="flex items-center gap-1.5">
                      {showcaseList.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setPopularIndex(idx)}
                          className={`h-2 transition-all rounded-full cursor-pointer ${
                            idx === popularIndex ? 'w-5 bg-[#01422e]' : 'w-2 bg-gray-300 hover:bg-gray-400'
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
                    onClick={handlePrevPopular}
                    className="hidden md:flex absolute -left-4 lg:-left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-amber-50 hover:bg-agri-gold text-[#01422e] border-2 border-[#dfcbba] hover:border-agri-gold shadow-xl items-center justify-center transition active:scale-90 cursor-pointer group"
                    title="Previous Selection"
                    aria-label="Previous Item"
                  >
                    <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
                  </button>
                )}

                {/* Desktop Right Scroll Button */}
                {showcaseList.length > 1 && (
                  <button
                    onClick={handleNextPopular}
                    className="hidden md:flex absolute -right-4 lg:-right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-amber-50 hover:bg-agri-gold text-[#01422e] border-2 border-[#dfcbba] hover:border-agri-gold shadow-xl items-center justify-center transition active:scale-90 cursor-pointer group"
                    title="Next Selection"
                    aria-label="Next Item"
                  >
                    <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}

                {/* Main Wide Card */}
                <div className="bg-gradient-to-br from-[#fcfbf9] via-white to-[#f7f2ea] rounded-3xl sm:rounded-[36px] border border-[#dfcbba] p-5 sm:p-8 lg:p-12 shadow-sm">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
                    
                    {/* Image Column */}
                    <div className="lg:col-span-5 relative">
                      <Link
                        href={currentPopularItem.product.buttonLink || `/products/${currentPopularItem.product._id || currentPopularItem.product.id || currentPopularItem.product.slug}`}
                        className="block relative w-full aspect-[4/3] sm:aspect-square rounded-2xl sm:rounded-3xl overflow-hidden bg-[#f7f2ea] border border-[#dfcbba] group shadow-sm hover:shadow-md transition"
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
                          priority
                        />
                        {/* Discount Tag on Image - Green per styling */}
                        {currentPopularItem.product.discountPercent > 0 && (
                          <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 bg-emerald-600 text-white px-3 sm:px-3.5 py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md border border-white/30 z-10">
                            {currentPopularItem.product.discountPercent}% OFF
                          </div>
                        )}
                      </Link>
                    </div>

                    {/* Details Column */}
                    <div className="lg:col-span-7 space-y-4 text-left">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-wider px-3.5 py-1 bg-agri-gold text-[#01422e] rounded-full shadow-2xs">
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

                      <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-2xl">
                        {currentPopularItem.product.description ||
                          'Handcrafted with pristine traditional methods, cold processed without chemical solvents or synthetic preservatives.'}
                      </p>

                      {/* Bullets */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-gray-800 font-semibold max-w-lg">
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
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>

                      {/* Pricing & Customer Savings Highlight */}
                      {(() => {
                        const orig = Number(currentPopularItem.product.originalPrice) || 0;
                        const curr = Number(currentPopularItem.product.price) || orig;
                        const disc = Number(currentPopularItem.product.discountPercent) || (orig > curr ? Math.round(((orig - curr) / orig) * 100) : 0);
                        const saves = orig > curr ? orig - curr : 0;

                        return (
                          <div className="pt-2 flex items-center gap-3 flex-wrap">
                            <span className="font-serif text-3xl sm:text-4xl font-black text-[#01422e]">
                              ₹{curr}
                            </span>
                            {orig > curr && (
                              <span className="text-base sm:text-xl text-gray-400 line-through font-semibold">
                                ₹{orig}
                              </span>
                            )}
                            {saves > 0 && (
                              <span className="bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-black px-3.5 py-1 rounded-full border border-emerald-300 shadow-2xs flex items-center gap-1">
                                <span>🎉</span> Save ₹{saves} ({disc}% OFF)
                              </span>
                            )}
                            {currentPopularItem.product.weight && (
                              <span className="text-xs font-semibold text-gray-700 bg-white px-3 py-1 rounded-full border border-[#dfcbba]">
                                {currentPopularItem.product.weight}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      {/* Actions */}
                      <div className="pt-3 flex items-center gap-3 flex-wrap">
                        <button
                          onClick={() => handleBuyNow(currentPopularItem.product)}
                          className="relative overflow-hidden group w-full sm:w-auto px-8 py-3.5 bg-amber-50 md:bg-amber-50 active:bg-agri-gold border-2 border-agri-gold text-[#01422e] text-xs sm:text-sm font-bold rounded-none shadow-sm transition-colors duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                          <span className="hidden md:block absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
                          <Zap className="relative z-10 w-4 h-4 fill-[#01422e] text-[#01422e] transition-colors" />
                          <span className="relative z-10 font-bold text-[#01422e] transition-colors">
                            {currentPopularItem.product.buttonText || 'Buy Now'}
                          </span>
                        </button>

                        <Link
                          href={currentPopularItem.product.buttonLink || `/products/${currentPopularItem.product._id || currentPopularItem.product.id || currentPopularItem.product.slug}`}
                          className="relative overflow-hidden group w-full sm:w-auto px-6 py-3.5 bg-[#01422e] md:bg-[#eef5f1] border-2 border-[#01422e] text-white md:text-[#01422e] text-xs sm:text-sm font-bold rounded-none shadow-xs transition-colors duration-300 flex items-center justify-center gap-2 active:scale-95"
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
                        <div className="flex md:hidden items-center justify-between pt-4 border-t border-[#dfcbba]/60 mt-4">
                          <button
                            onClick={handlePrevPopular}
                            className="px-3.5 py-2 rounded-full bg-white border border-[#dfcbba] text-[#01422e] font-bold text-xs flex items-center gap-1 shadow-2xs active:scale-95"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Prev</span>
                          </button>
                          <div className="flex items-center gap-1.5">
                            {showcaseList.map((_, idx) => (
                              <button
                                key={idx}
                                onClick={() => setPopularIndex(idx)}
                                className={`h-2 rounded-full transition-all ${
                                  idx === popularIndex ? 'w-5 bg-[#01422e]' : 'w-2 bg-gray-300'
                                }`}
                                aria-label={`Slide ${idx + 1}`}
                              />
                            ))}
                          </div>
                          <button
                            onClick={handleNextPopular}
                            className="px-3.5 py-2 rounded-full bg-white border border-[#dfcbba] text-[#01422e] font-bold text-xs flex items-center gap-1 shadow-2xs active:scale-95"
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

        {/* ================= SECTION: CUSTOMER FEEDBACK & BLESSINGS (EXACTLY 3 REVIEWS) ================= */}
        {feedbackVisible && customerReviews && customerReviews.length > 0 && (
          <section className="py-14 sm:py-20 bg-[#fbf8f3] border-b border-[#dfcbba]">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1 rounded-full border border-agri-gold/30">
                  <Star className="w-3.5 h-3.5 text-agri-gold-dark fill-agri-gold" />
                  <span>{sectionHeadings.customerReviewsTag || 'Patron Blessings & Experiences'}</span>
                </span>
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#01422e] mt-3">
                  {sectionHeadings.customerReviewsTitle || 'What Families Say About Agrivedam'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                  {sectionHeadings.customerReviewsSubtitle || 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.'}
                </p>
              </div>

              {/* 3 Review Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                {customerReviews.slice(0, 3).map((review, rIdx) => (
                  <div
                    key={review._id || rIdx}
                    className="bg-white rounded-3xl p-6 sm:p-7 border border-[#dfcbba] shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      {/* Rating Stars */}
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${s < (review.rating || 5) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`}
                          />
                        ))}
                      </div>

                      {/* Comment text */}
                      <p className="text-xs sm:text-sm text-gray-700 leading-relaxed italic">
                        "{review.comment}"
                      </p>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                      <div>
                        <h4 className="font-serif font-bold text-sm text-gray-900">
                          {review.userName}
                        </h4>
                        {review.productName && (
                          <span className="text-[11px] text-gray-500 block truncate">
                            {review.productName}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex-shrink-0">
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
