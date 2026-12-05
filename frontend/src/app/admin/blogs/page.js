"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import ModuleAccessDenied from '../../../components/admin/ModuleAccessDenied';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit3,
  Image as ImageIcon,
  Video,
  Upload,
  Calendar,
  Eye,
  X,
  Sparkles,
  RefreshCw,
  Clock,
  ArrowUp,
  ArrowDown,
  Star,
  Globe,
  FileClock,
  Save,
} from 'lucide-react';

const MAX_BLOG_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function AdminBlogsPage() {
  const { isHead, canAccessModule, canPerformAction } = useAuth();
  const canViewBlogs = isHead || canAccessModule('content');
  const canAddBlogs = isHead || canPerformAction('content', 'add');
  const canEditBlogs = isHead || canPerformAction('content', 'edit');
  const canDeleteBlogs = isHead || canPerformAction('content', 'delete');

  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Homepage Blog Integration Controls (PDF Page 4)
  const [homepageConfig, setHomepageConfig] = useState({
    showOnHomepage: true,
    maxCards: 3,
    sectionTag: 'Vedic Journal & Insights',
    sectionTitle: 'Agrivedam Stories & Wellness Guides',
    sectionSubtitle: 'Explore farm wisdom, pure A2 bilona nutrition, and traditional kitchen practices.',
  });
  const [savingHomeCfg, setSavingHomeCfg] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [previewBlog, setPreviewBlog] = useState(null);

  // Form State
  const [form, setForm] = useState({
    title: '',
    slug: '',
    headingLine: '',
    excerpt: '',
    description: '',
    seoDescription: '',
    mediaUrl: '',
    mediaType: 'image',
    imageAlt: '',
    category: 'Vedic Wellness',
    author: 'Agrivedam Team',
    readTime: '3 min read',
    publishDate: new Date().toISOString().split('T')[0],
    status: 'published',
    scheduledAt: '',
    isPublished: true,
    isFeatured: false,
    displayOrder: 0,
  });

  // Delete Confirm Modal
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    id: null,
    title: '',
    loading: false
  });

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const [res, hpRes] = await Promise.all([
        api.getBlogs(true),
        api.getBlogHomepageConfig().catch(() => null),
      ]);
      if (res && res.success && Array.isArray(res.blogs)) {
        setBlogs(res.blogs);
      }
      if (hpRes && hpRes.success && hpRes.config) {
        setHomepageConfig((prev) => ({ ...prev, ...hpRes.config }));
      }
    } catch (err) {
      console.error('Error fetching blogs:', err);
      setFeedback({ text: 'Failed to load blog articles.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  const handleSaveHomepageConfig = async (e) => {
    e.preventDefault();
    setSavingHomeCfg(true);
    try {
      const res = await api.updateBlogHomepageConfig(homepageConfig);
      if (res && res.success) {
        setFeedback({ text: 'Homepage blog visibility and card count saved!', type: 'success' });
      } else {
        setFeedback({ text: res?.message || 'Failed to save homepage blog config.', type: 'error' });
      }
    } finally {
      setSavingHomeCfg(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingBlog(null);
    setForm({
      title: '',
      slug: '',
      headingLine: '',
      excerpt: '',
      description: '',
      seoDescription: '',
      mediaUrl: '',
      mediaType: 'image',
      imageAlt: '',
      category: 'Vedic Wellness',
      author: 'Agrivedam Team',
      readTime: '3 min read',
      publishDate: new Date().toISOString().split('T')[0],
      status: 'published',
      scheduledAt: '',
      isPublished: true,
      isFeatured: false,
      displayOrder: blogs.length,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (blog) => {
    setEditingBlog(blog);
    const derivedStatus = blog.status || (blog.isPublished === false ? 'unpublished' : 'published');
    setForm({
      title: blog.title || '',
      slug: blog.slug || '',
      headingLine: blog.headingLine || '',
      excerpt: blog.excerpt || '',
      description: blog.description || '',
      seoDescription: blog.seoDescription || '',
      mediaUrl: blog.mediaUrl || '',
      mediaType: blog.mediaType || 'image',
      imageAlt: blog.imageAlt || '',
      category: blog.category || 'Vedic Wellness',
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

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/mp4|webm|mov|m4v/i.test(file.name) && file.size > MAX_BLOG_IMAGE_BYTES) {
      setFeedback({ text: `Cover image exceeds 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`, type: 'error' });
      e.target.value = '';
      return;
    }

    try {
      setUploadingMedia(true);
      const res = await api.uploadFile(file);
      if (res && res.success && res.url) {
        setForm(prev => ({
          ...prev,
          mediaUrl: res.url,
          mediaType: res.mediaType || (/mp4|webm|mov|m4v/i.test(file.name) ? 'video' : 'image')
        }));
        setFeedback({ text: 'Media file uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'File upload failed.', type: 'error' });
      }
    } catch (err) {
      console.error('Upload error:', err);
      setFeedback({ text: 'Failed to upload media file.', type: 'error' });
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ text: 'Article title is required.', type: 'error' });
      return;
    }
    if (!form.mediaUrl.trim()) {
      setFeedback({ text: 'Please upload or enter a cover image or video URL.', type: 'error' });
      return;
    }
    if (!form.description.trim()) {
      setFeedback({ text: 'Full article content is required.', type: 'error' });
      return;
    }
    if (form.status === 'scheduled' && !form.scheduledAt) {
      setFeedback({ text: 'Please select a scheduled date and time for Scheduled Publish.', type: 'error' });
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...form,
        isPublished: form.status === 'published',
      };
      const res = editingBlog
        ? await api.updateBlog(editingBlog._id || editingBlog.id, payload)
        : await api.createBlog(payload);

      if (res && res.success) {
        setFeedback({
          text: res.message || (editingBlog ? 'Blog article updated!' : 'Blog article saved!'),
          type: 'success'
        });
        setIsModalOpen(false);
        fetchBlogs();
      } else {
        setFeedback({ text: res?.message || 'Failed to save blog.', type: 'error' });
      }
    } catch (err) {
      console.error('Submit blog error:', err);
      setFeedback({ text: 'An error occurred while saving the blog.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggle = async (blog, patch, msg) => {
    const res = await api.updateBlog(blog._id || blog.id, patch);
    if (res && res.success) {
      setFeedback({ text: msg, type: 'success' });
      fetchBlogs();
    } else {
      setFeedback({ text: res?.message || 'Failed to update blog.', type: 'error' });
    }
  };

  const handleMove = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= blogs.length) return;
    const copy = [...blogs];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setBlogs(copy);
    await api.reorderBlogs(copy.map((b) => b._id || b.id));
  };

  const handleDeleteClick = (blog) => {
    setDeleteConfirm({
      isOpen: true,
      id: blog._id || blog.id,
      title: blog.title,
      loading: false
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm.id) return;
    try {
      setDeleteConfirm(prev => ({ ...prev, loading: true }));
      const res = await api.deleteBlog(deleteConfirm.id);
      if (res && res.success) {
        setFeedback({ text: 'Blog article removed successfully.', type: 'success' });
        fetchBlogs();
      } else {
        setFeedback({ text: res?.message || 'Failed to delete blog.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Failed to delete blog article.', type: 'error' });
    } finally {
      setDeleteConfirm({ isOpen: false, id: null, title: '', loading: false });
    }
  };

  if (!canViewBlogs) {
    return <ModuleAccessDenied moduleTitle="Blog & Homepage Journal Manager" />;
  }

  return (
    <>
      <AdminHeader
        title="Blog & Homepage Journal Manager"
        subtitle="Create drafts, schedule publications, configure homepage blog cards, SEO metadata & custom URL slugs"
      />

      <main className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-[1550px] w-full mx-auto">
        <FeedbackBanner feedback={feedback} onClose={() => setFeedback({ text: '', type: '' })} />

        {/* Homepage Blog Section Publishing Controls */}
        <form onSubmit={handleSaveHomepageConfig} className="bg-white rounded-2xl border border-[#dfcbba] p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100">
            <div>
              <h2 className="font-serif font-bold text-sm sm:text-base text-[#01422e] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-agri-gold-dark" />
                <span>Homepage Blog Section Controls</span>
              </h2>
              <p className="text-[11px] text-gray-500">Toggle homepage visibility and configure how many featured articles appear on the storefront homepage.</p>
            </div>
            {canEditBlogs && (
              <button
                type="submit"
                disabled={savingHomeCfg}
                className="px-4 py-2 rounded-xl bg-[#01422e] hover:bg-[#025a3f] text-agri-gold text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingHomeCfg ? 'Saving...' : 'Save Homepage Settings'}</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs items-end">
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#fcfbf9] border border-gray-200 cursor-pointer font-bold text-[#01422e]">
              <input
                type="checkbox"
                checked={Boolean(homepageConfig.showOnHomepage)}
                onChange={(e) => setHomepageConfig((p) => ({ ...p, showOnHomepage: e.target.checked }))}
                className="w-4 h-4 accent-[#01422e]"
              />
              <span>Show Blog Section on Homepage</span>
            </label>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Homepage Cards Count (1–12)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={homepageConfig.maxCards}
                onChange={(e) => setHomepageConfig((p) => ({ ...p, maxCards: Number(e.target.value) || 3 }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Homepage Section Tag</label>
              <input
                type="text"
                value={homepageConfig.sectionTag}
                onChange={(e) => setHomepageConfig((p) => ({ ...p, sectionTag: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Homepage Section Heading</label>
              <input
                type="text"
                value={homepageConfig.sectionTitle}
                onChange={(e) => setHomepageConfig((p) => ({ ...p, sectionTitle: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
          </div>
        </form>

        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div>
            <h2 className="text-base font-bold text-[#01422e] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-agri-gold-dark" />
              <span>All Blog Articles ({blogs.length})</span>
            </h2>
            <p className="text-xs text-gray-500">Only Published articles (or Scheduled past trigger time) appear on /blogs and the Homepage.</p>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={fetchBlogs} className="p-2 text-gray-500 hover:text-agri-green bg-agri-cream/30 hover:bg-agri-cream/60 rounded-xl transition cursor-pointer" title="Refresh">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-agri-green' : ''}`} />
            </button>
            {canAddBlogs && (
              <button onClick={handleOpenCreate} className="px-4 py-2 bg-[#01422e] text-white hover:bg-[#025a3f] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs">
                <Plus className="w-4 h-4 text-agri-gold" />
                <span>Create New Article</span>
              </button>
            )}
          </div>
        </div>

        {/* Blog Cards Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20 bg-white rounded-3xl border border-[#dfcbba]">
            <RefreshCw className="w-7 h-7 text-agri-green animate-spin mr-3" />
            <span className="text-sm font-semibold text-gray-600">Loading blog articles...</span>
          </div>
        ) : blogs.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#dfcbba] space-y-4 shadow-xs">
            <div className="w-16 h-16 bg-agri-cream/50 rounded-full flex items-center justify-center mx-auto text-agri-gold-dark">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#01422e]">No Blog Articles Created Yet</h3>
            <button onClick={handleOpenCreate} className="px-5 py-2.5 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition inline-flex items-center gap-2 cursor-pointer">
              <Plus className="w-4 h-4 text-agri-gold" />
              <span>Write Your First Blog Article</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogs.map((blog, idx) => {
              const st = blog.status || (blog.isPublished === false ? 'unpublished' : 'published');
              return (
                <div key={blog._id || blog.id} className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col group">
                  <div className="relative aspect-video w-full bg-black/5 overflow-hidden">
                    {blog.mediaType === 'video' ? (
                      <video src={blog.mediaUrl} controls className="w-full h-full object-cover" poster="/logo.png" />
                    ) : (
                      <div className="relative w-full h-full">
                        <Image src={blog.mediaUrl || '/logo.png'} alt={blog.imageAlt || blog.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                        st === 'published' ? 'bg-emerald-600 text-white' : st === 'scheduled' ? 'bg-blue-600 text-white' : st === 'draft' ? 'bg-amber-500 text-white' : 'bg-gray-600 text-white'
                      }`}>
                        {st === 'published' ? <Globe className="w-3 h-3" /> : <FileClock className="w-3 h-3" />}
                        <span>{st}</span>
                      </span>
                      {blog.isFeatured && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-agri-gold text-[#01422e] flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> Homepage
                        </span>
                      )}
                    </div>

                    <div className="absolute top-2.5 right-2.5 flex gap-1 z-10">
                      <button type="button" onClick={() => handleMove(idx, -1)} disabled={idx === 0} className="p-1 bg-white/90 rounded-lg disabled:opacity-40 cursor-pointer" title="Move Earlier"><ArrowUp className="w-3 h-3 text-gray-800" /></button>
                      <button type="button" onClick={() => handleMove(idx, 1)} disabled={idx === blogs.length - 1} className="p-1 bg-white/90 rounded-lg disabled:opacity-40 cursor-pointer" title="Move Later"><ArrowDown className="w-3 h-3 text-gray-800" /></button>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] text-gray-500 font-semibold">
                        <span>{blog.category || 'Vedic Wellness'}</span>
                        <span className="font-mono">/{blog.slug}</span>
                      </div>
                      <h3 className="font-serif font-bold text-sm text-[#01422e] line-clamp-2 leading-snug">{blog.title}</h3>
                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{blog.excerpt || blog.description}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <div className="flex items-center justify-between text-[10px] text-gray-500">
                        <span>By {blog.author || 'Agrivedam Team'} • {blog.readTime || '3 min'}</span>
                        <span>{new Date(blog.publishDate || blog.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5">
                        {canEditBlogs ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(blog, { isFeatured: !blog.isFeatured }, blog.isFeatured ? 'Removed from Homepage featured selection.' : 'Marked as Featured on Homepage!')}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${blog.isFeatured ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                            >
                              {blog.isFeatured ? '★ Featured' : 'Feature'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(blog, { status: st === 'published' ? 'unpublished' : 'published', isPublished: st !== 'published' }, st === 'published' ? 'Article unpublished.' : 'Article published live!')}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${st === 'published' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}
                            >
                              {st === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                          </div>
                        ) : <div />}
                        <div className="flex items-center gap-1">
                          <button onClick={() => setPreviewBlog(blog)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer" title="Preview"><Eye className="w-3.5 h-3.5" /></button>
                          {canEditBlogs && (
                            <button onClick={() => handleOpenEdit(blog)} className="p-1.5 text-[#01422e] hover:bg-gray-100 rounded-lg cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                          )}
                          {canDeleteBlogs && (
                            <button onClick={() => handleDeleteClick(blog)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 !mt-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 my-6 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-base font-bold text-[#01422e] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-agri-gold-dark" />
                  <span>{editingBlog ? 'Edit Article' : 'Create Blog Article'}</span>
                </h3>
                <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 text-gray-500 hover:text-gray-800 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Article Title *</label>
                    <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Traditional Bilona Churning" className="w-full px-3 py-2 rounded-xl border border-gray-300 font-semibold" required />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">URL Slug (auto-generated if blank)</label>
                    <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. traditional-bilona-churning" className="w-full px-3 py-2 rounded-xl border border-gray-300 font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Tagline / Subtitle</label>
                    <input type="text" value={form.headingLine} onChange={(e) => setForm({ ...form, headingLine: e.target.value })} placeholder="e.g. Ancient Vedic Health Insights" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">SEO Meta Description</label>
                    <input type="text" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} placeholder="Concise summary for search engines (140-160 chars)" className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Excerpt (Card summary for Homepage &amp; /blogs)</label>
                  <textarea rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Short 1-2 sentence hook displayed on Homepage & Blog grid..." className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                </div>

                <div className="p-3.5 rounded-2xl bg-[#fcfbf9] border border-[#dfcbba] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#01422e] flex items-center gap-1.5"><ImageIcon className="w-4 h-4 text-agri-gold-dark" /> Cover Media *</span>
                    <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      Recommended: 1200 × 675 px (16:9), max 5 MB image
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input type="text" value={form.mediaUrl} onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })} placeholder="Cover image/video URL or upload..." className="sm:col-span-6 px-3 py-2 rounded-xl border border-gray-300 bg-white" required />
                    <input type="text" value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} placeholder="Cover image alt text" className="sm:col-span-4 px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    <label className="sm:col-span-2 px-3 py-2 bg-[#01422e] text-agri-gold rounded-xl font-bold text-center cursor-pointer flex items-center justify-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingMedia ? '...' : 'Upload'}</span>
                      <input type="file" accept="image/*,video/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Full Article Content *</label>
                  <textarea rows={6} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Write the complete article story..." className="w-full px-3 py-2 rounded-xl border border-gray-300" required />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Category</label>
                    <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Author</label>
                    <input type="text" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Publication Date</label>
                    <input type="date" value={form.publishDate} onChange={(e) => setForm({ ...form, publishDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end p-3.5 rounded-2xl bg-gray-50 border border-gray-200">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Publication Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white font-bold">
                      <option value="published">Published (Live)</option>
                      <option value="draft">Draft (Hidden)</option>
                      <option value="scheduled">Scheduled Publish</option>
                      <option value="unpublished">Unpublished (Hidden)</option>
                    </select>
                  </div>
                  {form.status === 'scheduled' ? (
                    <div>
                      <label className="block font-bold text-blue-800 mb-1">Scheduled Date &amp; Time *</label>
                      <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-blue-300 bg-white" required />
                    </div>
                  ) : (
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Display Order</label>
                      <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 0 })} className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white" />
                    </div>
                  )}
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-gray-200 cursor-pointer font-bold text-[#01422e]">
                    <input type="checkbox" checked={Boolean(form.isFeatured)} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="w-4 h-4 accent-[#01422e]" />
                    <span>Featured on Homepage</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setPreviewBlog(form)} className="px-4 py-2 rounded-xl border border-[#01422e] text-[#01422e] font-bold cursor-pointer flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl border border-gray-300 text-gray-600 font-bold cursor-pointer">Cancel</button>
                  <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-[#01422e] text-agri-gold font-bold cursor-pointer">
                    {submitting ? 'Saving...' : form.status === 'draft' ? 'Save Draft' : form.status === 'scheduled' ? 'Schedule Publish' : 'Save & Publish'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Inline Article Preview Modal */}
        {previewBlog && (
          <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#fcfbf9] rounded-3xl max-w-3xl w-full max-h-[88vh] overflow-y-auto border border-[#dfcbba] shadow-2xl">
              <div className="bg-[#01422e] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
                <span className="font-serif font-bold text-sm">Article Preview ({previewBlog.status || 'draft'})</span>
                <button type="button" onClick={() => setPreviewBlog(null)} className="px-3 py-1 rounded-lg bg-white/15 text-xs font-bold cursor-pointer">Close Preview</button>
              </div>
              <div className="p-6 space-y-4">
                <span className="px-3 py-1 rounded-full bg-[#01422e] text-agri-gold text-[10px] font-bold uppercase">{previewBlog.category}</span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#01422e]">{previewBlog.title}</h2>
                <p className="text-xs text-gray-500">By {previewBlog.author} • {previewBlog.readTime}</p>
                {previewBlog.mediaUrl && (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black/5 border border-[#dfcbba]">
                    <img src={previewBlog.mediaUrl} alt={previewBlog.imageAlt || previewBlog.title} className="w-full h-full object-cover" />
                  </div>
                )}
                {previewBlog.excerpt && <p className="text-sm font-semibold text-[#01422e] italic bg-[#f5efe6] p-3.5 rounded-xl">{previewBlog.excerpt}</p>}
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{previewBlog.description}</p>
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          isOpen={deleteConfirm.isOpen}
          onClose={() => setDeleteConfirm({ isOpen: false, id: null, title: '', loading: false })}
          onConfirm={handleConfirmDelete}
          title="Delete Blog Article?"
          message={`Permanently delete "${deleteConfirm.title}"?`}
          confirmText="Yes, Delete"
          confirmColor="red"
          loading={deleteConfirm.loading}
        />
      </main>
    </>
  );
}
