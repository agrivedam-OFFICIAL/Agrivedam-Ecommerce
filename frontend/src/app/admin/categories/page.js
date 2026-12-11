"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import AdminHeader from '../../../components/AdminHeader';
import ConfirmModal from '../../../components/ConfirmModal';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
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
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewCat = isHead || canAccessModule('products');
  const canAddCat = isHead || canPerformAction('products', 'add');
  const canEditCat = isHead || canPerformAction('products', 'edit');
  const canDeleteCat = isHead || canPerformAction('products', 'delete');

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

  // Editable "All Products" Card State (persisted via Offer Settings)
  const DEFAULT_ALL_CAT_TITLE = 'All Products';
  const DEFAULT_ALL_CAT_IMAGE = 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=85';
  const [allCatModalOpen, setAllCatModalOpen] = useState(false);
  const [allCatTitle, setAllCatTitle] = useState(DEFAULT_ALL_CAT_TITLE);
  const [allCatImage, setAllCatImage] = useState(DEFAULT_ALL_CAT_IMAGE);
  const [savingAllCat, setSavingAllCat] = useState(false);
  const [uploadingAllCatImage, setUploadingAllCatImage] = useState(false);

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [order, setOrder] = useState('0');
  const [subcategories, setSubcategories] = useState([]);
  const [subcatInput, setSubcatInput] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [catRes, prodRes, offerRes] = await Promise.all([
        api.getCategories(),
        api.getProducts(),
        api.getOfferSettings(),
      ]);
      if (catRes.success) setCategories((catRes.categories || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      if (prodRes.success) setProducts((prodRes.products || []).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
      if (catRes?.success && catRes?.allCategoryCard) {
        setAllCatTitle(catRes.allCategoryCard.title || DEFAULT_ALL_CAT_TITLE);
        setAllCatImage(catRes.allCategoryCard.image || DEFAULT_ALL_CAT_IMAGE);
      } else if (offerRes?.success && offerRes?.settings) {
        setAllCatTitle(offerRes.settings.allCategoryTitle || DEFAULT_ALL_CAT_TITLE);
        setAllCatImage(offerRes.settings.allCategoryImage || DEFAULT_ALL_CAT_IMAGE);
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
    setEditingCategory(null);
    setName('');
    setDescription('');
    setImage('');
    setOrder(categories.length.toString());
    setSubcategories([]);
    setSubcatInput('');
    setIsActive(true);
    setModalOpen(true);
  };

  const handleAddSubcategory = () => {
    const trimmed = subcatInput.trim();
    if (!trimmed) return;
    if (subcategories.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback({ text: 'This subcategory already exists in this category.', type: 'error' });
      return;
    }
    setSubcategories([...subcategories, trimmed]);
    setSubcatInput('');
  };

  const handleRemoveSubcategory = (indexToRemove) => {
    setSubcategories(subcategories.filter((_, idx) => idx !== indexToRemove));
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
    setSubcategories(Array.isArray(cat.subcategories) ? [...cat.subcategories] : []);
    setSubcatInput('');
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
      subcategories,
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

  const handleAllCatImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAllCatImage(true);
    setFeedback({ text: '', type: '' });
    try {
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setAllCatImage(res.url);
        setFeedback({ text: 'All Products category image uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Image upload failed', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error uploading image', type: 'error' });
    } finally {
      setUploadingAllCatImage(false);
    }
  };

  const handleSaveAllCat = async (e) => {
    e.preventDefault();
    setSavingAllCat(true);
    setFeedback({ text: '', type: '' });
    try {
      const cleanTitle = (allCatTitle || '').trim() || DEFAULT_ALL_CAT_TITLE;
      const cleanImage = (allCatImage || '').trim() || DEFAULT_ALL_CAT_IMAGE;
      const res = await api.updateAllCategoryCard({
        title: cleanTitle,
        image: cleanImage,
      });
      if (res.success) {
        setAllCatTitle(res.allCategoryCard?.title || cleanTitle);
        setAllCatImage(res.allCategoryCard?.image || cleanImage);
        setFeedback({ text: 'All Products category card saved to database successfully!', type: 'success' });
        setAllCatModalOpen(false);
        loadData();
      } else {
        const msg = res.message === 'Category not found'
          ? 'Backend server restart required once so the new /api/categories/all-card route becomes active.'
          : (res.message || 'Failed to save All Products card');
        setFeedback({ text: msg, type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Network request failed while saving All Products card', type: 'error' });
    } finally {
      setSavingAllCat(false);
    }
  };

  if (!canViewCat) {
    return <ModuleAccessDenied moduleTitle="Category Division Manager" />;
  }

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

          <div className="flex flex-wrap items-center gap-2.5">
            {(canEditCat || canAddCat) && (
              <button
                type="button"
                onClick={() => setAllCatModalOpen(true)}
                className="px-4 py-2 bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Edit &quot;{allCatTitle || 'All Products'}&quot; Card</span>
              </button>
            )}

            {canAddCat && (
              <button
                onClick={openAddModal}
                className="px-4 py-2 bg-agri-green hover:bg-agri-green-light text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-agri-gold" />
                <span>Create New Category</span>
              </button>
            )}
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-gray-500">Loading categories...</div>
          ) : (
            categories.map((cat) => {
              const count = products.filter(p => p.category.toLowerCase() === cat.name.toLowerCase()).length;
              return (
                <div
                  key={cat._id || cat.id || cat.name}
                  className="bg-white rounded-2xl border border-agri-cream-dark p-3 shadow-xs flex flex-col hover:border-agri-green/40 transition"
                >
                  <div className="relative w-full h-28 sm:h-32 rounded-xl overflow-hidden bg-stone-100 mb-2.5 border border-agri-cream-dark">
                    {cat.image ? (
                      <Image
                        src={cat.image}
                        alt={cat.name}
                        fill
                        className="object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-100 text-stone-400">
                        <Layers className="w-6 h-6 text-stone-300 mb-1" />
                        <span className="text-[10px] font-semibold text-stone-400">No Image</span>
                      </div>
                    )}
                    <div className="absolute top-1.5 right-1.5 bg-white/90 backdrop-blur-xs px-2 py-0.5 rounded-full text-[9.5px] font-bold text-agri-green shadow">
                      {count} Products
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <h4 className="font-serif font-bold text-sm text-gray-900 truncate">{cat.name}</h4>
                      <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1 leading-snug">
                        {cat.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {canEditCat && (
                        <button
                          onClick={() => openEditModal(cat)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {canDeleteCat && (
                        <button
                          onClick={() => setDeleteTarget({ id: cat._id || cat.id, name: cat.name })}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Subcategories preview on card */}
                  {Array.isArray(cat.subcategories) && cat.subcategories.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-gray-100">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                        Subcategories ({cat.subcategories.length}):
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {cat.subcategories.slice(0, 5).map((sub, sIdx) => (
                          <span
                            key={sIdx}
                            className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#f5efe6] text-[#01422e] border border-[#dfcbba]/60"
                          >
                            {sub}
                          </span>
                        ))}
                        {cat.subcategories.length > 5 && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold text-gray-500 bg-gray-100">
                            +{cat.subcategories.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Category Modal */}
        {modalOpen && (
          <div className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col border border-agri-cream-dark shadow-2xl overflow-hidden">
              <div className="bg-agri-green p-4 text-white flex items-center justify-between flex-shrink-0">
                <h3 className="font-serif font-bold text-sm">
                  {editingCategory ? 'Edit Category' : 'Create New Category'}
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aata, Ghee, Masale"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-medium focus:outline-hidden focus:border-[#01422e]"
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
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:outline-hidden focus:border-[#01422e]"
                  />
                </div>

                {/* Subcategories Division Section */}
                <div className="bg-[#fcfbf9] border border-[#dfcbba] rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-[#01422e] text-xs">
                      Subcategories / Varieties <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <span className="text-[10px] text-gray-600 bg-white px-2 py-0.5 rounded-full border border-[#dfcbba] font-bold">
                      {subcategories.length} {subcategories.length === 1 ? 'variety' : 'varieties'}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    E.g. If category is <strong>Aata</strong>, add varieties like <em>Khapli Wheat Aata, Chana Sattu, Multigrain Aata, Jowar Aata, Bajra Aata</em>. While adding products, you can select which subcategory the product belongs to (or leave blank if it is a general product).
                  </p>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={subcatInput}
                      onChange={(e) => setSubcatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubcategory();
                        }
                      }}
                      placeholder="Type variety (e.g. Khapli Wheat Aata) & press Add"
                      className="flex-1 px-3 py-1.5 rounded-xl border border-gray-300 text-xs font-medium focus:outline-hidden focus:border-[#01422e] bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubcategory}
                      className="px-3.5 py-1.5 bg-[#01422e] hover:bg-[#025a3f] text-agri-gold font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1 shadow-xs flex-shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {subcategories.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {subcategories.map((sub, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#f5efe6] text-[#01422e] border border-[#dfcbba]"
                        >
                          <span>{sub}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSubcategory(idx)}
                            className="p-0.5 hover:text-red-600 rounded-full cursor-pointer"
                            title="Remove subcategory"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-gray-400 italic">
                      No subcategories added yet (Products will belong directly to &quot;{name || 'this category'}&quot;).
                    </p>
                  )}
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
                  <p className="text-[10.5px] text-amber-800 mt-1.5 font-medium">
                    <strong>Note:</strong> Recommended Image Size: <strong>800 × 800 px</strong> (1:1 Square — auto-fits Mobile, Tablet &amp; Desktop Shop by Category tiles &amp; Categories grid cleanly), JPG / PNG / WebP, max 5 MB.
                  </p>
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
        {/* Edit "All Products" Default Category Card Modal */}
        {allCatModalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-agri-cream-dark">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                <div>
                  <h3 className="font-serif font-bold text-lg text-agri-green">Edit &quot;All Products&quot; Category Card</h3>
                  <p className="text-[11px] text-gray-500">Customize the first &quot;All Products&quot; tile shown in Shop by Category</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAllCatModalOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAllCat} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Display Label / Title</label>
                  <input
                    type="text"
                    required
                    value={allCatTitle}
                    onChange={(e) => setAllCatTitle(e.target.value)}
                    placeholder="e.g. All Products"
                    className="w-full px-3.5 py-2.5 bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category Thumbnail Image</label>
                  {allCatImage && (
                    <div className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#dfcbba] bg-stone-100 mb-2.5 shadow-xs">
                      <img src={allCatImage} alt={allCatTitle || 'All Products'} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={allCatImage}
                      onChange={(e) => setAllCatImage(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 px-3.5 py-2.5 bg-agri-cream/20 border border-agri-cream-dark rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green"
                    />
                    <label className={`px-4 py-2.5 bg-agri-gold/20 hover:bg-agri-gold/30 text-agri-green border border-agri-gold rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0 ${uploadingAllCatImage ? 'opacity-50 pointer-events-none' : ''}`}>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingAllCatImage ? 'Uploading...' : 'Upload'}</span>
                      <input type="file" accept="image/*" onChange={handleAllCatImageUpload} className="hidden" />
                    </label>
                  </div>
                  <p className="text-[10.5px] text-amber-800 mt-1.5 font-medium">
                    <strong>Note:</strong> Recommended Image Size: <strong>800 × 800 px</strong> (1:1 Square — auto-fits all screen sizes cleanly), JPG / PNG / WebP, max 5 MB.
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAllCatTitle(DEFAULT_ALL_CAT_TITLE);
                      setAllCatImage(DEFAULT_ALL_CAT_IMAGE);
                    }}
                    className="px-3 py-2 text-[11px] font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
                  >
                    Reset to Default
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAllCatModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-gray-600 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingAllCat}
                      className="px-5 py-2 bg-agri-green text-white font-bold rounded-xl shadow cursor-pointer disabled:opacity-50"
                    >
                      {savingAllCat ? 'Saving...' : 'Save Card'}
                    </button>
                  </div>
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
