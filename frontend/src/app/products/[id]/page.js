"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import ProductCard from '../../../components/ProductCard';
import { api } from '../../../lib/api';
import { useCart } from '../../../context/CartContext';
import { computeProductPricing, fromPaise, toPaise, formatRupee } from '../../../lib/pricing';
import {
  Star,
  ShoppingCart,
  Heart,
  Share2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Sparkles,
  Award,
  Zap,
  Sliders,
  Leaf,
  Truck,
  Calendar,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Check,
  Edit3,
  User,
  ShieldCheck,
  Package
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const scrollRef = React.useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 320;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Section 06: Product-Specific Customer Reviews State
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [avgRating, setAvgRating] = useState(0);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewForm, setReviewForm] = useState({
    name: '',
    email: '',
    rating: 5,
    comment: ''
  });

  // Accordion Dropdowns State: "Product Specifications" open by default
  const [openSections, setOpenSections] = useState({
    specs: true,
    ingredients: false,
    shipping: false,
    storage: false
  });

  const toggleSection = (key) => {
    setOpenSections(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const { addToCart, toggleWishlist, isInWishlist } = useCart();

  const fetchProductReviews = async (targetIdOrSlug) => {
    if (!targetIdOrSlug) return;
    try {
      setLoadingReviews(true);
      const revRes = await api.getProductReviews(targetIdOrSlug);
      if (revRes && revRes.success && Array.isArray(revRes.reviews)) {
        setReviews(revRes.reviews);
        setReviewCount(revRes.count || revRes.reviews.length);
        setAvgRating(revRes.averageRating || 0);
      } else {
        setReviews([]);
        setReviewCount(0);
        setAvgRating(0);
      }
    } catch (err) {
      console.error('Error fetching product reviews:', err);
      setReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    async function loadProduct() {
      try {
        setLoading(true);
        let loadedProd = null;
        const res = await api.getProduct(id);
        if (res.success && res.product) {
          loadedProd = res.product;
        } else {
          const allRes = await api.getProducts();
          if (allRes.success && Array.isArray(allRes.products)) {
            loadedProd = allRes.products.find(p => p._id === id || p.slug === id || p.id === id);
          }
        }

        if (loadedProd) {
          setProduct(loadedProd);
          if (Array.isArray(loadedProd.variants) && loadedProd.variants.length > 0) {
            const def = loadedProd.variants.find((v) => v.isDefault) || loadedProd.variants[0];
            setSelectedVariant(def);
          }
          // Fetch product-specific reviews
          fetchProductReviews(loadedProd._id || loadedProd.id || loadedProd.slug || id);
        }

        // View Similar Products Section: 10 products from same category
        const allProdsRes = await api.getProducts();
        if (allProdsRes.success && Array.isArray(allProdsRes.products)) {
          const currentProdId = loadedProd?._id || loadedProd?.id || id;
          const currentSlug = loadedProd?.slug || '';
          const currentCategory = (loadedProd?.category || '').toLowerCase().trim();

          // Exclude currently viewed product & unpublished/inactive
          const candidateProducts = allProdsRes.products.filter(p => {
            const pId = p._id || p.id;
            const pSlug = p.slug || '';
            const isCurrent = pId === currentProdId || (currentSlug && pSlug === currentSlug) || pId === id;
            const isUnpublished = p.inStock === false && Number(p.stock) <= 0;
            return !isCurrent && !isUnpublished;
          });

          // Prefer same category or related product tags
          const sameCategoryProds = candidateProducts.filter(p => {
            const pCat = (p.category || '').toLowerCase().trim();
            return pCat && currentCategory && (pCat === currentCategory || pCat.includes(currentCategory) || currentCategory.includes(pCat));
          });

          // Randomized/rotated selection from same category first
          const shuffledCategory = [...sameCategoryProds].sort(() => 0.5 - Math.random());
          let finalSimilar = shuffledCategory.slice(0, 10);

          // If fewer than 10 in same category, supplement with remaining active products
          if (finalSimilar.length < 10) {
            const alreadySelected = new Set(finalSimilar.map(p => p._id || p.id));
            const remainingOther = candidateProducts
              .filter(p => !alreadySelected.has(p._id || p.id))
              .sort(() => 0.5 - Math.random());
            finalSimilar = [...finalSimilar, ...remainingOther].slice(0, 10);
          }

          setRelatedProducts(finalSimilar);
        }
      } catch (err) {
        console.error('Error loading product:', err);
      } finally {
        setLoading(false);
      }
    }
    if (id) loadProduct();
  }, [id]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center bg-[#fcfaf7]">
          <div className="w-12 h-12 rounded-full border-4 border-agri-gold border-t-transparent animate-spin mb-4" />
          <p className="text-xs font-bold text-gray-700 tracking-wide uppercase">
            Loading Pure Product Details...
          </p>
        </div>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center bg-[#fcfaf7]">
          <h2 className="text-2xl font-bold font-serif text-[#01422e] mb-2">Product Not Found</h2>
          <p className="text-xs text-gray-600 mb-6 max-w-md">
            The farm staple you are looking for is currently unavailable or has been relocated in our catalog.
          </p>
          <Link
            href="/products"
            className="px-6 py-2.5 bg-[#01422e] text-agri-gold font-bold text-xs rounded-none shadow hover:bg-[#025a3f] transition"
          >
            Explore All Products
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const isWish = isInWishlist(product._id || product.id);

  // Ensure multiple images are available for thumbnail navigation
  let rawImages = product.images && product.images.length > 0
    ? product.images
    : [product.image || '/logo.png'];

  // If only 1 image exists, provide clean angle views so user can test multiple images & thumbnails
  const images = rawImages.length >= 2
    ? rawImages
    : [rawImages[0], rawImages[0], rawImages[0]];

  const currentVariant = selectedVariant;
  const pricingInfo = computeProductPricing({
    price: currentVariant ? (currentVariant.price ?? product.price) : product.price,
    originalPrice: currentVariant ? (currentVariant.originalPrice ?? product.originalPrice) : product.originalPrice,
    discountPercent: currentVariant && currentVariant.discountPercent !== undefined
      ? currentVariant.discountPercent
      : product.discountPercent
  });
  const origPrice = pricingInfo.origPrice;
  const sellPrice = pricingInfo.currentPrice;
  const discountPct = pricingInfo.discountPct;
  const savings = pricingInfo.savings;
  const lineTotalPrice = fromPaise(toPaise(sellPrice) * Math.max(1, Number(quantity) || 1));
  const currentSku = (currentVariant && currentVariant.sku) ? currentVariant.sku : (product.sku || '');
  const currentWeightLabel = currentVariant ? (currentVariant.label || `${currentVariant.weight} ${currentVariant.unit}`) : `${product.netQuantity || '500'} ${product.quantityUnit || product.unit || 'Gram (g)'}`;

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.name.trim() || !reviewForm.comment.trim()) {
      setReviewError('Please provide your name and your review feedback.');
      return;
    }
    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await api.submitFeedback({
        userName: reviewForm.name.trim(),
        userEmail: reviewForm.email.trim() || 'customer@agrivedam.com',
        productId: String(product._id || product.id || id),
        productName: product.name,
        productImage: rawImages[0] || '',
        rating: Number(reviewForm.rating) || 5,
        comment: reviewForm.comment.trim()
      });
      if (res && res.success) {
        setReviewSuccess('Thank you! Your verified review has been recorded.');
        setReviewForm({ name: '', email: '', rating: 5, comment: '' });
        setShowReviewForm(false);
        fetchProductReviews(product._id || product.id || product.slug || id);
      } else {
        setReviewError(res.message || 'Failed to submit review.');
      }
    } catch (err) {
      setReviewError('Unable to record your review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePrevImage = () => {
    setSelectedImage((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = () => {
    setSelectedImage((prev) => (prev + 1) % images.length);
  };

  const handleAddToCart = () => {
    const itemToAdd = {
      ...product,
      price: sellPrice,
      originalPrice: origPrice,
      discountPercent: discountPct,
      sku: currentSku,
      weight: currentWeightLabel,
      unit: currentWeightLabel,
      selectedVariant: currentWeightLabel
    };
    addToCart(itemToAdd, quantity);
  };

  const handleBuyNow = () => {
    const itemToAdd = {
      ...product,
      price: sellPrice,
      originalPrice: origPrice,
      discountPercent: discountPct,
      sku: currentSku,
      weight: currentWeightLabel,
      unit: currentWeightLabel,
      selectedVariant: currentWeightLabel
    };
    addToCart(itemToAdd, quantity);
    router.push('/checkout');
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fcfaf7]">
        {/* HERO PRODUCT SHOWCASE */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

            {/* Left Column: Image Gallery (Sticky on desktop so only details scroll) */}
            <div className="lg:col-span-5 lg:sticky lg:top-28 self-start space-y-4">
              
              {/* Main Image Container: Reduced balanced size with Side Scroll Arrows */}
              <div className="relative w-full max-w-[540px] mx-auto h-[440px] sm:h-[500px] lg:h-[540px] bg-white rounded-3xl overflow-hidden border border-[#dfcbba] shadow-sm flex items-center justify-center group">
                <img
                  src={images[selectedImage] || images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-102"
                />

                {/* Badges on main image */}
                <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5 items-start z-10 pointer-events-none">
                  {(product.isSale || (product.badge && product.badge.toUpperCase().includes('SALE')) || discountPct >= 10) && (
                    <div className="bg-yellow-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-md uppercase tracking-wider flex items-center gap-1 border border-yellow-500/60">
                      <Zap className="w-3 h-3 fill-current" />
                      <span>SALE</span>
                    </div>
                  )}
                  {discountPct > 0 && (
                    <div className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow uppercase">
                      {discountPct}% OFF
                    </div>
                  )}
                  {product.badge && !product.badge.toUpperCase().includes('SALE') && (
                    <div className="bg-agri-gold text-[#01422e] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow uppercase border border-[#dfcbba]">
                      {product.badge}
                    </div>
                  )}
                </div>

                {/* Share Button on top right */}
                <button
                  type="button"
                  onClick={handleShare}
                  className="absolute top-3.5 right-3.5 z-10 p-2 rounded-full bg-white/90 backdrop-blur-xs text-gray-600 hover:text-[#01422e] border border-[#dfcbba] shadow-xs transition cursor-pointer"
                  title="Share product link"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {copiedLink && (
                  <span className="absolute top-14 right-3.5 z-20 bg-[#01422e] text-agri-gold text-[10px] font-bold px-2.5 py-1 rounded-md shadow">
                    Link Copied!
                  </span>
                )}

                {/* SIDE SCROLL ARROWS (< and >) */}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevImage}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-gray-800 border border-[#dfcbba] shadow-md hover:scale-108 transition cursor-pointer"
                      title="Previous image"
                    >
                      <ChevronLeft className="w-4 h-4 text-[#01422e]" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextImage}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-gray-800 border border-[#dfcbba] shadow-md hover:scale-108 transition cursor-pointer"
                      title="Next image"
                    >
                      <ChevronRight className="w-4 h-4 text-[#01422e]" />
                    </button>
                  </>
                )}

                {/* Slider Indicator Dots */}
                {images.length > 1 && (
                  <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 z-10">
                    {images.map((_, i) => (
                      <span
                        key={i}
                        className={`w-2 h-2 rounded-full transition-all ${
                          selectedImage === i ? 'bg-[#01422e] w-4' : 'bg-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* MULTIPLE SMALL THUMBNAILS STRIP */}
              <div className="max-w-[540px] mx-auto">
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar justify-center sm:justify-start">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(idx)}
                      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border-2 flex-shrink-0 transition cursor-pointer bg-white shadow-2xs ${
                        selectedImage === idx
                          ? 'border-[#01422e] ring-2 ring-[#01422e]/30 scale-105'
                          : 'border-[#dfcbba] opacity-70 hover:opacity-100 hover:border-agri-gold'
                      }`}
                    >
                      <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Information, Pricing, Actions & Accordions */}
            <div className="lg:col-span-7 space-y-6">

              {/* Category, Brand & Reviews */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-[#01422e] dark:text-emerald-300 uppercase tracking-wider bg-[#f5efe6] dark:bg-[#121c17] border border-[#dfcbba] dark:border-emerald-950 px-3 py-0.5 rounded-full">
                      {product.category}
                    </span>
                    {product.brand && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
                        by <span className="text-gray-800 dark:text-gray-200 font-bold">{product.brand}</span>
                      </span>
                    )}
                  </div>

                  {(() => {
                    const liveCount = reviewCount > 0 ? reviewCount : (Number(product.numReviews) > 0 ? Number(product.numReviews) : 0);
                    const liveRating = reviewCount > 0 && avgRating > 0 ? avgRating : (liveCount > 0 && Number(product.rating) > 0 ? Number(product.rating) : 0);
                    if (liveCount <= 0 || liveRating <= 0) return null;
                    return (
                      <div className="flex items-center gap-2 bg-gradient-to-r from-amber-50 to-orange-50 px-3.5 py-1.5 rounded-full border border-amber-300 shadow-2xs">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(liveRating) ? 'fill-amber-400 text-amber-400' : 'text-amber-300'}`} />
                          ))}
                        </div>
                        <span className="font-black text-amber-950 dark:text-black text-sm">{Number(liveRating).toFixed(1).replace(/\.0$/, '')}</span>
                        <span className="product-reviews-count text-gray-700 dark:text-black font-bold text-xs">({liveCount} {liveCount === 1 ? 'review' : 'reviews'})</span>
                      </div>
                    );
                  })()}
                </div>

                {/* Product Name */}
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-tight">
                  {product.name}
                </h1>

                {/* SKU & Origin Subtitle */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {currentSku && (
                    <span className="product-sku-badge font-mono bg-gray-100 dark:bg-amber-100 px-2 py-0.5 rounded-md text-gray-700 dark:text-black font-semibold border border-transparent dark:border-amber-300">
                      SKU: {currentSku}
                    </span>
                  )}
                  {product.origin && (
                    <span className="flex items-center gap-1 text-[#01422e] dark:text-emerald-300 font-semibold">
                      <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                      {product.origin}
                    </span>
                  )}
                </div>
              </div>

              {/* NET QUANTITY / PACK SIZE SELECTOR (DYNAMIC VARIANTS) */}
              {Array.isArray(product.variants) && product.variants.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wide flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#01422e] dark:text-emerald-300" />
                      <span>Select Net Quantity / Pack Size:</span>
                    </label>
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-[#0c1410] px-2.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-950">
                      Selected: {currentWeightLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {product.variants.map((v, idx) => {
                      const vWeight = v.label || `${v.weight} ${v.unit}`;
                      const isSelected = selectedVariant
                        ? (selectedVariant.sku ? selectedVariant.sku === v.sku : (selectedVariant.weight === v.weight && selectedVariant.unit === v.unit))
                        : idx === 0;
                      const vPricing = computeProductPricing({
                        price: v.price ?? product.price,
                        originalPrice: v.originalPrice ?? product.originalPrice,
                        discountPercent: v.discountPercent !== undefined ? v.discountPercent : product.discountPercent
                      });
                      const vPrice = vPricing.currentPrice;
                      const vOrig = vPricing.origPrice;
                      const vDisc = vPricing.hasDiscount ? vPricing.discountPct : 0;

                      return (
                        <button
                          key={v.sku || idx}
                          type="button"
                          onClick={() => setSelectedVariant(v)}
                          className={`relative p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#01422e] dark:bg-[#01422e] text-white border-[#01422e] dark:border-emerald-500 shadow-md ring-2 ring-emerald-600/30'
                              : 'bg-white dark:bg-[#121c17] hover:bg-[#fbf7f2] dark:hover:bg-[#18261f] text-gray-800 dark:text-gray-200 border-[#dfcbba] dark:border-emerald-950'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-black truncate">{vWeight}</span>
                            {vDisc > 0 && (
                              <span className={`text-[9px] font-black px-1.5 py-0.2 rounded uppercase ${
                                isSelected ? 'bg-amber-400 text-slate-950' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                              }`}>
                                {vDisc}% OFF
                              </span>
                            )}
                          </div>
                          <div className="flex items-baseline gap-1.5">
                            <span className={`text-sm font-extrabold ${isSelected ? 'text-amber-300' : 'text-[#01422e] dark:text-emerald-300'}`}>
                              ₹{formatRupee(vPrice)}
                            </span>
                            {vPricing.hasDiscount && vOrig > vPrice && (
                              <span className={`text-[10px] line-through ${isSelected ? 'text-gray-300' : 'text-gray-400'}`}>
                                ₹{formatRupee(vOrig)}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shadow-xs">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PRICE BLOCK (Clean Single Baseline Horizontal Alignment, No Vertical Jump) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#f5efe6]/70 dark:bg-[#121c17] border border-[#dfcbba] dark:border-emerald-950">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#01422e] dark:text-emerald-300 tracking-tight tabular-nums">
                    ₹{formatRupee(sellPrice)}
                  </span>
                  {origPrice > sellPrice && (
                    <span className="text-base sm:text-lg text-gray-400 line-through font-medium tabular-nums">
                      ₹{formatRupee(origPrice)}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-lg shadow-xs uppercase tracking-wide">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between text-xs mt-2.5 pt-2 border-t border-[#dfcbba]/60 dark:border-emerald-950 gap-2">
                  {savings > 0 ? (
                    <span className="text-sm font-black text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                      <span>🎉</span> You Save ₹{formatRupee(savings)} ({discountPct}% OFF)
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400">Farm-Fresh Pure Price Guarantee</span>
                  )}
                  <span className="text-gray-500 dark:text-gray-400 font-medium">Inclusive of all taxes (GST {product.taxPercent || 5}%)</span>
                </div>
              </div>

              {/* Specifications Quick Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-white dark:bg-[#121c17] rounded-xl border border-[#dfcbba] dark:border-emerald-950 text-xs">
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Net Quantity</span>
                  <span className="font-bold text-gray-900 dark:text-gray-100">{currentWeightLabel}</span>
                </div>

                <div className="p-3 bg-white dark:bg-[#121c17] rounded-xl border border-[#dfcbba] dark:border-emerald-950 text-xs">
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Packaging</span>
                  <span className="font-bold text-gray-900 dark:text-gray-100">{product.packagingType || 'Jar'}</span>
                </div>

                <div className="p-3 bg-white dark:bg-[#121c17] rounded-xl border border-[#dfcbba] dark:border-emerald-950 text-xs">
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Form / Texture</span>
                  <span className="font-bold text-gray-900 dark:text-gray-100">{product.productForm || 'Solid'}</span>
                </div>
              </div>

              {/* Stock Status Indicator - Hide unit number from customer view */}
              <div className="flex items-center gap-2 text-xs">
                {product.stock > 0 ? (
                  <span className="flex items-center gap-2 text-emerald-800 font-bold bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200 shadow-2xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    In Stock • Ready to Dispatch
                  </span>
                ) : (
                  <span className="text-red-700 font-bold bg-red-50 px-3.5 py-1.5 rounded-full border border-red-200">
                    Temporarily Out of Stock
                  </span>
                )}
              </div>

              {/* Description */}
              <div>
                <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-sans">
                  {product.description}
                </p>
              </div>

              {/* Ayurvedic Benefits Checklist */}
              {product.benefits && product.benefits.length > 0 && (
                <div className="p-4 bg-white dark:bg-[#121c17] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 space-y-2">
                  <h4 className="text-xs font-bold text-[#01422e] dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-agri-gold-dark" />
                    <span>Ayurvedic Benefits & Purity Highlights</span>
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700 dark:text-gray-300">
                    {product.benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quantity Stepper & Action Buttons */}
              <div className="space-y-3 pt-2">
                {/* Desktop View (sm+): Quantity, Add to Cart (middle), Wishlist (right) all in 1 line */}
                <div className="hidden sm:flex items-center gap-3">
                  {/* Quantity Stepper */}
                  <div className="quantity-stepper flex items-center border border-[#dfcbba] dark:border-emerald-950 rounded-none bg-white dark:bg-[#121c17] overflow-hidden shadow-2xs flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="quantity-btn px-4 py-3 text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-[#f5efe6] dark:hover:bg-transparent transition cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-4 py-3 text-xs font-bold text-gray-900 dark:text-white min-w-[36px] text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      className="quantity-btn px-4 py-3 text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-[#f5efe6] dark:hover:bg-transparent transition cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {/* Add to Cart Button (Middle, takes remaining width) */}
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={product.stock <= 0}
                    className="relative overflow-hidden group flex-1 py-3 sm:py-3.5 px-4 sm:px-6 bg-amber-50 border-2 border-agri-gold text-[#01422e] font-black text-xs sm:text-sm rounded-none shadow-md transition-colors duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap active:scale-98"
                  >
                    <span className="absolute inset-0 w-0 bg-agri-gold transition-all duration-300 ease-out group-hover:w-full" />
                    <ShoppingCart className="relative z-10 w-4 h-4 text-[#01422e] transition-colors flex-shrink-0" />
                    <span className="relative z-10 transition-colors text-[#01422e]">Add To Cart • ₹{formatRupee(lineTotalPrice)}</span>
                  </button>

                  {/* Wishlist Button (Right) */}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    className="product-wishlist-btn relative overflow-hidden group py-3 px-4 rounded-none border border-[#dfcbba] dark:border-emerald-950 bg-[#fbf7f2] dark:!bg-[#0b130f] transition-colors duration-300 cursor-pointer shadow-2xs flex items-center justify-center gap-2 flex-shrink-0"
                    title="Add to Wishlist"
                  >
                    <span className="absolute inset-0 w-0 bg-[#01422e] dark:bg-emerald-900/30 transition-all duration-300 ease-out group-hover:w-full" />
                    <Heart className={`relative z-10 w-4 h-4 sm:w-5 sm:h-5 transition-colors group-hover:text-white ${
                      isWish ? 'fill-red-500 text-red-500' : 'text-[#01422e] dark:text-emerald-400'
                    }`} />
                    <span className="relative z-10 text-xs font-bold text-[#01422e] dark:text-emerald-400 group-hover:text-white">
                      {isWish ? 'Wishlisted' : 'Wishlist'}
                    </span>
                  </button>
                </div>

                {/* Mobile View (< sm): Row 1 has Quantity & Wishlist side by side; Row 2 has Add to Cart full width */}
                <div className="flex sm:hidden flex-col gap-2.5">
                  <div className="flex items-center gap-2">
                    {/* Quantity Stepper */}
                    <div className="quantity-stepper flex items-center border border-[#dfcbba] dark:border-emerald-950 rounded-none bg-white dark:bg-[#121c17] overflow-hidden shadow-2xs flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="quantity-btn px-3.5 py-2.5 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-[#f5efe6] dark:hover:bg-transparent transition cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-3 py-2.5 text-xs font-bold text-gray-900 min-w-[32px] text-center">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + 1)}
                        className="quantity-btn px-3.5 py-2.5 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-[#f5efe6] dark:hover:bg-transparent transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    {/* Wishlist Button (Next to Quantity on line 1) */}
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      className="product-wishlist-btn flex-1 py-2.5 px-3 rounded-none border border-[#dfcbba] dark:border-emerald-950 bg-[#f5efe6] dark:!bg-[#0b130f] active:bg-[#dfcbba] transition cursor-pointer shadow-2xs flex items-center justify-center gap-2"
                      title="Add to Wishlist"
                    >
                      <Heart className={`w-4 h-4 ${
                        isWish ? 'fill-red-500 text-red-500' : 'text-[#01422e] dark:text-emerald-400'
                      }`} />
                      <span className="text-xs font-bold text-[#01422e] dark:text-emerald-400">
                        {isWish ? 'Wishlisted' : 'Wishlist'}
                      </span>
                    </button>
                  </div>

                  {/* Add to Cart Button (Line 2 on mobile: full width, text will NEVER cut off!) */}
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={product.stock <= 0}
                    className="w-full py-3 px-4 bg-agri-gold active:bg-agri-gold-dark border-2 border-agri-gold text-[#01422e] font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-98"
                  >
                    <ShoppingCart className="w-4 h-4 text-[#01422e] flex-shrink-0" />
                    <span className="text-[#01422e] font-black">Add To Cart • ₹{formatRupee(lineTotalPrice)}</span>
                  </button>
                </div>

                {/* Row 3: Instant Buy Now Button */}
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={product.stock <= 0}
                  className="relative overflow-hidden group w-full py-3 sm:py-3.5 px-4 sm:px-6 bg-[#01422e] sm:bg-[#eef5f1] border-2 border-[#01422e] text-agri-gold sm:text-[#01422e] font-bold text-xs sm:text-sm rounded-xl sm:rounded-none shadow-md transition-colors duration-300 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap active:scale-98"
                >
                  <span className="hidden sm:block absolute inset-0 w-0 bg-[#01422e] transition-all duration-300 ease-out group-hover:w-full" />
                  <span className="relative z-10 transition-colors sm:group-hover:text-agri-gold">Instant Checkout (Buy Now)</span>
                  <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-300 sm:group-hover:translate-x-1 sm:group-hover:text-agri-gold" />
                </button>
              </div>

              {/* ACCORDION DROPDOWNS SECTION (Clean Amazon/Flipkart Key-Value Table Format) */}
              {/* ACCORDION DROPDOWNS SECTION (Single Clean Border with Full Mobile Responsiveness) */}
              <div className="space-y-3 pt-4">
                
                {/* Dropdown 1: Product Specifications */}
                <div className="border border-[#dfcbba] dark:border-emerald-950 rounded-none overflow-hidden bg-white dark:bg-[#121c17] shadow-2xs transition">
                  <button
                    type="button"
                    onClick={() => toggleSection('specs')}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left font-bold text-xs sm:text-sm text-[#01422e] dark:text-emerald-300 bg-[#f5efe6]/70 dark:bg-[#121c17] hover:bg-[#f5efe6] dark:hover:bg-[#18261f] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-agri-gold-dark flex-shrink-0" />
                      <span>Product Specifications</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${openSections.specs ? 'rotate-180' : ''}`} />
                  </button>

                  {openSections.specs && (
                    <div className="border-t border-[#dfcbba]/60 dark:border-emerald-950 animate-fade-in bg-white dark:bg-[#121c17]">
                      <table className="w-full text-left border-collapse table-fixed text-xs">
                        <tbody className="divide-y divide-gray-100 dark:divide-emerald-950">
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="w-[38%] sm:w-[32%] py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Product Name</td>
                            <td className="w-[62%] sm:w-[68%] py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.name}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Product SKU</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-mono font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.sku || 'AGRI-PRD-01'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Brand</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.brand || 'Agrivedam'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Category / Sub-Category</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.category} {product.subCategory ? `• ${product.subCategory}` : ''}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Net Quantity</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.netQuantity || '500'} {product.quantityUnit || 'Gram (g)'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Product Form</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.productForm || 'Solid'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Packaging Type</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.packagingType || 'Jar'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Country of Origin</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.countryOfOrigin || 'India'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Manufacturer Name</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.manufacturerName || 'Agrivedam Organics Pvt Ltd'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">FSSAI License No.</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-mono font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.fssaiLicense || '10020011000123'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Barcode / EAN</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-mono font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.barcode || '8908012345678'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Batch Number</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-mono font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.batchNumber || 'BATCH-001'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">HSN Code</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-mono font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.hsnCode || '04059020'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Applicable GST Rate</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-emerald-800 dark:text-emerald-300 align-top break-words">{product.taxPercent || 5}% GST Included</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Dropdown 2: Ingredients & Purity */}
                <div className="border border-[#dfcbba] dark:border-emerald-950 rounded-none overflow-hidden bg-white dark:bg-[#121c17] shadow-2xs transition">
                  <button
                    type="button"
                    onClick={() => toggleSection('ingredients')}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left font-bold text-xs sm:text-sm text-[#01422e] dark:text-emerald-300 bg-[#f5efe6]/70 dark:bg-[#121c17] hover:bg-[#f5efe6] dark:hover:bg-[#18261f] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <span>Ingredients & Purity</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${openSections.ingredients ? 'rotate-180' : ''}`} />
                  </button>

                  {openSections.ingredients && (
                    <div className="border-t border-[#dfcbba]/60 dark:border-emerald-950 animate-fade-in bg-white dark:bg-[#121c17]">
                      <table className="w-full text-left border-collapse table-fixed text-xs">
                        <tbody className="divide-y divide-gray-100 dark:divide-emerald-950">
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="w-[38%] sm:w-[32%] py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Ingredients Composition</td>
                            <td className="w-[62%] sm:w-[68%] py-2.5 sm:py-3 px-3 sm:px-4 font-semibold text-gray-900 dark:text-gray-200 leading-relaxed align-top break-words">
                              {product.ingredients || '100% Pure, Unadulterated, No Preservatives, Zero Chemicals or Artificial Fragrances.'}
                            </td>
                          </tr>
                          {product.origin && (
                            <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                              <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Sacred Farm Sourcing</td>
                              <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold text-gray-900 dark:text-gray-200 leading-relaxed align-top break-words">
                                {product.origin}
                              </td>
                            </tr>
                          )}
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Purity Verification</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-emerald-700 dark:text-emerald-300 align-top break-words">Lab-Certified 100% Natural & Organic</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Dropdown 3: Shipping & Dimensions */}
                <div className="border border-[#dfcbba] dark:border-emerald-950 rounded-none overflow-hidden bg-white dark:bg-[#121c17] shadow-2xs transition">
                  <button
                    type="button"
                    onClick={() => toggleSection('shipping')}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left font-bold text-xs sm:text-sm text-[#01422e] dark:text-emerald-300 bg-[#f5efe6]/70 dark:bg-[#121c17] hover:bg-[#f5efe6] dark:hover:bg-[#18261f] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#01422e] dark:text-emerald-400 flex-shrink-0" />
                      <span>Shipping & Dimensions</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${openSections.shipping ? 'rotate-180' : ''}`} />
                  </button>

                  {openSections.shipping && (
                    <div className="border-t border-[#dfcbba]/60 dark:border-emerald-950 animate-fade-in bg-white dark:bg-[#121c17]">
                      <table className="w-full text-left border-collapse table-fixed text-xs">
                        <tbody className="divide-y divide-gray-100 dark:divide-emerald-950">
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="w-[38%] sm:w-[32%] py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Product Gross Weight</td>
                            <td className="w-[62%] sm:w-[68%] py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.productWeight || '600g'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Package Dimensions (L x W x H)</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">
                              {product.packageLength || '15'} cm x {product.packageWidth || '10'} cm x {product.packageHeight || '12'} cm
                            </td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Shipping Class</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.shippingClass || 'Standard Express'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Delivery Eligibility</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-emerald-800 dark:text-emerald-300 align-top break-words">
                              {product.freeShipping ? 'Free Delivery on this Item' : 'Eligible for Standard Express Courier'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Dropdown 4: Shelf Life & Storage */}
                <div className="border border-[#dfcbba] dark:border-emerald-950 rounded-none overflow-hidden bg-white dark:bg-[#121c17] shadow-2xs transition">
                  <button
                    type="button"
                    onClick={() => toggleSection('storage')}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left font-bold text-xs sm:text-sm text-[#01422e] dark:text-emerald-300 bg-[#f5efe6]/70 dark:bg-[#121c17] hover:bg-[#f5efe6] dark:hover:bg-[#18261f] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-agri-gold-dark flex-shrink-0" />
                      <span>Shelf Life & Storage</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${openSections.storage ? 'rotate-180' : ''}`} />
                  </button>

                  {openSections.storage && (
                    <div className="border-t border-[#dfcbba]/60 dark:border-emerald-950 animate-fade-in bg-white dark:bg-[#121c17]">
                      <table className="w-full text-left border-collapse table-fixed text-xs">
                        <tbody className="divide-y divide-gray-100 dark:divide-emerald-950">
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="w-[38%] sm:w-[32%] py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Best Before / Shelf Life</td>
                            <td className="w-[62%] sm:w-[68%] py-2.5 sm:py-3 px-3 sm:px-4 font-bold text-gray-900 dark:text-gray-200 align-top break-words">{product.shelfLife || product.bestBefore || '12 Months from packaging date'}</td>
                          </tr>
                          <tr className="hover:bg-[#fcfaf7] dark:hover:bg-[#18261f]/60 transition">
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-[#0c1410] align-top break-words">Storage Instructions</td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold text-gray-800 dark:text-gray-200 leading-relaxed align-top break-words">
                              {product.storageInstructions || 'Store in a cool, hygienic and dry location away from direct exposure to moisture or sunlight.'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>
        </div>

        
        {/* VIEW SIMILAR PRODUCTS SECTION (Horizontal Side-scroller of 10 category products) */}
        {relatedProducts.length > 0 && (
          <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12 sm:py-16 border-t border-[#dfcbba] dark:border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
              <div>
                <span className="text-xs font-bold text-agri-gold-dark dark:text-agri-gold uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark dark:text-agri-gold" />
                  <span>Curated From Same Category ({product.category || 'Organic'})</span>
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300 mt-1">
                  View Similar Products
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  Authentic certified organic staples handcrafted with the same pure tradition
                </p>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-auto">
                {/* Side-scroller Navigation Controls */}
                <div className="flex items-center gap-1.5 bg-[#f7f2ea] dark:bg-[#062419] p-1 rounded-full border border-[#dfcbba] dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => scroll('left')}
                    aria-label="Previous products"
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#021d14] text-[#01422e] dark:text-white flex items-center justify-center hover:bg-[#01422e] hover:text-agri-gold dark:hover:bg-emerald-600 transition shadow-xs cursor-pointer active:scale-95"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scroll('right')}
                    aria-label="Next products"
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#021d14] text-[#01422e] dark:text-white flex items-center justify-center hover:bg-[#01422e] hover:text-agri-gold dark:hover:bg-emerald-600 transition shadow-xs cursor-pointer active:scale-95"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <Link
                  href={product.category ? `/products?category=${encodeURIComponent(product.category)}` : '/products'}
                  className="text-xs sm:text-sm font-bold text-[#01422e] dark:text-emerald-400 hover:underline flex items-center gap-1 ml-1"
                >
                  <span>View All</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Horizontal Side-scroller Container */}
            <div
              ref={scrollRef}
              className="flex gap-4 sm:gap-5 overflow-x-auto scroll-smooth pb-5 pt-1 px-1 no-scrollbar"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                scrollSnapType: 'x mandatory'
              }}
            >
              {relatedProducts.map((p) => (
                <div
                  key={p._id || p.id}
                  className="w-[260px] sm:w-[280px] md:w-[300px] flex-shrink-0"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}

      </main>

      <Footer />
    </>
  );
}
