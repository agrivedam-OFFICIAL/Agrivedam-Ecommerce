"use client";

import React, { useState, useEffect } from 'react';
import AdminHeader from '../../../components/AdminHeader';
import FeedbackBanner from '../../../components/FeedbackBanner';
import { api } from '../../../lib/api';
import {
  Info,
  Upload,
  CheckCircle2,
  AlertCircle,
  Save,
  Image as ImageIcon,
  Sparkles,
  Video,
  Plus,
  Trash2,
  Eye,
  RefreshCw,
  ShieldCheck,
  Award
} from 'lucide-react';

const DEFAULT_FARM_CERTIFICATES = [
  {
    id: 'cert_jaivik',
    title: 'Jaivik Bharat & NPOP Organic Certification',
    issuer: 'Ministry of Commerce & Industry, Govt. of India',
    certNumber: 'NPOP/NAB/0014/IND-2024',
    description: 'Official national certification guaranteeing 100% chemical-free organic farming practices without synthetic pesticides or GM seeds.',
    image: 'https://images.unsplash.com/photo-1589365278144-c9e705f843ba?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  },
  {
    id: 'cert_fssai',
    title: 'FSSAI Central Food Safety & Hygiene License',
    issuer: 'Food Safety and Standards Authority of India',
    certNumber: 'FSSAI Lic. No. 10022011000452',
    description: 'Government certified food standard ensuring hygienic handling, pure processing, and strict adherence to natural food safety standards.',
    image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  },
  {
    id: 'cert_nabl',
    title: 'NABL Accredited Chemical & Heavy Metal Lab Analysis',
    issuer: 'National Accreditation Board for Testing Laboratories',
    certNumber: 'NABL/TC-7892/LAB-2026',
    description: 'Independent laboratory test report confirming zero synthetic preservatives, no pesticide residue, and zero heavy metal contamination (<0.001 ppm).',
    image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  },
  {
    id: 'cert_gir',
    title: 'A2 Gir Cow Indigenous Breed & Ahimsa Dairy Certification',
    issuer: 'National Bureau of Animal Genetic Resources & Vedic Council',
    certNumber: 'NBAGR-A2-DESI-9921',
    description: 'Certified 100% pure indigenous Bos Indicus Gir cow lineage, cruelty-free pasture grazing, and traditional Ahimsa calves-first dairy protocol.',
    image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
    issuedYear: '2026'
  }
];

export default function AdminAboutPage() {
  const [activeTab, setActiveTab] = useState('about_us');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Section 1: About Us (Company) Form Fields
  const [aboutTag, setAboutTag] = useState('ABOUT AGRIVEDAM');
  const [aboutTitle, setAboutTitle] = useState('Pure Farm-to-Kitchen Vedic Staples');
  const [aboutSubtitle, setAboutSubtitle] = useState('Reviving traditional unadulterated staples, prepared with sacred integrity and delivered fresh to conscious homes.');
  const [aboutStory, setAboutStory] = useState('Agrivedam was born with a single mission: to eliminate industrial shortcuts, chemical preservatives, and adulterants from everyday Indian kitchens. We bring back authentic single-origin Vedic Bilona Ghee, natural stone-ground chakki flours, and cold-pounded aromatic spices, directly connecting conscious families with certified organic farms.');
  const [aboutValuesText, setAboutValuesText] = useState('100% Unadulterated & Natural Purity, Direct Sourcing from Organic Farms, Zero Synthetic Additives & Preservatives, Traditional Vedic Preparation Methods');
  const [aboutGallery, setAboutGallery] = useState([
    {
      url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
      caption: 'Farm-Fresh Harvest'
    },
    {
      url: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80',
      caption: 'Pure Organic Farming'
    },
    {
      url: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
      caption: 'Handcrafted Packaging'
    },
    {
      url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
      caption: 'Natural Indian Spices'
    }
  ]);

  // Section 2: Farm Life (Farm Life & Processing with Images and Videos)
  const [farmLifeTag, setFarmLifeTag] = useState('OUR SACRED FARMS');
  const [farmLifeTitle, setFarmLifeTitle] = useState('Farm Life & Traditional Processing');
  const [farmLifeSubtitle, setFarmLifeSubtitle] = useState('Step into our natural gaushalas and organic fields where traditional Indian wisdom comes alive daily.');
  const [farmLifeStory, setFarmLifeStory] = useState('Our farm life is rooted in reverence for nature. Native Gir cows graze freely on lush green herb-rich pastures with calves fed first. Milk is naturally cultured in earthen clay pots and churned with wooden bilonas at sunrise. Grains are cold-milled on slow emery stones below 35°C to preserve vital nutrition, and sun-dried spices are hand-pounded without losing essential volatile oils.');
  const [farmLifeMedia, setFarmLifeMedia] = useState([
    {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80',
      title: 'Free-Range Indigenous Grazing'
    },
    {
      type: 'video',
      url: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-fresh-milk-into-a-glass-42994-large.mp4',
      title: 'Traditional Pure Milk Processing'
    },
    {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
      title: 'Stone Ground Emery Chakki Milling'
    },
    {
      type: 'video',
      url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-baker-kneading-dough-42993-large.mp4',
      title: 'Fresh Traditional Farm Life'
    }
  ]);

  const [farmLifeRoutine, setFarmLifeRoutine] = useState([
    {
      badge: 'Ahimsa Care',
      title: 'Native Gir Pasture Grazing & Gaushala Care',
      description: 'Our indigenous Gir cows graze freely on lush green herb-rich pastures with calves drinking their fill first. Treated with sacred love and herbal nutrition.'
    },
    {
      badge: 'Sunrise Churning',
      title: 'Clay Pot Culturing & Wooden Bilona',
      description: 'A2 milk is naturally set into curd in earthen handis overnight. Churned bi-directionally with wooden bilonas at dawn to extract fresh, aromatic makkhan.'
    },
    {
      badge: 'Cold Milling',
      title: 'Slow Emery Stone Chakki Milling (<35°C)',
      description: 'Whole wheat and heritage grains are milled on natural stone wheels at ultra-low RPM. Low temperatures ensure the germ, fiber, and vital vitamins stay intact.'
    },
    {
      badge: 'Pure Masale',
      title: 'Natural Sun-Drying & Gentle Masala Pounding',
      description: 'Organic whole spices are solar-dried naturally and pounded in slow pestle mortars, locking in pure volatile essential oils and rich culinary aromas.'
    }
  ]);

  const [farmLifeHighlightsText, setFarmLifeHighlightsText] = useState(
    '100% Free-Range Indigenous Cows, Zero Synthetic Fertilizers or Pesticides, Slow Wooden Bilona Churned Butterfat, Direct Doorstep Consignment from Organic Farms'
  );

  // Farm Certificates State
  const [farmCertificates, setFarmCertificates] = useState(DEFAULT_FARM_CERTIFICATES);
  const [newCertTitle, setNewCertTitle] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertNumber, setNewCertNumber] = useState('');
  const [newCertDesc, setNewCertDesc] = useState('');
  const [newCertImage, setNewCertImage] = useState('');
  const [uploadingCert, setUploadingCert] = useState(false);

  // Add Item Temporary inputs
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryCaption, setNewGalleryCaption] = useState('');

  const [newMediaType, setNewMediaType] = useState('image');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaTitle, setNewMediaTitle] = useState('');

  const loadContent = async () => {
    try {
      setLoading(true);
      const res = await api.getAboutContent();
      if (res.success && res.content) {
        const c = res.content;
        if (c.aboutTag) setAboutTag(c.aboutTag);
        if (c.aboutTitle) setAboutTitle(c.aboutTitle);
        if (c.aboutSubtitle) setAboutSubtitle(c.aboutSubtitle);
        if (c.aboutStory) setAboutStory(c.aboutStory);
        if (c.aboutValues) {
          setAboutValuesText(Array.isArray(c.aboutValues) ? c.aboutValues.join(', ') : c.aboutValues);
        }
        if (Array.isArray(c.aboutGallery) && c.aboutGallery.length > 0) {
          setAboutGallery(c.aboutGallery);
        }

        if (c.farmLifeTag) setFarmLifeTag(c.farmLifeTag);
        if (c.farmLifeTitle) setFarmLifeTitle(c.farmLifeTitle);
        if (c.farmLifeSubtitle) setFarmLifeSubtitle(c.farmLifeSubtitle);
        if (c.farmLifeStory) setFarmLifeStory(c.farmLifeStory);
        if (Array.isArray(c.farmLifeMedia) && c.farmLifeMedia.length > 0) {
          setFarmLifeMedia(c.farmLifeMedia);
        }
        if (Array.isArray(c.farmLifeRoutine) && c.farmLifeRoutine.length > 0) {
          setFarmLifeRoutine(c.farmLifeRoutine);
        }
        if (c.farmLifeHighlights) {
          setFarmLifeHighlightsText(
            Array.isArray(c.farmLifeHighlights) ? c.farmLifeHighlights.join(', ') : c.farmLifeHighlights
          );
        }
        if (Array.isArray(c.farmCertificates) && c.farmCertificates.length > 0) {
          setFarmCertificates(c.farmCertificates);
        }
      }
    } catch (err) {
      console.error('Error loading about content:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, []);

  // Handle Image Upload for Company Gallery
  const handleUploadGalleryImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setNewGalleryUrl(res.url);
      } else {
        setFeedback({ text: 'Failed to upload photo.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddGalleryItem = () => {
    if (!newGalleryUrl.trim()) {
      setFeedback({ text: 'Please enter image URL or upload a photo first.', type: 'error' });
      return;
    }
    setAboutGallery(prev => [
      ...prev,
      {
        url: newGalleryUrl.trim(),
        caption: newGalleryCaption.trim() || 'Agrivedam Harvest'
      }
    ]);
    setNewGalleryUrl('');
    setNewGalleryCaption('');
    setFeedback({ text: 'Photo added to company gallery!', type: 'success' });
  };

  const handleRemoveGalleryItem = (index) => {
    setAboutGallery(prev => prev.filter((_, i) => i !== index));
  };

  // Handle Media Upload for Farm Life (Photo or Video)
  const handleUploadFarmLifeMedia = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingMedia(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setNewMediaUrl(res.url);
        if (file.type.startsWith('video/')) {
          setNewMediaType('video');
        }
      } else {
        setFeedback({ text: 'Failed to upload media file.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAddFarmLifeMedia = () => {
    if (!newMediaUrl.trim()) {
      setFeedback({ text: 'Please enter media URL or upload an image/video file.', type: 'error' });
      return;
    }
    setFarmLifeMedia(prev => [
      ...prev,
      {
        type: newMediaType,
        url: newMediaUrl.trim(),
        title: newMediaTitle.trim() || (newMediaType === 'video' ? 'Traditional Farm Video' : 'Farm Life Photo')
      }
    ]);
    setNewMediaUrl('');
    setNewMediaTitle('');
    setFeedback({ text: `New ${newMediaType} added to Farm Life showcase!`, type: 'success' });
  };

  const handleRemoveFarmLifeMedia = (index) => {
    setFarmLifeMedia(prev => prev.filter((_, i) => i !== index));
  };

  // Certificate Handlers
  const handleUploadCertImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCert(true);
      const res = await api.uploadFile(file);
      if (res.success && res.url) {
        setNewCertImage(res.url);
        setFeedback({ text: 'Certificate image uploaded successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Certificate upload failed.', type: 'error' });
      }
    } catch (err) {
      setFeedback({ text: 'Upload failed: ' + err.message, type: 'error' });
    } finally {
      setUploadingCert(false);
    }
  };

  const handleAddCertificate = () => {
    if (!newCertTitle.trim()) {
      setFeedback({ text: 'Please enter certificate title.', type: 'error' });
      return;
    }
    if (!newCertImage.trim()) {
      setFeedback({ text: 'Please upload certificate document/photo or enter image URL.', type: 'error' });
      return;
    }

    const newCert = {
      id: 'cert_' + Date.now(),
      title: newCertTitle.trim(),
      issuer: newCertIssuer.trim() || 'Accredited Authority',
      certNumber: newCertNumber.trim() || 'CERT-' + Math.floor(100000 + Math.random() * 900000),
      description: newCertDesc.trim() || 'Verified authentic farm certification and purity standard.',
      image: newCertImage.trim(),
      issuedYear: new Date().getFullYear().toString()
    };

    setFarmCertificates(prev => [...prev, newCert]);
    setNewCertTitle('');
    setNewCertIssuer('');
    setNewCertNumber('');
    setNewCertDesc('');
    setNewCertImage('');
    setFeedback({ text: 'Certificate added! Click "Save All Changes" to persist.', type: 'success' });
  };

  const handleRemoveCertificate = (index) => {
    setFarmCertificates(prev => prev.filter((_, i) => i !== index));
    setFeedback({ text: 'Certificate removed. Click "Save All Changes" to persist.', type: 'success' });
  };

  // Save All Changes
  const handleSaveAll = async (e) => {
    if (e) e.preventDefault();
    try {
      setSaving(true);
      setFeedback({ text: '', type: '' });

      const valuesArray = aboutValuesText.split(',').map(s => s.trim()).filter(Boolean);

      const payload = {
        aboutTag: aboutTag.trim(),
        aboutTitle: aboutTitle.trim(),
        aboutSubtitle: aboutSubtitle.trim(),
        aboutStory: aboutStory.trim(),
        aboutValues: valuesArray,
        aboutGallery,

        farmLifeTag: farmLifeTag.trim(),
        farmLifeTitle: farmLifeTitle.trim(),
        farmLifeSubtitle: farmLifeSubtitle.trim(),
        farmLifeStory: farmLifeStory.trim(),
        farmLifeMedia,
        farmLifeRoutine,
        farmLifeHighlights: farmLifeHighlightsText.split(',').map(s => s.trim()).filter(Boolean),
        farmCertificates
      };

      const res = await api.updateAboutContent(payload);
      if (res.success) {
        setFeedback({ text: 'About Us & Farm Life sections updated successfully!', type: 'success' });
      } else {
        setFeedback({ text: res.message || 'Failed to save changes.', type: 'error' });
      }
    } catch (err) {
      console.error('Error saving about content:', err);
      setFeedback({ text: 'Failed to save: ' + err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-24">
      <AdminHeader
        title="About Us &amp; Farm Life Editor"
        subtitle="Manage the 2 separate customer-facing pages: About Us (/about) and Farm Life (/farm-life). All headings and text are fully editable."
      />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Feedback Banner */}
        <FeedbackBanner
          message={feedback.text}
          type={feedback.type}
          onClose={() => setFeedback({ text: '', type: '' })}
        />

        {/* Tab Switcher & Save Button Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-agri-cream-dark shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('about_us')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'about_us'
                  ? 'bg-[#01422e] text-white shadow-md'
                  : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Page 1: About Us (/about)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('farm_life')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'farm_life'
                  ? 'bg-[#01422e] text-white shadow-md'
                  : 'bg-[#f5efe6] text-gray-700 hover:bg-[#eedccd]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-agri-gold" />
              <span>Page 2: Farm Life (/farm-life)</span>
            </button>

            <a
              href={activeTab === 'about_us' ? '/about' : '/farm-life'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-[#01422e] hover:underline flex items-center gap-1 px-3 py-2"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Live Page ↗</span>
            </a>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="px-6 py-2.5 bg-agri-gold hover:bg-agri-gold-dark text-[#01422e] text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save All Changes</span>
          </button>
        </div>

        {/* =========================================================
            TAB 1: ABOUT US (COMPANY STORY & PHOTO GALLERY)
            ========================================================= */}
        {activeTab === 'about_us' && (
          <div className="space-y-6 animate-fade-in">
            {/* Story & Headings Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Company Information &amp; Story
                  </h3>
                  <p className="text-xs text-gray-500">Only the company story, ethos, and core values.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section Tag / Badge</label>
                  <input
                    type="text"
                    value={aboutTag}
                    onChange={(e) => setAboutTag(e.target.value)}
                    placeholder="e.g. ABOUT AGRIVEDAM"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Heading / Title</label>
                  <input
                    type="text"
                    value={aboutTitle}
                    onChange={(e) => setAboutTitle(e.target.value)}
                    placeholder="e.g. Pure Farm-to-Kitchen Vedic Nutrition"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Tagline Line</label>
                <input
                  type="text"
                  value={aboutSubtitle}
                  onChange={(e) => setAboutSubtitle(e.target.value)}
                  placeholder="Short tagline shown below the title"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Company Story &amp; Ethos</label>
                <textarea
                  rows="4"
                  value={aboutStory}
                  onChange={(e) => setAboutStory(e.target.value)}
                  placeholder="Tell customers about the company, why it was founded, and why purity matters..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Core Principles / Highlights (Comma-Separated)
                </label>
                <input
                  type="text"
                  value={aboutValuesText}
                  onChange={(e) => setAboutValuesText(e.target.value)}
                  placeholder="e.g. 100% Pure &amp; Natural, Zero Chemicals, Direct Farm Sourcing"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>
            </div>

            {/* Photo Gallery Manager Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Company Image Gallery ({aboutGallery.length} Photos)
                  </h3>
                  <p className="text-xs text-gray-500">Upload or add photos showcasing the farm, packaging, and store.</p>
                </div>
              </div>

              {/* Add New Photo Form */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                <span className="text-xs font-bold text-[#01422e] block">Add New Gallery Photo:</span>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Image URL or Upload File</label>
                    <input
                      type="text"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      placeholder="https://... or upload below"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Caption / Label</label>
                    <input
                      type="text"
                      value={newGalleryCaption}
                      onChange={(e) => setNewGalleryCaption(e.target.value)}
                      placeholder="e.g. Organic Farm Harvest"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-lg border border-dashed border-[#01422e] bg-white text-[#01422e] text-xs font-bold text-center cursor-pointer hover:bg-gray-50 transition truncate">
                      <span>{uploadingImage ? 'Uploading...' : '📁 Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadGalleryImage}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddGalleryItem}
                      className="py-2 px-4 bg-[#01422e] text-white rounded-lg text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Photos List Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {aboutGallery.map((img, idx) => (
                  <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 group">
                    <img src={img.url} alt={img.caption || 'Gallery Photo'} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-white text-[10px] font-semibold truncate">
                      {img.caption || 'No caption'}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryItem(idx)}
                      className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-md cursor-pointer transition hover:scale-110"
                      title="Remove Photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Farm Certificates & Lab Reports Showcase (Govt, Organic & NABL) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>Farm Certificates &amp; Lab Accreditation ({farmCertificates.length} Certificates)</span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Upload and manage official farm certifications (Jaivik Bharat, NPOP Organic, FSSAI, NABL Lab Reports, A2 Breed Certificates) shown on /farm-life and /know-your-farms.
                  </p>
                </div>
              </div>

              {/* Add Certificate Box */}
              <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
                <span className="text-xs font-bold text-[#01422e] block">Add New Certificate / Lab Test Report:</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificate Title *</label>
                    <input
                      type="text"
                      value={newCertTitle}
                      onChange={(e) => setNewCertTitle(e.target.value)}
                      placeholder="e.g. Jaivik Bharat NPOP Organic Certificate"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Issuing Authority / Agency</label>
                    <input
                      type="text"
                      value={newCertIssuer}
                      onChange={(e) => setNewCertIssuer(e.target.value)}
                      placeholder="e.g. Ministry of Commerce & Industry"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Registration / License No.</label>
                    <input
                      type="text"
                      value={newCertNumber}
                      onChange={(e) => setNewCertNumber(e.target.value)}
                      placeholder="e.g. NPOP/NAB/0014/IND-2024"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Purity Details &amp; Verification Description</label>
                    <input
                      type="text"
                      value={newCertDesc}
                      onChange={(e) => setNewCertDesc(e.target.value)}
                      placeholder="e.g. Certified 100% chemical-free organic farming practices without synthetic pesticides."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificate Image / Scan</label>
                    <input
                      type="text"
                      value={newCertImage}
                      onChange={(e) => setNewCertImage(e.target.value)}
                      placeholder="https://... or upload"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-xl border border-dashed border-[#01422e] bg-white text-[#01422e] text-xs font-bold text-center cursor-pointer hover:bg-gray-50 transition truncate">
                      <span>{uploadingCert ? 'Uploading...' : '📁 Upload'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleUploadCertImage}
                        disabled={uploadingCert}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddCertificate}
                      className="py-2 px-4 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Current Certificates Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {farmCertificates.map((cert, idx) => (
                  <div
                    key={cert.id || idx}
                    className="relative bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col group"
                  >
                    <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden border-b border-gray-100">
                      {cert.image ? (
                        <img
                          src={cert.image}
                          alt={cert.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 p-4 text-center">
                          <ShieldCheck className="w-8 h-8 text-emerald-500 mb-1" />
                          <span className="text-[10px] font-bold">Official Certificate</span>
                        </div>
                      )}

                      <span className="absolute top-2 left-2 bg-[#01422e] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                        {cert.certNumber || 'Verified Cert'}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveCertificate(idx)}
                        className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-md cursor-pointer transition hover:scale-110"
                        title="Remove Certificate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-serif font-bold text-xs text-[#01422e] line-clamp-1">
                          {cert.title}
                        </h4>
                        <p className="text-[10px] font-semibold text-emerald-700 truncate">
                          {cert.issuer}
                        </p>
                        <p className="text-[11px] text-gray-500 line-clamp-2 mt-1 leading-relaxed">
                          {cert.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 2: FARM LIFE (PHOTOS & PLAYABLE VIDEOS)
            ========================================================= */}
        {activeTab === 'farm_life' && (
          <div className="space-y-6 animate-fade-in">
            {/* Farm Life Story Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Farm Life &amp; Processing Details
                  </h3>
                  <p className="text-xs text-gray-500">Describe daily life on sacred farms and traditional processing methods.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Section Tag / Badge</label>
                  <input
                    type="text"
                    value={farmLifeTag}
                    onChange={(e) => setFarmLifeTag(e.target.value)}
                    placeholder="e.g. OUR SACRED FARMS"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Main Heading / Title</label>
                  <input
                    type="text"
                    value={farmLifeTitle}
                    onChange={(e) => setFarmLifeTitle(e.target.value)}
                    placeholder="e.g. Farm Life &amp; Traditional Processing"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subtitle / Tagline Line</label>
                <input
                  type="text"
                  value={farmLifeSubtitle}
                  onChange={(e) => setFarmLifeSubtitle(e.target.value)}
                  placeholder="Short description of the sacred farms"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Farm Life &amp; Processing Story</label>
                <textarea
                  rows="4"
                  value={farmLifeStory}
                  onChange={(e) => setFarmLifeStory(e.target.value)}
                  placeholder="Describe the Gir cows, open pastures, stone chakki milling, and bilona churning..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed"
                />
              </div>

              {/* Farm Purity Commitments Tags */}
              <div className="pt-3 border-t border-gray-100">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Farm Purity Commitments (Comma-separated)
                </label>
                <input
                  type="text"
                  value={farmLifeHighlightsText}
                  onChange={(e) => setFarmLifeHighlightsText(e.target.value)}
                  placeholder="100% Free-Range Indigenous Cows, Zero Synthetic Fertilizers, Slow Wooden Bilona, Direct Farm Delivery"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-xs"
                />
                <p className="text-[10px] text-gray-400 mt-1">Separate multiple commitments with commas</p>
              </div>
            </div>

            {/* Sacred Daily Practices & Processing Pillars Editor */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-5">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Sacred Daily Practices &amp; Processing Pillars ({farmLifeRoutine.length} Practices)
                  </h3>
                  <p className="text-xs text-gray-500">Edit the cornerstone methods: gaushala care, earthen bilona, stone chakki, and spice pounding.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {farmLifeRoutine.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#01422e] uppercase tracking-wide">
                        Practice #{idx + 1}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">Badge Tag</label>
                        <input
                          type="text"
                          value={item.badge || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFarmLifeRoutine(prev => {
                              const updated = [...prev];
                              updated[idx] = { ...updated[idx], badge: val };
                              return updated;
                            });
                          }}
                          placeholder="e.g. Ahimsa Care"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">Title</label>
                        <input
                          type="text"
                          value={item.title || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFarmLifeRoutine(prev => {
                              const updated = [...prev];
                              updated[idx] = { ...updated[idx], title: val };
                              return updated;
                            });
                          }}
                          placeholder="Title"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Detailed Description</label>
                      <textarea
                        rows="2"
                        value={item.description || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFarmLifeRoutine(prev => {
                            const updated = [...prev];
                            updated[idx] = { ...updated[idx], description: val };
                            return updated;
                          });
                        }}
                        placeholder="Explain the traditional method..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs leading-relaxed"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Farm Life Media Showcase (Images & Videos) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e]">
                    Farm Life Media Showcase ({farmLifeMedia.length} Items: Photos &amp; Videos)
                  </h3>
                  <p className="text-xs text-gray-500">Add authentic photos and real videos of gaushalas and traditional processing.</p>
                </div>
              </div>

              {/* Add Media Item Box */}
              <div className="p-4 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-3">
                <span className="text-xs font-bold text-[#01422e] block">Add Photo or Video to Farm Life:</span>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  
                  {/* Type Selector */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Media Type</label>
                    <select
                      value={newMediaType}
                      onChange={(e) => setNewMediaType(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white font-semibold"
                    >
                      <option value="image">Photo / Image</option>
                      <option value="video">Video (MP4/WebM)</option>
                    </select>
                  </div>

                  {/* URL */}
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Media URL or Upload</label>
                    <input
                      type="text"
                      value={newMediaUrl}
                      onChange={(e) => setNewMediaUrl(e.target.value)}
                      placeholder="https://... or upload file"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
                    />
                  </div>

                  {/* Title / Caption */}
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">Title / Caption</label>
                    <input
                      type="text"
                      value={newMediaTitle}
                      onChange={(e) => setNewMediaTitle(e.target.value)}
                      placeholder="e.g. Slow Woodfire Churning"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs"
                    />
                  </div>

                  {/* Upload button & Add button */}
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-lg border border-dashed border-[#01422e] bg-white text-[#01422e] text-xs font-bold text-center cursor-pointer hover:bg-gray-50 transition truncate">
                      <span>{uploadingMedia ? 'Uploading...' : '📁 Upload'}</span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleUploadFarmLifeMedia}
                        disabled={uploadingMedia}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddFarmLifeMedia}
                      className="py-2 px-4 bg-[#01422e] text-white rounded-lg text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Current Media Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {farmLifeMedia.map((item, idx) => {
                  const isVid = item.type === 'video' || (typeof item.url === 'string' && (item.url.endsWith('.mp4') || item.url.includes('video')));

                  return (
                    <div key={idx} className="relative bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs flex flex-col group">
                      <div className="relative aspect-[4/3] bg-black">
                        {isVid ? (
                          <video
                            src={item.url}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img src={item.url} alt={item.title || 'Farm Media'} className="w-full h-full object-cover" />
                        )}

                        <span className="absolute top-2 left-2 bg-black/60 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          {isVid ? <Video className="w-3 h-3 text-amber-300" /> : <ImageIcon className="w-3 h-3 text-emerald-300" />}
                          <span>{isVid ? 'Video' : 'Photo'}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveFarmLifeMedia(idx)}
                          className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-md cursor-pointer transition hover:scale-110"
                          title="Remove Media"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {item.title && (
                        <div className="p-3 bg-white text-xs font-bold text-[#01422e] truncate border-t border-gray-100">
                          {item.title}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Farm Certificates & Lab Reports Showcase (Govt, Organic & NABL) */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-agri-cream-dark shadow-xs space-y-6">
              <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-base text-[#01422e] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>Farm Certificates &amp; Lab Accreditation ({farmCertificates.length} Certificates)</span>
                  </h3>
                  <p className="text-xs text-gray-500">
                    Upload and manage official farm certifications (Jaivik Bharat, NPOP Organic, FSSAI, NABL Lab Reports, A2 Breed Certificates) shown on /farm-life and /know-your-farms.
                  </p>
                </div>
              </div>

              {/* Add Certificate Box */}
              <div className="p-5 rounded-2xl bg-[#fcfaf7] border border-[#dfcbba] space-y-4">
                <span className="text-xs font-bold text-[#01422e] block">Add New Certificate / Lab Test Report:</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificate Title *</label>
                    <input
                      type="text"
                      value={newCertTitle}
                      onChange={(e) => setNewCertTitle(e.target.value)}
                      placeholder="e.g. Jaivik Bharat NPOP Organic Certificate"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Issuing Authority / Agency</label>
                    <input
                      type="text"
                      value={newCertIssuer}
                      onChange={(e) => setNewCertIssuer(e.target.value)}
                      placeholder="e.g. Ministry of Commerce & Industry"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Registration / License No.</label>
                    <input
                      type="text"
                      value={newCertNumber}
                      onChange={(e) => setNewCertNumber(e.target.value)}
                      placeholder="e.g. NPOP/NAB/0014/IND-2024"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Purity Details &amp; Verification Description</label>
                    <input
                      type="text"
                      value={newCertDesc}
                      onChange={(e) => setNewCertDesc(e.target.value)}
                      placeholder="e.g. Certified 100% chemical-free organic farming practices without synthetic pesticides."
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Certificate Image / Scan</label>
                    <input
                      type="text"
                      value={newCertImage}
                      onChange={(e) => setNewCertImage(e.target.value)}
                      placeholder="https://... or upload"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-xl border border-dashed border-[#01422e] bg-white text-[#01422e] text-xs font-bold text-center cursor-pointer hover:bg-gray-50 transition truncate">
                      <span>{uploadingCert ? 'Uploading...' : '📁 Upload'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleUploadCertImage}
                        disabled={uploadingCert}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleAddCertificate}
                      className="py-2 px-4 bg-[#01422e] text-white rounded-xl text-xs font-bold hover:bg-[#025a3f] transition cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Current Certificates Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {farmCertificates.map((cert, idx) => (
                  <div
                    key={cert.id || idx}
                    className="relative bg-white rounded-2xl border border-[#dfcbba] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col group"
                  >
                    <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden border-b border-gray-100">
                      {cert.image ? (
                        <img
                          src={cert.image}
                          alt={cert.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 p-4 text-center">
                          <ShieldCheck className="w-8 h-8 text-emerald-500 mb-1" />
                          <span className="text-[10px] font-bold">Official Certificate</span>
                        </div>
                      )}

                      <span className="absolute top-2 left-2 bg-[#01422e] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                        {cert.certNumber || 'Verified Cert'}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveCertificate(idx)}
                        className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-md cursor-pointer transition hover:scale-110"
                        title="Remove Certificate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-serif font-bold text-xs text-[#01422e] line-clamp-1">
                          {cert.title}
                        </h4>
                        <p className="text-[10px] font-semibold text-emerald-700 truncate">
                          {cert.issuer}
                        </p>
                        <p className="text-[11px] text-gray-500 line-clamp-2 mt-1 leading-relaxed">
                          {cert.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
