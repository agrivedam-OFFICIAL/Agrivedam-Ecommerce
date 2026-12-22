"use client";

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AdminHeader from '../../../components/AdminHeader';
import ConfirmModal from '../../../components/ConfirmModal';
import AdminProductModal from '../../../components/AdminProductModal';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  Search,
  Check,
  X,
  Upload,
  Percent,
  Sparkles,
  AlertCircle,
  Download,
  Printer,
  Calculator,
  Layers,
  TrendingUp,
  Tag,
  Package,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { computeProductPricing, formatRupee } from '../../../lib/pricing';

function ProductsAdminContent() {
  const searchParams = useSearchParams();
  const shouldOpenNew = searchParams.get('action') === 'new';
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const hasProductAccess = isHead || canAccessModule('products');
  const canAddProduct = isHead || canPerformAction('products', 'add');
  const canEditProduct = isHead || canPerformAction('products', 'edit');
  const canDeleteProduct = isHead || canPerformAction('products', 'delete');
  const canExportProducts = isHead || canPerformAction('products', 'export');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'stock_calc'
  const [discountFilter, setDiscountFilter] = useState('all'); // 'all' | 'discounted' | 'regular'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'published' | 'draft'
  const [modalOpen, setModalOpen] = useState(shouldOpenNew);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });
  const [selectedVariantMap, setSelectedVariantMap] = useState({});
  const [sectionLabels, setSectionLabels] = useState({
    featured: 'Featured Products',
    bestSelling: 'Best Selling',
    newArrivals: 'New Arrival',
    trending: 'Trending Products',
    highDemand: 'High Demand Products',
  });

  const formatCompactPackLabel = (rawLabel) => {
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
  };

  const getProductVariantsList = (p) => (Array.isArray(p?.variants) ? p.variants.filter(Boolean) : []);

  const getDefaultVariantIdx = (p) => {
    const variantsList = getProductVariantsList(p);
    if (!variantsList.length) return 0;
    const found = variantsList.findIndex((v) => v?.isDefault);
    return found >= 0 ? found : 0;
  };

  const getSelectedVariantIdx = (p) => {
    const variantsList = getProductVariantsList(p);
    if (!variantsList.length) return 0;
    const pid = p?._id;
    const stored = pid && Object.prototype.hasOwnProperty.call(selectedVariantMap, pid)
      ? selectedVariantMap[pid]
      : getDefaultVariantIdx(p);
    return stored >= 0 && stored < variantsList.length ? stored : 0;
  };

  const handleVariantChange = (productId, nextIdx) => {
    if (!productId) return;
    setSelectedVariantMap((prev) => ({ ...prev, [productId]: Number(nextIdx) }));
  };

  const getProductMetrics = (p) => {
    const variantsList = getProductVariantsList(p);
    const hasVariants = variantsList.length > 0;
    const selectedIdx = getSelectedVariantIdx(p);
    const activeVariant = hasVariants ? (variantsList[selectedIdx] || variantsList[0]) : null;
    const fallbackLabel = formatCompactPackLabel(
      p?.unit || (p?.netQuantity ? `${p.netQuantity} ${p.quantityUnit || ''}` : '')
    );
    const activeVariantLabel = activeVariant
      ? formatCompactPackLabel(
          activeVariant.label ||
          `${activeVariant.weight || ''} ${activeVariant.unit || ''}`.trim() ||
          fallbackLabel
        )
      : fallbackLabel;

    const rawPrice = activeVariant?.price ?? p?.price;
    const rawOriginal = activeVariant?.originalPrice ?? p?.originalPrice;
    const rawDiscount = activeVariant?.discountPercent ?? p?.discountPercent;
    const pricing = computeProductPricing({
      price: rawPrice,
      originalPrice: rawOriginal,
      discountPercent: rawDiscount,
    });

    const dropdownVariants = hasVariants
      ? variantsList
      : (activeVariantLabel
          ? [{ label: activeVariantLabel, price: pricing.currentPrice, originalPrice: pricing.origPrice, discountPercent: pricing.discountPct, sku: p?.sku || '' }]
          : []);

    const stockNum = Number(p?.stock) || 0;
    const costNum = Number(p?.costPrice) || 0;
    const sellNum = pricing.currentPrice;
    const origNum = pricing.origPrice;
    const marginPerUnit = Math.round((sellNum - costNum) * 100) / 100;
    const itemCostVal = Math.round(stockNum * costNum * 100) / 100;
    const itemRetailVal = Math.round(stockNum * sellNum * 100) / 100;
    const itemProfit = Math.round((itemRetailVal - itemCostVal) * 100) / 100;
    const activeSku = activeVariant?.sku || p?.sku || '';

    return {
      variantsList,
      hasVariants,
      dropdownVariants,
      selectedIdx,
      activeVariant,
      activeVariantLabel,
      activeSku,
      pricing,
      sellNum,
      origNum,
      discountPct: pricing.discountPct,
      hasDiscount: pricing.hasDiscount,
      stockNum,
      costNum,
      marginPerUnit,
      itemCostVal,
      itemRetailVal,
      itemProfit,
    };
  };

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes, offerRes] = await Promise.all([
        api.getProducts('?includeDrafts=true'),
        api.getCategories(),
        api.getOfferSettings().catch(() => ({ settings: null })),
      ]);
      if (prodRes.success) setProducts((prodRes.products || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      if (catRes.success) setCategories((catRes.categories || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      if (offerRes?.success && offerRes.settings) {
        const s = offerRes.settings;
        setSectionLabels({
          featured: !s.bestsellersTitle || s.bestsellersTitle === 'Featured Bestsellers' ? 'Featured Products' : s.bestsellersTitle,
          bestSelling: s.bestSellingTitle || 'Best Selling',
          newArrivals: !s.newArrivalsTitle || s.newArrivalsTitle === 'New Arrivals Fresh Harvest' ? 'New Arrival' : s.newArrivalsTitle,
          trending: s.trendingTitle || 'Trending Products',
          highDemand: s.highDemandTitle || 'High Demand Products',
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    setModalOpen(true);
  };

  const confirmDeleteAction = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteProduct(deleteTarget.id);
      if (res.success) {
        setFeedback({ text: `Product "${deleteTarget.name}" has been deleted successfully!`, type: 'success' });
        setDeleteTarget(null);
        loadData();
      } else {
        setFeedback({ text: res.message || 'Failed to delete product', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error occurred while deleting product', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = products.filter(p => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q);

    const hasDiscount = (Number(p.discountPercent) > 0) ||
                        (Number(p.originalPrice) > Number(p.price)) ||
                        Boolean(p.isSale) ||
                        (p.badge && (p.badge.toUpperCase().includes('SALE') || p.badge.toUpperCase().includes('OFF') || p.badge.toUpperCase().includes('DISCOUNT')));

    let matchesDiscount = true;
    if (discountFilter === 'discounted') {
      matchesDiscount = hasDiscount;
    } else if (discountFilter === 'regular') {
      matchesDiscount = !hasDiscount;
    }

    const pStatus = p.status === 'draft' ? 'draft' : 'published';
    const matchesStatus = statusFilter === 'all' || statusFilter === pStatus;

    return matchesSearch && matchesDiscount && matchesStatus;
  }).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  // Stock Calculation Metrics (synced dynamically with selected weight/price variants)
  const totalStockUnits = products.reduce((acc, p) => acc + (Number(p.stock) || 0), 0);
  const totalCostValue = Math.round(products.reduce((acc, p) => acc + getProductMetrics(p).itemCostVal, 0) * 100) / 100;
  const totalRetailValue = Math.round(products.reduce((acc, p) => acc + getProductMetrics(p).itemRetailVal, 0) * 100) / 100;
  const totalEstProfit = Math.round((totalRetailValue - totalCostValue) * 100) / 100;
  const outOfStockCount = products.filter(p => Number(p.stock) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock').length;
  const onSaleCount = products.filter((p) => {
    const m = getProductMetrics(p);
    return (
      m.discountPct > 0 ||
      m.hasDiscount ||
      Boolean(p.isSale) ||
      (p.badge && (p.badge.toUpperCase().includes('SALE') || p.badge.toUpperCase().includes('OFF')))
    );
  }).length;

  const formatExcelCell = (val) => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (val instanceof Date) return val.toLocaleString('en-IN');
    if (Array.isArray(val)) {
      return val
        .map((item) => {
          if (item && typeof item === 'object') {
            return item.url || item.label || item.name || JSON.stringify(item);
          }
          return String(item ?? '');
        })
        .filter(Boolean)
        .join(' | ');
    }
    if (typeof val === 'object') return JSON.stringify(val);
    return val;
  };

  const formatDateValue = (d) => {
    if (!d) return '';
    const parsed = new Date(d);
    return Number.isNaN(parsed.getTime()) ? String(d) : parsed.toLocaleDateString('en-IN');
  };

  const handleDownloadExcel = () => {
    if (!filtered.length) {
      setFeedback({ text: 'No product data to export.', type: 'error' });
      return;
    }

    const mappedScalarKeys = new Set([
      '_id', 'id', '__v', 'name', 'slug', 'previousSlugs', 'sku', 'barcode', 'batchNumber',
      'status', 'publishedAt', 'createdAt', 'updatedAt', 'brand', 'category', 'subCategory',
      'tags', 'badge', 'section', 'isBestseller', 'isNewArrival', 'isSale', 'featured',
      'unit', 'netQuantity', 'quantityUnit', 'costPrice', 'price', 'originalPrice', 'mrp',
      'discountPercent', 'taxPercent', 'hsnCode', 'isCodAvailable', 'stock', 'minStockAlert',
      'stockStatus', 'inStock', 'variants', 'productType', 'productForm', 'packagingType',
      'countryOfOrigin', 'manufacturerName', 'fssaiLicense', 'shelfLife', 'storageInstructions',
      'manufacturingDate', 'expiryDate', 'bestBefore', 'productWeight', 'packageLength',
      'packageWidth', 'packageHeight', 'shippingClass', 'freeShipping', 'shippingCharge',
      'shortDescription', 'description', 'ingredients', 'benefits', 'usage', 'howToUse',
      'primaryImage', 'hoverImage', 'galleryImages', 'images', 'image', 'productVideo',
      'seo', 'rating', 'numReviews', 'writtenReviewCount', 'ratingDistribution', 'lastModifiedBy'
    ]);

    const extraKeys = [];
    filtered.forEach((p) => {
      Object.keys(p || {}).forEach((k) => {
        if (!mappedScalarKeys.has(k) && !extraKeys.includes(k)) {
          extraKeys.push(k);
        }
      });
    });

    // Sheet 1: Complete Product Catalog (all fields + active variant pricing/valuation)
    const catalogRows = filtered.map((p, idx) => {
      const m = getProductMetrics(p);
      const marginPct = m.sellNum > 0 ? Math.round((m.marginPerUnit / m.sellNum) * 10000) / 100 : 0;
      const statusStr = m.stockNum <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock'
        ? 'Out of Stock'
        : m.stockNum <= (Number(p.minStockAlert ?? 10))
          ? 'Low Stock'
          : 'In Stock';

      const allVariantsSummary = m.variantsList.length
        ? m.variantsList
            .map((v, vIdx) => {
              const vLbl = formatCompactPackLabel(v.label || `${v.weight || ''} ${v.unit || ''}`.trim() || `Variant ${vIdx + 1}`);
              const vp = computeProductPricing({ price: v.price ?? p.price, originalPrice: v.originalPrice ?? p.originalPrice, discountPercent: v.discountPercent ?? p.discountPercent });
              return `${vLbl}: ₹${formatRupee(vp.currentPrice)} (MRP ₹${formatRupee(vp.origPrice)}, ${vp.discountPct}% OFF${v.sku ? `, SKU: ${v.sku}` : ''}${v.isDefault ? ', Default' : ''})`;
            })
            .join(' | ')
        : (m.activeVariantLabel ? `${m.activeVariantLabel}: ₹${formatRupee(m.sellNum)}` : 'Base Unit Only');

      const row = {
        '#': idx + 1,
        'Product ID': p._id || p.id || '',
        'Product Name': p.name || '',
        'Slug': p.slug || '',
        'Previous Slugs': formatExcelCell(p.previousSlugs),
        'SKU': p.sku || '',
        'Selected Variant SKU': m.activeSku || '',
        'Barcode': p.barcode || '',
        'Batch Number': p.batchNumber || '',
        'Publish Status': p.status === 'draft' ? 'Draft' : 'Published',
        'Published At': formatDateValue(p.publishedAt),
        'Created At': formatDateValue(p.createdAt),
        'Updated At': formatDateValue(p.updatedAt),
        'Brand': p.brand || '',
        'Category': p.category || '',
        'Sub Category': p.subCategory || '',
        'Tags': formatExcelCell(p.tags),
        'Badge': p.badge || '',
        'Display Section': p.section || '',
        'Is Bestseller': p.isBestseller ? 'Yes' : 'No',
        'Is New Arrival': p.isNewArrival ? 'Yes' : 'No',
        'Is Trending': p.isTrending ? 'Yes' : 'No',
        'Is High Demand': p.isHighDemand ? 'Yes' : 'No',
        'Featured': p.featured ? 'Yes' : 'No',
        'On Sale Flag': m.discountPct > 0 || m.hasDiscount || p.isSale ? 'Yes' : 'No',
        'Selected Pack / Weight': m.activeVariantLabel || '',
        'Base Unit': p.unit || '',
        'Net Quantity': p.netQuantity ?? '',
        'Quantity Unit': p.quantityUnit || '',
        'Purchase Rate / Cost Price (₹)': m.costNum,
        'Selected Selling Price (₹)': m.sellNum,
        'Selected MRP / Original Price (₹)': m.origNum,
        'Selected Discount (%)': m.discountPct,
        'Selected Margin / Unit (₹)': m.marginPerUnit,
        'Selected Profit Margin (%)': marginPct,
        'Base Product Price (₹)': Number(p.price) || 0,
        'Base Product MRP (₹)': Number(p.originalPrice || p.mrp || p.price) || 0,
        'Base Discount (%)': Number(p.discountPercent) || 0,
        'GST / Tax (%)': Number(p.taxPercent) || 0,
        'HSN Code': p.hsnCode || '',
        'COD Available': p.isCodAvailable === false ? 'No' : 'Yes',
        'Available Stock (Units)': m.stockNum,
        'Min Stock Alert': Number(p.minStockAlert ?? 10),
        'Stock Status': statusStr,
        'In Stock Flag': m.stockNum > 0 && p.inStock !== false ? 'Yes' : 'No',
        'Total Stock Cost Value (₹)': m.itemCostVal,
        'Total Stock Retail Value (₹)': m.itemRetailVal,
        'Estimated Profit (₹)': m.itemProfit,
        'Total Pack Variants': m.variantsList.length,
        'All Pack Variants Summary': allVariantsSummary,
        'Product Type': p.productType || '',
        'Product Form': p.productForm || '',
        'Packaging Type': p.packagingType || '',
        'Country of Origin': p.countryOfOrigin || '',
        'Manufacturer Name': p.manufacturerName || '',
        'FSSAI License': p.fssaiLicense || '',
        'Shelf Life': p.shelfLife || '',
        'Storage Instructions': p.storageInstructions || '',
        'Manufacturing Date': formatDateValue(p.manufacturingDate),
        'Expiry Date': formatDateValue(p.expiryDate),
        'Best Before': p.bestBefore || '',
        'Shipping Product Weight': p.productWeight ?? '',
        'Package Length': p.packageLength ?? '',
        'Package Width': p.packageWidth ?? '',
        'Package Height': p.packageHeight ?? '',
        'Shipping Class': p.shippingClass || '',
        'Free Shipping': p.freeShipping ? 'Yes' : 'No',
        'Shipping Charge (₹)': Number(p.shippingCharge) || 0,
        'Short Description': p.shortDescription || '',
        'Full Description': p.description || '',
        'Ingredients': formatExcelCell(p.ingredients),
        'Benefits': formatExcelCell(p.benefits),
        'Usage / How To Use': formatExcelCell(p.usage || p.howToUse),
        'Primary Image URL': p.primaryImage?.url || p.images?.[0] || p.image || '',
        'Primary Image Alt': p.primaryImage?.alt || p.seo?.imageAlt || '',
        'Primary Image Fit Mode': p.primaryImage?.fitMode || '',
        'Hover Image URL': p.hoverImage?.url || '',
        'Gallery Image URLs': formatExcelCell(p.galleryImages),
        'Legacy Images URLs': formatExcelCell(p.images),
        'Video Source Type': p.productVideo?.sourceType || 'none',
        'Product Video URL': p.productVideo?.url || p.productVideo?.embedUrl || '',
        'SEO Title': p.seo?.title || '',
        'SEO Meta Description': p.seo?.metaDescription || '',
        'SEO Canonical URL': p.seo?.canonicalUrl || '',
        'SEO Social Title': p.seo?.socialTitle || '',
        'SEO Social Description': p.seo?.socialDescription || '',
        'SEO Social Image': p.seo?.socialImage || '',
        'Average Rating': Number(p.rating) || 0,
        'Total Reviews': Number(p.numReviews) || 0,
        'Written Review Count': Number(p.writtenReviewCount) || 0,
        'Last Modified By': p.lastModifiedBy?.name
          ? `${p.lastModifiedBy.name}${p.lastModifiedBy.role ? ` (${p.lastModifiedBy.role})` : ''}`
          : '',
      };

      extraKeys.forEach((k) => {
        row[k] = formatExcelCell(p[k]);
      });

      return row;
    });

    // Sheet 2: Detailed Pack / Weight Variants Breakdown
    const variantRows = [];
    filtered.forEach((p) => {
      const m = getProductMetrics(p);
      const stockNum = m.stockNum;
      const costNum = m.costNum;

      if (m.variantsList.length > 0) {
        m.variantsList.forEach((v, vIdx) => {
          const vLabel = formatCompactPackLabel(v.label || `${v.weight || ''} ${v.unit || ''}`.trim() || p.unit);
          const vp = computeProductPricing({
            price: v.price ?? p.price,
            originalPrice: v.originalPrice ?? p.originalPrice,
            discountPercent: v.discountPercent ?? p.discountPercent,
          });
          const margin = Math.round((vp.currentPrice - costNum) * 100) / 100;
          const costVal = Math.round(stockNum * costNum * 100) / 100;
          const retailVal = Math.round(stockNum * vp.currentPrice * 100) / 100;
          const profitVal = Math.round((retailVal - costVal) * 100) / 100;

          variantRows.push({
            'Product ID': p._id || p.id || '',
            'Product Name': p.name || '',
            'Category': p.category || '',
            'Variant #': vIdx + 1,
            'Pack / Weight Label': vLabel,
            'Raw Weight': v.weight ?? '',
            'Raw Unit': v.unit || '',
            'Is Default Variant': v.isDefault ? 'Yes' : 'No',
            'Currently Selected in Admin': vIdx === m.selectedIdx ? 'Yes' : 'No',
            'Variant SKU': v.sku || p.sku || '',
            'Purchase Cost Rate (₹)': costNum,
            'Selling Price (₹)': vp.currentPrice,
            'Original MRP (₹)': vp.origPrice,
            'Discount (%)': vp.discountPct,
            'Margin / Unit (₹)': margin,
            'Product Stock (Units)': stockNum,
            'Cost Valuation at Stock (₹)': costVal,
            'Retail Valuation at Stock (₹)': retailVal,
            'Est. Profit at Stock (₹)': profitVal,
          });
        });
      } else {
        variantRows.push({
          'Product ID': p._id || p.id || '',
          'Product Name': p.name || '',
          'Category': p.category || '',
          'Variant #': 1,
          'Pack / Weight Label': m.activeVariantLabel || 'Base Unit',
          'Raw Weight': p.netQuantity ?? '',
          'Raw Unit': p.quantityUnit || p.unit || '',
          'Is Default Variant': 'Yes',
          'Currently Selected in Admin': 'Yes',
          'Variant SKU': m.activeSku || '',
          'Purchase Cost Rate (₹)': costNum,
          'Selling Price (₹)': m.sellNum,
          'Original MRP (₹)': m.origNum,
          'Discount (%)': m.discountPct,
          'Margin / Unit (₹)': m.marginPerUnit,
          'Product Stock (Units)': stockNum,
          'Cost Valuation at Stock (₹)': m.itemCostVal,
          'Retail Valuation at Stock (₹)': m.itemRetailVal,
          'Est. Profit at Stock (₹)': m.itemProfit,
        });
      }
    });

    // Sheet 3: Stock Calculation & Valuation Summary (Filtered)
    const filteredStockUnits = filtered.reduce((acc, p) => acc + getProductMetrics(p).stockNum, 0);
    const filteredCostVal = Math.round(filtered.reduce((acc, p) => acc + getProductMetrics(p).itemCostVal, 0) * 100) / 100;
    const filteredRetailVal = Math.round(filtered.reduce((acc, p) => acc + getProductMetrics(p).itemRetailVal, 0) * 100) / 100;
    const filteredProfitVal = Math.round((filteredRetailVal - filteredCostVal) * 100) / 100;

    const stockSummaryRows = filtered.map((p, idx) => {
      const m = getProductMetrics(p);
      const statusStr = m.stockNum <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock'
        ? 'Out of Stock'
        : m.stockNum <= (Number(p.minStockAlert ?? 10))
          ? 'Low Stock'
          : 'In Stock';

      return {
        '#': idx + 1,
        'Product Name': p.name || '',
        'SKU': m.activeSku || '',
        'Category': p.category || '',
        'Selected Pack / Weight': m.activeVariantLabel || '-',
        'Purchase Rate / Cost (₹)': m.costNum,
        'Selling Rate / Price (₹)': m.sellNum,
        'Original MRP (₹)': m.origNum,
        'Discount (%)': m.discountPct,
        'Margin / Unit (₹)': m.marginPerUnit,
        'Available Stock (Units)': m.stockNum,
        'Stock Status': statusStr,
        'Total Cost Value (₹)': m.itemCostVal,
        'Total Retail Value (₹)': m.itemRetailVal,
        'Est. Profit (₹)': m.itemProfit,
      };
    });

    stockSummaryRows.push({
      '#': 'TOTAL',
      'Product Name': `All Filtered Products (${filtered.length})`,
      'SKU': '-',
      'Category': '-',
      'Selected Pack / Weight': '-',
      'Purchase Rate / Cost (₹)': '-',
      'Selling Rate / Price (₹)': '-',
      'Original MRP (₹)': '-',
      'Discount (%)': '-',
      'Margin / Unit (₹)': '-',
      'Available Stock (Units)': filteredStockUnits,
      'Stock Status': '-',
      'Total Cost Value (₹)': filteredCostVal,
      'Total Retail Value (₹)': filteredRetailVal,
      'Est. Profit (₹)': filteredProfitVal,
    });

    const autoFitColumns = (rows) => {
      if (!rows.length) return [];
      const keys = Object.keys(rows[0]);
      return keys.map((key) => {
        let maxLen = key.length;
        rows.forEach((r) => {
          const cellLen = String(r[key] ?? '').length;
          if (cellLen > maxLen) maxLen = cellLen;
        });
        return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
      });
    };

    const wb = XLSX.utils.book_new();
    const wsCatalog = XLSX.utils.json_to_sheet(catalogRows);
    wsCatalog['!cols'] = autoFitColumns(catalogRows);
    XLSX.utils.book_append_sheet(wb, wsCatalog, 'Products Complete Data');

    const wsVariants = XLSX.utils.json_to_sheet(variantRows);
    wsVariants['!cols'] = autoFitColumns(variantRows);
    XLSX.utils.book_append_sheet(wb, wsVariants, 'Pack Variants Pricing');

    const wsStock = XLSX.utils.json_to_sheet(stockSummaryRows);
    wsStock['!cols'] = autoFitColumns(stockSummaryRows);
    XLSX.utils.book_append_sheet(wb, wsStock, 'Stock Calculation');

    const fileName = `agrivedam_${activeTab === 'stock_calc' ? 'stock_calculation' : 'products_complete'}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName);
    setFeedback({ text: `Excel exported (${filtered.length} products, all fields & pack variants)!`, type: 'success' });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <AdminHeader
        title="Product Catalog & Pricing Manager"
        subtitle="Add, edit, view, delete products with discount percentages and automatic new amount calculation"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Print-Only Report Header */}
        <div className="hidden print:block mb-4 pb-3 border-b-2 border-gray-900">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold font-serif text-gray-900">AGRIVEDAM - Product Catalog & Pricing Report</h1>
              <p className="text-xs text-gray-600">Official Inventory & Pricing Directory • Export Date: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
            <div className="text-right text-xs text-gray-600 font-mono">
              Total Products: {filtered.length}
            </div>
          </div>
        </div>

        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* Top Summary Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 print:grid-cols-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Total Catalog Products
            </span>
            <span className="text-xl sm:text-2xl font-serif font-bold text-[#01422e]">
              {products.length}
            </span>
            <span className="text-[11px] text-gray-500 block mt-1">Unique item listings</span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Total Stock Quantity
            </span>
            <span className="text-xl sm:text-2xl font-serif font-bold text-[#01422e]">
              {totalStockUnits} <span className="text-xs font-sans font-medium text-gray-600">units</span>
            </span>
            <span className="text-[11px] text-amber-700 block mt-1 font-semibold">
              {outOfStockCount > 0 ? `${outOfStockCount} Out of Stock` : 'All items in stock'}
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Total Cost Investment
            </span>
            <span className="text-xl sm:text-2xl font-serif font-bold text-amber-900">
              ₹{formatRupee(totalCostValue)}
            </span>
            <span className="text-[11px] text-gray-500 block mt-1">Based on purchase rate</span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Total Retail Valuation
            </span>
            <span className="text-xl sm:text-2xl font-serif font-bold text-emerald-800">
              ₹{formatRupee(totalRetailValue)}
            </span>
            <span className="text-[11px] text-emerald-700 block mt-1 font-semibold">
              Est. Profit: ₹{formatRupee(totalEstProfit)}
            </span>
          </div>
        </div>

        {/* Navigation Tabs: Product Catalog vs Stock Calculation (Positioned Below the Metric Cards) */}
        <div className="flex items-center gap-2 border-b border-[#dfcbba] pb-3 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-[#01422e] text-agri-gold shadow-xs'
                : 'bg-white text-gray-700 hover:bg-[#f5efe6] border border-[#dfcbba]'
            }`}
          >
            <Layers className="w-4 h-4 text-agri-gold" />
            <span>Product Catalog ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stock_calc')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'stock_calc'
                ? 'bg-[#01422e] text-agri-gold shadow-xs'
                : 'bg-white text-gray-700 hover:bg-[#f5efe6] border border-[#dfcbba]'
            }`}
          >
            <Calculator className="w-4 h-4 text-agri-gold" />
            <span>Stock Calculation</span>
          </button>
        </div>

        {/* Action bar: Search + Filter Dropdown + Print & CSV Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs print:hidden">
          <div className="flex items-center gap-3 flex-1 flex-wrap sm:flex-nowrap">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products by name, category, or SKU..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
              />
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            </div>

            {/* Filter Dropdown */}
            <div className="relative flex items-center gap-2 flex-shrink-0">
              <label htmlFor="discountFilterSelect" className="text-xs font-bold text-gray-700 flex items-center gap-1 whitespace-nowrap">
                <Tag className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Filter:</span>
              </label>
              <select
                id="discountFilterSelect"
                value={discountFilter}
                onChange={(e) => setDiscountFilter(e.target.value)}
                className="py-2 pl-3 pr-8 text-xs font-bold bg-[#fcfbf9] text-gray-800 border border-[#dfcbba] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#01422e] cursor-pointer shadow-2xs"
              >
                <option value="all">All Products ({products.length})</option>
                <option value="discounted">Discount / On Sale ({onSaleCount})</option>
                <option value="regular">Without Discount ({products.length - onSaleCount})</option>
              </select>

              <select
                id="statusFilterSelect"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-2 pl-3 pr-7 text-xs font-bold bg-[#fcfbf9] text-gray-800 border border-[#dfcbba] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#01422e] cursor-pointer shadow-2xs"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published ({products.filter((p) => p.status !== 'draft').length})</option>
                <option value="draft">Drafts ({products.filter((p) => p.status === 'draft').length})</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap justify-between sm:justify-end">
            {canExportProducts && (
              <button
                onClick={handleDownloadExcel}
                className="p-2 sm:px-3 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Download Complete Excel (.xlsx)"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">Download Excel</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="p-2 sm:px-3 sm:py-2 bg-[#f5efe6] hover:bg-[#ebdcc8] text-[#01422e] border border-[#dfcbba] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Print Report"
            >
              <Printer className="w-3.5 h-3.5 text-agri-gold-dark" />
              <span className="hidden sm:inline">Print</span>
            </button>

            {canAddProduct && (
              <button
                onClick={openAddModal}
                className="px-4 py-2 bg-agri-green hover:bg-agri-green-light text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-agri-gold" />
                <span>Add New Product</span>
              </button>
            )}
          </div>
        </div>

        {/* SECTION 1: PRODUCT CATALOG (Grid View) */}
        {activeTab === 'catalog' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
            {loading ? (
              <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-3xl border border-agri-cream-dark">
                Loading products...
              </div>
            ) : filtered.length === 0 ? (
              <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-3xl border border-agri-cream-dark">
                No products found matching your filter criteria.
              </div>
            ) : (
              filtered.map((prod) => {
                const m = getProductMetrics(prod);
                const isOutOfStock = m.stockNum <= 0 || prod.inStock === false || prod.stockStatus === 'Out of Stock';
                const isDraft = prod.status === 'draft';
                const minAlert = Number(prod.minStockAlert ?? 10);
                const cardImg = prod.primaryImage?.url || prod.images?.[0] || prod.image || '/logo.png';
                const cardFit = prod.primaryImage?.fitMode === 'cover' ? 'object-cover' : 'object-contain p-1.5 bg-white';
                return (
                  <div
                    key={prod._id || prod.id}
                    className={`bg-white rounded-2xl border p-3 shadow-xs flex flex-col justify-between transition ${isDraft ? 'border-amber-300 bg-amber-50/20' : 'border-agri-cream-dark hover:border-agri-green/40'}`}
                  >
                    <div>
                      {/* Product Image */}
                      <div className="relative w-full h-32 sm:h-36 rounded-xl overflow-hidden bg-[#ece8e0] mb-2.5 border border-agri-cream-dark">
                        <img
                          src={cardImg}
                          alt={prod.primaryImage?.alt || prod.seo?.imageAlt || prod.name}
                          className={`${cardFit} object-center w-full h-full ${isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''}`}
                        />
                        {isOutOfStock && (
                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center p-2 pointer-events-none">
                            <span className="bg-red-600 text-white text-[10px] sm:text-xs font-extrabold px-3 py-1.5 rounded-full shadow-lg uppercase tracking-wider border border-white/40">
                              Out of Stock
                            </span>
                          </div>
                        )}
                        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                          {isDraft && (
                            <span className="bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow uppercase">
                              Draft
                            </span>
                          )}
                          {m.discountPct > 0 && (
                            <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow">
                              {m.discountPct}% OFF
                            </span>
                          )}
                          {prod.badge && (
                            <span className="bg-agri-gold text-agri-green font-bold px-2 py-0.5 rounded-full text-[10px] shadow">
                              {prod.badge}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Metadata row with In-Stock / Out-of-Stock Status */}
                      <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                        <span className="text-[10px] font-bold text-agri-green bg-agri-cream/40 px-2 py-0.5 rounded-full">
                          {prod.category}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            isOutOfStock
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : m.stockNum <= minAlert
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {isOutOfStock ? 'Out of Stock' : 'In Stock'}
                        </span>
                        {m.activeVariantLabel && (
                          <span className="text-[10px] text-gray-500 font-medium">{m.activeVariantLabel}</span>
                        )}
                        {(prod.section === 'featured' || ((!prod.section || prod.section === 'standard') && prod.featured)) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-sky-100 text-sky-900 border border-sky-300 font-bold px-1.5 py-0.5 rounded">
                            ⭐ {sectionLabels.featured}
                          </span>
                        )}
                        {(prod.section === 'bestseller' || ((!prod.section || prod.section === 'standard') && prod.isBestseller)) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 font-bold px-1.5 py-0.5 rounded">
                            🏆 {sectionLabels.bestSelling}
                          </span>
                        )}
                        {(prod.section === 'new_arrival' || ((!prod.section || prod.section === 'standard') && prod.isNewArrival)) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold px-1.5 py-0.5 rounded">
                            🌾 {sectionLabels.newArrivals}
                          </span>
                        )}
                        {(prod.section === 'trending' || ((!prod.section || prod.section === 'standard') && prod.isTrending)) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-rose-100 text-rose-900 border border-rose-300 font-bold px-1.5 py-0.5 rounded">
                            📈 {sectionLabels.trending}
                          </span>
                        )}
                        {(prod.section === 'high_demand' || ((!prod.section || prod.section === 'standard') && prod.isHighDemand)) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-orange-100 text-orange-900 border border-orange-300 font-bold px-1.5 py-0.5 rounded">
                            🔥 {sectionLabels.highDemand}
                          </span>
                        )}
                        {prod.section === 'both' && (
                          <span className="text-[9px] bg-purple-100 text-purple-900 border border-purple-300 font-bold px-1.5 py-0.5 rounded">
                            ⚡ All Sections
                          </span>
                        )}
                      </div>

                      {/* Product Name with Stock Quantity in parentheses right next to name */}
                      <h4 className="font-serif font-bold text-sm text-gray-900 line-clamp-2 leading-snug">
                        {prod.name}{' '}
                        <span className="font-sans font-extrabold text-[10px] text-[#01422e] bg-[#f5efe6] px-1.5 py-0.5 rounded-md border border-[#dfcbba] whitespace-nowrap inline-block">
                          ({prod.stock || 0} units)
                        </span>
                      </h4>

                      {/* Weight & Price Variant Dropdown (matching customer ProductCard) */}
                      {m.dropdownVariants.length > 0 && (
                        <div className="mt-2 relative" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={`Select pack weight for ${prod.name}`}
                            value={m.selectedIdx}
                            onChange={(e) => handleVariantChange(prod._id || prod.id, Number(e.target.value))}
                            className="w-full appearance-none rounded-lg border border-[#2d5a43]/50 bg-[#fcfbf9] px-2.5 py-1.5 pr-7 text-[11px] font-bold text-[#01422e] focus:border-[#01422e] focus:outline-none focus:ring-1 focus:ring-[#01422e] cursor-pointer"
                          >
                            {m.dropdownVariants.map((v, vIdx) => {
                              const vLabel = formatCompactPackLabel(
                                v.label || `${v.weight || ''} ${v.unit || ''}`.trim() || prod.unit
                              );
                              const vPricing = computeProductPricing({
                                price: v.price ?? prod.price,
                                originalPrice: v.originalPrice ?? prod.originalPrice,
                                discountPercent: v.discountPercent ?? prod.discountPercent,
                              });
                              return (
                                <option key={v._id || vIdx} value={vIdx}>
                                  {vLabel ? `${vLabel} — ₹${formatRupee(vPricing.currentPrice)}` : `₹${formatRupee(vPricing.currentPrice)}`}
                                </option>
                              );
                            })}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#01422e] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 mt-2.5 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-agri-green text-sm">
                          ₹{formatRupee(m.sellNum)}
                        </span>
                        {m.origNum > m.sellNum && (
                          <span className="text-[11px] font-semibold text-gray-400 line-through">
                            ₹{formatRupee(m.origNum)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isDraft && (
                          <Link
                            href={`/products/${prod.slug || prod._id || prod.id}`}
                            target="_blank"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-agri-green hover:bg-agri-cream/40"
                            title="View on store"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                        {canEditProduct && (
                          <button
                            onClick={() => openEditModal(prod)}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {canDeleteProduct && (
                          <button
                            onClick={() => setDeleteTarget({ id: prod._id || prod.id, name: prod.name })}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* SECTION 2: STOCK CALCULATION (Read-only Table View) */}
        {activeTab === 'stock_calc' && (
          <div className="space-y-6">
            {/* Stock Summary Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 print:grid-cols-4">
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                  Total Catalog Products
                </span>
                <span className="text-xl sm:text-2xl font-sans font-bold tabular-nums text-[#01422e]">
                  {products.length}
                </span>
                <span className="text-[11px] text-gray-500 block mt-1">Unique item listings</span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                  Total Stock Quantity
                </span>
                <span className="text-xl sm:text-2xl font-sans font-bold tabular-nums text-[#01422e]">
                  {totalStockUnits} <span className="text-xs font-sans font-medium text-gray-600">units</span>
                </span>
                <span className="text-[11px] text-amber-700 block mt-1 font-semibold">
                  {outOfStockCount > 0 ? `${outOfStockCount} Out of Stock` : 'All items in stock'}
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                  Total Cost Investment
                </span>
                <span className="text-xl sm:text-2xl font-sans font-bold tabular-nums text-amber-900">
                  ₹{formatRupee(totalCostValue)}
                </span>
                <span className="text-[11px] text-gray-500 block mt-1">Based on purchase rate</span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                  Total Retail Valuation
                </span>
                <span className="text-xl sm:text-2xl font-sans font-bold tabular-nums text-emerald-800">
                  ₹{formatRupee(totalRetailValue)}
                </span>
                <span className="text-[11px] text-emerald-700 block mt-1 font-semibold">
                  Est. Profit: ₹{formatRupee(totalEstProfit)}
                </span>
              </div>
            </div>

            {/* Stock Calculation Table */}
            <div className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs">
              {/* Mobile Swipe Hint */}
              <div className="sm:hidden flex items-center justify-between px-4 py-2 bg-[#fbf8f5] text-[10px] text-stone-500 border-b border-[#dfcbba]/40 print:hidden">
                <span>Swipe sideways to view full calculation table</span>
                <span className="font-mono text-xs text-agri-gold">⟷</span>
              </div>

              {/* Table Container: Auto scroll after ~10 rows (580px) with sticky header */}
              <div className="overflow-x-auto max-h-[580px] overflow-y-auto scrollbar-thin print:max-h-none print:overflow-visible">
                <table className="w-full text-left text-xs min-w-[1020px] whitespace-nowrap border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#f5efe6] text-gray-700 border-b border-[#dfcbba] shadow-2xs">
                    <tr>
                      <th className="py-3 px-3 font-bold w-10 text-center">#</th>
                      <th className="py-3 px-4 font-bold">Product Name</th>
                      <th className="py-3 px-4 font-bold">Category</th>
                      <th className="py-3 px-4 font-bold">Pack / Weight</th>
                      <th className="py-3 px-4 font-bold text-right">Purchase Rate (Cost)</th>
                      <th className="py-3 px-4 font-bold text-right">Selling Rate (Price)</th>
                      <th className="py-3 px-4 font-bold text-right">Margin / Unit</th>
                      <th className="py-3 px-4 font-bold text-center">Available Stock</th>
                      <th className="py-3 px-4 font-bold text-center">Stock Status</th>
                      <th className="py-3 px-4 font-bold text-right">Total Cost Value</th>
                      <th className="py-3 px-4 font-bold text-right">Total Retail Value</th>
                      <th className="py-3 px-4 font-bold text-right">Est. Profit</th>
                      <th className="py-3 px-3 font-bold text-center print:hidden">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr>
                        <td colSpan="13" className="py-12 text-center text-gray-500">
                          Calculating stock and valuation data...
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td colSpan="13" className="py-12 text-center text-gray-500">
                          No products found matching your filter.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((p, idx) => {
                        const m = getProductMetrics(p);
                        const isOutOfStock = m.stockNum <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock';
                        const minAlert = Number(p.minStockAlert ?? 10);

                        return (
                          <tr key={p._id || p.id} className="hover:bg-[#fcfbf9] transition">
                            <td className="py-3 px-3 text-center text-gray-400 font-mono text-[11px]">
                              {idx + 1}
                            </td>

                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-[#f5efe6] border border-gray-200 flex-shrink-0">
                                  <img
                                    src={p.primaryImage?.url || p.images?.[0] || p.image || '/logo.png'}
                                    alt={p.name}
                                    className="object-cover w-full h-full"
                                  />
                                </div>
                                <div>
                                  <span className="font-bold text-gray-900 block max-w-[200px] truncate">
                                    {p.name}
                                  </span>
                                  {m.activeSku && (
                                    <span className="text-[10px] font-mono text-gray-400 block">
                                      SKU: {m.activeSku}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-4">
                              <span className="text-[11px] font-semibold text-[#01422e] bg-[#f5efe6] px-2 py-0.5 rounded-full border border-[#dfcbba]/70">
                                {p.category}
                              </span>
                            </td>

                            <td className="py-3 px-4">
                              {m.dropdownVariants.length > 0 ? (
                                <div className="relative min-w-[140px]">
                                  <select
                                    aria-label={`Select pack weight for ${p.name} in stock calculation`}
                                    value={m.selectedIdx}
                                    onChange={(e) => handleVariantChange(p._id || p.id, Number(e.target.value))}
                                    className="w-full appearance-none rounded-lg border border-[#2d5a43]/50 bg-[#fcfbf9] px-2.5 py-1 pr-6 text-[11px] font-bold text-[#01422e] focus:border-[#01422e] focus:outline-none focus:ring-1 focus:ring-[#01422e] cursor-pointer"
                                  >
                                    {m.dropdownVariants.map((v, vIdx) => {
                                      const vLabel = formatCompactPackLabel(
                                        v.label || `${v.weight || ''} ${v.unit || ''}`.trim() || p.unit
                                      );
                                      const vPricing = computeProductPricing({
                                        price: v.price ?? p.price,
                                        originalPrice: v.originalPrice ?? p.originalPrice,
                                        discountPercent: v.discountPercent ?? p.discountPercent,
                                      });
                                      return (
                                        <option key={v._id || vIdx} value={vIdx}>
                                          {vLabel ? `${vLabel} — ₹${formatRupee(vPricing.currentPrice)}` : `₹${formatRupee(vPricing.currentPrice)}`}
                                        </option>
                                      );
                                    })}
                                  </select>
                                  <ChevronDown className="w-3 h-3 text-[#01422e] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                                </div>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-semibold text-gray-800">
                              ₹{formatRupee(m.costNum)}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-bold text-[#01422e]">
                              ₹{formatRupee(m.sellNum)}
                              {m.origNum > m.sellNum && (
                                <span className="text-[10px] text-gray-400 line-through block font-normal">
                                  ₹{formatRupee(m.origNum)}
                                </span>
                              )}
                            </td>

                            <td className={`py-3 px-4 text-right font-mono font-semibold ${m.marginPerUnit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                              {m.marginPerUnit >= 0 ? `+₹${formatRupee(m.marginPerUnit)}` : `-₹${formatRupee(Math.abs(m.marginPerUnit))}`}
                            </td>

                            <td className="py-3 px-4 text-center">
                              <span className="font-mono font-bold text-xs text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md">
                                {m.stockNum} units
                              </span>
                            </td>

                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  isOutOfStock
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : m.stockNum <= minAlert
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                {isOutOfStock ? 'Out of Stock' : m.stockNum <= minAlert ? 'Low Stock' : 'In Stock'}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-gray-700 font-semibold">
                              ₹{formatRupee(m.itemCostVal)}
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-[#01422e] font-bold">
                              ₹{formatRupee(m.itemRetailVal)}
                            </td>

                            <td className={`py-3 px-4 text-right font-mono font-bold ${m.itemProfit >= 0 ? 'text-emerald-800' : 'text-red-700'}`}>
                              ₹{formatRupee(m.itemProfit)}
                            </td>

                            <td className="py-3 px-3 text-center print:hidden">
                              {canEditProduct && (
                                <button
                                  onClick={() => openEditModal(p)}
                                  className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                                  title="Edit in Catalog"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot className="bg-[#f5efe6] font-bold text-gray-800 border-t-2 border-[#dfcbba]">
                    <tr>
                      <td colSpan="4" className="py-3 px-4 text-left">
                        Total ({filtered.length} products)
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        -
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        -
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        -
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-xs">
                        {filtered.reduce((acc, p) => acc + getProductMetrics(p).stockNum, 0)} units
                      </td>
                      <td className="py-3 px-4 text-center">
                        -
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-900">
                        ₹{formatRupee(Math.round(filtered.reduce((acc, p) => acc + getProductMetrics(p).itemCostVal, 0) * 100) / 100)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#01422e]">
                        ₹{formatRupee(Math.round(filtered.reduce((acc, p) => acc + getProductMetrics(p).itemRetailVal, 0) * 100) / 100)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-800">
                        ₹{formatRupee(Math.round(filtered.reduce((acc, p) => acc + getProductMetrics(p).itemProfit, 0) * 100) / 100)}
                      </td>
                      <td className="py-3 px-3 print:hidden"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Product Modal */}
        <AdminProductModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={(msg) => {
            setFeedback({ text: msg, type: 'success' });
            loadData();
          }}
          product={editingProduct}
          categories={categories}
        />
        {/* Theme-Styled Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={!!deleteTarget}
          title="Product Delete Confirmation"
          message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? This action cannot be undone.`}
          confirmText="Delete Product"
          cancelText="Cancel"
          loading={deleting}
          onConfirm={confirmDeleteAction}
          onCancel={() => setDeleteTarget(null)}
        />
      </main>
    </>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading product manager...</div>}>
      <ProductsAdminContent />
    </Suspense>
  );
}
