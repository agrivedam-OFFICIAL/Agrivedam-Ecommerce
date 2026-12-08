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
  RefreshCw
} from 'lucide-react';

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

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        api.getProducts('?includeDrafts=true'),
        api.getCategories(),
      ]);
      if (prodRes.success) setProducts((prodRes.products || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      if (catRes.success) setCategories((catRes.categories || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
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

  // Stock Calculation Metrics
  const totalStockUnits = products.reduce((acc, p) => acc + (Number(p.stock) || 0), 0);
  const totalCostValue = Math.round(products.reduce((acc, p) => acc + ((Number(p.stock) || 0) * (Number(p.costPrice) || 0)), 0) * 100) / 100;
  const totalRetailValue = Math.round(products.reduce((acc, p) => acc + ((Number(p.stock) || 0) * (Number(p.price) || 0)), 0) * 100) / 100;
  const totalEstProfit = Math.round((totalRetailValue - totalCostValue) * 100) / 100;
  const outOfStockCount = products.filter(p => Number(p.stock) <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock').length;
  const onSaleCount = products.filter(p => (Number(p.discountPercent) > 0) || (Number(p.originalPrice) > Number(p.price)) || Boolean(p.isSale) || (p.badge && (p.badge.toUpperCase().includes('SALE') || p.badge.toUpperCase().includes('OFF')))).length;

  const handleDownloadCSV = () => {
    if (!filtered.length) {
      alert('No product data to export.');
      return;
    }

    const headers = [
      'Product Name',
      'SKU',
      'Category',
      'Cost Price (Purchase Rate)',
      'Selling Price (Sale Rate)',
      'MRP Price',
      'Discount %',
      'Available Stock',
      'Stock Status',
      'Total Stock Cost Value',
      'Total Stock Retail Value',
      'Est. Total Profit'
    ];
    const rows = filtered.map((p) => {
      const stockNum = Number(p.stock) || 0;
      const costNum = Number(p.costPrice) || 0;
      const sellNum = Number(p.price) || 0;
      const costVal = stockNum * costNum;
      const retailVal = stockNum * sellNum;
      const profitVal = retailVal - costVal;
      const statusStr = stockNum <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock' ? 'Out of Stock' : 'In Stock';

      return [
        `"${(p.name || '').replace(/"/g, '""')}"`,
        `"${(p.sku || '').replace(/"/g, '""')}"`,
        `"${(p.category || '').replace(/"/g, '""')}"`,
        `"${costNum}"`,
        `"${sellNum}"`,
        `"${p.originalPrice || p.mrp || sellNum}"`,
        `"${p.discountPercent || 0}"`,
        `"${stockNum}"`,
        `"${statusStr}"`,
        `"${costVal}"`,
        `"${retailVal}"`,
        `"${profitVal}"`
      ];
    });

    const reportTitle = activeTab === 'stock_calc'
      ? `"AGRIVEDAM - STOCK CALCULATION & VALUATION REPORT (Exported on ${new Date().toLocaleDateString('en-IN')})"`
      : `"AGRIVEDAM - PRODUCT CATALOG & PRICING REPORT (Exported on ${new Date().toLocaleDateString('en-IN')})"`;
    const csvContent = 'data:text/csv;charset=utf-8,' + [reportTitle, '', headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agrivedam_${activeTab === 'stock_calc' ? 'stock_calc' : 'products'}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
              ₹{totalCostValue.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-gray-500 block mt-1">Based on purchase rate</span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
              Total Retail Valuation
            </span>
            <span className="text-xl sm:text-2xl font-serif font-bold text-emerald-800">
              ₹{totalRetailValue.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-emerald-700 block mt-1 font-semibold">
              Est. Profit: ₹{totalEstProfit.toLocaleString('en-IN')}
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
                onClick={handleDownloadCSV}
                className="p-2 sm:px-3 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Download CSV"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span className="hidden sm:inline">Download CSV</span>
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
                const isOutOfStock = Number(prod.stock) <= 0 || prod.inStock === false || prod.stockStatus === 'Out of Stock';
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
                          {prod.discountPercent > 0 && (
                            <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow">
                              {prod.discountPercent}% OFF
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
                              : Number(prod.stock) <= minAlert
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {isOutOfStock ? 'Out of Stock' : 'In Stock'}
                        </span>
                        {prod.unit && (
                          <span className="text-[10px] text-gray-500 font-medium">{prod.unit}</span>
                        )}
                        {(prod.section === 'bestseller' || prod.isBestseller) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 font-bold px-1.5 py-0.5 rounded">
                            🏆 Bestseller
                          </span>
                        )}
                        {(prod.section === 'new_arrival' || prod.isNewArrival) && prod.section !== 'both' && (
                          <span className="text-[9px] bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold px-1.5 py-0.5 rounded">
                            🌾 New Arrival
                          </span>
                        )}
                        {prod.section === 'both' && (
                          <span className="text-[9px] bg-purple-100 text-purple-900 border border-purple-300 font-bold px-1.5 py-0.5 rounded">
                            ⚡ Both Sections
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
                    </div>

                    <div className="pt-2.5 mt-2.5 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-bold text-agri-green text-sm">
                          ₹{prod.price}
                        </span>
                        {prod.originalPrice > prod.price && (
                          <span className="text-[11px] font-semibold text-gray-400 line-through">
                            ₹{prod.originalPrice}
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
                  ₹{totalCostValue.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-gray-500 block mt-1">Based on purchase rate</span>
              </div>

              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dfcbba] shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1">
                  Total Retail Valuation
                </span>
                <span className="text-xl sm:text-2xl font-sans font-bold tabular-nums text-emerald-800">
                  ₹{totalRetailValue.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-emerald-700 block mt-1 font-semibold">
                  Est. Profit: ₹{totalEstProfit.toLocaleString('en-IN')}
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
                <table className="w-full text-left text-xs min-w-[900px] whitespace-nowrap border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#f5efe6] text-gray-700 border-b border-[#dfcbba] shadow-2xs">
                    <tr>
                      <th className="py-3 px-3 font-bold w-10 text-center">#</th>
                      <th className="py-3 px-4 font-bold">Product Name</th>
                      <th className="py-3 px-4 font-bold">Category</th>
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
                        <td colSpan="12" className="py-12 text-center text-gray-500">
                          Calculating stock and valuation data...
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td colSpan="12" className="py-12 text-center text-gray-500">
                          No products found matching your filter.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((p, idx) => {
                        const stockNum = Number(p.stock) || 0;
                        const costNum = Number(p.costPrice) || 0;
                        const sellNum = Number(p.price) || 0;
                        const marginPerUnit = sellNum - costNum;
                        const itemCostVal = stockNum * costNum;
                        const itemRetailVal = stockNum * sellNum;
                        const itemProfit = itemRetailVal - itemCostVal;
                        const isOutOfStock = stockNum <= 0 || p.inStock === false || p.stockStatus === 'Out of Stock';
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
                                    src={p.images?.[0] || p.image || '/logo.png'}
                                    alt={p.name}
                                    className="object-cover w-full h-full"
                                  />
                                </div>
                                <div>
                                  <span className="font-bold text-gray-900 block max-w-[200px] truncate">
                                    {p.name}
                                  </span>
                                  {p.sku && (
                                    <span className="text-[10px] font-mono text-gray-400 block">
                                      SKU: {p.sku}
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

                            <td className="py-3 px-4 text-right font-mono font-semibold text-gray-800">
                              ₹{costNum}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-bold text-[#01422e]">
                              ₹{sellNum}
                              {p.originalPrice > p.price && (
                                <span className="text-[10px] text-gray-400 line-through block font-normal">
                                  ₹{p.originalPrice}
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                              +₹{marginPerUnit}
                            </td>

                            <td className="py-3 px-4 text-center">
                              <span className="font-mono font-bold text-xs text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md">
                                {stockNum} units
                              </span>
                            </td>

                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  isOutOfStock
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : stockNum <= minAlert
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                {isOutOfStock ? 'Out of Stock' : stockNum <= minAlert ? 'Low Stock' : 'In Stock'}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-gray-700 font-semibold">
                              ₹{itemCostVal.toLocaleString('en-IN')}
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-[#01422e] font-bold">
                              ₹{itemRetailVal.toLocaleString('en-IN')}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-800">
                              ₹{itemProfit.toLocaleString('en-IN')}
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
                      <td colSpan="3" className="py-3 px-4 text-left">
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
                        {filtered.reduce((acc, p) => acc + (Number(p.stock) || 0), 0)} units
                      </td>
                      <td className="py-3 px-4 text-center">
                        -
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-900">
                        ₹{filtered.reduce((acc, p) => acc + ((Number(p.stock) || 0) * (Number(p.costPrice) || 0)), 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#01422e]">
                        ₹{filtered.reduce((acc, p) => acc + ((Number(p.stock) || 0) * (Number(p.price) || 0)), 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-800">
                        ₹{filtered.reduce((acc, p) => acc + (((Number(p.price) || 0) - (Number(p.costPrice) || 0)) * (Number(p.stock) || 0)), 0).toLocaleString('en-IN')}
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
