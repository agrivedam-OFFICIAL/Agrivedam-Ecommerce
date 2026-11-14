"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import {
  Sparkles,
  Upload,
  Video,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Eye,
  Save,
  ArrowRight
} from 'lucide-react';

export default function AdminHeroPage() {
  const [slides, setSlides] = useState([]);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Current working slide form fields
  const [mediaType, setMediaType] = useState('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [subheading, setSubheading] = useState('');
  const [heading, setHeading] = useState('');
  const [description, setDescription] = useState('');
  const [buttonText, setButtonText] = useState('Shop Natural Products');
  const [buttonLink, setButtonLink] = useState('/products');
  const [isActive, setIsActive] = useState(true);
  const [categories, setCategories] = useState([]);

  const standardPages = [
    { label: 'All Products Catalog (/products)', value: '/products' },
    { label: 'Home Page (/)', value: '/' },
    { label: 'About Agrivedam (/about)', value: '/about' },
    { label: 'Track Order (/track)', value: '/track' },
    { label: 'Shopping Cart (/cart)', value: '/cart' },
    { label: 'Member Sign In (/login)', value: '/login' },
    { label: 'Privacy Policy (/privacy)', value: '/privacy' },
    { label: 'Terms of Service (/terms)', value: '/terms' },
    { label: 'Shipping & Delivery (/shipping)', value: '/shipping' },
  ];

  const categoryOptions = categories.map((cat) => ({
    label: `Category: ${cat.name} (/products?category=${encodeURIComponent(cat.name)})`,
    value: `/products?category=${encodeURIComponent(cat.name)}`
  }));

  const loadHeroSlides = async () => {
    try {
      setLoading(true);
      const [heroRes, catRes] = await Promise.all([
        api.getHeroSlides(),
        api.getCategories().catch(() => ({ categories: [] }))
      ]);
      if (catRes && catRes.categories) {
        setCategories(catRes.categories);
      }
      if (heroRes.success && heroRes.slides && heroRes.slides.length > 0) {
        setSlides(heroRes.slides);
        populateForm(heroRes.slides[selectedSlideIndex] || heroRes.slides[0]);
      }
    } catch (err) {
      console.error('Error loading hero slides:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHeroSlides();
  }, []);

  const populateForm = (slide) => {
    if (!slide) return;
    setMediaType(slide.mediaType || 'image');
    setMediaUrl(slide.mediaUrl || '');
    setSubheading(slide.subheading || '');
    setHeading(slide.heading || '');
    setDescription(slide.description || '');
    setButtonText(slide.buttonText || 'Shop Natural Products');
    setButtonLink(slide.buttonLink || '/products');
    setIsActive(slide.isActive !== false);
  };

  const handleSelectTab = (idx) => {
    setSelectedSlideIndex(idx);
    if (slides[idx]) {
      populateForm(slides[idx]);
    }
  };

  // Upload handler for photo or video
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFeedback({ text: '', type: '' });

    try {
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setMediaUrl(res.url);
        if (res.mediaType) {
          setMediaType(res.mediaType);
        }
        setFeedback({
          text: `${res.mediaType === 'video' ? 'Video' : 'Photo'} uploaded successfully!`,
          type: 'success'
        });
      } else {
        setFeedback({ text: res.message || 'File upload failed', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Error uploading file to server', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveSlide = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ text: '', type: '' });

    const currentSlideNumber = selectedSlideIndex + 1;
    const payload = {
      slideNumber: currentSlideNumber,
      mediaType,
      mediaUrl,
      subheading,
      heading,
      description,
      buttonText,
      buttonLink,
      isActive
    };

    try {
      const res = await api.updateHeroSlide(currentSlideNumber, payload);
      if (res.success) {
        setFeedback({
          text: `Hero Slide #${currentSlideNumber} saved and published successfully!`,
          type: 'success'
        });
        // Update local state
        const updatedSlides = [...slides];
        updatedSlides[selectedSlideIndex] = res.slide || payload;
        setSlides(updatedSlides);
      } else {
        setFeedback({ text: res.message || 'Failed to update slide', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Network error saving slide', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Full-Width Hero Slider Manager (4 Slides)"
        subtitle="Manage full-width background video or photo slides with automatic 5-second rotation and luxury typography"
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Feedback Alert */}
        <FeedbackBanner
          feedback={feedback}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* 4 Slide Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[1, 2, 3, 4].map((num, idx) => {
            const isSelected = selectedSlideIndex === idx;
            return (
              <button
                key={num}
                onClick={() => handleSelectTab(idx)}
                className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-agri-gold text-[#01422e] shadow-md scale-102'
                    : 'bg-white text-gray-700 hover:bg-agri-cream/40 border border-agri-cream-dark'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Slide #{num}</span>
                {slides[idx]?.mediaType && (
                  <span className="text-[10px] uppercase opacity-75 font-mono">
                    ({slides[idx].mediaType})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Slide Editor Form & Live Preview Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Edit Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="font-serif font-bold text-lg text-[#01422e]">
                  Edit Slide #{selectedSlideIndex + 1}
                </h3>
                <p className="text-xs text-gray-500">
                  Update media background (video or photo), headings, and action button
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                Auto-Slide: 5 Sec
              </span>
            </div>

            <form onSubmit={handleSaveSlide} className="space-y-5 text-xs">
              
              {/* Media Type Switch (Photo or Video) */}
              <div>
                <label className="block font-bold text-gray-700 mb-2">Background Media Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMediaType('image')}
                    className={`py-2.5 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                      mediaType === 'image'
                        ? 'border-agri-gold bg-amber-50 text-[#01422e]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <ImageIcon className="w-4 h-4 text-agri-gold-dark" />
                    <span>Photo / Image</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMediaType('video')}
                    className={`py-2.5 px-4 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                      mediaType === 'video'
                        ? 'border-agri-gold bg-amber-50 text-[#01422e]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Video className="w-4 h-4 text-agri-gold-dark" />
                    <span>Video (MP4 / WebM)</span>
                  </button>
                </div>
              </div>

              {/* Upload Media File or Direct URL */}
              <div className="space-y-2">
                <label className="block font-bold text-gray-700">
                  {mediaType === 'video' ? 'Upload Video File (MP4, WebM)' : 'Upload Photo / Image File'}
                </label>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-agri-cream/30 hover:bg-agri-cream/60 border border-dashed border-agri-cream-dark rounded-xl font-bold text-[#01422e] cursor-pointer transition">
                    <Upload className="w-4 h-4 text-agri-gold-dark" />
                    <span>{uploading ? 'Uploading to Server...' : `Choose ${mediaType === 'video' ? 'Video' : 'Photo'} File`}</span>
                    <input
                      type="file"
                      accept={mediaType === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="pt-1">
                  <label className="block font-semibold text-gray-500 text-[11px] mb-1">
                    Or Direct Media URL / Path
                  </label>
                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder={mediaType === 'video' ? 'https://.../video.mp4 or /uploads/video.mp4' : 'https://images.unsplash.com/...'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold"
                    required
                  />
                </div>
              </div>

              {/* Subheading (Badge / Tagline) */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Subheading Tag (Short, uppercase tagline)
                </label>
                <input
                  type="text"
                  value={subheading}
                  onChange={(e) => setSubheading(e.target.value)}
                  placeholder="e.g. 100% PURE BILONA GHEE"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold"
                />
              </div>

              {/* Main Heading */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Main Heading
                </label>
                <input
                  type="text"
                  value={heading}
                  onChange={(e) => setHeading(e.target.value)}
                  placeholder="e.g. Traditional Curd-Churned Purity in Every Drop"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 font-serif font-bold text-sm focus:outline-none focus:ring-1 focus:ring-agri-gold"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Description Paragraph
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Crafted strictly from indigenous Gir cow milk curd using wooden bilonas..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-agri-gold leading-relaxed"
                  required
                />
              </div>

              {/* Button Text & Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    placeholder="e.g. Shop Pure Ghee"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Button Destination Page</label>
                  <select
                    value={
                      [...standardPages, ...categoryOptions].some((o) => o.value === buttonLink)
                        ? buttonLink
                        : 'custom'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== 'custom') {
                        setButtonLink(val);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white focus:outline-none focus:ring-1 focus:ring-agri-gold text-xs"
                  >
                    <optgroup label="Direct Website Pages">
                      {standardPages.map((page) => (
                        <option key={page.value} value={page.value}>
                          {page.label}
                        </option>
                      ))}
                    </optgroup>
                    {categoryOptions.length > 0 && (
                      <optgroup label="Store Categories">
                        {categoryOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="custom">Custom External / Internal URL...</option>
                  </select>

                  {(![...standardPages, ...categoryOptions].some((o) => o.value === buttonLink) || buttonLink.startsWith('http')) && (
                    <div className="mt-2">
                      <input
                        type="text"
                        value={buttonLink}
                        onChange={(e) => setButtonLink(e.target.value)}
                        placeholder="Enter custom URL or path (e.g. /offers)"
                        className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:ring-1 focus:ring-agri-gold"
                      />
                    </div>
                  )}
                  <div className="mt-1 text-[10px] text-gray-400 font-mono truncate">
                    Target: <span className="text-agri-green font-semibold">{buttonLink}</span>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-7 py-3 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] font-bold rounded-2xl shadow-md hover:shadow-lg transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Publishing Slide...' : `Save Slide #${selectedSlideIndex + 1}`}</span>
                </button>
              </div>

            </form>
          </div>

          {/* Right: Live Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
              <Eye className="w-4 h-4 text-agri-gold-dark" />
              <span>Real-Time Slide #{selectedSlideIndex + 1} Preview</span>
            </div>

            <div className="relative w-full h-[380px] rounded-3xl overflow-hidden bg-black shadow-xl border border-agri-cream-dark">
              {mediaUrl ? (
                mediaType === 'video' ? (
                  <video
                    src={mediaUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">
                  No Media Selected
                </div>
              )}

              {/* Dark Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/30" />

              {/* Content Preview Overlay */}
              <div className="absolute inset-0 p-6 flex flex-col justify-center text-white space-y-3">
                {subheading && (
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-agri-gold text-[#01422e]">
                      {subheading}
                    </span>
                  </div>
                )}
                <h4 className="font-serif text-xl sm:text-2xl font-bold leading-tight drop-shadow">
                  {heading || 'Slide Main Heading Title'}
                </h4>
                <p className="text-xs text-white/90 line-clamp-3 leading-relaxed drop-shadow-sm font-light">
                  {description || 'Slide description text preview will appear here smoothly.'}
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-agri-gold text-[#01422e] font-bold text-xs rounded-full shadow">
                    <span>{buttonText || 'Shop Natural Products'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Slide Counter Badge */}
              <div className="absolute bottom-3 right-3 bg-black/60 px-2.5 py-1 rounded-full text-[10px] text-white/80 font-mono">
                Slide {selectedSlideIndex + 1} of 4
              </div>
            </div>

            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-agri-gold-dark" />
                <span>Automatic 5-Second Carousel</span>
              </p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                On the main website, all 4 slides will smoothly rotate every 5 seconds. Visitors can also navigate back and forth using the sleek navigation arrows and bottom progress dots.
              </p>
            </div>

          </div>

        </div>

      </main>
    </>
  );
}
