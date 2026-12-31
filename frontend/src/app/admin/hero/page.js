"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { compressImageForUpload } from '../../../lib/homeLayout';
import { useAuth } from '../../../context/AuthContext';
import {
  Sparkles,
  Upload,
  Video,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  Save,
  ArrowRight,
  Trash2
} from 'lucide-react';

export default function AdminHeroPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewHero = isHead || canAccessModule('media_farms');
  const canEditHero = isHead || canPerformAction('media_farms', 'edit');
  const canDeleteHero = isHead || canPerformAction('media_farms', 'delete');

  const [activeModeTab, setActiveModeTab] = useState('hero'); // 'hero' | 'section_headings'
  const [slides, setSlides] = useState([]);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteSlideConfirm, setDeleteSlideConfirm] = useState(false);
  const [deletingSlide, setDeletingSlide] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Section Headings State
  const [headings, setHeadings] = useState({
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
    newArrivalsTitle: 'New Arrivals Fresh Harvest',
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
    customerReviewsSubtitle: 'Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices.',

    productsPageTag: 'All Natural Certified',
    productsPageTitle: 'Our Pure Ayurvedic Pantry',
    categoriesPageTag: 'Organic Heritage Categories',
    categoriesPageTitle: 'All Product Categories'
  });
  const [savingHeadings, setSavingHeadings] = useState(false);

  // Current working slide form fields
  const [mediaType, setMediaType] = useState('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mobileMediaType, setMobileMediaType] = useState('');
  const [mobileMediaUrl, setMobileMediaUrl] = useState('');
  const [mobileImageAlt, setMobileImageAlt] = useState('');
  const [mobileHotspot, setMobileHotspot] = useState({
    enabled: true,
    left: 3.8,
    top: 60.7,
    width: 16.8,
    height: 7,
    link: '/products',
    ariaLabel: 'Shop Now',
  });
  const [mobileLayout, setMobileLayout] = useState({
    heading: '',
    description: '',
    buttonText: '',
    buttonLink: '',
    showHeading: true,
    showDescription: true,
    showButton: true,
    headingFontSize: 22,
    descriptionFontSize: 13,
    buttonFontSize: 13,
    textColor: '#01422E',
    textAlign: 'left',
    buttonBgColor: '#01422E',
    buttonTextColor: '#FFFFFF',
    headingLeft: 5,
    headingTop: 18,
    descriptionLeft: 5,
    descriptionTop: 44,
    buttonLeft: 5,
    buttonTop: 68,
    maxWidthPct: 58,
  });
  const [desktopLayout, setDesktopLayout] = useState({
    showBadge: true,
    showHeading: true,
    showDescription: true,
    showButton: true,
    badgeLeft: 5,
    badgeTop: 14,
    headingLeft: 5,
    headingTop: 23,
    descriptionLeft: 5,
    descriptionTop: 52,
    buttonLeft: 5,
    buttonTop: 72,
    maxWidthPct: 29,
    textColor: '#01422E',
    buttonBgColor: '#01422E',
    buttonTextColor: '#FFFFFF',
    buttonWidth: 150,
    buttonHeight: 44,
    buttonRadius: 10,
  });
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [desktopUploadMsg, setDesktopUploadMsg] = useState({ text: '', type: '' });
  const [mobileUploadMsg, setMobileUploadMsg] = useState({ text: '', type: '' });
  const [subheading, setSubheading] = useState('');
  const [heading, setHeading] = useState('');
  const [description, setDescription] = useState('');
  const [buttonText, setButtonText] = useState('');
  const [buttonLink, setButtonLink] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [categories, setCategories] = useState([]);

  const standardPages = [
    { label: 'All Products Catalog (/products)', value: '/products' },
    { label: 'Home Page (/)', value: '/' },
    { label: 'About Agrivedam (/about)', value: '/about' },
    { label: 'Track Order (/track)', value: '/track' },
    { label: 'Shopping Cart (/cart)', value: '/cart' },
    { label: 'Member Sign In (/login)', value: '/login' },
    { label: 'Privacy Policy (/privacy)', value: '/privacy' },
    { label: 'Terms of Service (/terms)', value: '/terms' },
    { label: 'Shipping & Delivery (/shipping)', value: '/shipping' },
  ];

  const categoryOptions = categories.map((cat) => ({
    label: `Category: ${cat.name} (/products?category=${encodeURIComponent(cat.name)})`,
    value: `/products?category=${encodeURIComponent(cat.name)}`
  }));

  const loadHeroSlides = async () => {
    try {
      setLoading(true);
      const [heroRes, catRes, offerRes] = await Promise.all([
        api.getHeroSlides(),
        api.getCategories().catch(() => ({ categories: [] })),
        api.getOfferSettings().catch(() => ({ settings: null }))
      ]);
      if (catRes && catRes.categories) {
        setCategories(catRes.categories);
      }
      if (offerRes && offerRes.success && offerRes.settings) {
        const s = offerRes.settings;
        const pickVal = (val, fallback) => (val !== undefined && val !== null ? String(val).trim() : fallback);
        setHeadings(prev => ({
          ...prev,
          homeIntroTag: pickVal(s.homeIntroTag, prev.homeIntroTag),
          homeIntroTitle: pickVal(s.homeIntroTitle, prev.homeIntroTitle),
          homeIntroSubtitle: pickVal(s.homeIntroSubtitle, prev.homeIntroSubtitle),
          categoriesTag: pickVal(s.categoriesTag, prev.categoriesTag),
          categoriesTitle: pickVal(s.categoriesTitle, prev.categoriesTitle),
          categoriesSubtitle: pickVal(s.categoriesSubtitle, prev.categoriesSubtitle),
          bestsellersTag: pickVal(s.bestsellersTag, prev.bestsellersTag),
          bestsellersTitle: s.bestsellersTitle === 'Featured Bestsellers' ? prev.bestsellersTitle : pickVal(s.bestsellersTitle, prev.bestsellersTitle),
          bestsellersSubtitle: pickVal(s.bestsellersSubtitle, prev.bestsellersSubtitle),
          bestSellingTag: pickVal(s.bestSellingTag, prev.bestSellingTag),
          bestSellingTitle: pickVal(s.bestSellingTitle, prev.bestSellingTitle),
          bestSellingSubtitle: pickVal(s.bestSellingSubtitle, prev.bestSellingSubtitle),
          usp1Title: s.usp1Title === 'Bilona Churned' ? prev.usp1Title : pickVal(s.usp1Title, prev.usp1Title),
          usp1Subtitle: s.usp1Subtitle === 'Wooden-bilora method' ? prev.usp1Subtitle : pickVal(s.usp1Subtitle, prev.usp1Subtitle),
          usp2Title: s.usp2Title === 'Cold Stone-Milled' ? prev.usp2Title : pickVal(s.usp2Title, prev.usp2Title),
          usp2Subtitle: s.usp2Subtitle === 'Retains bran & fibers' ? prev.usp2Subtitle : pickVal(s.usp2Subtitle, prev.usp2Subtitle),
          usp3Title: s.usp3Title === 'Ahimsa Sourced' ? prev.usp3Title : pickVal(s.usp3Title, prev.usp3Title),
          usp3Subtitle: s.usp3Subtitle === 'Cruelty-free native cows' ? prev.usp3Subtitle : pickVal(s.usp3Subtitle, prev.usp3Subtitle),
          usp4Title: s.usp4Title === 'NABL Certified' ? prev.usp4Title : pickVal(s.usp4Title, prev.usp4Title),
          usp4Subtitle: s.usp4Subtitle === 'Zero synthetic chemicals' ? prev.usp4Subtitle : pickVal(s.usp4Subtitle, prev.usp4Subtitle),
          videoReviewsTag: pickVal(s.videoReviewsTag, prev.videoReviewsTag),
          videoReviewsTitle: pickVal(s.videoReviewsTitle, prev.videoReviewsTitle),
          videoReviewsSubtitle: pickVal(s.videoReviewsSubtitle, prev.videoReviewsSubtitle),
          newArrivalsTag: pickVal(s.newArrivalsTag, prev.newArrivalsTag),
          newArrivalsTitle: pickVal(s.newArrivalsTitle, prev.newArrivalsTitle),
          newArrivalsSubtitle: pickVal(s.newArrivalsSubtitle, prev.newArrivalsSubtitle),
          trendingTag: pickVal(s.trendingTag, prev.trendingTag),
          trendingTitle: pickVal(s.trendingTitle, prev.trendingTitle),
          trendingSubtitle: pickVal(s.trendingSubtitle, prev.trendingSubtitle),
          highDemandTag: pickVal(s.highDemandTag, prev.highDemandTag),
          highDemandTitle: pickVal(s.highDemandTitle, prev.highDemandTitle),
          highDemandSubtitle: pickVal(s.highDemandSubtitle, prev.highDemandSubtitle),
          comboOffersTag: pickVal(s.comboOffersTag, prev.comboOffersTag),
          comboOffersTitle: pickVal(s.comboOffersTitle, prev.comboOffersTitle),
          comboOffersSubtitle: pickVal(s.comboOffersSubtitle, prev.comboOffersSubtitle),
          onlyForYouTag: pickVal(s.onlyForYouTag, prev.onlyForYouTag),
          onlyForYouTitle: pickVal(s.onlyForYouTitle, prev.onlyForYouTitle),
          onlyForYouSubtitle: pickVal(s.onlyForYouSubtitle, prev.onlyForYouSubtitle),
          knowYourFarmsTag: pickVal(s.knowYourFarmsTag, prev.knowYourFarmsTag),
          knowYourFarmsTitle: pickVal(s.knowYourFarmsTitle, prev.knowYourFarmsTitle),
          knowYourFarmsSubtitle: pickVal(s.knowYourFarmsSubtitle, prev.knowYourFarmsSubtitle),
          customerReviewsTag: pickVal(s.customerReviewsTag, prev.customerReviewsTag),
          customerReviewsTitle: pickVal(s.customerReviewsTitle, prev.customerReviewsTitle),
          customerReviewsSubtitle: pickVal(s.customerReviewsSubtitle, prev.customerReviewsSubtitle),
          productsPageTag: pickVal(s.productsPageTag, prev.productsPageTag),
          productsPageTitle: pickVal(s.productsPageTitle, prev.productsPageTitle),
          categoriesPageTag: pickVal(s.categoriesPageTag, prev.categoriesPageTag),
          categoriesPageTitle: pickVal(s.categoriesPageTitle, prev.categoriesPageTitle),
        }));
      }
      if (heroRes.success && heroRes.slides && heroRes.slides.length > 0) {
        setSlides(heroRes.slides);
        populateForm(heroRes.slides[selectedSlideIndex] || heroRes.slides[0]);
      }
    } catch (err) {
      console.error('Error loading hero slides:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveHeadings = async (e) => {
    if (e) e.preventDefault();
    try {
      setSavingHeadings(true);
      setFeedback({ text: '', type: '' });
      const cleanedHeadings = Object.fromEntries(
        Object.entries(headings).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
      );
      setHeadings(cleanedHeadings);
      const res = await api.updateOfferSettings(cleanedHeadings);
      if (res && res.success) {
        setFeedback({ text: 'Homepage section headings updated successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Failed to update section headings.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error saving headings: ' + err.message, type: 'error' });
    } finally {
      setSavingHeadings(false);
    }
  };

  useEffect(() => {
    loadHeroSlides();
  }, []);

  const populateForm = (slide) => {
    if (!slide) return;
    setMediaType(slide.mediaType || 'image');
    setMediaUrl(slide.mediaUrl || '');
    setMobileMediaType(slide.mobileMediaType || '');
    setMobileMediaUrl(slide.mobileMediaUrl || '');
    setMobileImageAlt(slide.mobileImageAlt || '');
    setMobileHotspot({
      enabled: slide.mobileHotspot?.enabled !== false,
      left: Number.isFinite(Number(slide.mobileHotspot?.left)) ? Number(slide.mobileHotspot.left) : 3.8,
      top: Number.isFinite(Number(slide.mobileHotspot?.top)) ? Number(slide.mobileHotspot.top) : 60.7,
      width: Number.isFinite(Number(slide.mobileHotspot?.width)) ? Number(slide.mobileHotspot.width) : 16.8,
      height: Number.isFinite(Number(slide.mobileHotspot?.height)) ? Number(slide.mobileHotspot.height) : 7,
      link: slide.mobileHotspot?.link || slide.buttonLink || '/products',
      ariaLabel: slide.mobileHotspot?.ariaLabel || 'Shop Now',
    });
    const ml = slide.mobileLayout && typeof slide.mobileLayout === 'object' ? slide.mobileLayout : {};
    setMobileLayout({
      heading: ml.heading || '',
      description: ml.description || '',
      buttonText: ml.buttonText || '',
      buttonLink: ml.buttonLink || '',
      showHeading: ml.showHeading !== false,
      showDescription: ml.showDescription !== false,
      showButton: ml.showButton !== false,
      headingFontSize: Number.isFinite(Number(ml.headingFontSize)) ? Number(ml.headingFontSize) : 22,
      descriptionFontSize: Number.isFinite(Number(ml.descriptionFontSize)) ? Number(ml.descriptionFontSize) : 13,
      buttonFontSize: Number.isFinite(Number(ml.buttonFontSize)) ? Number(ml.buttonFontSize) : 13,
      textColor: ml.textColor || '#01422E',
      textAlign: ['left', 'center', 'right'].includes(ml.textAlign) ? ml.textAlign : 'left',
      buttonBgColor: ml.buttonBgColor || '#01422E',
      buttonTextColor: ml.buttonTextColor || '#FFFFFF',
      headingLeft: Number.isFinite(Number(ml.headingLeft)) ? Number(ml.headingLeft) : 5,
      headingTop: Number.isFinite(Number(ml.headingTop)) ? Number(ml.headingTop) : 18,
      descriptionLeft: Number.isFinite(Number(ml.descriptionLeft)) ? Number(ml.descriptionLeft) : 5,
      descriptionTop: Number.isFinite(Number(ml.descriptionTop)) ? Number(ml.descriptionTop) : 44,
      buttonLeft: Number.isFinite(Number(ml.buttonLeft)) ? Number(ml.buttonLeft) : 5,
      buttonTop: Number.isFinite(Number(ml.buttonTop)) ? Number(ml.buttonTop) : 68,
      maxWidthPct: Number.isFinite(Number(ml.maxWidthPct)) ? Number(ml.maxWidthPct) : 58,
    });
    const dl = slide.desktopLayout && typeof slide.desktopLayout === 'object' ? slide.desktopLayout : {};
    setDesktopLayout({
      showBadge: dl.showBadge !== false,
      showHeading: dl.showHeading !== false,
      showDescription: dl.showDescription !== false,
      showButton: dl.showButton !== false,
      badgeLeft: Number.isFinite(Number(dl.badgeLeft)) ? Number(dl.badgeLeft) : 5,
      badgeTop: Number.isFinite(Number(dl.badgeTop)) ? Number(dl.badgeTop) : 14,
      headingLeft: Number.isFinite(Number(dl.headingLeft)) ? Number(dl.headingLeft) : 5,
      headingTop: Number.isFinite(Number(dl.headingTop)) ? Number(dl.headingTop) : 23,
      descriptionLeft: Number.isFinite(Number(dl.descriptionLeft)) ? Number(dl.descriptionLeft) : 5,
      descriptionTop: Number.isFinite(Number(dl.descriptionTop)) ? Number(dl.descriptionTop) : 52,
      buttonLeft: Number.isFinite(Number(dl.buttonLeft)) ? Number(dl.buttonLeft) : 5,
      buttonTop: Number.isFinite(Number(dl.buttonTop)) ? Number(dl.buttonTop) : 72,
      maxWidthPct: Number.isFinite(Number(dl.maxWidthPct)) ? Number(dl.maxWidthPct) : 29,
      textColor: dl.textColor || '#01422E',
      buttonBgColor: dl.buttonBgColor || '#01422E',
      buttonTextColor: dl.buttonTextColor || '#FFFFFF',
      buttonWidth: Number.isFinite(Number(dl.buttonWidth)) ? Number(dl.buttonWidth) : 150,
      buttonHeight: Number.isFinite(Number(dl.buttonHeight)) ? Number(dl.buttonHeight) : 44,
      buttonRadius: Number.isFinite(Number(dl.buttonRadius)) ? Number(dl.buttonRadius) : 10,
    });
    setSubheading(slide.subheading || '');
    setHeading(slide.heading || '');
    setDescription(slide.description || '');
    setButtonText(slide.buttonText || '');
    setButtonLink(slide.buttonLink || '/products');
    setIsActive(slide.isActive !== false);
  };

  const handleSelectTab = (idx) => {
    setSelectedSlideIndex(idx);
    setDesktopUploadMsg({ text: '', type: '' });
    setMobileUploadMsg({ text: '', type: '' });
    if (slides[idx]) {
      populateForm(slides[idx]);
    }
  };

  // Upload handler for desktop photo or video
  const handleFileUpload = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setUploading(true);
    setFeedback({ text: '', type: '' });
    setDesktopUploadMsg({ text: '', type: '' });

    try {
      const fileToUpload = rawFile.type?.startsWith('image/')
        ? await compressImageForUpload(rawFile, { maxWidth: 1800, quality: 0.85 })
        : rawFile;
      const res = await api.uploadFile(fileToUpload, { purpose: 'hero_banner' });
      if (res?.success && res?.url) {
        setMediaUrl(res.url);
        if (res.mediaType) {
          setMediaType(res.mediaType);
        }
        const okMsg = `Desktop ${res.mediaType === 'video' ? 'Video' : 'Banner'} uploaded! Click Save Slide #${selectedSlideIndex + 1} to publish.`;
        setDesktopUploadMsg({ text: okMsg, type: 'success' });
        setFeedback({ text: okMsg, type: 'success' });
      } else {
        const errMsg = res?.message || 'Desktop banner upload failed. Please try a JPG, PNG, or WebP under 5 MB.';
        setDesktopUploadMsg({ text: errMsg, type: 'error' });
        setFeedback({ text: errMsg, type: 'error' });
      }
    } catch (err) {
      const errMsg = err?.message || 'Error uploading desktop banner to server.';
      setDesktopUploadMsg({ text: errMsg, type: 'error' });
      setFeedback({ text: errMsg, type: 'error' });
    } finally {
      setUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  // Upload handler for separate mobile banner
  const handleMobileFileUpload = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setUploadingMobile(true);
    setFeedback({ text: '', type: '' });
    setMobileUploadMsg({ text: '', type: '' });

    try {
      const fileToUpload = rawFile.type?.startsWith('image/')
        ? await compressImageForUpload(rawFile, { maxWidth: 1200, quality: 0.85 })
        : rawFile;
      const res = await api.uploadFile(fileToUpload, { purpose: 'hero_banner' });
      if (res?.success && res?.url) {
        setMobileMediaUrl(res.url);
        setMobileMediaType(res.mediaType || (rawFile.type?.startsWith('video/') ? 'video' : 'image'));
        const okMsg = `Mobile ${res.mediaType === 'video' ? 'Video' : 'Banner'} uploaded! Click Save Slide #${selectedSlideIndex + 1} to publish.`;
        setMobileUploadMsg({ text: okMsg, type: 'success' });
        setFeedback({ text: okMsg, type: 'success' });
      } else {
        const errMsg = res?.message || 'Mobile banner upload failed. Please try a JPG, PNG, or WebP under 5 MB.';
        setMobileUploadMsg({ text: errMsg, type: 'error' });
        setFeedback({ text: errMsg, type: 'error' });
      }
    } catch (err) {
      const errMsg = err?.message || 'Error uploading mobile banner to server.';
      setMobileUploadMsg({ text: errMsg, type: 'error' });
      setFeedback({ text: errMsg, type: 'error' });
    } finally {
      setUploadingMobile(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSaveSlide = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ text: '', type: '' });

    const currentSlideNumber = selectedSlideIndex + 1;
    const payload = {
      slideNumber: currentSlideNumber,
      mediaType,
      mediaUrl,
      mobileMediaType,
      mobileMediaUrl,
      mobileImageAlt,
      mobileHotspot,
      mobileLayout,
      desktopLayout,
      subheading,
      heading,
      description,
      buttonText,
      buttonLink,
      isActive
    };

    try {
      const res = await api.updateHeroSlide(currentSlideNumber, payload);
      if (res.success) {
        setFeedback({
          text: `Hero Slide #${currentSlideNumber} saved and published successfully!`,
          type: 'success'
        });
        // Update local state
        const updatedSlides = [...slides];
        updatedSlides[selectedSlideIndex] = res.slide || payload;
        setSlides(updatedSlides);
      } else {
        setFeedback({ text: res.message || 'Failed to update slide', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Network error saving slide', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteSlide = async () => {
    const currentSlideNumber = selectedSlideIndex + 1;
    setDeletingSlide(true);
    try {
      const res = await api.deleteHeroSlide(currentSlideNumber);
      if (res?.success) {
        setFeedback({ text: `Hero Slide #${currentSlideNumber} deleted successfully!`, type: 'success' });
        setSlides((prev) => prev.filter((s) => Number(s.slideNumber) !== currentSlideNumber));
        setMediaUrl('');
        setMobileMediaUrl('');
        setMobileMediaType('');
        setSubheading('');
        setHeading('');
        setDescription('');
        setButtonText('Shop Natural Products');
        setButtonLink('/products');
        setIsActive(false);
        setDeleteSlideConfirm(false);
      } else {
        setFeedback({ text: res?.message || 'Failed to delete hero slide.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error deleting hero slide.', type: 'error' });
    } finally {
      setDeletingSlide(false);
    }
  };

  if (!canViewHero) {
    return <ModuleAccessDenied moduleTitle="Full-Width Hero Slider Manager" />;
  }

  return (
    <>
      <AdminHeader
        title="Full-Width Hero Slider Manager (4 Slides)"
        subtitle="Manage full-width background video or photo slides with automatic 5-second rotation and luxury typography"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Feedback Alert */}
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* Mode Selector Tabs (Hero Slides vs Section Headings) */}
        <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-agri-cream-dark shadow-xs">
          <button
            type="button"
            onClick={() => setActiveModeTab('hero')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeModeTab === 'hero'
                ? 'bg-[#01422e] text-white shadow-md'
                : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-agri-gold" />
            <span>Hero Slider (4 Slides)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModeTab('section_headings')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeModeTab === 'section_headings'
                ? 'bg-[#01422e] text-white shadow-md'
                : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Homepage Section Headings &amp; Lines</span>
          </button>
        </div>

        {activeModeTab === 'hero' ? (
          <>
            {/* 4 Slide Selector Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[1, 2, 3, 4].map((num, idx) => {
            const isSelected = selectedSlideIndex === idx;
            return (
              <button
                key={num}
                onClick={() => handleSelectTab(idx)}
                className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-agri-gold text-[#01422e] shadow-md scale-102'
                    : 'bg-white text-gray-700 hover:bg-agri-cream/40 border border-agri-cream-dark'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Slide #{num}</span>
                {slides[idx]?.mediaType && (
                  <span className="text-[10px] uppercase opacity-75 font-mono">
                    ({slides[idx].mediaType})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Slide Editor Form & Live Preview Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Edit Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="font-serif font-bold text-lg text-[#01422e]">
                  Edit Slide #{selectedSlideIndex + 1}
                </h3>
                <p className="text-xs text-gray-500">
                  Update media background (video or photo), headings, and action button
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                Auto-Slide: 5 Sec
              </span>
            </div>

            <form onSubmit={handleSaveSlide} className="space-y-5 text-xs">
              
              {/* Media Type Switch (Photo or Video) */}
              <div>
                <label className="block font-bold text-gray-700 mb-2">Background Media Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMediaType('image')}
                    className={`py-2.5 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                      mediaType === 'image'
                        ? 'border-agri-gold bg-amber-50 text-[#01422e]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <ImageIcon className="w-4 h-4 text-agri-gold-dark" />
                    <span>Photo / Image</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMediaType('video')}
                    className={`py-2.5 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                      mediaType === 'video'
                        ? 'border-agri-gold bg-amber-50 text-[#01422e]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Video className="w-4 h-4 text-agri-gold-dark" />
                    <span>Video (MP4 / WebM)</span>
                  </button>
                </div>
              </div>

              {/* Upload Media File or Direct URL — Strictly 2 Sections: Desktop & Mobile */}
              <div className="space-y-4">
                <div className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block font-bold text-[#01422e] text-xs">
                      1. Hero Banner for Desktop ({mediaType === 'video' ? 'MP4 / WebM' : 'Image'})
                    </label>
                    {mediaUrl && (
                      <button
                        type="button"
                        onClick={() => setMediaUrl('')}
                        className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove Desktop Banner
                      </button>
                    )}
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <label
                      htmlFor="hero-desktop-upload-input"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-agri-cream/30 hover:bg-agri-cream/60 border border-dashed border-agri-cream-dark rounded-xl font-bold text-[#01422e] cursor-pointer transition"
                    >
                      <Upload className="w-4 h-4 text-agri-gold-dark" />
                      <span>{uploading ? 'Uploading to Server...' : `Upload Desktop ${mediaType === 'video' ? 'Video' : 'Banner'}`}</span>
                    </label>
                    <input
                      id="hero-desktop-upload-input"
                      type="file"
                      accept={mediaType === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp,image/avif,image/*'}
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </div>

                  {desktopUploadMsg.text && (
                    <div
                      className={`px-3 py-2 rounded-lg text-[11px] font-semibold border ${
                        desktopUploadMsg.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {desktopUploadMsg.text}
                    </div>
                  )}

                  <p className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded-lg px-3 py-1.5 font-medium">
                    <strong>Desktop Banner Size:</strong>{' '}
                    {selectedSlideIndex === 0
                      ? 'Recommended 1600 × 384 px (exact aspect ratio, autoplay, muted loop, no cropping or dark overlay). MP4 / WebM up to 60 MB or JPG / PNG / WebP up to 5 MB.'
                      : mediaType === 'video'
                      ? 'Less than 1600 × 450 px (recommended 1600 × 380 px wide), MP4 / WebM, max 60 MB.'
                      : 'Less than 1600 × 450 px (recommended 1600 × 380 px wide landscape), JPG / PNG / WebP, max 5 MB.'}
                  </p>

                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder={mediaType === 'video' ? 'Upload a desktop video or paste URL' : 'Upload a desktop image or paste URL'}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold"
                  />

                  {/* Desktop Slide 1 — Video Left-Zone Text & Button Layout Controls */}
                  {selectedSlideIndex === 0 && (
                    <div className="mt-3 p-3.5 rounded-xl border border-[#01422e]/20 bg-white space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#01422e]">
                          Desktop Slide 1 — Left-Side Text &amp; Button Placement (1600 × 384)
                        </span>
                        <span className="text-[10px] text-gray-500">
                          Stationary overlay over left empty space • Max width {desktopLayout.maxWidthPct}%
                        </span>
                      </div>

                      {/* Visibility Toggles */}
                      <div className="flex flex-wrap gap-3 pt-1">
                        {[
                          { key: 'showBadge', label: 'Show Badge' },
                          { key: 'showHeading', label: 'Show Heading (H1)' },
                          { key: 'showDescription', label: 'Show Description' },
                          { key: 'showButton', label: 'Show Button' },
                        ].map((item) => (
                          <label key={item.key} className="inline-flex items-center gap-1.5 font-semibold text-gray-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={desktopLayout[item.key] !== false}
                              onChange={(e) =>
                                setDesktopLayout((p) => ({ ...p, [item.key]: e.target.checked }))
                              }
                              className="w-3.5 h-3.5 accent-[#01422e]"
                            />
                            <span>{item.label}</span>
                          </label>
                        ))}
                      </div>

                      {/* Left / Top % Coordinates */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Badge Left (%)', key: 'badgeLeft' },
                          { label: 'Badge Top (%)', key: 'badgeTop' },
                          { label: 'Heading Left (%)', key: 'headingLeft' },
                          { label: 'Heading Top (%)', key: 'headingTop' },
                          { label: 'Desc Left (%)', key: 'descriptionLeft' },
                          { label: 'Desc Top (%)', key: 'descriptionTop' },
                          { label: 'Button Left (%)', key: 'buttonLeft' },
                          { label: 'Button Top (%)', key: 'buttonTop' },
                        ].map((field) => (
                          <div key={field.key}>
                            <label className="block text-[10px] font-bold text-gray-600 mb-0.5">{field.label}</label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="100"
                              value={desktopLayout[field.key]}
                              onChange={(e) =>
                                setDesktopLayout((p) => ({ ...p, [field.key]: Number(e.target.value) }))
                              }
                              className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                            />
                          </div>
                        ))}
                      </div>

                      {/* Max Width, Colours & Button Dimensions */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-gray-100">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Max Text Width (%)</label>
                          <input
                            type="number"
                            min="10"
                            max="60"
                            value={desktopLayout.maxWidthPct}
                            onChange={(e) =>
                              setDesktopLayout((p) => ({ ...p, maxWidthPct: Number(e.target.value) }))
                            }
                            className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Text Colour</label>
                          <input
                            type="color"
                            value={desktopLayout.textColor || '#01422E'}
                            onChange={(e) => setDesktopLayout((p) => ({ ...p, textColor: e.target.value }))}
                            className="w-full h-7 rounded-lg border border-gray-300 cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Button BG</label>
                          <input
                            type="color"
                            value={desktopLayout.buttonBgColor || '#01422E'}
                            onChange={(e) => setDesktopLayout((p) => ({ ...p, buttonBgColor: e.target.value }))}
                            className="w-full h-7 rounded-lg border border-gray-300 cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Button Text</label>
                          <input
                            type="color"
                            value={desktopLayout.buttonTextColor || '#FFFFFF'}
                            onChange={(e) => setDesktopLayout((p) => ({ ...p, buttonTextColor: e.target.value }))}
                            className="w-full h-7 rounded-lg border border-gray-300 cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Btn Width (px)</label>
                          <input
                            type="number"
                            min="80"
                            max="320"
                            value={desktopLayout.buttonWidth}
                            onChange={(e) => setDesktopLayout((p) => ({ ...p, buttonWidth: Number(e.target.value) }))}
                            className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Btn Height (px)</label>
                          <input
                            type="number"
                            min="28"
                            max="72"
                            value={desktopLayout.buttonHeight}
                            onChange={(e) => setDesktopLayout((p) => ({ ...p, buttonHeight: Number(e.target.value) }))}
                            className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Btn Radius (px)</label>
                          <input
                            type="number"
                            min="0"
                            max="40"
                            value={desktopLayout.buttonRadius}
                            onChange={(e) => setDesktopLayout((p) => ({ ...p, buttonRadius: Number(e.target.value) }))}
                            className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Hero Banner for Mobile */}
                <div className="p-4 rounded-2xl border border-[#dfcbba] bg-[#fcfbf9] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block font-bold text-[#01422e] text-xs">
                      2. Hero Banner for Mobile (Image / Video)
                    </label>
                    {mobileMediaUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMediaUrl('');
                          setMobileMediaType('');
                        }}
                        className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove Mobile Banner
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <label
                      htmlFor="hero-mobile-upload-input"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#f5efe6]/70 hover:bg-[#f5efe6] border border-dashed border-[#d8cbb8] rounded-xl font-bold text-[#01422e] cursor-pointer transition"
                    >
                      <Upload className="w-4 h-4 text-agri-gold-dark" />
                      <span>{uploadingMobile ? 'Uploading Mobile Banner...' : 'Upload Mobile Banner'}</span>
                    </label>
                    <input
                      id="hero-mobile-upload-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/*,video/mp4,video/webm"
                      onChange={handleMobileFileUpload}
                      disabled={uploadingMobile}
                      className="sr-only"
                    />
                  </div>

                  {mobileUploadMsg.text && (
                    <div
                      className={`px-3 py-2 rounded-lg text-[11px] font-semibold border ${
                        mobileUploadMsg.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {mobileUploadMsg.text}
                    </div>
                  )}

                  <p className="text-[11px] text-emerald-900 bg-emerald-50/70 border border-emerald-200/80 rounded-lg px-3 py-1.5 font-medium">
                    <strong>Mobile Banner Size:</strong> Recommended <strong>800 × 480 px (5:3)</strong>. Supports image or video (MP4/WebM), independent from Desktop banner. Empty fields are automatically hidden on mobile.
                  </p>

                  <input
                    type="text"
                    value={mobileMediaUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMobileMediaUrl(val);
                      if (val.trim()) {
                        setMobileMediaType(/\.(mp4|webm|mov)(\?|$)/i.test(val) ? 'video' : 'image');
                      } else {
                        setMobileMediaType('');
                      }
                    }}
                    placeholder="Upload a mobile image/video or paste URL"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold"
                  />

                  {/* Independent Mobile Content, Styling, Positioning & Preview (ALL Slides 1–4) */}
                  <div className="mt-3 p-3.5 rounded-2xl bg-white border border-[#01422e]/20 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#01422e]">
                        Mobile Slide #{selectedSlideIndex + 1} — Independent Text, Button &amp; Layout
                      </span>
                      <div className="flex flex-wrap gap-3">
                        {[
                          { key: 'showHeading', label: 'Show Heading' },
                          { key: 'showDescription', label: 'Show Description' },
                          { key: 'showButton', label: 'Show Button' },
                        ].map((t) => (
                          <label key={t.key} className="inline-flex items-center gap-1.5 font-semibold text-gray-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={mobileLayout[t.key] !== false}
                              onChange={(e) => setMobileLayout((p) => ({ ...p, [t.key]: e.target.checked }))}
                              className="w-3.5 h-3.5 accent-[#01422e]"
                            />
                            <span>{t.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Text & CTA Fields */}
                    <div className="grid grid-cols-1 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Mobile Heading</label>
                        <input
                          type="text"
                          value={mobileLayout.heading}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, heading: e.target.value }))}
                          placeholder="Leave blank to hide heading on mobile"
                          className="w-full px-3 py-2 rounded-lg border border-gray-300 font-serif font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Mobile Description</label>
                        <textarea
                          rows={2}
                          value={mobileLayout.description}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, description: e.target.value }))}
                          placeholder="Leave blank to hide description on mobile"
                          className="w-full px-3 py-2 rounded-lg border border-gray-300"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">Mobile Button Text</label>
                          <input
                            type="text"
                            value={mobileLayout.buttonText}
                            onChange={(e) => setMobileLayout((p) => ({ ...p, buttonText: e.target.value }))}
                            placeholder="Leave blank to hide button on mobile"
                            className="w-full px-3 py-2 rounded-lg border border-gray-300"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">Mobile Button URL</label>
                          <input
                            type="text"
                            value={mobileLayout.buttonLink}
                            onChange={(e) => setMobileLayout((p) => ({ ...p, buttonLink: e.target.value }))}
                            placeholder="e.g. /products"
                            className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Mobile Image ALT Text (SEO)</label>
                        <input
                          type="text"
                          value={mobileImageAlt}
                          onChange={(e) => setMobileImageAlt(e.target.value)}
                          placeholder="Describe the uploaded mobile banner"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-300"
                        />
                      </div>
                    </div>

                    {/* Typography, Colours & Alignment */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-100">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Heading Size (px)</label>
                        <input
                          type="number"
                          min="10"
                          max="48"
                          value={mobileLayout.headingFontSize}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, headingFontSize: Number(e.target.value) }))}
                          className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Desc Size (px)</label>
                        <input
                          type="number"
                          min="8"
                          max="32"
                          value={mobileLayout.descriptionFontSize}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, descriptionFontSize: Number(e.target.value) }))}
                          className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Button Size (px)</label>
                        <input
                          type="number"
                          min="8"
                          max="28"
                          value={mobileLayout.buttonFontSize}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, buttonFontSize: Number(e.target.value) }))}
                          className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Alignment</label>
                        <select
                          value={mobileLayout.textAlign || 'left'}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, textAlign: e.target.value }))}
                          className="w-full px-2 py-1 rounded-lg border border-gray-300 bg-white text-[11px]"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Text Colour</label>
                        <input
                          type="color"
                          value={mobileLayout.textColor || '#01422E'}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, textColor: e.target.value }))}
                          className="w-full h-7 rounded-lg border border-gray-300 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Button BG</label>
                        <input
                          type="color"
                          value={mobileLayout.buttonBgColor || '#01422E'}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, buttonBgColor: e.target.value }))}
                          className="w-full h-7 rounded-lg border border-gray-300 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Button Text</label>
                        <input
                          type="color"
                          value={mobileLayout.buttonTextColor || '#FFFFFF'}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, buttonTextColor: e.target.value }))}
                          className="w-full h-7 rounded-lg border border-gray-300 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Max Width (%)</label>
                        <input
                          type="number"
                          min="15"
                          max="95"
                          value={mobileLayout.maxWidthPct}
                          onChange={(e) => setMobileLayout((p) => ({ ...p, maxWidthPct: Number(e.target.value) }))}
                          className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                        />
                      </div>
                    </div>

                    {/* Independent Horizontal & Vertical Positioning */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-gray-100">
                      {[
                        ['headingLeft', 'Heading Left (%)'],
                        ['headingTop', 'Heading Top (%)'],
                        ['descriptionLeft', 'Desc Left (%)'],
                        ['descriptionTop', 'Desc Top (%)'],
                        ['buttonLeft', 'Button Left (%)'],
                        ['buttonTop', 'Button Top (%)'],
                      ].map(([key, label]) => (
                        <div key={key}>
                          <label className="block text-[10px] font-bold text-gray-600 mb-0.5">{label}</label>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="100"
                            value={mobileLayout[key]}
                            onChange={(e) => setMobileLayout((p) => ({ ...p, [key]: Number(e.target.value) }))}
                            className="w-full px-2 py-1 rounded-lg border border-gray-300 font-mono text-[11px]"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Live 800×480 (5:3) Mobile Preview for EVERY Slide */}
                    <div className="space-y-1 pt-2 border-t border-gray-100">
                      <p className="text-[10.5px] font-bold text-gray-600">
                        Live Mobile Preview — Slide #{selectedSlideIndex + 1} (800 × 480 px / 5:3)
                      </p>
                      <div
                        className="relative w-full max-w-[400px] aspect-[5/3] rounded-xl overflow-hidden border border-dashed border-[#01422e]/35 bg-white"
                        style={{ containerType: 'inline-size' }}
                      >
                        {mobileMediaUrl ? (
                          mobileMediaType === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(mobileMediaUrl) ? (
                            <video
                              src={mobileMediaUrl}
                              autoPlay
                              loop
                              muted
                              playsInline
                              className="absolute inset-0 w-full h-full object-contain block"
                            />
                          ) : (
                            <img
                              src={mobileMediaUrl}
                              alt={mobileImageAlt || mobileLayout.heading || 'Mobile Preview'}
                              className="absolute inset-0 w-full h-full object-contain block"
                            />
                          )
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 text-[11px] gap-1">
                            <ImageIcon className="w-6 h-6" strokeWidth={1.5} />
                            <span>Upload 800 × 480 px (5:3) image or video</span>
                          </div>
                        )}

                        {selectedSlideIndex === 0 && mobileHotspot.enabled !== false && (
                          <span
                            aria-hidden="true"
                            className="absolute z-10 border-2 border-dashed border-amber-500 bg-amber-400/20 rounded-md pointer-events-none"
                            style={{
                              left: `${mobileHotspot.left}%`,
                              top: `${mobileHotspot.top}%`,
                              width: `${mobileHotspot.width}%`,
                              height: `${mobileHotspot.height}%`,
                            }}
                          />
                        )}

                        <div className="pointer-events-none absolute inset-0 z-20">
                          {mobileLayout.showHeading !== false && mobileLayout.heading.trim() && (
                            <p
                              className="absolute font-bold leading-[1.16]"
                              style={{
                                left: `${mobileLayout.headingLeft}%`,
                                top: `${mobileLayout.headingTop}%`,
                                maxWidth: `${mobileLayout.maxWidthPct}%`,
                                fontSize: `${((mobileLayout.headingFontSize ?? 22) / 4).toFixed(3)}cqw`,
                                color: mobileLayout.textColor || '#01422E',
                                textAlign: mobileLayout.textAlign || 'left',
                                fontFamily: "'Merriweather', Georgia, serif",
                              }}
                            >
                              {mobileLayout.heading}
                            </p>
                          )}
                          {mobileLayout.showDescription !== false && mobileLayout.description.trim() && (
                            <p
                              className="absolute leading-snug"
                              style={{
                                left: `${mobileLayout.descriptionLeft}%`,
                                top: `${mobileLayout.descriptionTop}%`,
                                maxWidth: `${mobileLayout.maxWidthPct}%`,
                                fontSize: `${((mobileLayout.descriptionFontSize ?? 13) / 4).toFixed(3)}cqw`,
                                color: mobileLayout.textColor || '#01422E',
                                textAlign: mobileLayout.textAlign || 'left',
                                fontFamily: "'Source Sans 3', sans-serif",
                              }}
                            >
                              {mobileLayout.description}
                            </p>
                          )}
                          {mobileLayout.showButton !== false && mobileLayout.buttonText.trim() && (
                            <span
                              className="absolute inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg font-bold shadow whitespace-nowrap"
                              style={{
                                left: `${mobileLayout.buttonLeft}%`,
                                top: `${mobileLayout.buttonTop}%`,
                                fontSize: `${((mobileLayout.buttonFontSize ?? 13) / 4).toFixed(3)}cqw`,
                                backgroundColor: mobileLayout.buttonBgColor || '#01422E',
                                color: mobileLayout.buttonTextColor || '#FFFFFF',
                                fontFamily: "'Source Sans 3', sans-serif",
                              }}
                            >
                              {mobileLayout.buttonText}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mobile Slide 1 Optional Hotspot (for pre-printed Shop Now images) */}
                  {selectedSlideIndex === 0 && (
                    <div className="mt-3 p-3.5 rounded-2xl bg-[#fbf8f4] border border-[#dfcbba] space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#01422e]">
                          Mobile Slide 1 — Optional Transparent Clickable Hotspot
                        </span>
                        <label className="inline-flex items-center gap-1.5 font-bold text-[#01422e] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={mobileHotspot.enabled !== false}
                            onChange={(e) => setMobileHotspot((prev) => ({ ...prev, enabled: e.target.checked }))}
                            className="accent-[#01422e]"
                          />
                          <span>Enable Clickable Area</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-bold text-gray-700 mb-1">Hotspot Destination URL</label>
                          <input
                            type="text"
                            value={mobileHotspot.link || ''}
                            onChange={(e) => setMobileHotspot((prev) => ({ ...prev, link: e.target.value }))}
                            placeholder="/products"
                            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 bg-white font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          ['left', 'Left (%)'],
                          ['top', 'Top (%)'],
                          ['width', 'Width (%)'],
                          ['height', 'Height (%)'],
                        ].map(([field, label]) => (
                          <div key={field}>
                            <label className="block font-bold text-gray-700 mb-1">{label}</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              value={mobileHotspot[field]}
                              onChange={(e) => setMobileHotspot((prev) => ({ ...prev, [field]: Number(e.target.value) }))}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-mono"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Subheading (Badge / Tagline) */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Subheading Tag (Short, uppercase tagline)
                </label>
                <input
                  type="text"
                  value={subheading}
                  onChange={(e) => setSubheading(e.target.value)}
                  placeholder="e.g. 100% PURE BILONA GHEE"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              {/* Main Heading */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Main Heading
                </label>
                <input
                  type="text"
                  value={heading}
                  onChange={(e) => setHeading(e.target.value)}
                  placeholder="Optional heading text overlay"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 font-serif font-bold text-sm focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Description Paragraph
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description text overlay"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold leading-relaxed"
                />
              </div>

              {/* Button Text & Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    placeholder="e.g. Shop Pure Ghee"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Button Destination Page</label>
                  <select
                    value={
                      [...standardPages, ...categoryOptions].some((o) => o.value === buttonLink)
                        ? buttonLink
                        : 'custom'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== 'custom') {
                        setButtonLink(val);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-agri-gold text-xs"
                  >
                    <optgroup label="Direct Website Pages">
                      {standardPages.map((page) => (
                        <option key={page.value} value={page.value}>
                          {page.label}
                        </option>
                      ))}
                    </optgroup>
                    {categoryOptions.length > 0 && (
                      <optgroup label="Store Categories">
                        {categoryOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="custom">Custom External / Internal URL...</option>
                  </select>

                  {(![...standardPages, ...categoryOptions].some((o) => o.value === buttonLink) || buttonLink.startsWith('http')) && (
                    <div className="mt-2">
                      <input
                        type="text"
                        value={buttonLink}
                        onChange={(e) => setButtonLink(e.target.value)}
                        placeholder="Enter custom URL or path (e.g. /offers)"
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:ring-1 focus:ring-agri-gold"
                      />
                    </div>
                  )}
                  <div className="mt-1 text-[10px] text-gray-400 font-mono truncate">
                    Target: <span className="text-agri-green font-semibold">{buttonLink}</span>
                  </div>
                </div>
              </div>

              {/* Submit & Delete Buttons */}
              {(canEditHero || canDeleteHero) && (
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                  {canDeleteHero ? (
                    <button
                      type="button"
                      onClick={() => setDeleteSlideConfirm(true)}
                      disabled={saving || uploading || deletingSlide || uploadingMobile}
                      className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold rounded-2xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Slide #{selectedSlideIndex + 1}</span>
                    </button>
                  ) : <span />}

                  {canEditHero && (
                    <button
                      type="submit"
                      disabled={saving || uploading || uploadingMobile}
                      className="px-7 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold rounded-2xl shadow-md hover:shadow-lg transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? 'Publishing Slide...' : `Save Slide #${selectedSlideIndex + 1}`}</span>
                    </button>
                  )}
                </div>
              )}

            </form>
          </div>

          {/* Right: Live Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
              <Eye className="w-4 h-4 text-agri-gold-dark" />
              <span>Real-Time Slide #{selectedSlideIndex + 1} Preview</span>
            </div>

            {selectedSlideIndex === 0 ? (
              <div
                className="relative w-full aspect-[1600/384] rounded-2xl overflow-hidden bg-white shadow-xl border border-agri-cream-dark"
                style={{ containerType: 'inline-size' }}
              >
                {mediaUrl ? (
                  mediaType === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(mediaUrl) ? (
                    <video
                      src={mediaUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="absolute inset-0 w-full h-full object-contain object-center block"
                    />
                  ) : (
                    <img
                      src={mediaUrl}
                      alt={heading || 'Desktop Slide 1 Preview'}
                      className="absolute inset-0 w-full h-full object-contain object-center block"
                    />
                  )
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-[11px]">
                    Upload 1600 × 384 px video or image
                  </div>
                )}

                {/* Proportional Left-Zone Overlay Preview (zero dark shield, exact cqw coordinates) */}
                <div className="pointer-events-none absolute inset-0 z-10">
                  {desktopLayout.showBadge !== false && subheading && (
                    <p
                      className="absolute text-left font-semibold uppercase tracking-[0.14em] truncate"
                      style={{
                        left: `${desktopLayout.badgeLeft}%`,
                        top: `${desktopLayout.badgeTop}%`,
                        maxWidth: `${desktopLayout.maxWidthPct}%`,
                        fontSize: '0.8125cqw',
                        lineHeight: 1.2,
                        color: desktopLayout.textColor || '#01422E',
                        fontFamily: "'Source Sans 3', sans-serif",
                      }}
                    >
                      {subheading}
                    </p>
                  )}
                  {desktopLayout.showHeading !== false && heading && (
                    <div
                      className="absolute text-left font-serif font-bold line-clamp-2"
                      style={{
                        left: `${desktopLayout.headingLeft}%`,
                        top: `${desktopLayout.headingTop}%`,
                        maxWidth: `${desktopLayout.maxWidthPct}%`,
                        fontSize: '2.5cqw',
                        lineHeight: 1.15,
                        color: desktopLayout.textColor || '#01422E',
                      }}
                    >
                      {heading}
                    </div>
                  )}
                  {desktopLayout.showDescription !== false && description && (
                    <p
                      className="absolute text-left line-clamp-2"
                      style={{
                        left: `${desktopLayout.descriptionLeft}%`,
                        top: `${desktopLayout.descriptionTop}%`,
                        maxWidth: `${desktopLayout.maxWidthPct}%`,
                        fontSize: '1cqw',
                        lineHeight: 1.35,
                        color: desktopLayout.textColor || '#01422E',
                        fontFamily: "'Source Sans 3', sans-serif",
                      }}
                    >
                      {description}
                    </p>
                  )}
                  {desktopLayout.showButton !== false && buttonText && (
                    <span
                      className="absolute inline-flex items-center justify-center font-semibold shadow-sm whitespace-nowrap"
                      style={{
                        left: `${desktopLayout.buttonLeft}%`,
                        top: `${desktopLayout.buttonTop}%`,
                        width: `${((desktopLayout.buttonWidth ?? 150) / 16).toFixed(3)}cqw`,
                        height: `${((desktopLayout.buttonHeight ?? 44) / 16).toFixed(3)}cqw`,
                        borderRadius: `${((desktopLayout.buttonRadius ?? 10) / 16).toFixed(3)}cqw`,
                        fontSize: '1cqw',
                        backgroundColor: desktopLayout.buttonBgColor || '#01422E',
                        color: desktopLayout.buttonTextColor || '#FFFFFF',
                        fontFamily: "'Source Sans 3', sans-serif",
                      }}
                    >
                      {buttonText}
                    </span>
                  )}
                </div>

                {/* Slide Counter Badge */}
                <div className="absolute bottom-2 right-2 bg-black/50 px-2 py-0.5 rounded-full text-[9px] text-white/90 font-mono z-20">
                  Desktop 1600×384 • Slide 1 of 4
                </div>
              </div>
            ) : (
            <div className="relative w-full h-[380px] rounded-3xl overflow-hidden bg-transparent shadow-xl border border-agri-cream-dark">
              {mediaUrl ? (
                mediaType === 'video' ? (
                  <video
                    src={mediaUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">
                  No Media Selected
                </div>
              )}

              {/* Transparent overlay (no dark shield over uploaded posters) */}

              {/* Content Preview Overlay */}
              <div className="absolute inset-0 p-6 flex flex-col justify-center text-white space-y-3">
                {subheading && (
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-agri-gold text-[#01422e]">
                      {subheading}
                    </span>
                  </div>
                )}
                {heading && (
                  <h4 className="font-serif text-xl sm:text-2xl font-bold leading-tight drop-shadow">
                    {heading}
                  </h4>
                )}
                {description && (
                  <p className="text-xs text-white/90 line-clamp-3 leading-relaxed drop-shadow-sm font-light">
                    {description}
                  </p>
                )}
                {buttonText && (
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-agri-gold text-[#01422e] font-bold text-xs rounded-full shadow">
                      <span>{buttonText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                )}
              </div>

              {/* Slide Counter Badge */}
              <div className="absolute bottom-3 right-3 bg-black/60 px-2.5 py-1 rounded-full text-[10px] text-white/80 font-mono">
                Slide {selectedSlideIndex + 1} of 4
              </div>
            </div>
            )}

            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Automatic 5-Second Carousel</span>
              </p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                On the main website, all 4 slides will smoothly rotate every 5 seconds. Visitors can also navigate back and forth using the sleek navigation arrows and bottom progress dots.
              </p>
            </div>

          </div>

        </div>
        </>
        ) : (
          /* SECTION HEADINGS & LINES EDITOR TAB */
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-4">
              <div>
                <h3 className="font-serif font-bold text-xl text-[#01422e]">
                  Homepage Section Headings, Tags &amp; Subtitles
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Customize the headings and description lines displayed above each product showcase section on the customer homepage. Leave any Tag / Title / Subtitle empty to hide that badge or line completely on the storefront.
                </p>
              </div>

              {canEditHero && (
                <button
                  type="button"
                  onClick={handleSaveHeadings}
                  disabled={savingHeadings}
                  className="px-6 py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingHeadings ? 'Saving Headings...' : 'Save Section Headings'}</span>
                </button>
              )}
            </div>

            {/* Section: Homepage Introduction (Below Hero) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.homeIntroTitle || 'Explore the Goodness of Agrivedam'} (Below Hero)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Pill Line</label>
                  <input
                    type="text"
                    value={headings.homeIntroTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, homeIntroTag: e.target.value }))}
                    placeholder="e.g. Welcome to Agrivedam"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Introduction Heading</label>
                  <input
                    type="text"
                    value={headings.homeIntroTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, homeIntroTitle: e.target.value }))}
                    placeholder="e.g. Explore the Goodness of Agrivedam"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Introduction Subtitle (1-2 lines)</label>
                <input
                  type="text"
                  value={headings.homeIntroSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, homeIntroSubtitle: e.target.value }))}
                  placeholder="e.g. Pure Gir cow Bilona Ghee, freshly stone-milled flours..."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                />
              </div>
            </div>

            {/* Section 0: Heritage Categories */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.categoriesTitle || 'Shop by Category'}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.categoriesTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, categoriesTag: e.target.value }))}
                    placeholder="e.g. Organic Staples"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.categoriesTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, categoriesTitle: e.target.value }))}
                    placeholder="e.g. Shop by Category"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.categoriesSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, categoriesSubtitle: e.target.value }))}
                  placeholder="e.g. Explore our range of pure & organic essentials"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section 1: Featured Products */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section 1: {headings.bestsellersTitle || 'Featured Products'}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.bestsellersTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, bestsellersTag: e.target.value }))}
                    placeholder="e.g. Farm-Fresh Essentials"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.bestsellersTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, bestsellersTitle: e.target.value }))}
                    placeholder="e.g. Featured Products"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.bestsellersSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, bestsellersSubtitle: e.target.value }))}
                  placeholder="e.g. Hand-picked customer favorites, freshly packed and delivered direct from pure Vedic farms"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section: Best Selling Products (After USP Trust Bar) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.bestSellingTitle || 'Best Selling Products'} (After USP Bar)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.bestSellingTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, bestSellingTag: e.target.value }))}
                    placeholder="e.g. Top Rated by Families"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.bestSellingTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, bestSellingTitle: e.target.value }))}
                    placeholder="e.g. Best Selling Products"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.bestSellingSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, bestSellingSubtitle: e.target.value }))}
                  placeholder="e.g. Our highest-reordered traditional essentials loved for authentic taste and purity."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section: USP / Trust Highlights Bar (4 Items) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  USP / Trust Highlights Bar (4 Badges)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2.5">
                  <label className="block text-[11px] font-bold text-[#01422e] uppercase">Trust Item 1 Heading &amp; Subheading</label>
                  <input
                    type="text"
                    value={headings.usp1Title}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp1Title: e.target.value }))}
                    placeholder="e.g. 100% Traditional Purity"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={headings.usp1Subtitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp1Subtitle: e.target.value }))}
                    placeholder="e.g. Lab certified & zero chemicals"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2.5">
                  <label className="block text-[11px] font-bold text-[#01422e] uppercase">Trust Item 2 Heading &amp; Subheading</label>
                  <input
                    type="text"
                    value={headings.usp2Title}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp2Title: e.target.value }))}
                    placeholder="e.g. Express Delivery"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={headings.usp2Subtitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp2Subtitle: e.target.value }))}
                    placeholder="e.g. Safe tamper-proof packing"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2.5">
                  <label className="block text-[11px] font-bold text-[#01422e] uppercase">Trust Item 3 Heading &amp; Subheading</label>
                  <input
                    type="text"
                    value={headings.usp3Title}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp3Title: e.target.value }))}
                    placeholder="e.g. Traditional Methods"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={headings.usp3Subtitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp3Subtitle: e.target.value }))}
                    placeholder="e.g. Bilona Ghee & Stone Chakki"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2.5">
                  <label className="block text-[11px] font-bold text-[#01422e] uppercase">Trust Item 4 Heading &amp; Subheading</label>
                  <input
                    type="text"
                    value={headings.usp4Title}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp4Title: e.target.value }))}
                    placeholder="e.g. Easy Returns"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={headings.usp4Subtitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, usp4Subtitle: e.target.value }))}
                    placeholder="e.g. Hassle-free replacement"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Loved by Families Across India (Customer Video Reviews) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section 2: {headings.videoReviewsTitle || 'Loved by Families Across India'} (Video Reviews)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.videoReviewsTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, videoReviewsTag: e.target.value }))}
                    placeholder="e.g. Real Video Reviews &amp; Unboxing Reels"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.videoReviewsTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, videoReviewsTitle: e.target.value }))}
                    placeholder="e.g. Loved by Families Across India"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.videoReviewsSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, videoReviewsSubtitle: e.target.value }))}
                  placeholder="e.g. Watch genuine customer experiences, kitchen recipes &amp; authentic feedback on our farm-pure staples."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section 3: New Harvest & New Arrivals */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section 3: {headings.newArrivalsTitle === 'New Arrivals Fresh Harvest' ? 'New Arrival' : (headings.newArrivalsTitle || 'New Arrival (Hidden Heading)')}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.newArrivalsTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, newArrivalsTag: e.target.value }))}
                    placeholder="e.g. Fresh Harvest Batch (leave empty to hide)"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.newArrivalsTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, newArrivalsTitle: e.target.value }))}
                    placeholder="e.g. New Arrival (leave empty to hide)"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.newArrivalsSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, newArrivalsSubtitle: e.target.value }))}
                  placeholder="e.g. Newly added organic essentials from our trusted farms (leave empty to hide)"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section: Trending Products (Below New Arrival) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.trendingTitle || 'Trending Products'} (Below {headings.newArrivalsTitle === 'New Arrivals Fresh Harvest' ? 'New Arrival' : (headings.newArrivalsTitle || 'New Arrival')})
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.trendingTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, trendingTag: e.target.value }))}
                    placeholder="e.g. Trending Now (leave empty to hide)"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.trendingTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, trendingTitle: e.target.value }))}
                    placeholder="e.g. Trending Products (leave empty to hide)"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.trendingSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, trendingSubtitle: e.target.value }))}
                  placeholder="e.g. Popular organic staples currently trending across customer kitchens (leave empty to hide)"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section: High Demand Products (Below Trending Products) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.highDemandTitle || 'High Demand Products'} (Below {headings.trendingTitle || 'Trending Products'})
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.highDemandTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, highDemandTag: e.target.value }))}
                    placeholder="e.g. Most Requested Batch"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.highDemandTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, highDemandTitle: e.target.value }))}
                    placeholder="e.g. High Demand Products"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.highDemandSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, highDemandSubtitle: e.target.value }))}
                  placeholder="e.g. Fast-moving organic staples loved and frequently restocked for Indian kitchens."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section: Discounts & Vedic Combo Offers */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.comboOffersTitle || 'Discounts & Vedic Combo Offers'}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.comboOffersTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, comboOffersTag: e.target.value }))}
                    placeholder="e.g. Seasonal Savings &amp; Bundles"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.comboOffersTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, comboOffersTitle: e.target.value }))}
                    placeholder="e.g. Discounts &amp; Vedic Combo Offers"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.comboOffersSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, comboOffersSubtitle: e.target.value }))}
                  placeholder="e.g. Handcrafted pure farm hampers, value family packs, and limited-harvest pantry discounts."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section 4: Curated Selection ("Only For You") */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section 4: {headings.onlyForYouTitle || 'Only For You'}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.onlyForYouTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, onlyForYouTag: e.target.value }))}
                    placeholder="e.g. Curated Selection"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.onlyForYouTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, onlyForYouTitle: e.target.value }))}
                    placeholder="e.g. Only For You"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.onlyForYouSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, onlyForYouSubtitle: e.target.value }))}
                  placeholder="e.g. Hand-selected standout pure staples — special curated picks from our organic farms."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section: Know Your Farms & Vedic Roots (Homepage Banner) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-green-700" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section: {headings.knowYourFarmsTitle || 'Know Your Farms & Vedic Roots'} (Homepage)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.knowYourFarmsTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, knowYourFarmsTag: e.target.value }))}
                    placeholder="e.g. Pure Soil &amp; Native Wisdom"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.knowYourFarmsTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, knowYourFarmsTitle: e.target.value }))}
                    placeholder="e.g. Know Your Farms &amp; Vedic Roots"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <textarea
                  rows={2}
                  value={headings.knowYourFarmsSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, knowYourFarmsSubtitle: e.target.value }))}
                  placeholder="e.g. Step inside our Gaushalas and traditional milling grounds..."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Section 5: Patron Blessings & Customer Reviews */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Section 5: {headings.customerReviewsTitle || 'What Families Say About Agrivedam'} (Reviews)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tag / Badge Line</label>
                  <input
                    type="text"
                    value={headings.customerReviewsTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, customerReviewsTag: e.target.value }))}
                    placeholder="e.g. Patron Blessings &amp; Experiences"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Section Title</label>
                  <input
                    type="text"
                    value={headings.customerReviewsTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, customerReviewsTitle: e.target.value }))}
                    placeholder="e.g. What Families Say About Agrivedam"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Description Line</label>
                <input
                  type="text"
                  value={headings.customerReviewsSubtitle}
                  onChange={(e) => setHeadings(prev => ({ ...prev, customerReviewsSubtitle: e.target.value }))}
                  placeholder="e.g. Genuine words of trust from households relishing pure wooden-churned A2 Bilona Ghee, stone-ground flours, and indigenous spices."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Storefront Inner Pages (Products & Categories Banners) */}
            <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                <h4 className="text-sm font-bold text-[#01422e] uppercase tracking-wide">
                  Inner Store Pages: All Products &amp; All Categories Page Headings
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Products Page Badge Tag</label>
                  <input
                    type="text"
                    value={headings.productsPageTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, productsPageTag: e.target.value }))}
                    placeholder="e.g. All Natural Certified"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Products Page Main Heading</label>
                  <input
                    type="text"
                    value={headings.productsPageTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, productsPageTitle: e.target.value }))}
                    placeholder="e.g. Our Pure Ayurvedic Pantry"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Categories Page Badge Tag</label>
                  <input
                    type="text"
                    value={headings.categoriesPageTag}
                    onChange={(e) => setHeadings(prev => ({ ...prev, categoriesPageTag: e.target.value }))}
                    placeholder="e.g. Organic Heritage Categories"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Categories Page Main Heading</label>
                  <input
                    type="text"
                    value={headings.categoriesPageTitle}
                    onChange={(e) => setHeadings(prev => ({ ...prev, categoriesPageTitle: e.target.value }))}
                    placeholder="e.g. All Product Categories"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Save Button */}
            {canEditHero && (
              <div className="flex justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleSaveHeadings}
                  disabled={savingHeadings}
                  className="px-8 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingHeadings ? 'Saving Headings...' : 'Save Section Headings'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        <ConfirmModal
          isOpen={deleteSlideConfirm}
          title={`Delete Hero Slide #${selectedSlideIndex + 1}`}
          message={`Are you sure you want to delete Hero Slide #${selectedSlideIndex + 1} from the homepage slider?`}
          confirmText="Delete Slide"
          cancelText="Cancel"
          loading={deletingSlide}
          onConfirm={confirmDeleteSlide}
          onCancel={() => setDeleteSlideConfirm(false)}
        />
      </main>
    </>
  );
}
