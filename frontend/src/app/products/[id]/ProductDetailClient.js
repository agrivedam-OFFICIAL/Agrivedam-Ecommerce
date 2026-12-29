"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import ProductCard from '../../../components/ProductCard';
import ProductCertificatesSection, {
  ViewCertificatesButton,
  hasProductCertificates,
} from '../../../components/ProductCertificatesSection';
import { api } from '../../../lib/api';
import { useCart } from '../../../context/CartContext';
import { useAuth } from '../../../context/AuthContext';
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
  Package,
  Video,
  Play,
  Upload,
  X,
  Copy,
  Mail,
  Trash2
} from 'lucide-react';

function formatCompactPackLabel(rawLabel) {
  return String(rawLabel || '')
    .replace(/kilograms?\s*\(\s*kg\s*\)/gi, 'kg')
    .replace(/\bkilograms?\b/gi, 'kg')
    .replace(/millilit(?:er|re)s?\s*\(\s*ml\s*\)/gi, 'ml')
    .replace(/\bmillilit(?:er|re)s?\b/gi, 'ml')
    .replace(/grams?\s*\(\s*g\s*\)/gi, 'gm')
    .replace(/\bgrams?\b/gi, 'gm')
    .replace(/lit(?:er|re)s?\s*\(\s*l\s*\)/gi, 'L')
    .replace(/\blit(?:er|re)s?\b/gi, 'L')
    .replace(/(\d+)\s*kg\b/gi, '$1 kg')
    .replace(/(\d+)\s*ml\b/gi, '$1 ml')
    .replace(/(\d+)\s*g\b/gi, '$1 gm')
    .replace(/(\d+)\s*gm\b/gi, '$1 gm')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function ProductDetailClient({ initialProduct = null, initialReviews = null }) {
  const params = useParams();
  const router = useRouter();
  const { id } = params;
  const { user, adminUser, loading: authLoading, setAuthModalOpen, setAuthModalMessage } = useAuth();
  const activeReviewer = user || adminUser;

  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(() => {
    if (initialProduct && Array.isArray(initialProduct.variants) && initialProduct.variants.length > 0) {
      return initialProduct.variants.find((v) => v.isDefault) || initialProduct.variants[0];
    }
    return null;
  });
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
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
  const [reviews, setReviews] = useState(initialReviews?.reviews || []);
  const [reviewCount, setReviewCount] = useState(initialReviews?.count || 0);
  const [writtenReviewCount, setWrittenReviewCount] = useState(initialReviews?.writtenReviewCount || 0);
  const [avgRating, setAvgRating] = useState(initialReviews?.averageRating || 0);
  const [ratingDistribution, setRatingDistribution] = useState(
    initialReviews?.distribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  );
  const [loadingReviews, setLoadingReviews] = useState(!initialReviews);
  const [myReview, setMyReview] = useState(initialReviews?.myReview || null);
  const [deletingReview, setDeletingReview] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [uploadingReviewMedia, setUploadingReviewMedia] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    comment: '',
    media: []
  });

  useEffect(() => {
    if (!reviewSuccess) return;
    const t = setTimeout(() => setReviewSuccess(''), 5000);
    return () => clearTimeout(t);
  }, [reviewSuccess]);

  useEffect(() => {
    if (!reviewError) return;
    const t = setTimeout(() => setReviewError(''), 5000);
    return () => clearTimeout(t);
  }, [reviewError]);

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
        setReviewCount(revRes.count ?? revRes.reviews.length);
        setWrittenReviewCount(revRes.writtenReviewCount ?? revRes.reviews.filter((r) => (r.comment || '').trim()).length);
        setAvgRating(revRes.averageRating || 0);
        if (revRes.distribution) setRatingDistribution(revRes.distribution);
        setMyReview(revRes.myReview || null);
      } else {
        setReviews([]);
        setReviewCount(0);
        setWrittenReviewCount(0);
        setAvgRating(0);
        setMyReview(null);
      }
    } catch (err) {
      console.error('Error fetching product reviews:', err);
      setReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    const targetId = product?._id || product?.id || product?.slug || id;
    if (activeReviewer && targetId) {
      fetchProductReviews(targetId);
    }
  }, [authLoading, activeReviewer?._id, activeReviewer?.id, product?._id]);

  useEffect(() => {
    async function loadProduct() {
      try {
        if (!initialProduct) setLoading(true);
        let loadedProd = initialProduct;
        if (!loadedProd) {
          const res = await api.getProduct(id);
          if (res.success && res.product) {
            loadedProd = res.product;
            if (res.redirectToSlug && res.redirectToSlug !== id) {
              router.replace(`/products/${res.redirectToSlug}`);
            }
          } else {
            const allRes = await api.getProducts();
            if (allRes.success && Array.isArray(allRes.products)) {
              loadedProd = allRes.products.find(p => p._id === id || p.slug === id || p.id === id);
            }
          }
        }

        if (loadedProd) {
          setProduct(loadedProd);
          if (Array.isArray(loadedProd.variants) && loadedProd.variants.length > 0 && !selectedVariant) {
            const def = loadedProd.variants.find((v) => v.isDefault) || loadedProd.variants[0];
            setSelectedVariant(def);
          }
          if (!initialReviews) {
            fetchProductReviews(loadedProd._id || loadedProd.id || loadedProd.slug || id);
          }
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

  // Build structured media slides: Primary Image + Gallery Images + Optional Video Slide
  const primaryImgUrl = product.primaryImage?.url
    || (Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null)
    || product.image
    || '/logo.png';

  const mediaSlides = [
    {
      type: 'image',
      url: primaryImgUrl,
      alt: product.primaryImage?.alt || product.seo?.imageAlt || product.name,
      fitMode: product.primaryImage?.fitMode || 'cover',
    },
  ];

  const seenUrls = new Set([primaryImgUrl]);
  if (Array.isArray(product.galleryImages) && product.galleryImages.length > 0) {
    product.galleryImages.forEach((g, idx) => {
      const gUrl = typeof g === 'string' ? g : g?.url;
      if (gUrl && !seenUrls.has(gUrl)) {
        seenUrls.add(gUrl);
        mediaSlides.push({
          type: 'image',
          url: gUrl,
          alt: (typeof g === 'object' && g?.alt) ? g.alt : `${product.name} view ${idx + 2}`,
          fitMode: (typeof g === 'object' && g?.fitMode) ? g.fitMode : 'cover',
        });
      }
    });
  } else if (Array.isArray(product.images) && product.images.length > 1) {
    product.images.slice(1).forEach((u, idx) => {
      if (u && !seenUrls.has(u)) {
        seenUrls.add(u);
        mediaSlides.push({
          type: 'image',
          url: u,
          alt: `${product.name} view ${idx + 2}`,
          fitMode: 'cover',
        });
      }
    });
  }

  const hasProductVideo = Boolean(
    product.productVideo &&
    product.productVideo.sourceType &&
    product.productVideo.sourceType !== 'none' &&
    (product.productVideo.url || product.productVideo.embedUrl)
  );
  if (hasProductVideo) {
    mediaSlides.push({
      type: 'video',
      sourceType: product.productVideo.sourceType,
      url: product.productVideo.url,
      embedUrl: product.productVideo.embedUrl,
      thumbnailUrl: product.productVideo.thumbnailUrl || primaryImgUrl,
      alt: `${product.name} product video`,
    });
  }

  const images = mediaSlides.map((s) => s.url || s.thumbnailUrl || primaryImgUrl);
  const rawImages = images;
  const activeSlide = mediaSlides[selectedImage] || mediaSlides[0];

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

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = window.location.href;
    const shareTitle = product?.name || 'Agrivedam Product';
    const shareText = `Check out ${shareTitle} (₹${formatRupee(sellPrice)}) on Agrivedam:`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    setShareModalOpen(true);
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {}
  };

  const handleReviewMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingReviewMedia(true);
    setReviewError('');
    try {
      const res = await api.uploadFile(file, { purpose: 'review_media' });
      if (res.success && res.url) {
        const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
        setReviewForm((prev) => ({
          ...prev,
          media: [...prev.media, { type: isVid ? 'video' : 'image', url: res.url }],
        }));
      } else {
        setReviewError(res.message || 'Failed to upload review attachment.');
      }
    } catch (err) {
      setReviewError('Failed to upload photo/video.');
    } finally {
      setUploadingReviewMedia(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!activeReviewer) {
      if (setAuthModalMessage) setAuthModalMessage('Please sign in first to submit a rating and review.');
      setAuthModalOpen(true);
      return;
    }
    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await api.submitFeedback({
        userName: activeReviewer.name || 'Customer',
        userEmail: activeReviewer.email || '',
        productId: String(product._id || product.id || id),
        productSlug: product.slug || '',
        productName: product.name,
        productImage: rawImages[0] || '',
        rating: Number(reviewForm.rating) || 5,
        comment: reviewForm.comment.trim(),
        media: reviewForm.media,
      });
      if (res && res.success) {
        setReviewSuccess(
          res.feedback?.isVerifiedPurchase
            ? 'Thank you! Your Verified Purchase review has been recorded.'
            : 'Thank you! Your rating and review have been recorded.'
        );
        setReviewForm({
          rating: 5,
          comment: '',
          media: [],
        });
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

  const handleDeleteMyReview = async (reviewId, target = 'all') => {
    if (!reviewId) return;
    const promptMsg = target === 'comment'
      ? 'Delete only your written comment? Your star rating will remain.'
      : 'Permanently delete your rating and review for this product? You can rate again later.';
    if (typeof window !== 'undefined' && !window.confirm(promptMsg)) return;
    setDeletingReview(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await api.deleteMyFeedback(reviewId, target);
      if (res && res.success) {
        setReviewSuccess(
          target === 'comment'
            ? 'Your written comment has been removed.'
            : 'Your rating and review have been deleted.'
        );
        await fetchProductReviews(product._id || product.id || product.slug || id);
      } else {
        setReviewError(res?.message || 'Unable to delete your review.');
      }
    } catch (err) {
      setReviewError('Failed to delete review. Please try again.');
    } finally {
      setDeletingReview(false);
    }
  };

  const handlePrevImage = () => {
    setSelectedImage((prev) => (prev - 1 + mediaSlides.length) % mediaSlides.length);
  };

  const handleNextImage = () => {
    setSelectedImage((prev) => (prev + 1) % mediaSlides.length);
  };

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      setTouchStartX(e.touches[0].clientX);
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartX === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    setTouchStartX(null);
    if (Math.abs(dx) > 40 && mediaSlides.length > 1) {
      if (dx < 0) handleNextImage();
      else handlePrevImage();
    }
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
    const buyQty = Math.max(1, Number(quantity) || 1);
    const variantTag = currentWeightLabel || '';
    const instantItem = {
      ...product,
      price: sellPrice,
      originalPrice: origPrice,
      discountPercent: discountPct,
      sku: currentSku,
      weight: currentWeightLabel,
      unit: currentWeightLabel,
      selectedVariant: currentWeightLabel,
      quantity: buyQty,
      cartItemId: variantTag ? `${product._id || product.id}_${variantTag}` : `${product._id || product.id}`
    };
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('agrivedam_instant_buy', JSON.stringify(instantItem));
    }
    if (!user) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('agrivedam_post_auth_redirect', '/checkout?mode=buynow');
      }
      if (setAuthModalMessage) setAuthModalMessage('Please verify your Mobile Number via OTP to proceed to checkout.');
      setAuthModalOpen(true);
      return;
    }
    router.push('/checkout?mode=buynow');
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
              
              {/* Main Image / Video Container with Touch Swipe & Side Arrows */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative w-full max-w-[540px] mx-auto h-[400px] sm:h-[500px] lg:h-[540px] bg-white rounded-3xl overflow-hidden border border-[#dfcbba] shadow-sm flex items-center justify-center group touch-pan-y"
              >
                {activeSlide?.type === 'video' ? (
                  activeSlide.sourceType === 'url' && activeSlide.embedUrl ? (
                    <iframe
                      src={activeSlide.embedUrl}
                      title={activeSlide.alt || `${product.name} Video`}
                      className="w-full h-full border-0"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={activeSlide.url}
                      poster={activeSlide.thumbnailUrl || undefined}
                      controls
                      preload="none"
                      playsInline
                      className="w-full h-full object-contain bg-black"
                    />
                  )
                ) : (
                  <img
                    src={activeSlide?.url || primaryImgUrl}
                    alt={activeSlide?.alt || product.name}
                    className={`w-full h-full ${activeSlide?.fitMode === 'contain' ? 'object-contain p-3 bg-white' : 'object-cover'} transition-transform duration-300 group-hover:scale-102`}
                  />
                )}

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
                  title="Share product"
                  aria-label="Share product"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {/* SIDE SCROLL ARROWS (< and >) */}
                {mediaSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevImage}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-gray-800 border border-[#dfcbba] shadow-md hover:scale-108 transition cursor-pointer"
                      title="Previous media"
                    >
                      <ChevronLeft className="w-4 h-4 text-[#01422e]" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextImage}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/90 hover:bg-white text-gray-800 border border-[#dfcbba] shadow-md hover:scale-108 transition cursor-pointer"
                      title="Next media"
                    >
                      <ChevronRight className="w-4 h-4 text-[#01422e]" />
                    </button>
                  </>
                )}

                {/* Slider Indicator Dots */}
                {mediaSlides.length > 1 && activeSlide?.type !== 'video' && (
                  <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 z-10">
                    {mediaSlides.map((_, i) => (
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

              {/* MULTIPLE THUMBNAILS STRIP (Images + Optional Video) */}
              {mediaSlides.length > 1 && (
                <div className="max-w-[540px] mx-auto">
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar justify-center sm:justify-start">
                    {mediaSlides.map((slide, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImage(idx)}
                        className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border-2 flex-shrink-0 transition cursor-pointer bg-white shadow-2xs ${
                          selectedImage === idx
                            ? 'border-[#01422e] ring-2 ring-[#01422e]/30 scale-105'
                            : 'border-[#dfcbba] opacity-75 hover:opacity-100 hover:border-agri-gold'
                        }`}
                        title={slide.type === 'video' ? 'Watch Product Video' : `View image ${idx + 1}`}
                      >
                        <img
                          src={slide.type === 'video' ? (slide.thumbnailUrl || primaryImgUrl) : slide.url}
                          alt={slide.alt || `Thumbnail ${idx + 1}`}
                          className={`w-full h-full ${slide.fitMode === 'contain' ? 'object-contain p-1' : 'object-cover'}`}
                        />
                        {slide.type === 'video' && (
                          <span className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Play className="w-5 h-5 text-white fill-white" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                      <a
                        href="#customer-reviews"
                        className="flex items-center gap-2 bg-gradient-to-r from-amber-50 to-orange-50 px-3.5 py-1.5 rounded-full border border-amber-300 shadow-2xs hover:shadow transition"
                      >
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(liveRating) ? 'fill-amber-400 text-amber-400' : 'text-amber-300'}`} />
                          ))}
                        </div>
                        <span className="font-black text-amber-950 dark:text-black text-sm">{Number(liveRating).toFixed(1).replace(/\.0$/, '')}</span>
                        <span className="product-reviews-count text-gray-700 dark:text-black font-bold text-xs">({liveCount} {liveCount === 1 ? 'review' : 'reviews'})</span>
                      </a>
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
                      Selected: {formatCompactPackLabel(currentWeightLabel)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {product.variants.map((v, idx) => {
                      const vWeight = formatCompactPackLabel(v.label || `${v.weight} ${v.unit}`);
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

              {/* View Certificates shortcut (auto-hidden when no docs uploaded) */}
              {hasProductCertificates(product) && (
                <ViewCertificatesButton className="mt-1" />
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

        {/* CERTIFICATES & LAB REPORTS SECTION (Auto-hidden if no documents uploaded) */}
        <ProductCertificatesSection product={product} />

        {/* VIEW SIMILAR PRODUCTS SECTION (Placed above Ratings & Reviews) */}
        {relatedProducts.length > 0 && (
          <section className="max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-8 xl:px-12 py-10 sm:py-14 border-t border-[#dfcbba] dark:border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 sm:mb-8 gap-3">
              <div className="w-full sm:w-auto">
                <span className="text-xs font-bold text-agri-gold-dark dark:text-agri-gold uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark dark:text-agri-gold" />
                  <span>Curated From Same Category ({product.category || 'Organic'})</span>
                </span>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <h2 className="font-serif text-lg sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300">
                    View Similar Products
                  </h2>
                  <Link
                    href={product.category ? `/products?category=${encodeURIComponent(product.category)}` : '/products'}
                    className="sm:hidden inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#dfcbba] text-[#01422e] text-[10.5px] font-bold whitespace-nowrap flex-shrink-0 shadow-2xs active:scale-95 transition"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  Authentic certified organic staples handcrafted with the same pure tradition
                </p>
              </div>

              {/* Side-scroller Navigation Controls (Laptop / Desktop / Big Screens only — hidden on touch mobile/tablet) */}
              <div className="hidden lg:flex items-center gap-1.5 bg-[#f7f2ea] dark:bg-[#062419] p-1 rounded-full border border-[#dfcbba] dark:border-white/10 self-start sm:self-auto">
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
            </div>

            {/* Horizontal Side-scroller Container (Max 5 products on mobile side scroll; View All shows full list) */}
            <div
              ref={scrollRef}
              className="flex items-stretch justify-start gap-2 sm:gap-3.5 overflow-x-auto scroll-smooth pb-5 pt-1 no-scrollbar"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                scrollSnapType: 'x mandatory'
              }}
            >
              {relatedProducts.map((p, idx) => (
                <div
                  key={p._id || p.id}
                  className={`w-[48.5%] sm:w-[240px] lg:w-[255px] flex-shrink-0 ${idx >= 5 ? 'hidden sm:flex' : 'flex'}`}
                  style={{ scrollSnapAlign: 'start' }}
                >
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CUSTOMER RATINGS & REVIEWS SECTION (Below View Similar Products) */}
        <section id="customer-reviews" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#dfcbba] dark:border-white/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div>
              <span className="text-xs font-bold text-agri-gold-dark dark:text-agri-gold uppercase tracking-widest flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>Verified Product Feedback</span>
              </span>
              <h2 className="font-serif text-lg sm:text-3xl font-bold text-[#01422e] dark:text-emerald-300 mt-1">
                Customer Ratings &amp; Reviews
              </h2>
            </div>

            {myReview && (
              <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                <span className="px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {Number(myReview.rating) >= 1
                      ? `Already Rated (${myReview.rating}/5)`
                      : 'Review Submitted'}
                  </span>
                </span>
                {Boolean((myReview.comment || '').trim()) && (
                  <button
                    type="button"
                    disabled={deletingReview}
                    onClick={() => handleDeleteMyReview(myReview._id, 'comment')}
                    className="px-3 py-2 rounded-full bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Comment</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={deletingReview}
                  onClick={() => handleDeleteMyReview(myReview._id, 'all')}
                  className="px-3 py-2 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete My Rating</span>
                </button>
              </div>
            )}
          </div>

          {/* Feedback messages */}
          {reviewSuccess && (
            <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{reviewSuccess}</span>
            </div>
          )}
          {reviewError && (
            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {reviewError}
            </div>
          )}

          {/* Direct Inline Rating & Review Box right below Heading */}
          {!myReview && (
            activeReviewer ? (
              <form onSubmit={handleReviewSubmit} className="mb-8 bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-4 sm:p-6 shadow-xs space-y-4 text-xs overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-serif font-bold text-base text-[#01422e] dark:text-emerald-300">
                      Rate &amp; Review {product.name}
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Posting as <strong className="text-[#01422e] dark:text-emerald-300">{activeReviewer.name || activeReviewer.email}</strong> (1 rating/review per customer per product)
                    </p>
                  </div>

                  {/* Clickable 1-5 Star Selector directly visible */}
                  <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 max-w-full">
                    <span className="font-bold text-gray-700 dark:text-gray-300 mr-1 text-xs">Select Rating:</span>
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setReviewForm((prev) => ({ ...prev, rating: starVal }))}
                        className="p-0.5 sm:p-1 cursor-pointer transition hover:scale-110 flex-shrink-0"
                        aria-label={`Rate ${starVal} stars`}
                      >
                        <Star
                          className={`w-6 h-6 sm:w-7 sm:h-7 ${
                            starVal <= Number(reviewForm.rating)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="font-bold text-[#01422e] dark:text-emerald-300 ml-1 text-xs whitespace-nowrap">
                      {reviewForm.rating}/5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Write Your Review Message (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
                    placeholder="Share your honest experience about aroma, purity, packaging, or taste..."
                    className="w-full min-h-[96px] px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-emerald-900 bg-white dark:bg-[#0c1410] resize-none overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                {/* Photo / Video Attachment Upload + Submit */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#dfcbba] bg-[#f5efe6]/70 text-[#01422e] font-bold cursor-pointer hover:bg-[#f5efe6]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingReviewMedia ? 'Uploading...' : 'Add Photo / Video'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                        onChange={handleReviewMediaUpload}
                        disabled={uploadingReviewMedia}
                        className="hidden"
                      />
                    </label>
                    <span className="text-[10px] text-amber-800 dark:text-amber-300 font-medium">
                      <strong>Note:</strong> Photo: JPG/PNG/WebP (max 5 MB) • Video: MP4/WebM (max 60 MB).
                    </span>
                    {reviewForm.media.map((m, i) => (
                      <div key={i} className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-300">
                        {m.type === 'video' ? (
                          <video src={m.url} className="w-full h-full object-cover" />
                        ) : (
                          <img src={m.url} alt="Review upload" className="w-full h-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setReviewForm((prev) => ({
                              ...prev,
                              media: prev.media.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="absolute top-0 right-0 bg-red-600 text-white p-0.5 rounded-bl"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview || uploadingReviewMedia}
                    className="px-6 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Rating & Review'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mb-8 bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => {
                          if (setAuthModalMessage) setAuthModalMessage('Please sign in first to rate and write a review.');
                          setAuthModalOpen(true);
                        }}
                        className="p-0.5 cursor-pointer transition hover:scale-110"
                        aria-label={`Sign in to rate ${starVal} stars`}
                      >
                        <Star className="w-6 h-6 text-gray-300 hover:text-amber-400" />
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                    Sign in to select a star rating and write your review for {product.name}.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (setAuthModalMessage) setAuthModalMessage('Please sign in first to rate and write a review.');
                    setAuthModalOpen(true);
                  }}
                  className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold shadow-xs transition cursor-pointer whitespace-nowrap"
                >
                  Sign In to Rate &amp; Review
                </button>
              </div>
            )
          )}

          {/* Rating Summary & Distribution Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950 p-6 shadow-2xs space-y-4">
              {reviewCount > 0 ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className="text-2xl sm:text-3xl font-black text-[#01422e] dark:text-emerald-300 tabular-nums">
                      {Number(avgRating).toFixed(1).replace(/\.0$/, '')}
                      <span className="text-sm sm:text-base text-gray-400 font-bold"> / 5</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 font-semibold">
                        {reviewCount} {reviewCount === 1 ? 'rating' : 'ratings'} • {writtenReviewCount} written {writtenReviewCount === 1 ? 'review' : 'reviews'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-emerald-950">
                    {[5, 4, 3, 2, 1].map((starKey) => {
                      const countVal = Number(ratingDistribution?.[starKey] || 0);
                      const pct = reviewCount > 0 ? Math.round((countVal / reviewCount) * 100) : 0;
                      return (
                        <div key={starKey} className="flex items-center gap-2 text-xs">
                          <span className="w-8 font-bold text-gray-700 dark:text-gray-300">{starKey} ★</span>
                          <div className="flex-1 h-2 bg-gray-100 dark:bg-emerald-950 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-8 text-right text-gray-500 tabular-nums">{countVal}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="text-center py-4 space-y-2">
                  <div className="flex justify-center gap-1 text-gray-300">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-5 h-5" />
                    ))}
                  </div>
                  <p className="text-xs font-bold text-gray-700 dark:text-gray-200">No Ratings Yet</p>
                  <p className="text-[11px] text-gray-500">
                    Only genuine published customer ratings appear here. Be the first to rate this product.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 space-y-3">
              {loadingReviews ? (
                <div className="p-8 text-center text-xs text-gray-500 bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba]">
                  Loading verified product reviews...
                </div>
              ) : reviews.length === 0 ? (
                <div className="p-8 text-center bg-white dark:bg-[#121c17] rounded-3xl border border-[#dfcbba] dark:border-emerald-950">
                  <MessageSquare className="w-9 h-9 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs text-gray-500">
                    No written reviews for {product.name} yet. Select stars above to leave honest feedback.
                  </p>
                </div>
              ) : (
                reviews
                  .slice()
                  .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
                  .slice(0, 5)
                  .map((rev) => {
                  const isOwnReview = Boolean(
                    (myReview && String(rev._id || rev.id) === String(myReview._id || myReview.id)) ||
                    (activeReviewer && rev.userId && String(rev.userId) === String(activeReviewer._id || activeReviewer.id)) ||
                    (activeReviewer?.email && rev.userEmail && String(rev.userEmail).toLowerCase() === String(activeReviewer.email).toLowerCase())
                  );
                  return (
                  <div
                    key={rev._id || rev.id}
                    className="bg-white dark:bg-[#121c17] rounded-2xl border border-[#dfcbba] dark:border-emerald-950 p-4 sm:p-5 shadow-2xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-gray-900 dark:text-white">{rev.userName}</span>
                        {Number(rev.rating) >= 1 ? (
                          <div className="flex items-center gap-0.5 text-amber-500">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                              />
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            Rating removed
                          </span>
                        )}
                        {rev.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" />
                            Verified Purchase
                          </span>
                        )}
                        {isOwnReview && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            Your Review
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] text-gray-400">
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : ''}
                        </span>
                        {isOwnReview && (
                          <>
                            {Boolean((rev.comment || '').trim()) && (
                              <button
                                type="button"
                                disabled={deletingReview}
                                onClick={() => handleDeleteMyReview(rev._id || rev.id, 'comment')}
                                className="text-[11px] font-bold text-orange-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Del Comment</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={deletingReview}
                              onClick={() => handleDeleteMyReview(rev._id || rev.id, 'all')}
                              className="text-[11px] font-bold text-red-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {rev.comment && (
                      <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                        {rev.comment}
                      </p>
                    )}

                    {Array.isArray(rev.media) && rev.media.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.media.map((m, idx) => (
                          <div key={idx} className="w-20 h-20 rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                            {m.type === 'video' ? (
                              <video src={m.url} controls preload="none" className="w-full h-full object-cover" />
                            ) : (
                              <img src={m.url} alt="Customer photo" className="w-full h-full object-cover" loading="lazy" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {(typeof rev.adminReply === 'string' ? rev.adminReply : rev.adminReply?.text) && (
                      <div className="p-3 rounded-xl bg-[#f5efe6]/80 dark:bg-[#0c1410] border border-[#dfcbba] dark:border-emerald-900 text-xs text-[#01422e] dark:text-emerald-300">
                        <span className="font-bold text-[10px] uppercase tracking-wider block mb-0.5 text-agri-gold-dark">
                          Response from Agrivedam{rev.adminReply?.repliedBy ? ` (${rev.adminReply.repliedBy})` : ''}
                        </span>
                        {typeof rev.adminReply === 'string' ? rev.adminReply : rev.adminReply.text}
                      </div>
                    )}
                  </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Share Product Apps Sheet Modal (Fallback / Multi-platform Share Picker) */}
        {shareModalOpen && typeof window !== 'undefined' && (() => {
          const shareUrl = window.location.href;
          const shareText = `Check out ${product.name} (₹${formatRupee(sellPrice)}) on Agrivedam:`;
          const encUrl = encodeURIComponent(shareUrl);
          const encMsg = encodeURIComponent(`${shareText} ${shareUrl}`);
          const channels = [
            {
              name: 'WhatsApp',
              href: `https://wa.me/?text=${encMsg}`,
              bg: 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100',
              short: 'WA',
            },
            {
              name: 'Messages (SMS)',
              href: `sms:?body=${encMsg}`,
              bg: 'bg-sky-50 border-sky-200 text-sky-800 hover:bg-sky-100',
              short: 'SMS',
            },
            {
              name: 'Telegram',
              href: `https://t.me/share/url?url=${encUrl}&text=${encodeURIComponent(shareText)}`,
              bg: 'bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100',
              short: 'TG',
            },
            {
              name: 'Facebook',
              href: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`,
              bg: 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100',
              short: 'FB',
            },
            {
              name: 'X (Twitter)',
              href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encUrl}`,
              bg: 'bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200',
              short: 'X',
            },
            {
              name: 'Email',
              href: `mailto:?subject=${encodeURIComponent(product.name)}&body=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
              bg: 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100',
              short: '@',
            },
          ];

          return (
            <div
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
              onClick={() => setShareModalOpen(false)}
            >
              <div
                className="w-full sm:max-w-md bg-white dark:bg-[#121c17] rounded-t-3xl sm:rounded-3xl border border-[#dfcbba] dark:border-emerald-900 p-5 sm:p-6 shadow-2xl space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-emerald-950 pb-3">
                  <div>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-[#01422e] dark:text-emerald-300 flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-agri-gold-dark" />
                      <span>Share Product</span>
                    </h3>
                    <p className="text-[11px] text-gray-500 truncate max-w-[260px]">{product.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShareModalOpen(false)}
                    className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                    aria-label="Close share sheet"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {channels.map((ch) => (
                    <a
                      key={ch.name}
                      href={ch.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShareModalOpen(false)}
                      className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border text-center transition cursor-pointer ${ch.bg}`}
                    >
                      <span className="w-8 h-8 rounded-full bg-white/90 border border-black/10 flex items-center justify-center text-xs font-black">
                        {ch.short}
                      </span>
                      <span className="text-[11px] font-bold leading-tight">{ch.name}</span>
                    </a>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-emerald-950">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#f5efe6] hover:bg-[#ebdecb] border border-[#dfcbba] text-[#01422e] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Product Link'}</span>
                  </button>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(product.name)}&body=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`}
                    className="p-2.5 rounded-xl bg-[#01422e] text-agri-gold hover:bg-[#025a3f] transition"
                    title="Send via Email"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          );
        })()}

      </main>

      <Footer />
    </>
  );
}
