"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ProductMediaTab from './admin/product/ProductMediaTab';
import ProductSeoTab from './admin/product/ProductSeoTab';
import ProductReviewsTab from './admin/product/ProductReviewsTab';
import ProductCertificatesTab from './admin/product/ProductCertificatesTab';
import ProductPreviewModal from './admin/product/ProductPreviewModal';
import ProductActivityModal from './admin/product/ProductActivityModal';
import {
  X,
  Upload,
  Plus,
  Trash2,
  Percent,
  Sparkles,
  Tag,
  CheckCircle2,
  Package,
  Layers,
  Leaf,
  Scale,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  FileText,
  DollarSign,
  Sliders,
  Boxes,
  Calendar,
  Truck,
  ShieldCheck,
  Barcode,
  Award,
  Info,
  Image as ImageIcon,
  Globe,
  Star,
  Eye,
  History,
  Save
} from 'lucide-react';

const DISCOUNT_PRESETS = [0, 10, 14, 15, 20, 25, 30, 40, 50];

const BADGE_PRESETS = [
  'SALE',
  'MEGA SALE',
  'BESTSELLER',
  'ORGANIC PURITY',
  'LIMITED HARVEST',
  'FLAT 20% OFF',
  '100% ORGANIC'
];

const QUANTITY_UNITS = [
  'Gram (g)',
  'Kilogram (kg)',
  'Milligram (mg)',
  'Litre (L)',
  'Millilitre (ml)',
  'Piece (pc)',
  'Pack',
  'Pouch',
  'Bottle',
  'Jar',
  'Box',
  'Set',
  'Combo',
  'Dozen',
  'Sachet',
  'Tablet',
  'Capsule'
];

const PRODUCT_FORMS = [
  'Solid',
  'Liquid',
  'Semi-Solid',
  'Powder',
  'Paste',
  'Granules',
  'Whole / Raw',
  'Seeds',
  'Flakes',
  'Oil',
  'Ghee',
  'Crystals',
  'Chunks / Pieces',
  'Herbal Blend',
  'Capsules / Tablets'
];

const PACKAGING_TYPES = [
  'Jar',
  'Glass Jar',
  'PET Jar',
  'Pouch',
  'Stand-up Zip Pouch',
  'Vacuum Pouch',
  'Bottle',
  'Glass Bottle',
  'Tin / Canister',
  'Box',
  'Cardboard Box',
  'Wooden Box',
  'Sachet',
  'Paper Bag',
  'Eco-Friendly Pack'
];

export default function AdminProductModal({
  isOpen,
  onClose,
  onSuccess,
  product = null,
  categories = []
}) {
  const isEditing = Boolean(product);
  const { canAccessModule } = useAuth();
  const hasProductAccess = canAccessModule ? canAccessModule('products') : true;

  const [activeTab, setActiveTab] = useState('basic');
  const [liveCategories, setLiveCategories] = useState(categories || []);
  const [sectionLabels, setSectionLabels] = useState({
    featured: 'Featured Products',
    bestSelling: 'Best Selling Products',
    newArrivals: 'New Arrival',
    trending: 'Trending Products',
    highDemand: 'High Demand Products',
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(''), 5000);
    return () => clearTimeout(t);
  }, [errorMsg]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);

  // Module 03: Draft/Publish, Media & SEO States
  const [status, setStatus] = useState('published');
  const [slug, setSlug] = useState('');
  const [isSlugValid, setIsSlugValid] = useState(true);
  const [seo, setSeo] = useState({
    title: '',
    metaDescription: '',
    canonicalUrl: '',
    imageAlt: '',
    socialTitle: '',
    socialDescription: '',
    socialImage: '',
  });
  const [primaryImage, setPrimaryImage] = useState({
    url: '',
    originalUrl: '',
    webpUrl: '',
    avifUrl: '',
    responsiveUrls: {},
    width: 0,
    height: 0,
    sizeBytes: 0,
    aspectRatio: '',
    fitMode: 'contain',
    alt: '',
  });
  const [hoverImage, setHoverImage] = useState({
    url: '',
    originalUrl: '',
    webpUrl: '',
    avifUrl: '',
    responsiveUrls: {},
    width: 0,
    height: 0,
    sizeBytes: 0,
    aspectRatio: '',
    fitMode: 'contain',
    alt: '',
  });
  const [galleryImages, setGalleryImages] = useState([]);
  const [productVideo, setProductVideo] = useState({
    sourceType: 'none',
    url: '',
    embedUrl: '',
    thumbnailUrl: '',
    width: 0,
    height: 0,
    durationSeconds: 0,
    sizeBytes: 0,
    format: '',
  });

  // 1. Basic Product Information
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [brand, setBrand] = useState('Agrivedam');
  const [category, setCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('Premium, Organic, Fresh');

  // 2. Pricing Information
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [price, setPrice] = useState('');
  const [taxPercent, setTaxPercent] = useState('5');
  const [hsnCode, setHsnCode] = useState('04059020');
  const [costPrice, setCostPrice] = useState('');
  const [isCodAvailable, setIsCodAvailable] = useState(true);

  // 3. Product Specifications (Crucial) & Multi-Pack Variants
  const [netQuantity, setNetQuantity] = useState('500');
  const [quantityUnit, setQuantityUnit] = useState('Gram (g)');
  const [variants, setVariants] = useState([
    { weight: '500', unit: 'Gram (g)', label: '500 Gram (g)', price: '', originalPrice: '', discountPercent: '0', sku: '', stock: '100', isDefault: true }
  ]);
  const [productType, setProductType] = useState('Premium');
  const [productForm, setProductForm] = useState('Solid');
  const [packagingType, setPackagingType] = useState('Jar');
  const [ingredients, setIngredients] = useState('100% Pure & Traditional, Zero Chemicals');
  const [countryOfOrigin, setCountryOfOrigin] = useState('India');
  const [manufacturerName, setManufacturerName] = useState('Agrivedam Organics Pvt Ltd');
  const [shelfLife, setShelfLife] = useState('12 Months');
  const [storageInstructions, setStorageInstructions] = useState('Store in a cool, dry place away from direct sunlight');

  // 4. Inventory Information
  const [stock, setStock] = useState('100');
  const [stockStatus, setStockStatus] = useState('In Stock');
  const [minStockAlert, setMinStockAlert] = useState('10');
  const [barcode, setBarcode] = useState('');
  const [batchNumber, setBatchNumber] = useState('');

  // 5. Manufacturing & Expiry Information
  const [manufacturingDate, setManufacturingDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [bestBefore, setBestBefore] = useState('12 Months');
  const [fssaiLicense, setFssaiLicense] = useState('10020011000123');

  // 6. Shipping Information
  const [productWeight, setProductWeight] = useState('600g');
  const [packageLength, setPackageLength] = useState('15');
  const [packageWidth, setPackageWidth] = useState('10');
  const [packageHeight, setPackageHeight] = useState('12');
  const [shippingClass, setShippingClass] = useState('Standard');
  const [freeShipping, setFreeShipping] = useState(false);
  const [shippingCharge, setShippingCharge] = useState('0');

  // Section Placement & Promo
  const [section, setSection] = useState('bestseller');
  const [featured, setFeatured] = useState(true);
  const [badge, setBadge] = useState('');
  const [benefits, setBenefits] = useState('A2 Beta-Casein, 100% Bilona Churned, No Preservatives, Lab Tested');
  const [origin, setOrigin] = useState('Certified Vedic Gaushala & Organic Farms');

  // 10. Certificates & Lab Reports
  const [ingredientCertificates, setIngredientCertificates] = useState([]);
  const [labTestReport, setLabTestReport] = useState({
    documentUrl: '',
    fileName: '',
    fileType: '',
    sizeBytes: 0,
    uploadedAt: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    async function loadFreshCategoriesAndHeadings() {
      try {
        const [res, offerRes] = await Promise.all([
          api.getCategories(),
          api.getOfferSettings().catch(() => ({ settings: null })),
        ]);
        if (res.success && Array.isArray(res.categories)) {
          setLiveCategories(res.categories);
          if (!isEditing && res.categories.length > 0 && !category) {
            setCategory(res.categories[0].name);
          }
        }
        if (offerRes?.success && offerRes.settings) {
          const s = offerRes.settings;
          setSectionLabels({
            featured: !s.bestsellersTitle || s.bestsellersTitle === 'Featured Bestsellers' ? 'Featured Products' : s.bestsellersTitle,
            bestSelling: s.bestSellingTitle || 'Best Selling Products',
            newArrivals: !s.newArrivalsTitle || s.newArrivalsTitle === 'New Arrivals Fresh Harvest' ? 'New Arrival' : s.newArrivalsTitle,
            trending: s.trendingTitle || 'Trending Products',
            highDemand: s.highDemandTitle || 'High Demand Products',
          });
        }
      } catch (err) {
        console.error('Error fetching categories/headings in modal:', err);
      }
    }
    loadFreshCategoriesAndHeadings();
  }, [isOpen, isEditing]);

  useEffect(() => {
    if (!isOpen) return;

    if (product) {
      setName(product.name || '');
      setSku(product.sku || '');
      setBrand(product.brand || 'Agrivedam');
      setCategory(product.category || (categories[0]?.name || ''));
      setSubCategory(product.subCategory || '');
      setDescription(product.description || '');

      setStatus(product.status === 'draft' ? 'draft' : 'published');
      setSlug(product.slug || '');
      setIsSlugValid(true);
      setSeo({
        title: product.seo?.title || '',
        metaDescription: product.seo?.metaDescription || '',
        canonicalUrl: product.seo?.canonicalUrl || '',
        imageAlt: product.seo?.imageAlt || product.primaryImage?.alt || '',
        socialTitle: product.seo?.socialTitle || '',
        socialDescription: product.seo?.socialDescription || '',
        socialImage: product.seo?.socialImage || '',
      });

      const fallbackImg = (Array.isArray(product.images) && product.images[0]) || product.image || '';
      const resolvedPrimary = product.primaryImage?.url
        ? { fitMode: 'contain', responsiveUrls: {}, ...product.primaryImage }
        : {
            url: fallbackImg && fallbackImg !== '/logo.png' ? fallbackImg : '',
            originalUrl: fallbackImg && fallbackImg !== '/logo.png' ? fallbackImg : '',
            webpUrl: '',
            avifUrl: '',
            responsiveUrls: {},
            width: 0,
            height: 0,
            sizeBytes: 0,
            aspectRatio: '',
            fitMode: 'contain',
            alt: product.seo?.imageAlt || product.name || '',
          };
      setPrimaryImage(resolvedPrimary);

      const fallbackHover = (!product.hoverImage?.url && !product.primaryImage?.url && Array.isArray(product.images) && product.images.length > 1)
        ? ''
        : '';
      const resolvedHover = product.hoverImage?.url
        ? { fitMode: 'contain', responsiveUrls: {}, ...product.hoverImage }
        : {
            url: fallbackHover,
            originalUrl: '',
            webpUrl: '',
            avifUrl: '',
            responsiveUrls: {},
            width: 0,
            height: 0,
            sizeBytes: 0,
            aspectRatio: '',
            fitMode: 'contain',
            alt: '',
          };
      setHoverImage(resolvedHover);

      const normalizedGallery = Array.isArray(product.galleryImages) && product.galleryImages.length > 0
        ? product.galleryImages.map((g) => (typeof g === 'string' ? { url: g, fitMode: 'contain', responsiveUrls: {} } : { fitMode: 'contain', responsiveUrls: {}, ...g }))
        : (Array.isArray(product.images) && product.images.length > 1 && !product.primaryImage?.url
            ? product.images.slice(1).filter((u) => u && u !== '/logo.png').map((u) => ({ url: u, fitMode: 'contain', responsiveUrls: {} }))
            : []);
      setGalleryImages(normalizedGallery);

      setProductVideo(
        product.productVideo
          ? { sourceType: 'none', url: '', embedUrl: '', thumbnailUrl: '', width: 0, height: 0, durationSeconds: 0, sizeBytes: 0, format: '', ...product.productVideo }
          : { sourceType: 'none', url: '', embedUrl: '', thumbnailUrl: '', width: 0, height: 0, durationSeconds: 0, sizeBytes: 0, format: '' }
      );

      setTags(Array.isArray(product.tags) ? product.tags.join(', ') : (product.tags || 'Premium, Organic, Fresh'));

      setOriginalPrice(product.originalPrice !== undefined ? String(product.originalPrice) : '');
      setDiscountPercent(product.discountPercent !== undefined ? String(product.discountPercent) : '0');
      setPrice(product.price !== undefined ? String(product.price) : '');
      setTaxPercent(product.taxPercent !== undefined ? String(product.taxPercent) : '5');
      setHsnCode(product.hsnCode || '04059020');
      setCostPrice(product.costPrice !== undefined ? String(product.costPrice) : '');
      setIsCodAvailable(product.isCodAvailable !== undefined ? Boolean(product.isCodAvailable) : true);

      setNetQuantity(product.netQuantity || '500');
      setQuantityUnit(product.quantityUnit || (product.unit ? product.unit : 'Gram (g)'));

      if (Array.isArray(product.variants) && product.variants.length > 0) {
        setVariants(product.variants.map((v, idx) => ({
          weight: v.weight || '',
          unit: v.unit || 'Gram (g)',
          label: v.label || `${v.weight} ${v.unit}`.trim(),
          price: v.price !== undefined ? String(v.price) : '',
          originalPrice: v.originalPrice !== undefined ? String(v.originalPrice) : '',
          discountPercent: v.discountPercent !== undefined ? String(v.discountPercent) : '0',
          sku: v.sku || '',
          stock: v.stock !== undefined ? String(v.stock) : '100',
          isDefault: v.isDefault !== undefined ? Boolean(v.isDefault) : (idx === 0)
        })));
      } else {
        setVariants([
          {
            weight: product.netQuantity || '500',
            unit: product.quantityUnit || (product.unit ? product.unit : 'Gram (g)'),
            label: `${product.netQuantity || '500'} ${product.quantityUnit || (product.unit ? product.unit : 'Gram (g)')}`.trim(),
            price: product.price !== undefined ? String(product.price) : '',
            originalPrice: product.originalPrice !== undefined ? String(product.originalPrice) : '',
            discountPercent: product.discountPercent !== undefined ? String(product.discountPercent) : '0',
            sku: product.sku || '',
            stock: product.stock !== undefined ? String(product.stock) : '100',
            isDefault: true
          }
        ]);
      }
      setProductType(product.productType || 'Premium');
      setProductForm(product.productForm || 'Solid');
      setPackagingType(product.packagingType || 'Jar');
      setIngredients(product.ingredients || '100% Pure & Traditional, Zero Chemicals');
      setCountryOfOrigin(product.countryOfOrigin || 'India');
      setManufacturerName(product.manufacturerName || 'Agrivedam Organics Pvt Ltd');
      setShelfLife(product.shelfLife || '12 Months');
      setStorageInstructions(product.storageInstructions || 'Store in a cool, dry place away from direct sunlight');

      setStock(product.stock !== undefined ? String(product.stock) : '100');
      setStockStatus(product.stockStatus || (product.stock > 0 ? 'In Stock' : 'Out of Stock'));
      setMinStockAlert(product.minStockAlert !== undefined ? String(product.minStockAlert) : '10');
      setBarcode(product.barcode || '');
      setBatchNumber(product.batchNumber || '');

      setManufacturingDate(product.manufacturingDate || '');
      setExpiryDate(product.expiryDate || '');
      setBestBefore(product.bestBefore || '12 Months');
      setFssaiLicense(product.fssaiLicense || '10020011000123');

      setProductWeight(product.productWeight || '600g');
      setPackageLength(product.packageLength || '15');
      setPackageWidth(product.packageWidth || '10');
      setPackageHeight(product.packageHeight || '12');
      setShippingClass(product.shippingClass || 'Standard');
      setFreeShipping(Boolean(product.freeShipping));
      setShippingCharge(product.shippingCharge !== undefined ? String(product.shippingCharge) : '0');

      const currentSec = product.section || (
        product.isBestseller && product.isNewArrival && product.isTrending && product.isHighDemand
          ? 'both'
          : product.featured && !product.isBestseller && !product.isNewArrival && !product.isTrending && !product.isHighDemand
          ? 'featured'
          : product.isBestseller
          ? 'bestseller'
          : product.isNewArrival
          ? 'new_arrival'
          : product.isTrending
          ? 'trending'
          : product.isHighDemand
          ? 'high_demand'
          : 'standard'
      );
      setSection(currentSec);
      setFeatured(currentSec === 'featured' || currentSec === 'both');
      setBadge(product.badge || '');
      setBenefits(Array.isArray(product.benefits) ? product.benefits.join(', ') : (product.benefits || ''));
      setOrigin(product.origin || 'Certified Vedic Gaushala & Organic Farms');
      setIngredientCertificates(
        Array.isArray(product.ingredientCertificates)
          ? product.ingredientCertificates.map((row, idx) => ({
              id: row?.id || `ingcert_${idx}_${Date.now()}`,
              ingredientName: row?.ingredientName || '',
              documentUrl: row?.documentUrl || '',
              fileName: row?.fileName || '',
              fileType: row?.fileType || '',
              sizeBytes: Number(row?.sizeBytes) || 0,
              uploadedAt: row?.uploadedAt || '',
            }))
          : []
      );
      setLabTestReport({
        documentUrl: product.labTestReport?.documentUrl || '',
        fileName: product.labTestReport?.fileName || '',
        fileType: product.labTestReport?.fileType || '',
        sizeBytes: Number(product.labTestReport?.sizeBytes) || 0,
        uploadedAt: product.labTestReport?.uploadedAt || '',
      });
    } else {
      setName('');
      setSku('');
      setBrand('Agrivedam');
      setCategory(categories[0]?.name || (liveCategories[0]?.name || ''));
      setSubCategory('');
      setDescription('');

      setStatus('published');
      setSlug('');
      setIsSlugValid(true);
      setSeo({
        title: '',
        metaDescription: '',
        canonicalUrl: '',
        imageAlt: '',
        socialTitle: '',
        socialDescription: '',
        socialImage: '',
      });
      setPrimaryImage({
        url: '',
        originalUrl: '',
        webpUrl: '',
        avifUrl: '',
        responsiveUrls: {},
        width: 0,
        height: 0,
        sizeBytes: 0,
        aspectRatio: '',
        fitMode: 'contain',
        alt: '',
      });
      setHoverImage({
        url: '',
        originalUrl: '',
        webpUrl: '',
        avifUrl: '',
        responsiveUrls: {},
        width: 0,
        height: 0,
        sizeBytes: 0,
        aspectRatio: '',
        fitMode: 'contain',
        alt: '',
      });
      setGalleryImages([]);
      setProductVideo({
        sourceType: 'none',
        url: '',
        embedUrl: '',
        thumbnailUrl: '',
        width: 0,
        height: 0,
        durationSeconds: 0,
        sizeBytes: 0,
        format: '',
      });

      setTags('Premium, Organic, Fresh');

      setOriginalPrice('');
      setDiscountPercent('0');
      setPrice('');
      setTaxPercent('5');
      setHsnCode('04059020');
      setCostPrice('');
      setIsCodAvailable(true);

      setNetQuantity('500');
      setQuantityUnit('Gram (g)');
      setVariants([
        { weight: '500', unit: 'Gram (g)', label: '500 Gram (g)', price: '', originalPrice: '', discountPercent: '0', sku: '', stock: '100', isDefault: true }
      ]);
      setProductType('Premium');
      setProductForm('Solid');
      setPackagingType('Jar');
      setIngredients('100% Pure & Traditional, Zero Chemicals');
      setCountryOfOrigin('India');
      setManufacturerName('Agrivedam Organics Pvt Ltd');
      setShelfLife('12 Months');
      setStorageInstructions('Store in a cool, dry place away from direct sunlight');

      setStock('100');
      setStockStatus('In Stock');
      setMinStockAlert('10');
      setBarcode('');
      setBatchNumber('BATCH-' + Date.now().toString().slice(-4));

      setManufacturingDate('');
      setExpiryDate('');
      setBestBefore('12 Months');
      setFssaiLicense('10020011000123');

      setProductWeight('600g');
      setPackageLength('15');
      setPackageWidth('10');
      setPackageHeight('12');
      setShippingClass('Standard');
      setFreeShipping(false);
      setShippingCharge('0');

      setSection('bestseller');
      setFeatured(false);
      setBadge('');
      setBenefits('A2 Beta-Casein, 100% Bilona Churned, No Preservatives, Lab Tested');
      setOrigin('Certified Traditional Gaushala & Organic Farms');
      setIngredientCertificates([]);
      setLabTestReport({
        documentUrl: '',
        fileName: '',
        fileType: '',
        sizeBytes: 0,
        uploadedAt: '',
      });
    }
    setActiveTab('basic');
    setErrorMsg('');
  }, [isOpen, product, categories]);

  useEffect(() => {
    if (liveCategories.length > 0 && !category) {
      setCategory(liveCategories[0].name);
    }
  }, [liveCategories, category]);

  useEffect(() => {
    const orig = parseFloat(originalPrice) || 0;
    const disc = parseFloat(discountPercent) || 0;
    const gst = parseFloat(taxPercent) || 0;
    if (orig > 0) {
      const origPaise = Math.round(orig * 100);
      const discountedPaise = disc > 0 && disc < 100 ? Math.round(origPaise * (100 - disc) / 100) : origPaise;
      const withGstPaise = gst > 0 ? Math.round(discountedPaise + (discountedPaise * gst / 100)) : discountedPaise;
      setPrice(String(withGstPaise / 100));
    }
  }, [originalPrice, discountPercent, taxPercent]);

  if (!isOpen) return null;

  const handleDiscountPreset = (pct) => {
    setDiscountPercent(String(pct));
    if (pct > 0 && !badge) {
      setBadge(`Flat ${pct}% Off`);
    } else if (pct === 0 && badge.includes('Off')) {
      setBadge('');
    }
  };

  const handleSectionSelect = (secKey) => {
    setSection(secKey);
    setFeatured(secKey === 'featured' || secKey === 'both');
  };

  const handleAddVariant = (presetWeight = '', presetUnit = 'Gram (g)') => {
    setVariants((prev) => {
      const w = presetWeight || '';
      const u = presetUnit || quantityUnit || 'Gram (g)';
      const nextSku = sku ? `${sku}-${w || prev.length + 1}` : '';
      return [
        ...prev,
        {
          weight: w,
          unit: u,
          label: w ? `${w} ${u}` : '',
          price: price || '',
          originalPrice: originalPrice || '',
          discountPercent: discountPercent || '0',
          sku: nextSku,
          stock: '100',
          isDefault: prev.length === 0
        }
      ];
    });
  };

  const handleUpdateVariant = (index, field, value) => {
    setVariants((prev) => {
      const updated = [...prev];
      const current = { ...updated[index], [field]: value };

      if (field === 'price' || field === 'originalPrice') {
        const origVal = field === 'originalPrice' ? parseFloat(value) : parseFloat(current.originalPrice);
        const prVal = field === 'price' ? parseFloat(value) : parseFloat(current.price);
        if (origVal > 0 && prVal > 0 && origVal > prVal) {
          current.discountPercent = String(Math.round(((origVal - prVal) / origVal) * 100));
        } else if (origVal > 0 && prVal >= origVal) {
          current.discountPercent = '0';
        }
      } else if (field === 'discountPercent') {
        const origVal = parseFloat(current.originalPrice);
        const discVal = parseFloat(value);
        if (origVal > 0 && discVal >= 0 && discVal < 100) {
          current.price = String(Math.round(origVal * (100 - discVal)) / 100);
        }
      }

      if (field === 'weight' || field === 'unit') {
        const w = field === 'weight' ? value : current.weight;
        const u = field === 'unit' ? value : current.unit;
        current.label = `${w} ${u}`.trim();
      }

      updated[index] = current;
      return updated;
    });
  };

  const handleRemoveVariant = (index) => {
    if (variants.length <= 1) return;
    setVariants((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      if (!updated.some((v) => v.isDefault) && updated.length > 0) {
        updated[0].isDefault = true;
      }
      return updated;
    });
  };

  const handleSetDefaultVariant = (index) => {
    setVariants((prev) =>
      prev.map((v, i) => ({
        ...v,
        isDefault: i === index
      }))
    );
  };

  const handleSubmit = async (e, saveModeOverride = null) => {
    if (e && e.preventDefault) e.preventDefault();

    if (!hasProductAccess) {
      setErrorMsg('You do not have permission to create or edit products.');
      return;
    }

    const targetStatus = saveModeOverride || status || 'published';
    const isDraft = targetStatus === 'draft';

    if (!name.trim()) {
      setActiveTab('basic');
      setErrorMsg('Please enter a product name.');
      return;
    }

    if (!isDraft) {
      if (!category.trim() || liveCategories.length === 0) {
        setActiveTab('basic');
        setErrorMsg('Please select a valid category from Category Division. If none exist, create a category first.');
        return;
      }
      const origCheck = parseFloat(originalPrice);
      if (isNaN(origCheck) || origCheck <= 0) {
        setActiveTab('pricing');
        setErrorMsg('Please enter a valid original price (MRP) before publishing.');
        return;
      }
      if (!description.trim()) {
        setActiveTab('basic');
        setErrorMsg('Please enter a product description before publishing.');
        return;
      }
      if (!primaryImage?.url) {
        setActiveTab('media');
        setErrorMsg('Primary Image is required before publishing a product.');
        return;
      }
      if (!isSlugValid) {
        setActiveTab('seo');
        setErrorMsg('Please resolve the URL slug issue in SEO Settings before publishing.');
        return;
      }
    }

    setSaving(true);
    setErrorMsg('');

    const orig = parseFloat(originalPrice) || 0;
    const isBestseller = section === 'bestseller' || section === 'both';
    const isNewArrival = section === 'new_arrival' || section === 'both';
    const isTrending = section === 'trending' || section === 'both';
    const isHighDemand = section === 'high_demand' || section === 'both';
    const isFeaturedFinal = section === 'featured' || section === 'both';

    // Format variants with 1-paise accuracy (reset stale discountPercent if MRP <= selling price)
    const formattedVariants = variants.map((v, i) => {
      const origV = Math.round((parseFloat(v.originalPrice) || orig) * 100) / 100;
      const priceV = Math.round((parseFloat(v.price) || parseFloat(price) || orig) * 100) / 100;
      const discV = origV > priceV && origV > 0 ? Math.round(((origV - priceV) / origV) * 100) : 0;
      return {
        weight: String(v.weight || '').trim(),
        unit: String(v.unit || quantityUnit || 'Gram (g)').trim(),
        label: String(v.label || `${v.weight} ${v.unit}`.trim() || 'Standard Pack').trim(),
        price: priceV,
        originalPrice: origV,
        discountPercent: discV,
        sku: String(v.sku || (sku ? `${sku}-${v.weight || i + 1}` : '')).trim(),
        stock: parseInt(v.stock, 10) || 50,
        isDefault: Boolean(v.isDefault)
      };
    });

    const defVariant = formattedVariants.find((v) => v.isDefault) || formattedVariants[0];
    const topPrice = Math.round((parseFloat(price) || orig) * 100) / 100;
    const topDisc = orig > topPrice && orig > 0 ? Math.round(((orig - topPrice) / orig) * 100) : 0;

    // Build compatibility images array strictly from structured media
    const legacyImages = [];
    if (primaryImage?.url) legacyImages.push(primaryImage.url);
    galleryImages.forEach((g) => {
      if (g?.url && !legacyImages.includes(g.url)) legacyImages.push(g.url);
    });
    if (legacyImages.length === 0) legacyImages.push('/logo.png');

    const payload = {
      name: name.trim(),
      status: targetStatus,
      slug: slug.trim(),
      seo: {
        title: (seo.title || '').trim(),
        metaDescription: (seo.metaDescription || '').trim(),
        canonicalUrl: (seo.canonicalUrl || '').trim(),
        imageAlt: (seo.imageAlt || primaryImage?.alt || '').trim(),
        socialTitle: (seo.socialTitle || '').trim(),
        socialDescription: (seo.socialDescription || '').trim(),
        socialImage: (seo.socialImage || '').trim(),
      },
      primaryImage: {
        ...primaryImage,
        alt: (primaryImage?.alt || seo?.imageAlt || name).trim(),
      },
      hoverImage: hoverImage?.url ? hoverImage : { url: '' },
      galleryImages: galleryImages.filter((g) => g?.url),
      productVideo: productVideo?.sourceType && productVideo.sourceType !== 'none'
        ? productVideo
        : { sourceType: 'none', url: '', embedUrl: '', thumbnailUrl: '' },

      sku: (defVariant && defVariant.sku) ? defVariant.sku : sku.trim(),
      brand: brand.trim() || 'Agrivedam',
      category: category.trim(),
      subCategory: subCategory.trim(),
      description: description.trim(),
      images: legacyImages,
      image: legacyImages[0],
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),

      originalPrice: defVariant ? defVariant.originalPrice : orig,
      discountPercent: defVariant ? defVariant.discountPercent : topDisc,
      price: defVariant ? defVariant.price : topPrice,
      taxPercent: parseFloat(taxPercent) || 5,
      hsnCode: hsnCode.trim(),
      costPrice: parseFloat(costPrice) || 0,
      isCodAvailable: Boolean(isCodAvailable),

      netQuantity: defVariant ? defVariant.weight : netQuantity.trim(),
      quantityUnit: defVariant ? defVariant.unit : quantityUnit.trim(),
      unit: defVariant ? defVariant.label : `${netQuantity.trim()} ${quantityUnit.trim()}`,
      variants: formattedVariants,
      productType: productType.trim(),
      productForm: productForm.trim(),
      packagingType: packagingType.trim(),
      ingredients: ingredients.trim(),
      countryOfOrigin: countryOfOrigin.trim() || 'India',
      manufacturerName: manufacturerName.trim(),
      shelfLife: shelfLife.trim(),
      storageInstructions: storageInstructions.trim(),

      stock: parseInt(stock, 10) || 0,
      stockStatus: parseInt(stock, 10) > 0 ? stockStatus : 'Out of Stock',
      inStock: parseInt(stock, 10) > 0,
      minStockAlert: parseInt(minStockAlert, 10) || 10,
      barcode: barcode.trim(),
      batchNumber: batchNumber.trim(),

      manufacturingDate: manufacturingDate.trim(),
      expiryDate: expiryDate.trim(),
      bestBefore: bestBefore.trim(),
      fssaiLicense: fssaiLicense.trim(),

      productWeight: productWeight.trim(),
      packageLength: packageLength.trim(),
      packageWidth: packageWidth.trim(),
      packageHeight: packageHeight.trim(),
      shippingClass: shippingClass.trim(),
      freeShipping: Boolean(freeShipping),
      shippingCharge: freeShipping ? 0 : (parseFloat(shippingCharge) || 0),

      section,
      isBestseller,
      isNewArrival,
      isTrending,
      isHighDemand,
      featured: isFeaturedFinal,
      badge: badge.trim(),
      benefits: benefits.split(',').map((s) => s.trim()).filter(Boolean),
      origin: origin.trim(),
      ingredientCertificates: (ingredientCertificates || []).filter(
        (row) => String(row?.ingredientName || '').trim() || String(row?.documentUrl || '').trim()
      ),
      labTestReport: labTestReport?.documentUrl ? labTestReport : {
        documentUrl: '',
        fileName: '',
        fileType: '',
        sizeBytes: 0,
        uploadedAt: '',
      },
    };

    try {
      let res;
      if (isEditing) {
        res = await api.updateProduct(product._id || product.id, payload);
      } else {
        res = await api.createProduct(payload);
      }

      if (res.success) {
        const msg = isDraft
          ? 'Product saved as Draft (hidden from public storefront).'
          : (isEditing ? 'Product published & updated successfully!' : 'New product published successfully!');
        onSuccess(msg);
        onClose();
      } else {
        setErrorMsg(res.message || 'Error saving product details.');
      }
    } catch (err) {
      setErrorMsg('Server connection failed. Please check backend status.');
    } finally {
      setSaving(false);
    }
  };

  const origNum = parseFloat(originalPrice) || 0;
  const priceNum = parseFloat(price) || 0;
  const costNum = parseFloat(costPrice) || 0;
  const savings = origNum > priceNum ? Math.round((origNum - priceNum) * 100) / 100 : 0;
  const sellerProfit = (priceNum > 0 && costNum > 0) ? (priceNum - costNum) : null;

  const TABS = [
    { id: 'basic', label: '1. Basic Info', icon: FileText },
    { id: 'pricing', label: '2. Pricing & GST', icon: DollarSign },
    { id: 'specs', label: '3. Specifications', icon: Sliders, badge: 'Crucial' },
    { id: 'inventory', label: '4. Inventory', icon: Boxes },
    { id: 'mfg', label: '5. Mfg & Expiry', icon: Calendar },
    { id: 'shipping', label: '6. Shipping', icon: Truck },
    { id: 'placement', label: '7. Placement', icon: Sparkles },
    { id: 'media', label: '8. Media & Images', icon: ImageIcon, badge: 'New' },
    { id: 'seo', label: '9. SEO Settings', icon: Globe, badge: 'New' },
    { id: 'certificates', label: '10. Certificates & Lab Reports', icon: ShieldCheck },
  ];

  const availableImagesForSeo = [
    ...(primaryImage?.url ? [primaryImage.url] : []),
    ...(hoverImage?.url ? [hoverImage.url] : []),
    ...galleryImages.map((g) => g?.url).filter(Boolean),
  ];

  return (
    <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-5xl max-h-[94vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden my-auto">
        
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-[#01422e] to-[#015239] text-white flex flex-wrap items-center justify-between flex-shrink-0 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-agri-gold/20 text-agri-gold flex items-center justify-center border border-agri-gold/30">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-agri-gold">
                  {isEditing ? 'Edit Full Product Details' : 'Add New Product (Full Specifications)'}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${status === 'draft' ? 'bg-amber-300 text-amber-950' : 'bg-emerald-300 text-emerald-950'}`}>
                  {status === 'draft' ? 'Draft' : 'Published'}
                </span>
              </div>
              <p className="text-xs text-white/80">
                Comprehensive Multi-Attribute Catalog Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-white/15"
            >
              <Eye className="w-3.5 h-3.5 text-agri-gold" />
              <span>Preview</span>
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={() => setActivityOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-white/15"
              >
                <History className="w-3.5 h-3.5 text-agri-gold" />
                <span>History</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 p-2 bg-[#f5efe6] border-b border-[#dfcbba] overflow-x-auto no-scrollbar flex-shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#01422e] text-agri-gold shadow-xs'
                    : 'text-gray-700 hover:text-[#01422e] hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className={`ml-1 text-[9px] px-1.5 py-0.2 rounded-full font-extrabold ${tab.badge === 'New' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-900'}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={(e) => handleSubmit(e, 'published')} noValidate className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 text-red-700 border border-red-200 flex items-center gap-2 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: BASIC INFORMATION */}
          {activeTab === 'basic' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Premium Desi Ghee"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Product SKU
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. GHEE-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e] font-mono"
                  />
                </div>
              </div>

              {/* Brand, Category & Subcategory Division */}
              {(() => {
                const activeCatObj = liveCategories.find(c => c.name?.toLowerCase() === category?.toLowerCase());
                const categorySubcategories = (activeCatObj && Array.isArray(activeCatObj.subcategories)) ? activeCatObj.subcategories : [];
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-800 mb-1">
                        Brand Name
                      </label>
                      <input
                        type="text"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        placeholder="e.g. Alorra Foods / Agrivedam"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-800 mb-1">
                        Category Division <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={category}
                        onChange={(e) => {
                          const newCat = e.target.value;
                          setCategory(newCat);
                          const newCatObj = liveCategories.find(c => c.name?.toLowerCase() === newCat?.toLowerCase());
                          const newSubs = (newCatObj && Array.isArray(newCatObj.subcategories)) ? newCatObj.subcategories : [];
                          if (!newSubs.includes(subCategory)) {
                            setSubCategory('');
                          }
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e] bg-white"
                        required
                      >
                        {liveCategories.map((c) => (
                          <option key={c._id || c.id || c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-gray-800">
                          Subcategory
                        </label>
                        <span className="text-[10px] text-gray-400 font-semibold">(Optional)</span>
                      </div>
                      {categorySubcategories.length > 0 ? (
                        <select
                          value={subCategory}
                          onChange={(e) => setSubCategory(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e] bg-white font-medium"
                        >
                          <option value="">-- None / General (No Subcategory) --</option>
                          {categorySubcategories.map((sub, sIdx) => (
                            <option key={sIdx} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={subCategory}
                          onChange={(e) => setSubCategory(e.target.value)}
                          placeholder="e.g. Khapli Wheat Aata (Optional)"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                        />
                      )}
                      <p className="text-[10px] text-gray-500 mt-1">
                        {categorySubcategories.length > 0
                          ? `${categorySubcategories.length} sub-varieties configured for ${category}`
                          : 'General product or enter subcategory'}
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Product Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows="3"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Traditional Bilona churned A2 Ghee made using sacred Gir cow milk with authentic aroma and golden granular texture."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Product Tags
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g. Premium, Organic, Fresh, Traditional Bilona"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs focus:outline-hidden focus:border-[#01422e]"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-[#f5efe6]/70 border border-[#dfcbba] flex items-center justify-between gap-3">
                <div className="text-xs text-[#01422e]">
                  <span className="font-bold">Product Media & Images moved to Tab 8.</span>{' '}
                  <span className="text-gray-600">Configure Primary Image, Hover Image, Gallery & Video in Media & Images.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('media')}
                  className="px-3 py-1.5 rounded-lg bg-[#01422e] text-agri-gold text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  Open Media Tab
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PRICING & GST */}
          {activeTab === 'pricing' && (
            <div className="space-y-4 animate-fade-in">
              {/* Row 1: Product Cost (Seller Price), MRP, Discount, GST */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-gray-800">
                      Product Cost (₹)
                    </label>
                    <span className="text-[10px] text-gray-500 font-semibold bg-gray-100 px-1.5 py-0.5 rounded">Admin Only</span>
                  </div>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="e.g. 200 (Cost to Seller)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold focus:border-agri-gold focus:ring-1 focus:ring-agri-gold"
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">Saman kitne me pda / khareed price</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    MRP (Original Price ₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="e.g. 299"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                    required
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">Printed package price</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">Offer discount on MRP</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Tax / GST (%)
                  </label>
                  <input
                    type="number"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(e.target.value)}
                    placeholder="e.g. 18"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">Applicable GST rate</p>
                </div>
              </div>

              {/* Row 2: Final Selling Price & HSN Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-emerald-800">
                      Final Selling Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] text-emerald-700 bg-emerald-100 font-bold px-2 py-0.5 rounded-md">
                      Auto-Calculated: (MRP - Disc) + GST
                    </span>
                  </div>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 269"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-400 bg-emerald-50/50 text-xs font-black text-emerald-900"
                    required
                  />
                  <p className="text-[10px] text-emerald-700 mt-0.5 font-medium">Customer final checkout price</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    placeholder="e.g. 04059020"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-mono"
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">Harmonized System of Nomenclature</p>
                </div>
              </div>

              {/* Cash on Delivery (COD) Availability Toggle */}
              <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] flex items-start gap-3">
                <input
                  type="checkbox"
                  id="modalIsCodAvailable"
                  checked={isCodAvailable}
                  onChange={(e) => setIsCodAvailable(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-[#01422e] focus:ring-[#01422e] cursor-pointer"
                />
                <label htmlFor="modalIsCodAvailable" className="cursor-pointer select-none flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      Cash on Delivery (COD) Available
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isCodAvailable ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-900 border border-amber-300'}`}>
                      {isCodAvailable ? 'COD Available' : 'Prepaid Only'}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                    Enable to allow customers to pay via Cash on Delivery for this staple. If unchecked, customers must pay online before consignment dispatch.
                  </p>
                </label>
              </div>

              {/* Customer Savings Alert */}
              {savings > 0 && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center justify-between shadow-2xs">
                  <span className="flex items-center gap-1.5">
                    <span>🎉</span> Customer Saves: ₹{savings} ({discountPercent}% OFF)
                  </span>
                  <span className="text-emerald-700 text-[11px] font-semibold">Inclusive of all taxes</span>
                </div>
              )}

              {/* Admin Profit & Cost Reference Card */}
              {costPrice && price && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 flex items-center justify-between">
                  <span className="font-semibold text-gray-600">
                    Admin Margin: <strong className="text-gray-900">Product Cost ₹{costPrice}</strong> → <strong className="text-emerald-700">Selling Price ₹{price}</strong>
                  </span>
                  <span className={`font-bold px-2.5 py-0.5 rounded-md text-[11px] ${sellerProfit && sellerProfit > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    {sellerProfit !== null && sellerProfit >= 0 ? `+₹${sellerProfit} Profit / Unit` : `${sellerProfit} Loss / Unit`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRODUCT SPECIFICATIONS & MULTI-PACK VARIANTS (CRUCIAL) */}
          {activeTab === 'specs' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-700 flex-shrink-0" />
                  <span>Dynamic Multi-Pack Variants: Add multiple pack weights (e.g. 100g, 200g, 500g, 1kg) with individual prices & SKUs.</span>
                </div>
              </div>

              {/* Dynamic Variants Builder Box */}
              <div className="border border-emerald-200 bg-emerald-50/40 rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-emerald-200/60">
                  <div>
                    <h4 className="text-xs font-bold text-[#01422e] uppercase tracking-wide flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-emerald-700" />
                      <span>Net Quantity & Pack Size Variants ({variants.length})</span>
                    </h4>
                    <p className="text-[11px] text-gray-500">
                      Add any pack size variations (weights, prices, MRP &amp; SKUs) using the Custom Pack button below.
                    </p>
                  </div>

                  {/* Add Custom Pack Button */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddVariant('', quantityUnit || 'Gram (g)')}
                      className="px-3.5 py-1.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-agri-gold" />
                      <span>+ Add Custom Pack</span>
                    </button>
                  </div>
                </div>

                {/* Variants List */}
                <div className="space-y-2.5">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border transition-all bg-white border-gray-200 hover:border-emerald-300 shadow-2xs"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                        {/* Pack Index Tag */}
                        <div className="sm:col-span-1 flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#01422e] text-agri-gold font-mono whitespace-nowrap">
                            #{idx + 1}
                          </span>
                        </div>

                        {/* Weight & Unit */}
                        <div className="sm:col-span-3 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={v.weight}
                            onChange={(e) => handleUpdateVariant(idx, 'weight', e.target.value)}
                            placeholder="Weight (e.g. 500)"
                            className="w-1/2 px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-bold"
                            required
                          />
                          <select
                            value={v.unit}
                            onChange={(e) => handleUpdateVariant(idx, 'unit', e.target.value)}
                            className="w-1/2 px-2 py-1.5 rounded-lg border border-gray-300 text-xs bg-white font-medium"
                          >
                            {QUANTITY_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>

                        {/* MRP / Original Price */}
                        <div className="sm:col-span-2">
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-bold">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={v.originalPrice}
                              onChange={(e) => handleUpdateVariant(idx, 'originalPrice', e.target.value)}
                              placeholder="MRP"
                              title="MRP / Original Price"
                              className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold"
                            />
                          </div>
                        </div>

                        {/* Selling Price */}
                        <div className="sm:col-span-2">
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-emerald-700 font-bold">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={v.price}
                              onChange={(e) => handleUpdateVariant(idx, 'price', e.target.value)}
                              placeholder="Selling Price"
                              title="Selling Price"
                              className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-emerald-400 bg-emerald-50/30 text-xs font-bold text-emerald-900"
                              required
                            />
                          </div>
                        </div>

                        {/* SKU */}
                        <div className="sm:col-span-3">
                          <input
                            type="text"
                            value={v.sku}
                            onChange={(e) => handleUpdateVariant(idx, 'sku', e.target.value)}
                            placeholder="Pack SKU (e.g. GHEE-500G)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-mono"
                          />
                        </div>

                        {/* Actions (Delete) */}
                        <div className="sm:col-span-1 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveVariant(idx)}
                            disabled={variants.length <= 1}
                            className="p-1.5 text-gray-400 hover:text-red-600 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Remove Variant"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Variant Sub-Info (Discount & Savings) */}
                      <div className="flex items-center justify-between text-[11px] mt-1.5 pt-1 border-t border-gray-100 text-gray-500">
                        <span className="font-semibold text-gray-700">
                          Pack: <strong className="text-emerald-800">{v.label || `${v.weight} ${v.unit}`}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          {Number(v.discountPercent) > 0 && (
                            <span className="bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded text-[10px]">
                              {v.discountPercent}% OFF
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Product Type & Attributes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Product Type
                  </label>
                  <input
                    type="text"
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    placeholder="e.g. Premium / Traditional A2"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Product Form
                  </label>
                  <select
                    value={productForm}
                    onChange={(e) => setProductForm(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                  >
                    {PRODUCT_FORMS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Packaging Type
                  </label>
                  <select
                    value={packagingType}
                    onChange={(e) => setPackagingType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                  >
                    {PACKAGING_TYPES.map((pt) => (
                      <option key={pt} value={pt}>{pt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Ingredients
                </label>
                <textarea
                  rows="2"
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                  placeholder="e.g. 100% Pure A2 Gir Cow Curd Churned Butterfat (No Preservatives, No Additives)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Country of Origin
                  </label>
                  <input
                    type="text"
                    value={countryOfOrigin}
                    onChange={(e) => setCountryOfOrigin(e.target.value)}
                    placeholder="e.g. India"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Manufacturer Name
                  </label>
                  <input
                    type="text"
                    value={manufacturerName}
                    onChange={(e) => setManufacturerName(e.target.value)}
                    placeholder="e.g. Agrivedam Organics Pvt Ltd"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Shelf Life
                  </label>
                  <input
                    type="text"
                    value={shelfLife}
                    onChange={(e) => setShelfLife(e.target.value)}
                    placeholder="e.g. 12 Months"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Storage Instructions
                  </label>
                  <input
                    type="text"
                    value={storageInstructions}
                    onChange={(e) => setStorageInstructions(e.target.value)}
                    placeholder="e.g. Store in a cool, dry place away from direct sunlight"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INVENTORY INFORMATION */}
          {activeTab === 'inventory' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Stock Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="e.g. 100"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Stock Status
                  </label>
                  <select
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                  >
                    <option value="In Stock">In Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Minimum Stock Alert
                  </label>
                  <input
                    type="number"
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Barcode
                  </label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="e.g. 8901234567890"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Batch Number
                  </label>
                  <input
                    type="text"
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    placeholder="e.g. BATCH-001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MANUFACTURING & EXPIRY */}
          {activeTab === 'mfg' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Manufacturing Date
                  </label>
                  <input
                    type="text"
                    value={manufacturingDate}
                    onChange={(e) => setManufacturingDate(e.target.value)}
                    placeholder="e.g. 01-11-2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    placeholder="e.g. 01-11-2027"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Best Before
                  </label>
                  <input
                    type="text"
                    value={bestBefore}
                    onChange={(e) => setBestBefore(e.target.value)}
                    placeholder="e.g. 12 Months from packaging"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  FSSAI License Number
                </label>
                <input
                  type="text"
                  value={fssaiLicense}
                  onChange={(e) => setFssaiLicense(e.target.value)}
                  placeholder="e.g. 10020011000123"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* TAB 6: SHIPPING INFORMATION */}
          {activeTab === 'shipping' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Product Gross Weight
                  </label>
                  <input
                    type="text"
                    value={productWeight}
                    onChange={(e) => setProductWeight(e.target.value)}
                    placeholder="e.g. 600g"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Shipping Class
                  </label>
                  <select
                    value={shippingClass}
                    onChange={(e) => setShippingClass(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                  >
                    <option value="Standard">Standard Dispatch</option>
                    <option value="Express">Express Priority</option>
                    <option value="Same Day / Local">Same Day / Local Delivery</option>
                    <option value="Fragile (Glass)">Fragile (Glass Protection)</option>
                    <option value="Cold Chain">Cold Chain / Temperature Controlled</option>
                    <option value="Heavy / Bulk">Heavy / Bulk Freight</option>
                    <option value="Eco Parcel">Eco-Friendly Parcel</option>
                    <option value="Air Cargo">Air Cargo Fast</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Package Dimensions (Length x Width x Height in cm)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={packageLength}
                    onChange={(e) => setPackageLength(e.target.value)}
                    placeholder="Length (cm)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                  <input
                    type="text"
                    value={packageWidth}
                    onChange={(e) => setPackageWidth(e.target.value)}
                    placeholder="Width (cm)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                  <input
                    type="text"
                    value={packageHeight}
                    onChange={(e) => setPackageHeight(e.target.value)}
                    placeholder="Height (cm)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-[#f9f6f0] p-4 rounded-2xl border border-[#dfcbba]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freeShipping}
                    onChange={(e) => setFreeShipping(e.target.checked)}
                    className="rounded text-[#01422e] focus:ring-[#01422e] w-4 h-4"
                  />
                  <span className="text-xs font-bold text-gray-800">Free Shipping Available for this Product</span>
                </label>

                {!freeShipping ? (
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1">
                      Delivery / Shipping Charge (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={shippingCharge}
                      onChange={(e) => setShippingCharge(e.target.value)}
                      placeholder="e.g. 50 (0 = use global courier charge)"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:outline-hidden focus:border-[#01422e]"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      Keep 0 to use global Standard Courier Charge, or enter &gt; 0 to apply this custom product shipping fee.
                    </p>
                  </div>
                ) : (
                  <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                    ✓ Free Delivery Enabled (₹0 Shipping Charge)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: WEBSITE PLACEMENT & BADGES */}
          {activeTab === 'placement' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-2">
                  Website Placement Section
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { key: 'featured', label: sectionLabels.featured || 'Featured Products', icon: '⭐' },
                    { key: 'bestseller', label: sectionLabels.bestSelling || 'Best Selling Products', icon: '🏆' },
                    { key: 'new_arrival', label: sectionLabels.newArrivals || 'New Arrival', icon: '🌾' },
                    { key: 'trending', label: sectionLabels.trending || 'Trending Products', icon: '📈' },
                    { key: 'high_demand', label: sectionLabels.highDemand || 'High Demand Products', icon: '🔥' },
                    { key: 'both', label: 'All Showcase Sections', icon: '⚡' }
                  ].map((sec) => (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => handleSectionSelect(sec.key)}
                      className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                        section === sec.key
                          ? 'border-[#01422e] bg-[#f5efe6] ring-1 ring-[#01422e]'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <span className="text-xl mb-1">{sec.icon}</span>
                      <span className="text-xs font-bold text-gray-900">{sec.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Promo Badge / Tag
                </label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. SALE, BESTSELLER, 100% ORGANIC"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                />
                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  {BADGE_PRESETS.map((bp) => (
                    <button
                      key={bp}
                      type="button"
                      onClick={() => setBadge(bp)}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
                    >
                      +{bp}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Ayurvedic & Health Benefits (comma-separated)
                </label>
                <input
                  type="text"
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="A2 Beta-Casein, 100% Bilona Churned, Boosts Digestion, Lab Tested"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Farm Origin / Gaushala
                </label>
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Vedic Organic Gaushala, Gujarat"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>
          )}

          {/* TAB 8: MEDIA & IMAGES */}
          {activeTab === 'media' && (
            <ProductMediaTab
              primaryImage={primaryImage}
              setPrimaryImage={setPrimaryImage}
              hoverImage={hoverImage}
              setHoverImage={setHoverImage}
              galleryImages={galleryImages}
              setGalleryImages={setGalleryImages}
              productVideo={productVideo}
              setProductVideo={setProductVideo}
              productName={name}
              onError={setErrorMsg}
            />
          )}

          {/* TAB 9: SEO SETTINGS */}
          {activeTab === 'seo' && (
            <ProductSeoTab
              productName={name}
              productDescription={description}
              productId={product?._id || product?.id || ''}
              originalSlug={product?.slug || ''}
              slug={slug}
              setSlug={setSlug}
              seo={seo}
              setSeo={setSeo}
              availableImages={availableImagesForSeo}
              onSlugValidityChange={setIsSlugValid}
            />
          )}

          {/* TAB 10: CERTIFICATES & LAB REPORTS */}
          {activeTab === 'certificates' && (
            <ProductCertificatesTab
              ingredientCertificates={ingredientCertificates}
              setIngredientCertificates={setIngredientCertificates}
              labTestReport={labTestReport}
              setLabTestReport={setLabTestReport}
              onError={setErrorMsg}
            />
          )}

          {/* Modal Footer Actions */}
          <div className="pt-5 border-t border-gray-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 justify-between sm:justify-start">
              {activeTab !== 'basic' && (
                <button
                  type="button"
                  onClick={() => {
                    const currentIndex = TABS.findIndex((t) => t.id === activeTab);
                    if (currentIndex > 0) setActiveTab(TABS[currentIndex - 1].id);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
              )}
              {activeTab !== TABS[TABS.length - 1].id && (
                <button
                  type="button"
                  onClick={() => {
                    const currentIndex = TABS.findIndex((t) => t.id === activeTab);
                    if (currentIndex < TABS.length - 1) setActiveTab(TABS[currentIndex + 1].id);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold text-xs font-bold hover:bg-[#025a3f] flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <span>Next Section</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, 'draft')}
                disabled={saving || !hasProductAccess}
                className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Draft'}</span>
              </button>
              <button
                type="submit"
                disabled={saving || !hasProductAccess}
                className="px-5 py-2.5 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs shadow-md hover:shadow-lg transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 text-agri-gold" />
                <span>
                  {saving
                    ? 'Saving...'
                    : (isEditing && status === 'published' ? 'Update Published' : 'Publish Product')}
                </span>
              </button>
            </div>
          </div>

        </form>

      </div>

      <ProductPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        previewData={{
          name,
          category,
          price: price || originalPrice || 0,
          originalPrice: originalPrice || price || 0,
          discountPercent,
          description,
          primaryImage,
          hoverImage,
          galleryImages,
          productVideo,
          slug,
          seo,
          status,
          stock,
          unit: `${netQuantity} ${quantityUnit}`.trim(),
          benefits: benefits.split(',').map((b) => b.trim()).filter(Boolean),
        }}
      />

      <ProductActivityModal
        isOpen={activityOpen}
        onClose={() => setActivityOpen(false)}
        productId={product?._id || product?.id || ''}
        productName={name}
      />
    </div>
  );
}
