"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import BlogLayoutBuilder from '../../../components/admin/BlogLayoutBuilder';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Eye,
  EyeOff,
  X,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Star,
  Globe,
  Save,
  Layers,
  Tag,
  Image as ImageIcon,
  ExternalLink,
  LayoutTemplate,
  Home,
} from 'lucide-react';

const MAX_BLOG_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EMPTY_FORM = {
  title: '',
  slug: '',
  headingLine: '',
  excerpt: '',
  description: '',
  metaTitle: '',
  seoDescription: '',
  canonicalUrl: '',
  mediaUrl: '',
  mobileMediaUrl: '',
  mediaType: 'image',
  imageAlt: '',
  category: '',
  contentCategories: [],
  productCategories: [],
  sectionKeys: [],
  references: [],
  faqs: [],
  relatedProductIds: [],
  author: 'Agrivedam Team',
  readTime: '3 min read',
  publishDate: '',
  status: 'published',
  scheduledAt: '',
  isPublished: true,
  isFeatured: false,
  displayOrder: 0,
};

export default function AdminBlogsPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewBlogs = isHead || canAccessModule('content');
  const canAddBlogs = isHead || canPerformAction('content', 'add');
  const canEditBlogs = isHead || canPerformAction('content', 'edit');
  const canDeleteBlogs = isHead || canPerformAction('content', 'delete');

  const [activeTab, setActiveTab] = useState('blogs'); // 'blogs' | 'hero' | 'categories' | 'sections' | 'featured' | 'homepage'
  const [blogs, setBlogs] = useState([]);
  const [products, setProducts] = useState([]);
  const [pageConfig, setPageConfig] = useState({
    hero: { badge: '', heading: '', description: '', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', ctaText: '', ctaLink: '' },
    farmBanner: { visible: false, heading: '', description: '', desktopImageUrl: '', mobileImageUrl: '', imageAlt: '', ctaText: '', ctaLink: '/farm-life' },
    seo: { metaTitle: '', metaDescription: '', canonicalUrl: '', ogImageUrl: '' },
    categories: [],
    sections: [],
    featuredBlogIds: [],
  });
  const [homepageConfig, setHomepageConfig] = useState({
    showOnHomepage: true,
    maxCards: 3,
    sectionTag: '',
    sectionTitle: '',
    sectionSubtitle: '',
  });

  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingHomeCfg, setSavingHomeCfg] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Category & section inline creation states
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatType, setNewCatType] = useState('content');
  const [newSecTitle, setNewSecTitle] = useState('');
  const [newSecLayout, setNewSecLayout] = useState('grid3');
  const [newSecCatSlug, setNewSecCatSlug] = useState('');

  // Article modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, id: null, title: '', loading: false });

  useEffect(() => {
    if (!feedback?.text) return;
    const t = setTimeout(() => setFeedback({ text: '', type: '' }), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [blogsRes, cfgRes, hpRes, prodRes] = await Promise.all([
        api.getBlogs(true),
        api.getBlogPageConfig().catch(() => null),
        api.getBlogHomepageConfig().catch(() => null),
        api.getProducts().catch(() => ({ products: [] })),
      ]);
      if (blogsRes?.success && Array.isArray(blogsRes.blogs)) setBlogs(blogsRes.blogs);
      if (cfgRes?.success && cfgRes.config) setPageConfig(cfgRes.config);
      if (hpRes?.success && hpRes.config) setHomepageConfig((prev) => ({ ...prev, ...hpRes.config }));
      if (Array.isArray(prodRes?.products)) setProducts(prodRes.products);
    } catch {
      setFeedback({ text: 'Failed to load blog management data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const contentCats = useMemo(
    () => (pageConfig.categories || []).filter((c) => c.type !== 'product').sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [pageConfig.categories]
  );
  const productCats = useMemo(
    () => (pageConfig.categories || []).filter((c) => c.type === 'product').sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [pageConfig.categories]
  );
  const sortedSections = useMemo(
    () => [...(pageConfig.sections || [])].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [pageConfig.sections]
  );

  const uploadImageOrVideo = async (file, fieldKey, onSuccess) => {
    if (!file) return;
    if (!/mp4|webm|mov|m4v/i.test(file.name) && file.size > MAX_BLOG_IMAGE_BYTES) {
      setFeedback({ text: `Image exceeds 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`, type: 'error' });
      return;
    }
    try {
      setUploadingField(fieldKey);
      const res = await api.uploadFile(file);
      if (res?.success && res.url) {
        onSuccess(res.url, res.mediaType || (/mp4|webm|mov|m4v/i.test(file.name) ? 'video' : 'image'));
        setFeedback({ text: 'Uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Upload failed.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Upload error.', type: 'error' });
    } finally {
      setUploadingField('');
    }
  };

  const savePageConfig = async (nextCfg, msg = 'Blog page configuration saved!') => {
    setSavingConfig(true);
    try {
      const res = await api.updateBlogPageConfig(nextCfg);
      if (res?.success && res.config) {
        setPageConfig(res.config);
        setFeedback({ text: msg, type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to save configuration.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Error saving configuration.', type: 'error' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveHomepageConfig = async (e) => {
    e.preventDefault();
    setSavingHomeCfg(true);
    try {
      const res = await api.updateBlogHomepageConfig(homepageConfig);
      if (res?.success) {
        setFeedback({ text: 'Homepage blog display settings saved!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to save homepage blog config.', type: 'error' });
      }
    } finally {
      setSavingHomeCfg(false);
    }
  };

  // Article CRUD
  const openCreate = () => {
    setEditingBlog(null);
    setForm({
      ...EMPTY_FORM,
      publishDate: new Date().toISOString().split('T')[0],
      displayOrder: blogs.length,
    });
    setIsModalOpen(true);
  };

  const openEdit = (blog) => {
    setEditingBlog(blog);
    const derivedStatus = blog.status || (blog.isPublished === false ? 'unpublished' : 'published');
    setForm({
      title: blog.title || '',
      slug: blog.slug || '',
      headingLine: blog.headingLine || '',
      excerpt: blog.excerpt || '',
      description: blog.description || '',
      metaTitle: blog.metaTitle || '',
      seoDescription: blog.seoDescription || '',
      canonicalUrl: blog.canonicalUrl || '',
      mediaUrl: blog.mediaUrl || '',
      mobileMediaUrl: blog.mobileMediaUrl || '',
      mediaType: blog.mediaType || 'image',
      imageAlt: blog.imageAlt || '',
      category: blog.category || '',
      contentCategories: Array.isArray(blog.contentCategories) ? blog.contentCategories : [],
      productCategories: Array.isArray(blog.productCategories) ? blog.productCategories : [],
      sectionKeys: Array.isArray(blog.sectionKeys) ? blog.sectionKeys : [],
      references: Array.isArray(blog.references) ? blog.references : [],
      faqs: Array.isArray(blog.faqs) ? blog.faqs : [],
      relatedProductIds: Array.isArray(blog.relatedProductIds) ? blog.relatedProductIds.map(String) : [],
      author: blog.author || 'Agrivedam Team',
      readTime: blog.readTime || '3 min read',
      publishDate: (blog.publishDate || blog.createdAt) ? new Date(blog.publishDate || blog.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      status: derivedStatus,
      scheduledAt: blog.scheduledAt ? new Date(blog.scheduledAt).toISOString().slice(0, 16) : '',
      isPublished: derivedStatus === 'published',
      isFeatured: Boolean(blog.isFeatured),
      displayOrder: Number(blog.displayOrder ?? 0),
    });
    setIsModalOpen(true);
  };

  const toggleFormArray = (field, val) => {
    setForm((prev) => {
      const list = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = list.includes(val);
      return { ...prev, [field]: exists ? list.filter((x) => x !== val) : [...list, val] };
    });
  };

  const handleSubmitArticle = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setFeedback({ text: 'Article title and content are required.', type: 'error' });
      return;
    }
    if (form.status === 'published' && !form.mediaUrl.trim()) {
      setFeedback({ text: 'Please upload a featured image/video before publishing.', type: 'error' });
      return;
    }
    try {
      setSubmitting(true);
      const payload = { ...form, isPublished: form.status === 'published' };
      const res = editingBlog
        ? await api.updateBlog(editingBlog._id || editingBlog.id, payload)
        : await api.createBlog(payload);
      if (res?.success) {
        setFeedback({ text: res.message || 'Blog saved!', type: 'success' });
        setIsModalOpen(false);
        fetchAll();
      } else {
        setFeedback({ text: res?.message || 'Failed to save blog.', type: 'error' });
      }
    } catch {
      setFeedback({ text: 'Error saving blog article.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickUpdate = async (blog, patch, msg) => {
    const res = await api.updateBlog(blog._id || blog.id, patch);
    if (res?.success) {
      setFeedback({ text: msg, type: 'success' });
      fetchAll();
    } else {
      setFeedback({ text: res?.message || 'Update failed.', type: 'error' });
    }
  };

  const handleReorderBlog = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= blogs.length) return;
    const copy = [...blogs];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setBlogs(copy);
    await api.reorderBlogs(copy.map((b) => b._id || b.id));
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm.id) return;
    setDeleteConfirm((p) => ({ ...p, loading: true }));
    const res = await api.deleteBlog(deleteConfirm.id);
    setDeleteConfirm({ isOpen: false, id: null, title: '', loading: false });
    if (res?.success) {
      setFeedback({ text: 'Blog article deleted.', type: 'success' });
      fetchAll();
    } else {
      setFeedback({ text: res?.message || 'Failed to delete blog.', type: 'error' });
    }
  };

  // Category CRUD helpers
  const updateCategoryField = (id, patch) => {
    setPageConfig((prev) => ({
      ...prev,
      categories: (prev.categories || []).map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };
  const moveCategory = (type, idx, dir) => {
    const list = (pageConfig.categories || [])
      .filter((c) => (type === 'product' ? c.type === 'product' : c.type !== 'product'))
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const tmp = list[idx];
    list[idx] = list[target];
    list[target] = tmp;
    const reordered = list.map((c, i) => ({ ...c, order: i }));
    const others = (pageConfig.categories || []).filter((c) =>
      type === 'product' ? c.type !== 'product' : c.type === 'product'
    );
    setPageConfig((prev) => ({ ...prev, categories: [...others, ...reordered] }));
  };
  const addCategory = () => {
    const label = newCatLabel.trim();
    if (!label) return;
    const slug = slugify(label) || `cat-${Date.now()}`;
    const nextOrder = (pageConfig.categories || []).filter((c) => c.type === newCatType).length;
    setPageConfig((prev) => ({
      ...prev,
      categories: [
        ...(prev.categories || []),
        { id: `${newCatType}_${Date.now()}`, label, slug, type: newCatType, order: nextOrder, visible: true },
      ],
    }));
    setNewCatLabel('');
  };
  const deleteCategory = (id) => {
    setPageConfig((prev) => ({
      ...prev,
      categories: (prev.categories || []).filter((c) => c.id !== id),
    }));
  };

  // Section CRUD helpers
  const updateSectionField = (id, patch) => {
    setPageConfig((prev) => ({
      ...prev,
      sections: (prev.sections || []).map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };
  const moveSection = (idx, dir) => {
    const list = [...sortedSections];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const tmp = list[idx];
    list[idx] = list[target];
    list[target] = tmp;
    setPageConfig((prev) => ({
      ...prev,
      sections: list.map((s, i) => ({ ...s, order: i })),
    }));
  };
  const addSection = () => {
    const title = newSecTitle.trim();
    if (!title) return;
    setPageConfig((prev) => ({
      ...prev,
      sections: [
        ...(prev.sections || []),
        {
          id: `sec_${Date.now()}`,
          key: slugify(title) || `section-${Date.now()}`,
          title,
          subtitle: '',
          categorySlug: newSecCatSlug,
          layout: newSecLayout,
          theme: 'light',
          maxItems: 3,
          order: (prev.sections || []).length,
          visible: true,
        },
      ],
    }));
    setNewSecTitle('');
    setNewSecCatSlug('');
  };
  const deleteSection = (id) => {
    setPageConfig((prev) => ({
      ...prev,
      sections: (prev.sections || []).filter((s) => s.id !== id),
    }));
  };

  // Featured blogs toggle & order
  const toggleFeaturedId = (id) => {
    setPageConfig((prev) => {
      const list = Array.isArray(prev.featuredBlogIds) ? prev.featuredBlogIds.map(String) : [];
      const sid = String(id);
      return {
        ...prev,
        featuredBlogIds: list.includes(sid) ? list.filter((x) => x !== sid) : [...list, sid],
      };
    });
  };
  const moveFeaturedId = (idx, dir) => {
    setPageConfig((prev) => {
      const list = [...(prev.featuredBlogIds || []).map(String)];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const tmp = list[idx];
      list[idx] = list[target];
      list[target] = tmp;
      return { ...prev, featuredBlogIds: list };
    });
  };

  if (!canViewBlogs) {
    return (
      <>
        <AdminHeader title="Blog Management" subtitle="Restricted" />
        <ModuleAccessDenied moduleName="Blog Management" />
      </>
    );
  }

  return (
    <>
      <AdminHeader
        title="Blog Management"
        subtitle="Manage Blog Hero, articles, dual categories, editorial sections, featured posts, related products & SEO"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl border border-[#dfcbba] p-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'blogs', label: `Manage Blogs (${blogs.length})`, icon: BookOpen },
              { id: 'hero', label: 'Blog Hero & SEO', icon: ImageIcon },
              { id: 'categories', label: 'Categories', icon: Tag },
              { id: 'sections', label: 'Sections', icon: Layers },
              { id: 'layout-builder', label: 'Blog Layout Builder', icon: LayoutTemplate },
              { id: 'featured', label: 'Featured Blogs', icon: Star },
              { id: 'homepage', label: 'Homepage Display', icon: Home },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    activeTab === t.id
                      ? 'bg-[#01422e] text-agri-gold'
                      : 'bg-[#fcfbf9] text-[#01422e] border border-[#dfcbba] hover:bg-[#f5efe6]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/blogs"
              target="_blank"
              className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#e7dcca]"
            >
              <span>View Live</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            {activeTab === 'blogs' && canAddBlogs && (
              <button
                type="button"
                onClick={openCreate}
                className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Article</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: MANAGE BLOGS */}
        {activeTab === 'blogs' && (
          <div className="bg-white rounded-3xl border border-[#dfcbba] overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-[#f5efe6] text-[#01422e] uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Article</th>
                    <th className="py-3 px-4">Categories</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr><td colSpan={5} className="py-12 text-center text-gray-500">Loading articles...</td></tr>
                  ) : blogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-gray-500">
                        No articles yet. Click <strong>+ New Article</strong> to create your first post.
                      </td>
                    </tr>
                  ) : (
                    blogs.map((b, idx) => {
                      const bid = b._id || b.id;
                      const st = b.status || (b.isPublished === false ? 'unpublished' : 'published');
                      const isPub = st === 'published';
                      return (
                        <tr key={bid} className="hover:bg-[#fcfbf9]">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button type="button" disabled={idx === 0 || !canEditBlogs} onClick={() => handleReorderBlog(idx, -1)} className="p-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                              <button type="button" disabled={idx === blogs.length - 1 || !canEditBlogs} onClick={() => handleReorderBlog(idx, 1)} className="p-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-16 h-10 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                                {b.mediaUrl && (
                                  <img src={b.mediaUrl} alt={b.imageAlt || b.title} className="w-full h-full object-cover" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-[#01422e] truncate max-w-[280px]">{b.title}</p>
                                <p className="text-[10.5px] font-mono text-gray-400 truncate">/blogs/{b.slug || bid}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-[240px]">
                            <div className="flex flex-wrap gap-1">
                              {[...(b.contentCategories || []), ...(b.productCategories || [])].map((c) => (
                                <span key={c} className="px-2 py-0.5 rounded-full bg-[#f5efe6] text-[#01422e] text-[10px] font-semibold">
                                  {c}
                                </span>
                              ))}
                              {!(b.contentCategories?.length || b.productCategories?.length) && b.category && (
                                <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[10px]">{b.category}</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${isPub ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
                              {st}
                            </span>
                            {b.isFeatured && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 inline ml-1.5" />}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            <Link href={`/blogs/${b.slug || bid}`} target="_blank" className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-semibold text-[11px] inline-flex items-center gap-1">
                              <Eye className="w-3 h-3" /> View
                            </Link>
                            {canEditBlogs && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleQuickUpdate(b, { status: isPub ? 'unpublished' : 'published', isPublished: !isPub }, isPub ? 'Article unpublished.' : 'Article published!')}
                                  className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 font-semibold text-[11px] cursor-pointer"
                                >
                                  {isPub ? 'Unpublish' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEdit(b)}
                                  className="px-2.5 py-1 rounded-lg bg-[#01422e] text-white font-semibold text-[11px] cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" /> Edit
                                </button>
                              </>
                            )}
                            {canDeleteBlogs && (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm({ isOpen: true, id: bid, title: b.title, loading: false })}
                                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer inline-flex"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: BLOG HERO, FARM BANNER & PAGE SEO */}
        {activeTab === 'hero' && (
          <div className="space-y-6 text-xs">
            {/* Blog Hero */}
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4">
              <h2 className="font-serif font-bold text-base text-[#01422e]">Blog Hero Banner (Desktop 50:50 / Mobile Stacked)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Eyebrow / Badge</label>
                  <input type="text" value={pageConfig.hero?.badge || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, badge: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Hero Heading (H1)</label>
                  <input type="text" value={pageConfig.hero?.heading || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, heading: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-gray-300 font-serif font-bold" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Hero Description</label>
                  <textarea rows={2} value={pageConfig.hero?.description || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, description: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Desktop Hero Image</label>
                  <div className="flex gap-2">
                    <input type="text" value={pageConfig.hero?.desktopImageUrl || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, desktopImageUrl: e.target.value } }))} placeholder="Upload or paste URL" className="flex-1 px-3 py-2 rounded-xl border border-gray-300" />
                    <label className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                      <Upload className="w-3.5 h-3.5" /> {uploadingField === 'hero_desk' ? '...' : 'Upload'}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImageOrVideo(e.target.files?.[0], 'hero_desk', (url) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, desktopImageUrl: url } })))} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Mobile Hero Image (Optional)</label>
                  <div className="flex gap-2">
                    <input type="text" value={pageConfig.hero?.mobileImageUrl || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, mobileImageUrl: e.target.value } }))} placeholder="Upload or paste URL" className="flex-1 px-3 py-2 rounded-xl border border-gray-300" />
                    <label className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                      <Upload className="w-3.5 h-3.5" /> {uploadingField === 'hero_mob' ? '...' : 'Upload'}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImageOrVideo(e.target.files?.[0], 'hero_mob', (url) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, mobileImageUrl: url } })))} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Hero Image ALT Text</label>
                  <input type="text" value={pageConfig.hero?.imageAlt || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, imageAlt: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">CTA Text</label>
                    <input type="text" value={pageConfig.hero?.ctaText || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, ctaText: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">CTA Link</label>
                    <input type="text" value={pageConfig.hero?.ctaLink || ''} onChange={(e) => setPageConfig((p) => ({ ...p, hero: { ...p.hero, ctaLink: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono" />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Farm Banner */}
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif font-bold text-base text-[#01422e]">Bottom Farm Editorial Banner</h2>
                <label className="inline-flex items-center gap-2 font-bold text-[#01422e] cursor-pointer">
                  <input type="checkbox" checked={Boolean(pageConfig.farmBanner?.visible)} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, visible: e.target.checked } }))} className="accent-[#01422e]" />
                  <span>Show on Blog Page</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Heading" value={pageConfig.farmBanner?.heading || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, heading: e.target.value } }))} className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" placeholder="Image ALT Text" value={pageConfig.farmBanner?.imageAlt || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, imageAlt: e.target.value } }))} className="px-3 py-2 rounded-xl border border-gray-300" />
                <textarea rows={2} placeholder="Description" value={pageConfig.farmBanner?.description || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, description: e.target.value } }))} className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300" />
                <div className="flex gap-2">
                  <input type="text" placeholder="Desktop image URL" value={pageConfig.farmBanner?.desktopImageUrl || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, desktopImageUrl: e.target.value } }))} className="flex-1 px-3 py-2 rounded-xl border border-gray-300" />
                  <label className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" /> {uploadingField === 'farm_desk' ? '...' : 'Upload'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImageOrVideo(e.target.files?.[0], 'farm_desk', (url) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, desktopImageUrl: url } })))} />
                  </label>
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="Mobile image URL" value={pageConfig.farmBanner?.mobileImageUrl || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, mobileImageUrl: e.target.value } }))} className="flex-1 px-3 py-2 rounded-xl border border-gray-300" />
                  <label className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" /> {uploadingField === 'farm_mob' ? '...' : 'Upload'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImageOrVideo(e.target.files?.[0], 'farm_mob', (url) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, mobileImageUrl: url } })))} />
                  </label>
                </div>
                <input type="text" placeholder="CTA Text" value={pageConfig.farmBanner?.ctaText || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, ctaText: e.target.value } }))} className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" placeholder="CTA Link (e.g. /farm-life)" value={pageConfig.farmBanner?.ctaLink || ''} onChange={(e) => setPageConfig((p) => ({ ...p, farmBanner: { ...p.farmBanner, ctaLink: e.target.value } }))} className="px-3 py-2 rounded-xl border border-gray-300 font-mono" />
              </div>
            </div>

            {/* Blog Page SEO */}
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4">
              <h2 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-1.5"><Globe className="w-4 h-4" /> Blog Page SEO Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Meta Title" value={pageConfig.seo?.metaTitle || ''} onChange={(e) => setPageConfig((p) => ({ ...p, seo: { ...p.seo, metaTitle: e.target.value } }))} className="px-3 py-2 rounded-xl border border-gray-300" />
                <input type="text" placeholder="Canonical URL" value={pageConfig.seo?.canonicalUrl || ''} onChange={(e) => setPageConfig((p) => ({ ...p, seo: { ...p.seo, canonicalUrl: e.target.value } }))} className="px-3 py-2 rounded-xl border border-gray-300 font-mono" />
                <textarea rows={2} placeholder="Meta Description" value={pageConfig.seo?.metaDescription || ''} onChange={(e) => setPageConfig((p) => ({ ...p, seo: { ...p.seo, metaDescription: e.target.value } }))} className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              {canEditBlogs && (
                <button type="button" disabled={savingConfig} onClick={() => savePageConfig(pageConfig, 'Blog Hero, Banner & SEO saved!')} className="px-6 py-2.5 rounded-xl bg-[#01422e] text-agri-gold font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                  <Save className="w-4 h-4" /> {savingConfig ? 'Saving...' : 'Save Blog Hero & SEO'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MANAGE CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-6 text-xs">
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 flex flex-wrap gap-2.5 items-center">
              <input type="text" placeholder="New category name..." value={newCatLabel} onChange={(e) => setNewCatLabel(e.target.value)} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-gray-300" />
              <select value={newCatType} onChange={(e) => setNewCatType(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 bg-white font-semibold">
                <option value="content">Content Category</option>
                <option value="product">Product Category</option>
              </select>
              <button type="button" onClick={addCategory} className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold inline-flex items-center gap-1 cursor-pointer">
                <Plus className="w-4 h-4" /> Add Category
              </button>
              {canEditBlogs && (
                <button type="button" disabled={savingConfig} onClick={() => savePageConfig(pageConfig, 'Blog categories saved!')} className="px-4 py-2 rounded-xl bg-agri-gold text-[#01422e] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Save className="w-4 h-4" /> {savingConfig ? 'Saving...' : 'Save All'}
                </button>
              )}
            </div>

            {[['content', 'Content Categories', contentCats], ['product', 'Product Categories', productCats]].map(([type, heading, list]) => (
              <div key={type} className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-3">
                <h2 className="font-serif font-bold text-base text-[#01422e]">{heading} ({list.length})</h2>
                <div className="space-y-2">
                  {list.map((c, idx) => (
                    <div key={c.id} className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#fcfbf9] border border-gray-200">
                      <button type="button" disabled={idx === 0} onClick={() => moveCategory(type, idx, -1)} className="p-1 rounded bg-gray-100 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" disabled={idx === list.length - 1} onClick={() => moveCategory(type, idx, 1)} className="p-1 rounded bg-gray-100 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                      <input type="text" value={c.label} onChange={(e) => updateCategoryField(c.id, { label: e.target.value, slug: slugify(e.target.value) })} className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-gray-300 font-semibold" />
                      <span className="text-[10.5px] font-mono text-gray-500">{c.slug}</span>
                      <button type="button" onClick={() => updateCategoryField(c.id, { visible: c.visible === false })} className={`p-1.5 rounded-lg cursor-pointer ${c.visible === false ? 'bg-gray-200 text-gray-500' : 'bg-emerald-50 text-emerald-700'}`}>
                        {c.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button type="button" onClick={() => deleteCategory(c.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: MANAGE SECTIONS */}
        {activeTab === 'sections' && (
          <div className="space-y-5 text-xs">
            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 flex flex-wrap gap-2.5 items-center">
              <input type="text" placeholder="New section title..." value={newSecTitle} onChange={(e) => setNewSecTitle(e.target.value)} className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-gray-300" />
              <select value={newSecLayout} onChange={(e) => setNewSecLayout(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 bg-white font-semibold">
                <option value="alternating">Alternating (Latest)</option>
                <option value="grid3">3-Col Desktop / 2-Col Mobile</option>
                <option value="carousel">3-Col Desktop / 1.5 Scroll Mobile</option>
                <option value="wide">Wide Editorial Cards</option>
              </select>
              <input type="text" placeholder="Category slug (optional)" value={newSecCatSlug} onChange={(e) => setNewSecCatSlug(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 font-mono" />
              <button type="button" onClick={addSection} className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold inline-flex items-center gap-1 cursor-pointer"><Plus className="w-4 h-4" /> Add Section</button>
              {canEditBlogs && (
                <button type="button" disabled={savingConfig} onClick={() => savePageConfig(pageConfig, 'Blog sections saved!')} className="px-4 py-2 rounded-xl bg-agri-gold text-[#01422e] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Save className="w-4 h-4" /> {savingConfig ? 'Saving...' : 'Save All'}
                </button>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-[#dfcbba] p-5 space-y-2.5">
              {sortedSections.map((s, idx) => (
                <div key={s.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-[#fcfbf9] border border-gray-200">
                  <div className="md:col-span-1 flex gap-1">
                    <button type="button" disabled={idx === 0} onClick={() => moveSection(idx, -1)} className="p-1 rounded bg-gray-100 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" disabled={idx === sortedSections.length - 1} onClick={() => moveSection(idx, 1)} className="p-1 rounded bg-gray-100 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                  </div>
                  <input type="text" value={s.title} onChange={(e) => updateSectionField(s.id, { title: e.target.value })} className="md:col-span-3 px-2.5 py-1.5 rounded-lg border border-gray-300 font-bold" />
                  <input type="text" placeholder="category slug" value={s.categorySlug || ''} onChange={(e) => updateSectionField(s.id, { categorySlug: e.target.value })} className="md:col-span-2 px-2.5 py-1.5 rounded-lg border border-gray-300 font-mono" />
                  <select value={s.layout || 'grid3'} onChange={(e) => updateSectionField(s.id, { layout: e.target.value })} className="md:col-span-2 px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                    <option value="alternating">Alternating</option>
                    <option value="grid3">Grid (3 / 2)</option>
                    <option value="carousel">Scroll (3 / 1.5)</option>
                    <option value="wide">Wide Editorial</option>
                  </select>
                  <select value={s.theme || 'light'} onChange={(e) => updateSectionField(s.id, { theme: e.target.value })} className="md:col-span-1 px-2 py-1.5 rounded-lg border border-gray-300 bg-white">
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                  <input type="number" min="1" max="12" value={s.maxItems ?? 3} onChange={(e) => updateSectionField(s.id, { maxItems: Number(e.target.value) })} className="md:col-span-1 px-2 py-1.5 rounded-lg border border-gray-300 font-mono text-center" title="Max cards" />
                  <div className="md:col-span-2 flex justify-end gap-1.5">
                    <button type="button" onClick={() => updateSectionField(s.id, { visible: s.visible === false })} className={`p-1.5 rounded-lg cursor-pointer ${s.visible === false ? 'bg-gray-200 text-gray-500' : 'bg-emerald-50 text-emerald-700'}`}>
                      {s.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button type="button" onClick={() => deleteSection(s.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: BLOG LAYOUT BUILDER */}
        {activeTab === 'layout-builder' && (
          <BlogLayoutBuilder
            blogs={blogs}
            pageConfig={pageConfig}
            canEdit={canEditBlogs}
            onFeedback={(msg) => setFeedback(msg)}
          />
        )}

        {/* TAB 6: FEATURED BLOGS */}
        {activeTab === 'featured' && (
          <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif font-bold text-base text-[#01422e]">Select Featured Blogs (Shown Prominently)</h2>
              {canEditBlogs && (
                <button type="button" disabled={savingConfig} onClick={() => savePageConfig(pageConfig, 'Featured blogs saved!')} className="px-4 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Save className="w-4 h-4" /> Save Featured Order
                </button>
              )}
            </div>
            {(pageConfig.featuredBlogIds || []).length > 0 && (
              <div className="space-y-1.5 p-3 rounded-2xl bg-[#f5efe6]">
                <p className="font-bold text-[#01422e] text-[11px]">Selected Order:</p>
                {pageConfig.featuredBlogIds.map((fid, idx) => {
                  const found = blogs.find((b) => String(b._id || b.id) === String(fid));
                  if (!found) return null;
                  return (
                    <div key={fid} className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#dfcbba]">
                      <span className="font-bold">{idx + 1}. {found.title}</span>
                      <div className="flex gap-1">
                        <button type="button" disabled={idx === 0} onClick={() => moveFeaturedId(idx, -1)} className="p-1 bg-gray-100 rounded disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                        <button type="button" disabled={idx === pageConfig.featuredBlogIds.length - 1} onClick={() => moveFeaturedId(idx, 1)} className="p-1 bg-gray-100 rounded disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                        <button type="button" onClick={() => toggleFeaturedId(fid)} className="p-1 bg-red-50 text-red-600 rounded cursor-pointer"><X className="w-3 h-3" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {blogs.map((b) => {
                const bid = String(b._id || b.id);
                const selected = (pageConfig.featuredBlogIds || []).map(String).includes(bid);
                return (
                  <button key={bid} type="button" onClick={() => toggleFeaturedId(bid)} className={`p-3 rounded-xl border text-left transition cursor-pointer ${selected ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400' : 'bg-[#fcfbf9] border-gray-200 hover:bg-gray-50'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#01422e] line-clamp-1">{b.title}</span>
                      <Star className={`w-4 h-4 shrink-0 ${selected ? 'text-amber-500 fill-amber-400' : 'text-gray-300'}`} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: HOMEPAGE DISPLAY */}
        {activeTab === 'homepage' && (
          <form onSubmit={handleSaveHomepageConfig} className="bg-white rounded-3xl border border-[#dfcbba] p-6 space-y-4 text-xs max-w-2xl">
            <h2 className="font-serif font-bold text-base text-[#01422e]">Homepage Blog Section Controls</h2>
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input type="checkbox" checked={Boolean(homepageConfig.showOnHomepage)} onChange={(e) => setHomepageConfig((p) => ({ ...p, showOnHomepage: e.target.checked }))} className="accent-[#01422e]" />
              <span>Show Featured Blogs on Homepage</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="number" min="1" max="12" value={homepageConfig.maxCards} onChange={(e) => setHomepageConfig((p) => ({ ...p, maxCards: Number(e.target.value) }))} placeholder="Max cards" className="px-3 py-2 rounded-xl border border-gray-300" />
              <input type="text" value={homepageConfig.sectionTag} onChange={(e) => setHomepageConfig((p) => ({ ...p, sectionTag: e.target.value }))} placeholder="Section Tag" className="px-3 py-2 rounded-xl border border-gray-300" />
              <input type="text" value={homepageConfig.sectionTitle} onChange={(e) => setHomepageConfig((p) => ({ ...p, sectionTitle: e.target.value }))} placeholder="Section Title" className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300" />
              <textarea rows={2} value={homepageConfig.sectionSubtitle} onChange={(e) => setHomepageConfig((p) => ({ ...p, sectionSubtitle: e.target.value }))} placeholder="Section Subtitle" className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-300" />
            </div>
            {canEditBlogs && (
              <button type="submit" disabled={savingHomeCfg} className="px-5 py-2.5 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer disabled:opacity-50">
                {savingHomeCfg ? 'Saving...' : 'Save Homepage Blog Settings'}
              </button>
            )}
          </form>
        )}
      </main>

      {/* CREATE / EDIT ARTICLE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto">
          <form onSubmit={handleSubmitArticle} className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-7 border border-[#dfcbba] shadow-2xl space-y-5 my-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="font-serif font-bold text-lg text-[#01422e]">
                {editingBlog ? 'Edit Article' : 'Create New Article'}
              </h2>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1.5 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Article Title (H1) *</label>
                <input type="text" required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300 font-serif font-bold text-sm" />
              </div>
              <div>
                <label className="block font-bold mb-1">Author</label>
                <input type="text" value={form.author} onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Read Time</label>
                  <input type="text" value={form.readTime} onChange={(e) => setForm((p) => ({ ...p, readTime: e.target.value }))} placeholder="4 min read" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Publish Date</label>
                  <input type="date" value={form.publishDate} onChange={(e) => setForm((p) => ({ ...p, publishDate: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Desktop Featured Image / Video *</label>
                <div className="flex gap-2">
                  <input type="text" value={form.mediaUrl} onChange={(e) => setForm((p) => ({ ...p, mediaUrl: e.target.value }))} placeholder="Upload or paste URL" className="flex-1 px-3 py-2 rounded-xl border border-gray-300" />
                  <label className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" /> {uploadingField === 'art_desk' ? '...' : 'Upload'}
                    <input type="file" accept="image/*,video/*" className="hidden" onChange={(e) => uploadImageOrVideo(e.target.files?.[0], 'art_desk', (url, mt) => setForm((p) => ({ ...p, mediaUrl: url, mediaType: mt })))} />
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Mobile Featured Image (Optional)</label>
                <div className="flex gap-2">
                  <input type="text" value={form.mobileMediaUrl} onChange={(e) => setForm((p) => ({ ...p, mobileMediaUrl: e.target.value }))} placeholder="Upload or paste URL" className="flex-1 px-3 py-2 rounded-xl border border-gray-300" />
                  <label className="px-3 py-2 rounded-xl bg-[#f5efe6] text-[#01422e] font-bold cursor-pointer inline-flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" /> {uploadingField === 'art_mob' ? '...' : 'Upload'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadImageOrVideo(e.target.files?.[0], 'art_mob', (url) => setForm((p) => ({ ...p, mobileMediaUrl: url })))} />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Short Excerpt / Summary</label>
                <textarea rows={2} value={form.excerpt} onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Article Content * <span className="font-normal text-gray-500">(Use ## for H2, ### for H3, - for bullets, &gt; for quote — auto-builds Table of Contents)</span></label>
                <textarea rows={8} required value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-gray-300 font-sans leading-relaxed" />
              </div>
            </div>

            {/* Dual Multi-Category Assignment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba]">
              <div>
                <p className="font-bold text-[#01422e] mb-2">Content Categories (multi-select)</p>
                <div className="flex flex-wrap gap-1.5">
                  {contentCats.filter((c) => c.slug !== 'all-posts').map((c) => (
                    <label key={c.id} className={`px-2.5 py-1 rounded-full border cursor-pointer font-semibold ${form.contentCategories.includes(c.slug) ? 'bg-[#01422e] text-[#EEDCCD] border-[#01422e]' : 'bg-white border-gray-300'}`}>
                      <input type="checkbox" className="hidden" checked={form.contentCategories.includes(c.slug)} onChange={() => toggleFormArray('contentCategories', c.slug)} />
                      {c.label}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-bold text-[#01422e] mb-2">Product Categories (multi-select)</p>
                <div className="flex flex-wrap gap-1.5">
                  {productCats.filter((c) => c.slug !== 'all-products').map((c) => (
                    <label key={c.id} className={`px-2.5 py-1 rounded-full border cursor-pointer font-semibold ${form.productCategories.includes(c.slug) ? 'bg-[#01422e] text-[#EEDCCD] border-[#01422e]' : 'bg-white border-gray-300'}`}>
                      <input type="checkbox" className="hidden" checked={form.productCategories.includes(c.slug)} onChange={() => toggleFormArray('productCategories', c.slug)} />
                      {c.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Related Products Picker */}
            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
              <p className="font-bold text-[#01422e]">Related Products (Link catalogue products)</p>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {products.map((p) => {
                  const pid = String(p._id || p.id);
                  const active = form.relatedProductIds.includes(pid);
                  return (
                    <label key={pid} className={`px-2.5 py-1 rounded-lg border cursor-pointer ${active ? 'bg-emerald-700 text-white border-emerald-700 font-bold' : 'bg-white border-gray-300'}`}>
                      <input type="checkbox" className="hidden" checked={active} onChange={() => toggleFormArray('relatedProductIds', pid)} />
                      {p.name}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* References Editor */}
            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#01422e]">References (Evidence-based sources)</p>
                <button type="button" onClick={() => setForm((p) => ({ ...p, references: [...(p.references || []), { title: '', url: '' }] }))} className="text-[#01422e] font-bold hover:underline cursor-pointer">+ Add Reference</button>
              </div>
              {(form.references || []).map((r, i) => (
                <div key={i} className="flex gap-2">
                  <input type="text" placeholder="Source title" value={r.title || ''} onChange={(e) => setForm((p) => ({ ...p, references: p.references.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) }))} className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white" />
                  <input type="text" placeholder="https://..." value={r.url || ''} onChange={(e) => setForm((p) => ({ ...p, references: p.references.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) }))} className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white font-mono" />
                  <button type="button" onClick={() => setForm((p) => ({ ...p, references: p.references.filter((_, j) => j !== i) }))} className="p-1.5 text-red-600 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>

            {/* FAQs Editor */}
            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#01422e]">Frequently Asked Questions (FAQPage Schema)</p>
                <button type="button" onClick={() => setForm((p) => ({ ...p, faqs: [...(p.faqs || []), { question: '', answer: '' }] }))} className="text-[#01422e] font-bold hover:underline cursor-pointer">+ Add FAQ</button>
              </div>
              {(form.faqs || []).map((f, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input type="text" placeholder="Question" value={f.question || ''} onChange={(e) => setForm((p) => ({ ...p, faqs: p.faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)) }))} className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white" />
                  <input type="text" placeholder="Answer" value={f.answer || ''} onChange={(e) => setForm((p) => ({ ...p, faqs: p.faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)) }))} className="sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white" />
                  <button type="button" onClick={() => setForm((p) => ({ ...p, faqs: p.faqs.filter((_, j) => j !== i) }))} className="sm:col-span-1 p-1.5 text-red-600 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>

            {/* SEO Settings */}
            <div className="p-4 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <p className="sm:col-span-2 font-bold text-[#01422e]">SEO Settings</p>
              <input type="text" placeholder="Meta Title" value={form.metaTitle} onChange={(e) => setForm((p) => ({ ...p, metaTitle: e.target.value }))} className="px-3 py-2 rounded-lg border border-gray-300 bg-white" />
              <input type="text" placeholder="URL Slug (auto if blank)" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} className="px-3 py-2 rounded-lg border border-gray-300 bg-white font-mono" />
              <input type="text" placeholder="Image ALT Text" value={form.imageAlt} onChange={(e) => setForm((p) => ({ ...p, imageAlt: e.target.value }))} className="px-3 py-2 rounded-lg border border-gray-300 bg-white" />
              <input type="text" placeholder="Canonical URL (optional)" value={form.canonicalUrl} onChange={(e) => setForm((p) => ({ ...p, canonicalUrl: e.target.value }))} className="px-3 py-2 rounded-lg border border-gray-300 bg-white font-mono" />
              <textarea rows={2} placeholder="Meta Description" value={form.seoDescription} onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-300 bg-white" />
            </div>

            {/* Publishing Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
              <div className="flex flex-wrap items-center gap-3">
                <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="px-3 py-2 rounded-xl border border-gray-300 bg-white font-bold">
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="unpublished">Unpublished</option>
                  <option value="scheduled">Scheduled</option>
                </select>
                {form.status === 'scheduled' && (
                  <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))} className="px-3 py-2 rounded-xl border border-gray-300" />
                )}
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input type="checkbox" checked={Boolean(form.isFeatured)} onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))} className="accent-[#01422e]" />
                  <span>Featured</span>
                </label>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl border border-gray-300 font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting || Boolean(uploadingField)} className="px-6 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer disabled:opacity-50">
                  {submitting ? 'Saving...' : editingBlog ? 'Save Changes' : 'Save Article'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        title="Delete Blog Article"
        message={`Delete "${deleteConfirm.title}" permanently?`}
        confirmText="Delete"
        loading={deleteConfirm.loading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, id: null, title: '', loading: false })}
      />
    </>
  );
}
