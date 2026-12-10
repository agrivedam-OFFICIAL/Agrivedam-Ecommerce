"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  Flame,
  Plus,
  Trash2,
  Edit,
  Save,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  Zap,
  ShoppingBag,
  ArrowRight
} from 'lucide-react';

export default function AdminOnlyForYouPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewOfy = isHead || canAccessModule('media_farms');
  const canAddOfy = isHead || canPerformAction('media_farms', 'add');
  const canEditOfy = isHead || canPerformAction('media_farms', 'edit');
  const canDeleteOfy = isHead || canPerformAction('media_farms', 'delete');

  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);
  const [editingId, setEditingId] = useState(null); // null means adding or nothing selected

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [badge, setBadge] = useState('');
  const [weight, setWeight] = useState('');
  const [features, setFeatures] = useState('100% Purity Certified, Zero Chemical Preservatives, Fresh Direct Farm Batch, Lab Tested Quality');
  const [buttonText, setButtonText] = useState('Buy Now');
  const [buttonLink, setButtonLink] = useState('/products');
  const [isActive, setIsActive] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ofyRes, prodRes] = await Promise.all([
        api.getOnlyForYou(),
        api.getProducts()
      ]);

      if (ofyRes.success && ofyRes.items) {
        setItems(ofyRes.items);
        if (ofyRes.items.length > 0) {
          populateForm(ofyRes.items[0]);
        }
      }
      if (prodRes.success && prodRes.products) {
        setProducts(prodRes.products);
      }
    } catch (err) {
      console.error('Error loading only-for-you admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const populateForm = (item) => {
    if (!item) {
      resetForm();
      return;
    }
    setEditingId(item._id || item.id);
    setTitle(item.title || '');
    setCategory(item.category || '');
    setDescription(item.description || '');
    setImage(item.image || '');
    setPrice(item.price ? String(item.price) : '');
    setOriginalPrice(item.originalPrice ? String(item.originalPrice) : '');
    setDiscountPercent(item.discountPercent ? String(item.discountPercent) : '');
    setBadge(item.badge || '');
    setWeight(item.weight || '');
    setFeatures(
      Array.isArray(item.features) && item.features.length > 0
        ? item.features.join(', ')
        : (item.features || '100% Purity Certified, Zero Chemical Preservatives, Fresh Direct Farm Batch, Lab Tested Quality')
    );
    setButtonText(item.buttonText || 'Buy Now');
    setButtonLink(item.buttonLink || '/products');
    setIsActive(item.isActive !== false);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('');
    setDescription('');
    setImage('');
    setPrice('');
    setOriginalPrice('');
    setDiscountPercent('');
    setBadge('');
    setWeight('');
    setFeatures('100% Purity Certified, Zero Chemical Preservatives, Fresh Direct Farm Batch, Lab Tested Quality');
    setButtonText('Buy Now');
    setButtonLink('/products');
    setIsActive(true);
  };

  // Auto-calculate discount percentage when price or originalPrice changes
  const handlePriceChange = (val) => {
    setPrice(val);
    const p = parseFloat(val);
    const op = parseFloat(originalPrice);
    if (!isNaN(p) && !isNaN(op) && op > p && op > 0) {
      const calcDiscount = Math.round(((op - p) / op) * 100);
      setDiscountPercent(String(calcDiscount));
    }
  };

  const handleOriginalPriceChange = (val) => {
    setOriginalPrice(val);
    const op = parseFloat(val);
    const p = parseFloat(price);
    if (!isNaN(p) && !isNaN(op) && op > p && op > 0) {
      const calcDiscount = Math.round(((op - p) / op) * 100);
      setDiscountPercent(String(calcDiscount));
    }
  };

  // Quick picker from existing products
  const handlePickProduct = (e) => {
    const prodId = e.target.value;
    if (!prodId) return;
    const selected = products.find(p => (p._id || p.id) === prodId);
    if (selected) {
      setTitle(selected.name || '');
      setCategory(selected.category || '');
      setDescription(selected.description || '');
      setImage(selected.images?.[0] || selected.image || '');
      const p = selected.price ? String(selected.price) : '';
      const op = selected.originalPrice ? String(selected.originalPrice) : '';
      setPrice(p);
      setOriginalPrice(op);

      let disc = selected.discountPercent ? String(selected.discountPercent) : '';
      if (!disc && p && op && Number(op) > Number(p) && Number(op) > 0) {
        disc = String(Math.round(((Number(op) - Number(p)) / Number(op)) * 100));
      }
      setDiscountPercent(disc);
      setBadge(selected.badge || '');
      setWeight(selected.weight || '');
      if (selected.highlights && selected.highlights.length) {
        setFeatures(selected.highlights.join(', '));
      }
      setButtonLink(`/products/${selected._id || selected.id}`);
    }
  };

  // Upload photo
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFeedback({ text: '', type: '' });

    try {
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setImage(res.url);
        setFeedback({ text: 'Product photo uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'File upload failed', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error uploading file', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !image.trim()) {
      setFeedback({ text: 'Please fill in Title, Description, and Image.', type: 'error' });
      return;
    }

    setSaving(true);
    setFeedback({ text: '', type: '' });

    const payload = {
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      image: image.trim(),
      price: Number(price) || 0,
      originalPrice: Number(originalPrice) || 0,
      discountPercent: Number(discountPercent) || 0,
      badge: badge.trim(),
      weight: weight.trim(),
      features: features.split(',').map(s => s.trim()).filter(Boolean),
      buttonText: buttonText.trim() || 'Buy Now',
      buttonLink: buttonLink.trim() || '/products',
      isActive
    };

    try {
      let res;
      if (editingId) {
        res = await api.updateOnlyForYou(editingId, payload);
      } else {
        res = await api.createOnlyForYou(payload);
      }

      if (res.success) {
        setFeedback({
          text: editingId ? 'Item updated successfully!' : 'Item added to Only For You section!',
          type: 'success'
        });
        await loadData();
      } else {
        setFeedback({ text: res.message || 'Failed to save item', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Network error saving item', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this showcase item?')) return;
    try {
      const res = await api.deleteOnlyForYou(id);
      if (res.success) {
        setFeedback({ text: 'Item deleted successfully', type: 'success' });
        await loadData();
        resetForm();
      }
    } catch (err) {
      setFeedback({ text: 'Failed to delete item', type: 'error' });
    }
  };

  if (!canViewOfy) {
    return <ModuleAccessDenied moduleTitle="Only For You Section" />;
  }

  return (
    <>
      <AdminHeader
        title="Only For You Section"
        subtitle="Manage the 2-part showcase items (1 part pure box product image, 1 part product details with manual scroll)"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">

      {/* Notification Banner */}
      <FeedbackBanner
        feedback={feedback}
        onClose={() => setFeedback({ text: '', type: '' })}
      />

      {/* Current Showcase Items Tabs / List */}
      <div className="bg-white rounded-2xl border border-agri-cream-dark p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif font-bold text-lg text-[#01422e] flex items-center gap-2">
              <Flame className="w-5 h-5 text-agri-gold-dark" />
              <span>Showcase Items ({items.length})</span>
            </h3>
            <p className="text-xs text-gray-500">
              Select an item to edit or click New Item to add a new category staple.
            </p>
          </div>

          <button
            onClick={resetForm}
            className="px-4 py-2 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Item</span>
          </button>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-gray-500">Loading items...</div>
        ) : items.length === 0 ? (
          <div className="p-6 text-center bg-[#fcfbf9] rounded-xl border border-dashed border-gray-300">
            <p className="text-xs text-gray-600 mb-2">
              No custom showcase items created yet. Currently displaying default top category staples on the homepage.
            </p>
            <button
              onClick={resetForm}
              className="px-4 py-2 bg-agri-green text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Create First Showcase Item
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {items.map((item) => {
              const isSelected = editingId === (item._id || item.id);
              return (
                <div
                  key={item._id || item.id}
                  onClick={() => populateForm(item)}
                  className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-3 relative ${
                    isSelected
                      ? 'border-[#01422e] bg-[#f5efe6] shadow-sm'
                      : 'border-gray-200 bg-white hover:border-agri-gold'
                  }`}
                >
                  <div className="relative w-14 h-14 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                    <Image
                      src={item.image || '/logo.png'}
                      alt={item.title}
                      fill
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-agri-gold-dark font-bold uppercase truncate">
                      {item.category || 'General'}
                    </p>
                    <h4 className="text-xs font-bold text-gray-900 truncate">{item.title}</h4>
                    <p className="text-xs font-extrabold text-[#01422e] mt-0.5">₹{item.price}</p>
                  </div>
                  {canDeleteOfy && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(item._id || item.id);
                      }}
                      className="p-1 text-gray-400 hover:text-red-600 transition"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Editor & Live Preview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Edit Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-agri-cream-dark p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h3 className="font-serif font-bold text-base text-[#01422e]">
              {editingId ? 'Edit Showcase Item' : 'Add New Showcase Item'}
            </h3>
            {editingId && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                Editing Mode
              </span>
            )}
          </div>

          {/* Quick select from product inventory */}
          {products.length > 0 && (
            <div className="p-3 bg-[#f5efe6]/70 rounded-xl border border-[#dfcbba] space-y-1">
              <label className="text-[11px] font-bold text-[#01422e] uppercase tracking-wider block">
                ⚡ Quick Auto-Fill From Existing Products
              </label>
              <select
                onChange={handlePickProduct}
                defaultValue=""
                className="w-full text-xs py-2 px-3 bg-white border border-[#dfcbba] rounded-lg focus:outline-none focus:ring-1 focus:ring-agri-gold"
              >
                <option value="">-- Choose a product to auto-fill fields --</option>
                {products.map((p) => (
                  <option key={p._id || p.id} value={p._id || p.id}>
                    {p.name} ({p.category || 'No Category'}) - ₹{p.price}
                  </option>
                ))}
              </select>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">
                  Product Heading / Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. A2 Gir Cow Bilona Ghee"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Pure Desi Ghee"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Small Description (Part 1 Text) *
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Handcrafted with pristine traditional methods, cold processed without chemical solvents..."
                className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                required
              />
            </div>

            {/* Image (Part 2) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700 block">
                Product Image URL (Part 2 Image) *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="Paste image URL or upload below"
                  className="flex-1 px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                  required
                />
                <label className="px-4 py-2 bg-[#f5efe6] hover:bg-[#ece3d4] text-[#01422e] border border-[#dfcbba] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>
              <p className="text-[10.5px] text-amber-800 mt-1.5 font-medium">
                <strong>Note:</strong> Recommended Image Size: <strong>1000 × 1000 px</strong> (1:1 Square — auto-adjusts to 4:3 on Mobile &amp; 1:1 on Tablet/Desktop; keep subject center-safe), JPG / PNG / WebP, max 5 MB.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Price (₹)</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  placeholder="e.g. 1499"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Original Price (₹)</label>
                <input
                  type="number"
                  value={originalPrice}
                  onChange={(e) => handleOriginalPriceChange(e.target.value)}
                  placeholder="e.g. 1899"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-gray-700">Discount %</label>
                  {discountPercent && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                      Auto %
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="e.g. 17"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Highlight Badge</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. High Curcumin, Bestseller, Fresh Harvest"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Weight / Quantity</label>
                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g. 250g, 1000ml, 5kg"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">
                Purity & Quality Checklist Points (Comma separated)
              </label>
              <input
                type="text"
                value={features}
                onChange={(e) => setFeatures(e.target.value)}
                placeholder="100% Purity Certified, Zero Chemical Preservatives, Fresh Direct Farm Batch, Lab Tested Quality"
                className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Enter 2 to 4 purity promises separated by commas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Button Text</label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                  placeholder="Buy Now"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Button Link</label>
                <input
                  type="text"
                  value={buttonLink}
                  onChange={(e) => setButtonLink(e.target.value)}
                  placeholder="/products/product-id"
                  className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="activeToggle"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 text-agri-gold rounded accent-agri-gold"
              />
              <label htmlFor="activeToggle" className="text-xs font-bold text-gray-800 cursor-pointer">
                Display this item actively in the Only For You showcase
              </label>
            </div>

            <div className="pt-3 flex items-center gap-3">
              {((editingId && canEditOfy) || (!editingId && canAddOfy)) && (
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : editingId ? 'Update Showcase Item' : 'Add Showcase Item'}</span>
                </button>
              )}

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Live Preview of 2-Part Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#01422e]">
            <Eye className="w-4 h-4 text-agri-gold-dark" />
            <span>Live Section Card Preview (Desktop & Mobile)</span>
          </div>

          <div className="bg-[#fcfbf9] rounded-2xl border border-[#dfcbba] p-5 shadow-sm space-y-4">
            {/* Badges */}
            <div className="flex items-center gap-2 flex-wrap text-[11px]">
              <span className="px-2.5 py-0.5 bg-agri-gold text-[#01422e] font-black rounded-full uppercase text-[10px]">
                Category: {category || 'Category Name'}
              </span>
              {badge && (
                <span className="px-2 py-0.5 bg-amber-500 text-white font-bold rounded-full text-[10px]">
                  {badge}
                </span>
              )}
            </div>

            {/* Desktop Representation: Split 2 Parts */}
            <div className="grid grid-cols-12 gap-4 items-center bg-white p-4 rounded-xl border border-gray-200">
              {/* Part 1: Image Frame (Pure Box) */}
              <div className="col-span-5 relative aspect-square rounded-lg bg-gray-50 overflow-hidden border border-gray-100">
                <Image
                  src={image || '/logo.png'}
                  alt={title || 'Preview'}
                  fill
                  className="object-cover"
                />
                {Number(discountPercent) > 0 && (
                  <div className="absolute top-1.5 left-1.5 bg-emerald-700 text-white px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs border border-emerald-500/40">
                    {discountPercent}% OFF
                  </div>
                )}
              </div>

              {/* Part 2: Text Information */}
              <div className="col-span-7 space-y-2">
                <h4 className="font-serif font-bold text-sm text-[#01422e] leading-snug">
                  {title || 'Handcrafted Product Title'}
                </h4>
                <p className="text-[11px] text-gray-600 line-clamp-2 leading-relaxed">
                  {description || 'Product description will appear here in the live showcase.'}
                </p>

                {/* Features Checklist */}
                <div className="grid grid-cols-2 gap-1 text-[9px] text-gray-700 font-semibold pt-1">
                  {features.split(',').slice(0, 4).map((f, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{f.trim()}</span>
                    </div>
                  ))}
                </div>

                {/* Price & Weight */}
                <div className="flex items-baseline gap-1.5 pt-1">
                  <span className="font-serif text-base font-extrabold text-[#01422e]">
                    ₹{price || '999'}
                  </span>
                  {Number(originalPrice) > Number(price) && (
                    <span className="text-[10px] text-gray-400 line-through">
                      ₹{originalPrice}
                    </span>
                  )}
                  {weight && (
                    <span className="text-[9px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                      {weight}
                    </span>
                  )}
                </div>

                {/* Actions Row */}
                <div className="pt-2 flex items-center justify-between gap-1.5 border-t border-gray-100">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-3 py-1 bg-agri-gold text-[#01422e] text-[10px] font-bold rounded-full inline-flex items-center gap-1 shadow-2xs">
                      <Zap className="w-3 h-3 fill-[#01422e]" />
                      <span>{buttonText || 'Buy Now'}</span>
                    </span>
                    <span className="px-2 py-1 bg-[#01422e] text-white text-[9px] font-bold rounded-full">
                      Details
                    </span>
                  </div>
                </div>

                {/* Manual Controls in Preview - Adjusted cleanly below with zero overflow */}
                <div className="pt-1.5 flex items-center justify-between text-[10px] text-stone-500">
                  <span className="text-[9px] font-medium text-stone-400">Manual slide navigation:</span>
                  <div className="flex items-center gap-1 bg-[#f5efe6] px-2.5 py-1 rounded-full border border-[#dfcbba]">
                    <span className="w-5 h-5 rounded-full bg-white text-[#01422e] text-[11px] flex items-center justify-center font-bold border border-gray-200 shadow-2xs leading-none">
                      ‹
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#01422e]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                    <span className="w-5 h-5 rounded-full bg-white text-[#01422e] text-[11px] flex items-center justify-center font-bold border border-gray-200 shadow-2xs leading-none">
                      ›
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-gray-500 italic">
              * Note: On live homepage, slides are navigated manually via Prev/Next buttons (auto-scroll disabled).
            </p>
          </div>
        </div>
      </div>
    </main>
  </>
);
}
