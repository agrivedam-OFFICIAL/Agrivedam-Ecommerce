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
  AlertCircle
} from 'lucide-react';

function ProductsAdminContent() {
  const searchParams = useSearchParams();
  const shouldOpenNew = searchParams.get('action') === 'new';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(shouldOpenNew);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
      ]);
      if (prodRes.success) setProducts(prodRes.products || []);
      if (catRes.success) setCategories(catRes.categories || []);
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

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <AdminHeader
        title="Product Catalog & Pricing Manager"
        subtitle="Add, edit, view, delete products with discount percentages and automatic new amount calculation"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* Action bar: Search + Add Product Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products by name or category..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
            />
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          </div>

          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-agri-green hover:bg-agri-green-light text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-agri-gold" />
            <span>Add New Product</span>
          </button>
        </div>

        {/* Products Grid (4 per row with full uncropped images) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-3xl border border-agri-cream-dark">
              Loading products...
            </div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-3xl border border-agri-cream-dark">
              No products found.
            </div>
          ) : (
            filtered.map((prod) => {
              const isOutOfStock = Number(prod.stock) <= 0 || prod.inStock === false || prod.stockStatus === 'Out of Stock';
              const minAlert = Number(prod.minStockAlert ?? 10);
              return (
              <div
                key={prod._id || prod.id}
                className="bg-white rounded-3xl border border-agri-cream-dark p-4 shadow-xs flex flex-col justify-between hover:border-agri-green/40 transition"
              >
                <div>
                  <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-[#ece8e0] mb-3 border border-agri-cream-dark">
                    <img
                      src={prod.images?.[0] || prod.image || '/logo.png'}
                      alt={prod.name}
                      className={`object-cover object-center w-full h-full ${isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''}`}
                    />
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center p-2 pointer-events-none">
                        <span className="bg-red-600 text-white text-[10px] sm:text-xs font-extrabold px-3 py-1.5 rounded-full shadow-lg uppercase tracking-wider border border-white/40">
                          Out of Stock
                        </span>
                      </div>
                    )}
                    <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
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
                    <div className="absolute top-2 right-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow bg-white/95 ${
                          isOutOfStock
                            ? 'text-red-700'
                            : Number(prod.stock) > minAlert
                              ? 'text-emerald-800'
                              : 'text-amber-700 animate-pulse'
                        }`}
                      >
                        {isOutOfStock ? 'Out of Stock (0)' : `${prod.stock} units`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span className="text-[10px] font-bold text-agri-green bg-agri-cream/40 px-2 py-0.5 rounded-full">
                      {prod.category}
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

                  <h4 className="font-serif font-bold text-base text-gray-900 line-clamp-2 leading-snug">
                    {prod.name}
                  </h4>
                </div>

                <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-agri-green text-base">
                      ₹{prod.price}
                    </span>
                    {prod.originalPrice > prod.price && (
                      <span className="text-xs font-semibold text-gray-400 line-through">
                        ₹{prod.originalPrice}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/products/${prod._id || prod.id || prod.slug}`}
                      target="_blank"
                      className="p-1.5 rounded-lg text-gray-400 hover:text-agri-green hover:bg-agri-cream/40"
                      title="View on store"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => openEditModal(prod)}
                      className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                      title="Edit Product"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: prod._id || prod.id, name: prod.name })}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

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
