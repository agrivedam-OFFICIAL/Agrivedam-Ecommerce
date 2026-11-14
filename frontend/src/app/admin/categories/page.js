"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import AdminHeader from '../../../components/AdminHeader';
import ConfirmModal from '../../../components/ConfirmModal';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import {
  Layers,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  X,
  ExternalLink,
  Sparkles,
  Upload
} from 'lucide-react';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [order, setOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [catRes, prodRes] = await Promise.all([
        api.getCategories(),
        api.getProducts(),
      ]);
      if (catRes.success) setCategories(catRes.categories || []);
      if (prodRes.success) setProducts(prodRes.products || []);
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
    setEditingCategory(null);
    setName('');
    setDescription('');
    setImage('');
    setOrder(categories.length.toString());
    setIsActive(true);
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setImage(res.url);
        setFeedback({ text: 'Category image uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Image upload failed', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error uploading image', type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setImage(cat.image || '');
    setOrder(cat.order?.toString() || '0');
    setIsActive(cat.isActive !== false);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      name,
      description,
      image,
      order: Number(order),
      isActive,
    };

    try {
      let res;
      if (editingCategory) {
        res = await api.updateCategory(editingCategory._id || editingCategory.id, payload);
      } else {
        res = await api.createCategory(payload);
      }

      if (res.success) {
        setFeedback({ text: editingCategory ? 'Category updated successfully!' : 'Category created successfully!', type: 'success' });
        setModalOpen(false);
        loadData();
      } else {
        setFeedback({ text: res.message || 'Error saving category', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Network request failed', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteCategory(deleteTarget.id);
      if (res.success) {
        setFeedback({ text: `Category "${deleteTarget.name}" deleted successfully!`, type: 'success' });
        setDeleteTarget(null);
        loadData();
      } else {
        setFeedback({ text: res.message || 'Failed to delete category', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error occurred while deleting category', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Category Division Manager"
        subtitle="Divide store into organic product families (Ghee, Aata, Masale, Combos)"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div>
            <h3 className="font-serif font-bold text-sm text-agri-green">Active Categories ({categories.length})</h3>
            <p className="text-xs text-gray-500">Categories dictate the main navigation and filtering for customers</p>
          </div>

          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-agri-green hover:bg-agri-green-light text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-agri-gold" />
            <span>Create New Category</span>
          </button>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-gray-500">Loading categories...</div>
          ) : (
            categories.map((cat) => {
              const count = products.filter(p => p.category.toLowerCase() === cat.name.toLowerCase()).length;
              return (
                <div
                  key={cat._id || cat.id || cat.name}
                  className="bg-white rounded-3xl border border-agri-cream-dark p-4 shadow-xs flex flex-col hover:border-agri-green/40 transition"
                >
                  <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-stone-100 mb-3 border border-agri-cream-dark">
                    {cat.image ? (
                      <Image
                        src={cat.image}
                        alt={cat.name}
                        fill
                        className="object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-100 text-stone-400">
                        <Layers className="w-8 h-8 text-stone-300 mb-1" />
                        <span className="text-[10px] font-semibold text-stone-400">No Image Uploaded</span>
                      </div>
                    )}
                    <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-xs px-2 py-0.5 rounded-full text-[10px] font-bold text-agri-green shadow">
                      {count} Products
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-serif font-bold text-base text-gray-900 truncate">{cat.name}</h4>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                        {cat.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                        title="Edit Category"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget({ id: cat._id || cat.id, name: cat.name })}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Delete Category"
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

        {/* Category Modal */}
        {modalOpen && (
          <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full border border-agri-cream-dark shadow-2xl overflow-hidden">
              <div className="bg-agri-green p-4 text-white flex items-center justify-between">
                <h3 className="font-serif font-bold text-sm">
                  {editingCategory ? 'Edit Category' : 'Create New Category'}
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Pure Desi Ghee"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe this product collection..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-gray-700">Category Image</label>
                    <span className="text-[10px] text-gray-400 font-semibold">(Optional)</span>
                  </div>

                  {image ? (
                    <div className="relative w-full h-32 rounded-2xl overflow-hidden border border-gray-200 bg-stone-50 mb-2 group">
                      <Image
                        src={image}
                        alt="Category Preview"
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                        <label className="px-3 py-1.5 bg-white text-gray-800 text-[11px] font-bold rounded-lg cursor-pointer hover:bg-gray-100 transition">
                          Change Image
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                            disabled={uploadingImage}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setImage('')}
                          className="px-3 py-1.5 bg-rose-600 text-white text-[11px] font-bold rounded-lg hover:bg-rose-700 transition"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-2 w-full h-28 border-2 border-dashed border-gray-300 hover:border-agri-gold rounded-2xl bg-stone-50 hover:bg-amber-50/30 transition cursor-pointer p-4 text-center">
                      <Upload className="w-5 h-5 text-stone-400" />
                      <div className="text-xs">
                        <span className="font-bold text-[#01422e]">
                          {uploadingImage ? 'Uploading Image...' : 'Click to Upload Category Image'}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-0.5">PNG, JPG or WebP (Optional)</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={uploadingImage}
                      />
                    </label>
                  )}
                  {uploadingImage && (
                    <p className="text-[10px] text-agri-gold font-bold mt-1 animate-pulse">
                      Uploading category photo to server...
                    </p>
                  )}
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-700">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 text-agri-green rounded"
                    />
                    <span>Active on Website</span>
                  </label>
                </div>

                <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-gray-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-agri-green text-white font-bold rounded-xl shadow cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Theme-Styled Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={!!deleteTarget}
          title="Category Delete Confirmation"
          message={`Are you sure you want to permanently delete category "${deleteTarget?.name}"? Linked products will become uncategorized.`}
          confirmText="Delete Category"
          cancelText="Cancel"
          loading={deleting}
          onConfirm={confirmDeleteCategory}
          onCancel={() => setDeleteTarget(null)}
        />
      </main>
    </>
  );
}
