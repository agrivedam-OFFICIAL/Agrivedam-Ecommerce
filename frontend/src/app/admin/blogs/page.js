"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import ConfirmModal from '../../../components/ConfirmModal';
import { api } from '../../../lib/api';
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
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles,
  RefreshCw,
  Clock,
  User,
  ArrowRight
} from 'lucide-react';

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Form State
  const [form, setForm] = useState({
    title: '',
    headingLine: '',
    description: '',
    mediaUrl: '',
    mediaType: 'image',
    category: 'Vedic Wellness',
    author: 'Agrivedam Team',
    readTime: '3 min read',
    isPublished: true
  });

  // Delete Confirm Modal
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    id: null,
    title: '',
    loading: false
  });

  // Fetch blogs
  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const res = await api.getBlogs(true); // true = get all including unpublished
      if (res && res.success && Array.isArray(res.blogs)) {
        setBlogs(res.blogs);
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

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingBlog(null);
    setForm({
      title: '',
      headingLine: '',
      description: '',
      mediaUrl: '',
      mediaType: 'image',
      category: 'Vedic Wellness',
      author: 'Agrivedam Team',
      readTime: '3 min read',
      isPublished: true
    });
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (blog) => {
    setEditingBlog(blog);
    setForm({
      title: blog.title || '',
      headingLine: blog.headingLine || '',
      description: blog.description || '',
      mediaUrl: blog.mediaUrl || '',
      mediaType: blog.mediaType || 'image',
      category: blog.category || 'Vedic Wellness',
      author: blog.author || 'Agrivedam Team',
      readTime: blog.readTime || '3 min read',
      isPublished: blog.isPublished !== false
    });
    setIsModalOpen(true);
  };

  // Handle direct file upload (image or video)
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingMedia(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await api.uploadFile(formData);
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

  // Handle Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ text: 'Blog title is required.', type: 'error' });
      return;
    }
    if (!form.mediaUrl.trim()) {
      setFeedback({ text: 'Please upload or enter an image or video URL.', type: 'error' });
      return;
    }
    if (!form.description.trim()) {
      setFeedback({ text: 'Blog description / story is required.', type: 'error' });
      return;
    }

    try {
      setSubmitting(true);
      let res;
      if (editingBlog) {
        res = await api.updateBlog(editingBlog._id || editingBlog.id, form);
      } else {
        res = await api.createBlog(form);
      }

      if (res && res.success) {
        setFeedback({
          text: editingBlog ? 'Blog article updated successfully!' : 'New blog article published successfully!',
          type: 'success'
        });
        setIsModalOpen(false);
        fetchBlogs();
      } else {
        setFeedback({ text: res.message || 'Failed to save blog.', type: 'error' });
      }
    } catch (err) {
      console.error('Submit blog error:', err);
      setFeedback({ text: 'An error occurred while saving the blog.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  // Trigger Delete
  const handleDeleteClick = (blog) => {
    setDeleteConfirm({
      isOpen: true,
      id: blog._id || blog.id,
      title: blog.title,
      loading: false
    });
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteConfirm.id) return;
    try {
      setDeleteConfirm(prev => ({ ...prev, loading: true }));
      const res = await api.deleteBlog(deleteConfirm.id);
      if (res && res.success) {
        setFeedback({ text: 'Blog article removed successfully.', type: 'success' });
        fetchBlogs();
      } else {
        setFeedback({ text: res.message || 'Failed to delete blog.', type: 'error' });
      }
    } catch (err) {
      console.error('Delete error:', err);
      setFeedback({ text: 'Failed to delete blog article.', type: 'error' });
    } finally {
      setDeleteConfirm({ isOpen: false, id: null, title: '', loading: false });
    }
  };

  return (
    <>
      <AdminHeader
        title="Blog Articles & Video Stories Management"
        subtitle="Create, edit, and publish engaging articles, guides, and videos for your customers"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div>
            <h2 className="text-base font-bold text-[#01422e] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-agri-gold-dark" />
              Published Blog Articles ({blogs.length})
            </h2>
            <p className="text-xs text-gray-500">Live articles with featured media, catchy headings, and full descriptions</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchBlogs}
              className="p-2 text-gray-500 hover:text-agri-green bg-agri-cream/30 hover:bg-agri-cream/60 rounded-xl transition"
              title="Refresh Articles"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-agri-green' : ''}`} />
            </button>
            <button
              onClick={handleOpenCreate}
              className="px-4 py-2 bg-[#01422e] text-white hover:bg-[#025a3f] rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4 text-agri-gold" />
              <span>Create New Blog</span>
            </button>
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
            <div className="max-w-md mx-auto">
              <h3 className="font-serif text-lg font-bold text-[#01422e]">No Blog Articles Created Yet</h3>
              <p className="text-xs text-gray-500 mt-1">
                You haven&apos;t published any blog stories or video guides yet. Click &quot;Create New Blog&quot; above to add your first article with images or video, catchy heading, and description.
              </p>
            </div>
            <button
              onClick={handleOpenCreate}
              className="px-5 py-2.5 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition inline-flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4 text-agri-gold" />
              <span>Write Your First Blog Article</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogs.map((blog) => (
              <div
                key={blog._id || blog.id}
                className="bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col group"
              >
                {/* Media Preview Box */}
                <div className="relative aspect-video w-full bg-black/5 overflow-hidden">
                  {blog.mediaType === 'video' ? (
                    <video
                      src={blog.mediaUrl}
                      controls
                      className="w-full h-full object-cover"
                      poster="/logo.png"
                    />
                  ) : (
                    <div className="relative w-full h-full">
                      <Image
                        src={blog.mediaUrl || '/logo.png'}
                        alt={blog.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  {/* Badges Overlay */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#01422e]/90 text-agri-gold uppercase tracking-wider backdrop-blur-xs">
                      {blog.category || 'Article'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-white backdrop-blur-xs flex items-center gap-1">
                      {blog.mediaType === 'video' ? <Video className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                      <span className="capitalize">{blog.mediaType}</span>
                    </span>
                  </div>

                  {!blog.isPublished && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white uppercase tracking-wider z-10">
                      Draft
                    </span>
                  )}
                </div>

                {/* Content Box */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    {blog.headingLine && (
                      <p className="text-[11px] font-bold uppercase tracking-wider text-agri-gold-dark line-clamp-1">
                        {blog.headingLine}
                      </p>
                    )}
                    <h3 className="font-serif font-bold text-sm text-[#01422e] line-clamp-2 leading-snug">
                      {blog.title}
                    </h3>
                    <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                      {blog.description}
                    </p>
                  </div>

                  {/* Meta & Actions */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gray-400" />
                        {blog.readTime || '3 min read'}
                      </span>
                      <span>•</span>
                      <span>{new Date(blog.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(blog)}
                        className="p-1.5 text-gray-500 hover:text-[#01422e] hover:bg-gray-100 rounded-lg transition cursor-pointer"
                        title="Edit Article"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(blog)}
                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                        title="Delete Article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 !mt-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-gray-100 space-y-4 my-8">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-base font-bold text-[#01422e] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-agri-gold-dark" />
                  {editingBlog ? 'Edit Blog Article' : 'Create New Blog Article'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {/* 1. Title / Heading */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Blog Title / Main Headline <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Traditional Bilona Churning: Why Pure A2 Cow Ghee is Liquid Gold"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs font-medium"
                    required
                  />
                </div>

                {/* 2. Heading Line / Subtitle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Heading Line / Catchy Tagline
                    </label>
                    <input
                      type="text"
                      value={form.headingLine}
                      onChange={(e) => setForm({ ...form, headingLine: e.target.value })}
                      placeholder="e.g. Ancient Vedic Health Insights"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs cursor-pointer"
                    >
                      <option value="Pure Desi Ghee">Pure Desi Ghee</option>
                      <option value="Stone Ground Aata">Stone Ground Aata</option>
                      <option value="Organic Masale">Organic Masale</option>
                      <option value="Vedic Wellness">Vedic Wellness</option>
                      <option value="Ayurvedic Nutrition">Ayurvedic Nutrition</option>
                      <option value="Farm Stories">Farm Stories</option>
                    </select>
                  </div>
                </div>

                {/* 3. Media: Image or Video */}
                <div className="bg-agri-cream/20 p-3.5 rounded-2xl border border-agri-cream-dark space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#01422e] flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-agri-gold-dark" />
                      Featured Media (Image or Video) <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] font-semibold text-gray-700 cursor-pointer">
                        <input
                          type="radio"
                          name="mediaType"
                          value="image"
                          checked={form.mediaType === 'image'}
                          onChange={() => setForm({ ...form, mediaType: 'image' })}
                          className="text-[#01422e] focus:ring-[#01422e]"
                        />
                        Image
                      </label>
                      <label className="flex items-center gap-1 text-[11px] font-semibold text-gray-700 cursor-pointer">
                        <input
                          type="radio"
                          name="mediaType"
                          value="video"
                          checked={form.mediaType === 'video'}
                          onChange={() => setForm({ ...form, mediaType: 'video' })}
                          className="text-[#01422e] focus:ring-[#01422e]"
                        />
                        Video
                      </label>
                    </div>
                  </div>

                  {/* Media Input & File Uploader */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={form.mediaUrl}
                      onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                      placeholder="Enter Image/Video URL or upload a file directly..."
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs"
                      required
                    />
                    <label className="px-3 py-2 bg-white border border-gray-200 hover:border-agri-green rounded-xl text-gray-700 hover:text-agri-green text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition">
                      <Upload className={`w-3.5 h-3.5 ${uploadingMedia ? 'animate-bounce text-agri-green' : ''}`} />
                      <span>{uploadingMedia ? 'Uploading...' : 'Upload File'}</span>
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime"
                        onChange={handleFileUpload}
                        className="hidden"
                        disabled={uploadingMedia}
                      />
                    </label>
                  </div>

                  {/* Live Media Preview */}
                  {form.mediaUrl && (
                    <div className="relative aspect-video max-h-48 w-full rounded-xl overflow-hidden bg-black/10 border border-gray-200">
                      {form.mediaType === 'video' ? (
                        <video src={form.mediaUrl} controls className="w-full h-full object-cover" />
                      ) : (
                        <div className="relative w-full h-full">
                          <Image
                            src={form.mediaUrl}
                            alt="Media Preview"
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 4. Description / Full Article Story */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Blog Description &amp; Detailed Content <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={6}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Write the complete blog description, insights, benefits, and stories here..."
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs leading-relaxed"
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                    This content will be shown on the blog card as an excerpt and fully readable when customers click &quot;Read More&quot;.
                  </p>
                </div>

                {/* 5. Author, Read Time & Status */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Author</label>
                    <input
                      type="text"
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                      placeholder="e.g. Agrivedam Team"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Read Time</label>
                    <input
                      type="text"
                      value={form.readTime}
                      onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                      placeholder="e.g. 4 min read"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Publishing Status</label>
                    <select
                      value={form.isPublished ? 'true' : 'false'}
                      onChange={(e) => setForm({ ...form, isPublished: e.target.value === 'true' })}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-agri-green text-xs cursor-pointer"
                    >
                      <option value="true">Published (Visible to Customers)</option>
                      <option value="false">Draft (Admin Only)</option>
                    </select>
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />}
                    <span>{editingBlog ? 'Update Blog' : 'Publish Blog Article'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirm Modal */}
        <ConfirmModal
          isOpen={deleteConfirm.isOpen}
          title="Delete Blog Article"
          message={`Are you sure you want to permanently delete "${deleteConfirm.title}"? This cannot be undone.`}
          confirmText="Yes, Delete Blog"
          cancelText="Cancel"
          loading={deleteConfirm.loading}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteConfirm({ isOpen: false, id: null, title: '', loading: false })}
        />
      </main>
    </>
  );
}
